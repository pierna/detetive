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
      if (++n === 3) setTimeout(() => admin.emit('start-game', { code, playerId: 'p0' }), 600);
    });
    if (i === 0) {
      s.on('turn-changed', st => {
        const tp = st.players[st.turnIndex];
        console.log('TURNO:', tp.name, '| fase:', st.phase, '| dado:', st.dice);
      });
      s.on('dice-rolled', d => {
        console.log('  dado', d.dice, 'por', d.playerId, '| opcoes:', d.movableCells.length);
        if (d.playerId === 'p0') {
          const t = d.movableCells[0];
          if (t) s.emit('move-to', { code, playerId: 'p0', target: t });
        }
      });
      s.on('can-suggest', d => {
        if (d.playerId === 'p0') setTimeout(() => s.emit('suggestion', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: d.room }), 300);
      });
      s.on('refute-request', d => { if (d.to === 'p0') s.emit('refute-submit', { code, playerId: 'p0', cardId: null }); });
    }
  });
}));
setTimeout(() => { admin.emit('debug-room', { code }, d => { console.log('FINAL:', JSON.stringify(d)); process.exit(0); }); }, 25000);
