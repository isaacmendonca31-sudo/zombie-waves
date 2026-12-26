/* Zombie Waves — render.js
   Render em canvas e HUD. */
import { burst } from "./combate.js";
import { CLASS_DEFS, ELITE_MODS, ITEM_DEFS, MAP_DEFS, WEAPON_DEFS, threatAt } from "./dados.js";
import { EH_TOQUE, estado, prefs, vibrar } from "./estado.js";
import { bossSprite, enemySprite, playerSprite, px } from "./sprites.js";
import { $, H, W, WORLD, clamp, fmtT, rnd } from "./utils.js";

/* ================= 14. RENDER E HUD =================
   Render com culling (só desenha o que está na câmera), sombras,
   iluminação/vinheta e telegraphs vermelhos bem visíveis. */
const cv=$("game"),ctx=cv.getContext("2d");ctx.imageSmoothingEnabled=false;
export let groundCache={};
export function groundPattern(mapId){
 if(groundCache[mapId])return groundCache[mapId];
 const m=MAP_DEFS[mapId],c=document.createElement("canvas");
 c.width=128;c.height=128;const g=c.getContext("2d");
 g.fillStyle=m.chao1;g.fillRect(0,0,128,128);
 g.fillStyle=m.chao2;g.fillRect(0,0,64,64);g.fillRect(64,64,64,64);
 g.fillStyle=m.detalhe;
 for(let i=0;i<26;i++)g.fillRect((i*47)%124,(i*83)%124,4,3);
 groundCache[mapId]=ctx.createPattern(c,"repeat");
 return groundCache[mapId];
}
export function hashPos(i,salt){let h=(i*2654435761+salt*40503)>>>0;
 h^=h>>13;h=(h*1274126177)>>>0;return (h%10000)/10000}
