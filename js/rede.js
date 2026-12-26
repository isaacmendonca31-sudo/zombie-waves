/* Zombie Waves — rede.js
   Rede duo via PeerJS: host autoritativo, snapshots e interpolação. */
import { BOSS_DEFS, ELITE_IDS, ENEMY_IDS, threatAt } from "./dados.js";
import { PM, estado, newGame, newPlayer, prefs, toast } from "./estado.js";
import { menuErro, showEnd, showScreen, startRunUI } from "./main.js";
import { $, clamp, irnd } from "./utils.js";

/* ================= 13. REDE DUO (host autoritativo) =================
   Quem cria a sala roda a simulação inteira e manda "snapshots"
   (~15x/s, posições quantizadas em inteiros, com número de sequência
   pra descartar pacote velho). Quem entra manda só input — com fila
   de ações numerada, pra Q/E/Espaço/V/R nunca se perderem.
   O snapshot é guiado pelas defs: inimigo vai como índice do tipo em
   ENEMY_IDS + flags de estado visual; telegraphs e eventos vão junto,
   então o guest vê os avisos de perigo igual ao host. */
export let snapSeq=0;
export function snapshot(){
 const q=v=>Math.round(v);
 return {seq:++snapSeq,t:Math.round(estado.G.t*10)/10,map:estado.G.map,diff:estado.G.diff,
  level:estado.G.level,xp:estado.G.xp,xpNext:estado.G.xpNext,diamonds:estado.G.diamonds,kills:estado.G.kills,
  objetivo:estado.G.objetivo,toastMsg:estado.G.toastMsg,toastSeq:estado.G.toastSeq,
  over:estado.G.over,victory:estado.G.victory,moedasGanhas:estado.G.moedasGanhas||0,
  players:estado.G.players.map(p=>({classe:p.classe,skin:p.skin,nome:p.nome,
   x:q(p.x),y:q(p.y),hp:q(p.hp),maxhp:q(p.maxhp),face:p.face,
   walk:Math.round(p.walk*10)/10,down:p.down,ult:q(p.ult),cds:p.cds.map(c=>Math.round(c*10)/10),
   rerolls:p.rerolls,banishes:p.banishes,choiceTimer:Math.round(p.choiceTimer),
   weapons:Object.keys(p.weapons).map(id=>[id,p.weapons[id].lvl,p.weapons[id].evo?1:0]),
   items:p.items,skillPts:p.skillPts,tree:p.tree,
   choices:p.choices?p.choices.map(op=>[op.tipo,op.id,op.raridade]):null,
   choiceKind:p.choiceKind})),
  /* [id, tipoIdx, x, y, hp%, flags, eliteIdx] flags: 1=flash 2=congelado
     4=queimando 8=fusivel/mirando 16=mutou 32=boss */
  enemies:estado.G.enemies.map(z=>[z.id,ENEMY_IDS.indexOf(z.tipo),q(z.x),q(z.y),
   Math.round(clamp(z.hp/z.maxhp,0,1)*100),
   (z.flash>0?1:0)|(z.freeze>0?2:0)|(z.burn>0?4:0)|
   ((z.estado==="fusivel"||z.estado==="mira"||z.estado==="windup")?8:0)|
   (z.mutou?16:0)|(z.boss?32:0),
   z.elite?ELITE_IDS.indexOf(z.elite):-1,
   z.boss?BOSS_DEFS.findIndex(b=>b.id===z.bossId):-1,
   Math.round(z.walk*10)/10,z.face,z.r]),
  boss:estado.G.boss?{nome:estado.G.boss.nome,hp:Math.round(estado.G.boss.hp),
   maxhp:Math.round(estado.G.boss.maxhp)}:null,
  projs:estado.G.projs.map(pr=>[q(pr.x),q(pr.y),pr.cor,pr.r,pr.kind]),
  eprojs:estado.G.eprojs.map(pr=>[q(pr.x),q(pr.y)]),
  gems:estado.G.gems.slice(0,240).map(g=>[q(g.x),q(g.y),g.xp]),
  drops:estado.G.drops.map(d=>[q(d.x),q(d.y),d.n,d.supply?1:0]),
  chests:estado.G.chests.map(c=>[q(c.x),q(c.y),c.tier]),
  turrets:estado.G.turrets.map(t=>[q(t.x),q(t.y)]),
  barricades:estado.G.barricades.map(b=>[q(b.x),q(b.y)]),
  clones:estado.G.clones.map(c=>[q(c.x),q(c.y),c.classe,c.skin,Math.round(c.walk*10)/10,c.face]),
  zones:estado.G.zones.map(zn=>[zn.kind,q(zn.x),q(zn.y),q(zn.r),Math.round(zn.t*10)/10]),
  telegraphs:estado.G.telegraphs.map(tg=>[tg.kind,q(tg.x),q(tg.y),q(tg.r),
   Math.round(tg.ang*100)/100,q(tg.len),q(tg.wid),
   Math.round(tg.t/tg.dur*100)/100]),
  farol:estado.G.farol?{x:q(estado.G.farol.x),y:q(estado.G.farol.y),r:estado.G.farol.r,
   estado:estado.G.farol.estado,carga:Math.round(estado.G.farol.carga)}:null};
}
/* Reconstrói um "estado de desenho" a partir do snapshot, interpolando
   posições entre os dois últimos snapshots pra ficar suave. */
