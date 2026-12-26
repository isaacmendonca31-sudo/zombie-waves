/* Zombie Waves — mundo.js
   Inimigos, bosses, diretor de spawn, eventos e o farol. */
import { sBoom, sGem, sLvl, sfx } from "./audio.js";
import { addText, burst, damageEnemy, damagePlayer, enemiesInRadius, healPlayer, killEnemy, lineFx, nearestEnemy, podeProc, ringFx } from "./combate.js";
import { BOSS_DEFS, DIFF_DEFS, ELITE_IDS, ELITE_MODS, ENEMY_DEFS, ENEMY_IDS } from "./dados.js";
import { openChest } from "./escolhas.js";
import { estado, prefs, toast } from "./estado.js";
import { unlockAch } from "./simulacao.js";
import { WORLD, clamp, dist2, enemyHash, irnd, rnd } from "./utils.js";

/* ================= 9. INIMIGOS E BOSSES ================= */
export function spawnEnemy(tipo,x,y,opts){
 opts=opts||{};const d=ENEMY_DEFS[tipo],df=DIFF_DEFS[estado.G.diff],th=estado.G.threat;
 const duo=estado.G.players.length>1?1.14:.94;
 const z={id:estado.G.zid++,tipo,x:clamp(x,24,WORLD.w-24),y:clamp(y,24,WORLD.h-24),
  hp:d.hp*th.hpMul*df.hp*duo,maxhp:0,sp:d.sp*rnd(.88,1.12),
  dmg:d.dmg*th.dmgMul*df.dmg,r:d.r,xp:d.xp,walk:rnd(0,9),face:1,faceX:1,faceY:0,
  slow:0,freeze:0,flash:0,burn:0,burnDps:0,burnDono:null,atkT:0,spitT:rnd(1,2.4),
  estado:"persegue",estadoT:0,dirX:0,dirY:0,elite:false,mutou:false,boss:false,
  dead:false,txtRef:null,orbT:0,invocaT:rnd(2.5,4),curaT:2,fugaT:16,ultimoAtacante:null};
 z.maxhp=z.hp;
 if(opts.elite){const mod=ELITE_MODS[opts.elite];
  z.elite=opts.elite;z.hp*=mod.hpMul;z.maxhp=z.hp;z.sp*=mod.spMul;z.dmg*=mod.dmgMul;
  z.r*=1.35;z.xp*=6;burst(x,y,mod.cor,24,200)}
 estado.G.enemies.push(z);return z;
}
export function spawnBoss(def){
 const df=DIFF_DEFS[estado.G.diff],base=estado.G.players[0];
 const z=spawnEnemy("tanque",base.x+560,base.y);
 z.tipo="tanque";z.boss=true;z.bossId=def.id;z.nome=def.nome;
 z.hp=def.hp*df.hp*(estado.G.players.length>1?1.3:1);z.maxhp=z.hp;
 z.sp=def.sp;z.dmg=def.dmg*df.dmg;z.r=def.r;z.xp=def.xp;
 z.ataques=def.ataques;z.atkIdx=0;z.atkCd=3.2;z.fase=1;z.estado="persegue";
 estado.G.boss=z;estado.G.shake=Math.max(estado.G.shake,8);sBoom();
 toast("⚠️ "+def.nome+" CHEGOU!");
 return z;
}
export function alvoMaisPerto(z){
 let best=null,bd=1e18;
 for(const p of estado.G.players){if(p.down||p.dead)continue;
  const d=dist2(z,p);if(d<bd){bd=d;best=p}}
 if(!best)for(const p of estado.G.players){const d=dist2(z,p);if(d<bd){bd=d;best=p}}
 /* clone da Sombra distrai: zumbi perto dele ataca o clone */
 for(const c of estado.G.clones){const d=dist2(z,c);
  if(d<bd&&d<340*340){bd=d;best={x:c.x,y:c.y,down:false,clone:true}}}
 return best;
}
export function explodeEnemy(z){
 if(z.explodiu)return;z.explodiu=true;
 burst(z.x,z.y,"#ff8a5d",34,300);ringFx(z.x,z.y,"#ff5d73");sBoom();
 estado.G.shake=Math.max(estado.G.shake,prefs.reduceShake?1.5:5);
 /* explode em todo mundo: jogadores E outros zumbis */
 for(const p of estado.G.players)
  if(dist2(z,p)<(105+p.r0||105)**2||Math.hypot(p.x-z.x,p.y-z.y)<105)
   damagePlayer(p,z.dmg,"explosao");
 const alvos=[];enemiesInRadius(z.x,z.y,105,o=>{if(o!==z)alvos.push(o)});
 for(const o of alvos)damageEnemy(o,55,z.ultimoAtacante,{fonte:"explosao",semCrit:true});
}
export function telegraph(kind,x,y,opts){
 const tg=Object.assign({kind,x,y,r:110,ang:0,len:340,wid:64,t:0,dur:.85,
  dmg:26,owner:null,feito:false},opts||{});
 estado.G.telegraphs.push(tg);return tg;
}
export function updateTelegraphs(dt){
 for(let i=estado.G.telegraphs.length-1;i>=0;i--){
  const tg=estado.G.telegraphs[i];tg.t+=dt;
  if(tg.t>=tg.dur&&!tg.feito){
   tg.feito=true;
   if(tg.kind==="circulo"){
    burst(tg.x,tg.y,"#ff8a5d",30,280);ringFx(tg.x,tg.y,"#ff5d73");sBoom();
    estado.G.shake=Math.max(estado.G.shake,prefs.reduceShake?2:6);
    for(const p of estado.G.players)
     if(Math.hypot(p.x-tg.x,p.y-tg.y)<tg.r)damagePlayer(p,tg.dmg,"slam");
   }else if(tg.kind==="lane"){
    const dx=Math.cos(tg.ang),dy=Math.sin(tg.ang);
    for(const p of estado.G.players){
     const px2=p.x-tg.x,py2=p.y-tg.y,proj=px2*dx+py2*dy;
     const perp=Math.abs(-px2*dy+py2*dx);
     if(proj>0&&proj<tg.len&&perp<tg.wid/2+14)damagePlayer(p,tg.dmg,"charge")}
    burst(tg.x+dx*tg.len/2,tg.y+dy*tg.len/2,"#ffb84d",24,240);
   }
  }
  if(tg.t>=tg.dur+.18)estado.G.telegraphs.splice(i,1);
 }
}
export function bossAtaque(z,alvo){
 const nome=z.ataques[z.atkIdx%z.ataques.length];z.atkIdx++;
 const faseMul=z.fase>=3?.75:z.fase===2?.88:1;
 z.estado="windup";z.estadoT=.85*faseMul;z.ataqueAtual=nome;
 if(nome==="slam"){telegraph("circulo",alvo.x,alvo.y,
  {r:135,dur:.9*faseMul,dmg:z.dmg*1.25})}
 else if(nome==="charge"){
  const ang=Math.atan2(alvo.y-z.y,alvo.x-z.x);
  z.dirX=Math.cos(ang);z.dirY=Math.sin(ang);
  telegraph("lane",z.x,z.y,{ang,len:520,wid:96,dur:.8*faseMul,dmg:z.dmg*1.1})}
 else if(nome==="leque"||nome==="anel"){
  /* projéteis roxos saem no fim do wind-up (ver updateEnemy) */
 }
 else if(nome==="invocar"){
  const n=z.fase>=2?7:5;
  for(let i=0;i<n;i++){const a=i/n*6.283;
   spawnEnemy(i%3?"comum":"corredor",z.x+Math.cos(a)*110,z.y+Math.sin(a)*110)}
  burst(z.x,z.y,"#c98aff",26,220);
 }
}
export function updateEnemy(z,dt){
 if(z.dead)return;
 z.flash=Math.max(0,z.flash-dt);
 /* status: queimadura (dano no tempo, pode matar e proc chain) */
 if(z.burn>0){z.burn-=dt;z.burnTick=(z.burnTick||0)-dt;
  if(Math.random()<.25)burst(z.x+rnd(-10,10),z.y-16,"#ff8a5d",1,60);
  if(z.burnTick<=0){z.burnTick=.5;
   damageEnemy(z,z.burnDps*.5,z.burnDono,{semCrit:true,fonte:"proc",profundidade:1});
   if(z.dead)return;
   if(z.burnDono&&z.burnDono.tree&&z.burnDono.tree.pir_fogo_2&&podeProc()){
    const viz=nearestEnemy(z.x,z.y,130,z);
    if(viz&&viz.burn<=0){viz.burn=1.8;viz.burnDps=z.burnDps;viz.burnDono=z.burnDono}}}}
 if(z.freeze>0){z.freeze-=dt;return}
 z.slow=Math.max(0,z.slow-dt);
 const alvo=alvoMaisPerto(z);if(!alvo)return;
 const dx=alvo.x-z.x,dy=alvo.y-z.y,dist=Math.hypot(dx,dy)||1;
 const ux=dx/dist,uy=dy/dist;
 z.face=ux>=0?1:-1;z.faceX=ux;z.faceY=uy;
 let sp=z.sp*(z.slow>0?.45:1);
 /* aura de slow da Criogênica / inferno do Piromante */
 for(const p of estado.G.players){
  if(p.down)continue;const d2=dist2(z,p);
  if(p.tree.cri_dano_3&&d2<150*150)sp*=.62;
  if(p.tree.pir_fogo_3&&d2<130*130){z.burn=Math.max(z.burn,1);
   z.burnDps=Math.max(z.burnDps,10*p.st.dmgMul);z.burnDono=p}}
 let mx=ux,my=uy,parado=false;
 const comp=z.boss?"boss":ENEMY_DEFS[z.tipo].comp;
 if(comp==="matilha"){ /* corredor: zigue-zague em grupo */
  const wob=Math.sin(estado.G.t*5+z.id*1.7)*.55;mx=ux-uy*wob;my=uy+ux*wob;
 }else if(comp==="charger"){
  z.estadoT-=dt;
  if(z.estado==="persegue"){
   if(dist<330&&dist>90&&(z.chargeCd||0)<=0){
    z.estado="mira";z.estadoT=.7;z.dirX=ux;z.dirY=uy;
    telegraph("lane",z.x,z.y,{ang:Math.atan2(uy,ux),len:400,wid:56,dur:.7,dmg:0})}
  }else if(z.estado==="mira"){parado=true;mx=0;my=0;
   if(z.estadoT<=0){z.estado="dash";z.estadoT=.55}}
  else if(z.estado==="dash"){mx=z.dirX;my=z.dirY;sp=560;
   if(z.estadoT<=0){z.estado="persegue";z.chargeCd=2.6}}
  z.chargeCd=Math.max(0,(z.chargeCd||0)-dt);
 }else if(comp==="cuspidor"){ /* mantém distância e cospe */
  if(dist<230){mx=-ux;my=-uy}else if(dist>330){mx=ux;my=uy}
  else{mx=-uy*.6;my=ux*.6}
  z.spitT-=dt;
  if(z.spitT<=0&&dist<460){z.spitT=rnd(2.1,2.9);
   estado.G.eprojs.push({x:z.x,y:z.y-18,vx:ux*300,vy:uy*300,dmg:z.dmg,life:2.2});
   sfx("cuspe",500,.12,"sine",.02,-250,150)}
 }else if(comp==="explosivo"){
  if(dist<78&&z.estado!=="fusivel"){z.estado="fusivel";z.estadoT=.75}
  if(z.estado==="fusivel"){parado=true;mx=0;my=0;z.estadoT-=dt;
   if(z.estadoT<=0){explodeEnemy(z);killEnemy(z,z.ultimoAtacante,1);return}}
 }else if(comp==="curandeiro"){ /* fica atrás curando/bufando a horda */
  if(dist<260){mx=-ux;my=-uy}else if(dist>420){mx=ux;my=uy}else{mx=-uy*.5;my=ux*.5}
  z.curaT-=dt;
  if(z.curaT<=0){z.curaT=2.4;let curou=0;
   enemyHash.query(z.x,z.y,190,o=>{if(o!==z&&!o.dead&&o.hp<o.maxhp&&curou<6){
    o.hp=Math.min(o.maxhp,o.hp+o.maxhp*.06+8);curou++;
    lineFx(z.x,z.y-20,o.x,o.y-16,"#57d7a8")}});
   if(curou)sfx("cura",700,.15,"sine",.018,300,300)}
 }else if(comp==="invocador"){
  if(dist<300){mx=-ux;my=-uy}
  z.invocaT-=dt;
  if(z.invocaT<=0){z.invocaT=4.2;
   if(estado.G.enemies.length<240)for(let i=0;i<3;i++)
    spawnEnemy("filhote",z.x+rnd(-46,46),z.y+rnd(-46,46));
   burst(z.x,z.y,"#5a4ae0",16,170)}
 }else if(comp==="saqueador"){ /* foge com o loot; se escapar, perdeu */
  mx=-ux;my=-uy;z.fugaT-=dt;
  if(z.fugaT<=0){z.dead=true;z.escapou=true;
   addText(z.x,z.y-30,"💨 escapou!","#ffd94d");return}
 }else if(comp==="boss"){
  const frac=z.hp/z.maxhp;
  z.fase=frac<.34?3:frac<.67?2:1;
  const enrage=frac<.3;
  if(enrage&&!z.enraged){z.enraged=true;toast("🔥 "+z.nome+" ENFURECEU!")}
  z.estadoT-=dt;
  if(z.estado==="windup"){parado=true;mx=0;my=0;
   if(z.estadoT<=0){
    if(z.ataqueAtual==="charge"){z.estado="dash";z.estadoT=.62}
    else{
     if(z.ataqueAtual==="leque"){
      const base=Math.atan2(alvo.y-z.y,alvo.x-z.x),n=z.fase>=2?9:7;
      for(let i=0;i<n;i++){const a=base+(i-(n-1)/2)*.17;
       estado.G.eprojs.push({x:z.x,y:z.y-24,vx:Math.cos(a)*290,vy:Math.sin(a)*290,
        dmg:z.dmg*.7,life:2.6})}}
     if(z.ataqueAtual==="anel"){
      const n=z.fase>=3?22:16,off=rnd(0,6.28);
      for(let i=0;i<n;i++){const a=off+i/n*6.283;
       estado.G.eprojs.push({x:z.x,y:z.y-24,vx:Math.cos(a)*235,vy:Math.sin(a)*235,
        dmg:z.dmg*.65,life:3})}}
     z.estado="recupera";z.estadoT=.9;
    }}}
  else if(z.estado==="dash"){mx=z.dirX;my=z.dirY;sp=520;
   if(z.estadoT<=0){z.estado="recupera";z.estadoT=1}}
  else if(z.estado==="recupera"){sp*=.3;
   if(z.estadoT<=0)z.estado="persegue"}
  else{ /* persegue e decide atacar */
   z.atkCd-=dt*(enrage?1.35:1);
   if(z.atkCd<=0&&dist<620){z.atkCd=(z.fase>=3?2.5:3.4)*rnd(.9,1.1);
    bossAtaque(z,alvo)}
  }
  if(enrage)sp*=1.22;
 }
 if(!parado){
  const m=Math.hypot(mx,my)||1;
  z.x=clamp(z.x+mx/m*sp*dt,20,WORLD.w-20);
  z.y=clamp(z.y+my/m*sp*dt,20,WORLD.h-20);
  z.walk+=dt*(4+sp/16);
 }
 /* barricada bloqueia */
 for(const b of estado.G.barricades){
  if(Math.abs(z.x-b.x)<b.w/2+z.r&&Math.abs(z.y-b.y)<b.h/2+z.r)
   z.x=b.x+(z.x<b.x?-1:1)*(b.w/2+z.r)}
 /* dano de contato (com cooldown por inimigo) */
 z.atkT-=dt;
 if(z.atkT<=0)for(const p of estado.G.players){
  if(p.down||p.dead)continue;
  if(Math.hypot(p.x-z.x,p.y-z.y)<z.r+17){
   damagePlayer(p,z.dmg*(z.estado==="dash"?1.5:1),"contato");
   if(z.elite==="vampirico")z.hp=Math.min(z.maxhp,z.hp+z.maxhp*.02);
   z.atkT=.65;break}}
}

