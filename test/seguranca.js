// Protecoes do servidor (roda SEM TEST_MODE): ninguem age em nome de outro, rouba vaga,
// palpita fora da sala, esconde carta na refutacao ou expulsa sem ser host.
const { io } = require('socket.io-client');
const { URL } = require('./_ajuda');

let falhas = 0;
const t = (nome, cond) => { console.log((cond ? 'PASS ' : 'FAIL ') + nome); if (!cond) falhas++; };
const em = (s, ev, d) => new Promise(r => {
  const timer = setTimeout(() => r({ semResposta: true }), 1500);
  s.emit(ev, d, x => { clearTimeout(timer); r(x || {}); });
});
const espera = (s, ev, filtro = () => true, ms = 5000) => new Promise(r => {
  const timer = setTimeout(() => { s.off(ev, h); r(null); }, ms);
  const h = d => { if (filtro(d)) { clearTimeout(timer); s.off(ev, h); r(d); } };
  s.on(ev, h);
});

(async () => {
  const a = io(URL), b = io(URL), c = io(URL);
  const { code } = await new Promise(r => a.emit('create-room', r));
  const maos = {};
  for (const [s, id] of [[a, 'pa'], [b, 'pb'], [c, 'pc']]) s.on('game-start', g => { maos[id] = g.yourCards; });

  const r0 = await em(a, 'join-room', { code, name: '<img src=x onerror=alert(1)>', playerId: 'pa', token: 'ta' });
  await em(b, 'join-room', { code, name: 'B', playerId: 'pb', token: 'tb' });
  await em(c, 'join-room', { code, name: 'C', playerId: 'pc', token: 'tc' });
  t('entrou na sala', r0.ok);
  await em(a, 'pick-character', { code, charId: 'scarlet' });
  await em(b, 'pick-character', { code, charId: 'mustard' });
  await em(c, 'pick-character', { code, charId: 'white' });

  t('quem nao e host nao expulsa', !!(await em(b, 'kick-player', { code, targetId: 'pa' })).error);
  t('debug-room fechado', !!(await em(c, 'debug-room', { code })).error);

  let estado = null;
  a.on('turn-changed', s => { estado = s; });
  a.emit('start-game', { code });
  await espera(a, 'turn-changed');
  t('nome sem HTML', !/[<>]/.test(estado.players[0].name));

  // ---- acoes em nome de outro ----
  t('B nao rola o dado na vez de A', !!(await em(b, 'roll-dice', { code, playerId: 'pa' })).error);
  t('palpite fora de sala recusado', !!(await em(a, 'suggestion', { code, suspect: 'plum', weapon: 'corda', room: 'cozinha' })).error);

  // ---- vaga ----
  const intruso = io(URL);
  t('playerId alheio sem token nao entra', !!(await em(intruso, 'join-room', { code, name: 'C', playerId: 'pc', token: 'errado' })).error);
  t('so o nome nao basta', !!(await em(intruso, 'join-room', { code, name: 'C', playerId: 'outro', token: 'x' })).error);
  const c2 = io(URL);
  t('dono reconecta com o token', (await em(c2, 'join-room', { code, name: 'C', playerId: 'pc', token: 'tc' })).ok);

  // ---- refutacao: A anda ate uma sala (B e C so passam a vez) ----
  const socks = { pa: a, pb: b, pc: c2 };
  let sala = null;
  for (let rodada = 0; rodada < 25 && !sala; rodada++) {
    const vez = estado.players[estado.turnIndex].playerId;
    const proxima = espera(a, 'turn-changed');
    if (vez !== 'pa') { socks[vez].emit('end-turn', { code }); await proxima; continue; }
    const rolou = espera(a, 'dice-rolled');
    a.emit('roll-dice', { code });
    const casas = (await rolou).movableCells;
    const alvo = casas.find(x => x.room)
      || casas.sort((p, q) => (Math.abs(p.x - 20) + Math.abs(p.y - 7)) - (Math.abs(q.x - 20) + Math.abs(q.y - 7)))[0];
    if (!alvo) { a.emit('end-turn', { code }); await proxima; continue; }
    await em(a, 'move-to', { code, target: alvo });
    if (alvo.room) sala = alvo.room; else await proxima;
  }
  t('A chegou numa sala', !!sala);
  if (sala) {
    // palpite com uma carta de B (B e o proximo na ordem, entao e ele quem refuta)
    const cartaB = maos.pb.find(x => x.type !== 'sala') || maos.pb[0];
    const outra = (tipo, lista) => lista.find(id => !maos.pb.some(x => x.id === id));
    const palpite = {
      suspect: cartaB.type === 'suspeito' ? cartaB.id : outra('suspeito', ['scarlet', 'mustard', 'white', 'peacock', 'plum', 'green']),
      weapon: cartaB.type === 'arma' ? cartaB.id : outra('arma', ['corda', 'faca', 'castical', 'revolver', 'cano', 'chave']),
      room: sala
    };
    const pedido = espera(b, 'refute-request', d => d.to === 'pb');
    await em(a, 'suggestion', { code, ...palpite });
    t('B foi chamado a refutar', !!(await pedido));
    t('B nao pode dizer "nao tenho"', !!(await em(b, 'refute-submit', { code, cardId: null })).error);
    const foraDoPalpite = maos.pb.find(x => ![palpite.suspect, palpite.weapon, palpite.room].includes(x.id));
    if (foraDoPalpite) t('B nao mostra carta fora do palpite', !!(await em(b, 'refute-submit', { code, cardId: foraDoPalpite.id })).error);
    const valida = maos.pb.find(x => [palpite.suspect, palpite.weapon, palpite.room].includes(x.id));
    const viu = espera(a, 'card-shown');
    t('B refuta com carta valida', (await em(b, 'refute-submit', { code, cardId: valida.id })).ok);
    t('A viu a carta de B', ((await viu) || {}).cardId === valida.id);
  }
  process.exit(falhas ? 1 : 0);
})();
