// =============================================================================
// Testes do motor de preço. Rodam no navegador (run.html) — sem dependências.
// A referência é o exemplo Hitachi da planilha.
// =============================================================================
import {
  TIPO, FAMILIA_REPASSE, divisor, custoLiqUnit, calcItem, calcFamilia,
  calcTotais, calcFluxo, validarProjeto, margemAdmPct, calcValoresImposto, itensDe,
} from "./pricing.js";
import { emptyProject } from "./model.js";
import { hitachi, HITACHI_ESPERADO as E } from "./hitachi.fixture.js";

// --- micro-framework ---------------------------------------------------------
const results = [];
function test(name, fn) {
  try { fn(); results.push({ name, ok: true }); }
  catch (err) { results.push({ name, ok: false, detail: err.message }); }
}
function approx(a, b, tol = 1e-9) {
  if (Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b))) return;
  throw new Error(`esperado ${b}, obtido ${a}`);
}
function eq(a, b) { if (a !== b) throw new Error(`esperado ${b}, obtido ${a}`); }
function assert(cond, msg) { if (!cond) throw new Error(msg || "condição falsa"); }

// --- divisores ---------------------------------------------------------------
test("divisor Graco = 0,39664", () =>
  approx(divisor(TIPO.GRACO, hitachi.premissas, false), E.divisorGraco));
test("divisor Serviço = 0,4475", () =>
  approx(divisor(TIPO.SERVICO_ENG, hitachi.premissas, false), E.divisorServico));
test("divisor Serviço Eng == Serviço Téc (mesmo grupo tributário)", () =>
  approx(divisor(TIPO.SERVICO_ENG, hitachi.premissas, false),
         divisor(TIPO.SERVICO_TEC, hitachi.premissas, false)));

// --- custo líquido: dedução MULTIPLICATIVA (composta) ------------------------
test("custoLiqUnit multiplicativo (1000; ICMS 8,8%; PIS 9,25% → 827,64)", () =>
  approx(custoLiqUnit({ custoUnit: 1000, icms: 0.088, pisCofins: 0.0925 }), 1000 * 0.912 * 0.9075));
test("custoLiqUnit — exemplo Flow (150 → 124,15)", () =>
  approx(custoLiqUnit({ custoUnit: 150, icms: 0.088, pisCofins: 0.0925 }), 124.146, 1e-3));
test("custoLiqUnit em branco = custo bruto", () =>
  approx(custoLiqUnit({ custoUnit: 67091.66, icms: "", pisCofins: "" }), 67091.66));
test("Reserva Administrativa é a margem administrativa (sem fator de folha)", () => {
  approx(margemAdmPct({ reservaAdministrativa: 0.12 }), 0.12);
});

// --- item --------------------------------------------------------------------
test("Sala item 1 — preço unit. = 169.150,0100847116", () => {
  const r = calcItem(itensDe(hitachi.familias["Sala de Tintas"])[0], hitachi.premissas, false);
  approx(r.precoUnit, E.salaItem1PrecoUnit);
});
test("Cabine — regulador (qtd 4) preço total = 38.413,2714…", () => {
  const r = calcItem(itensDe(hitachi.familias["Cabine de Aplicação"])[1], hitachi.premissas, false);
  approx(r.precoTotal, E.cabineReguladorPrecoTotal);
});

// --- famílias ----------------------------------------------------------------
test("Sala de Tintas — custo 100.200,88 / preço 252.624,2436…", () => {
  const c = calcFamilia("Sala de Tintas", hitachi.familias["Sala de Tintas"], hitachi.premissas);
  approx(c.custo, E.salaCusto);
  approx(c.preco, E.salaPreco);
});
test("Cabine de Aplicação — custo 191.266,64 / preço 482.217,2247…", () => {
  const c = calcFamilia("Cabine de Aplicação", hitachi.familias["Cabine de Aplicação"], hitachi.premissas);
  approx(c.custo, E.cabineCusto);
  approx(c.preco, E.cabinePreco);
});

// --- totais e margens --------------------------------------------------------
test("Total do projeto — custo 291.467,52 / preço 734.841,4683…", () => {
  const t = calcTotais(hitachi);
  approx(t.proj.custo, E.projCusto);
  approx(t.proj.preco, E.projPreco);
  approx(t.proj.margem, E.projMargem);
});
test("3 margens: Projeto 30% / Adm 12% / Global 60,336%", () => {
  const { margens } = calcTotais(hitachi);
  approx(margens.projetoPct, E.margemProjetoPct);
  approx(margens.admPct, E.margemAdmPct);
  approx(margens.globalPct, E.margemGlobalPct);
});

// --- valores por tratamento tributário ---------------------------------------
test("Valores: total = preço total do projeto", () => {
  const v = calcValoresImposto(hitachi);
  approx(v.total, calcTotais(hitachi).precoTotal);
});
test("Valores: com IPI = total × 1,0325; sem impostos = total × (1 − 0,18336)", () => {
  const v = calcValoresImposto(hitachi), total = v.total;
  approx(v.comIPI, total * 1.0325);                 // IPI 3,25% por fora (só mercadoria)
  approx(v.semImpostos, total * (1 - 0.18336));     // tributoVenda Graco/Material = 0,18336
});

