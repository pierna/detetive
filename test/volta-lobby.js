const { io } = require('socket.io-client');
const srv = 'http://localhost:3000';
const admin = io(srv), me = io(srv);
let code, cartas = [], voltou = false;
const t0 = Date.now();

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
    setTimeout(() => me.emit('roll-dice', { code, playerId: 'p0' }), 150);
});
me.on('dice-rolled', d => {
  if (d.playerId !== 'p0') return;
  const t = (d.movableCells || [])[0];
  if (t) me.emit('move-to', { code, playerId: 'p0', target: t });
});
me.on('can-suggest', d => {
  if (d.playerId === 'p0')
    setTimeout(() => me.emit('suggestion', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: d.room }), 150);
});
me.on('refute-request', d => { if (d.to === 'p0') me.emit('refute-submit', { code, playerId: 'p0', cardId: null }); });

me.on('back-to-lobby', (d) => {
  voltou = true;
  const seg = ((Date.now() - t0) / 1000).toFixed(0);
  console.log('PASS - voltou ao lobby automaticamente em', seg + 's | automatico:', d.automatico);
  admin.emit('debug-room', { code }, r => {
    console.log('sala iniciada?', r.started, '| jogadores:', r.players.length);
    process.exit(0);
  });
});

setTimeout(() => { console.log(voltou ? 'ok' : 'FAIL - nao voltou ao lobby'); process.exit(voltou ? 0 : 1); }, 120000);
