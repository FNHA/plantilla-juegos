// Prueba de tele + 2 móviles en navegadores reales (Chrome), con cifrado y conexión de verdad.
// Local (por defecto): levanta un broker MQTT en 127.0.0.1:8888 y sirve docs/ en http://127.0.0.1:8090.
// En directo: URL=https://fnha.github.io/plantilla-juegos/ node moviles.mjs   (usa los repetidores públicos)
import { chromium } from 'playwright';
import { spawn } from 'child_process';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const here = path.dirname(fileURLToPath(import.meta.url));
const LIVE = !!process.env.URL;
let URL = process.env.URL || 'http://127.0.0.1:8090/';
const out = { pasos: [], errores: [] };
const ok = (paso, bien, extra) => { out.pasos.push({ paso, bien, ...(extra || {}) }); if (!bien) out.errores.push(paso); };
let broker = null, server = null;
if (!LIVE) {
  broker = spawn(process.execPath, [path.join(here, 'broker.js'), '8888'], { stdio: 'ignore' });
  const root = path.join(here, '../docs');
  server = http.createServer((q, r) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f.endsWith('/')) f += 'index.html'; const p = path.join(root, f);
    fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': p.endsWith('.html') ? 'text/html' : p.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(8090);
  await new Promise(r => setTimeout(r, 800));
}
const init = LIVE ? '' : "window.__MQTT=['ws://127.0.0.1:8888'];";
const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--no-sandbox'] });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const until = async (f, ms = 20000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await f()) return true; } catch (e) { } await sleep(300); } return false; };
try {
  const tvc = await b.newContext({ viewport: { width: 1280, height: 720 } }); const tv = await tvc.newPage();
  await tv.addInitScript(init); tv.on('pageerror', e => out.errores.push('tele: ' + e.message));
  await tv.goto(URL + '?prueba=' + Date.now()); await sleep(1500);
  const join = await tv.evaluate(() => window.__JOIN());
  ok('la tele genera el enlace del QR', /#j=/.test(join));
  const P = [];
  for (const seat of [0, 1]) {
    const c = await b.newContext({ viewport: { width: 390, height: 844 } }); const ph = await c.newPage(); await ph.addInitScript(init);
    ph.on('pageerror', e => out.errores.push('móvil ' + seat + ': ' + e.message));
    const t0 = Date.now(); await ph.goto(URL + join.slice(join.indexOf('#')));
    const con = await until(async () => /Conectado a la tele/.test(await ph.innerText('#pad')));
    ok('móvil ' + seat + ' conecta con la tele', con, { ms: Date.now() - t0 });
    if (con) { await ph.click(`[data-act=pseat][data-i="${seat}"]`); }
    P.push(ph);
  }
  ok('la tele ve los 2 móviles', await until(() => tv.evaluate(() => document.querySelectorAll('.ptag').length === 2)));
  await P[1].screenshot({ path: path.join(here, 'p_lobby.png') });
  await tv.evaluate(() => { document.querySelector('[data-act=mn][data-n="3"]').click(); });
  await tv.evaluate(() => { document.getElementById('ai0').value = '0'; document.getElementById('ai1').value = '0'; document.getElementById('ai2').value = '2'; document.querySelector('[data-act=start]').click(); });
  // sorteo: cada móvil tira cuando le toca
  let tiradas = 0;
  const fin = await until(async () => { const st = await tv.evaluate(() => { const G = window.__G(); return [G.phase, G.ro && !!G.ro.order, (() => { const r = G.ro.rounds[G.ro.rounds.length - 1]; const e = r && r.e.find(x => !x.d); return e ? e.p : -1; })()]; });
    if (st[1]) return true; if (st[2] === 0 || st[2] === 1) { const ph = P[st[2]]; if (await ph.$('[data-act=proll]')) { await ph.click('[data-act=proll]'); tiradas++; await sleep(2500); } } return false; }, 60000);
  ok('el sorteo se hace tirando desde los móviles', fin && tiradas >= 2, { tiradas });
  await tv.screenshot({ path: path.join(here, 't_orden.png') });
  await P[0].click('[data-act=pgo]').catch(() => tv.click('[data-act=rogo]'));
  ok('empieza la partida', await until(() => tv.evaluate(() => window.__G().phase === 'play')));
  // privacidad: cada móvil solo recibe lo suyo
  await sleep(1500);
  // jugar unos turnos desde los móviles
  let jug = 0;
  await until(async () => { const st = await tv.evaluate(() => [window.__G().phase, window.__G().current]); if (st[0] !== 'play') return true;
    if (st[1] <= 1) { const ph = P[st[1]]; const t = await tv.evaluate(() => window.__G().s.turn); const id = t >= 8 ? 'plantarse' : 'tirar';
      if (await ph.$(`[data-act=pact][data-id=${id}]:not([disabled])`)) { await ph.click(`[data-act=pact][data-id=${id}]`); jug++; await sleep(2200); } }
    return jug >= 8; }, 90000);
  ok('se juega desde los móviles', jug >= 8, { jugadas: jug });
  await P[0].screenshot({ path: path.join(here, 'p_juego.png') }); await tv.screenshot({ path: path.join(here, 't_juego.png') });
  // emoji desde el móvil
  await P[1].click('[data-act=pemo]'); await P[1].click('[data-act=pe][data-e="👏"]');
  ok('el emoji del móvil sale en la tele', await until(() => tv.evaluate(() => !!document.querySelector('.emo')), 8000));
  // privacidad: cada móvil recibe solo lo suyo (sus tréboles) y nada oculto de los demás
  const real = await tv.evaluate(() => window.__G().s.clov);
  const st0 = await P[0].evaluate(() => window.__PADSTATE()), st1 = await P[1].evaluate(() => window.__PADSTATE());
  const limpio = s => !JSON.stringify(s.pub || {}).includes('clov');
  ok('cada móvil ve solo sus tréboles', st0.me && st1.me && st0.me.clov === real[0] && st1.me.clov === real[1] && limpio(st0) && limpio(st1), { real, m0: st0.me, m1: st1.me });
} catch (e) { out.errores.push('excepción: ' + e.message); }
await b.close(); if (broker) broker.kill(); if (server) server.close();
console.log(JSON.stringify(out, null, 1));
console.log(out.errores.length ? '❌ ' + out.errores.length + ' fallos' : '✅ tele y móviles funcionan');
process.exit(out.errores.length ? 1 : 0);
