// Tiny relay server: serves the game and relays messages between players in the same room.
const http = require('http'), fs = require('fs'), path = require('path'), zlib = require('zlib');
const { WebSocketServer } = require('ws');
const PORT = process.env.PORT || 3000;
const INDEX = path.join(__dirname, 'public', 'index.html');
let gz = null;
const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200); return res.end('ok'); }
  try {
    if (!gz) gz = zlib.gzipSync(fs.readFileSync(INDEX));
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Encoding': 'gzip', 'Cache-Control': 'no-cache' });
    res.end(gz);
  } catch (e) { res.writeHead(500); res.end('index.html missing'); }
});
const wss = new WebSocketServer({ server, path: '/ws', maxPayload: 16 * 1024 });
const rooms = new Map(); // name -> Set<ws>
let nextId = 1;
const send = (ws, o) => { if (ws.readyState === 1) ws.send(JSON.stringify(o)); };
function leave(ws) {
  const set = rooms.get(ws.room); if (!set) return;
  set.delete(ws); if (!set.size) rooms.delete(ws.room); else set.dirty = true;
  ws.room = null;
}
wss.on('connection', ws => {
  ws.peer = 'p' + (nextId++).toString(36) + Math.random().toString(36).slice(2, 6);
  ws.presence = {}; ws.room = null; ws.bucket = 60; ws.last = Date.now();
  send(ws, { t: 'hello', peer: ws.peer });
  ws.on('message', raw => {
    const now = Date.now(); ws.bucket = Math.min(80, ws.bucket + (now - ws.last) / 25); ws.last = now;
    if (ws.bucket < 1) return; ws.bucket -= 1;
    let m; try { m = JSON.parse(raw); } catch (e) { return; }
    if (m.t === 'join') {
      const name = String(m.room || 'lobby').toLowerCase().replace(/[^a-z0-9_.-]/g, '-').slice(0, 40) || 'lobby';
      leave(ws); ws.room = name;
      if (!rooms.has(name)) rooms.set(name, new Set());
      const set = rooms.get(name); if (set.size >= 8) { send(ws, { t: 'full' }); ws.room = null; return; }
      set.add(ws); set.dirty = true; ws.presence = {};
    } else if (!ws.room) { return; }
    else if (m.t === 'pres' && m.patch && typeof m.patch === 'object') {
      for (const k of Object.keys(m.patch).slice(0, 16)) { const v = m.patch[k]; if (v === null) delete ws.presence[k]; else ws.presence[k] = v; }
      if (JSON.stringify(ws.presence).length > 2048) ws.presence = {};
      rooms.get(ws.room).dirty = true;
    } else if (m.t === 'emit' && typeof m.topic === 'string' && /^[a-z][a-z0-9_.-]{0,47}$/.test(m.topic)) {
      const out = JSON.stringify({ t: 'msg', topic: m.topic, data: m.data, peer: ws.peer });
      for (const c of rooms.get(ws.room)) if (c.readyState === 1) c.send(out);
    }
  });
  ws.on('close', () => leave(ws));
  ws.on('error', () => leave(ws));
});
// Broadcast presence ~15 times a second, only when something changed.
setInterval(() => {
  for (const [, set] of rooms) {
    if (!set.dirty) continue; set.dirty = false;
    const list = [...set].map(c => ({ peer: c.peer, presence: c.presence }));
    const out = JSON.stringify({ t: 'peers', list });
    for (const c of set) if (c.readyState === 1) c.send(out);
  }
}, 66);
server.listen(PORT, () => console.log('Gubby Survival server on http://localhost:' + PORT));
