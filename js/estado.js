/* Zombie Waves — estado.js
   Estado compartilhado, preferências/meta-progressão e recursos mobile/PWA. */
import { CLASS_DEFS, DIFF_DEFS, MAP_DEFS, PASSIVE_DEFS, WEAPON_DEFS, threatAt } from "./dados.js";
import { $, WORLD, rnd } from "./utils.js";

/* ================= 3. ESTADO E META-PROGRESSÃO ================= */
export let prefs={};
try{prefs=JSON.parse(localStorage.getItem("pza-prefs")||"{}")}catch(e){prefs={}}
prefs.classe=CLASS_DEFS[prefs.classe]?prefs.classe:"sobrevivente";
prefs.skin=prefs.skin||0;prefs.mute=!!prefs.mute;
prefs.reduceShake=!!prefs.reduceShake;prefs.reduceFlash=!!prefs.reduceFlash;
prefs.vibrate=prefs.vibrate!==false;
prefs.mapa=MAP_DEFS[prefs.mapa]?prefs.mapa:"cemiterio";
prefs.dificuldade=DIFF_DEFS[prefs.dificuldade]?prefs.dificuldade:"normal";
prefs.meta=prefs.meta||{};export const PM=prefs.meta;
PM.coins=PM.coins||0;PM.up=PM.up||{};PM.ach=PM.ach||{};PM.unlocks=PM.unlocks||{};
PM.best=PM.best||0;PM.bestKills=PM.bestKills||0;PM.runs=PM.runs||0;PM.wins=PM.wins||0;
export const savePrefs=()=>{try{localStorage.setItem("pza-prefs",JSON.stringify(prefs))}catch(e){}};
/* --- mobile/PWA: toque, vibração, tela cheia, wake lock, qualidade --- */
export const EH_TOQUE=window.matchMedia&&matchMedia("(pointer:coarse)").matches;
export const TELA_PEQUENA=Math.min(screen.width||9999,screen.height||9999)<=820;
export function vibrar(padrao){if(!prefs.vibrate||prefs.mute)return;
 try{if(navigator.vibrate)navigator.vibrate(padrao)}catch(e){}}
let wakeLock=null;
export async function segurarTela(){try{if("wakeLock" in navigator&&!wakeLock)
 wakeLock=await navigator.wakeLock.request("screen")}catch(e){}}
export function soltarTela(){try{if(wakeLock)wakeLock.release()}catch(e){}wakeLock=null}
document.addEventListener("visibilitychange",()=>{
 if(document.visibilityState==="visible"&&estado.G&&!estado.G.over)segurarTela()});
export function telaCheiaPaisagem(){if(!EH_TOQUE)return;
 try{const el=document.documentElement;
  if(el.requestFullscreen&&!document.fullscreenElement)
   el.requestFullscreen({navigationUI:"hide"}).catch(()=>{});
 }catch(e){}
 try{if(screen.orientation&&screen.orientation.lock)
  screen.orientation.lock("landscape").catch(()=>{})}catch(e){}}
if("serviceWorker" in navigator&&/^https?:$/.test(location.protocol)){
 window.addEventListener("load",()=>{
  navigator.serviceWorker.register("sw.js").catch(()=>{})})}
let promptInstalar=null;
window.addEventListener("beforeinstallprompt",e=>{e.preventDefault();
 promptInstalar=e;const b=$("btnInstall");if(b)b.classList.remove("hidden")});
window.addEventListener("appinstalled",()=>{promptInstalar=null;
 const b=$("btnInstall");if(b)b.classList.add("hidden")});
export function classUnlocked(id){return id!=="sombra"||!!PM.unlocks.classe_sombra}
export function weaponUnlocked(id){if(id==="drone")return !!PM.unlocks.arma_drone;
 if(id==="missil")return !!PM.unlocks.arma_missil;return true}
export function mapUnlocked(id){return id!=="laboratorio"||!!PM.unlocks.mapa_laboratorio}

/* Estado compartilhado entre os módulos. Fica num objeto só porque
   vários sistemas leem/escrevem nele (simulação, rede, render, input)
   e módulos ES não deixam reatribuir variável importada. */
export const estado={
 mode:"menu", /* menu | single | host | guest */
 G:null,peer:null,conn:null,myId:0,roomCode:"",
 keys:{},joyVec:{x:0,y:0},lastTs:0,toastT:0,accum:0,snapTimer:0,
 guestInput:{x:0,y:0},guestActionQueue:[],guestSeqSeen:0,
 snapPrev:null,snapCurr:null,snapAt:0,snapSeqSeen:-1,guestSeq:0,
 treeOpen:false,paused:false,banishMode:false,choiceShownFor:"",
 frameEMA:16,
 QUALIDADE:(EH_TOQUE||TELA_PEQUENA)?1:2, /* 2 alta, 1 média, 0 leve */
 PART_CAP:(EH_TOQUE||TELA_PEQUENA)?240:520
};

export function newPlayer(id,classe,skin,nome,metaUp,unlocks){
 const c=CLASS_DEFS[classe]||CLASS_DEFS.sobrevivente;
 const p={id,classe,skin:skin||0,nome:nome||("Jogador "+(id+1)),
  x:WORLD.w/2+(id?80:-80),y:WORLD.h/2,vx:0,vy:0,hp:c.hp,maxhp:c.hp,
  face:1,walk:0,kills:0,down:false,dead:false,reviveT:0,iframes:0,revives:0,
  weapons:{},passivas:{},items:{},tree:{},skillPts:0,cds:[0,0,0],
  ult:0,ultBuff:0,dashT:0,dashDx:0,dashDy:0,healCapT:0,healCapUsed:0,
  pending:0,choices:null,choiceKind:null,choiceTimer:0,rerolls:2,banishes:1,banned:{},
  metaUp:metaUp||{},unlocks:unlocks||{},st:null};
 p.weapons[c.arma]={lvl:1,t:rnd(0,.2),evo:false,ang:0};
 recalcStats(p,true);p.hp=p.maxhp;
 return p;
}
/* Recalcula os stats derivados a partir de classe+passivas+itens+árvore.
   É o coração da build: tudo que empilha passa por aqui. */
