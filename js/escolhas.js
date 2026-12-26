/* Zombie Waves — escolhas.js
   Level-up, baús, loja rápida e torretta (escolhas de build). */
import { sChest } from "./audio.js";
import { burst, healPlayer } from "./combate.js";
import { ITEM_DEFS, ITEM_IDS, MAX_PASSIVE_SLOTS, MAX_WEAPON_SLOTS, PASSIVE_DEFS, PASSIVE_IDS, WEAPON_DEFS, WEAPON_IDS } from "./dados.js";
import { estado, recalcStats, toast } from "./estado.js";
import { unlockAch } from "./simulacao.js";
import { irnd } from "./utils.js";

/* ================= 11. ESCOLHAS: LEVEL-UP, BAÚS E LOJA ================= */
export function rollRaridade(bonus){
 const pesos={comum:60,incomum:27,raro:10,lendario:3};
 if(bonus==="incomum"){pesos.comum=25;pesos.incomum=45;pesos.raro=22;pesos.lendario=8}
 if(bonus==="lendario"){pesos.comum=0;pesos.incomum=30;pesos.raro=40;pesos.lendario=30}
 let total=0;for(const k in pesos)total+=pesos[k];
 let s=Math.random()*total;
 for(const k in pesos){s-=pesos[k];if(s<=0)return k}
 return "comum";
}
/* Gera 3 opções. Viés pra itens que o jogador já tem (build coerente),
   raridades, e dica de receita de evolução quando falta só a passiva. */
