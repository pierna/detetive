const { io } = require('socket.io-client');
const URL = 'http://localhost:3000';
const admin = io(URL), me = io(URL);
let code;
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 500);
  });
}));
let cards = [];
me.on('game-start', d => { cards = d.yourCards; });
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
  // palpite com uma carta que EU tenho -> eu nao posso refutar, mas outro pode
  const c = cards[0];
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0',
    suspect: c.type === 'suspeito' ? c.id : 'plum',
    weapon: c.type === 'arma' ? c.id : 'corda', room: d.room }), 150);
});
me.on('refute-request', d => { if (d.to === 'p0') me.emit('refute-submit', { code, playerId: 'p0', cardId: null }); });
me.on('refute-reveal', d => {
  console.log('REVEAL recebido:');
  console.log('  refutado:', d.refuted, '| refutador:', d.refuterName);
  console.log('  vejo a carta?', d.card ? d.card.name : 'NAO (oculta)');
  console.log('  sou eu que refutei?', d.isMine);
  process.exit(0);
});
setTimeout(() => { console.log('TIMEOUT sem reveal'); process.exit(1); }, 40000);
