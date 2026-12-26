/* Zombie Waves — combate.js
   Combate: dano, status, proc chains, explosões e dano no jogador. */
import { sBoom, sHit, sHurt, sfx } from "./audio.js";
import { ENEMY_DEFS } from "./dados.js";
import { estado, prefs, toast } from "./estado.js";
import { explodeEnemy, spawnChest, spawnEnemy } from "./mundo.js";
import { endGame } from "./simulacao.js";
import { dist2, enemyHash, irnd, partPool, rnd, textPool } from "./utils.js";

/* ================= 6. COMBATE: DANO, STATUS E PROC CHAINS ================= */
export function burst(x,y,cor,n,sp){if(!estado.G||estado.G.parts.length>estado.PART_CAP)return;
 n=Math.max(1,Math.round((n||10)*(estado.QUALIDADE===2?1:estado.QUALIDADE===1?.55:.3)));
 for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(30,sp||160),pt=partPool.get();
  pt.x=x;pt.y=y;pt.vx=Math.cos(a)*v;pt.vy=Math.sin(a)*v;pt.t=0;pt.life=rnd(.25,.65);
  pt.cor=cor;pt.sz=rnd(2,5);pt.grav=130;pt.ring=0;pt.line=null;estado.G.parts.push(pt)}}
export function ringFx(x,y,cor){if(!estado.G||estado.G.parts.length>estado.PART_CAP)return;const pt=partPool.get();
 pt.x=x;pt.y=y;pt.vx=0;pt.vy=0;pt.t=0;pt.life=.38;pt.cor=cor;pt.sz=3;pt.grav=0;pt.ring=8;pt.line=null;
 estado.G.parts.push(pt)}
export function lineFx(x1,y1,x2,y2,cor){if(!estado.G||estado.G.parts.length>estado.PART_CAP)return;const pt=partPool.get();
 pt.x=x1;pt.y=y1;pt.vx=0;pt.vy=0;pt.t=0;pt.life=.14;pt.cor=cor;pt.sz=3;pt.grav=0;pt.ring=0;
 pt.line={x:x2,y:y2};estado.G.parts.push(pt)}
/* Números de dano agregados: junta o dano no mesmo zumbi numa janela
   curta e tem teto de textos na tela. */
export function addDamageText(z,dmg,crit){
 if(z.txtRef&&z.txtRef.t<.28){z.txtRef.valor+=dmg;z.txtRef.txt=String(Math.round(z.txtRef.valor));
  if(crit)z.txtRef.cor="#ffd94d";z.txtRef.x=z.x;z.txtRef.y=z.y-z.r-14;return}
 if(estado.G.texts.length>=42)return;
 const tx=textPool.get();tx.x=z.x+rnd(-8,8);tx.y=z.y-z.r-14;tx.valor=dmg;
 tx.txt=String(Math.round(dmg));tx.cor=crit?"#ffd94d":"#ffffff";tx.t=0;tx.big=!!crit;
 estado.G.texts.push(tx);z.txtRef=tx;
}
export function addText(x,y,txt,cor){if(!estado.G||estado.G.texts.length>=46)return;const tx=textPool.get();
 tx.x=x;tx.y=y;tx.txt=txt;tx.valor=0;tx.cor=cor||"#fff";tx.t=0;tx.big=true;estado.G.texts.push(tx)}

/* Orçamento de procs por tick: mesmo com build maluca, no máximo N
   efeitos em cadeia disparam por tick — o resto simplesmente não proc. */
export function podeProc(){if(estado.G.procBudget<=0)return false;estado.G.procBudget--;return true}

export function nearestEnemy(x,y,maxD,ignorar){
 let best=null,bd=(maxD||9999)*(maxD||9999);
 enemyHash.query(x,y,Math.min(maxD||9999,760),z=>{
  if(z.dead||z===ignorar)return;const dx=z.x-x,dy=z.y-y,d=dx*dx+dy*dy;
  if(d<bd){bd=d;best=z}});
 if(!best&&(maxD||9999)>760){for(const z of estado.G.enemies){if(z.dead||z===ignorar)continue;
  const d=dist2({x,y},z);if(d<bd){bd=d;best=z}}}
 return best;
}
export function enemiesInRadius(x,y,r,fn){
 enemyHash.query(x,y,r,z=>{if(z.dead)return;
  const dx=z.x-x,dy=z.y-y;if(dx*dx+dy*dy<=(r+z.r)*(r+z.r))fn(z)});
}

/* Dano num inimigo. opts: {semCrit, profundidade (proc chain), tag,
   fonte:"arma"|"proc"|"explosao", knockX, knockY} */
