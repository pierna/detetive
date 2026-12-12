// Host recarrega a pagina NO MEIO do lobby (antes de iniciar) e depois inicia
const { io } = require('socket.io-client');
const srv = require('./_ajuda').URL;
const admin = io(srv);
let code;
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  const host1 = io(srv);
  host1.emit('join-room', { code, name: 'Host', playerId: 'h0' }, () => {
    host1.emit('pick-character', { code, playerId: 'h0', charId: 'scarlet' });
    setTimeout(() => {
      host1.disconnect(); // host fecha a aba
      setTimeout(() => {
        // host abre de novo e entra no LOBBY (nao no game)
        const host2 = io(srv);
        host2.emit('join-room', { code, name: 'Host', playerId: 'h0' }, (r) => {
          console.log('host2 join:', JSON.stringify(r));
          // agora alguem inicia em nome do host
          setTimeout(() => {
            admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host }));
          }, 500);
        });
        host2.on('game-start', d => {
          console.log('PASS - host2 recebeu game-start, cartas:', d.yourCards.length);
          process.exit(0);
        });
      }, 800);
    }, 600);
  });
}));
setTimeout(() => { console.log('FAIL - host nao recebeu estado'); process.exit(1); }, 25000);
