# Modelo de dados — arquivo `.json` de uma proposta

Cada proposta (uma revisão) é **um arquivo `.json`**. O app importa, recalcula ao vivo
e exporta de volta. Revisões são **snapshots imutáveis** (`novaRevisao`). O importador
migra automaticamente arquivos do modelo antigo (`tributos`+`defasagem`) para `grupos`.

```jsonc
{
  "schemaVersion": 1,
  "meta": {
    "cliente": "Hitachi", "crm": "4702", "projeto": "Sistema de aplicação airless assistido",
    "revisao": "0", "responsavel": "Vladimir",
    "prazoEntregaDias": 150,   // informativo na Capa (não controla mais o fluxo)
    "validadeDias": 30, "data": "2026-04-06"
  },

  "premissas": {
    // Um grupo por linha. Cada grupo é também um "tipo de item" nas famílias.
    // Traz alíquotas + mês de compra e mês de pagamento (absolutos, do projeto).
    "grupos": [
      { "nome": "Equipamento Importado (Graco)", "icms": 0.088, "pisCofins": 0.0925, "ipi": 0.0325, "iss": 0,    "mesCompra": 2, "mesPagamento": 5 },
      { "nome": "Material Nacional",             "icms": 0.088, "pisCofins": 0.0925, "ipi": 0.0325, "iss": 0,    "mesCompra": 1, "mesPagamento": 3 },
      { "nome": "Serviço — Engenharia",          "icms": 0,     "pisCofins": 0.0925, "ipi": 0,      "iss": 0.04, "mesCompra": 1, "mesPagamento": 3 },
      { "nome": "Serviço — Técnico",             "icms": 0,     "pisCofins": 0.0925, "ipi": 0,      "iss": 0.04, "mesCompra": 1, "mesPagamento": 5 },
      { "nome": "Despesa",                       "icms": 0,     "pisCofins": 0.0925, "ipi": 0,      "iss": 0.04, "mesCompra": 1, "mesPagamento": 1 }
      // + quantos grupos o usuário quiser adicionar
    ],

    "comerciais": {
      "margemNegocio": 0.30,
      "reservaAdministrativa": 0.12,  // resume frete+encargos+adm+comissões (sem fator de folha)
      "margemRepasse": 0.10           // substitui a Margem de Negócio nos Itens de Repasse
    },

    "tipoPagamento": "Personalizado",
    "parcelas": [ { "pct": 0.2, "mes": 1, "descricao": "" } ]  // soma dos pct = 1.0
  },

  // 6 famílias do projeto + "Itens de Repasse". Cada família tem GRUPOS de
  // equipamentos; cada grupo tem título + itens. (Sem mesCompra por família.)
  "familias": {
    "Sala de Tintas": {
      "grupos": [
        {
          "uid": "u...",                                   // ID estável do grupo (ensureUids)
          "titulo": "Módulos de bombeamento",
          "qtd": 1,                                        // quantidade do grupo (multiplica os itens no custo e no preço; ausente/0 = 1)
          // "itens" aceita DOIS tipos de nó: item simples (abaixo) e SUBGRUPO:
          //   { "uid":"u...", "sub":true, "codigo":"", "descricao":"Módulo Merkur",
          //     "qtd":1,                  // multiplica os itens filhos (como a qtd do grupo)
          //     "unidade":"CJ", "icms":"", "pisCofins":"", "observacoes":"", "colapsado":false,
          //     "itens":[ ...itens... ] } // custo/preço do subgrupo = soma dos filhos; sem tipoMaterial
          "itens": [
            {
              "uid": "u...",                                 // ID estável do item (refs da OC)
              "codigo": "",                                  // interno
              "descricao": "Módulo de bombeamento 5 Triton…",
              "tipoMaterial": "Equipamento Importado (Graco)", // = nome de um grupo tributário
              "qtd": 1, "unidade": "Un", "custoUnit": 67091.66,
              "icms": "", "pisCofins": "",                   // só quando o custo NÃO é líquido
              "margemNegocio": 0.30,                         // opcional: margem individual (override). Nos Itens de
                                                             // Repasse, sobrepõe a Margem de Repasse.
              // (descH foi descontinuado na v1.5 — a descrição agora tem altura automática)
              "observacoes": ""                              // pop-up (quadrado verde quando preenchido)
            }
          ]
        }
      ]
    },
    "Tubulação": { "grupos": [] }, "Cabine de Aplicação": { "grupos": [] },
    "Automação": { "grupos": [] }, "Periféricos": { "grupos": [] }, "Serviços": { "grupos": [] },
    "Itens de Repasse": { "grupos": [] }
  },

  // Espelho da OC — como a venda é faturada em linhas. A alíquota (NCM) da LINHA
  // governa o preço dos itens alocados nela (revenda barateia; o total muda com a montagem).
  "oc": {
    "linhas": [
      {
        "id": "u...", "descricao": "Sala de Tintas", "ncm": "8424.30.90", "un": "Cj",
        "icms": 0.04, "pisCofins": 0.0925, "iss": 0, "ipi": 0,   // alíquotas da linha (substituem o grupo)
        "mesFaturamento": "",         // mês de faturamento da linha (livre/abreviado; não vai pra capa)
        "qtdOverride": null,          // simulação: se ≠ auto, escala só o Valor Total do espelho
        "itens": ["u...","u..."],     // uids dos itens que compõem a linha (exclusivo entre linhas)
        "dynFamilias": ["Sala de Tintas"], // famílias possuídas por inteiro → item novo entra auto
        "dynGrupos": ["u..."],        // grupos possuídos por inteiro → item novo entra auto
        "qtdGrupos": {"u...": 2},     // unidades de cada grupo NESTA linha (ausente = grupo inteiro).
                                      // Permite dividir um grupo de N unidades entre várias linhas;
                                      // a soma das linhas deve fechar a quantidade do grupo (senão: aviso).
        "fracItens": {"u...": 0.5},   // rateio: fração do item NESTA linha (vence qtdGrupos).
                                      // Ex.: serviço dividido igualmente entre 2 linhas = 0.5 em cada.
        "descH": 96                   // opcional: altura (px) do campo de descrição
      }
    ]
  }
}
```
- **QTD da linha:** 1 se bundle (família/grupo/vários itens); qtd do item se 1 item avulso.
- **Valor Unit.** = preço com ICMS/PIS/ISS embutidos, **sem IPI**. **Valor Total** = Valor Unit × QTD × (1+IPI).
- Item fora de qualquer linha usa o imposto do **grupo** (fallback) e aparece como "não alocado".

