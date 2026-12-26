/* Zombie Waves — armas.js
   Armas automáticas, habilidades de classe (Q/E) e ults. */
import { sBoom, sShoot, sfx } from "./audio.js";
import { burst, chainLightning, damageEnemy, damagePlayer, enemiesInRadius, explodeArea, healPlayer, lineFx, nearestEnemy, podeProc, ringFx } from "./combate.js";
import { CLASS_DEFS, WEAPON_DEFS } from "./dados.js";
import { estado, prefs, recalcStats, toast } from "./estado.js";
import { WORLD, clamp, dist2, enemyHash, partPool, projPool, rnd } from "./utils.js";

/* ================= 7. ARMAS AUTOMÁTICAS ================= */
export function weaponStats(p,id){
 const w=p.weapons[id],d=WEAPON_DEFS[id],l=w.lvl;
 return {cd:d.cd*(1-(l-1)*.07)*(w.evo?.82:1)*p.st.cdMul,
  dmg:d.dmg*(1+(l-1)*.45)*(w.evo?1.9:1)*p.st.dmgMul*(p.ultBuff>0?1.6:1),
  n:d.n+Math.floor((l-1)/2)+(w.evo?2:0),alcance:d.alcance*(p.tree.ati_mob_3?1.25:1)};
}
export function fireProj(p,x,y,ang,sp,dmg,r,pierce,cor,life,kind,opts){
 const pr=projPool.get();opts=opts||{};
 pr.x=x;pr.y=y;pr.vx=Math.cos(ang)*sp;pr.vy=Math.sin(ang)*sp;pr.dmg=dmg;pr.r=r;
 pr.pierce=pierce;pr.cor=cor;pr.life=life||1.1;pr.kind=kind||"tiro";pr.owner=p?p.id:-1;
 pr.dono=p;pr.hit={};pr.ricochet=p?p.st.ricochet:0;pr.tag=opts.tag||null;
 pr.area=opts.area||0;pr.volta=0;pr.ang=ang;
 estado.G.projs.push(pr);
 if(estado.G.parts.length<estado.PART_CAP){const pt=partPool.get();
  pt.x=x+Math.cos(ang)*16;pt.y=y+Math.sin(ang)*16;pt.vx=Math.cos(ang)*70;pt.vy=Math.sin(ang)*70;
  pt.t=0;pt.life=.07;pt.cor="#fff3a6";pt.sz=6;pt.grav=0;pt.ring=0;pt.line=null;estado.G.parts.push(pt)}
 return pr;
}
export function updateWeapons(p,dt){
 if(p.down||p.dead)return;
 for(const id in p.weapons){
  const w=p.weapons[id],d=WEAPON_DEFS[id],st=weaponStats(p,id);
  w.t-=dt;
  if(d.kind==="orbita"){ /* machados: dano contínuo ao encostar */
   const n=st.n+p.st.extraProj,rad=(78+w.lvl*9)*p.st.areaMul;
   w.ang=(w.ang||0)+dt*3.6;
   for(let i=0;i<n;i++){const a=w.ang+i*6.283/n;
    const x=p.x+Math.cos(a)*rad,y=p.y-10+Math.sin(a)*rad*.82;
    enemiesInRadius(x,y,20,z=>{if(estado.G.t-(z.orbT||0)>.34){z.orbT=estado.G.t;
     damageEnemy(z,st.dmg,p,{tag:"critico",knockX:Math.cos(a)*8,knockY:Math.sin(a)*8})}})}
   continue}
  if(d.kind==="aura"||d.kind==="nova"){
   if(w.t>0)continue;
   const alvo=nearestEnemy(p.x,p.y,st.alcance*p.st.areaMul+60);
   if(d.kind==="nova"&&!alvo)continue;
   w.t=st.cd;const rad=st.alcance*p.st.areaMul*(1+(w.lvl-1)*.12);
   ringFx(p.x,p.y-8,d.kind==="nova"?"#9be7ff":"#ffe98a");
   const alvos=[];enemiesInRadius(p.x,p.y,rad,z=>alvos.push(z));
   for(const z of alvos){damageEnemy(z,st.dmg,p,{tag:"gelo"});
    if(d.kind==="nova"){z.slow=Math.max(z.slow,1.6*p.st.slowMul);
     if(Math.random()<.28+(w.evo?.4:0))z.freeze=Math.max(z.freeze,1.1)}}
   continue}
  if(w.t>0)continue;
  const origemX=p.x,origemY=p.y-16;
  const alvo=nearestEnemy(origemX,origemY,st.alcance);
  if(!alvo)continue;
  w.t=st.cd;const ang=Math.atan2(alvo.y-origemY,alvo.x-origemX);
  if(d.kind==="tiro"||d.kind==="flecha"){
   const n=st.n+p.st.extraProj;sShoot();
   for(let i=0;i<n;i++)
    fireProj(p,origemX,origemY,ang+(i-(n-1)/2)*.09+rnd(-.025,.025),
     d.kind==="flecha"?720:640,st.dmg,5,
     (d.kind==="flecha"?3+(w.evo?4:0):0)+p.st.pierce,
     d.kind==="flecha"?"#b8ffb8":"#ffe98a",d.kind==="flecha"?1.3:1,
     d.kind==="flecha"?"flecha":"tiro",{tag:d.tags[0]});
  }else if(d.kind==="leque"){
   const n=st.n+3+p.st.extraProj;sShoot();sBoom();
   for(let i=0;i<n;i++)
    fireProj(p,origemX,origemY,ang+(i-(n-1)/2)*.13,540,st.dmg,5,p.st.pierce,
     "#ffb84d",.42,"tiro",{tag:"fogo"});
  }else if(d.kind==="cadeia"){
   lineFx(origemX,origemY,alvo.x,alvo.y-14,"#fff36b");
   damageEnemy(alvo,st.dmg,p,{tag:"critico"});
   chainLightning(alvo.x,alvo.y-14,st.n+1+p.st.chainBonus,st.dmg*.85,p,1,alvo);
  }else if(d.kind==="granada"||d.kind==="missil"){
   const n=st.n+p.st.extraProj;
   for(let i=0;i<n;i++)
    fireProj(p,origemX,origemY,ang+rnd(-.35,.35),d.kind==="missil"?430:340,
     st.dmg,8,0,d.kind==="missil"?"#ff8a5d":"#7CFC98",d.kind==="missil"?2.2:.85,
     d.kind,{tag:"fogo",area:(d.kind==="missil"?74:92)*p.st.areaMul});
  }else if(d.kind==="cone"){
   const n=st.n+p.st.extraProj;
   for(let i=0;i<n;i++)
    fireProj(p,origemX,origemY,ang+rnd(-.3,.3),430,st.dmg,9,2,"#ff8a5d",
     st.alcance/430,"chama",{tag:"fogo"});
   sfx("chama",300,.1,"sawtooth",.012,200,120);
  }else if(d.kind==="bumerangue"){
   const n=st.n+p.st.extraProj;
   for(let i=0;i<n;i++)
    fireProj(p,origemX,origemY,ang+(i-(n-1)/2)*.22,520,st.dmg,10,99,
     "#c98aff",1.5,"bumerangue",{tag:"gelo"});
  }else if(d.kind==="drone"){
   /* o drone orbita o dono e atira de lá */
   const a=estado.G.t*1.7+p.id*3,dx=p.x+Math.cos(a)*64,dy=p.y-52+Math.sin(a)*18;
   const da=Math.atan2(alvo.y-dy,alvo.x-dx),n=1+p.st.extraProj;
   for(let i=0;i<n;i++)
    fireProj(p,dx,dy,da+(i-(n-1)/2)*.08,660,st.dmg,5,p.st.pierce,"#57d7ff",1,"tiro",{tag:"critico"});
   sShoot();
  }
 }
}
export function updateProjectiles(dt){
 for(let i=estado.G.projs.length-1;i>=0;i--){
  const pr=estado.G.projs[i];pr.life-=dt;
  if(pr.kind==="missil"){const alvo=nearestEnemy(pr.x,pr.y,560);
   if(alvo){const desejado=Math.atan2(alvo.y-pr.y,alvo.x-pr.x);
    let atual=Math.atan2(pr.vy,pr.vx),dif=desejado-atual;
    while(dif>Math.PI)dif-=6.283;while(dif<-Math.PI)dif+=6.283;
    atual+=clamp(dif,-5.5*dt,5.5*dt);
    const sp=Math.min(560,Math.hypot(pr.vx,pr.vy)+420*dt);
    pr.vx=Math.cos(atual)*sp;pr.vy=Math.sin(atual)*sp}
   if(Math.random()<.7)burst(pr.x,pr.y,"#ffb84d",1,26)}
  if(pr.kind==="bumerangue"&&pr.dono){
   pr.volta+=dt;
   if(pr.volta>.62){const dx=pr.dono.x-pr.x,dy=(pr.dono.y-16)-pr.y,m=Math.hypot(dx,dy)||1;
    pr.vx+=dx/m*1900*dt;pr.vy+=dy/m*1900*dt;
    if(m<26)pr.life=0}}
  if(pr.kind==="granada"){pr.vx*=(1-1.6*dt);pr.vy*=(1-1.6*dt)}
  pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;
  let morreu=pr.life<=0||pr.x<0||pr.y<0||pr.x>WORLD.w||pr.y>WORLD.h;
  if(!morreu){
   let acertou=null;
   enemyHash.query(pr.x,pr.y,pr.r+30,z=>{
    if(acertou||z.dead||pr.hit[z.id])return;
    const dx=z.x-pr.x,dy=(z.y-12)-pr.y;
    if(dx*dx+dy*dy<(z.r+pr.r)*(z.r+pr.r))acertou=z});
   if(acertou){
    pr.hit[acertou.id]=1;
    if(pr.area>0){explodeArea(pr.x,pr.y,pr.area,pr.dmg,pr.dono,0);morreu=true}
    else{
     const m=Math.hypot(pr.vx,pr.vy)||1;
     damageEnemy(acertou,pr.dmg,pr.dono,{tag:pr.tag,
      knockX:pr.vx/m*7,knockY:pr.vy/m*7});
     /* passiva/item de cadeia: acerto salta pra vizinhos */
     if(pr.dono&&pr.dono.st.chainBonus>0&&podeProc())
      chainLightning(acertou.x,acertou.y-14,pr.dono.st.chainBonus,pr.dmg*.5,pr.dono,1,acertou);
     if(pr.pierce>0&&pr.kind!=="bumerangue")pr.pierce--;
     else if(pr.ricochet>0){pr.ricochet--;
      const prox=nearestEnemy(pr.x,pr.y,300,acertou);
      if(prox){const a=Math.atan2(prox.y-12-pr.y,prox.x-pr.x),sp=m;
       pr.vx=Math.cos(a)*sp;pr.vy=Math.sin(a)*sp;pr.life=Math.max(pr.life,.5)}
      else morreu=true}
     else if(pr.kind!=="bumerangue")morreu=true;
    }
   }
  }else if(pr.area>0&&pr.kind==="granada"){
   explodeArea(pr.x,pr.y,pr.area,pr.dmg,pr.dono,0)}
  if(morreu){estado.G.projs.splice(i,1);projPool.put(pr)}
 }
 /* projéteis inimigos (cuspe roxo = perigo) */
 for(let i=estado.G.eprojs.length-1;i>=0;i--){
  const pr=estado.G.eprojs[i];pr.life-=dt;pr.x+=pr.vx*dt;pr.y+=pr.vy*dt;
  let morreu=pr.life<=0;
  if(!morreu)for(const p of estado.G.players){
   if(p.down||p.dead)continue;
   const dx=p.x-pr.x,dy=(p.y-14)-pr.y;
   if(dx*dx+dy*dy<26*26){damagePlayer(p,pr.dmg,"cuspe");morreu=true;break}}
  if(morreu)estado.G.eprojs.splice(i,1);
 }
}

