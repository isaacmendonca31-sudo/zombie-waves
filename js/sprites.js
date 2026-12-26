/* Zombie Waves — sprites.js
   Sprites pixel desenhados por código e pré-renderizados em cache. */
import { BOSS_DEFS, ENEMY_DEFS, SKINS } from "./dados.js";

/* ================= 5. SPRITES PIXEL POR CÓDIGO =================
   Cada tipo/classe tem um desenho detalhado feito com retângulos,
   pré-renderizado em canvas fora da tela (2 quadros de caminhada).
   No render é só drawImage — barato mesmo com centenas na tela. */
export function px(c,x,y,w,h,col){c.fillStyle=col;c.fillRect(x|0,y|0,w,h)}
const spriteCache={};
export function makeSprite(chave,desenha){
 if(spriteCache[chave])return spriteCache[chave];
 const cv2=document.createElement("canvas");cv2.width=56;cv2.height=64;
 const c=cv2.getContext("2d");desenha(c);
 spriteCache[chave]=cv2;return cv2;
}
export function drawCharBody(c,skin,classe,quadro){
 const s=SKINS[skin]||SKINS[0],leg=quadro?3:-3;
 px(c,18+leg,44,8,12,"#2b2f4a");px(c,30-leg,44,8,12,"#23263d");       // pernas
 px(c,16+leg,54,10,4,"#14142a");px(c,30-leg,54,10,4,"#14142a");      // sapatos
 px(c,14,24,28,22,s.corpo);px(c,14,24,28,5,s.detalhe);               // tronco
 px(c,14,40,28,4,"rgba(0,0,0,.3)");                                  // cinto
 px(c,8,26-leg,7,17,s.corpo);px(c,41,26+leg,7,17,s.corpo);           // braços
 px(c,8,41-leg,7,5,s.pele);px(c,41,41+leg,7,5,s.pele);               // mãos
 px(c,17,4,22,21,s.pele);                                            // cabeça
 px(c,21,13,4,5,"#14142a");px(c,32,13,4,5,"#14142a");                // olhos
 px(c,24,21,9,2,"rgba(0,0,0,.35)");                                  // boca
 if(s.acc==="bone"){px(c,15,0,26,7,s.detalhe);px(c,38,6,14,4,s.detalhe)}
 if(s.acc==="laco"){px(c,10,-2,11,8,"#ff8fc7");px(c,35,-2,11,8,"#ff8fc7");px(c,24,0,8,7,"#e05a9b")}
 if(s.acc==="bandana"){px(c,15,1,26,8,s.detalhe);px(c,11,8,5,12,s.detalhe)}
 if(s.acc==="antena"){px(c,27,-8,3,10,"#666");px(c,23,-13,11,7,s.detalhe)}
 if(s.acc==="chapeu"){px(c,9,5,38,5,s.corpo);px(c,18,-13,20,19,s.corpo);px(c,18,1,20,4,s.detalhe)}
 if(s.acc==="coroa"){px(c,15,-4,26,7,"#ffd94d");px(c,15,-10,5,7,"#ffd94d");px(c,25,-11,6,8,"#ffd94d");px(c,36,-10,5,7,"#ffd94d")}
 /* acessório que identifica a classe de longe */
 if(classe==="sobrevivente"){px(c,43,22,9,24,"#57d7ff");px(c,46,27,3,14,"#d8f6ff")}
 if(classe==="atirador"){px(c,40,30,16,4,"#2b2f4a");px(c,50,26,5,4,"#ffd94d")}
 if(classe==="medica"){px(c,25,28,6,15,"#fff");px(c,20,32,16,5,"#fff");px(c,27,29,3,13,"#ff5d73");px(c,21,33,14,3,"#ff5d73")}
 if(classe==="criogenica"){px(c,23,-12,10,14,"#9be7ff");px(c,26,-16,4,6,"#e6fbff");px(c,12,28,5,10,"#9be7ff");px(c,39,28,5,10,"#9be7ff")}
 if(classe==="piromante"){px(c,22,-14,12,16,"#ff8a5d");px(c,25,-18,6,8,"#ffd94d");px(c,14,36,28,5,"#e05a2a")}
 if(classe==="sombra"){px(c,13,0,30,26,"rgba(20,16,40,.55)");px(c,20,13,5,4,"#c98aff");px(c,32,13,5,4,"#c98aff")}
}
export function playerSprite(classe,skin,quadro){
 return makeSprite("p_"+classe+"_"+skin+"_"+quadro,c=>{c.translate(0,10);drawCharBody(c,skin,classe,quadro)})}
