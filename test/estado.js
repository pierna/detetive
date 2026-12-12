const { io } = require('socket.io-client');
const s = io('http://localhost:3000');
s.on('connect', () => { s.emit('debug-room', { code: process.argv[2] }, d => { console.log(JSON.stringify(d,null,1)); process.exit(0); }); });