/* ================= 10. DIRETOR DE SPAWN, EVENTOS E FAROL =================
   O diretor tem um orçamento de pontos que enche com o tempo (e com a
   ameaça). Cada inimigo custa pontos; ele gasta escolhendo tipos já
   introduzidos, respeitando o teto de vivos. Curva com respiros:
   a cada ~50s tem uma janela mais calma. */
export function capVivos(){const df=DIFF_DEFS[estado.G.diff];
 return Math.round(Math.min(240,58+estado.G.t/60*15)*df.cap*(estado.G.players.length>1?1.15:1))}
export function posicaoSpawn(){
 const base=estado.G.players[irnd(0,estado.G.players.length-1)],a=rnd(0,6.28),r=rnd(560,700);
 return {x:clamp(base.x+Math.cos(a)*r,30,WORLD.w-30),
         y:clamp(base.y+Math.sin(a)*r*.75,30,WORLD.h-30)};
}
export function diretor(dt){
 const D=estado.G.director,df=DIFF_DEFS[estado.G.diff],mins=estado.G.t/60;
 const respiro=(estado.G.t%55)>46?.35:1; /* janela de respiro */
 D.orcamento+=dt*(1.25+mins*.62)*estado.G.threat.orcMul*df.orcamento*respiro*
  (estado.G.players.length>1?1.35:1);
 D.orcamento=Math.min(D.orcamento,90);
 D.spawnT-=dt;
 if(D.spawnT<=0){
  D.spawnT=.42;
  let tentativas=0;
  while(D.orcamento>=1&&estado.G.enemies.length<capVivos()&&tentativas<14){
   tentativas++;
   /* sorteia tipo pelo peso, só entre os já introduzidos e pagáveis */
   let totalPeso=0;const candidatos=[];
   for(const id of ENEMY_IDS){const d=ENEMY_DEFS[id];
    if(d.peso>0&&mins>=d.intro&&d.custo<=D.orcamento){
     candidatos.push(id);totalPeso+=d.peso}}
   if(!candidatos.length)break;
   let sorteio=Math.random()*totalPeso,tipo=candidatos[0];
   for(const id of candidatos){sorteio-=ENEMY_DEFS[id].peso;
    if(sorteio<=0){tipo=id;break}}
   D.orcamento-=ENEMY_DEFS[tipo].custo;
   const pos=posicaoSpawn();
   if(tipo==="corredor"){ /* matilha: vem em grupo */
    const n=irnd(4,7);
    for(let i=0;i<n;i++)spawnEnemy("corredor",pos.x+rnd(-60,60),pos.y+rnd(-60,60));
    D.orcamento-=n*.6;
   }else{
    const elite=mins>3&&Math.random()<.005;
    spawnEnemy(tipo,pos.x,pos.y,elite?{elite:ELITE_IDS[irnd(0,ELITE_IDS.length-1)]}:null);
    if(elite)toast("⭐ Um elite apareceu!");
   }
  }
 }
 /* saqueador periódico: corre atrás dele ou perde o loot */
 D.looterT-=dt;
 if(D.looterT<=0){D.looterT=rnd(85,125);
  const pos=posicaoSpawn();spawnEnemy("saqueador",pos.x,pos.y);
  toast("💰 Saqueador à vista! Pegue antes que fuja!")}
 /* elite garantido de tempos em tempos */
 D.eliteT-=dt;
 if(D.eliteT<=0){D.eliteT=rnd(110,150);
  const pos=posicaoSpawn();
  spawnEnemy(mins>6?"tanque":"charger",pos.x,pos.y,
   {elite:ELITE_IDS[irnd(0,ELITE_IDS.length-1)]});
  toast("⭐ Um elite se aproxima!")}
 /* bosses nos tempos marcados */
 if(estado.G.bossIdx<BOSS_DEFS.length&&estado.G.t>=BOSS_DEFS[estado.G.bossIdx].tempo){
  spawnBoss(BOSS_DEFS[estado.G.bossIdx]);estado.G.bossIdx++}
 /* eventos agendados */
 D.eventoT-=dt;
 if(D.eventoT<=0){D.eventoT=rnd(55,75);disparaEvento()}
 D.farolT-=dt;
 if(D.farolT<=0&&!estado.G.farol&&!estado.G.boss){D.farolT=210;criaFarol()}
}
export function pontoPertoJogadores(minD,maxD){
 const base=estado.G.players[0],a=rnd(0,6.28),r=rnd(minD,maxD);
 return {x:clamp(base.x+Math.cos(a)*r,80,WORLD.w-80),
         y:clamp(base.y+Math.sin(a)*r*.8,80,WORLD.h-80)};
}
export function disparaEvento(){
 const sorteio=Math.random();
 if(sorteio<.22){ /* onda elite anunciada */
  toast("⭐ ONDA ELITE chegando!");
  for(let i=0;i<3;i++){const pos=posicaoSpawn();
   spawnEnemy(i?"corredor":"charger",pos.x,pos.y,
    {elite:ELITE_IDS[irnd(0,ELITE_IDS.length-1)]})}
 }else if(sorteio<.42){
  const pos=pontoPertoJogadores(260,480);spawnChest(pos.x,pos.y,"comum");
  toast("🧰 Um baú apareceu por perto!");
 }else if(sorteio<.6){
  const pos=pontoPertoJogadores(240,440);
  estado.G.zones.push({kind:"santuario",x:pos.x,y:pos.y,r:95,t:26,owner:0});
  toast("⛲ Santuário de cura ativo!");
 }else if(sorteio<.8){
  const pos=pontoPertoJogadores(200,420);
  estado.G.drops.push({x:pos.x,y:pos.y,n:irnd(40,70),supply:true});
  toast("📦 Supply drop! 💎 e cura");
 }else{
  const pos=pontoPertoJogadores(220,420);
  estado.G.zones.push({kind:"loja",x:pos.x,y:pos.y,r:100,t:30,owner:0});
  estado.G.lojaAte=estado.G.t+30;
  toast("🛒 Loja rápida aberta! V compra com desconto (sem pausar)");
 }
}
/* --- Farol (teleporter): ative ficando na zona, segure a carga
       enquanto a horda aperta, mate o guardião, pegue o baú grande. --- */
