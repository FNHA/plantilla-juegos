// Partidas completas simuladas con bots, sin navegador (jsdom).
// Uso: node sim.js   (compila antes con: python3 ../build.py)
const {JSDOM}=require('jsdom');const fs=require('fs');const path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../dist/index.html'),'utf8');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function partida(n,opts,lvls){
  const dom=new JSDOM(html,{runScripts:'dangerously',pretendToBeVisual:true,url:'https://prueba.local/',beforeParse(w){w.__fast=true;w.__MQTT=[];w.TextEncoder=require('util').TextEncoder;w.TextDecoder=require('util').TextDecoder;}});
  const w=dom.window,d=w.document,errs=[];w.addEventListener('error',e=>errs.push(e.message));w.console.error=(...a)=>errs.push(a.join(' '));
  const click=s=>{const e=d.querySelector(s);if(!e)throw new Error('no existe '+s);e.dispatchEvent(new w.MouseEvent('click',{bubbles:true}));};
  await sleep(20);click(`[data-act="mn"][data-n="${n}"]`);
  for(let i=0;i<n;i++)d.getElementById('ai'+i).value=String(lvls[i%lvls.length]);
  for(const [k,v] of Object.entries(opts)){const e=d.getElementById('op_'+k);if(e)e.value=String(v);}
  click('[data-act="start"]');
  const t0=Date.now();let G;
  while(Date.now()-t0<60000){G=w.__G();if(G&&G.phase==='over')break;await sleep(5);}
  G=w.__G();const r={n,opts:JSON.stringify(opts),fase:G.phase,gana:G.winner,turnos:G.turnN,orden:G.order,errs};
  // comprobaciones de reglas del juego de ejemplo
  if(G.phase==='over'){const s=G.s;if(s.pts[G.winner]<s.meta)r.errs.push('el ganador no llega a la meta');if(s.pts.filter(p=>p>=s.meta).length!==1)r.errs.push('más de un jugador en la meta');}
  if(!G.order||new Set(G.order).size!==n)r.errs.push('orden de turno incorrecto');
  w.close();return r;}
(async()=>{let fallos=0;
  for(const n of [2,3,4,6,8])for(const meta of [30,50,100]){const r=await partida(n,{meta},[1,2,3]);console.log(JSON.stringify(r));if(r.fase!=='over'||r.errs.length)fallos++;}
  console.log(fallos?`❌ ${fallos} partidas con problemas`:'✅ todas las partidas terminaron sin errores');process.exit(fallos?1:0);})();