// --- fluxo financeiro (Hitachi) — desembolso no mês de pagamento do grupo -----
test("Fluxo — receita 146.968,29 em M1..M5", () => {
  const f = calcFluxo(hitachi);
  for (let m = 1; m <= 5; m++) approx(f.linhas[m - 1].entradas, E.receitaMensal);
});
test("Fluxo — Material no M3 (33.776,60) e Graco no M5 (257.690,92)", () => {
  const f = calcFluxo(hitachi);
  approx(f.linhas[2].saidas, E.custoMaterialM3);
  approx(f.linhas[4].saidas, E.custoGracoM5);
});
test("Fluxo — saldo acumulado final = 443.373,9483…", () => {
  const f = calcFluxo(hitachi);
  approx(f.linhas[f.linhas.length - 1].saldoAcumulado, E.saldoAcumuladoFinal);
  approx(f.resultado, E.saldoAcumuladoFinal);
});
test("Fluxo — detalhe por tipo: M5 Graco / M3 Material", () => {
  const f = calcFluxo(hitachi);
  approx(f.linhas[4].saidasPorTipo[TIPO.GRACO], E.custoGracoM5);
  approx(f.linhas[2].saidasPorTipo[TIPO.MATERIAL], E.custoMaterialM3);
});

// --- serviço Eng/Téc: cada grupo desembolsa no seu mês de pagamento -----------
test("Serviço Engenharia (pag. 3) e Técnico (pag. 5) desembolsam em meses distintos", () => {
  const p = emptyProject(); // grupos default: Eng pag 3, Téc pag 5
  p.premissas.parcelas = [{ pct: 1, mes: 1, descricao: "" }];
  p.familias["Serviços"].grupos = [{ titulo: "", itens: [
    { descricao: "Eng", tipoMaterial: TIPO.SERVICO_ENG, qtd: 1, custoUnit: 1000, icms: "", pisCofins: "" },
    { descricao: "Téc", tipoMaterial: TIPO.SERVICO_TEC, qtd: 1, custoUnit: 2000, icms: "", pisCofins: "" },
  ] }];
  const f = calcFluxo(p);
  approx(f.linhas[2].saidas, 1000); // M3 = engenharia
  approx(f.linhas[4].saidas, 2000); // M5 = técnico
});

// --- Itens de Repasse: fora da margem do projeto, dentro do total ------------
test("Repasse usa Margem de Repasse e fica fora da margem de projeto", () => {
  const p = emptyProject();
  p.familias[FAMILIA_REPASSE].grupos = [{ titulo: "", itens: [
    { descricao: "repasse", tipoMaterial: TIPO.GRACO, qtd: 1, custoUnit: 1000, icms: "", pisCofins: "" },
  ] }];
  const divRep = divisor(TIPO.GRACO, p.premissas, true);   // 1-(0,18336+0,22)=0,59664
  approx(divRep, 0.59664);
  const t = calcTotais(p);
  eq(t.proj.preco, 0);                       // nada nas famílias do projeto
  approx(t.repasse.preco, 1000 / divRep);    // repasse precificado
  approx(t.margens.globalPct, (t.precoTotal - t.custoTotal) / t.precoTotal);
  eq(t.margens.projetoPct, p.premissas.comerciais.margemNegocio); // 0,3 inalterado
});

// --- grupos adicionais (unificados na lista premissas.grupos) -----------------
test("Grupo novo serviço: divisor usa ISS + PIS/COFINS (ICMS/IPI = 0)", () => {
  const p = emptyProject();
  p.premissas.grupos.push({ nome: "Software", icms: 0, pisCofins: 0.0925, ipi: 0, iss: 0.02, mesCompra: 1, mesPagamento: 2 });
  approx(divisor("Software", p.premissas, false), 1 - (0.02 + 0.0925 + 0.42));
});
test("Grupo novo mercadoria: divisor usa ICMS×(1+IPI) + PIS/COFINS", () => {
  const p = emptyProject();
  p.premissas.grupos.push({ nome: "Importado X", icms: 0.12, pisCofins: 0.0925, ipi: 0.05, iss: 0, mesCompra: 1, mesPagamento: 4 });
  approx(divisor("Importado X", p.premissas, false), 1 - (0.12 * 1.05 + 0.0925 + 0.42));
});
test("Grupo novo: item desembolsa no mês de pagamento do grupo (mês 7)", () => {
  const p = emptyProject();
  p.premissas.parcelas = [{ pct: 1, mes: 1, descricao: "" }];
  p.premissas.grupos.push({ nome: "Frete imp.", icms: 0, pisCofins: 0, ipi: 0, iss: 0, mesCompra: 1, mesPagamento: 7 });
  p.familias["Tubulação"] = { grupos: [{ titulo: "", itens: [{ descricao: "x", tipoMaterial: "Frete imp.", qtd: 1, custoUnit: 1000, icms: "", pisCofins: "" }] }] };
  const f = calcFluxo(p);
  approx(f.linhas[6].saidas, calcItem(itensDe(p.familias["Tubulação"])[0], p.premissas, false).custoTotal);
});

// --- validações --------------------------------------------------------------
test("validarProjeto — Hitachi ok (parcelas 100%, divisores válidos)", () => {
  assert(validarProjeto(hitachi).ok);
});
test("validarProjeto — parcelas ≠ 100% acusa erro", () => {
  const p = emptyProject();
  p.premissas.parcelas = [{ pct: 0.9, mes: 1, descricao: "" }];
  assert(!validarProjeto(p).ok);
});
test("validarProjeto — divisor ≤ 0 acusa erro", () => {
  const p = emptyProject();
  p.premissas.comerciais.margemNegocio = 0.95; // estoura o divisor
  const v = validarProjeto(p);
  assert(!v.ok && v.erros.some((e) => e.campo.startsWith("divisor:")));
});

export function runAll() {
  const passed = results.filter((r) => r.ok).length;
  return { passed, failed: results.length - passed, total: results.length, results };
}