export function drawProp(c,mapId,x,y,i){
 const m=MAP_DEFS[mapId];
 c.save();c.translate(x,y);
 c.fillStyle="rgba(0,0,0,.35)";c.beginPath();c.ellipse(0,10,20,6,0,0,6.29);c.fill();
 if(m.prop==="lapide"){px(c,-11,-26,22,36,"#4a5578");px(c,-11,-26,22,6,"#66739c");
  px(c,-6,-16,12,3,"#2e3752");px(c,-6,-9,9,3,"#2e3752");
  if(i%3===0){px(c,8,-6,4,12,"#57d7ff");px(c,6,-10,8,5,"#b8f2ff")}}
 else if(m.prop==="caixa"){px(c,-16,-18,32,28,"#5a4632");px(c,-16,-18,32,6,"#77603f");
  px(c,-3,-18,6,28,"#463723");if(i%4===0){px(c,-12,-34,24,16,"#4a3a28")}}
 else{px(c,-13,-32,26,42,"#24505a");px(c,-13,-32,26,7,"#35707e");
  px(c,-7,-20,14,20,"rgba(124,252,152,.5)");px(c,-3,-38,6,7,"#7CFC98")}
 c.restore();
}
export function drawTelegraph(c,tg){
 const prog=clamp(tg.t/tg.dur,0,1);
 c.save();
 c.fillStyle="rgba(255,45,85,"+(.16+.2*prog)+")";
 c.strokeStyle="rgba(255,45,85,.95)";c.lineWidth=3;
 if(tg.kind==="circulo"){
  c.beginPath();c.arc(tg.x,tg.y,tg.r,0,6.29);c.fill();c.stroke();
  c.beginPath();c.arc(tg.x,tg.y,tg.r*prog,0,6.29);
  c.fillStyle="rgba(255,45,85,.35)";c.fill();
 }else{ /* lane */
  c.translate(tg.x,tg.y);c.rotate(tg.ang);
  c.fillRect(0,-tg.wid/2,tg.len,tg.wid);
  c.strokeRect(0,-tg.wid/2,tg.len,tg.wid);
  c.fillStyle="rgba(255,45,85,.4)";c.fillRect(0,-tg.wid/2,tg.len*prog,tg.wid);
 }
 c.restore();
}
export function render(state,eu){
 const camX=clamp(eu.x-W/2,0,WORLD.w-W),camY=clamp(eu.y-H/2,0,WORLD.h-H);
 const shake=state.shake||0;
 const shX=shake?rnd(-shake,shake):0,shY=shake?rnd(-shake,shake):0;
 ctx.save();ctx.translate(-camX+shX,-camY+shY);
 const m=MAP_DEFS[state.map]||MAP_DEFS.cemiterio;
 ctx.fillStyle=groundPattern(state.map);
 ctx.fillRect(camX-20,camY-20,W+40,H+40);
 /* borda do mundo */
 ctx.strokeStyle=m.borda;ctx.lineWidth=6;ctx.strokeRect(3,3,WORLD.w-6,WORLD.h-6);
 const visivel=(x,y,margem)=>x>camX-(margem||70)&&x<camX+W+(margem||70)&&
  y>camY-(margem||70)&&y<camY+H+(margem||70);
 /* props decorativos determinísticos */
 for(let i=0;i<90;i++){
  const x=80+hashPos(i,1)*(WORLD.w-160),y=80+hashPos(i,2)*(WORLD.h-160);
  if(visivel(x,y,60))drawProp(ctx,state.map,x,y,i)}
 /* zonas e farol (embaixo de todo mundo) */
 for(const zn of state.zones||[]){
  if(!visivel(zn.x,zn.y,zn.r+40))continue;
  const cores={cura:"124,252,152",santuario:"124,252,152",magma:"255,120,60",
   nevasca:"140,220,255",loja:"255,217,77",chuva:"255,90,115",
   meteoro:"255,90,60",gelo:"140,220,255"};
  const cor=cores[zn.kind]||"255,255,255";
  ctx.fillStyle="rgba("+cor+",.16)";ctx.strokeStyle="rgba("+cor+",.8)";
  ctx.lineWidth=2;ctx.beginPath();ctx.arc(zn.x,zn.y,zn.r,0,6.29);ctx.fill();ctx.stroke();
  ctx.font="26px sans-serif";ctx.textAlign="center";
  const ico={cura:"🏥",santuario:"⛲",magma:"🌋",nevasca:"🌨️",loja:"🛒"}[zn.kind];
  if(ico)ctx.fillText(ico,zn.x,zn.y-zn.r+8);
 }
 if(state.farol){const f=state.farol;
  ctx.fillStyle="rgba(255,217,77,.13)";ctx.strokeStyle="#ffd94d";ctx.lineWidth=3;
  ctx.beginPath();ctx.arc(f.x,f.y,f.r,0,6.29);ctx.fill();ctx.stroke();
  /* torre do farol com feixe girando */
  px(ctx,f.x-14,f.y-86,28,86,"#3a4170");px(ctx,f.x-20,f.y-98,40,14,"#ffd94d");
  ctx.save();ctx.translate(f.x,f.y-92);ctx.rotate(state.t*1.4);
  const grad=ctx.createLinearGradient(0,0,260,0);
  grad.addColorStop(0,"rgba(255,240,170,.5)");grad.addColorStop(1,"rgba(255,240,170,0)");
  ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,0);
  ctx.lineTo(260,-42);ctx.lineTo(260,42);ctx.closePath();ctx.fill();ctx.restore();
  if(f.estado==="carregando"){ctx.fillStyle="rgba(0,0,0,.6)";
   ctx.fillRect(f.x-70,f.y+18,140,12);ctx.fillStyle="#ffd94d";
   ctx.fillRect(f.x-70,f.y+18,140*f.carga/100,12)}
  ctx.font="bold 15px sans-serif";ctx.fillStyle="#fff";ctx.textAlign="center";
  ctx.fillText("🗼 FAROL",f.x,f.y-108);
 }
 for(const tg of state.telegraphs||[])drawTelegraph(ctx,tg);
 /* gemas, drops, baús */
 for(const g of state.gems||[]){if(!visivel(g.x,g.y,30))continue;
  const s=g.xp>=20?11:g.xp>=6?8:6,pulso=1+Math.sin(state.t*6+g.x)*.15;
  ctx.fillStyle=g.xp>=20?"#ffd94d":"#57d7ff";
  ctx.save();ctx.translate(g.x,g.y);ctx.rotate(.785);
  ctx.fillRect(-s*pulso/2,-s*pulso/2,s*pulso,s*pulso);ctx.restore()}
 for(const d of state.drops||[]){if(!visivel(d.x,d.y,40))continue;
  ctx.font=(d.supply?"30px":"20px")+" sans-serif";ctx.textAlign="center";
  ctx.fillText(d.supply?"📦":"💎",d.x,d.y+7+Math.sin(state.t*4+d.x)*3)}
 for(const c of state.chests||[]){if(!visivel(c.x,c.y,50))continue;
  ctx.font="34px sans-serif";ctx.textAlign="center";
  ctx.fillText("🧰",c.x,c.y+12+Math.sin(state.t*3.4+c.x)*3);
  if(c.tier==="lendario"){ctx.strokeStyle="#ffd94d";ctx.lineWidth=2;
   ctx.beginPath();ctx.arc(c.x,c.y,30+Math.sin(state.t*5)*4,0,6.29);ctx.stroke()}}
 for(const b of state.barricades||[]){if(!visivel(b.x,b.y,90))continue;
  px(ctx,b.x-b.w/2,b.y-b.h/2,b.w,b.h,"#8a6a3f");
  for(let i=0;i<5;i++)px(ctx,b.x-b.w/2,b.y-b.h/2+i*24,b.w,4,"#6e532e")}
 for(const t of state.turrets||[]){if(!visivel(t.x,t.y,60))continue;
  ctx.fillStyle="rgba(0,0,0,.4)";ctx.beginPath();
  ctx.ellipse(t.x,t.y+10,18,6,0,0,6.29);ctx.fill();
  px(ctx,t.x-12,t.y-6,24,16,"#46536e");px(ctx,t.x-8,t.y-22,16,17,"#66739c");
  px(ctx,t.x+4,t.y-19,18,5,"#2b2f4a");px(ctx,t.x-3,t.y-18,6,6,"#ff5d73")}
 /* inimigos ordenados por y (profundidade simples) */
 const desenhaveis=[];
 for(const z of state.enemies||[])if(visivel(z.x,z.y,90))desenhaveis.push({y:z.y,z});
 for(const p of state.players)desenhaveis.push({y:p.y,p});
 for(const c of state.clones||[])desenhaveis.push({y:c.y,clone:c});
 desenhaveis.sort((a,b)=>a.y-b.y);
 for(const item of desenhaveis){
  if(item.z){const z=item.z;
   const quadro=Math.floor(z.walk)%2;
   const escala=(z.r*2.6)/56;
   const inchando=z.estado==="fusivel"?1+Math.sin(state.t*26)*.14:1;
   ctx.fillStyle="rgba(0,0,0,.42)";ctx.beginPath();
   ctx.ellipse(z.x,z.y+8,z.r*1.05,z.r*.36,0,0,6.29);ctx.fill();
   if(z.elite){ctx.strokeStyle=ELITE_MODS[z.elite].cor;ctx.lineWidth=3;
    ctx.beginPath();ctx.ellipse(z.x,z.y+8,z.r*1.25,z.r*.45,0,0,6.29);ctx.stroke()}
   const spr=z.boss?bossSprite(z.bossId,quadro):enemySprite(z.tipo,quadro);
   ctx.save();ctx.translate(z.x,z.y+10);ctx.scale(z.face*escala*inchando,escala*inchando);
   ctx.drawImage(spr,-28,-58);ctx.restore();
   if(z.flash>0){ctx.globalAlpha=.65;ctx.fillStyle="#fff";
    ctx.fillRect(z.x-z.r,z.y-z.r*2.1,z.r*2,z.r*2.3);ctx.globalAlpha=1}
   if(z.freeze>0){ctx.fillStyle="rgba(140,220,255,.4)";
    ctx.fillRect(z.x-z.r-2,z.y-z.r*2.1,z.r*2+4,z.r*2.3)}
   if(z.burn>0&&Math.random()<.4)burst(z.x+rnd(-9,9),z.y-18,"#ff8a5d",1,70);
   if(z.elite){ctx.font="15px sans-serif";ctx.textAlign="center";
    ctx.fillText("⭐",z.x,z.y-z.r*2.2-6)}
   if(!z.boss&&z.hp<z.maxhp){const w=z.r*2;
    px(ctx,z.x-w/2,z.y-z.r-20,w,4,"rgba(0,0,0,.6)");
    px(ctx,z.x-w/2,z.y-z.r-20,w*clamp(z.hp/z.maxhp,0,1),4,
     z.elite?"#ffd94d":"#7CFC98")}
  }else if(item.clone){const c=item.clone;
   ctx.globalAlpha=.55;
   ctx.drawImage(playerSprite(c.classe,c.skin,Math.floor(c.walk)%2),
    c.x-28,c.y-52);ctx.globalAlpha=1;
  }else{const p=item.p;
   ctx.fillStyle="rgba(0,0,0,.42)";ctx.beginPath();
   ctx.ellipse(p.x,p.y+9,17,6,0,0,6.29);ctx.fill();
   ctx.save();ctx.translate(p.x,p.y+10);
   if(p.down)ctx.rotate(Math.PI/2);else ctx.scale(p.face,1);
   ctx.drawImage(playerSprite(p.classe,p.skin,Math.floor(p.walk||0)%2),-28,-58);
   ctx.restore();
   /* armas orbitais e drone desenhados ao redor */
   if(p.weapons&&p.weapons.machado&&!p.down){
    const w=p.weapons.machado,rad=(78+w.lvl*9)*1;
    const n=2+Math.floor((w.lvl-1)/2)+(w.evo?2:0);
    ctx.font="24px sans-serif";ctx.textAlign="center";
    for(let i=0;i<n;i++){const a=state.t*3.6+i*6.283/n;
     ctx.fillText("🪓",p.x+Math.cos(a)*rad,p.y-10+Math.sin(a)*rad*.82+8)}}
   if(p.weapons&&p.weapons.drone&&!p.down){
    const a=state.t*1.7+(p.id||0)*3;
    ctx.font="24px sans-serif";ctx.textAlign="center";
    ctx.fillText("🛸",p.x+Math.cos(a)*64,p.y-52+Math.sin(a)*18)}
   if(p.down){ctx.font="bold 15px sans-serif";ctx.fillStyle="#ff8aa0";
    ctx.textAlign="center";ctx.fillText("💀 REVIVA-ME!",p.x,p.y-44)}
   else{ctx.font="bold 12px sans-serif";ctx.fillStyle="rgba(255,255,255,.85)";
    ctx.textAlign="center";ctx.fillText(p.nome||"",p.x,p.y-52)}
   const w=46;px(ctx,p.x-w/2,p.y-48,w,5,"rgba(0,0,0,.6)");
   px(ctx,p.x-w/2,p.y-48,w*clamp(p.hp/p.maxhp,0,1),5,"#7CFC98");
  }
 }
 /* projéteis */
 for(const pr of state.projs||[]){if(!visivel(pr.x,pr.y,40))continue;
  ctx.fillStyle=pr.cor;ctx.beginPath();
  ctx.arc(pr.x,pr.y,pr.r,0,6.29);ctx.fill();
  ctx.fillStyle="rgba(255,255,255,.75)";ctx.beginPath();
  ctx.arc(pr.x,pr.y,pr.r*.45,0,6.29);ctx.fill()}
 for(const pr of state.eprojs||[]){if(!visivel(pr.x,pr.y,40))continue;
  ctx.fillStyle="#c98aff";ctx.beginPath();ctx.arc(pr.x,pr.y,8,0,6.29);ctx.fill();
  ctx.strokeStyle="#7a3ac9";ctx.lineWidth=2;ctx.stroke()}
 /* partículas e textos (só no host/single; guest recebe o essencial) */
 for(const pt of state.parts||[]){
  const f=1-pt.t/pt.life;ctx.globalAlpha=Math.max(0,f);
  if(pt.line){ctx.strokeStyle=pt.cor;ctx.lineWidth=2.5;
   ctx.beginPath();ctx.moveTo(pt.x,pt.y);
   ctx.lineTo((pt.x+pt.line.x)/2+rnd(-14,14),(pt.y+pt.line.y)/2+rnd(-14,14));
   ctx.lineTo(pt.line.x,pt.line.y);ctx.stroke()}
  else if(pt.ring){ctx.strokeStyle=pt.cor;ctx.lineWidth=3;
   ctx.beginPath();ctx.arc(pt.x,pt.y,pt.ring+(1-f)*90,0,6.29);ctx.stroke()}
  else{ctx.fillStyle=pt.cor;ctx.fillRect(pt.x-pt.sz/2,pt.y-pt.sz/2,pt.sz,pt.sz)}}
 ctx.globalAlpha=1;
 ctx.textAlign="center";
 for(const tx of state.texts||[]){
  ctx.font="bold "+(tx.big?19:15)+"px sans-serif";
  ctx.fillStyle="rgba(0,0,0,.65)";ctx.fillText(tx.txt,tx.x+2,tx.y+2);
  ctx.fillStyle=tx.cor;ctx.fillText(tx.txt,tx.x,tx.y)}
 ctx.restore();
 /* iluminação: luz ao redor do jogador + vinheta */
 const luz=ctx.createRadialGradient(W/2,H/2,120,W/2,H/2,560);
 luz.addColorStop(0,m.luz+"0.10)");luz.addColorStop(.55,"rgba(0,0,0,0)");
 luz.addColorStop(1,"rgba(2,3,12,.62)");
 ctx.fillStyle=luz;ctx.fillRect(0,0,W,H);
 if(state.flash>0&&!prefs.reduceFlash){
  ctx.fillStyle="rgba(255,60,80,"+(state.flash*.5)+")";ctx.fillRect(0,0,W,H)}
 /* seta pro farol quando fora da tela */
 if(state.farol){
  const fx=state.farol.x-camX,fy=state.farol.y-camY;
  if(fx<0||fx>W||fy<0||fy>H){
   const ang=Math.atan2(fy-H/2,fx-W/2);
   const ax=W/2+Math.cos(ang)*(W/2-54),ay=H/2+Math.sin(ang)*(H/2-54);
   ctx.save();ctx.translate(ax,ay);ctx.rotate(ang);
   ctx.fillStyle="#ffd94d";ctx.beginPath();
   ctx.moveTo(20,0);ctx.lineTo(-12,-13);ctx.lineTo(-12,13);ctx.closePath();ctx.fill();
   ctx.restore();ctx.font="20px sans-serif";ctx.textAlign="center";
   ctx.fillText("🗼",ax,ay-20)}}
}
/* HUD com dirty-check: só mexe no DOM quando o valor muda. */
export const hudCache={};
export function setText(id,valor){if(hudCache[id]!==valor){hudCache[id]=valor;$(id).textContent=valor}}
export function setWidth(id,pct){const v=Math.round(pct*2)/2;
 if(hudCache[id]!==v){hudCache[id]=v;$(id).style.width=v+"%"}}
