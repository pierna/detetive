# Detetive — instruções para o Claude

Jogo de dedução multiplayer (estilo Clue) em Node + Socket.IO. Visão geral em `README.md`.

## Status atual

@docs/PROGRESSO.md

## Ao começar uma sessão

1. Leia o status acima e diga ao usuário, em 2–3 linhas, onde paramos e qual é o próximo passo sugerido.
2. Rode `git status`: se houver alterações não commitadas, avise antes de mexer em qualquer coisa.

## Ao terminar cada tarefa

1. Rode `npm test` e teste no navegador o que mudou.
2. Atualize `docs/PROGRESSO.md`: mova o item para "Feito" com a data, ajuste "Próximos passos" e "Problemas conhecidos".
3. Faça commit com mensagem em português, no imperativo, sem acento (padrão do histórico: "Corrige ...", "Permite ...").
4. Faça `git push` para o GitHub (`origin/main`) — é o backup do projeto.

Não commite trabalho pela metade ou quebrado; se a tarefa ficou incompleta, registre isso no PROGRESSO e avise.

## Rodar

```powershell
node server.js
```

Abre em http://localhost:3000. No Windows, `JOGAR.bat` faz o mesmo e abre o navegador.

## Testes

```powershell
npm test
```

Sobe sozinho dois servidores (portas 3901 e 3902) e roda todos os `test/*.js` em paralelo, em cerca de 70 s.
Para rodar um só: `npm test -- seguranca`. Mantenha tudo passando antes de cada commit.

- `test/seguranca.js` e `test/queda.js` rodam no servidor normal e conferem as proteções; os demais rodam em
  `TEST_MODE=1` (libera `debug-room` e ações em nome de outros jogadores). Novo teste das proteções: incluir em
  `SEM_TEST_MODE` no `test/rodar.js`.
- `test/_ajuda.js`: endereço do servidor e `refutaComCarta` (o servidor recusa refutar sem carta).
- `test/ferramentas/`: scripts de diagnóstico e demonstração, fora do `npm test`. Rodam contra
  `$env:TEST_MODE='1'; node server.js` na porta 3000.

## Regras do código

- Todo o estado e as regras do jogo ficam no servidor; nunca confie no que o cliente manda.
- Ações usam `socket.data.playerId` (o playerId é público). Reconexão exige o `playerToken` secreto.
- Front em HTML/CSS/JS puro, sem build. Não adicione dependências sem necessidade.
