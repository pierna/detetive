// Simula: host cria sala, outros entram, host da F5 (reconecta), inicia
const { io } = require('socket.io-client');
const srv = 'http://localhost:3000';
const admin = io(srv);
let code;

admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  console.log('sala:', code);

  // host entra
  const host1 = io(srv);
  host1.emit('join-room', { code, name: 'Host', playerId: 'h0' }, () => {
    host1.emit('pick-character', { code, playerId: 'h0', charId: 'scarlet' });

    // outros jogadores entram
    const o1 = io(srv), o2 = io(srv);
    o1.emit('join-room', { code, name: 'A', playerId: 'a0' }, () => o1.emit('pick-character', { code, playerId: 'a0', charId: 'mustard' }));
    o2.emit('join-room', { code, name: 'B', playerId: 'b0' }, () => o2.emit('pick-character', { code, playerId: 'b0', charId: 'peacock' }));

    setTimeout(() => {
      // HOST DA F5: desconecta e volta
      console.log('host desconecta (simula F5)');
      host1.disconnect();

      setTimeout(() => {
        const host2 = io(srv);
        host2.on('game-start', d => {
          console.log('PASS - host reconectado recebeu game-start, cartas:', d.yourCards.length);
          process.exit(0);
        });
        host2.emit('join-room', { code, name: 'Host', playerId: 'h0' }, (res) => {
          console.log('host voltou:', JSON.stringify(res));
          setTimeout(() => {
            admin.emit('debug-room', { code }, d => {
              console.log('host real na sala:', d.host);
              admin.emit('start-game', { code, playerId: d.host });
            });
          }, 600);
        });
      }, 1500);
    }, 1000);
  });
}));

setTimeout(() => { console.log('FAIL - timeout'); process.exit(1); }, 30000);