export function interpState(){
 if(!estado.snapCurr)return null;
 const a=estado.snapPrev||estado.snapCurr,b=estado.snapCurr;
 const f=clamp((performance.now()-estado.snapAt)/66,0,1);
 const posA={};
 for(const e of a.enemies)posA[e[0]]=e;
 const enemies=b.enemies.map(e=>{
  const antes=posA[e[0]];
  const x=antes?antes[2]+(e[2]-antes[2])*f:e[2];
  const y=antes?antes[3]+(e[3]-antes[3])*f:e[3];
  return {id:e[0],tipo:ENEMY_IDS[e[1]]||"comum",x,y,hp:e[4],maxhp:100,
   flash:e[5]&1?.08:0,freeze:e[5]&2?1:0,burn:e[5]&4?1:0,
   estado:e[5]&8?"fusivel":"persegue",mutou:!!(e[5]&16),boss:!!(e[5]&32),
   elite:e[6]>=0?ELITE_IDS[e[6]]:null,
   bossId:e[7]>=0?BOSS_DEFS[e[7]].id:null,walk:e[8],face:e[9],r:e[10]};
 });
 const players=b.players.map((p,i)=>{
  const antes=a.players[i]||p;
  return Object.assign({},p,{
   x:antes.x+(p.x-antes.x)*f,y:antes.y+(p.y-antes.y)*f,
   weapons:Object.fromEntries(p.weapons.map(w=>[w[0],{lvl:w[1],evo:!!w[2]}])),
   choices:p.choices?p.choices.map(c=>({tipo:c[0],id:c[1],raridade:c[2]})):null,
   passivas:{},st:{crit:0}});
 });
 return {t:b.t,map:b.map,diff:b.diff,level:b.level,xp:b.xp,xpNext:b.xpNext,
  diamonds:b.diamonds,kills:b.kills,objetivo:b.objetivo,players,enemies,
  boss:b.boss?{nome:b.boss.nome,hp:b.boss.hp,maxhp:b.boss.maxhp}:null,
  projs:b.projs.map(pr=>({x:pr[0],y:pr[1],cor:pr[2],r:pr[3],kind:pr[4]})),
  eprojs:b.eprojs.map(pr=>({x:pr[0],y:pr[1]})),
  gems:b.gems.map(g=>({x:g[0],y:g[1],xp:g[2]})),
  drops:b.drops.map(d=>({x:d[0],y:d[1],n:d[2],supply:!!d[3]})),
  chests:b.chests.map(c=>({x:c[0],y:c[1],tier:c[2]})),
  turrets:b.turrets.map(t=>({x:t[0],y:t[1]})),
  barricades:b.barricades.map(x=>({x:x[0],y:x[1],w:16,h:118})),
  clones:b.clones.map(c=>({x:c[0],y:c[1],classe:c[2],skin:c[3],walk:c[4],face:c[5]})),
  zones:b.zones.map(zn=>({kind:zn[0],x:zn[1],y:zn[2],r:zn[3],t:zn[4]})),
  telegraphs:b.telegraphs.map(tg=>({kind:tg[0],x:tg[1],y:tg[2],r:tg[3],
   ang:tg[4],len:tg[5],wid:tg[6],t:tg[7],dur:1})),
  farol:b.farol,parts:[],texts:[],shake:0,flash:0,over:b.over,
  victory:b.victory,threat:threatAt(b.t)};
}
/* PeerJS só é carregado (CDN) quando alguém cria/entra numa sala —
   o modo single funciona offline. */