export function drawEnemyBody(c,tipo,quadro){
 const d=ENEMY_DEFS[tipo]||ENEMY_DEFS.comum,leg=quadro?3:-3;
 px(c,18+leg,44,8,12,"#3a3f35");px(c,30-leg,44,8,12,"#2f332b");
 px(c,14,24,28,22,d.cor);px(c,14,35,28,4,"rgba(0,0,0,.28)");
 px(c,14,27,9,8,"rgba(0,0,0,.3)");px(c,33,31,7,7,"rgba(255,255,255,.14)"); // rasgos
 /* braços esticados pra frente (clássico zumbi) */
 px(c,40,27-leg,15,6,d.cor);px(c,40,36+leg,13,6,d.cor2);
 px(c,52,27-leg,4,6,"#a8c686");px(c,50,36+leg,4,6,"#a8c686");
 px(c,17,4,22,21,tipo==="saqueador"?"#e8c88a":"#a8c686");
 px(c,21,13,4,5,"#7a1020");px(c,32,13,4,5,"#7a1020");
 px(c,23,21,11,3,"#5a2a2a");px(c,25,21,2,4,"#fff");px(c,30,21,2,4,"#fff");
 if(tipo==="corredor"){px(c,14,26,28,5,"#fff36b");px(c,14,37,28,3,"#fff36b");px(c,15,0,26,6,"#e04a4a")}
 if(tipo==="tanque"){px(c,10,0,36,8,"#555f6e");px(c,8,24,7,22,"#555f6e");px(c,41,24,7,22,"#555f6e");px(c,14,24,28,5,"#6e7a8a")}
 if(tipo==="charger"){px(c,12,-6,6,12,"#e8e0d0");px(c,38,-6,6,12,"#e8e0d0");px(c,14,24,28,6,"#8f4a12")}
 if(tipo==="cuspidor"){c.fillStyle="#c98aff";c.beginPath();c.ellipse(28,36,10,12,0,0,6.29);c.fill();
  px(c,24,29,8,7,"#efd6ff");px(c,23,19,11,5,"#7a3ac9")}
 if(tipo==="explosivo"){c.fillStyle="#ff8a5d";c.beginPath();c.ellipse(28,36,13,13,0,0,6.29);c.fill();
  px(c,24,29,8,8,"#ffd94d");px(c,26,-8,4,10,"#8f2424");px(c,24,-12,8,6,"#ffd94d")}
 if(tipo==="escudo"){px(c,38,16,14,38,"#9aa8c4");px(c,41,20,8,30,"#c7cede");px(c,44,30,3,10,"#57d7ff")}
 if(tipo==="curandeiro"){px(c,25,27,6,16,"#fff");px(c,20,32,16,5,"#fff");px(c,27,-10,3,12,"#57d7a8");px(c,23,-14,11,6,"#b8ffe0")}
 if(tipo==="invocador"){px(c,12,2,32,6,"#352a8f");px(c,17,-14,22,17,"#5a4ae0");px(c,25,-8,6,6,"#c98aff")}
 if(tipo==="splitter"){px(c,26,4,4,42,"rgba(0,0,0,.4)");px(c,19,10,4,4,"#7a1020");px(c,34,10,4,4,"#7a1020")}
 if(tipo==="saqueador"){px(c,6,18,16,20,"#a8841a");px(c,9,22,10,5,"#ffd94d");px(c,15,0,26,7,"#2f9e57")}
 if(tipo==="filhote"){px(c,14,24,28,22,d.cor);px(c,20,13,4,4,"#14142a");px(c,32,13,4,4,"#14142a")}
}
export function enemySprite(tipo,quadro){
 return makeSprite("z_"+tipo+"_"+quadro,c=>{c.translate(0,10);drawEnemyBody(c,tipo,quadro)})}
export function bossSprite(bossId,quadro){
 return makeSprite("boss_"+bossId+"_"+quadro,c=>{
  const b=BOSS_DEFS.find(x=>x.id===bossId)||BOSS_DEFS[0],leg=quadro?3:-3;
  c.translate(0,10);
  px(c,16+leg,44,10,13,b.cor2);px(c,30-leg,44,10,13,b.cor2);
  px(c,10,20,36,27,b.cor);px(c,10,20,36,6,b.cor2);px(c,10,38,36,5,"rgba(0,0,0,.35)");
  px(c,2,23-leg,9,22,b.cor);px(c,45,23+leg,9,22,b.cor);
  px(c,14,0,28,22,"#c96a5a");px(c,19,9,5,6,"#ff2d55");px(c,33,9,5,6,"#ff2d55");
  px(c,21,17,15,4,"#5a1010");px(c,23,17,3,6,"#fff");px(c,31,17,3,6,"#fff");
  if(bossId==="rei"){px(c,13,-12,30,9,"#ffd94d");px(c,13,-19,6,8,"#ffd94d");px(c,25,-20,7,9,"#ffd94d");px(c,37,-19,6,8,"#ffd94d")}
  if(bossId==="rainha"){for(let i=0;i<4;i++){px(c,0,14+i*9,12,4,b.cor2);px(c,44,14+i*9,12,4,b.cor2)}
   px(c,23,-10,10,10,"#c98aff")}
  if(bossId==="colosso"){px(c,16,24,24,16,"#ffb84d");px(c,22,28,12,9,"#fff3a6");
   px(c,10,-8,8,10,b.cor2);px(c,38,-8,8,10,b.cor2)}
 })}

