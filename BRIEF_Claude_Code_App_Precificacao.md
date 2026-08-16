# Brief de construção — App de Formação de Preço (Flow Sistem)

Documento de handoff para uma sessão do **Claude Code** construir a versão de
produção do motor de precificação. O protótipo `FlowPreco.jsx` é a
**implementação de referência** de toda a lógica; este brief descreve as regras,
o modelo de dados, as decisões travadas e o que ainda falta decidir.

---

## 1. Objetivo e escopo

Ferramenta oficial e única para o **comercial de projetos** montar orçamentos.
Escopo confirmado: **motor de preço** — preço, margem e fluxo financeiro.
**Não** gera a proposta `.docx` do cliente (esse é outro elo do ecossistema).

- Moeda: **BRL** apenas (custos já em real, sem câmbio).
- Plataforma: **aplicação web**.
- Operadores: equipe comercial (vários usuários) — precisa ser guiada e à prova de erro.

---

## 2. Decisões travadas

- 7 abas: Capa, Premissas, 6 famílias do projeto + 1 família **Itens Complementares**, Fluxo Financeiro.
- **Itens Complementares** = repasse: mantém os mesmos tributos, mas troca a margem bruta por uma **Margem Complementar** menor (campo em Premissas). Entra no valor total e no fluxo, mas **fica fora da margem do projeto**.
- Capa mostra **três margens**: Margem de Projeto (negócio), Margem Administrativa, Margem Global. As duas primeiras excluem os complementares.
- Capa mostra: valor da venda sem complementares, valor dos complementares, valor total do projeto, resumo por família e **gráfico de pizza** da composição do preço.

---

## 3. Regras de negócio — formação de preço (markup divisor)

Método brasileiro de mark-up divisor. Preço = custo líquido ÷ divisor.

**3.1 Custo líquido do item** (desconta tributos recuperáveis na compra; usado sobretudo em item Graco):
```
custoLiqUnit = custo − (((custo − custo×IPI) × ICMS) + custo×IPI) − custo×PIS/COFINS
```
IPI/ICMS/PIS por item são opcionais (em branco = 0 → custo líquido = custo bruto).

**3.2 Tributo embutido na venda**, por tipo de item:
- Equipamento Importado (Graco) e Material Nacional: `ICMS×(1+IPI) + PIS/COFINS`
- Serviço e Despesa: `ISS + PIS/COFINS`

**3.3 Divisor de markup** (por tipo de item):
```
deduções   = tributoVenda(tipo) + margem + frete + encargos + despAdm + comissãoPJ + comissãoCLT + margemNegociação
divisor     = 1 − deduções
precoUnit   = custoLiqUnit ÷ divisor        (se divisor ≤ 0 → preço inválido)
```
- Famílias do projeto usam `margem = Margem Bruta Global`.
- Itens Complementares usam `margem = Margem Complementar` (só isso muda).

**3.4 Três margens da Capa** (sobre as famílias do projeto, exceto complementares):
- Margem de Projeto (%) = Margem Bruta Global; (R$) = margem × preçoProjeto
- Margem Administrativa (%) = frete + encargos + despAdm + comissãoPJ + comissãoCLT; (R$) = × preçoProjeto
- Margem Global (%) = (preçoTotal − custoLíquidoTotal) ÷ preçoTotal — **todo o projeto**, inclui complementares e tributos.

**3.5 Fluxo financeiro**
- Receita: cada família é faturada pelas **parcelas** (cada parcela tem % e mês previsto). Receita[mês] += preçoFamília × %parcela.
- Custo: cada item entra em `mês de compra da família + defasagem do fornecedor (por tipo)`; serviço é referenciado ao **mês de entrega** (= arredonda(prazoEntrega/30) pra cima). Defasagens padrão: Graco +3, Material Nacional +1, Serviço +0, Despesa +0. **VALIDAR com casos reais.**
- Saldo mensal = entradas − saídas; saldo acumulado = soma corrente.

