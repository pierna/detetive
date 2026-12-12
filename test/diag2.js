const { io } = require('socket.io-client');
const URL = 'http://localhost:3000';
const admin = io(URL);
let code;
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  let n = 0;
  ['Humano','Bot 2','Bot 3'].forEach((name, i) => {
    const s = io(URL);
    s.emit('join-room', { code, name, playerId: 'p'+i }, () => {
      s.emit('pick-character', { code, playerId: 'p'+i, charId: ['scarlet','mustard','peacock'][i] });
      if (++n === 3) setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 600);
    });
    if (i === 0) {
      s.on('turn-changed', st => {
        const tp = st.players[st.turnIndex];
        console.log('TURNO:', tp.name, 'fase:', st.phase, 'dado:', st.dice);
        if (tp.playerId === 'p0' && st.phase === 'turn' && st.dice === null)
          s.emit('roll-dice', { code, playerId: 'p0' });
      });
      s.on('dice-rolled', d => {
        console.log('  dado', d.dice, d.playerId);
        if (d.playerId === 'p0' && d.movableCells.length) s.emit('move-to', { code, playerId: 'p0', target: d.movableCells[0] });
      });
      s.on('can-suggest', d => { if (d.playerId === 'p0') s.emit('suggestion', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: d.room }); });
      s.on('refute-request', d => { if (d.to === 'p0') s.emit('refute-submit', { code, playerId: 'p0', cardId: null }); });
      s.on('accusation-result', d => console.log('  ACUSOU', d.player, d.correct));
      s.on('game-over', () => console.log('  GAME OVER'));
    }
  });
}));
setInterval(() => admin.emit('debug-room', { code }, d => {
  if (d) console.log('  [estado]', d.phase, '| jogadores:', d.players.length);
}), 8000);
setTimeout(() => process.exit(0), 40000);
