/* Zombie Waves — simulacao.js
   Simulação do mundo em timestep fixo (host/single). */
import { updateProjectiles, updateWeapons, updateZones, useAbility } from "./armas.js";
import { stopMusic } from "./audio.js";
import { burst, damageEnemy, enemiesInRadius } from "./combate.js";
import { ACH_DEFS, DIFF_DEFS, threatAt } from "./dados.js";
import { applyChoice, banishChoice, buyShop, buyTurret, offerChoice, rerollChoice } from "./escolhas.js";
import { PM, estado, savePrefs, toast } from "./estado.js";
import { showEnd } from "./main.js";
import { diretor, updateEnemy, updateFarol, updatePickups, updateTelegraphs } from "./mundo.js";
import { WORLD, clamp, enemyHash, partPool, textPool } from "./utils.js";

/* ================= 12. SIMULAÇÃO (timestep fixo) =================
   updateSim roda sempre com dt fixo (1/60) via acumulador no loop —
   a física não muda se o monitor for 60Hz ou 144Hz. */
export function updateSim(dt,inputs){
 if(!estado.G||estado.G.over)return;
 /* duo: escolha de um não congela o outro — slow-mo + timer que
    escolhe sozinho se demorar. Single: pausa de verdade (no loop). */
 const alguemEscolhendo=estado.G.players.some(p=>p.choices);
 estado.G.slowmo=(estado.G.players.length>1&&alguemEscolhendo)?.3:1;
 dt*=estado.G.slowmo;
 if(estado.G.hitStop>0){estado.G.hitStop-=dt;dt*=.25}
 estado.G.t+=dt;estado.G.threat=threatAt(estado.G.t);
 estado.G.procBudget=90; /* teto de procs em cadeia por tick */
 estado.G.shake=Math.max(0,estado.G.shake-dt*26);
 estado.G.flash=Math.max(0,estado.G.flash-dt*1.6);
 if(!estado.G.farol)estado.G.objetivo=estado.G.boss?("⚔️ Derrote "+estado.G.boss.nome):
  (estado.G.t<60?"Sobreviva e monte sua build":"");
 /* jogadores */
 estado.G.players.forEach((p,i)=>{
  const inp=inputs[i]||{x:0,y:0,acoes:[]};
  p.cds=p.cds.map(c=>Math.max(0,c-dt));
  p.iframes=Math.max(0,p.iframes-dt);
  p.ultBuff=Math.max(0,p.ultBuff-dt);
  p.healCapT+=dt;if(p.healCapT>=1){p.healCapT=0;p.healCapUsed=0}
  if(p.choices){p.choiceTimer-=dt/estado.G.slowmo; /* timer em tempo real */
   if(p.choiceTimer<=0)applyChoice(p,0)}
  for(const acao of (inp.acoes||[])){
   if(acao==="q")useAbility(p,0,inp.x,inp.y);
   else if(acao==="e")useAbility(p,1,inp.x,inp.y);
   else if(acao==="ult")useAbility(p,2,inp.x,inp.y);
   else if(acao==="v")buyShop(p);
   else if(acao==="r")buyTurret(p);
   else if(acao.startsWith("escolha"))applyChoice(p,+acao.slice(7));
   else if(acao==="reroll")rerollChoice(p);
   else if(acao.startsWith("banir"))banishChoice(p,+acao.slice(5));
  }
  if(p.down){ /* parceiro perto revive */
   let ajudante=null;
   for(const q of estado.G.players)if(q!==p&&!q.down&&Math.hypot(q.x-p.x,q.y-p.y)<95)ajudante=q;
   if(ajudante){p.reviveT+=dt*(ajudante.tree.med_def_3?2:1)*
     (ajudante.classe==="medica"?1.5:1);
    if(p.reviveT>=3){p.down=false;p.hp=p.maxhp*.45;p.reviveT=0;p.iframes=1.5;
     toast("💖 "+p.nome+" foi revivido!")}}
   else p.reviveT=Math.max(0,p.reviveT-dt);
   return}
  let mx=inp.x||0,my=inp.y||0;
  const m=Math.hypot(mx,my);if(m>1){mx/=m;my/=m}
  let sp=p.st.speed*(p.ultBuff>0&&p.classe==="sobrevivente"?1.35:1);
  if(p.dashT>0){p.dashT-=dt;mx=p.dashDx;my=p.dashDy;sp=780;
   burst(p.x,p.y,"#c98aff",2,60);
   if(p.tree.som_dash_2){const alvos=[];
    enemiesInRadius(p.x,p.y,54,z=>{if(estado.G.t-(z.dashHitT||0)>.4){z.dashHitT=estado.G.t;alvos.push(z)}});
    for(const z of alvos)damageEnemy(z,34*p.st.dmgMul,p,{tag:"critico"})}}
  p.x=clamp(p.x+mx*sp*dt,26,WORLD.w-26);
  p.y=clamp(p.y+my*sp*dt,26,WORLD.h-26);
  if(mx)p.face=mx>0?1:-1;
  if(m>.1||p.dashT>0)p.walk+=dt*10;
  p.hp=Math.min(p.maxhp,p.hp+p.st.regen*dt);
  /* aura vital da Médica pro parceiro */
  if(p.tree.med_reg_2)for(const q of estado.G.players)
   if(q!==p&&!q.down)q.hp=Math.min(q.maxhp,q.hp+.6*dt);
  updateWeapons(p,dt);
 });
 /* escolhas pendentes de level-up */
 for(const p of estado.G.players)
  if(p.pending>0&&!p.choices&&!p.down){p.pending--;offerChoice(p,"level")}
 diretor(dt);
 updateFarol(dt);
 /* grade espacial refeita a cada tick */
 enemyHash.clear();
 for(const z of estado.G.enemies)if(!z.dead)enemyHash.insert(z);
 for(const z of estado.G.enemies)updateEnemy(z,dt);
 /* separação leve entre inimigos (só vizinhos da grade) */
 for(const z of estado.G.enemies){
  if(z.dead||z.boss)continue;
  enemyHash.query(z.x,z.y,z.r+18,o=>{
   if(o===z||o.dead)return;
   const dx=z.x-o.x,dy=z.y-o.y,d2=dx*dx+dy*dy,min=z.r+o.r;
   if(d2>0&&d2<min*min){const d=Math.sqrt(d2),empurra=(min-d)/d*.28;
    z.x+=dx*empurra;z.y+=dy*empurra}})}
 updateProjectiles(dt);
 updateZones(dt);
 updateTelegraphs(dt);
 updatePickups(dt);
 /* limpeza + partículas/textos */
 for(let i=estado.G.enemies.length-1;i>=0;i--)
  if(estado.G.enemies[i].dead)estado.G.enemies.splice(i,1);
 for(let i=estado.G.parts.length-1;i>=0;i--){const pt=estado.G.parts[i];pt.t+=dt;
  pt.x+=pt.vx*dt;pt.y+=pt.vy*dt;pt.vy+=(pt.grav||0)*dt;
  if(pt.t>=pt.life){estado.G.parts.splice(i,1);partPool.put(pt)}}
 for(let i=estado.G.texts.length-1;i>=0;i--){const tx=estado.G.texts[i];tx.t+=dt;tx.y-=34*dt;
  if(tx.t>.85){estado.G.texts.splice(i,1);textPool.put(tx)}}
}
export function unlockAch(id){
 if(PM.ach[id])return;PM.ach[id]=true;savePrefs();
 toast("🏆 Conquista: "+ACH_DEFS[id].nome);
}
export function checkAchievements(){
 if(estado.G.t>=60)unlockAch("primeira");
 if(estado.G.t>=300)unlockAch("cinco");
 if(estado.G.t>=600)unlockAch("dez");
 if(estado.G.kills>=800)unlockAch("cacador");
 if(estado.G.bossKills>=1)unlockAch("boss");
}
export function endGame(victory){
 if(!estado.G||estado.G.over)return;
 estado.G.over=true;estado.G.victory=!!victory;stopMusic();
 const df=DIFF_DEFS[estado.G.diff];
 const moedas=Math.round((estado.G.t/60*22+estado.G.kills*.35+estado.G.bossKills*90+
  (victory?260:0))*df.reward*(1+(PM.up.moedas||0)*.1));
 if(estado.mode!=="guest"&&!estado.G.rewarded){
  estado.G.rewarded=true;PM.coins+=moedas;PM.runs++;
  if(victory){PM.wins++;unlockAch("quinze")}
  PM.best=Math.max(PM.best,Math.floor(estado.G.t));
  PM.bestKills=Math.max(PM.bestKills,estado.G.kills);
  if(estado.G.players.length>1)unlockAch("dupla");
  checkAchievements();savePrefs();
 }
 estado.G.moedasGanhas=moedas;
 showEnd();
}

