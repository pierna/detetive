# Progresso do projeto

Atualizado em 2026-12-12. Leia primeiro "Próximos passos"; o histórico está mais abaixo.

## Onde estamos

O jogo funciona de ponta a ponta: salas com código, lobby, bots completando a mesa, movimento, palpite,
refutação, acusação e volta automática ao lobby. O servidor valida as regras, quem cai não trava mais a mesa,
o tabuleiro está corrigido e `npm test` roda tudo (14 testes, ~70 s). O código está no GitHub
(`pierna/detetive`); o deploy previsto é o Render (`render.yaml`), ainda não feito.

## Próximos passos (em ordem de prioridade)

1. **Bot mais esperto** — deduzir também a partir de palpites que ninguém refutou.
2. **Publicar no Render** e testar com duas pessoas em aparelhos diferentes.
3. **Extras de jogo** — chat ou reações, histórico melhor, espectadores.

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
- Fim por acusações erradas: quando sobra 1 vivo, ele vence e todos voltam ao lobby em 12 s; não existe
  partida "sem ninguém vivo" (2026-12-12).
- Testes: `npm test` sobe os próprios servidores (portas 3901/3902); as proteções são testadas no servidor
  normal, o resto em `TEST_MODE`; diagnósticos ficam em `test/ferramentas/`, fora do `npm test` (2026-12-12).

## Problemas conhecidos

- A lógica de palpite do bot está duplicada em `runBotTurn` e `notifyRoomStart` (`server.js`).
- `test/funcional.js` ainda depende de sorte: se um bot vencer cedo, a refutação pode não acontecer.
  Agora ele espera até 2 min pelos eventos, o que deixa a falha rara.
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
  - `npm test`: runner em `test/rodar.js`, testes novos `seguranca.js` e `queda.js`, ajudante `_ajuda.js`,
    diagnósticos movidos para `test/ferramentas/`, `refuta2.js` alinhado à regra atual.
  - Confere o fim por acusações erradas: o "humano não volta ao lobby" anotado na revisão não existia.
    Novo `test/acusacao.js`; remove o ramo "ninguém vivo" (inalcançável) do servidor e o `game-over`
    do cliente; `reveal2.js` passa a olhar só os próprios palpites.
- **2026-11-15:** primeira versão jogável e rodada de correções (ver `git log`).
