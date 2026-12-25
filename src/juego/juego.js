/* ===== JUEGO DE EJEMPLO: Cerdito =====
   Sirve para comprobar que la plantilla funciona de punta a punta. Para un juego nuevo, copia este archivo
   y cambia sus funciones: el núcleo (src/core) se encarga de todo lo demás.

   Reglas: en tu turno tiras el dado las veces que quieras y vas sumando. Si te plantas, guardas lo sumado.
   Si sale un 1, pierdes lo de este turno. Cada 6 te da un trébol secreto 🍀 (solo lo ves en tu móvil)
   que te salva automáticamente del siguiente 1. Gana quien llegue a la meta. */
const GAME={
  id:'cerdito',                       // identificador único: se usa para guardar partidas y nombrar la sala
  title:'CERDITO',
  sub:'Tira el dado… y plántate antes de que salga el 1.',
  minP:2,maxP:8,
  /* opciones del menú: cada una aparece como un desplegable */
  options:[{id:'meta',label:'🏁 Meta',vals:[[30,'30 puntos'],[50,'50 puntos'],[100,'100 puntos']],def:50}],
  rules:[
    '<b>Objetivo:</b> ser el primero en llegar a la meta (30, 50 o 100 puntos).',
    '<b>Tu turno:</b> 🎲 tira el dado tantas veces como quieras. Cada tirada se suma a los puntos del turno.',
    '<b>El 1:</b> si sale un 1 pierdes todo lo del turno y pasa el siguiente jugador.',
    '<b>Plantarse:</b> ✋ guarda los puntos del turno en tu marcador y pasa el turno.',
    '<b>Trébol secreto 🍀:</b> cada vez que sacas un 6 ganas un trébol. Solo lo ves tú en el móvil. El próximo 1 que saques se lo come el trébol y sigues jugando.'
  ],
  /* crea el estado propio del juego dentro de G.s (G ya tiene jugadores, opciones y turnos) */
  setup(G){G.s={pts:G.players.map(()=>0),turn:0,last:null,clov:G.players.map(()=>0),meta:+opt('meta')||50};},
  onTurnStart(G){G.s.turn=0;G.s.last=null;},
  /* lo que se ve en la lista de jugadores; final=true en la pantalla de resultados */
  score(G,i){return `${G.s.pts[i]} / ${G.s.meta}`;},
  rankValue(G,i){return G.s.pts[i];},
  /* información oculta: en la tele solo se ve que hay algo, no cuánto */
  hiddenBadge(G,i){return '🍀 ?';},
  /* acciones posibles del jugador en su turno. off:true las muestra desactivadas, con why explicando por qué */
  actions(G,pi){const s=G.s;return [{id:'tirar',label:'🎲 Tirar',pri:true},{id:'plantarse',label:`✋ Plantarse (+${s.turn})`,off:s.turn===0,why:s.turn===0?'Primero tira al menos una vez':''}];},
  /* aplica una acción. Al terminar llama a done({msg, end:true si pasa el turno, bad:true si es mala noticia}) */
  act(G,pi,id,done){const s=G.s,n=G.players[pi].name;
    if(id==='tirar'){const v=1+rnd(6);s.last=null;
      rollDice([v],()=>{s.last=v;
        if(v===1){if(s.clov[pi]>0){s.clov[pi]--;done({msg:`🍀 ¡Un 1! A ${n} le salva su trébol secreto`});}
          else{const lost=s.turn;s.turn=0;done({msg:`🐷 ¡Un 1! ${n} pierde ${lost} punto${lost===1?'':'s'}`,end:true,bad:true});}}
        else{s.turn+=v;let m=`🎲 ${n} saca ${v}: lleva ${s.turn} en este turno`;if(v===6){s.clov[pi]++;m+=' (y encuentra algo… 🤫)';}done({msg:m});}});}
    else if(id==='plantarse'){const t=s.turn;s.pts[pi]+=t;s.turn=0;done({msg:`✋ ${n} se planta y guarda ${t}: tiene ${s.pts[pi]}`,end:true});}
  },
  /* si se acaba el tiempo del turno */
  onTimeout(G,pi){return G.s.turn>0?'plantarse':'tirar';},
  winner(G){return G.s.pts.findIndex(p=>p>=G.s.meta);},
  /* bots: 1 fácil, 2 medio, 3 difícil. Nunca miran lo oculto de otros */
  ai(G,pi,lvl){const s=G.s,need=s.meta-s.pts[pi];if(s.turn>=need)return 'plantarse';
    const lead=Math.max(...s.pts.filter((_,i)=>i!==pi));let lim=[0,10,20,22][lvl]||20;
    if(lvl>=3&&s.meta-lead<=12)lim=Math.max(lim,need);
    if(lvl===1&&Math.random()<.2)lim=6;
    return s.turn>=lim?'plantarse':'tirar';},
  /* centro de la tele */
  tvHTML(G){const s=G.s,p=G.players[G.current];
    const bars=G.players.map((q,i)=>`<div class="gbar" style="--pc:${q.color}"><span>${esc(q.name)}</span><div><i style="width:${Math.min(100,100*s.pts[i]/s.meta)}%"></i>${i===G.current&&s.turn?`<i class="tu" style="width:${Math.min(100-Math.min(100,100*s.pts[i]/s.meta),100*s.turn/s.meta)}%"></i>`:''}</div><b>${s.pts[i]}</b></div>`).join('');
    return `<div class="gpanel"><div class="gnow" style="--pc:${p.color}">${G.phase==='play'?`<div class="glast">${s.last?dieHTML(s.last,'xl'):UI.busy?'<span class="die xl ghost"></span>':'🐷'}</div><div class="gturn">Este turno: <b>${s.turn}</b></div>`:'<div class="glast">🐷</div>'}</div><div class="gbars">${bars}</div><div class="gmeta">🏁 Meta: ${s.meta} puntos</div></div>`;},
  /* datos para los móviles: publicOf lo ven todos, privateOf solo el dueño */
  publicOf(G){return {turn:G.s.turn,last:G.s.last,meta:G.s.meta,pts:G.s.pts};},
  privateOf(G,pi){return {clov:G.s.clov[pi]};},
  /* lo propio del juego en el móvil (las acciones y el resto los pone el núcleo) */
  padHTML(S,me){const P=S.pub||{},M=S.me||{};
    return `<div class="pbox gpad"><div>Tus puntos: <b>${(P.pts||[])[me]||0}</b> / ${P.meta||0}</div>${S.cur===me&&S.phase==='play'?`<div>Este turno: <b>${P.turn||0}</b>${P.last?' · último dado '+P.last:''}</div>`:''}<div class="secret">🍀 Tréboles secretos: <b>${M.clov||0}</b></div></div>`;},
  credits:'Juego de ejemplo de la plantilla. Sonidos sintetizados; para ambientes largos usa grabaciones con licencia libre (dominio público o MIT) y pon aquí los créditos.'
};
