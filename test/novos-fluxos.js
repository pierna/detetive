const { io } = require('socket.io-client');
const URL = 'http://localhost:3000';
const admin = io(URL), me = io(URL);
let code, res = [];
const ok = (n, c) => res.push((c ? 'PASS' : 'FAIL') + '  ' + n);

admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d =>
      admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));

let eliminei = false;
me.on('game-start', d => { ok('cartas recebidas', d.yourCards.length > 0); });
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
me.on('accusation-result', d => {
  if (d.player === 'T' && !d.correct) {
    eliminei = true;
    // apos ser eliminado, o servidor deve continuar mandando meu estado com cartas
    setTimeout(() => {
      const s2 = io(URL);
      s2.on('game-start', g => {
        const meu = g.state.players.find(p => p.playerId === 'p0');
        ok('eliminado continua com cartas', g.yourCards.length > 0);
        ok('eliminado marcado no estado', !!meu.eliminated && !!meu.position);
        s2.disconnect();
      });
      s2.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {});
    }, 800);
  }
});

me.on('back-to-lobby', () => {
  ok('voltou ao lobby', true);
  admin.emit('debug-room', { code }, d => {
    ok('sala nao esta mais iniciada', !d.started);
    ok('bots removidos', d.players.every(p => !p.id.startsWith('bot-')));
    console.log(res.join('\n'));
    process.exit(0);
  });
});

// quando a partida terminar, pede nova partida
me.on('accusation-result', d => {
  if (d.correct) setTimeout(() => me.emit('back-to-lobby', { code, playerId: 'p0' }), 600);
});
me.on('game-over', () => setTimeout(() => me.emit('back-to-lobby', { code, playerId: 'p0' }), 600));

setTimeout(() => { console.log('TIMEOUT'); console.log(res.join('\n')); process.exit(1); }, 120000);