export function recalcStats(p,primeiraVez){
 const c=CLASS_DEFS[p.classe],up=p.metaUp||{},pv=p.passivas,it=p.items,tr=p.tree;
 const q=id=>pv[id]||0, n=id=>it[id]||0;
 const tags={fogo:0,gelo:0,critico:0};
 for(const wid in p.weapons)for(const t of WEAPON_DEFS[wid].tags)tags[t]++;
 for(const pid in pv)for(const t of PASSIVE_DEFS[pid].tags)tags[t]++;
 const sin={fogo:tags.fogo>=4?2:tags.fogo>=2?1:0,gelo:tags.gelo>=4?2:tags.gelo>=2?1:0,
            critico:tags.critico>=4?2:tags.critico>=2?1:0};
 const oldMax=p.maxhp||c.hp;
 const st={
  dmgMul:(1+(up.dano||0)*.04)*(1+q("dano")*.12)*(1-q("regen")*.03)*
         Math.pow(.9,n("espelho"))*(tr.sob_mob_3?1.15:1)*(tr.ati_dano_1?1.10:1)*(tr.ati_mob_3?1.10:1),
  areaMul:(1+q("area")*.15)*(1+.35*n("nucleo")/(1+.25*Math.max(0,n("nucleo")-1)))*(tr.cri_mob_2?1.4:1),
  cdMul:Math.max(.35,(1+q("area")*.04)*(1-q("velocidade")*.06)*Math.pow(.955,n("bateria"))*
        (tr.ati_mob_2?.85:1)*(tr.cri_mob_3?.85:1)),
  speed:c.speed*(1+(up.velocidade||0)*.02)*(1+q("velocidade")*.07-q("dano")*.02)*
        (1+.05*n("bota")/(1+.2*Math.max(0,n("bota")-1)))*(Object.keys(tr).some(k=>/mob_1|def_1|vida_2|dash_1/.test(k))?1.08:1),
  magnet:100*(1+(up.ima||0)*.12)*(1+q("ima")*.45)*(1+.35*n("ima_forte")/(1+.25*Math.max(0,n("ima_forte")-1)))*(tr.sob_mob_2?1.6:1),
  crit:Math.min(.85,.05+q("critico")*.08+n("lente")*.07)+(sin.critico? .10:0)+(tr.ati_dano_2?.15:0)+(tr.som_crit_1?.12:0)+(n("coracao_tempestade")?.15:0),
  critMul:sin.critico>=2?2.6:(tr.som_crit_2?2.4:2),
  pierce:(tr.ati_perf_1?1:0), extraProj:(tr.ati_perf_2?1:0)+n("espelho"),
  ricochet:q("ricochete")+n("espinho"), chainBonus:q("cadeia"),
  armor:Math.min(.6,(tr.sob_vida_2?.15:0)+(tr.med_def_2?.20:0)),
  regen:.6+q("regen")*.7+(tr.med_reg_1?1:0)+(tr.sob_mob_3?.8:0),
  ultMul:1+.6*n("ampulheta")/(1+.3*Math.max(0,n("ampulheta")-1)),
  healMul:tr.med_cura_2?1.5:1,
  burnMul:(sin.fogo?1.5:1)*(tr.pir_fogo_1?1.6:1),
  slowMul:sin.gelo?1.5:1,
  tags,sin
 };
 p.maxhp=c.hp+(up.vida||0)*10+q("vida")*25+n("placa")*18-q("vampiro")*10+
  ((tr.sob_vida_1||tr.med_cura_1||tr.cri_gelo_1||tr.pir_vida_1)?(tr.sob_vida_1?25:20):0);
 if(!primeiraVez&&p.maxhp>oldMax)p.hp=Math.min(p.maxhp,p.hp+(p.maxhp-oldMax));
 p.hp=Math.min(p.hp,p.maxhp);
 p.st=st;return st;
}
export function newGame(players,opts){
 opts=opts||{};
 return {t:0,players,enemies:[],projs:[],eprojs:[],gems:[],drops:[],chests:[],
  turrets:[],barricades:[],zones:[],telegraphs:[],parts:[],texts:[],clones:[],
  diamonds:0,level:1,xp:0,xpNext:6,kills:0,bossKills:0,zid:1,over:false,victory:false,
  shake:0,flash:0,hitStop:0,procBudget:0,rewarded:false,bossIdx:0,boss:null,
  director:{orcamento:6,spawnT:0,eliteT:150,looterT:80,eventoT:55,farolT:150},
  farol:null,lojaAte:0,objetivo:"",toastMsg:"",toastSeq:0,
  map:MAP_DEFS[opts.map]?opts.map:prefs.mapa,
  diff:DIFF_DEFS[opts.diff]?opts.diff:prefs.dificuldade,
  threat:threatAt(0),slowmo:1};
}
export function toast(msg){if(estado.G){estado.G.toastMsg=msg;estado.G.toastSeq++}
 const t=$("toast");if(t){t.textContent=msg;t.style.opacity=1}estado.toastT=2.4}

