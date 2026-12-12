# Progresso do projeto

Atualizado em 2026-12-12. Leia primeiro "Próximos passos"; o histórico está mais abaixo.

## Onde estamos

O jogo funciona de ponta a ponta: salas com código, lobby, bots completando a mesa, movimento, palpite,
refutação, acusação e volta automática ao lobby. O servidor valida as regras, quem cai não trava mais a mesa
e o tabuleiro está corrigido. O código está no GitHub (`pierna/detetive`); o deploy previsto é o Render
(`render.yaml`), ainda não feito.

## Próximos passos (em ordem de prioridade)

1. **Testes num comando só** — juntar os scripts de `test/` num `npm test` (sobe o servidor com
   `TEST_MODE=1` sozinho), atualizar o `refuta2.js` e trocar o "não tenho carta" (`cardId: null`) que
   8 scripts ainda mandam na refutação: hoje o servidor recusa, e o jogo espera 45 s pelo tempo da refutação.
   Cobrir também as brechas e a desconexão corrigidas em 2026-12-12.
2. **Fim de partida quando o humano erra a última acusação** — marcar como encerrada e voltar ao lobby,
   como já acontece com o bot.
3. **Bot mais esperto** — deduzir também a partir de palpites que ninguém refutou.
4. **Publicar no Render** e testar com duas pessoas em aparelhos diferentes.
5. **Extras de jogo** — chat ou reações, histórico melhor, espectadores.

## Decisões em vigor

- Backup = git + push para o GitHub ao fim de cada tarefa; sem pasta de cópias (2026-12-12).
- O `playerId` é público; as ações usam o jogador do socket e a reconexão exige o `playerToken` secreto
  do localStorage. Não há reconexão pelo nome (2026-12-12, fechava sequestro de vaga).
- Refutação: quem é perguntado é obrigado a mostrar uma carta do palpite; se o tempo acabar, o servidor
  mostra por ele (2026-12-12).
- `TEST_MODE=1` libera `debug-room` e ações em nome de outros, só para os scripts de `test/` (2026-12-12).
- Tempo de turno de humano: 2 min conectado, 20 s desconectado; refutação: 45 s, ou 5 s se desconectado.
  Queda só é anunciada após 5 s (troca de página e F5 também desconectam) (2026-12-12).
- Partida sem nenhum humano conectado é apagada após 10 min (2026-12-12).
- Adega em x 20–24, com corredor entre ela e o Hall (2026-12-12).

## Problemas conhecidos

- A lógica de palpite do bot está duplicada em `runBotTurn` e `notifyRoomStart` (`server.js`).
- `test/funcional.js` ("acusação dos bots") depende de sorte e falha de vez em quando.
- O tempo de 2 min para quem está conectado mas parado não foi testado ao vivo (mesmo código do caso de 20 s).

## Histórico

- **2026-12-12:**
  - Revisão geral do projeto e partida de teste no navegador.
  - Fecha brechas no servidor: ações presas ao socket, token de reconexão, palpite só na sala atual,
    refutação obrigatória, kick só pelo host, nomes sem HTML.
  - Cria `CLAUDE.md` e este arquivo; versiona a pasta `test/`.
  - Corrige a Adega sobrepondo o Hall e as casas de movimento que ficavam acesas.
  - Trata desconexão: limite de tempo por turno, aviso de queda e volta, limpeza de partidas abandonadas;
    `test/regras.js` passa a refutar com carta válida.
- **2026-11-15:** primeira versão jogável e rodada de correções (ver `git log`).
