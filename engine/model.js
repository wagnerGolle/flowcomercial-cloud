// =============================================================================
// Flow Sistem — Modelo de dados / fábricas (o formato do JSON de uma proposta)
// -----------------------------------------------------------------------------
// O arquivo .json exportado/importado pelo app tem exatamente esta forma.
// Ver SCHEMA.md para a documentação campo a campo.
// =============================================================================
import { TIPO, ORDEM, num } from "./pricing.js";

export const SCHEMA_VERSION = 1;

// Grupos "de casa" da Flow: alíquotas + mês de compra e mês de pagamento.
// Cada grupo é também um "tipo de item" selecionável nas famílias.
export function defaultGrupos() {
  return [
    { nome: TIPO.GRACO,       icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0,    mesCompra: 2, mesPagamento: 5 },
    { nome: TIPO.MATERIAL,    icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0,    mesCompra: 1, mesPagamento: 3 },
    { nome: TIPO.SERVICO_ENG, icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 3 },
    { nome: TIPO.SERVICO_TEC, icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 5 },
    { nome: TIPO.DESPESA,     icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 1 },
  ];
}

export function defaultPremissas() {
  return {
    grupos: defaultGrupos(),
    comerciais: {
      margemNegocio: 0.3,
      reservaAdministrativa: 0.12, // resume frete + encargos + adm + comissões
      margemRepasse: 0.1,
    },
    tipoPagamento: "Personalizado",
    parcelas: [{ pct: 1, mes: 1, descricao: "" }],
  };
}

export function emptyGrupo() {
  return { nome: "", icms: 0, pisCofins: 0, ipi: 0, iss: 0, mesCompra: 1, mesPagamento: 1 };
}

export function emptyItem(tipoMaterial = TIPO.GRACO) {
  return { codigo: "", descricao: "", tipoMaterial, qtd: 1, unidade: "Un", custoUnit: 0, icms: "", pisCofins: "", observacoes: "" };
}

export function emptyGrupoFamilia() {
  return { titulo: "", itens: [] };
}

export function emptyFamilias() {
  const f = {};
  for (const nome of ORDEM) f[nome] = { grupos: [] };
  return f;
}

export function emptyProject() {
  return {
    schemaVersion: SCHEMA_VERSION,
    meta: {
      cliente: "", crm: "", projeto: "", revisao: "0", responsavel: "",
      prazoEntregaDias: 120, validadeDias: 30, data: new Date().toISOString().slice(0, 10),
    },
    premissas: defaultPremissas(),
    familias: emptyFamilias(),
  };
}

// --- Import/export -----------------------------------------------------------
export function exportJSON(project) {
  return JSON.stringify(project, null, 2);
}

// Migra JSON do modelo antigo (tributos + defasagem) para o modelo de grupos.
function migraGrupos(rawPrem, base) {
  if (rawPrem && Array.isArray(rawPrem.grupos)) return rawPrem.grupos;
  if (rawPrem && rawPrem.tributos) {
    const tb = rawPrem.tributos;
    const mk = (nome, key, mesPag) => {
      const t = tb[key] || {};
      return { nome, icms: num(t.icms), pisCofins: num(t.pisCofins), ipi: num(t.ipi), iss: num(t.iss), mesCompra: 1, mesPagamento: mesPag };
    };
    const grupos = [
      mk(TIPO.GRACO, "Equipamento Importado (Graco)", 5), mk(TIPO.MATERIAL, "Material Nacional", 3),
      mk(TIPO.SERVICO_ENG, "Serviço", 3), mk(TIPO.SERVICO_TEC, "Serviço", 5), mk(TIPO.DESPESA, "Despesa", 1),
    ];
    (rawPrem.gruposExtra || []).forEach((ex) =>
      grupos.push({ nome: ex.nome, icms: num(ex.icms), pisCofins: num(ex.pisCofins), ipi: num(ex.ipi), iss: num(ex.iss), mesCompra: 1, mesPagamento: 1 }));
    return grupos;
  }
  return base.premissas.grupos;
}

// Migra comerciais do modelo antigo (frete/encargos/adm/comissões) → 3 margens.
function migraComerciais(rp, base) {
  const c = rp.comerciais || {}, b = base.premissas.comerciais;
  const ehAntigo = ("frete" in c) || ("comissaoCLT" in c) || ("comissaoPJ" in c) || ("margemBrutaGlobal" in c);
  if (!ehAntigo) return { ...b, ...c };
  const reserva = num(c.frete) + num(c.encargosFinanceiros) + num(c.despesasAdmin) + num(c.comissaoPJ) + num(c.comissaoCLT) * 1.75;
  return {
    margemNegocio: ("margemBrutaGlobal" in c) ? num(c.margemBrutaGlobal) : b.margemNegocio,
    reservaAdministrativa: reserva,
    margemRepasse: ("margemRepasse" in c) ? num(c.margemRepasse) : b.margemRepasse,
  };
}

// Migra famílias do modelo antigo (itens planos) → grupos de equipamentos.
function migraFamilias(rawFam) {
  const out = {}; rawFam = rawFam || {};
  for (const nome of ORDEM) {
    const rf = rawFam[nome];
    if (rf && Array.isArray(rf.grupos)) out[nome] = { grupos: rf.grupos };
    else if (rf && Array.isArray(rf.itens)) out[nome] = { grupos: rf.itens.length ? [{ titulo: "", itens: rf.itens }] : [] };
    else out[nome] = { grupos: [] };
  }
  return out;
}

// Lê um JSON de proposta e garante que todas as chaves esperadas existam.
export function importJSON(text) {
  const raw = typeof text === "string" ? JSON.parse(text) : text;
  const base = emptyProject();
  const rp = raw.premissas || {};
  return {
    schemaVersion: raw.schemaVersion || SCHEMA_VERSION,
    meta: { ...base.meta, ...(raw.meta || {}) },
    premissas: {
      grupos: migraGrupos(rp, base),
      comerciais: migraComerciais(rp, base),
      tipoPagamento: rp.tipoPagamento || base.premissas.tipoPagamento,
      parcelas: rp.parcelas || base.premissas.parcelas,
    },
    familias: migraFamilias(raw.familias),
  };
}

// Cria a próxima revisão a partir de uma proposta (snapshot imutável).
export function novaRevisao(project) {
  const copia = importJSON(exportJSON(project)); // deep clone
  const rev = parseInt(copia.meta.revisao, 10);
  copia.meta.revisao = String(Number.isFinite(rev) ? rev + 1 : 0);
  copia.meta.data = new Date().toISOString().slice(0, 10);
  return copia;
}
