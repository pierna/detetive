// Ajuda comum aos testes: endereco do servidor e refutacao valida.
// O npm test passa a porta em PORT; rodando um script na mao, usa a 3000.
const URL = 'http://localhost:' + (process.env.PORT || 3000);

// responde a refutacao com uma carta do palpite (o servidor recusa "nao tenho").
// getCode: funcao que devolve o codigo da sala (ele so existe depois do create-room)
function refutaComCarta(sock, playerId, getCode) {
  let cartas = [];
  sock.on('game-start', d => { cartas = d.yourCards || []; });
  sock.on('refute-request', d => {
    if (d.to !== playerId) return;
    const s = d.suggestion;
    const c = cartas.find(c => [s.suspect, s.weapon, s.room].includes(c.id));
    sock.emit('refute-submit', { code: getCode(), playerId, cardId: c && c.id });
  });
}

module.exports = { URL, refutaComCarta };
