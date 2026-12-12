const game = require('../src/game.js');
let ok = 0, fail = 0;
const t = (n, c) => { c ? (ok++, console.log('PASS', n)) : (fail++, console.log('FAIL', n)); };

// eliminado tem a carta -> deve refutar
let room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'arma', id: 'corda', name: 'Corda' }], eliminated: true }
]};
t('eliminado refuta com arma', game.findRefuter(room, 0, 'plum', 'corda', 'adega')?.player.playerId === 'b');

// eliminado tem a sala -> deve refutar
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'sala', id: 'cozinha', name: 'Cozinha' }], eliminated: true }
]};
t('eliminado refuta com sala', game.findRefuter(room, 0, 'plum', 'corda', 'cozinha')?.player.playerId === 'b');

// eliminado tem o suspeito -> deve refutar
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'suspeito', id: 'plum', name: 'Plum' }], eliminated: true }
]};
t('eliminado refuta com suspeito', game.findRefuter(room, 0, 'plum', 'corda', 'adega')?.player.playerId === 'b');

// ninguem tem nada -> null
room = { players: [
  { playerId: 'a', cards: [], eliminated: false },
  { playerId: 'b', cards: [{ type: 'sala', id: 'adega' }], eliminated: true }
]};
t('ninguem refuta quando nao tem', game.findRefuter(room, 0, 'plum', 'corda', 'cozinha') === null);

// sugeridor nao se auto-refuta mesmo eliminado
room = { players: [
  { playerId: 'a', cards: [{ type: 'arma', id: 'corda' }], eliminated: true },
  { playerId: 'b', cards: [], eliminated: false }
]};
t('sugeridor nao se auto-refuta', game.findRefuter(room, 0, 'plum', 'corda', 'adega') === null);

console.log('---', ok, 'passaram,', fail, 'falharam');
process.exit(fail ? 1 : 0);
