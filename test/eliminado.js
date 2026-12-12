const { io } = require('socket.io-client');
const URL = 'http://localhost:3000';
const admin = io(URL), me = io(URL);
let code;
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d =>
      admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));
me.on('game-start', d => {
  console.log('cartas iniciais:', d.yourCards.length);
  // acusa errado de proposito para ser eliminado
  setTimeout(() => me.emit('accusation', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: 'cozinha' }), 500);
});
me.on('accusation-result', d => {
  if (d.player !== 'T') return;
  console.log('eliminado:', !d.correct);
  setTimeout(() => {
    const s2 = io(URL);
    s2.on('game-start', g => {
      const meu = g.state.players.find(p => p.playerId === 'p0');
      console.log('cartas apos eliminacao:', g.yourCards.length);
      console.log('flag eliminado:', meu.eliminated);
      console.log('posicao mantida:', JSON.stringify(meu.position));
      console.log(g.yourCards.length > 0 && meu.eliminated ? 'PASS' : 'FAIL');
      process.exit(0);
    });
    s2.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {});
  }, 800);
});
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 20000);
