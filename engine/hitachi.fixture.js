// =============================================================================
// Fixture "golden" — exemplo Hitachi (CRM 4702) transcrito da planilha.
// Números-alvo conferidos célula a célula em Proposta Nova Planilha.xlsx.
// =============================================================================
import { TIPO, FAMILIA_REPASSE } from "./pricing.js";

const item = (descricao, tipoMaterial, qtd, custoUnit) =>
  ({ descricao, tipoMaterial, qtd, unidade: "Un", custoUnit, icms: "", pisCofins: "" });

export const hitachi = {
  schemaVersion: 1,
  meta: {
    cliente: "Hitachi", crm: "4702", projeto: "Sistema de aplicação airless assistido",
    revisao: "0", responsavel: "Vladimir", prazoEntregaDias: 150, validadeDias: 30,
    data: "2026-04-06",
  },
  premissas: {
    grupos: [
      { nome: TIPO.GRACO,       icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0,    mesCompra: 2, mesPagamento: 5 },
      { nome: TIPO.MATERIAL,    icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0,    mesCompra: 1, mesPagamento: 3 },
      { nome: TIPO.SERVICO_ENG, icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 3 },
      { nome: TIPO.SERVICO_TEC, icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 5 },
      { nome: TIPO.DESPESA,     icms: 0,     pisCofins: 0.0925, ipi: 0,      iss: 0.04, mesCompra: 1, mesPagamento: 1 },
    ],
    comerciais: {
      margemNegocio: 0.3, reservaAdministrativa: 0.12, margemRepasse: 0.1,
    },
    tipoPagamento: "Personalizado",
    parcelas: [
      { pct: 0.2, mes: 1, descricao: "" }, { pct: 0.2, mes: 2, descricao: "" },
      { pct: 0.2, mes: 3, descricao: "" }, { pct: 0.2, mes: 4, descricao: "" },
      { pct: 0.2, mes: 5, descricao: "" },
    ],
  },
  familias: {
    "Sala de Tintas": {
      grupos: [
        { titulo: "Módulos de bombeamento", itens: [
          item("Módulo de bombeamento 5 Triton alum. c/ agit.", TIPO.GRACO, 1, 67091.66),
          item("Módulo de bombeamento 2 Triton alum. e inox c/ tanques 40L", TIPO.GRACO, 1, 32609.22),
          item("Conjunto de conexões interligação bombas/proporcionador", TIPO.GRACO, 1, 500),
        ] },
      ],
    },
    "Tubulação": { grupos: [] },
    "Cabine de Aplicação": {
      grupos: [
        { titulo: "Proporcionamento", itens: [
          item("Proporcionador eletrônico 3 cores", TIPO.GRACO, 1, 127222),
          item("Regulador de fluido manual de baixa", TIPO.GRACO, 4, 3809.06),
        ] },
        { titulo: "Aplicação e acessórios", itens: [
          item("Painel de controle 4 aplic. c/ air flow switch c/ fluido", TIPO.MATERIAL, 1, 28694.12),
          item("Conjunto de conexões e acessórios", TIPO.MATERIAL, 1, 1000),
          item("Mangueiras montadas 10m", TIPO.MATERIAL, 4, 1020.62),
          item("Pistola de aplicação 1,4mm", TIPO.GRACO, 4, 3757.95),
        ] },
      ],
    },
    "Automação": { grupos: [] },
    "Periféricos": { grupos: [] },
    "Serviços": { grupos: [] },
    [FAMILIA_REPASSE]: { grupos: [] },
  },
};

// Valores-alvo (da planilha) usados nas asserções.
export const HITACHI_ESPERADO = {
  divisorGraco: 0.39664,
  divisorServico: 0.4475,
  salaCusto: 100200.88,
  salaPreco: 252624.24364663174,
  salaItem1PrecoUnit: 169150.0100847116,
  cabineCusto: 191266.63999999998,
  cabinePreco: 482217.224687374,
  cabineReguladorPrecoTotal: 38413.27148043566,
  projCusto: 291467.52,
  projPreco: 734841.4683340058,
  projMargem: 443373.94833400566,
  margemGlobalPct: 0.60336,
  margemProjetoPct: 0.3,
  margemAdmPct: 0.12,
  // Fluxo (novo modelo: desembolso no mês de pagamento do grupo):
  receitaMensal: 146968.29366680115, // M1..M5
  custoMaterialM3: 33776.6,      // todo o Material Nacional → mês de pagamento 3
  custoGracoM5: 257690.92,       // todo o Graco (Sala + Cabine) → mês de pagamento 5
  saldoAcumuladoFinal: 443373.9483340058,
};