export function criaFarol(){
 const pos=pontoPertoJogadores(420,650);
 estado.G.farol={x:pos.x,y:pos.y,r:165,estado:"esperando",carga:0,guardiao:null};
 toast("🗼 Um FAROL surgiu! Vá até ele e ative pra recompensa grande");
}
export function updateFarol(dt){
 const f=estado.G.farol;if(!f)return;
 const dentro=estado.G.players.some(p=>!p.down&&Math.hypot(p.x-f.x,p.y-f.y)<f.r);
 if(f.estado==="esperando"){
  estado.G.objetivo="🗼 Ative o farol (fique dentro do círculo)";
  if(dentro){f.estado="carregando";toast("🗼 Farol ativado! Segure a zona!");sBoom()}
 }else if(f.estado==="carregando"){
  if(dentro)f.carga=Math.min(100,f.carga+dt*4.2);
  else f.carga=Math.max(0,f.carga-dt*1.2);
  estado.G.objetivo="🗼 Carregando o farol: "+Math.floor(f.carga)+"%"+(dentro?"":" (volte pra zona!)");
  /* pressão extra enquanto carrega */
  f.spawnT=(f.spawnT||0)-dt;
  if(f.spawnT<=0){f.spawnT=2.6;
   const n=2+Math.floor(estado.G.t/180);
   for(let i=0;i<n;i++){const a=rnd(0,6.28);
    spawnEnemy(estado.G.t>360&&i===0?"charger":"comum",
     f.x+Math.cos(a)*430,f.y+Math.sin(a)*430)}}
  if(f.carga>=100){
   f.estado="guardiao";
   const g=spawnEnemy("tanque",f.x+240,f.y,
    {elite:ELITE_IDS[irnd(0,ELITE_IDS.length-1)]});
   g.hp*=2.6;g.maxhp=g.hp;g.nome="Guardião do Farol";f.guardiao=g;
   toast("🗼 O GUARDIÃO do farol despertou! Mate ele!");
  }
 }else if(f.estado==="guardiao"){
  estado.G.objetivo="🗼 Mate o guardião do farol!";
  if(!f.guardiao||f.guardiao.dead){
   spawnChest(f.x,f.y,"lendario");estado.G.diamonds+=50;
   for(const p of estado.G.players)healPlayer(p,40);
   toast("🗼 FAROL COMPLETO! Baú lendário + 💎50");
   estado.G.farol=null;estado.G.objetivo="";
   if(estado.mode!=="guest")unlockAch("farol");
  }
 }
}
export function spawnChest(x,y,tier){
 estado.G.chests.push({x,y,tier:tier||"comum",t:0,aberto:false});
 burst(x,y,"#ffd94d",18,190);
}
export function updatePickups(dt){
 /* gemas: ímã, fusão de gemas próximas e coleta (XP compartilhado) */
 for(let i=estado.G.gems.length-1;i>=0;i--){
  const g=estado.G.gems[i];
  let dono=null,bd=1e18;
  for(const p of estado.G.players){if(p.down)continue;const d=dist2(g,p);
   if(d<bd){bd=d;dono=p}}
  if(dono&&bd<dono.st.magnet*dono.st.magnet){
   const m=Math.sqrt(bd)||1,sp=460;
   g.vx=(dono.x-g.x)/m*sp;g.vy=(dono.y-g.y)/m*sp;
  }else{g.vx*=.9;g.vy*=.9}
  g.x+=g.vx*dt;g.y+=g.vy*dt;
  if(dono&&bd<34*34){
   estado.G.gems.splice(i,1);gainXp(g.xp);sGem();continue}
 }
 /* fusão: se tem gema demais, junta as vizinhas (valores somam) */
 if(estado.G.gems.length>130){
  for(let i=estado.G.gems.length-1;i>0;i-=2){
   const a=estado.G.gems[i],b=estado.G.gems[i-1];
   if(Math.hypot(a.x-b.x,a.y-b.y)<260){b.xp+=a.xp;estado.G.gems.splice(i,1)}}}
 for(let i=estado.G.drops.length-1;i>=0;i--){
  const d=estado.G.drops[i];let pegou=false;
  for(const p of estado.G.players)if(!p.down&&Math.hypot(p.x-d.x,p.y-d.y)<40){
   estado.G.diamonds+=d.n;addText(d.x,d.y-20,"+"+d.n+" 💎","#57d7ff");
   if(d.supply)healPlayer(p,35);
   pegou=true;break}
  if(pegou)estado.G.drops.splice(i,1);
 }
 for(let i=estado.G.chests.length-1;i>=0;i--){
  const c=estado.G.chests[i];c.t+=dt;
  for(const p of estado.G.players){
   if(p.down||p.choices)continue;
   if(Math.hypot(p.x-c.x,p.y-c.y)<46){
    estado.G.chests.splice(i,1);openChest(p,c.tier);break}}
 }
 for(const zn of estado.G.zones){
  if(zn.kind==="santuario")for(const p of estado.G.players)
   if(!p.down&&Math.hypot(p.x-zn.x,p.y-zn.y)<zn.r)healPlayer(p,9*dt);
 }
}
export function gainXp(n){
 estado.G.xp+=n;
 while(estado.G.xp>=estado.G.xpNext){
  estado.G.xp-=estado.G.xpNext;estado.G.level++;
  estado.G.xpNext=Math.round(10+estado.G.level*9+Math.pow(estado.G.level,1.7)*3.6);
  for(const p of estado.G.players){
   p.pending++;
   if(p.level!==estado.G.level)p.level=estado.G.level;
   if(estado.G.level%3===0)p.skillPts++;
   if(p.tree.med_reg_3)healPlayer(p,p.maxhp);
  }
  sLvl();toast("⭐ Nível "+estado.G.level+"!"+(estado.G.level%3===0?" +1 ponto de árvore (T)":""));
 }
}

