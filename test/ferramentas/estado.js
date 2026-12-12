const { io } = require('socket.io-client');
const s = io(require('../_ajuda').URL);
s.on('connect', () => { s.emit('debug-room', { code: process.argv[2] }, d => { console.log(JSON.stringify(d,null,1)); process.exit(0); }); });
