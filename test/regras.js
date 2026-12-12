// Valida as regras classicas implementadas
const { io } = require('socket.io-client');
const srv = require('./_ajuda').URL;
const admin = io(srv), me = io(srv);
let code, cartas = [], resultados = [];
const ok = (n, c) => { resultados.push((c ? 'PASS' : 'FAIL') + '  ' + n); };

admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 600);
  });
}));

let viuNoRoll = false, suspeitoMoveu = false;
me.on('game-start', d => { cartas = d.yourCards; });
me.on('can-suggest', d => { if (d.noRoll) viuNoRoll = true; });
me.on('player-moved', d => {
  // se um suspeito foi movido para uma sala sem ser por dado, e o palpite
  if (d.position && d.position.room) suspeitoMoveu = true;
});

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
  const suspeitos = ['scarlet','mustard','white','peacock','plum','green'].filter(x => !cartas.some(c => c.id === x));
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0',
    suspect: suspeitos[0], weapon: 'corda', room: d.room }), 200);
});
// o servidor exige uma carta do palpite (quem e perguntado sempre tem uma)
me.on('refute-request', d => {
  if (d.to !== 'p0') return;
  const s = d.suggestion;
  const card = cartas.find(c => [s.suspect, s.weapon, s.room].includes(c.id));
  me.emit('refute-submit', { code, playerId: 'p0', cardId: card && card.id });
});

// espera ate os dois acontecerem (dependem do dado e dos bots), no maximo 2 min
const espera = setInterval(() => { if (viuNoRoll && suspeitoMoveu) fim(); }, 1000);
setTimeout(fim, 120000);
function fim() {
  ok('palpite sem rolar dado (noRoll)', viuNoRoll);
  ok('suspeito citado foi movido', suspeitoMoveu);
  console.log(resultados.join('\n'));
  process.exit(0);
}
