# Changelog — Flow Sistem · Formação de Preço

Registro das versões do app de cotação comercial da Flow Sistem.
Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/); versionamento [semântico](https://semver.org/lang/pt-BR/).

---

## [1.5.1] — 2026-08-13

### Corrigido
- **Não dava para colocar subgrupos nas linhas do Espelho da OC.** A janela de composição da linha ainda tratava
  todo nó como item: o subgrupo aparecia como uma linha inerte e os itens que o compõem nem apareciam. Agora o
  subgrupo aparece como nível próprio (com "× N" e a contagem de itens), seus itens ficam listados abaixo, e
  marcar o subgrupo — ou o grupo, ou a família — seleciona todos os itens que estão dentro dele.
- **Rateio ignorava itens dentro de subgrupos.** Eles agora aparecem na lista, identificados como
  "Subgrupo › Item".

---

## [1.5.0] — 2026-08-03

### Adicionado
- **Subgrupos dentro dos grupos.** Um subgrupo é um *item composto por outros itens*: tem código, descrição,
  observações, quantidade, unidade, ICMS/PIS/COFINS e margem — só não tem tipo de material (quem tem é cada
  item que o compõe). O **custo unitário é a soma dos itens**, a **quantidade do subgrupo multiplica os filhos**
  e os itens podem ser **expandidos ou recolhidos** (▾/▸).
  - **Margem:** editar a margem do subgrupo aplica a todos os seus itens. Se os itens tiverem margens próprias,
    o subgrupo mostra a **resultante ponderada** (em vermelho, como nos demais ajustes individuais).
  - **ICMS/PIS/COFINS:** editar aplica a todos os itens; quando os itens estão diferentes, o campo mostra "≠".
  - Subgrupos entram normalmente no preço, no fluxo, no Espelho da OC e no arquivo de dados técnicos.
- **Levar grupo, subgrupo ou item para outra família** (ícone ↗ na linha): escolha a família e o grupo de
  destino e use **Copiar** ou **Mover**. A cópia recebe identidades novas e é recalculada no destino.
- Arrastar continua funcionando com subgrupos: soltar um **item sobre um subgrupo** o coloca dentro dele;
  arrastar o **subgrupo** reordena o conjunto inteiro.

### Melhorado
- **Descrição com altura automática**: o campo cresce sozinho para mostrar o texto inteiro, sem rolagem e sem
  precisar arrastar (substitui o ajuste manual da versão anterior).

---

## [1.4.1] — 2026-08-03

### Corrigido
- **Mudanças estruturais não chegavam ao rascunho.** Compor os itens de uma linha, ratear, adicionar/remover
  linha ou grupo e reordenar não eram gravados no rascunho do navegador — só passavam a valer depois de
  qualquer digitação seguinte. Quem aplicasse a ação e recarregasse o app perdia o que tinha feito (foi o que
  fez o rateio de serviços parecer que "não funcionava"). Agora toda mudança é salva na hora.

### Melhorado
- O aviso de pendências da OC passa a **sugerir o rateio quando há serviços fora das linhas**, com um botão
  "⚖ Ratear agora" no próprio aviso.
- A janela de composição da linha ganhou o atalho **"⚖ Ratear entre as linhas"**, para acessar o recurso de
  onde a linha é montada.

---

## [1.4.0] — 2026-08-03

### Adicionado
- **Margem individual nos Itens de Repasse.** Cada item de repasse passa a ter a sua própria margem editável
  (antes só era possível a margem única das premissas), com a **mesma sinalização em vermelho** dos demais itens
  e um **botão de redefinir** ao lado da Margem de Repasse, nas Premissas. Os dois botões de redefinir são
  independentes: o da Margem de Negócio não mexe nos repasses e vice-versa.
- **Rateio de itens entre as linhas da OC** (botão "⚖ Ratear itens entre as linhas"). Divide um item
  **igualmente entre todas as linhas** — pensado para os serviços, quando não há uma linha dedicada a eles.
  Os serviços já vêm sugeridos; o valor total do projeto não muda com o rateio. Desfazer devolve o item a uma
  única linha. Itens rateados não entram na contagem de QTD da linha e aparecem marcados em "itens (… rat.)".

---

## [1.3.0] — 2026-08-03

### Adicionado
- **Divisão de grupos entre linhas da OC.** Quando um grupo tem mais de uma unidade, a janela de composição
  ("itens") permite escolher **quantas unidades ficam naquela linha** — o mesmo grupo pode ser faturado em
  linhas diferentes. O contador mostra quantas unidades já estão em outras linhas e avisa, em verde ou
  vermelho, se a divisão fecha, falta ou excede.
- Linha da OC que contém **um único grupo** passa a mostrar **QTD = unidades do grupo** (com o valor unitário
  de uma unidade), em vez de QTD 1 — leitura muito mais natural na OC do cliente.
- Novo alerta de **alocação excedente** (mais unidades nas linhas do que existem no projeto). Unidades que
  faltam continuam saindo na linha "não alocado".
- **A expansão da descrição fica gravada.** A altura ajustada no canto do campo sobrevive à troca de abas e
  à proposta salva (itens das famílias e linhas da OC).
- **Descrição recolhida mostra o texto completo ao passar o mouse** — o balão só aparece quando o texto está
  realmente cortado.

### Corrigido
- **Cost Break Down** não aplicava a quantidade do grupo nas quantidades e preços por item.

---

## [1.2.0] — 2026-08-03

### Corrigido
- **Arquivo de dados técnicos ignorava a quantidade do grupo.** Na importação, o grupo era reconstruído sem o
  campo `qtd`, então quantidades e custos chegavam à equipe técnica sem o multiplicador — fonte de dúvida no
  confronto com a cotação. Agora a quantidade do grupo é preservada e aplicada em todo o arquivo técnico
  (famílias, resumo por tipo e exportação para Excel).

### Adicionado
- **Total por grupo**, em linha própria alinhada às colunas dos itens: custo total e preço total no app de
  cotação; custo total no arquivo técnico (com "(× N)" quando a quantidade do grupo é diferente de 1).
- **Famílias com itens aparecem em negrito** na barra de abas, nos dois apps — mostra de relance onde há escopo.

---

## [1.1.0] — 2026-07-15

Atualização de leitura financeira, organização das famílias e espelho da OC. Motor validado ao centavo
(Hitachi CRM 4702 segue em R$ 734.841,47).

### Margens e capa
- **Margem Bruta** e **Margem de Contribuição** agora são quadros distintos. Margem Bruta = preço − custo
  líquido; **Margem de Contribuição = Margem Bruta − impostos de venda − reserva administrativa**.
  (O que antes se chamava "Margem de Contribuição" era, de fato, a Margem Bruta.)
- No **Resumo geral da venda**, a coluna "MC" passou a se chamar **"Margem %"**.
- **Dois gráficos de composição** na mesma linha do resumo: por **família** e por **grupo de item** (tipo de material).
- **Impostos com 2 casas decimais** no espelho da capa (ex.: PIS/COFINS 9,25% em vez de 9,3%).

### Fluxo do projeto
- Quatro quadros na mesma linha: Total de Receitas, Total de Custos, **Resultado Bruto** (antes "Resultado do
  projeto") e **Resultado Líquido** (= Resultado Bruto − impostos − reserva administrativa; bate com a Margem
  de Contribuição da capa).

### Famílias
- **Quantidade por grupo de itens** (multiplica os itens do grupo no custo e no preço).
- **Reordenar grupos** arrastando (além dos itens).
- Nova coluna **UN** (unidade) após QTD, selecionável: UN, CJ, PCT, H, D.
- Coluna **Código** mais estreita (até ~10 caracteres); **Descrição** com quebra de linha automática.
- Coluna **Custo unit.** mais larga (comporta valores acima de 8 dígitos).

### Espelho da OC
- Nova coluna **Mês fat.** (mês de faturamento) por linha — não aparece na capa.

### Premissas
- Removida a opção "Forma de pagamento" (sem uso).

### Área técnica
- Paridade da **quantidade por grupo** nos custos e no resumo; grupo mostra "× N" quando a quantidade ≠ 1.

---

## [1.0.0] — 2026-07-11

Primeira versão fechada. Entregue como dois arquivos HTML **standalone** (offline, sem servidor, sem login),
abertos por duplo clique ou pela pasta de rede.

### Motor de preço
- Método **markup-divisor**: `preço = custo líquido ÷ divisor`, validado ao centavo contra a planilha
  oficial (exemplo Hitachi CRM 4702 · total R$ 734.841,47).
- Custo líquido **multiplicativo**: `custo × (1−ICMS) × (1−PIS/COFINS)`.
- Tributo de venda unificado: `ICMS×(1+IPI) + PIS/COFINS + ISS`.
- **3 margens**: Margem de Negócio, Reserva Administrativa e Margem de Repasse (Itens de Repasse).

### Estrutura do projeto
- **6 famílias** + Itens de Repasse; cada família com **grupos de equipamentos** e itens.
- **Parâmetros tributários por grupo de item** (alíquotas + mês de compra/pagamento).
- Arrastar itens, copiar item/grupo, observações por item.

### Comercial
- **Margem de Negócio editável por item** (override em vermelho); ícone para redefinir todos.
- **Preço-alvo**: digite o Valor total (ou com IPI) e a Margem de Negócio se ajusta sozinha.
- **Capa**: margens (Negócio, Administrativa, Contribuição), resumo por família, composição em rosca com hover.
- **Fluxo financeiro** mensal (entradas/saídas/saldo), horizonte enxuto até o último mês com movimento.

### Espelho da OC
- Aba dedicada + cópia read-only na Capa. A **alíquota (NCM) da linha governa o preço** dos itens nela
  (ex.: Graco em revenda ICMS 4%/IPI 0% barateia a proposta).
- Composição por família/grupo/item com exclusividade e auto-inclusão de itens novos.
- Quantidade automática (conjunto = 1) com override de simulação; aviso de cobertura; **Cost Break Down**.
- Totais **com impostos** e **sem impostos** em linhas separadas.

### Área técnica
- App exclusivo (`FlowPrecoTecnico.html`) **sem nenhuma informação comercial** (só cliente, itens e custos).
- Resumo por tipo de grupo com código, exportação para **Excel (CSV)** e visualização somente leitura.

### Arquivos e persistência
- **Salvar Revisão (HTML)** e **Salvar dados técnicos (HTML)**: geram HTML autocontido que abre com duplo
  clique já com os dados embutidos.
- Também exporta/importa **JSON** (comercial e técnico) para backup e portabilidade.
- Menu **Arquivo** (dropdown) + Novo projeto + Nova revisão. Revisões são snapshots imutáveis.

---

### Como versionar as próximas
1. Trabalhar nos arquivos de `app/` (`FlowPreco.html`, `FlowPrecoTecnico.html`).
2. Ao mexer no técnico, re-embutir o base64 no comercial (ver README).
3. Subir a versão em `APP_VERSION`, no rodapé de cada app e neste CHANGELOG.
4. Congelar uma cópia em `app/versoes/FlowPreco_vX.Y.Z.html` (e a técnica).
