# Progresso do projeto

Última atualização: 2026-12-12

## Onde estamos

O jogo funciona de ponta a ponta: salas com código, lobby, bots completando a mesa, movimento, palpite,
refutação, acusação e volta automática ao lobby. As brechas de regra e segurança do servidor foram
fechadas e o tabuleiro corrigido. O código está no GitHub (`pierna/detetive`); o deploy previsto é o Render (`render.yaml`).

## Próximos passos (em ordem)

1. **Tratar desconexão** — hoje, se um jogador cai no meio da partida, a mesa trava para sempre.
   Ideia: limite de tempo por turno (passa a vez ou um bot assume), aviso de "jogador caiu", e limpar
   salas em andamento que ficaram vazias (hoje nunca são apagadas).
2. **Testes num comando só** — juntar os scripts de `test/` num `npm test`, atualizar o `refuta2.js`
   e cobrir as brechas corrigidas em 2026-12-12.
3. **Bot mais esperto** — deduzir também a partir de palpites que ninguém refutou.
4. **Extras de jogo** — chat ou reações, histórico melhor, espectadores.

## Problemas conhecidos

- Quando o humano erra a última acusação possível, a partida não é marcada como encerrada nem volta ao lobby
  (no caso do bot, volta).
- A lógica de palpite do bot está duplicada em `runBotTurn` e `notifyRoomStart` (`server.js`).
- `test/refuta2.js` ainda espera que eliminado não refute (a regra mudou no commit 64ea44c).
- `test/funcional.js` e `test/regras.js` dependem de sorte e falham de vez em quando.
- Ainda não testado com dois humanos em aparelhos diferentes.

## Feito

- **2026-12-12** — Corrige o tabuleiro: a Adega agora começa em x=20 (antes sobrepunha o Hall) e as casas
  de movimento apagam ao entrar numa sala.
- **2026-12-12** — Revisão geral do projeto e partida de teste no navegador.
- **2026-12-12** — Fecha brechas no servidor: ações presas ao socket, reconexão com token secreto,
  palpite só na sala atual, refutação obrigatória com carta válida, kick só pelo host, nomes sem HTML
  (commit 053d6d4).
- **2026-12-12** — Cria `CLAUDE.md` e este arquivo para acompanhar o progresso; versiona a pasta `test/`.
- **2026-11-15** — Primeira versão jogável e rodada de correções (ver `git log`).
