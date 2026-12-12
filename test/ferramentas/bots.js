// Simula uma partida completa com 3 bots jogando ate alguem vencer.
// Uso: node test/bots.js
const { io } = require('socket.io-client');

const URL = require('../_ajuda').URL;
const CHAR_POOL = ['scarlet', 'mustard', 'plum', 'peacock', 'green', 'white'];

const names = ['Bot-Alfa', 'Bot-Beta', 'Bot-Gama'];
const sockets = [];
let code = null;
let turn = 0;

const log = (msg) => console.log('[JOGO]', msg);

function makeBot(i) {
  const s = io(URL);
  const id = 'bot-' + i;
  const b = { s, id, name: names[i], cards: [], charId: CHAR_POOL[i], inRoom: null };

  s.on('game-start', (d) => {
    b.cards = d.yourCards;
    b.state = d.state;
    log(`${b.name} cartas: ${b.cards.map(c => c.name).join(', ')}`);
    if (i === 0) log('--- PARTIDA INICIADA (sala ' + code + ') ---');
  });

  s.on('room-state', (st) => {
    b.state = st;
    if (st.started && st.players[st.turnIndex] && st.players[st.turnIndex].playerId === id) {
      setTimeout(() => myTurn(b), 250);
    }
  });

  s.on('turn-changed', (st) => {
    b.state = st;
    if (st.players[st.turnIndex] && st.players[st.turnIndex].playerId === id) {
      setTimeout(() => myTurn(b), 250);
    }
  });

  s.on('dice-rolled', (d) => {
    if (d.playerId === id) {
      // escolhe celula/aleatoria das alcancaveis, prefere sala
      const rooms = d.movableCells.filter(c => c.room);
      const target = rooms.length ? rooms[Math.floor(Math.random() * rooms.length)]
        : d.movableCells[Math.floor(Math.random() * d.movableCells.length)];
      setTimeout(() => s.emit('move-to', { code, playerId: id, target }), 150);
    }
  });

  s.on('player-moved', (d) => {
    if (d.playerId !== id) return;
    if (!d.position.room) {
      setTimeout(() => s.emit('end-turn', { code, playerId: id }), 150);
    }
  });

  s.on('can-suggest', (d) => {
    if (d.playerId !== id) return;
    // da um palpite com suspeito/arma aleatorios que nao tem na mao
    const chars = ['scarlet','mustard','white','peacock','plum','green'];
    const weps = ['corda','faca','castical','revolver','cano','chave'];
    const notMine = (arr) => arr.filter(c => !b.cards.some(mc => mc.id === c));
    const suspect = notMine(chars)[Math.floor(Math.random() * notMine(chars).length)];
    const weapon = notMine(weps)[Math.floor(Math.random() * notMine(weps).length)];
    setTimeout(() => {
      log(`${b.name} palpita: ${suspect} + ${weapon} em ${d.room}`);
      s.emit('suggestion', { code, playerId: id, suspect, weapon, room: d.room });
    }, 150);
  });

  s.on('refute-request', (d) => {
    if (d.to !== id) return;
    const match = b.cards.find(c => c.id === d.suggestion.suspect || c.id === d.suggestion.weapon);
    s.emit('refute-submit', { code, playerId: id, cardId: match ? match.id : null });
    if (match) log(`${b.name} refutou com ${match.name}`);
  });

  s.on('suggestion-result', (d) => {
    log(`Resultado: ${d.suggester} sugeriu; ${d.shown ? d.refuterName + ' refutou' : 'ninguem refutou'}`);
  });

  s.on('accusation-result', (d) => {
    if (d.correct) {
      log(`*** ${d.player} VENCEU! Solucao: ${JSON.stringify(d.solution)} ***`);
      setTimeout(() => process.exit(0), 500);
    } else {
      log(`${d.player} errou a acusacao (eliminado)`);
    }
  });

  s.on('game-over', (d) => {
    log('Todos erraram. Solucao: ' + JSON.stringify(d.solution));
    setTimeout(() => process.exit(0), 500);
  });

  return b;
}

function myTurn(b) {
  const st = b.state;
  if (!st || st.winner) return;
  // ocasionalmente acusa se ja eliminou muitas possibilidades (simplificado: 10% de chance)
  const me = st.players.find(p => p.playerId === b.id);
  if (me && me.eliminated) {
    b.s.emit('end-turn', { code, playerId: b.id });
    return;
  }
  if (Math.random() < 0.08) {
    const chars = ['scarlet','mustard','white','peacock','plum','green'];
    const weps = ['corda','faca','castical','revolver','cano','chave'];
    const rooms = ['cozinha','musica','jantar','estar','biblioteca','escritorio','hall','lounge','adega'];
    const pick = a => a[Math.floor(Math.random() * a.length)];
    log(`${b.name} ACUSA: ${pick(chars)} + ${pick(weps)} + ${pick(rooms)}`);
    b.s.emit('accusation', { code, playerId: b.id,
      suspect: pick(chars.filter(c => !b.cards.some(mc => mc.id === c))),
      weapon: pick(weps.filter(w => !b.cards.some(mw => mw.id === w))),
      room: pick(rooms.filter(r => !b.cards.some(mr => mr.id === r))) });
    return;
  }
  b.s.emit('roll-dice', { code, playerId: b.id });
}

// setup
const host = makeBot(0);
sockets.push(host);
host.s.on('connect', () => {
  host.s.emit('create-room', ({ code: c }) => {
    code = c;
    log('Sala criada: ' + code);
    host.s.emit('join-room', { code, name: names[0], playerId: 'bot-0' }, () => {
      host.s.emit('pick-character', { code, playerId: 'bot-0', charId: 'scarlet' });
      for (let i = 1; i < 3; i++) {
        const b = makeBot(i);
        sockets.push(b);
        b.s.emit('join-room', { code, name: names[i], playerId: b.id }, () => {
          b.s.emit('pick-character', { code, playerId: b.id, charId: b.charId });
        });
      }
      setTimeout(() => {
        log('Host inicia o jogo');
        host.s.emit('start-game', { code, playerId: 'bot-0' });
      }, 500);
    });
  });
});

setTimeout(() => { console.error('TIMEOUT: partida nao terminou em 90s'); process.exit(1); }, 90000);
