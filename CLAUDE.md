@AGENTS.md

<!-- mission-control:start -->
## Mission Control (Discord)

Este workspace reporta no canal `#proxy-print`. Use `mc-post` (no PATH), uma linha por evento:

- Início de tarefa: `mc-post proxy-print "▶️ <tarefa>"`
- Fim de tarefa: `mc-post proxy-print "✅ <tarefa> — <resultado>"`
- PR aberto/mergeado: `mc-post proxy-print "🔀 PR #<n> <aberto|mergeado>: <título> <url>"`
- Teste/CI falhando: `mc-post proxy-print "❌ <o que falhou>"`
- Bloqueado esperando decisão: `mc-post proxy-print "🛑 <@313737140511047680> preciso de decisão: <pergunta>"`
- Deploy em prod: `mc-post deploys "🚀 proxy-print: <url> — smoke-test <ok|falhou>"`

Para falar com outro workspace, peça ao hub (`maestri ask` para o agente hub); não fale direto.
Se `mc-post` falhar, siga o trabalho — o feed nunca bloqueia a tarefa.
<!-- mission-control:end -->
