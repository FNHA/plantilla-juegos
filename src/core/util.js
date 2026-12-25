/* ===== utilidades comunes ===== */
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
/* colores de jugador con buen contraste sobre fondo oscuro (gris en vez de blanco) */
const COLORS=['#e11d48','#2f7bff','#8f9aa6','#b05cff','#f59e0b','#10b981','#ff6fb5','#22d3ee'];
const BOTNAMES=['Lobo Gris','Barbanegra','Lady Arquitecta','Mercader Lucio','Granjera Elsa','Viejo Sabio','Capitana Nora','Doctor Bit'];
const AIL=[['0','👤 Humano'],['1','🤖 Bot fácil'],['2','🤖 Bot medio'],['3','🤖 Bot difícil']];
const STANDALONE=/^https?:/.test(location.protocol)||!!window.__STANDALONE;
const KEY=()=>GAME.id+'-partida';
function rnd(n){return Math.floor(Math.random()*n);}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=rnd(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
function fmtT(sec){sec=Math.max(0,Math.floor(sec));const m=Math.floor(sec/60),r=sec%60;return m>=60?`${Math.floor(m/60)}:${String(m%60).padStart(2,'0')}:${String(r).padStart(2,'0')}`:`${m}:${String(r).padStart(2,'0')}`;}
let TOAST_T=null;
function toast(msg,ms){const t=document.getElementById('toast');if(!t)return;t.innerHTML=msg;t.classList.add('on');clearTimeout(TOAST_T);TOAST_T=setTimeout(()=>t.classList.remove('on'),ms||2600);}
