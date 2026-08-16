// =============================================================================
// Flow Sistem — Motor de Formação de Preço (módulo puro, sem UI, sem I/O)
// -----------------------------------------------------------------------------
// Método: mark-up divisor brasileiro.  preço = custoLíquido ÷ divisor
// Fonte de verdade: Proposta Nova Planilha.xlsx (exemplo Hitachi).
// Este arquivo é browser-native (ES module) e é inlinado no Artifact.
// Regra: NÃO tem efeitos colaterais — recebe um `project` e devolve números.
// =============================================================================

// --- Tipos de item -----------------------------------------------------------
export const TIPO = {
  GRACO: "Equipamento Importado (Graco)",
  MATERIAL: "Material Nacional",
  SERVICO_ENG: "Serviço — Engenharia",
  SERVICO_TEC: "Serviço — Técnico",
  DESPESA: "Despesa",
};
export const TIPOS = [TIPO.GRACO, TIPO.MATERIAL, TIPO.SERVICO_ENG, TIPO.SERVICO_TEC, TIPO.DESPESA];

// Grupos tributários (as premissas guardam tributos por grupo, não por tipo).
// Os dois serviços compartilham o mesmo grupo tributário "Serviço".
export const GRUPO_TRIB = {
  GRACO: "Equipamento Importado (Graco)",
  MATERIAL: "Material Nacional",
  SERVICO: "Serviço",
  DESPESA: "Despesa",
};
export const GRUPOS_TRIB = [GRUPO_TRIB.GRACO, GRUPO_TRIB.MATERIAL, GRUPO_TRIB.SERVICO, GRUPO_TRIB.DESPESA];

// --- Famílias ----------------------------------------------------------------
export const FAMILIAS_PROJETO = [
  "Sala de Tintas", "Tubulação", "Cabine de Aplicação",
  "Automação", "Periféricos", "Serviços",
];
export const FAMILIA_REPASSE = "Itens de Repasse";
export const ORDEM = [...FAMILIAS_PROJETO, FAMILIA_REPASSE];

// -----------------------------------------------------------------------------
// Helpers
// -----------------------------------------------------------------------------
// Trata "", null, undefined e NaN como 0 (campos opcionais em branco).
export function num(v) {
  if (v === "" || v === null || v === undefined) return 0;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : 0;
}

// Cada grupo carrega alíquotas + mês de compra e mês de pagamento.
// item.tipoMaterial referencia o nome do grupo.
export function grupoPorNome(nome, premissas) {
  return (premissas.grupos || []).find((g) => g.nome === nome)
      || { icms: 0, pisCofins: 0, ipi: 0, iss: 0, mesCompra: 1, mesPagamento: 1 };
}
export function gruposNomes(premissas) {
  return (premissas.grupos || []).map((g) => g.nome).filter(Boolean);
}

// -----------------------------------------------------------------------------
// 1) Tributo embutido na venda — fórmula unificada:
//      ICMS×(1+IPI) + PIS/COFINS + ISS
//    (mercadoria tem ISS=0; serviço tem ICMS=IPI=0 — cobre ambos os casos.)
// -----------------------------------------------------------------------------
export function tributoVenda(tipo, premissas) {
  const g = grupoPorNome(tipo, premissas);
  return num(g.icms) * (1 + num(g.ipi)) + num(g.pisCofins) + num(g.iss);
}

// -----------------------------------------------------------------------------
// 2) Pilha comercial (margem + despesas). Margem de negociação foi removida.
//    Itens de Repasse trocam a Margem Bruta pela Margem de Repasse.
// -----------------------------------------------------------------------------
// Reserva Administrativa: margem única que resume frete, encargos, despesas
// administrativas e comissões (PJ e CLT). Sem fator de folha.
export function margemAdmPct(com) { return num(com.reservaAdministrativa); }
export function stackComercial(com, ehRepasse) {
  const margem = ehRepasse ? num(com.margemRepasse) : num(com.margemNegocio);
  return margem + margemAdmPct(com);
}

// -----------------------------------------------------------------------------
// 3) Divisor de markup (§3.3)  →  divisor = 1 − (tributoVenda + stackComercial)
// -----------------------------------------------------------------------------
export function divisor(tipo, premissas, ehRepasse) {
  return 1 - (tributoVenda(tipo, premissas) + stackComercial(premissas.comerciais, ehRepasse));
}

