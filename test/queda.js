// Queda no meio da partida (roda SEM TEST_MODE): F5 rapido nao gera aviso; quem cai na
// propria vez e anunciado em ~5 s, perde a vez ~20 s depois, e a volta e anunciada.
const { io } = require('socket.io-client');
const { URL } = require('./_ajuda');

let falhas = 0;
const t = (nome, cond) => { console.log((cond ? 'PASS ' : 'FAIL ') + nome); if (!cond) falhas++; };
const em = (s, ev, d) => new Promise(r => s.emit(ev, d, r));
const esperar = ms => new Promise(r => setTimeout(r, ms));

(async () => {
  const a = io(URL), b = io(URL), c = io(URL);
  const { code } = await new Promise(r => a.emit('create-room', r));
  for (const [s, id, ch] of [[a, 'pa', 'scarlet'], [b, 'pb', 'mustard'], [c, 'pc', 'white']]) {
    await em(s, 'join-room', { code, name: id.toUpperCase(), playerId: id, token: 't' + id });
    await em(s, 'pick-character', { code, charId: ch });
  }
  const eventos = [];
  const inicio = Date.now();
  const marca = (tipo, d) => eventos.push({ tipo, s: (Date.now() - inicio) / 1000, ...d });
  c.on('player-connection', d => marca('conexao', d));
  c.on('turn-timeout', d => marca('timeout', d));
  c.on('turn-changed', s => marca('vez', { de: s.players[s.turnIndex].playerId }));

  a.emit('start-game', { code });
  await esperar(500);
  t('partida comeca na vez de A', (eventos.find(e => e.tipo === 'vez') || {}).de === 'pa');

  // B da F5: cai e volta em 1 s
  b.disconnect();
  await esperar(1000);
  await em(io(URL), 'join-room', { code, name: 'PB', playerId: 'pb', token: 'tpb' });

  // A cai de verdade na propria vez
  const queda = (Date.now() - inicio) / 1000;
  a.disconnect();
  await esperar(27000);
  await em(io(URL), 'join-room', { code, name: 'PA', playerId: 'pa', token: 'tpa' });
  await esperar(500);

  const caiu = eventos.filter(e => e.tipo === 'conexao' && !e.connected);
  t('F5 rapido nao gera aviso', !caiu.some(e => e.name === 'PB'));
  const avisoA = caiu.find(e => e.name === 'PA');
  t('queda de A anunciada em ~5 s', avisoA && avisoA.s - queda >= 4 && avisoA.s - queda <= 7);
  const timeout = eventos.find(e => e.tipo === 'timeout');
  t('vez de A passa ~20 s apos o aviso', timeout && timeout.offline && avisoA && Math.abs(timeout.s - avisoA.s - 20) <= 2);
  t('vez foi para B', eventos.filter(e => e.tipo === 'vez').pop().de === 'pb');
  t('volta de A anunciada', eventos.some(e => e.tipo === 'conexao' && e.connected && e.name === 'PA'));
  process.exit(falhas ? 1 : 0);
})();
