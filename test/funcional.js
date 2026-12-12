// Testa funcionalidades: palpite, refutacao, acusacao, caderno, reconexao
const { io } = require('socket.io-client');
const URL = require('./_ajuda').URL;
const admin = io(URL), me = io(URL);
let code, results = [];
const ok = (n, c) => { results.push((c ? 'PASS' : 'FAIL') + ' ' + n); };

admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'Tester', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));

let myCards = [], sawRefute = false, sawSuggestion = false, sawAccusation = false;
me.on('game-start', d => { myCards = d.yourCards; ok('recebeu cartas', myCards.length > 0); });
me.on('suggestion-result', () => { sawSuggestion = true; });
me.on('refute-request', d => { if (d.to === 'p0') sawRefute = true; });
require('./_ajuda').refutaComCarta(me, 'p0', () => code);
me.on('accusation-result', () => { sawAccusation = true; });

// joga automaticamente
me.on('turn-changed', st => {
  const tp = st.players[st.turnIndex];
  if (tp && tp.playerId === 'p0' && st.phase === 'turn' && st.dice === null)
    setTimeout(() => me.emit('roll-dice', { code, playerId: 'p0' }), 200);
});
me.on('dice-rolled', d => {
  if (d.playerId !== 'p0') return;
  const t = (d.movableCells || []).find(c => c.room) || (d.movableCells || [])[0];
  if (t) me.emit('move-to', { code, playerId: 'p0', target: t });
});
me.on('can-suggest', d => {
  if (d.playerId !== 'p0') return;
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0', suspect: 'plum', weapon: 'corda', room: d.room }), 200);
});

// espera ate tudo acontecer (bots e dado sao aleatorios), no maximo 2 min
const espera = setInterval(() => { if (sawSuggestion && sawRefute && sawAccusation) fim(); }, 1000);
setTimeout(fim, 120000);
function fim() {
  clearInterval(espera);
  ok('palpite aconteceu', sawSuggestion);
  ok('refutacao pedida', sawRefute);
  ok('acusacao dos bots', sawAccusation);
  // testa reconexao
  const me2 = io(URL);
  me2.emit('join-room', { code, name: 'Tester', playerId: 'p0' }, (res) => {
    ok('reconexao funciona', res && res.ok);
    console.log(results.join('\n'));
    process.exit(0);
  });
}