// -----------------------------------------------------------------------------
// 4) Custo líquido unitário (§3.1) — deduz tributos recuperáveis na compra.
//    IPI removido do nível do item:  custoLíq = custo − custo×ICMS − custo×PIS/COFINS
//    Em ~95% dos casos ICMS/PIS ficam em branco → custoLíq = custo (já líquido).
// -----------------------------------------------------------------------------
// Dedução MULTIPLICATIVA (composta), como nas planilhas da Flow:
//   custoLíq = custo × (1 − ICMS) × (1 − PIS/COFINS)
// Em branco → custoLíq = custo (já líquido).
export function custoLiqUnit(item) {
  const custo = num(item.custoUnit);
  return custo * (1 - num(item.icms)) * (1 - num(item.pisCofins));
}

// -----------------------------------------------------------------------------
// 5) Cálculo de um item
// -----------------------------------------------------------------------------
export function calcItem(item, premissas, ehRepasse) {
  const clu = custoLiqUnit(item);
  const qtd = num(item.qtd);
  const custoTotal = clu * qtd;
  const div = divisor(item.tipoMaterial, premissas, ehRepasse);
  const precoUnit = div > 0 && clu ? clu / div : 0;
  const precoTotal = precoUnit * qtd;
  return {
    custoLiqUnit: clu,
    qtd,
    custoTotal,
    divisor: div,
    divisorValido: div > 0,
    precoUnit,
    precoTotal,
    margem: precoTotal - custoTotal,
    mc: precoTotal ? (precoTotal - custoTotal) / precoTotal : 0,
  };
}

// Itens de uma família (achata os grupos de equipamentos; tolera modelo antigo).
export function itensDe(familia) {
  if (familia && Array.isArray(familia.grupos)) return familia.grupos.flatMap((g) => (g && g.itens) || []);
  return (familia && familia.itens) || [];
}

// -----------------------------------------------------------------------------
// 6) Cálculo de uma família
// -----------------------------------------------------------------------------
export function calcFamilia(nome, familia, premissas) {
  const ehRepasse = nome === FAMILIA_REPASSE;
  const itens = itensDe(familia);
  let custo = 0, preco = 0;
  const linhas = itens.map((it) => {
    const r = calcItem(it, premissas, ehRepasse);
    custo += r.custoTotal;
    preco += r.precoTotal;
    return r;
  });
  const margem = preco - custo;
  return { nome, ehRepasse, linhas, custo, preco, margem, mc: preco ? margem / preco : 0 };
}

// -----------------------------------------------------------------------------
// 7) Resumo + 3 margens da Capa (§3.4)
//    - Projeto e Administrativa: só famílias do projeto (excluem Repasse)
//    - Global: todo o projeto (inclui Repasse e tributos) = (preço−custo)/preço
// -----------------------------------------------------------------------------
export function calcTotais(project) {
  const { premissas, familias } = project;
  const resumo = {};
  for (const nome of ORDEM) resumo[nome] = calcFamilia(nome, familias[nome], premissas);

  const proj = FAMILIAS_PROJETO.reduce(
    (a, n) => ({ custo: a.custo + resumo[n].custo, preco: a.preco + resumo[n].preco }),
    { custo: 0, preco: 0 }
  );
  proj.margem = proj.preco - proj.custo;
  proj.mc = proj.preco ? proj.margem / proj.preco : 0;

  const repasse = resumo[FAMILIA_REPASSE];
  const precoTotal = proj.preco + repasse.preco;
  const custoTotal = proj.custo + repasse.custo;

  const com = premissas.comerciais;
  const admPct = margemAdmPct(com);
  const margens = {
    projetoPct: num(com.margemNegocio),
    projetoRs: num(com.margemNegocio) * proj.preco,
    admPct,
    admRs: admPct * proj.preco,
    globalPct: precoTotal ? (precoTotal - custoTotal) / precoTotal : 0,
    globalRs: precoTotal - custoTotal,
  };

  return { resumo, proj, repasse, precoTotal, custoTotal, margens };
}

