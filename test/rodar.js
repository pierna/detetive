// npm test: sobe dois servidores proprios e roda todos os testes de test/*.js em paralelo.
// - servidor em TEST_MODE para os testes antigos (agem em nome do host e usam debug-room)
// - servidor normal para os testes que conferem as protecoes (SEM_TEST_MODE)
// Um teste falha se sair com codigo diferente de 0 ou imprimir FAIL/TIMEOUT.
const { spawn } = require('child_process');
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const PORTA_TESTE = 3901, PORTA_NORMAL = 3902;
const SEM_TEST_MODE = ['seguranca.js', 'queda.js', 'acusacao.js'];
const LIMITE_MS = 150000;
const vivos = []; // servidores abertos, encerrados em qualquer saida
process.on('exit', () => vivos.forEach(s => s.kill()));

function subirServidor(porta, testMode) {
  return new Promise((ok, falha) => {
    const env = { ...process.env, PORT: String(porta), TEST_MODE: testMode ? '1' : '' };
    delete env.OPEN_BROWSER;
    const srv = spawn(process.execPath, ['server.js'], { cwd: RAIZ, env });
    vivos.push(srv);
    srv.stdout.on('data', d => { if (String(d).includes('Servidor rodando')) ok(srv); });
    srv.on('exit', c => falha(new Error('servidor na porta ' + porta + ' saiu com codigo ' + c + ' (porta ocupada?)')));
  });
}

function rodar(arquivo, porta) {
  return new Promise(ok => {
    const inicio = Date.now();
    const p = spawn(process.execPath, [arquivo], { cwd: RAIZ, env: { ...process.env, PORT: String(porta) } });
    let saida = '';
    p.stdout.on('data', d => saida += d);
    p.stderr.on('data', d => saida += d);
    const timer = setTimeout(() => { saida += '\nTIMEOUT do runner'; p.kill(); }, LIMITE_MS);
    p.on('exit', codigo => {
      clearTimeout(timer);
      const passou = codigo === 0 && !/\bFAIL\b|TIMEOUT/.test(saida);
      ok({ arquivo: path.basename(arquivo), passou, segundos: Math.round((Date.now() - inicio) / 1000), saida });
    });
  });
}

(async () => {
  const arquivos = fs.readdirSync(__dirname)
    .filter(f => f.endsWith('.js') && !f.startsWith('_') && f !== 'rodar.js')
    .filter(f => !process.argv[2] || f.includes(process.argv[2])); // npm test -- nome: roda so esse
  await subirServidor(PORTA_TESTE, true);
  await subirServidor(PORTA_NORMAL, false);
  console.log(`Rodando ${arquivos.length} testes em paralelo (ate ${LIMITE_MS / 1000} s)...\n`);

  const resultados = await Promise.all(arquivos.map(f =>
    rodar(path.join(__dirname, f), SEM_TEST_MODE.includes(f) ? PORTA_NORMAL : PORTA_TESTE)));

  for (const r of resultados) {
    console.log(`${r.passou ? 'ok   ' : 'FALHOU'} ${r.arquivo} (${r.segundos} s)`);
    if (!r.passou) console.log(r.saida.trim().split('\n').map(l => '         ' + l).join('\n'));
  }
  const falhas = resultados.filter(r => !r.passou).length;
  console.log(`\n${resultados.length - falhas} passaram, ${falhas} falharam`);
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e.message); process.exit(1); });
