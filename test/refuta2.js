const { io } = require('socket.io-client');
const game = require('../src/game.js');
// testa varios cenarios de refutacao
let ok = 0, fail = 0;
const t = (nome, cond) => { cond ? (ok++, console.log('PASS', nome)) : (fail++, console.log('FAIL', nome)); };

// 1) refutador tem a carta da SALA
let room = { players: [
  { playerId: 'a', cards: [{ type: 'suspeito', id: 'plum' }], eliminated: false },
  { playerId: 'b', cards: [{ type: 'sala', id: 'cozinha' }], eliminated: false }
]};
t('sala refuta', game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha')?.card.type === 'sala');

// 2) refutador tem a ARMA
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'arma', id: 'corda' }], eliminated: false }
]};
t('arma refuta', game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha')?.card.type === 'arma');

// 3) refutador tem o SUSPEITO
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'suspeito', id: 'mustard' }], eliminated: false }
]};
t('suspeito refuta', game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha')?.card.type === 'suspeito');

// 4) ninguem tem nada
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'sala', id: 'adega' }], eliminated: false }
]};
t('ninguem refuta', game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha') === null);

// 5) o proprio sugeridor nao se refuta
room = { players: [
  { playerId: 'a', cards: [{ type: 'sala', id: 'cozinha' }], eliminated: false },
  { playerId: 'b', cards: [], eliminated: false }
]};
t('sugeridor nao se auto-refuta', game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha') === null);

// 6) eliminado continua refutando (so perde o direito de jogar; regra desde o commit 64ea44c)
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'sala', id: 'cozinha' }], eliminated: true }
]};
t('eliminado continua refutando', (game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha') || {}).player === room.players[1]);

console.log('---', ok, 'passaram,', fail, 'falharam');
process.exit(fail ? 1 : 0);
