const { io } = require('socket.io-client');
const URL = require('./_ajuda').URL;
const admin = io(URL), me = io(URL);
let code;
admin.on('connect', () => admin.emit('create-room', ({ code: c }) => {
  code = c;
  me.emit('join-room', { code, name: 'T', playerId: 'p0' }, () => {
    me.emit('pick-character', { code, playerId: 'p0', charId: 'scarlet' });
    setTimeout(() => admin.emit('debug-room', { code }, d => admin.emit('start-game', { code, playerId: d.host })), 500);
  });
}));
let cards = [], tentativas = 0, viu = false;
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
  // escolhe cartas que eu NAO tenho -> aumenta chance de alguem refutar
  const suspeitos = ['scarlet','mustard','white','peacock','plum','green'].filter(x => !cards.some(c => c.id === x));
  const armas = ['corda','faca','castical','revolver','cano','chave'].filter(x => !cards.some(c => c.id === x));
  setTimeout(() => me.emit('suggestion', { code, playerId: 'p0',
    suspect: suspeitos[tentativas % suspeitos.length],
    weapon: armas[tentativas % armas.length], room: d.room }), 150);
  tentativas++;
});
require('./_ajuda').refutaComCarta(me, 'p0', () => code);
me.on('refute-reveal', d => {
  // so os MEUS palpites: num palpite entre bots a carta deve mesmo ficar oculta para mim
  if (!d.refuted || d.suggesterName !== 'T') return;
  console.log('REFUTADO por', d.refuterName);
  console.log('  carta visivel para mim:', d.card ? d.card.name : 'OCULTA');
  viu = !!d.card;
  setTimeout(() => { console.log(viu ? 'PASS sugeridor ve a carta' : 'FAIL sugeridor deveria ver'); process.exit(0); }, 100);
});
setTimeout(() => { console.log('TIMEOUT'); process.exit(1); }, 90000);