## Fórmulas (em `engine/pricing.js`, espelhadas no app)
- **Tributo de venda (unificado):** `ICMS×(1+IPI) + PIS/COFINS + ISS`
  (mercadoria tem ISS=0; serviço tem ICMS=IPI=0 — a mesma fórmula cobre os dois).
- **Divisor:** `1 − (tributoVenda + margemNegócio + reservaAdministrativa)`.
- **Custo líquido do item (multiplicativo):** `custo × (1−ICMS) × (1−PIS/COFINS)`.
- **Preço:** `custoLíquido ÷ divisor`.
- **3 margens da capa:** Projeto = Margem de Negócio; Administrativa = Reserva Administrativa; Global = `(preçoTotal − custoLíqTotal)/preçoTotal`.
- **3 valores da capa:** total (ICMS+PIS embutidos) · com IPI = `Σ preço×(1+IPI)` (por fora) · sem impostos = `Σ preço×(1−tributoVenda)`.
- **Fluxo:** receita = parcelas; **custo de cada item desembolsa no `mesPagamento` do seu grupo** (mês absoluto).

## Arquivos
`engine/pricing.js` (motor) · `engine/model.js` (fábricas + migração) ·
`engine/hitachi.fixture.js` · `engine/pricing.test.js` (27 testes) · `tests/run.html` · `app/FlowPreco.html`.