export function damageEnemy(z,dmg,p,opts){
 if(!z||z.dead||dmg<=0)return;
 opts=opts||{};const prof=opts.profundidade||0;
 /* Escudeiro: dano vindo da frente é quase todo bloqueado. */
 if(z.tipo==="escudo"&&p){
  const dx=p.x-z.x,dy=p.y-z.y,m=Math.hypot(dx,dy)||1;
  if((dx/m)*z.faceX+(dy/m)*z.faceY>.35){dmg*=.12;
   if(Math.random()<.3)addText(z.x,z.y-34,"🛡️","#c7cede")}}
 if(z.tipo==="escudo"&&opts.fonte==="explosao")dmg*=.6;
 if(z.boss&&p&&p.tree&&(p.tree.ati_dano_3||p.tree.som_crit_3))dmg*=1.35;
 if(z.elite&&p&&p.tree&&p.tree.som_crit_3)dmg*=1.4;
 if(p&&(z.slow>0||z.freeze>0)){
  if(p.tree&&p.tree.cri_dano_1)dmg*=1.15;
  dmg*=1+(p.items.gelo_quebra||0)*.18}
 let crit=false;
 if(p&&!opts.semCrit&&Math.random()<p.st.crit){crit=true;dmg*=p.st.critMul}
 z.hp-=dmg;z.flash=.09;z.ultimoAtacante=p||z.ultimoAtacante;
 if(opts.knockX){const kb=z.boss?.06:z.tipo==="tanque"?.25:1;
  z.x+=opts.knockX*kb;z.y+=opts.knockY*kb}
 addDamageText(z,dmg,crit);
 if(p){p.ult=Math.min(100,p.ult+dmg*.012*p.st.ultMul);
  /* --- procs de acerto (com teto de profundidade/orçamento) --- */
  if(prof<3){
   if(crit&&(p.items.bobina||p.items.coracao_tempestade)&&podeProc()){
    chainLightning(z.x,z.y-14,2+(p.items.bobina||0),
     (14+10*(p.items.bobina||0)+8*(p.items.coracao_tempestade||0))*p.st.dmgMul,p,prof+1,z)}
   const chanceBurn=Math.min(.85,(p.items.incendiario||0)*.16+(opts.tag==="fogo"?.35:0));
   if(chanceBurn>0&&Math.random()<chanceBurn){
    z.burn=Math.max(z.burn,2.2);z.burnDps=Math.max(z.burnDps,7*p.st.dmgMul*p.st.burnMul);
    z.burnDono=p}
   if(p.st.sin.gelo>=2&&Math.random()<.10)z.freeze=Math.max(z.freeze,.7);
   if(opts.tag==="gelo")z.slow=Math.max(z.slow,1.1*p.st.slowMul);
  }}
 if(z.elite&&!z.mutou&&z.hp<z.maxhp*.5){z.mutou=true;z.sp*=1.3;z.dmg*=1.25;
  burst(z.x,z.y,"#ff5d73",22,220);addText(z.x,z.y-44,"💢 MUTOU!","#ff8aa0");sBoom()}
 if(z.hp<=0)killEnemy(z,p,prof);
}
export function killEnemy(z,p,prof){
 if(z.dead)return;z.dead=true;estado.G.kills++;if(p){p.kills++;
  p.ult=Math.min(100,p.ult+1.1*p.st.ultMul)}
 const d=ENEMY_DEFS[z.tipo];
 burst(z.x,z.y,z.boss?"#ffd94d":d.cor,z.boss?70:z.elite?34:13,230);
 ringFx(z.x,z.y-10,d.cor);sHit();
 if(z.boss){estado.G.bossKills++;estado.G.hitStop=Math.max(estado.G.hitStop,.12);estado.G.shake=Math.max(estado.G.shake,9);
  toast("👑 "+z.nome+" DERROTADO!");sBoom();
  spawnChest(z.x,z.y,"lendario");estado.G.diamonds+=60;
  if(estado.G.boss===z)estado.G.boss=null;
  if(z.bossId==="colosso")endGame(true);
 }else if(z.elite){spawnChest(z.x,z.y,"incomum");estado.G.diamonds+=15;
  toast("⭐ Elite derrotado! Baú garantido")}
 if(z.tipo==="saqueador"){estado.G.diamonds+=irnd(25,45);
  addText(z.x,z.y-30,"💎 saque!","#57d7ff");
  if(Math.random()<.5)spawnChest(z.x,z.y,"comum")}
 if(z.tipo==="splitter"||(z.freeze>0&&p&&p.tree&&p.tree.cri_dano_2)){
  const n=z.tipo==="splitter"?3:2;
  for(let i=0;i<n;i++)spawnEnemy("filhote",z.x+rnd(-18,18),z.y+rnd(-18,18))}
 if(z.tipo==="explosivo"&&!z.explodiu)explodeEnemy(z);
 /* gema de XP (funde com gema perto — ver updateGems) */
 estado.G.gems.push({x:z.x,y:z.y,vx:rnd(-40,40),vy:rnd(-40,40),xp:z.xp});
 if(Math.random()<.07)estado.G.drops.push({x:z.x+rnd(-14,14),y:z.y+rnd(-14,14),n:irnd(4,12)});
 /* --- procs de morte --- */
 if(p){
  const curaKill=(p.passivas.vampiro||0)*.8+(p.items.sanguessuga||0)*1.1;
  if(curaKill>0&&p.hp<p.maxhp){ /* teto de cura por segundo */
   const teto=6+(p.items.sanguessuga||0)*2;
   const cura=Math.min(curaKill,Math.max(0,teto-p.healCapUsed),p.maxhp-p.hp);
   if(cura>0){p.hp+=cura;p.healCapUsed+=cura}}
  const explDmg=(p.passivas.explosao||0)*16+(p.items.barril||0)*22+
   (p.st.sin.fogo>=2&&z.burn>0?20:0);
  if(explDmg>0&&prof<3&&podeProc()){
   explodeArea(z.x,z.y,(78+(p.items.nucleo||0)*26)*p.st.areaMul,
    explDmg*p.st.dmgMul,p,prof+1)} /* a explosão pode critar: damageEnemy rola crit */
 }
}
export function explodeArea(x,y,rad,dmg,p,prof){
 burst(x,y,"#ffb84d",24,260);burst(x,y,"#ff5d73",12,180);ringFx(x,y,"#ffb84d");
 estado.G.shake=Math.max(estado.G.shake,prefs.reduceShake?1.5:4);sBoom();
 const alvos=[];enemiesInRadius(x,y,rad,z=>alvos.push(z));
 for(const z of alvos)damageEnemy(z,dmg,p,{profundidade:prof||0,fonte:"explosao",tag:"fogo"});
}
export function chainLightning(x,y,saltos,dmg,p,prof,origem){
 let deX=x,deY=y,atual=origem;const vistos=new Set();
 if(atual)vistos.add(atual.id);
 for(let i=0;i<saltos;i++){
  let best=null,bd=210*210;
  enemyHash.query(deX,deY,210,z=>{if(z.dead||vistos.has(z.id))return;
   const d=dist2({x:deX,y:deY},z);if(d<bd){bd=d;best=z}});
  if(!best)break;
  vistos.add(best.id);lineFx(deX,deY,best.x,best.y-14,"#fff36b");
  burst(best.x,best.y-14,"#ffe94d",5,130);
  if(p&&p.items.coracao_tempestade){ /* lendário: raio queima */
   best.burn=Math.max(best.burn,2);best.burnDps=Math.max(best.burnDps,9*p.st.dmgMul);
   best.burnDono=p}
  damageEnemy(best,dmg,p,{profundidade:prof,fonte:"proc"});
  deX=best.x;deY=best.y-14;atual=best;
 }
 sfx("raio",1200,.08,"sawtooth",.02,-700,90);
}
export function damagePlayer(p,dmg,fonte){
 if(!p||p.down||p.dead||p.iframes>0||estado.G.over)return;
 if(p.dashT>0&&p.tree.som_dash_3)return;
 dmg*=1-p.st.armor;p.hp-=dmg;p.iframes=.28;sHurt();
 estado.G.shake=Math.max(estado.G.shake,prefs.reduceShake?1:3.5);
 if(!prefs.reduceFlash)estado.G.flash=Math.max(estado.G.flash,.22);
 burst(p.x,p.y-16,"#ff5d73",8,150);
 if(p.hp<=0){p.hp=0;
  /* revives de itens/árvore têm prioridade sobre cair */
  const fenix=p.items.fenix||0;
  if(fenix>(p.fenixUsadas||0)){p.fenixUsadas=(p.fenixUsadas||0)+1;
   p.hp=p.maxhp*.6;p.iframes=2;toast("🪶 A fênix te trouxe de volta!");
   explodeArea(p.x,p.y,150,40,p,1);return}
  if(p.revives>0){p.revives--;p.hp=p.maxhp*.5;p.iframes=2;
   toast("💖 "+p.nome+" reviveu!");burst(p.x,p.y,"#7CFC98",30,220);return}
  p.down=true;p.reviveT=0;toast("💀 "+p.nome+" caiu! Fique perto pra reviver");
  if(estado.G.players.every(q=>q.down||q.dead))endGame(false);
 }
}
export function healPlayer(p,valor){if(p.down||p.dead)return;
 p.hp=Math.min(p.maxhp,p.hp+valor*(p.st?p.st.healMul:1));
 burst(p.x,p.y-18,"#7CFC98",10,110)}