export function loadPeerJS(){
 return new Promise((resolve,reject)=>{
  if(window.Peer)return resolve();
  const s=document.createElement("script");
  s.src="https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js";
  s.onload=resolve;s.onerror=()=>reject(new Error("CDN"));
  document.head.appendChild(s);
 });
}
export function codigoSala(){const letras="ABCDEFGHJKMNPQRSTUVWXYZ23456789";
 let c="";for(let i=0;i<6;i++)c+=letras[irnd(0,letras.length-1)];return c}
export async function hostGame(){
 try{await loadPeerJS()}catch(e){menuErro("Sem internet pra carregar o PeerJS 😢");return}
 estado.roomCode=codigoSala();
 estado.peer=new Peer("zombie-waves-"+estado.roomCode.toLowerCase());
 showScreen("waitScreen");$("roomCode").textContent=estado.roomCode;
 $("waitTxt").textContent="Esperando o parceiro entrar…";
 estado.peer.on("error",err=>{menuErro("Erro de rede: "+err.type);showScreen("menu")});
 estado.peer.on("connection",c=>{
  estado.conn=c;
  estado.conn.on("data",msg=>{
   if(msg.tipo==="ola"){
    estado.myId=0;estado.mode="host";
    const eu=newPlayer(0,prefs.classe,prefs.skin,"Você",PM.up,PM.unlocks);
    const parceiro=newPlayer(1,msg.classe,msg.skin,"Parceiro",msg.metaUp,msg.unlocks);
    estado.G=newGame([eu,parceiro],{map:prefs.mapa,diff:prefs.dificuldade});
    estado.guestInput={x:0,y:0};estado.guestActionQueue=[];estado.guestSeqSeen=0;
    estado.conn.send({tipo:"inicio",map:estado.G.map,diff:estado.G.diff});
    startRunUI();
   }else if(msg.tipo==="input"){
    estado.guestInput={x:msg.x||0,y:msg.y||0};
    for(const a of (msg.acoes||[])){
     if(a.seq>estado.guestSeqSeen){estado.guestSeqSeen=a.seq;estado.guestActionQueue.push(a.acao)}}
   }
  });
  estado.conn.on("close",()=>{toast("👋 Parceiro desconectou")});
 });
}
export async function joinGame(code){
 code=(code||"").trim().toUpperCase();
 if(code.length!==6){menuErro("O código tem 6 caracteres");return}
 try{await loadPeerJS()}catch(e){menuErro("Sem internet pra carregar o PeerJS 😢");return}
 estado.peer=new Peer();
 showScreen("waitScreen");$("roomCode").textContent=code;
 $("waitTxt").textContent="Conectando…";
 estado.peer.on("error",err=>{menuErro("Não achei essa sala ("+err.type+")");showScreen("menu")});
 estado.peer.on("open",()=>{
  estado.conn=estado.peer.connect("zombie-waves-"+code.toLowerCase(),{reliable:true});
  estado.conn.on("open",()=>{
   estado.conn.send({tipo:"ola",classe:prefs.classe,skin:prefs.skin,
    metaUp:PM.up,unlocks:PM.unlocks});
   $("waitTxt").textContent="Conectado! Começando…";
  });
  estado.conn.on("data",msg=>{
   if(msg.tipo==="inicio"){
    estado.myId=1;estado.mode="guest";estado.snapSeqSeen=-1;estado.snapPrev=null;estado.snapCurr=null;
    estado.G=newGame([newPlayer(0,"sobrevivente",0),newPlayer(1,prefs.classe,prefs.skin)],
     {map:msg.map,diff:msg.diff});
    startRunUI();
   }else if(msg.tipo==="snap"){
    if(msg.s.seq<=estado.snapSeqSeen)return; /* descarta snapshot velho */
    estado.snapSeqSeen=msg.s.seq;estado.snapPrev=estado.snapCurr;estado.snapCurr=msg.s;estado.snapAt=performance.now();
    if(msg.s.toastSeq&&msg.s.toastSeq!==joinGame._toastSeq){
     joinGame._toastSeq=msg.s.toastSeq;toast(msg.s.toastMsg)}
    if(msg.s.over&&estado.G&&!estado.G.over){estado.G.over=true;estado.G.victory=msg.s.victory;
     estado.G.t=msg.s.t;estado.G.kills=msg.s.kills;estado.G.moedasGanhas=msg.s.moedasGanhas;
     estado.G.bossKills=0;showEnd()}
   }
  });
  estado.conn.on("close",()=>{toast("👋 Host desconectou — fim da partida")});
 });
}

