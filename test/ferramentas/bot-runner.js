// Processo independente que hospeda bots jogando de verdade.
// Uso: node test/bot-runner.js
// Cria uma sala com 2 bots, imprime o codigo e joga ate o fim.
const { io } = require('socket.io-client');

const URL = process.env.SERVER_URL || require('../_ajuda').URL;
const BOT_NAMES = ['Claude-1', 'Claude-2'];
const BOT_CHARS = ['mustard', 'peacock'];

const log = (...a) => console.log('[BOT]', ...a);

const admin = io(URL);
const bots = [];   // { sock, pid, cards, name }

function makeBot(pid, name) {
  const sock = io(URL);
  const b = { sock, pid, name, cards: [] };
  sock.on('game-start', (d) => {
    b.cards = d.yourCards || [];
    b.state = d.state;
    maybePlay(b);
  });
  sock.on('turn-changed', (st) => {
    b.state = st;
    maybePlay(b);
  });
  sock.on('dice-rolled', (d) => {
    if (d.playerId !== pid) return;
    b.state = b.state || {};
    b.state.movableCells = d.movableCells;
    const rooms = d.movableCells.filter(c => c.room);
    const target = rooms.length ? rooms[0] : d.movableCells[Math.floor(Math.random() * d.movableCells.length)];
    if (target) setTimeout(() => b.sock.emit('move-to', { code: b.code, playerId: pid, target }), 900);
  });
  sock.on('can-suggest', (d) => {
    if (d.playerId !== pid) return;
    const ch = ['scarlet','mustard','white','peacock','plum','green'];
    const wp = ['corda','faca','castical','revolver','cano','chave'];
    const nm = a => a.filter(x => !b.cards.some(c => c.id === x));
    const cs = nm(ch), ws = nm(wp);
    setTimeout(() => b.sock.emit('suggestion', {
      code: b.code, playerId: pid,
      suspect: cs.length ? cs[0] : ch[0],
      weapon: ws.length ? ws[0] : wp[0],
      room: d.room
    }), 900);
  });
  sock.on('refute-request', (d) => {
    if (d.to !== pid) return;
    const m = b.cards.find(c => c.id === d.suggestion.suspect || c.id === d.suggestion.weapon);
    b.sock.emit('refute-submit', { code: b.code, playerId: pid, cardId: m ? m.id : null });
  });
  sock.on('accusation-result', (d) => log('acusacao:', d.player, d.correct ? 'ACERTOU' : 'errou'));
  return b;
}

function maybePlay(b) {
  const st = b.state;
  if (!st || st.winner) return;
  const tp = st.players[st.turnIndex];
  if (!tp || tp.playerId !== b.pid) return;
  if (st.phase !== 'turn' || st.dice !== null) return;
  setTimeout(() => {
    if (b.playing) return;
    b.playing = true;
    b.sock.emit('roll-dice', { code: b.code, playerId: b.pid }, () => {
      setTimeout(() => { b.playing = false; }, 1200);
    });
  }, 1200);
}

// cria a sala com os bots
admin.emit('create-room-with-bots', { bots: BOT_NAMES, charIds: BOT_CHARS }, (res) => {
  if (!res || res.error) {
    console.error('falha ao criar sala', res);
    process.exit(1);
  }
  const code = res.code;
  console.log('=== SALA: ' + code + ' ===');
  console.log('Entre em http://localhost:3000 com o codigo ' + code);

  res.botIds.forEach((pid, i) => {
    const b = makeBot(pid, BOT_NAMES[i]);
    b.code = code;
    bots.push(b);
    b.sock.emit('join-room', { code, name: BOT_NAMES[i], playerId: pid }, () => {
      log(BOT_NAMES[i], 'entrou');
    });
  });

  // vigia: NAO inicia a partida (o humano e o host e quem comanda).
  // apenas mantem os bots reconectados dentro da sala.
  const watcher = setInterval(() => {
    admin.emit('debug-room', { code }, (d) => {
      if (!d || d.error) return;
      if (d.started) {
        bots.forEach((b) => {
          b.sock.emit('join-room', { code, name: b.name, playerId: b.pid }, () => {});
        });
      }
    });
  }, 8000);
});

process.on('SIGINT', () => {
  admin.close();
  bots.forEach(b => b.sock.close());
  process.exit(0);
});
