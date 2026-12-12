// Fim de partida por acusacoes erradas (roda SEM TEST_MODE): A e B erram, C vence por ser o
// ultimo vivo, eliminado nao joga mais e todos voltam ao lobby sozinhos.
const { io } = require('socket.io-client');
const { URL } = require('./_ajuda');

let falhas = 0;
const t = (nome, cond) => { console.log((cond ? 'PASS ' : 'FAIL ') + nome); if (!cond) falhas++; };
const em = (s, ev, d) => new Promise(r => {
  const timer = setTimeout(() => r({ semResposta: true }), 1500);
  s.emit(ev, d, x => { clearTimeout(timer); r(x || {}); });
});
const espera = (s, ev, ms) => new Promise(r => {
  const timer = setTimeout(() => r(null), ms);
  s.once(ev, d => { clearTimeout(timer); r(d); });
});

(async () => {
  const socks = { pa: io(URL), pb: io(URL), pc: io(URL) };
  const { code } = await new Promise(r => socks.pa.emit('create-room', r));
  const maos = {};
  for (const [id, ch] of [['pa', 'scarlet'], ['pb', 'mustard'], ['pc', 'white']]) {
    socks[id].on('game-start', g => { maos[id] = g.yourCards; });
    await em(socks[id], 'join-room', { code, name: id.toUpperCase(), playerId: id, token: 't' + id });
    await em(socks[id], 'pick-character', { code, charId: ch });
  }
  let estado;
  socks.pc.on('turn-changed', s => { estado = s; });
  socks.pa.emit('start-game', { code });
  await espera(socks.pc, 'turn-changed', 3000);

  // acusacao com uma carta da propria mao: com certeza esta errada
  const acusaErrado = (id) => {
    const m = maos[id];
    const de = tipo => (m.find(c => c.type === tipo) || {}).id;
    return em(socks[id], 'accusation', {
      code, suspect: de('suspeito') || 'plum', weapon: de('arma') || 'corda', room: de('sala') || 'cozinha'
    });
  };
  const vez = () => estado.players[estado.turnIndex].playerId;

  t('comeca na vez de A', vez() === 'pa');
  await acusaErrado('pa');
  await new Promise(r => setTimeout(r, 300));
  t('A eliminado, vez de B', vez() === 'pb' && estado.players[0].eliminated);

  const resultados = [];
  socks.pc.on('accusation-result', r => resultados.push(r));
  const lobby = espera(socks.pc, 'back-to-lobby', 20000);
  await acusaErrado('pb');
  await new Promise(r => setTimeout(r, 500));
  const resultado = resultados.find(r => r.lastStanding);
  t('C vence como ultimo vivo', resultado && resultado.lastStanding && resultado.winner === 'PC');
  t('solucao revelada', resultado && resultado.solution && resultado.solution.suspeito);
  t('volta ao lobby sozinho', !!(await lobby));
  process.exit(falhas ? 1 : 0);
})();
