import React, { useState, useMemo } from "react";
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip,
  ResponsiveContainer, ReferenceLine, Legend, PieChart, Pie, Cell,
} from "recharts";
import {
  LayoutDashboard, SlidersHorizontal, Layers, LineChart as LineIcon,
  Plus, Trash2, AlertTriangle,
} from "lucide-react";

const C = {
  azulEscuro: "#1F3864", azulMedio: "#2E75B6", azulClaro: "#DDEBF7",
  vermelho: "#C00000", cinza: "#5A6472", cinzaClaro: "#EEF1F5",
  linha: "#D6DEE8", verde: "#1E7A46", papel: "#FFFFFF", fundo: "#F4F6F9",
};
const PIE_CORES = ["#1F3864", "#2E75B6", "#5B9BD5", "#8FAADC", "#B4C7E7", "#C00000", "#7A9E7E"];
const TIPOS = ["Equipamento Importado (Graco)", "Material Nacional", "Serviço", "Despesa"];

const brl = (n) => (isFinite(n) ? n : 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const pct = (n, d = 1) => (isFinite(n) ? n * 100 : 0).toLocaleString("pt-BR", { minimumFractionDigits: d, maximumFractionDigits: d }) + "%";

const item = (descricao, tipoMaterial, qtd, custoUnit) => ({
  descricao, tipoMaterial, qtd, unidade: "Un", custoUnit, icms: "", ipi: "", pisCofins: "",
});

const COMPLEMENTAR = "Itens Complementares";
const FAMILIAS_PROJETO = ["Sala de Tintas", "Tubulação", "Cabine de Aplicação", "Automação", "Periféricos", "Serviços"];
const ORDEM = [...FAMILIAS_PROJETO, COMPLEMENTAR];

const initialFamilias = {
  "Sala de Tintas": {
    mesCompra: 3,
    itens: [
      item("Módulo de bombeamento 5 Triton alum. c/ agit.", TIPOS[0], 1, 67091.66),
      item("Módulo de bombeamento 2 Triton alum. e inox c/ tanques 40L", TIPOS[0], 1, 32609.22),
      item("Conjunto de conexões interligação bombas/proporcionador", TIPOS[0], 1, 500),
    ],
  },
  "Tubulação": { mesCompra: 1, itens: [] },
  "Cabine de Aplicação": {
    mesCompra: 2,
    itens: [
      item("Proporcionador eletrônico 3 cores", TIPOS[0], 1, 127222),
      item("Regulador de fluido manual de baixa", TIPOS[0], 4, 3809.06),
      item("Painel de controle 4 aplic. c/ air flow switch c/ fluido", TIPOS[1], 1, 28694.12),
      item("Conjunto de conexões e acessórios", TIPOS[1], 1, 1000),
      item("Mangueiras montadas 10m", TIPOS[1], 4, 1020.62),
      item("Pistola de aplicação 1,4mm", TIPOS[0], 4, 3757.95),
    ],
  },
  "Automação": { mesCompra: 1, itens: [] },
  "Periféricos": { mesCompra: 1, itens: [] },
  "Serviços": { mesCompra: 1, itens: [] },
  "Itens Complementares": { mesCompra: 1, itens: [] },
};

const initialPremissas = {
  cliente: "Hitachi", crm: "4702", projeto: "Sistema de aplicação airless assistido",
  revisao: "0", responsavel: "Vladimir", prazoEntrega: 150, validade: 30,
  tributos: {
    "Equipamento Importado (Graco)": { icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0 },
    "Material Nacional": { icms: 0.088, pisCofins: 0.0925, ipi: 0.0325, iss: 0 },
    "Serviço": { icms: 0, pisCofins: 0.0925, ipi: 0, iss: 0.04 },
    "Despesa": { icms: 0, pisCofins: 0.0925, ipi: 0, iss: 0.04 },
  },
  comerciais: {
    margemBrutaGlobal: 0.3, frete: 0.02, encargosFinanceiros: 0.0155,
    despesasAdmin: 0.017, comissaoPJ: 0.05, comissaoCLT: 0.0175,
    margemNegociacao: 0, margemComplementar: 0.1,
  },
  defasagem: { "Equipamento Importado (Graco)": 3, "Material Nacional": 1, "Serviço": 0, "Despesa": 0 },
  tipoPagamento: "Personalizado",
  parcelas: [
    { pct: 0.2, mes: 1, descricao: "" }, { pct: 0.2, mes: 2, descricao: "" },
    { pct: 0.2, mes: 3, descricao: "" }, { pct: 0.2, mes: 4, descricao: "" },
    { pct: 0.2, mes: 5, descricao: "" },
  ],
};

function tributoVenda(tipo, trib) {
  const t = trib[tipo];
  if (tipo === "Serviço" || tipo === "Despesa") return t.iss + t.pisCofins;
  return t.icms * (1 + t.ipi) + t.pisCofins;
}
function margemAdmPct(com) {
  return com.frete + com.encargosFinanceiros + com.despesasAdmin + com.comissaoPJ + com.comissaoCLT;
}
function stackComercial(com, ehComplementar) {
  const margem = ehComplementar ? com.margemComplementar : com.margemBrutaGlobal;
  return margem + margemAdmPct(com) + com.margemNegociacao;
}
function divisor(tipo, prem, ehComplementar) {
  return 1 - (tributoVenda(tipo, prem.tributos) + stackComercial(prem.comerciais, ehComplementar));
}
function custoLiqUnit(it) {
  const h = Number(it.custoUnit) || 0;
  const icms = Number(it.icms) || 0, ipi = Number(it.ipi) || 0, pis = Number(it.pisCofins) || 0;
  return h - ((h - h * ipi) * icms + h * ipi) - h * pis;
}
function calcItem(it, prem, ehComplementar) {
  const clu = custoLiqUnit(it);
  const qtd = Number(it.qtd) || 0;
  const custoTotal = clu * qtd;
  const div = divisor(it.tipoMaterial, prem, ehComplementar);
  const precoUnit = div > 0 && clu ? clu / div : 0;
  const precoTotal = precoUnit * qtd;
  return { clu, custoTotal, div, precoUnit, precoTotal, margem: precoTotal - custoTotal };
}
function calcFamilia(nome, fam, prem) {
  const ehComplementar = nome === COMPLEMENTAR;
  let custo = 0, preco = 0;
  const linhas = fam.itens.map((it) => {
    const r = calcItem(it, prem, ehComplementar);
    custo += r.custoTotal; preco += r.precoTotal; return r;
  });
  const margem = preco - custo;
  return { linhas, custo, preco, margem, mc: preco ? margem / preco : 0 };
}

const card = { background: C.papel, border: `1px solid ${C.linha}`, borderRadius: 10 };

function NumInput({ value, onChange, align = "right", suffix, width = 92, step, placeholder }) {
  return (
    <span style={{ position: "relative", display: "inline-block", whiteSpace: "nowrap" }}>
      <input type="number" step={step} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        style={{ width, textAlign: align, padding: "5px 7px", border: `1px solid ${C.linha}`,
          borderRadius: 6, fontSize: 13, fontFamily: "Arial", color: C.azulEscuro, background: "#fff" }} />
      {suffix && <span style={{ marginLeft: 4, color: C.cinza, fontSize: 12 }}>{suffix}</span>}
    </span>
  );
}
function PercentInput({ value, onChange, placeholder, width = 68 }) {
  return (
    <NumInput width={width} suffix="%" step="0.01" placeholder={placeholder}
      value={value === "" ? "" : Math.round(Number(value) * 10000) / 100}
      onChange={(v) => onChange(v === "" ? "" : Number(v) / 100)} />
  );
}
function Pill({ children, color }) {
  return <span style={{ background: color + "22", color, fontSize: 11, fontWeight: 700, padding: "2px 8px", borderRadius: 20, whiteSpace: "nowrap" }}>{children}</span>;
}
function MargemCard({ label, valorPct, valorRs, cor, nota }) {
  return (
    <div style={{ ...card, padding: 16, flex: 1, minWidth: 190 }}>
      <div style={{ fontSize: 12, color: C.cinza, fontWeight: 600, textTransform: "uppercase", letterSpacing: 0.4 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: cor, marginTop: 4 }}>{pct(valorPct)}</div>
      <div style={{ fontSize: 13, color: C.cinza, marginTop: 1 }}>{brl(valorRs)}</div>
      {nota && <div style={{ fontSize: 11, color: C.cinza, marginTop: 4 }}>{nota}</div>}
    </div>
  );
}

function Capa({ prem, resumo, totais }) {
  const { proj, comp, valorTotal, m } = totais;
  const pieData = ORDEM.map((n) => ({ nome: n, valor: resumo[n].preco })).filter((d) => d.valor > 0);
  const totalPie = pieData.reduce((a, b) => a + b.valor, 0) || 1;
  return (
    <div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 14 }}>
        <MargemCard label="Margem de Projeto" valorPct={m.negocioPct} valorRs={m.negocioRs} cor={C.verde} nota="só margem de negócio · sem itens complementares" />
        <MargemCard label="Margem Administrativa" valorPct={m.admPct} valorRs={m.admRs} cor={C.azulMedio} nota="frete, encargos, adm e comissões · sem complementares" />
        <MargemCard label="Margem Global do Projeto" valorPct={m.globalPct} valorRs={m.globalRs} cor={C.azulEscuro} nota="preço − custo líquido, sobre o preço · todo o projeto" />
      </div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        {[["Valor da venda (sem itens complementares)", proj.preco, C.azulEscuro],
          ["Itens complementares", comp.preco, C.azulMedio],
          ["Valor total de todo o projeto", valorTotal, C.azulEscuro]].map(([l, v, cor]) => (
          <div key={l} style={{ ...card, padding: 16, flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 12, color: C.cinza, fontWeight: 600, textTransform: "uppercase" }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: cor, marginTop: 4 }}>{brl(v)}</div>
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "stretch" }}>
        <div style={{ ...card, padding: 0, overflow: "hidden", flex: 2, minWidth: 420 }}>
          <div style={{ padding: "12px 16px", background: C.azulEscuro, color: "#fff", fontWeight: 700, fontSize: 14 }}>Resumo geral da venda</div>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: C.cinzaClaro, color: C.cinza, textAlign: "right" }}>
                <th style={{ textAlign: "left", padding: "9px 16px" }}>Família</th>
                <th style={{ padding: "9px 12px" }}>Custo</th><th style={{ padding: "9px 12px" }}>Preço venda</th>
                <th style={{ padding: "9px 12px" }}>Margem R$</th><th style={{ padding: "9px 16px" }}>Margem líq.</th>
              </tr>
            </thead>
            <tbody>
              {ORDEM.map((nome) => {
                const r = resumo[nome]; const isComp = nome === COMPLEMENTAR;
                return (
                  <tr key={nome} style={{ borderTop: `1px solid ${C.linha}`, textAlign: "right", background: isComp ? C.azulClaro + "66" : "#fff" }}>
                    <td style={{ textAlign: "left", padding: "9px 16px", fontWeight: isComp ? 700 : 500, color: C.azulEscuro }}>
                      {nome}{isComp && <span style={{ marginLeft: 8 }}><Pill color={C.azulMedio}>fora da margem</Pill></span>}
                    </td>
                    <td style={{ padding: "9px 12px" }}>{brl(r.custo)}</td>
                    <td style={{ padding: "9px 12px" }}>{brl(r.preco)}</td>
                    <td style={{ padding: "9px 12px" }}>{brl(r.margem)}</td>
                    <td style={{ padding: "9px 16px" }}>{pct(r.mc)}</td>
                  </tr>
                );
              })}
              <tr style={{ borderTop: `2px solid ${C.azulEscuro}`, textAlign: "right", fontWeight: 800, color: C.azulEscuro }}>
                <td style={{ textAlign: "left", padding: "11px 16px" }}>Total do projeto</td>
                <td style={{ padding: "11px 12px" }}>{brl(proj.custo + comp.custo)}</td>
                <td style={{ padding: "11px 12px" }}>{brl(valorTotal)}</td>
                <td style={{ padding: "11px 12px" }}>{brl(m.globalRs)}</td>
                <td style={{ padding: "11px 16px" }}>{pct(m.globalPct)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div style={{ ...card, padding: 16, flex: 1, minWidth: 300 }}>
          <div style={{ fontWeight: 700, color: C.azulEscuro, marginBottom: 4 }}>Composição do preço por família</div>
          <ResponsiveContainer width="100%" height={230}>
            <PieChart>
              <Pie data={pieData} dataKey="valor" nameKey="nome" cx="50%" cy="50%" outerRadius={78} innerRadius={42}
                label={({ valor }) => pct(valor / totalPie, 0)} labelLine={false}>
                {pieData.map((d, i) => <Cell key={i} fill={d.nome === COMPLEMENTAR ? C.vermelho : PIE_CORES[i % PIE_CORES.length]} />)}
              </Pie>
              <Tooltip formatter={(v) => `${brl(v)} (${pct(v / totalPie)})`} />
            </PieChart>
          </ResponsiveContainer>
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 4 }}>
            {pieData.map((d, i) => (
              <div key={d.nome} style={{ display: "flex", alignItems: "center", gap: 7, fontSize: 12, color: C.cinza }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: d.nome === COMPLEMENTAR ? C.vermelho : PIE_CORES[i % PIE_CORES.length] }} />
                <span style={{ flex: 1 }}>{d.nome}</span><b style={{ color: C.azulEscuro }}>{pct(d.valor / totalPie)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div style={{ fontSize: 12, color: C.cinza, marginTop: 12 }}>
        Margem de Projeto e Margem Administrativa consideram apenas as famílias do projeto (excluem os Itens Complementares).
        A Margem Global cobre todo o projeto e, além dessas duas, embute os tributos de venda e a margem dos complementares.
      </div>
    </div>
  );
}

function Premissas({ prem, set, valorTotal }) {
  const upCom = (k, v) => set({ ...prem, comerciais: { ...prem.comerciais, [k]: v === "" ? 0 : v } });
  const upTrib = (tipo, k, v) => set({ ...prem, tributos: { ...prem.tributos, [tipo]: { ...prem.tributos[tipo], [k]: v === "" ? 0 : v } } });
  const upDef = (tipo, v) => set({ ...prem, defasagem: { ...prem.defasagem, [tipo]: Number(v) || 0 } });
  const upParc = (i, k, v) => set({ ...prem, parcelas: prem.parcelas.map((p, j) => (j === i ? { ...p, [k]: v } : p)) });
  const addParc = () => set({ ...prem, parcelas: [...prem.parcelas, { pct: 0, mes: prem.parcelas.length + 1, descricao: "" }] });
  const delParc = (i) => set({ ...prem, parcelas: prem.parcelas.filter((_, j) => j !== i) });
  const somaPct = prem.parcelas.reduce((a, p) => a + (Number(p.pct) || 0), 0);
  const Row = ({ label, children }) => (
    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "7px 0", borderBottom: `1px solid ${C.linha}` }}>
      <span style={{ fontSize: 13, color: C.cinza }}>{label}</span>{children}
    </div>
  );
  return (
    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(320px,1fr))", gap: 16 }}>
      <div style={{ ...card, padding: 16 }}>
        <div style={{ fontWeight: 700, color: C.azulEscuro, marginBottom: 8 }}>Dados do projeto</div>
        {[["Cliente", "cliente"], ["CRM Nº", "crm"], ["Projeto", "projeto"], ["Responsável", "responsavel"]].map(([l, k]) => (
          <Row key={k} label={l}>
            <input value={prem[k]} onChange={(e) => set({ ...prem, [k]: e.target.value })}
              style={{ border: `1px solid ${C.linha}`, borderRadius: 6, padding: "5px 8px", fontSize: 13, width: 190, textAlign: "right", color: C.azulEscuro }} />
          </Row>
        ))}
        <Row label="Prazo de entrega"><NumInput value={prem.prazoEntrega} onChange={(v) => set({ ...prem, prazoEntrega: Number(v) || 0 })} suffix="dias" /></Row>
        <Row label="Validade da proposta"><NumInput value={prem.validade} onChange={(v) => set({ ...prem, validade: Number(v) || 0 })} suffix="dias" /></Row>
      </div>
      <div style={{ ...card, padding: 16 }}>
        <div style={{ fontWeight: 700, color: C.azulEscuro, marginBottom: 8 }}>Margens e despesas comerciais</div>
        {[["Margem bruta global (negócio)", "margemBrutaGlobal"], ["Frete (interno + cliente)", "frete"],
          ["Encargos financeiros", "encargosFinanceiros"], ["Despesas administrativas", "despesasAdmin"],
          ["Comissão PJ", "comissaoPJ"], ["Comissão CLT + encargos", "comissaoCLT"], ["Margem de negociação", "margemNegociacao"]
        ].map(([l, k]) => (<Row key={k} label={l}><PercentInput value={prem.comerciais[k]} onChange={(v) => upCom(k, v)} /></Row>))}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "9px 8px", marginTop: 8, background: C.azulClaro, borderRadius: 8 }}>
          <span style={{ fontSize: 13, color: C.azulEscuro, fontWeight: 700 }}>Margem complementar
            <div style={{ fontSize: 11, color: C.cinza, fontWeight: 400 }}>substitui a margem bruta nos Itens Complementares</div>
          </span>
          <PercentInput value={prem.comerciais.margemComplementar} onChange={(v) => upCom("margemComplementar", v)} />
        </div>
      </div>
      <div style={{ ...card, padding: 16, gridColumn: "1 / -1" }}>
        <div style={{ fontWeight: 700, color: C.azulEscuro, marginBottom: 10 }}>Parâmetros tributários (por tipo de item)</div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ color: C.cinza, textAlign: "right" }}>
              <th style={{ textAlign: "left", padding: "6px 8px" }}>Tipo de item</th>
              <th style={{ padding: "6px 8px" }}>ICMS</th><th style={{ padding: "6px 8px" }}>PIS/COFINS</th>
              <th style={{ padding: "6px 8px" }}>IPI</th><th style={{ padding: "6px 8px" }}>ISS</th>
              <th style={{ padding: "6px 8px" }}>Defasagem forn.</th><th style={{ padding: "6px 8px" }}>Divisor markup</th>
            </tr>
          </thead>
          <tbody>
            {TIPOS.map((tipo) => {
              const div = divisor(tipo, prem, false);
              return (
                <tr key={tipo} style={{ borderTop: `1px solid ${C.linha}`, textAlign: "right" }}>
                  <td style={{ textAlign: "left", padding: "6px 8px", color: C.azulEscuro, fontWeight: 500 }}>{tipo}</td>
                  <td><PercentInput value={prem.tributos[tipo].icms} onChange={(v) => upTrib(tipo, "icms", v)} /></td>
                  <td><PercentInput value={prem.tributos[tipo].pisCofins} onChange={(v) => upTrib(tipo, "pisCofins", v)} /></td>
                  <td><PercentInput value={prem.tributos[tipo].ipi} onChange={(v) => upTrib(tipo, "ipi", v)} /></td>
                  <td><PercentInput value={prem.tributos[tipo].iss} onChange={(v) => upTrib(tipo, "iss", v)} /></td>
                  <td><NumInput value={prem.defasagem[tipo]} onChange={(v) => upDef(tipo, v)} suffix="mês" width={56} /></td>
                  <td style={{ padding: "6px 8px", fontWeight: 700, color: div > 0 ? C.azulEscuro : C.vermelho }}>{div > 0 ? div.toFixed(4) : "inválido"}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div style={{ ...card, padding: 16, gridColumn: "1 / -1" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10, flexWrap: "wrap", gap: 10 }}>
          <div style={{ fontWeight: 700, color: C.azulEscuro }}>Condições de pagamento</div>
          <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, color: C.cinza }}>
            Forma de pagamento:
            <select value={prem.tipoPagamento} onChange={(e) => set({ ...prem, tipoPagamento: e.target.value })}
              style={{ border: `1px solid ${C.linha}`, borderRadius: 6, padding: "5px 8px", fontSize: 13, color: C.azulEscuro, background: "#fff" }}>
              {["Personalizado", "Por evento / marco", "À vista", "Parcelado"].map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <thead>
            <tr style={{ color: C.cinza, textAlign: "left" }}>
              <th style={{ padding: "6px 8px", width: 90 }}>Parcela</th>
              <th style={{ padding: "6px 8px", width: 100, textAlign: "right" }}>% do valor</th>
              <th style={{ padding: "6px 8px" }}>Descrição / evento</th>
              <th style={{ padding: "6px 8px", width: 120, textAlign: "right" }}>Mês previsto</th>
              <th style={{ padding: "6px 8px", width: 150, textAlign: "right" }}>Valor (R$)</th>
              <th style={{ width: 30 }}></th>
            </tr>
          </thead>
          <tbody>
            {prem.parcelas.map((p, i) => (
              <tr key={i} style={{ borderTop: `1px solid ${C.linha}` }}>
                <td style={{ padding: "6px 8px", color: C.azulEscuro, fontWeight: 500 }}>Parcela {i + 1}</td>
                <td style={{ padding: "6px 8px", textAlign: "right" }}><PercentInput value={p.pct} onChange={(v) => upParc(i, "pct", v === "" ? 0 : v)} /></td>
                <td style={{ padding: "6px 8px" }}>
                  <input value={p.descricao} onChange={(e) => upParc(i, "descricao", e.target.value)} placeholder="ex.: assinatura, entrega, comissionamento"
                    style={{ width: "100%", border: `1px solid ${C.linha}`, borderRadius: 6, padding: "5px 8px", fontSize: 13, color: C.azulEscuro }} />
                </td>
                <td style={{ padding: "6px 8px", textAlign: "right" }}><NumInput value={p.mes} onChange={(v) => upParc(i, "mes", Number(v) || 1)} suffix="mês" width={56} /></td>
                <td style={{ padding: "6px 8px", textAlign: "right", color: C.azulEscuro }}>{brl((Number(p.pct) || 0) * (valorTotal || 0))}</td>
                <td style={{ textAlign: "center" }}>
                  <button onClick={() => delParc(i)} style={{ border: "none", background: "transparent", cursor: "pointer", color: C.cinza }}><Trash2 size={15} /></button>
                </td>
              </tr>
            ))}
            <tr style={{ borderTop: `2px solid ${C.azulEscuro}`, fontWeight: 800, color: somaPct > 1.0001 || somaPct < 0.9999 ? C.vermelho : C.azulEscuro }}>
              <td style={{ padding: "9px 8px" }}>Total</td>
              <td style={{ padding: "9px 8px", textAlign: "right" }}>{pct(somaPct)}</td>
              <td style={{ padding: "9px 8px", fontWeight: 500, color: C.cinza, fontSize: 12 }}>{somaPct > 1.0001 || somaPct < 0.9999 ? "a soma das parcelas deve fechar em 100%" : "ok"}</td>
              <td></td>
              <td style={{ padding: "9px 8px", textAlign: "right" }}>{brl(somaPct * (valorTotal || 0))}</td>
              <td></td>
            </tr>
          </tbody>
        </table>
        <button onClick={addParc} style={{ display: "flex", alignItems: "center", gap: 6, background: C.azulEscuro, color: "#fff", border: "none", borderRadius: 8, padding: "7px 12px", fontSize: 13, fontWeight: 600, cursor: "pointer", marginTop: 12 }}>
          <Plus size={15} /> Adicionar parcela
        </button>
      </div>
    </div>
  );
}

function Familia({ nome, fam, prem, set }) {
  const ehComplementar = nome === COMPLEMENTAR;
  const calc = calcFamilia(nome, fam, prem);
  const up = (idx, k, v) => set({ ...fam, itens: fam.itens.map((it, i) => (i === idx ? { ...it, [k]: v } : it)) });
  const add = () => set({ ...fam, itens: [...fam.itens, item("", TIPOS[0], 1, 0)] });
  const del = (idx) => set({ ...fam, itens: fam.itens.filter((_, i) => i !== idx) });
  const th = (t, w) => <th style={{ padding: "9px 6px", width: w }}>{t}</th>;
  return (
    <div>
      {ehComplementar && (
        <div style={{ ...card, padding: "10px 14px", marginBottom: 12, background: C.azulClaro, display: "flex", gap: 8, alignItems: "center" }}>
          <AlertTriangle size={16} color={C.azulMedio} />
          <span style={{ fontSize: 13, color: C.azulEscuro }}>
            Família de repasse — usa a <b>margem complementar ({pct(prem.comerciais.margemComplementar)})</b> no lugar da margem bruta. Entra no valor total e no fluxo, mas fica fora da margem do projeto.
          </span>
        </div>
      )}
      <div style={{ ...card, padding: 0, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 1080 }}>
          <thead>
            <tr style={{ background: C.cinzaClaro, color: C.cinza, textAlign: "right" }}>
              <th style={{ textAlign: "left", padding: "9px 10px", width: 30 }}>#</th>
              <th style={{ textAlign: "left", padding: "9px 10px" }}>Descrição</th>
              <th style={{ textAlign: "left", padding: "9px 10px" }}>Tipo de material</th>
              {th("Qtd", 46)}{th("Custo unit.", 92)}{th("ICMS", 58)}{th("PIS/COF", 58)}{th("IPI", 58)}
              {th("Custo líq. unit.", 96)}{th("Custo líq. total", 96)}{th("Preço unit.", 96)}{th("Preço total", 100)}{th("MC %", 56)}
              <th style={{ width: 30 }}></th>
            </tr>
          </thead>
          <tbody>
            {fam.itens.length === 0 && (
              <tr><td colSpan={14} style={{ padding: 22, textAlign: "center", color: C.cinza }}>Nenhum item nesta família ainda. Clique em "Adicionar item".</td></tr>
            )}
            {fam.itens.map((it, idx) => {
              const r = calc.linhas[idx]; const graco = it.tipoMaterial === TIPOS[0];
              return (
                <tr key={idx} style={{ borderTop: `1px solid ${C.linha}`, textAlign: "right" }}>
                  <td style={{ textAlign: "left", padding: "6px 10px", color: C.cinza }}>{idx + 1}</td>
                  <td style={{ textAlign: "left", padding: "6px 10px" }}>
                    <input value={it.descricao} onChange={(e) => up(idx, "descricao", e.target.value)} placeholder="Descrição do item"
                      style={{ width: "100%", minWidth: 200, border: "none", fontSize: 12.5, color: C.azulEscuro, background: "transparent", outline: "none" }} />
                  </td>
                  <td style={{ textAlign: "left", padding: "6px 10px" }}>
                    <select value={it.tipoMaterial} onChange={(e) => up(idx, "tipoMaterial", e.target.value)}
                      style={{ border: `1px solid ${C.linha}`, borderRadius: 6, padding: "4px 6px", fontSize: 12, color: C.azulEscuro, background: "#fff" }}>
                      {TIPOS.map((t) => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </td>
                  <td><NumInput value={it.qtd} onChange={(v) => up(idx, "qtd", v)} width={44} /></td>
                  <td><NumInput value={it.custoUnit} onChange={(v) => up(idx, "custoUnit", v)} width={92} /></td>
                  <td><PercentInput value={it.icms} onChange={(v) => up(idx, "icms", v)} placeholder={graco ? "0" : "–"} width={50} /></td>
                  <td><PercentInput value={it.pisCofins} onChange={(v) => up(idx, "pisCofins", v)} placeholder={graco ? "0" : "–"} width={50} /></td>
                  <td><PercentInput value={it.ipi} onChange={(v) => up(idx, "ipi", v)} placeholder={graco ? "0" : "–"} width={50} /></td>
                  <td style={{ padding: "6px 6px", color: C.cinza }}>{brl(r.clu)}</td>
                  <td style={{ padding: "6px 6px", color: C.cinza }}>{brl(r.custoTotal)}</td>
                  <td style={{ padding: "6px 6px", color: C.azulEscuro }}>{brl(r.precoUnit)}</td>
                  <td style={{ padding: "6px 6px", fontWeight: 700, color: C.azulEscuro }}>{brl(r.precoTotal)}</td>
                  <td style={{ padding: "6px 6px", color: r.div > 0 ? C.verde : C.vermelho }}>{pct(r.precoTotal ? r.margem / r.precoTotal : 0)}</td>
                  <td style={{ textAlign: "center" }}>
                    <button onClick={() => del(idx)} style={{ border: "none", background: "transparent", cursor: "pointer", color: C.cinza }}><Trash2 size={15} /></button>
                  </td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr style={{ borderTop: `2px solid ${C.azulEscuro}`, background: C.azulClaro + "55", textAlign: "right", fontWeight: 800, color: C.azulEscuro }}>
              <td colSpan={9} style={{ textAlign: "left", padding: "10px 10px" }}>Totais — {nome}</td>
              <td style={{ padding: "10px 6px" }}>{brl(calc.custo)}</td><td></td>
              <td style={{ padding: "10px 6px" }}>{brl(calc.preco)}</td>
              <td style={{ padding: "10px 6px" }}>{pct(calc.mc)}</td><td></td>
            </tr>
          </tfoot>
        </table>
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 12, flexWrap: "wrap", gap: 10 }}>
        <button onClick={add} style={{ display: "flex", alignItems: "center", gap: 6, background: C.azulEscuro, color: "#fff", border: "none", borderRadius: 8, padding: "8px 14px", fontSize: 13, fontWeight: 600, cursor: "pointer" }}>
          <Plus size={15} /> Adicionar item
        </button>
        <div style={{ fontSize: 12, color: C.cinza, display: "flex", alignItems: "center", gap: 8 }}>
          <span>ICMS / PIS-COFINS / IPI por item descontam o custo (custo líquido) — use em itens Graco.</span>
          <span style={{ marginLeft: 10 }}>Mês de compra:</span>
          <NumInput value={fam.mesCompra} onChange={(v) => set({ ...fam, mesCompra: Number(v) || 1 })} suffix="mês" width={52} />
        </div>
      </div>
    </div>
  );
}

function Fluxo({ prem, familias }) {
  const MESES = 12;
  const mesEntrega = Math.ceil((Number(prem.prazoEntrega) || 0) / 30);
  const receita = Array(MESES).fill(0), custo = Array(MESES).fill(0);
  ORDEM.forEach((nome) => {
    const calc = calcFamilia(nome, familias[nome], prem);
    prem.parcelas.forEach((p) => {
      const m = (Number(p.mes) || 1) - 1;
      if (m >= 0 && m < MESES) receita[m] += calc.preco * (Number(p.pct) || 0);
    });
    const fam = familias[nome];
    fam.itens.forEach((it) => {
      const rc = calcFamilia(nome, { ...fam, itens: [it] }, prem).custo;
      const tipo = it.tipoMaterial;
      const mes = tipo === "Serviço" ? mesEntrega + (prem.defasagem[tipo] || 0) : (Number(fam.mesCompra) || 1) + (prem.defasagem[tipo] || 0);
      custo[Math.min(Math.max(mes - 1, 0), MESES - 1)] += rc;
    });
  });
  let acc = 0;
  const data = Array.from({ length: MESES }, (_, i) => {
    const saldo = receita[i] - custo[i]; acc += saldo;
    return { mes: `M${i + 1}`, Entradas: Math.round(receita[i]), Saidas: -Math.round(custo[i]), Acumulado: Math.round(acc) };
  });
  const totalReceita = receita.reduce((a, b) => a + b, 0);
  const totalCusto = custo.reduce((a, b) => a + b, 0);
  return (
    <div>
      <div style={{ display: "flex", gap: 14, flexWrap: "wrap", marginBottom: 16 }}>
        {[["Total de receitas", totalReceita, C.verde], ["Total de custos", totalCusto, C.vermelho], ["Resultado do projeto", totalReceita - totalCusto, C.azulEscuro]].map(([l, v, cor]) => (
          <div key={l} style={{ ...card, padding: 16, flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 12, color: C.cinza, fontWeight: 600, textTransform: "uppercase" }}>{l}</div>
            <div style={{ fontSize: 22, fontWeight: 800, color: cor, marginTop: 4 }}>{brl(v)}</div>
          </div>
        ))}
      </div>
      <div style={{ ...card, padding: 16, marginBottom: 16 }}>
        <div style={{ fontWeight: 700, color: C.azulEscuro, marginBottom: 12 }}>Fluxo de caixa mensal</div>
        <ResponsiveContainer width="100%" height={320}>
          <ComposedChart data={data} stackOffset="sign" margin={{ top: 10, right: 10, left: 10, bottom: 0 }} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" stroke={C.linha} />
            <XAxis dataKey="mes" tick={{ fontSize: 12, fill: C.cinza }} />
            <YAxis tick={{ fontSize: 11, fill: C.cinza }} tickFormatter={(v) => (v / 1000).toFixed(0) + "k"} />
            <Tooltip formatter={(v) => brl(Math.abs(v))} labelStyle={{ color: C.azulEscuro }} />
            <Legend />
            <ReferenceLine y={0} stroke={C.cinza} />
            <Bar dataKey="Entradas" stackId="fluxo" fill={C.verde} radius={[3, 3, 0, 0]} />
            <Bar dataKey="Saidas" stackId="fluxo" fill={C.vermelho} radius={[0, 0, 3, 3]} />
            <Line dataKey="Acumulado" stroke={C.azulMedio} strokeWidth={2.5} dot={{ r: 3 }} />
          </ComposedChart>
        </ResponsiveContainer>
      </div>
      <div style={{ ...card, padding: 0, overflow: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5, minWidth: 820 }}>
          <thead>
            <tr style={{ background: C.cinzaClaro, color: C.cinza, textAlign: "right" }}>
              <th style={{ textAlign: "left", padding: "9px 12px" }}>Fluxo de caixa</th>
              {data.map((d) => <th key={d.mes} style={{ padding: "9px 8px" }}>{d.mes}</th>)}
            </tr>
          </thead>
          <tbody>
            {[["▲ Entradas", data.map((d) => d.Entradas), C.verde], ["▼ Saídas", data.map((d) => -d.Saidas), C.vermelho]].map(([label, arr, cor]) => (
              <tr key={label} style={{ borderTop: `1px solid ${C.linha}`, textAlign: "right" }}>
                <td style={{ textAlign: "left", padding: "8px 12px", color: cor, fontWeight: 600 }}>{label}</td>
                {arr.map((v, i) => <td key={i} style={{ padding: "8px 8px", color: v ? C.azulEscuro : C.linha }}>{v ? brl(v) : "–"}</td>)}
              </tr>
            ))}
            <tr style={{ borderTop: `2px solid ${C.azulEscuro}`, textAlign: "right", fontWeight: 800 }}>
              <td style={{ textAlign: "left", padding: "9px 12px", color: C.azulEscuro }}>◆ Saldo acumulado</td>
              {data.map((d, i) => <td key={i} style={{ padding: "9px 8px", color: d.Acumulado < 0 ? C.vermelho : C.azulEscuro }}>{brl(d.Acumulado)}</td>)}
            </tr>
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 12, color: C.cinza, marginTop: 10, display: "flex", gap: 6, alignItems: "flex-start" }}>
        <AlertTriangle size={14} color={C.azulMedio} style={{ marginTop: 2, flexShrink: 0 }} />
        <span>Timing dos custos por <b>mês de compra + defasagem do fornecedor</b> (serviço referenciado à entrega). Validar contra casos reais antes de fechar a regra.</span>
      </div>
    </div>
  );
}

export default function App() {
  const [prem, setPrem] = useState(initialPremissas);
  const [familias, setFamilias] = useState(initialFamilias);
  const [aba, setAba] = useState("CAPA");
  const resumo = useMemo(() => {
    const r = {}; ORDEM.forEach((n) => (r[n] = calcFamilia(n, familias[n], prem))); return r;
  }, [familias, prem]);
  const totais = useMemo(() => {
    const proj = FAMILIAS_PROJETO.reduce((a, n) => ({ custo: a.custo + resumo[n].custo, preco: a.preco + resumo[n].preco }), { custo: 0, preco: 0 });
    proj.margem = proj.preco - proj.custo; proj.mc = proj.preco ? proj.margem / proj.preco : 0;
    const comp = resumo[COMPLEMENTAR];
    const valorTotal = proj.preco + comp.preco, custoTotal = proj.custo + comp.custo;
    const com = prem.comerciais;
    const m = {
      negocioPct: com.margemBrutaGlobal, negocioRs: com.margemBrutaGlobal * proj.preco,
      admPct: margemAdmPct(com), admRs: margemAdmPct(com) * proj.preco,
      globalPct: valorTotal ? (valorTotal - custoTotal) / valorTotal : 0, globalRs: valorTotal - custoTotal,
    };
    return { proj, comp, valorTotal, m };
  }, [resumo, prem]);
  const setFam = (nome, fam) => setFamilias({ ...familias, [nome]: fam });
  const abas = [
    { id: "CAPA", label: "Capa", icon: LayoutDashboard },
    { id: "PREMISSAS", label: "Premissas", icon: SlidersHorizontal },
    ...ORDEM.map((n) => ({ id: n, label: n, icon: Layers })),
    { id: "FLUXO", label: "Fluxo financeiro", icon: LineIcon },
  ];
  return (
    <div style={{ fontFamily: "Arial, sans-serif", background: C.fundo, minHeight: "100vh", color: C.azulEscuro }}>
      <div style={{ background: C.azulEscuro, color: "#fff", padding: "14px 22px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <div style={{ width: 34, height: 34, borderRadius: 8, background: C.azulMedio, display: "flex", alignItems: "center", justifyContent: "center", fontWeight: 800 }}>FS</div>
          <div>
            <div style={{ fontWeight: 800, fontSize: 15, letterSpacing: 0.3 }}>Flow Sistem · Formação de Preço</div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>{prem.cliente} · CRM {prem.crm} · Rev {prem.revisao}</div>
          </div>
        </div>
        <div style={{ textAlign: "right", fontSize: 12, opacity: 0.85 }}>
          <div style={{ fontSize: 11, textTransform: "uppercase", letterSpacing: 0.5 }}>Valor total do projeto</div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{brl(totais.valorTotal)}</div>
        </div>
      </div>
      <div style={{ display: "flex", gap: 2, padding: "0 14px", background: "#fff", borderBottom: `1px solid ${C.linha}`, overflowX: "auto" }}>
        {abas.map((a) => {
          const on = aba === a.id; const Icon = a.icon;
          return (
            <button key={a.id} onClick={() => setAba(a.id)} style={{
              display: "flex", alignItems: "center", gap: 6, border: "none", background: "transparent",
              padding: "12px 12px", cursor: "pointer", fontSize: 13, fontFamily: "Arial", whiteSpace: "nowrap",
              fontWeight: on ? 700 : 500, color: on ? C.azulEscuro : C.cinza,
              borderBottom: on ? `3px solid ${C.azulMedio}` : "3px solid transparent" }}>
              <Icon size={15} /> {a.label}
              {a.id === COMPLEMENTAR && <span style={{ marginLeft: 2, width: 6, height: 6, borderRadius: 6, background: C.azulMedio, display: "inline-block" }} />}
            </button>
          );
        })}
      </div>
      <div style={{ padding: 22, maxWidth: 1220, margin: "0 auto" }}>
        {aba === "CAPA" && <Capa prem={prem} resumo={resumo} totais={totais} />}
        {aba === "PREMISSAS" && <Premissas prem={prem} set={setPrem} valorTotal={totais.valorTotal} />}
        {ORDEM.includes(aba) && (
          <div>
            <h2 style={{ fontSize: 18, fontWeight: 800, margin: "0 0 14px" }}>{aba}</h2>
            <Familia nome={aba} fam={familias[aba]} prem={prem} set={(f) => setFam(aba, f)} />
          </div>
        )}
        {aba === "FLUXO" && <Fluxo prem={prem} familias={familias} />}
      </div>
    </div>
  );
}
