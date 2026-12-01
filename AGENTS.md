# proxy-print — instruções para agentes

Valem para Claude Code, Codex e Antigravity. Regra nova entra aqui, não no chat.

## Como trabalhar
- Branch por tarefa, PR, merge na main com CI verde. Deploy em prod termina a tarefa (`docs/DEPLOY.md`).
- Teste antes de dizer que funciona: `npm test` (ou o equivalente do projeto) e a skill `smoke-test` depois do deploy.
- Visão e limites do produto: `docs/VISION.md` e `STRATEGY.md`. Proposta fora deles vira hipotético no STRATEGY, não código.
- Trabalho pesado ou que troca de ferramenta: fila e handoff do mission-control (`mc-fila`, `mc-handoff`).

## Funcionários
- **orq-proxy-print** (Maestri): orquestrador, dono do projeto; fala com o hub, não com outros workspaces.
- **diretor-chato** (`.claude/agents/diretor-chato.md`): revisa o PR antes do merge como usuário exigente.
- **test-gap-auditor** (agente global): confere se os testes cobrem o que o PR afirma.
- **smoke-test** (skill): prova o fluxo principal em prod, desktop e mobile.
- **auditar-projeto** (skill): nota e correções antes de entrar na vitrine.

## Decisões do Gustavo
Só produto, gosto, dinheiro, login/senha e o que for irreversível. Pergunte uma vez, com recomendação.