---

## 4. Modelo de dados

```
Premissas {
  dadosProjeto: { cliente, crm, projeto, revisao, responsavel, prazoEntrega, validade }
  tributos: por tipo → { icms, pisCofins, ipi, iss }
  comerciais: { margemBrutaGlobal, frete, encargosFinanceiros, despesasAdmin,
                comissaoPJ, comissaoCLT, margemNegociacao, margemComplementar }
  defasagem: por tipo → nº de meses
  tipoPagamento: string
  parcelas: [ { pct, mes, descricao } ]
}
Familia (7 no total) {
  nome, mesCompra,
  itens: [ { descricao, tipoMaterial, qtd, unidade, custoUnit, icms?, ipi?, pisCofins? } ]
}
```
Tipos de item: Equipamento Importado (Graco), Material Nacional, Serviço, Despesa.

**Regra inviolável do ecossistema:** códigos/part numbers podem existir internamente,
mas **nunca** vão para documento de cliente. Este app é interno (pode guardar códigos);
a camada de proposta ao cliente é que os oculta.

---

## 5. Estrutura da aplicação (telas)

Espelha o protótipo: Capa (dashboard) · Premissas · 6 famílias + Itens Complementares · Fluxo Financeiro.
Cada família = tabela editável de itens com cálculo ao vivo. Recalcular tudo a cada edição.

---

## 6. Identidade visual

- Fonte: **Arial**.
- Paleta: azul escuro `#1F3864`, azul médio `#2E75B6`, azul claro `#DDEBF7`, vermelho `#C00000`, verde `#1E7A46` (positivos).
- Números em `pt-BR` (R$ e %). Negativos em vermelho.

---

## 7. Questões em aberto (decidir no início do projeto de produção)

1. **Persistência**: onde os orçamentos ficam salvos? (banco central recomendado — Postgres.)
2. **Multiusuário / versionamento**: vários vendedores, revisões por projeto (Rev 0, 1, 2...).
3. **Autenticação / acesso**: quem edita premissas tributárias vs. quem só monta orçamento.
4. **Hospedagem**: servidor interno da Flow ou nuvem (definir com a TI).
5. **Integração Cigam** (futuro): web service (URL + PIN) — origem de preços e CRM. Hoje bloqueado na TI.
6. **Catálogo de equipamentos**: importar de uma base mestre? (elo separado do ecossistema.)

---

## 8. Stack recomendada (sugestão, ajustável)

- Front: **React + Vite + TypeScript**, Recharts (gráficos), reaproveitando a lógica do protótipo.
- Back: **Node + API REST** (ou Next.js full-stack), **PostgreSQL** para projetos/premissas/catálogo.
- Auth: provedor simples (ex.: e-mail corporativo / SSO da Flow).
- Cálculo de preço em **módulo puro e testado** (as fórmulas da seção 3), com testes unitários batendo contra o exemplo Hitachi.

---

## 9. Artefatos de referência a fornecer ao Claude Code

1. `FlowPreco.jsx` — protótipo funcional (implementação de referência das fórmulas e telas).
2. `Proposta_Nova_Planilha.xlsx` — planilha original (fonte de verdade das fórmulas).
3. Este brief.
4. (Opcional) o YAML de memória do ecossistema, para contexto das regras invioláveis.

---

## 10. Como usar no Claude Code

1. Crie uma pasta para o projeto e coloque os 3 artefatos acima dentro (ex.: numa pasta `/docs`).
2. Abra o Claude Code nessa pasta.
3. Primeira instrução sugerida: *"Leia os arquivos em /docs. Vamos construir a versão de produção do app de formação de preço descrita no brief. Comece propondo a arquitetura e o esquema do banco, depois o módulo puro de cálculo com testes contra o exemplo Hitachi, antes de qualquer tela."*
4. Responda às 6 questões em aberto (seção 7) quando o Claude Code perguntar — elas guiam persistência, acesso e hospedagem.
```
