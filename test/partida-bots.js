// Partida completa: 1 humano (so passa a vez) + 2 bots do servidor.
// Uso: node test/partida-bots.js
const { io } = require('socket.io-client');
const URL = process.env.SERVER_URL || 'http://localhost:3000';
const t0 = Date.now();
const sec = () => ((Date.now() - t0) / 1000).toFixed(0) + 's';

const admin = io(URL);
const me = io(URL);
let code = null;

admin.on('connect', () => {
  admin.emit('create-room', ({ code: c }) => {
    code = c;
    console.log('SALA:', code);
    me.emit('join-room', { code, name: 'Humano', playerId: 'p0' }, () => {
      me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
      setTimeout(() => {
        admin.emit('debug-room', { code }, (d) => {
          console.log('Iniciando pelo host:', d.host);
          admin.emit('start-game', { code, playerId: d.host });
        });
      }, 700);
    });
  });
});

me.on('turn-changed', (st) => {
  const tp = st.players[st.turnIndex];
  if (tp && tp.playerId === 'p0' && st.phase === 'turn' && st.dice === null) {
    setTimeout(() => me.emit('roll-dice', { code, playerId: 'p0' }), 300);
  }
});
me.on('dice-rolled', (d) => {
  if (d.playerId !== 'p0') return;
  const t = (d.movableCells || []).find(c => c.room) || (d.movableCells || [])[0];
  if (t) me.emit('move-to', { code, playerId: 'p0', target: t });
});
me.on('can-suggest', (d) => {
  if (d.playerId !== 'p0') return;
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: d.room }), 300);
});
me.on('refute-request', (d) => {
  if (d.to === 'p0') me.emit('refute-submit', { code, playerId: 'p0', cardId: null });
});

let accusations = 0;
me.on('accusation-result', (d) => {
  accusations++;
  console.log('[' + sec() + '] ACUSACAO: ' + d.player + ' -> ' + (d.correct ? 'ACERTOU' : 'errou'));
});
me.on('suggestion-result', (r) => {
  console.log('[' + sec() + '] ' + r.suggester + ' sugeriu ' + r.suspect + '/' + r.weapon +
    ' -> ' + (r.shown ? r.refuterName + ' refutou' : 'ninguem refutou'));
});
me.on('game-over', (d) => {
  console.log('GAME OVER. Solucao:', d.solution.suspeito.name, '/', d.solution.arma.name, '/', d.solution.sala.name);
  finish('todos erraram');
});

let reported = false;
function finish(reason) {
  if (reported) return;
  reported = true;
  console.log('=== FIM (' + reason + ') | ' + sec() + ' | acusacoes: ' + accusations + ' ===');
  process.exit(0);
}
setTimeout(() => {
  admin.emit('debug-room', { code }, (d) => console.log('ESTADO FINAL:', JSON.stringify(d)));
  finish('TIMEOUT 180s');
}, 180000);