// -----------------------------------------------------------------------------
// 8) Fluxo financeiro (§3.5)
//    Receita: cada família faturada pelas parcelas (preço × %parcela no mês).
//    Custo:   mês-base + defasagem do tipo.
//             base = mês da compra da família, EXCETO serviços, que
//             referenciam o mês de entrega = ceil(prazoEntrega/30).
//    Desembolso nunca antes do mês 1 (defasagem negativa de Engenharia é
//    limitada ao mês 1). Horizonte ≥ 12 meses, expande se algo cair além.
// -----------------------------------------------------------------------------
export function ipiDoTipo(tipo, premissas) {
  return num(grupoPorNome(tipo, premissas).ipi);
}

// Três visões do valor de venda por tratamento tributário.
export function calcValoresImposto(project) {
  const { premissas, familias } = project;
  let total = 0, comIPI = 0, semImpostos = 0;
  for (const nome of ORDEM) {
    const fam = familias[nome] || {};
    const ehRepasse = nome === FAMILIA_REPASSE;
    for (const it of itensDe(fam)) {
      const P = calcItem(it, premissas, ehRepasse).precoTotal;
      const tv = tributoVenda(it.tipoMaterial, premissas);
      const ipi = ipiDoTipo(it.tipoMaterial, premissas);
      total += P; comIPI += P * (1 + ipi); semImpostos += P * (1 - tv);
    }
  }
  return { total, comIPI, semImpostos };
}

export function mesEntrega(project) {
  return Math.ceil(num(project.meta.prazoEntregaDias) / 30) || 0;
}

export function calcFluxo(project, { horizonteMin = 12 } = {}) {
  const { premissas, familias } = project;
  const receitaPorMes = {};
  const custoPorMes = {};
  const custoTipoPorMes = {}; // detalhe por tipo, para o hover do gráfico
  let maxMes = horizonteMin;

  for (const nome of ORDEM) {
    const fam = familias[nome] || {};
    const ehRepasse = nome === FAMILIA_REPASSE;
    const calc = calcFamilia(nome, fam, premissas);

    // Receita: preço da família distribuído pelas parcelas.
    for (const p of premissas.parcelas || []) {
      const mes = Math.max(1, Math.round(num(p.mes)) || 1);
      receitaPorMes[mes] = (receitaPorMes[mes] || 0) + calc.preco * num(p.pct);
      if (mes > maxMes) maxMes = mes;
    }

    // Custo: cada item desembolsa no mês de pagamento do seu grupo.
    for (const it of itensDe(fam)) {
      const r = calcItem(it, premissas, ehRepasse);
      const tipo = it.tipoMaterial;
      const mes = Math.max(1, Math.round(num(grupoPorNome(tipo, premissas).mesPagamento)) || 1);
      custoPorMes[mes] = (custoPorMes[mes] || 0) + r.custoTotal;
      (custoTipoPorMes[mes] = custoTipoPorMes[mes] || {})[tipo] =
        (custoTipoPorMes[mes][tipo] || 0) + r.custoTotal;
      if (mes > maxMes) maxMes = mes;
    }
  }

  const linhas = [];
  let acumulado = 0;
  for (let m = 1; m <= maxMes; m++) {
    const entradas = receitaPorMes[m] || 0;
    const saidas = custoPorMes[m] || 0;
    const saldoMensal = entradas - saidas;
    acumulado += saldoMensal;
    linhas.push({ mes: m, entradas, saidas, saldoMensal, saldoAcumulado: acumulado, saidasPorTipo: custoTipoPorMes[m] || {} });
  }

  const totalReceita = linhas.reduce((a, l) => a + l.entradas, 0);
  const totalCusto = linhas.reduce((a, l) => a + l.saidas, 0);
  return { linhas, totalReceita, totalCusto, resultado: totalReceita - totalCusto };
}

// -----------------------------------------------------------------------------
// 9) Validações (guardas "à prova de erro")
// -----------------------------------------------------------------------------
export function validarProjeto(project) {
  const erros = [];
  const somaPct = (project.premissas.parcelas || []).reduce((a, p) => a + num(p.pct), 0);
  if (Math.abs(somaPct - 1) > 1e-6) {
    erros.push({ campo: "parcelas", msg: `A soma das parcelas deve fechar 100% (está em ${(somaPct * 100).toFixed(2)}%).` });
  }
  for (const tipo of gruposNomes(project.premissas)) {
    const div = divisor(tipo, project.premissas, false);
    if (div <= 0) erros.push({ campo: `divisor:${tipo}`, msg: `Divisor inválido (≤ 0) para "${tipo}" — preço não pode ser formado.` });
  }
  return { ok: erros.length === 0, erros };
}
