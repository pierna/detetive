const { io } = require('socket.io-client');
const srv = require('../_ajuda').URL;
const admin = io(srv), me = io(srv);
let code, cartas = [];
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));
me.on('game-start', d => { cartas = d.yourCards; });
me.on('turn-changed', st => {
  const tp = st.players[st.turnIndex];
  if (tp && tp.playerId === 'p0' && st.phase === 'turn' && st.dice === null)
    setTimeout(() => me.emit('roll-dice', { code, playerId: 'p0' }), 200);
});
let testou = false;
me.on('dice-rolled', d => {
  if (d.playerId !== 'p0' || testou) return;
  testou = true;
  const casas = d.movableCells;
  console.log('dado', d.dice, '->', casas.length, 'casas alcancaveis');
  // tenta mover para a casa MAIS PROXIMA (menos passos que o dado)
  const pos = d.movableCells.length ? null : null;
  const alvo = casas[0];
  me.emit('move-to', { code, playerId: 'p0', target: alvo }, (res) => {
    console.log('moveu para', JSON.stringify(alvo), '->', JSON.stringify(res));
    setTimeout(() => process.exit(0), 500);
  });
});
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 25000);