export function generateChoices(p,kind,tier){
 const opcoes=[];
 const podeArmaNova=Object.keys(p.weapons).length<MAX_WEAPON_SLOTS;
 const podePassivaNova=Object.keys(p.passivas).length<MAX_PASSIVE_SLOTS;
 function tentaAdicionar(op){
  if(opcoes.some(o=>o.tipo===op.tipo&&o.id===op.id))return false;
  if(p.banned[op.tipo+":"+op.id])return false;
  opcoes.push(op);return true}
 if(kind==="item"){ /* baú: itens empilháveis por raridade do baú */
  let guarda=0;
  while(opcoes.length<3&&guarda++<60){
   const rar=rollRaridade(tier);
   const ids=ITEM_IDS.filter(id=>ITEM_DEFS[id].rar===rar);
   if(ids.length)tentaAdicionar({tipo:"item",
    id:ids[irnd(0,ids.length-1)],raridade:rar})}
  return opcoes;
 }
 let guarda=0;
 while(opcoes.length<3&&guarda++<90){
  const rar=rollRaridade(null);
  const sorteio=Math.random();
  if(sorteio<.32){ /* arma: upgrade (viés) ou nova */
   const possuidas=Object.keys(p.weapons).filter(id=>
    p.weapons[id].lvl<4||(!p.weapons[id].evo&&
     (p.passivas[WEAPON_DEFS[id].passiva]||0)>0));
   if(possuidas.length&&(Math.random()<.68||!podeArmaNova)){
    const id=possuidas[irnd(0,possuidas.length-1)];
    tentaAdicionar({tipo:"arma",id,raridade:rar});
   }else if(podeArmaNova){
    const novas=WEAPON_IDS.filter(id=>!p.weapons[id]&&
     weaponUnlockedFor(p,id));
    if(novas.length)tentaAdicionar({tipo:"arma",
     id:novas[irnd(0,novas.length-1)],raridade:rar});
   }
  }else if(sorteio<.60){ /* passiva */
   const possuidas=PASSIVE_IDS.filter(id=>(p.passivas[id]||0)>0&&
    p.passivas[id]<PASSIVE_DEFS[id].max);
   if(possuidas.length&&(Math.random()<.6||!podePassivaNova)){
    tentaAdicionar({tipo:"passiva",
     id:possuidas[irnd(0,possuidas.length-1)],raridade:rar});
   }else if(podePassivaNova){
    const novas=PASSIVE_IDS.filter(id=>!p.passivas[id]);
    if(novas.length)tentaAdicionar({tipo:"passiva",
     id:novas[irnd(0,novas.length-1)],raridade:rar});
   }
  }else if(sorteio<.79){ /* item empilhável (raridade sorteada) */
   const ids=ITEM_IDS.filter(id=>ITEM_DEFS[id].rar===rar);
   if(ids.length)tentaAdicionar({tipo:"item",
    id:ids[irnd(0,ids.length-1)],raridade:rar});
  }else{
   tentaAdicionar({tipo:"cura",id:"cura",raridade:"comum"});
  }
 }
 while(opcoes.length<3)opcoes.push({tipo:"cura",id:"cura"+opcoes.length,raridade:"comum"});
 return opcoes;
}
export function weaponUnlockedFor(p,id){
 if(id==="drone")return !!(p.unlocks&&p.unlocks.arma_drone);
 if(id==="missil")return !!(p.unlocks&&p.unlocks.arma_missil);
 return true;
}
export function choiceInfo(p,op){
 if(op.tipo==="arma"){const d=WEAPON_DEFS[op.id],w=p.weapons[op.id];
  if(!w)return {ico:d.ico,titulo:d.nome,desc:d.desc+
   " Evolui pra "+d.evo+" com "+PASSIVE_DEFS[d.passiva].nome+"."};
  if(w.lvl<4)return {ico:d.ico,titulo:d.nome+" → nível "+(w.lvl+1),
   desc:"Mais dano e cadência."+(w.lvl===3?
    " No nível 4, evolui com "+PASSIVE_DEFS[d.passiva].nome+" (você "+
    ((p.passivas[d.passiva]||0)>0?"já tem! ✅":"ainda não tem")+")":"")};
  return {ico:"🌟",titulo:"EVOLUIR: "+d.evo,
   desc:d.nome+" nível 4 + "+PASSIVE_DEFS[d.passiva].nome+" = "+d.evo+"!"}}
 if(op.tipo==="passiva"){const d=PASSIVE_DEFS[op.id],n=p.passivas[op.id]||0;
  /* dica de receita: essa passiva destrava evolução de alguma arma? */
  const receita=Object.keys(p.weapons).filter(wid=>
   WEAPON_DEFS[wid].passiva===op.id&&!p.weapons[wid].evo)
   .map(wid=>WEAPON_DEFS[wid].evo).join(", ");
  return {ico:d.ico,titulo:d.nome+(n?" (nível "+(n+1)+")":""),
   desc:d.desc+(receita?" 🧪 Receita: evolui pra "+receita:"")}}
 if(op.tipo==="item"){const d=ITEM_DEFS[op.id],n=p.items[op.id]||0;
  return {ico:d.ico,titulo:d.nome+(n?" ×"+(n+1):""),
   desc:d.desc+(n?" (você já tem "+n+" — empilha!)":"")}}
 return {ico:"🍖",titulo:"Banquete",desc:"Cura 45 de vida agora."};
}
export function offerChoice(p,kind,tier){
 p.choices=generateChoices(p,kind,tier);
 p.choiceKind=kind;p.choiceTier=tier||null;p.choiceTimer=14;
}
export function applyChoice(p,idx){
 if(!p.choices||!p.choices[idx])return;
 const op=p.choices[idx];
 if(op.tipo==="arma"){
  const w=p.weapons[op.id];
  if(!w)p.weapons[op.id]={lvl:1,t:0,evo:false,ang:0};
  else if(w.lvl<4)w.lvl++;
  else if(!w.evo){w.evo=true;toast("🌟 "+WEAPON_DEFS[op.id].evo+"!");
   burst(p.x,p.y,"#ffd94d",36,260)}
 }else if(op.tipo==="passiva"){
  p.passivas[op.id]=(p.passivas[op.id]||0)+1;
 }else if(op.tipo==="item"){
  p.items[op.id]=(p.items[op.id]||0)+1;
  const total=Object.values(p.items).reduce((a,b)=>a+b,0);
  if(total>=8&&estado.mode!=="guest")unlockAch("build");
 }else healPlayer(p,45);
 recalcStats(p);
 p.choices=null;p.choiceKind=null;
 if(p.pending>0){p.pending--;if(p.pending>0)offerChoice(p,"level")}
}
export function rerollChoice(p){
 if(!p.choices||p.rerolls<=0)return;
 p.rerolls--;p.choices=generateChoices(p,p.choiceKind,p.choiceTier);
 p.choiceTimer=14;
}
export function banishChoice(p,idx){
 if(!p.choices||p.banishes<=0||!p.choices[idx])return;
 const op=p.choices[idx];
 p.banned[op.tipo+":"+op.id]=true;p.banishes--;
 p.choices=generateChoices(p,p.choiceKind,p.choiceTier);p.choiceTimer=14;
}
export function openChest(p,tier){
 sChest();toast("🧰 Baú "+(tier==="lendario"?"LENDÁRIO":tier)+" aberto!");
 offerChoice(p,"item",tier);
}
/* Loja rápida (V): compra sem pausar. Torretta (R) idem. */
export function buyShop(p){
 const desconto=estado.G.t<estado.G.lojaAte;
 const preco=Math.round((desconto?100:150)+40*(estado.G.shopBuys||0));
 if(estado.G.diamonds<preco){toast("💎 Faltam diamantes ("+preco+")");return}
 estado.G.diamonds-=preco;estado.G.shopBuys=(estado.G.shopBuys||0)+1;
 const ops=generateChoices(p,"level");
 applyChoiceInstant(p,ops[irnd(0,ops.length-1)]);
 toast("🛒 Compra feita! (-"+preco+" 💎)");
}
export function applyChoiceInstant(p,op){
 const antes=p.choices,pendentes=p.pending;
 p.choices=[op];applyChoice(p,0);
 p.choices=antes;p.pending=pendentes; /* loja não rouba level-up pendente */
}
export function buyTurret(p){
 if(estado.G.diamonds<135){toast("💎 Torretta custa 135");return}
 estado.G.diamonds-=135;
 estado.G.turrets.push({x:p.x+34*p.face,y:p.y,t:20,cd:0,owner:p.id});
 toast("🔫 Torretta comprada!");
}