/* ================= 8. HABILIDADES (Q/E) E ULTS (Espaço) ================= */
export function useAbility(p,idx,moveX,moveY){
 if(p.down||p.dead||estado.G.over)return;
 const hab=CLASS_DEFS[p.classe].hab[idx];
 if(hab.ult){if(p.ult<100)return;p.ult=0}
 else{if(p.cds[idx]>0)return;p.cds[idx]=hab.cd*p.st.cdMul}
 const alvo=nearestEnemy(p.x,p.y,760);
 const angAlvo=alvo?Math.atan2(alvo.y-(p.y-16),alvo.x-p.x):(p.face>0?0:Math.PI);
 const area=p.st.areaMul,dmgMul=p.st.dmgMul;
 if(p.classe==="sobrevivente"){
  if(idx===0){estado.G.turrets.push({x:p.x+34*p.face,y:p.y,t:17+(p.tree.sob_tor_2?8:0),cd:0,owner:p.id});
   toast("🔫 Torretta posicionada!")}
  if(idx===1){estado.G.barricades.push({x:p.x+58*p.face,y:p.y,w:16,h:118,t:8*(p.tree.sob_tor_2?1.8:1)});
   burst(p.x+58*p.face,p.y,"#c9a86a",14,120)}
  if(idx===2){p.ultBuff=6;healPlayer(p,30);burst(p.x,p.y,"#ffd94d",30,240);
   toast("⚡ ADRENALINA! Dano e velocidade no talo")}
 }else if(p.classe==="atirador"){
  if(idx===0){for(let i=-1;i<=1;i++)
    fireProj(p,p.x,p.y-16,angAlvo+i*.07,860,55*dmgMul*(p.tree.ati_perf_3?1.5:1),8,
     6+p.st.pierce,"#fff3a6",1.2,"flecha",{tag:"critico"});sShoot()}
  if(idx===1){for(let i=0;i<26;i++){const a=rnd(0,6.28),r=rnd(40,300*area);
    estado.G.zones.push({kind:"chuva",x:p.x+Math.cos(a)*r,y:p.y+Math.sin(a)*r,r:52,t:.55+i*.05,
     dmg:26*dmgMul,owner:p.id,feito:false})}toast("🌧️ Chuva de balas!")}
  if(idx===2){p.ultBuff=6;p.st.crit+=.35;setTimeout(()=>recalcStats(p),6000);
   burst(p.x,p.y,"#ffd94d",30,240);toast("🔥 FOCO TOTAL!")}
 }else if(p.classe==="medica"){
  if(idx===0){for(const q of estado.G.players)if(dist2(p,q)<(260*area)**2)healPlayer(q,34);
   ringFx(p.x,p.y,"#7CFC98")}
  if(idx===1){estado.G.zones.push({kind:"cura",x:p.x,y:p.y,r:130*area,t:12,owner:p.id});
   toast("🏥 Estação médica ativa")}
  if(idx===2){let reviveu=false;
   for(const q of estado.G.players){if(q.down){q.down=false;q.hp=q.maxhp*.7;reviveu=true}
    else healPlayer(q,70)}
   burst(p.x,p.y,"#7CFC98",44,280);
   toast(reviveu?"⚡ DESFIBRILADOR! Parceiro de volta!":"⚡ DESFIBRILADOR! Todo mundo curado");
   const alvos=[];enemiesInRadius(p.x,p.y,300*area,z=>alvos.push(z));
   for(const z of alvos){z.freeze=Math.max(z.freeze,1.4);
    damageEnemy(z,45*dmgMul,p,{})}}
 }else if(p.classe==="criogenica"){
  if(idx===0){const tx=alvo?alvo.x:p.x+220*p.face,ty=alvo?alvo.y:p.y;
   estado.G.zones.push({kind:"gelo",x:tx,y:ty,r:150*area,t:.45,dmg:40*dmgMul,owner:p.id,feito:false})}
  if(idx===1){estado.G.zones.push({kind:"nevasca",x:p.x,y:p.y,r:210*area,t:6,owner:p.id});
   toast("🌨️ Emissor criogênico ligado")}
  if(idx===2){const raio=p.tree.cri_gelo_3?9999:460*area;
   const alvos=[];enemiesInRadius(p.x,p.y,raio,z=>alvos.push(z));
   for(const z of alvos){z.freeze=Math.max(z.freeze,z.boss?1.2:3.2);
    damageEnemy(z,70*dmgMul,p,{tag:"gelo"})}
   ringFx(p.x,p.y,"#9be7ff");estado.G.flash=prefs.reduceFlash?0:.3;
   toast("🥶 ZERO ABSOLUTO!")}
 }else if(p.classe==="piromante"){
  if(idx===0){explodeArea(p.x+Math.cos(angAlvo)*90,p.y+Math.sin(angAlvo)*90,
    150*area,65*dmgMul,p,0)}
  if(idx===1){estado.G.zones.push({kind:"magma",x:p.x+Math.cos(angAlvo)*110,
    y:p.y+Math.sin(angAlvo)*110,r:105*area,t:7*(p.tree.pir_exp_2?1.8:1),owner:p.id});
   toast("🌋 Poça de magma!")}
  if(idx===2){const n=p.tree.pir_exp_3?26:14;
   for(let i=0;i<n;i++){const a=rnd(0,6.28),r=rnd(30,420);
    estado.G.zones.push({kind:"meteoro",x:clamp(p.x+Math.cos(a)*r,40,WORLD.w-40),
     y:clamp(p.y+Math.sin(a)*r,40,WORLD.h-40),r:95*area,t:.7+i*.16,
     dmg:85*dmgMul,owner:p.id,feito:false})}
   toast("☄️ CHUVA DE METEOROS!")}
 }else if(p.classe==="sombra"){
  if(idx===0){let dx=moveX||0,dy=moveY||0;
   if(!dx&&!dy){dx=p.face;dy=0}
   const m=Math.hypot(dx,dy)||1;p.dashT=.22;p.dashDx=dx/m;p.dashDy=dy/m;
   p.iframes=Math.max(p.iframes,.3);burst(p.x,p.y,"#c98aff",14,160)}
  if(idx===1){const n=p.tree.som_clone_2?2:1;
   for(let i=0;i<n;i++)estado.G.clones.push({x:p.x+rnd(-50,50),y:p.y+rnd(-40,40),
    t:9*(p.tree.som_clone_1?1.6:1),owner:p.id,classe:p.classe,skin:p.skin,walk:0,face:p.face});
   toast("👥 Clone de sombra!")}
  if(idx===2){p.ultBuff=5;
   for(let i=0;i<16;i++){const a=i/16*6.283;
    fireProj(p,p.x,p.y-16,a,620,42*dmgMul,9,4,"#c98aff",.9,"bumerangue",{tag:"critico"})}
   if(p.tree.som_clone_3)for(let i=0;i<2;i++)
    estado.G.clones.push({x:p.x+rnd(-60,60),y:p.y+rnd(-40,40),t:8,owner:p.id,
     classe:p.classe,skin:p.skin,walk:0,face:p.face});
   toast("🌀 DANÇA DAS LÂMINAS!")}
 }
}
export function updateZones(dt){
 for(let i=estado.G.zones.length-1;i>=0;i--){
  const zn=estado.G.zones[i];zn.t-=dt;
  const dono=estado.G.players[zn.owner];
  if((zn.kind==="chuva"||zn.kind==="meteoro"||zn.kind==="gelo")&&zn.t<=0&&!zn.feito){
   zn.feito=true;
   if(zn.kind==="gelo"){const alvos=[];enemiesInRadius(zn.x,zn.y,zn.r,z=>alvos.push(z));
    for(const z of alvos){z.freeze=Math.max(z.freeze,1.8);
     damageEnemy(z,zn.dmg,dono,{tag:"gelo"})}
    burst(zn.x,zn.y,"#9be7ff",26,220)}
   else explodeArea(zn.x,zn.y,zn.r,zn.dmg,dono,0);
  }
  if(zn.kind==="cura")for(const q of estado.G.players)
   if(dist2(zn,q)<zn.r*zn.r)healPlayer(q,7*dt);
  if(zn.kind==="magma"||zn.kind==="nevasca"){
   zn.tick=(zn.tick||0)-dt;
   if(zn.tick<=0){zn.tick=.4;const alvos=[];
    enemiesInRadius(zn.x,zn.y,zn.r,z=>alvos.push(z));
    for(const z of alvos){
     if(zn.kind==="magma"){z.burn=Math.max(z.burn,1.6);
      z.burnDps=Math.max(z.burnDps,12*(dono?dono.st.dmgMul:1));z.burnDono=dono;
      damageEnemy(z,9*(dono?dono.st.dmgMul:1),dono,{tag:"fogo"})}
     else{z.slow=Math.max(z.slow,1.2);
      damageEnemy(z,7*(dono?dono.st.dmgMul:1),dono,{tag:"gelo"})}}}}
  if(zn.t<=0)estado.G.zones.splice(i,1);
 }
 /* torrettas */
 for(let i=estado.G.turrets.length-1;i>=0;i--){
  const t=estado.G.turrets[i];t.t-=dt;t.cd-=dt;
  const dono=estado.G.players[t.owner];
  if(t.cd<=0){const alvo=nearestEnemy(t.x,t.y,430);
   if(alvo&&dono){t.cd=.32;
    const dano=15*dono.st.dmgMul*(dono.tree.sob_tor_1?1.6:1);
    fireProj(dono,t.x,t.y-26,Math.atan2(alvo.y-(t.y-26),alvo.x-t.x),640,dano,5,0,"#ffe98a",.9,"tiro",{});
    if(dono.tree.sob_tor_3){const outro=nearestEnemy(t.x,t.y,430,alvo);
     if(outro)fireProj(dono,t.x,t.y-26,Math.atan2(outro.y-(t.y-26),outro.x-t.x),640,dano,5,0,"#ffe98a",.9,"tiro",{})}
    sShoot()}}
  if(t.t<=0)estado.G.turrets.splice(i,1);
 }
 for(let i=estado.G.barricades.length-1;i>=0;i--){
  estado.G.barricades[i].t-=dt;if(estado.G.barricades[i].t<=0)estado.G.barricades.splice(i,1)}
 for(let i=estado.G.clones.length-1;i>=0;i--){
  const c=estado.G.clones[i];c.t-=dt;c.walk+=dt*9;
  if(c.t<=0)estado.G.clones.splice(i,1)}
}

