// Verifica que a carta de SALA pode ser usada para refutar
const { io } = require('socket.io-client');
const srv = 'http://localhost:3000';
const admin = io(srv), me = io(srv);
let code, minhasCartas = [], salaRefutada = null;

admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));

me.on('game-start', d => { minhasCartas = d.yourCards; });

me.on('turn-changed', st => {
  const tp = st.players[st.turnIndex];
  if (tp && tp.playerId === 'p0' && st.phase === 'turn' && st.dice === null)
    setTimeout(() => me.emit('roll-dice', { code, playerId: 'p0' }), 150);
});

me.on('dice-rolled', d => {
  if (d.playerId !== 'p0') return;
  const t = (d.movableCells || []).find(c => c.room) || (d.movableCells || [])[0];
  if (t) me.emit('move-to', { code, playerId: 'p0', target: t });
});

me.on('can-suggest', d => {
  if (d.playerId !== 'p0') return;
  // palpite com suspeito e arma que NAO tenho, para forcar refutacao por outros
  const suspeitos = ['scarlet','mustard','white','peacock','plum','green'].filter(x => !minhasCartas.some(c => c.id === x));
  const armas = ['corda','faca','castical','revolver','cano','chave'].filter(x => !minhasCartas.some(c => c.id === x));
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0',
    suspect: suspeitos[0], weapon: armas[0], room: d.room }), 150);
});

me.on('refute-request', d => {
  if (d.to !== 'p0') return;
  const s = d.suggestion;
  const tenho = minhasCartas.filter(c => c.id === s.suspect || c.id === s.weapon || c.id === s.room);
  if (tenho.length) salaRefutada = tenho[0];
  me.emit('refute-submit', { code, playerId: 'p0', cardId: tenho.length ? tenho[0].id : null });
});

me.on('refute-reveal', d => {
  if (!d.refuted) return;
  if (d.isMine && d.card && d.card.type === 'sala') {
    console.log('PASS - refutei com a carta de SALA:', d.card.name);
    process.exit(0);
  }
});

// caso nao aconteca espontaneamente, testa direto a funcao
setTimeout(() => {
  const game = require('../src/game.js');
  const board = require('../src/board.js');
  // monta uma sala falsa: jogador 1 tem a carta da cozinha
  const room = { players: [
    { playerId: 'a', cards: [{ type: 'suspeito', id: 'plum' }], eliminated: false },
    { playerId: 'b', cards: [{ type: 'sala', id: 'cozinha' }], eliminated: false }
  ]};
  const hit = game.findRefuter(room, 0, 'mustard', 'corda', 'cozinha');
  console.log(hit && hit.card.type === 'sala'
    ? 'PASS - findRefuter encontra carta de SALA (' + hit.card.id + ')'
    : 'FAIL - nao encontrou a carta de sala');
  process.exit(0);
}, 30000);
