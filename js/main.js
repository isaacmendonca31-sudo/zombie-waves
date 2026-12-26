/* Zombie Waves — main.js
   Entrada do jogo: input (teclado/toque), telas e loop principal. */
import { beep, ensureAC, startMusic, stopMusic } from "./audio.js";
import { ACH_DEFS, CLASS_DEFS, CLASS_IDS, DIFF_DEFS, MAP_DEFS, META_DEFS, RARIDADES, SKINS, UNLOCK_DEFS, WEAPON_DEFS } from "./dados.js";
import { applyChoice, banishChoice, choiceInfo, rerollChoice } from "./escolhas.js";
import { EH_TOQUE, PM, classUnlocked, estado, mapUnlocked, newGame, newPlayer, prefs, recalcStats, savePrefs, segurarTela, soltarTela, telaCheiaPaisagem, toast, vibrar } from "./estado.js";
import { hostGame, interpState, joinGame, snapshot } from "./rede.js";
import { hudCache, render, updateHUD } from "./render.js";
import { updateSim } from "./simulacao.js";
import { enemySprite, playerSprite, px } from "./sprites.js";
import { $, H, W, fmtT } from "./utils.js";

/* ================= 15. INPUT, TELAS E LOOP ================= */
const acoesPendentes=[]; /* fila local de ações (não se perdem entre frames) */
export function enfileiraAcao(acao){
 if(estado.mode==="guest"){acoesPendentes.push({seq:++estado.guestSeq,acao})}
 else acoesPendentes.push(acao);
}
export function readInput(){
 let x=0,y=0;
 if(estado.keys["a"]||estado.keys["arrowleft"])x-=1;
 if(estado.keys["d"]||estado.keys["arrowright"])x+=1;
 if(estado.keys["w"]||estado.keys["arrowup"])y-=1;
 if(estado.keys["s"]||estado.keys["arrowdown"])y+=1;
 x+=estado.joyVec.x;y+=estado.joyVec.y;
 const acoes=acoesPendentes.splice(0,acoesPendentes.length);
 return {x,y,acoes};
}
export function showScreen(id){
 for(const s of ["menu","classScreen","waitScreen","choiceScreen",
  "treeScreen","pauseScreen","endScreen"])
  $(s).classList.toggle("hidden",s!==id);
 if(!id)for(const s of ["menu","classScreen","waitScreen","pauseScreen","endScreen"])
  $(s).classList.add("hidden");
}
export function menuErro(msg){$("menuErr").textContent=msg||""}
export function startRunUI(){
 showScreen(null);$("choiceScreen").classList.add("hidden");
 $("treeScreen").classList.add("hidden");
 $("hud").classList.remove("hidden");
 $("tutorial").classList.toggle("hidden",PM.runs>2);
 if(EH_TOQUE)$("tutorial").innerHTML="🎯 <b>Como jogar:</b> arrasta o <b>polegar esquerdo</b> pra mover — as armas atiram sozinhas. Pegue gemas, suba de nível e ative o <b>farol</b>. Botões da direita: habilidades, ★ ult, 🛒 loja, 🔫 torretta, 🌳 árvore.";
 segurarTela();
 setTimeout(()=>$("tutorial").classList.add("hidden"),16000);
 estado.paused=false;estado.treeOpen=false;estado.choiceShownFor="";estado.accum=0;
 for(const k in hudCache)delete hudCache[k];
 startMusic();
}
export function singleGame(){
 estado.mode="single";estado.myId=0;
 estado.G=newGame([newPlayer(0,prefs.classe,prefs.skin,"Você",PM.up,PM.unlocks)],
  {map:prefs.mapa,diff:prefs.dificuldade});
 startRunUI();
}
export function showEnd(){
 stopMusic();soltarTela();vibrar([60,50,60]);
 $("hud").classList.add("hidden");
 $("choiceScreen").classList.add("hidden");
 showScreen("endScreen");
 $("endTitle").textContent=estado.G.victory?"🌅 AMANHECEU!":"FIM DE JOGO";
 const novas=Object.keys(ACH_DEFS).filter(id=>PM.ach[id])
  .map(id=>ACH_DEFS[id].nome).join(", ");
 $("endStats").innerHTML=
  (estado.G.victory?"Você derrotou o Colosso Final e viu o amanhecer! 🎉<br>":"")+
  "⏱️ Sobreviveu <b>"+fmtT(estado.G.t)+"</b> · 🧟 <b>"+estado.G.kills+"</b> zumbis · ⭐ Nível <b>"+
  estado.G.level+"</b><br>🪙 <b>+"+(estado.G.moedasGanhas||0)+" moedas</b> (total: "+PM.coins+")"+
  "<br>🏆 Recorde: "+fmtT(PM.best)+" · "+PM.bestKills+" zumbis · "+PM.wins+" vitórias"+
  (novas?"<br><span class='ach'>Conquistas: "+novas+"</span>":"");
 renderMetaPanel();
}
export function quitToMenu(){
 estado.mode="menu";estado.G=null;stopMusic();soltarTela();
 if(estado.peer){try{estado.peer.destroy()}catch(e){}estado.peer=null;estado.conn=null}
 $("hud").classList.add("hidden");showScreen("menu");refreshMenuButtons();
 renderMetaPanel();
}
/* --- menu: meta-progressão, desbloqueios, opções --- */
export function renderMetaPanel(){
 const el=$("metaPanel");if(!el)return;
 let html="<h3>🪙 "+PM.coins+" moedas · 🏆 Recorde "+fmtT(PM.best)+
  " · "+PM.runs+" runs · "+PM.wins+" vitórias</h3><div class='row'>";
 for(const id in META_DEFS){const d=META_DEFS[id],n=PM.up[id]||0;
  const custo=n>=d.max?null:Math.round(d.base*Math.pow(1.55,n));
  html+="<button class='metaBtn' data-meta='"+id+"' "+
   (custo===null||PM.coins<custo?"disabled":"")+">"+d.ico+" "+d.nome+
   " "+n+"/"+d.max+(custo===null?" (MAX)":" · 🪙"+custo)+"<br><small>"+d.desc+"</small></button>"}
 html+="</div><div class='row'>";
 for(const id in UNLOCK_DEFS){const d=UNLOCK_DEFS[id];
  if(PM.unlocks[id])html+="<button class='metaBtn' disabled>✔ "+d.nome+"</button>";
  else html+="<button class='metaBtn' data-unlock='"+id+"' "+
   (PM.coins<d.custo?"disabled":"")+">🔓 "+d.nome+" · 🪙"+d.custo+"</button>"}
 html+="</div><p class='small'>Conquistas: "+
  Object.keys(ACH_DEFS).map(id=>(PM.ach[id]?"🏆":"⬜")+" "+ACH_DEFS[id].nome).join(" · ")+
  "</p>";
 el.innerHTML=html;
 el.querySelectorAll("[data-meta]").forEach(b=>b.onclick=()=>{
  const id=b.dataset.meta,d=META_DEFS[id],n=PM.up[id]||0;
  const custo=Math.round(d.base*Math.pow(1.55,n));
  if(n<d.max&&PM.coins>=custo){PM.coins-=custo;PM.up[id]=n+1;savePrefs();
   renderMetaPanel();beep(880,.12,"triangle",.05)}});
 el.querySelectorAll("[data-unlock]").forEach(b=>b.onclick=()=>{
  const id=b.dataset.unlock,d=UNLOCK_DEFS[id];
  if(!PM.unlocks[id]&&PM.coins>=d.custo){PM.coins-=d.custo;PM.unlocks[id]=true;
   savePrefs();renderMetaPanel();refreshMenuButtons();beep(1046,.16,"triangle",.06)}});
}
export function refreshMenuButtons(){
 $("btnMap").textContent="🗺️ Mapa: "+MAP_DEFS[prefs.mapa].nome;
 $("btnDiff").textContent="⚔️ Dificuldade: "+DIFF_DEFS[prefs.dificuldade].nome;
 $("btnMute").textContent=prefs.mute?"🔇 Som: desligado":"🔊 Som: ligado";
 $("btnShake").textContent=prefs.reduceShake?"📳 Shake: reduzido":"📳 Shake: normal";
 $("btnFlash").textContent=prefs.reduceFlash?"✨ Flash: reduzido":"✨ Flash: normal";
 $("btnVibrate").textContent=prefs.vibrate?"📳 Vibração: ligada":"📳 Vibração: desligada";
}
export function renderClassScreen(){
 const wrap=$("classCards");wrap.innerHTML="";
 for(const id of CLASS_IDS){const c=CLASS_DEFS[id],liberada=classUnlocked(id);
  const card=document.createElement("div");
  card.className="card"+(prefs.classe===id?" sel":"")+(liberada?"":" locked");
  const cvs=document.createElement("canvas");cvs.width=56;cvs.height=64;
  cvs.getContext("2d").drawImage(playerSprite(id,prefs.skin,0),0,0);
  card.appendChild(cvs);
  const txt=document.createElement("div");
  txt.innerHTML="<h3>"+c.ico+" "+c.nome+"</h3><p>"+c.desc+"</p><p>❤️ "+c.hp+
   " · 👟 "+c.speed+" · arma: "+WEAPON_DEFS[c.arma].ico+" "+WEAPON_DEFS[c.arma].nome+
   "<br>Q "+c.hab[0].ico+" "+c.hab[0].nome+" · E "+c.hab[1].ico+" "+c.hab[1].nome+
   "<br>★ "+c.hab[2].ico+" "+c.hab[2].nome+"</p>"+
   (liberada?"":"<p>🔒 Desbloqueie no menu (🪙350)</p>");
  card.appendChild(txt);
  if(liberada)card.onclick=()=>{prefs.classe=id;savePrefs();renderClassScreen()};
  wrap.appendChild(card);
 }
 const skins=$("skinRow");skins.innerHTML="";
 SKINS.forEach((s,i)=>{
  const el=document.createElement("div");
  el.className="skin"+(prefs.skin===i?" sel":"");
  const cvs=document.createElement("canvas");cvs.width=56;cvs.height=64;
  cvs.getContext("2d").drawImage(playerSprite(prefs.classe,i,0),0,0);
  el.appendChild(cvs);
  el.onclick=()=>{prefs.skin=i;savePrefs();renderClassScreen()};
  skins.appendChild(el);
 });
}
/* --- tela de escolha (level-up/baú): funciona pra host, single e guest --- */
export function refreshChoiceUI(state){
 const eu=state.players[estado.myId]||state.players[0];
 const tela=$("choiceScreen");
 if(!eu.choices){tela.classList.add("hidden");estado.choiceShownFor="";estado.banishMode=false;return}
 const chave=eu.choices.map(o=>o.tipo+o.id).join(",")+"|"+eu.rerolls+"|"+eu.banishes;
 tela.classList.remove("hidden");
 $("choiceTitle").textContent=eu.choiceKind==="item"?"🧰 Baú aberto!":"⭐ Subiu de nível!";
 $("choiceSub").textContent=(state.players.length>1?
  "O mundo desacelera enquanto você escolhe ("+Math.ceil(eu.choiceTimer||14)+"s) — seu parceiro continua jogando.":
  "Escolha 1 de 3 (teclas 1/2/3).");
 $("btnReroll").textContent="🎲 Reroll ("+eu.rerolls+" restantes)";
 $("btnReroll").disabled=eu.rerolls<=0;
 $("btnBanish").textContent=estado.banishMode?"🚫 Clique numa carta pra banir…":
  "🚫 Banir ("+eu.banishes+" restante)";
 $("btnBanish").disabled=eu.banishes<=0;
 if(chave===estado.choiceShownFor)return;
 estado.choiceShownFor=chave;
 const wrap=$("choiceCards");wrap.innerHTML="";
 eu.choices.forEach((op,i)=>{
  const info=choiceInfo(eu,op),rar=RARIDADES[op.raridade]||RARIDADES.comum;
  const card=document.createElement("div");
  card.className="card choice rar-"+op.raridade;
  card.innerHTML="<div class='ico'>"+info.ico+"</div>"+
   "<div class='rarTxt' style='color:"+rar.cor+"'>"+rar.nome+"</div>"+
   "<h3>"+(i+1)+". "+info.titulo+"</h3><p>"+info.desc+"</p>";
  card.onclick=()=>{
   if(estado.banishMode){estado.banishMode=false;enfileiraAcao("banir"+i)}
   else enfileiraAcao("escolha"+i);
   estado.choiceShownFor="";
  };
  wrap.appendChild(card);
 });
}
/* --- árvore de habilidades (por ids, nunca índices mágicos) --- */
export function renderTree(){
 if(!estado.G)return;
 const eu=(estado.mode==="guest"?(interpState()||estado.G):estado.G).players[estado.myId];
 const c=CLASS_DEFS[eu.classe];
 $("treeTitle").textContent="🌳 Árvore — "+c.ico+" "+c.nome;
 $("treePts").textContent="Pontos disponíveis: "+eu.skillPts+
  " (ganha 1 a cada 3 níveis). No duo, a árvore do guest é só leitura por enquanto.";
 const grid=$("treeGrid");grid.innerHTML="";
 for(const no of c.tree){
  const tem=!!eu.tree[no.id];
  const liberado=!no.req||!!eu.tree[no.req];
  const el=document.createElement("button");
  el.className="node"+(tem?" owned":liberado?"":" locked");
  el.innerHTML="<h4>"+(tem?"✔ ":liberado?"":"🔒 ")+no.nome+"</h4><p>"+no.desc+"</p>";
  el.onclick=()=>{
   if(estado.mode==="guest"||tem||!liberado)return;
   const p=estado.G.players[estado.myId];
   if(p.skillPts<=0){toast("Sem pontos — suba de nível!");return}
   p.skillPts--;p.tree[no.id]=true;
   if(no.id==="sob_vida_3"||no.id==="med_cura_3"||no.id==="pir_vida_3")p.revives++;
   recalcStats(p);beep(784,.14,"triangle",.05);renderTree();
  };
  grid.appendChild(el);
 }
}
/* --- eventos de UI --- */
export function bindUI(){
 $("btnSingle").onclick=()=>{ensureAC();telaCheiaPaisagem();singleGame()};
 $("btnHost").onclick=()=>{ensureAC();telaCheiaPaisagem();menuErro("");hostGame()};
 $("btnJoin").onclick=()=>{ensureAC();telaCheiaPaisagem();menuErro("");joinGame($("joinCode").value)};
 $("btnVibrate").onclick=()=>{prefs.vibrate=!prefs.vibrate;savePrefs();
  refreshMenuButtons();if(prefs.vibrate)vibrar(40)};
 $("btnInstall").onclick=async()=>{if(!promptInstalar)return;
  promptInstalar.prompt();try{await promptInstalar.userChoice}catch(e){}
  promptInstalar=null;$("btnInstall").classList.add("hidden")};
 if(EH_TOQUE)$("controlsHint").textContent=
  "📱 Polegar esquerdo arrasta pra mover · botões da direita: habilidades, ult, loja, torretta e árvore · ⏸ pausa";
 /* sem scroll/zoom acidental durante o jogo */
 document.addEventListener("gesturestart",e=>e.preventDefault());
 document.addEventListener("dblclick",e=>e.preventDefault());
 $("stage").addEventListener("contextmenu",e=>e.preventDefault());
 $("btnClass").onclick=()=>{renderClassScreen();showScreen("classScreen")};
 $("btnClassBack").onclick=()=>showScreen("menu");
 $("btnCancelWait").onclick=quitToMenu;
 $("btnMap").onclick=()=>{
  const ids=Object.keys(MAP_DEFS).filter(mapUnlocked);
  prefs.mapa=ids[(ids.indexOf(prefs.mapa)+1)%ids.length];
  savePrefs();refreshMenuButtons()};
 $("btnDiff").onclick=()=>{
  const ids=Object.keys(DIFF_DEFS);
  prefs.dificuldade=ids[(ids.indexOf(prefs.dificuldade)+1)%ids.length];
  savePrefs();refreshMenuButtons()};
 const alternaMute=()=>{prefs.mute=!prefs.mute;savePrefs();refreshMenuButtons();
  if(prefs.mute)stopMusic();else if(estado.G&&!estado.G.over)startMusic()};
 $("btnMute").onclick=alternaMute;$("btnPauseMute").onclick=alternaMute;
 $("btnShake").onclick=()=>{prefs.reduceShake=!prefs.reduceShake;savePrefs();refreshMenuButtons()};
 $("btnFlash").onclick=()=>{prefs.reduceFlash=!prefs.reduceFlash;savePrefs();refreshMenuButtons()};
 $("btnResume").onclick=()=>{estado.paused=false;$("pauseScreen").classList.add("hidden")};
 $("btnQuit").onclick=quitToMenu;
 $("btnEndMenu").onclick=quitToMenu;
 $("btnAgain").onclick=()=>{telaCheiaPaisagem();if(estado.mode==="guest"||estado.mode==="host")quitToMenu();else singleGame()};
 $("btnReroll").onclick=()=>{enfileiraAcao("reroll");estado.choiceShownFor=""};
 $("btnBanish").onclick=()=>{estado.banishMode=true;estado.choiceShownFor="";refreshChoiceUI(
   estado.mode==="guest"?(interpState()||estado.G):estado.G)};
 $("btnTreeBack").onclick=()=>{estado.treeOpen=false;$("treeScreen").classList.add("hidden")};
 document.addEventListener("keydown",e=>{
  const k=e.key.toLowerCase();
  if(["arrowup","arrowdown","arrowleft","arrowright"," "].includes(k))e.preventDefault();
  if(e.repeat)return;estado.keys[k]=true;
  if(!estado.G||estado.G.over)return;
  if(k==="q")enfileiraAcao("q");
  else if(k==="e")enfileiraAcao("e");
  else if(k===" ")enfileiraAcao("ult");
  else if(k==="v")enfileiraAcao("v");
  else if(k==="r")enfileiraAcao("r");
  else if(k==="1"||k==="2"||k==="3")enfileiraAcao("escolha"+(+k-1));
  else if(k==="t"){estado.treeOpen=!estado.treeOpen;
   $("treeScreen").classList.toggle("hidden",!estado.treeOpen);
   if(estado.treeOpen)renderTree()}
  else if(k==="p"||k==="escape"){
   if(estado.treeOpen){estado.treeOpen=false;$("treeScreen").classList.add("hidden")}
   else if(estado.mode!=="guest"){estado.paused=!estado.paused;
    $("pauseScreen").classList.toggle("hidden",!estado.paused);
    if(estado.paused)$("pauseStats").textContent="⏱️ "+fmtT(estado.G.t)+" · 🧟 "+estado.G.kills+
     " · ⭐ Nível "+estado.G.level+" · 💎 "+estado.G.diamonds}}
 });
 document.addEventListener("keyup",e=>{estado.keys[e.key.toLowerCase()]=false});
 /* joystick flutuante: nasce onde o polegar esquerdo toca */
 const joy=$("joy"),knob=$("joyKnob"),zona=$("touchZone");
 let joyId=null,joyCx=0,joyCy=0;
 const RAIO_JOY=52;
 zona.addEventListener("pointerdown",e=>{
  if(joyId!==null)return;e.preventDefault();
  joyId=e.pointerId;joyCx=e.clientX;joyCy=e.clientY;
  const r=$("stage").getBoundingClientRect();
  joy.style.left=(e.clientX-r.left)+"px";
  joy.style.top=(e.clientY-r.top)+"px";
  joy.classList.add("on");
  knob.style.transform="translate(0,0)";estado.joyVec={x:0,y:0};
  try{zona.setPointerCapture(e.pointerId)}catch(err){}});
 zona.addEventListener("pointermove",e=>{
  if(e.pointerId!==joyId)return;e.preventDefault();
  let dx=e.clientX-joyCx,dy=e.clientY-joyCy;
  const m=Math.hypot(dx,dy);
  if(m>RAIO_JOY){dx*=RAIO_JOY/m;dy*=RAIO_JOY/m}
  knob.style.transform="translate("+dx+"px,"+dy+"px)";
  const mag=Math.min(1,m/RAIO_JOY);
  estado.joyVec=m<7?{x:0,y:0}:{x:dx/RAIO_JOY,y:dy/RAIO_JOY};
  if(mag<.14)estado.joyVec={x:0,y:0};});
 const soltaJoy=e=>{if(e.pointerId!==joyId)return;
  joyId=null;estado.joyVec={x:0,y:0};joy.classList.remove("on")};
 zona.addEventListener("pointerup",soltaJoy);
 zona.addEventListener("pointercancel",soltaJoy);
 const bindTouch=(id,acao)=>{const b=$(id);if(!b)return;
  b.addEventListener("pointerdown",e=>{e.preventDefault();
   e.stopPropagation();vibrar(12);enfileiraAcao(acao)})};
 bindTouch("tQ","q");bindTouch("tE","e");bindTouch("tS","ult");
 bindTouch("tV","v");bindTouch("tR","r");
 $("tTree").addEventListener("pointerdown",e=>{e.preventDefault();
  e.stopPropagation();if(!estado.G||estado.G.over)return;vibrar(12);
  estado.treeOpen=!estado.treeOpen;$("treeScreen").classList.toggle("hidden",!estado.treeOpen);
  if(estado.treeOpen)renderTree()});
 $("tPause").addEventListener("pointerdown",e=>{e.preventDefault();
  e.stopPropagation();if(!estado.G||estado.G.over)return;vibrar(12);
  if(estado.treeOpen){estado.treeOpen=false;$("treeScreen").classList.add("hidden");return}
  if(estado.mode==="guest"){toast("No duo quem pausa é o host 👥");return}
  estado.paused=!estado.paused;$("pauseScreen").classList.toggle("hidden",!estado.paused);
  if(estado.paused)$("pauseStats").textContent="⏱️ "+fmtT(estado.G.t)+" · 🧟 "+estado.G.kills+
   " · ⭐ Nível "+estado.G.level+" · 💎 "+estado.G.diamonds});
}
/* --- loop principal: timestep fixo com acumulador --- */
const FIXED_DT=1/60;
export function frame(ts){
 requestAnimationFrame(frame);
 let dtReal=Math.min(.1,(ts-estado.lastTs)/1000||0);estado.lastTs=ts;
 /* qualidade adaptativa: se o aparelho engasgar, corta partículas */
 if(dtReal>0&&estado.G&&!estado.G.over){estado.frameEMA=estado.frameEMA*.95+dtReal*1000*.05;
  if(estado.frameEMA>24&&estado.QUALIDADE>0){estado.QUALIDADE--;estado.PART_CAP=estado.QUALIDADE===1?240:130;
   estado.frameEMA=16}}
 if(estado.toastT>0){estado.toastT-=dtReal;if(estado.toastT<=0)$("toast").style.opacity=0}
 if(!estado.G||estado.G.over){ /* fundo animado do menu */
  if(!$("endScreen").classList.contains("hidden")||!estado.G){
   ctx.fillStyle="#141830";ctx.fillRect(0,0,W,H);
   for(let i=0;i<22;i++){const x=(i*173+ts*.02*(1+i%3))%(W+80)-40,y=70+(i*97)%400;
    ctx.drawImage(enemySprite(i%7===0?"tanque":"comum",Math.floor(ts/220+i)%2),x-28,y-48)}
  }
  return;
 }
 if(estado.mode==="guest"){
  const inp=readInput();
  estado.snapTimer-=dtReal;
  if(estado.conn&&estado.conn.open&&estado.snapTimer<=0){
   estado.snapTimer=.066;
   estado.conn.send({tipo:"input",x:inp.x,y:inp.y,acoes:inp.acoes})}
  const state=interpState()||estado.G;
  render(state,state.players[estado.myId]||state.players[0]);
  updateHUD(state);refreshChoiceUI(state);
  return;
 }
 /* single/host: simulação em passos fixos */
 const escolhaSingle=estado.mode==="single"&&estado.G.players[0].choices;
 if(!estado.paused&&!estado.treeOpen&&!escolhaSingle){
  estado.accum+=dtReal;let passos=0;
  while(estado.accum>=FIXED_DT&&passos<5){
   const meuInput=readInput();
   const acoesGuest=estado.guestActionQueue.splice(0,estado.guestActionQueue.length);
   updateSim(FIXED_DT,[meuInput,
    {x:estado.guestInput.x||0,y:estado.guestInput.y||0,acoes:acoesGuest}]);
   estado.accum-=FIXED_DT;passos++;
   if(estado.G.over)break;
  }
  if(passos===5)estado.accum=0; /* evita espiral da morte em máquina lenta */
 }else{
  /* mesmo pausado/escolhendo, consome ações de escolha do jogador */
  const inp=readInput();
  for(const acao of inp.acoes){
   const p=estado.G.players[0];
   if(acao.startsWith("escolha"))applyChoice(p,+acao.slice(7));
   else if(acao==="reroll")rerollChoice(p);
   else if(acao.startsWith("banir"))banishChoice(p,+acao.slice(5));
  }
  const acoesGuest=estado.guestActionQueue.splice(0,estado.guestActionQueue.length);
  for(const acao of acoesGuest){
   const p=estado.G.players[1];if(!p)break;
   if(acao.startsWith("escolha"))applyChoice(p,+acao.slice(7));
   else if(acao==="reroll")rerollChoice(p);
   else if(acao.startsWith("banir"))banishChoice(p,+acao.slice(5));
  }
 }
 if(estado.G.over)return;
 render(estado.G,estado.G.players[estado.myId]);
 updateHUD(estado.G);refreshChoiceUI(estado.G);
 if(estado.mode==="host"&&estado.conn&&estado.conn.open){
  estado.snapTimer-=dtReal;
  if(estado.snapTimer<=0){estado.snapTimer=.066; /* ~15 Hz */
   try{estado.conn.send({tipo:"snap",s:snapshot()})}catch(e){}}}
}
bindUI();refreshMenuButtons();renderMetaPanel();showScreen("menu");
requestAnimationFrame(frame);
