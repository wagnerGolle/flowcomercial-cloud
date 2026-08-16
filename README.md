# Flow Sistem · Formação de Preço

App interno do time comercial da Flow Sistem para montar cotações de projeto:
**preço, margens, fluxo financeiro e espelho da OC**. Roda 100% offline em um único arquivo HTML
(sem servidor, sem login, sem bibliotecas externas). Versão atual: **v1.0.0**.

## Como usar

- **Comercial:** abra `app/FlowPreco.html` (duplo clique) ou pela pasta de rede.
- **Área técnica:** abra `app/FlowPrecoTecnico.html` — versão sem nenhuma informação comercial.
- **Salvar uma proposta:** menu **Arquivo → Salvar Revisão (HTML)**. O arquivo gerado abre com duplo
  clique já com os dados dentro. Guarde-o na rede — é a proposta salva.
- **Enviar para a engenharia:** **Arquivo → Salvar dados técnicos (HTML)** gera um arquivo no padrão da
  equipe técnica (só cliente, itens e custos).
- **Abrir de novo:** duplo clique no HTML salvo, ou **Arquivo → Abrir Revisão** (aceita `.html` e `.json`).

O rascunho em edição é salvo automaticamente no navegador (localStorage); a **fonte da verdade** é o
arquivo salvo.

## Arquivos

```
app/
  FlowPreco.html            ← app comercial (arquivo de trabalho)
  FlowPrecoTecnico.html     ← app técnico (arquivo de trabalho)
  versoes/                  ← snapshots congelados por versão
    FlowPreco_v1.0.0.html
    FlowPrecoTecnico_v1.0.0.html
engine/                     ← espelho do motor + testes (uso em desenvolvimento)
SCHEMA.md                   ← modelo de dados do JSON de uma proposta
CHANGELOG.md                ← histórico de versões
```

> O app comercial **embute** o app técnico (em base64) para gerar o "Salvar dados técnicos (HTML)".

## Desenvolvimento

Não há build nem dependências. Edite os HTML diretamente. Testes rodam no navegador
(`engine/` + `tests/run.html`), servindo a pasta com `python -m http.server` — o Node não é necessário.

**Ao alterar `FlowPrecoTecnico.html`, re-embuta o base64 no comercial:**

```bash
python -c "import base64,re; \
t=open('app/FlowPrecoTecnico.html',encoding='utf-8').read(); \
b=base64.b64encode(t.encode()).decode(); \
c=open('app/FlowPreco.html',encoding='utf-8').read(); \
open('app/FlowPreco.html','w',encoding='utf-8').write(re.sub(r'const TECNICO_TEMPLATE_B64=\"[^\"]*\";','const TECNICO_TEMPLATE_B64=\"'+b+'\";',c,count=1))"
```

## Fechar uma nova versão

1. Atualize `APP_VERSION` e o rodapé nos dois HTML.
2. Registre as mudanças no `CHANGELOG.md`.
3. Congele as cópias em `app/versoes/FlowPreco_vX.Y.Z.html` (e a técnica).

## Notas de segurança

Por ser um HTML offline, **não há autenticação real** — qualquer proteção viveria dentro do próprio
arquivo (dissuasória, não segura contra quem abre o código). Login/senha de verdade exigiria servidor.