export function setHTML(id,html){if(hudCache[id]!==html){hudCache[id]=html;$(id).innerHTML=html}}
let hudHpAnterior=null,hudNivelAnterior=null,ultimaVibracao=0;
export function updateHUD(state){
 const eu=state.players[estado.myId]||state.players[0];
 if(hudHpAnterior!==null&&eu.hp<hudHpAnterior-0.5&&
    performance.now()-ultimaVibracao>350){
  ultimaVibracao=performance.now();vibrar(35)}
 hudHpAnterior=eu.hp;
 if(hudNivelAnterior!==null&&state.level>hudNivelAnterior)vibrar([45,45,90]);
 hudNivelAnterior=state.level;
 setWidth("hpFill",clamp(eu.hp/eu.maxhp*100,0,100));
 setWidth("xpFill",clamp(state.xp/state.xpNext*100,0,100));
 setWidth("ultFill",clamp(eu.ult||0,0,100));
 const totalItens=Object.values(eu.items||{}).reduce((a,b)=>a+b,0);
 setText("lvlTxt","Nv "+state.level+" · ❤️ "+Math.ceil(eu.hp)+"/"+eu.maxhp+
  ((eu.ult||0)>=100?" · ★ ULT PRONTA (Espaço)":"")+
  (eu.skillPts?" · 🌳 "+eu.skillPts+" pt (T)":""));
 setText("timer",fmtT(state.t));
 const th=state.threat||threatAt(state.t);
 setText("threat","☠ Ameaça "+th.nivel+" · "+th.nome);
 setWidth("threatFill",th.prog*100);
 setHTML("stats","💎 "+state.diamonds+"<br>🧟 "+state.kills+
  " · 🎒 "+totalItens+" itens"+
  (state.players.length>1?"<br>"+state.players.map(p=>
   (p.down?"💀":"❤️")+Math.ceil(p.hp)).join(" · "):""));
 const bossHud=$("bossHud");
 if(state.boss){bossHud.classList.remove("hidden");
  setText("bossName",state.boss.nome);
  setWidth("bossFill",clamp(state.boss.hp/state.boss.maxhp*100,0,100));
 }else bossHud.classList.add("hidden");
 const obj=$("objective");
 if(state.objetivo){obj.classList.remove("hidden");setText("objective",state.objetivo)}
 else obj.classList.add("hidden");
 /* habilidades */
 const hab=CLASS_DEFS[eu.classe].hab;
 const abHTML=hab.map((h,i)=>{
  const cd=h.ult?0:(eu.cds[i]||0);
  const pronto=h.ult?(eu.ult||0)>=100:cd<=0;
  const pct=h.ult?(eu.ult||0):(cd>0?100-cd/h.cd*100:100);
  return '<div class="ab'+(pronto?" ready":"")+'"><b>'+h.ico+'</b>'+
   (h.ult?"ULT ★":i===0?"Q":"E")+
   '<div class="cd" style="height:'+clamp(pct,0,100)+'%"></div></div>'}).join("");
 setHTML("abilities",abHTML);
 const wpHTML=Object.keys(eu.weapons||{}).map(id=>{
  const w=eu.weapons[id];
  return '<div class="wp">'+WEAPON_DEFS[id].ico+" "+w.lvl+(w.evo?"🌟":"")+"</div>"}).join("")+
  Object.keys(eu.items||{}).filter(id=>ITEM_DEFS[id]).slice(0,8).map(id=>
   '<div class="wp" title="'+ITEM_DEFS[id].nome+'">'+ITEM_DEFS[id].ico+
   (eu.items[id]>1?"×"+eu.items[id]:"")+"</div>").join("");
 setHTML("weapons",wpHTML);
 if(EH_TOQUE){ /* ícones/cooldown nos botões de toque */
  const ids=["tQ","tE","tS"];
  hab.forEach((h,i)=>{const b=$(ids[i]);if(!b)return;
   const cd=h.ult?0:(eu.cds[i]||0);
   const pronto=h.ult?(eu.ult||0)>=100:cd<=0;
   const pct=h.ult?(eu.ult||0):(cd>0?100-cd/h.cd*100:100);
   const rotulo=h.ico+"<small>"+(h.ult?"ULT":h.nome.split(" ")[0].toUpperCase())+
    "</small><span class='cdov' style='height:"+clamp(pct,0,100)+"%'></span>";
   if(b._rotulo!==rotulo){b._rotulo=rotulo;b.innerHTML=rotulo}
   b.classList.toggle("ready",pronto)});}
}

