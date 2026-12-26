/* Zombie Waves — utils.js
   Utilidades: matemática, pools de objetos e spatial hash (colisão rápida). */

export const W=960,H=540,WORLD={w:2000,h:1300};
export const $=id=>document.getElementById(id);
export const clamp=(v,a,b)=>v<a?a:v>b?b:v, rnd=(a,b)=>a+Math.random()*(b-a), irnd=(a,b)=>Math.floor(rnd(a,b+1));
export const dist2=(a,b)=>{const dx=a.x-b.x,dy=a.y-b.y;return dx*dx+dy*dy};
export const fmtT=s=>String(Math.floor(s/60)).padStart(2,"0")+":"+String(Math.floor(s%60)).padStart(2,"0");

/* ================= 2. UTILIDADES: POOL E SPATIAL HASH =================
   Pooling (reaproveitar objetos em vez de criar/destruir toda hora) e
   spatial hash (grade de células pra achar vizinhos rápido) são padrões
   clássicos — adaptados aqui a partir de referências MIT estudadas
   (oguzeroglu/nearby e chickendinosaur/pool; ver ESTUDO.md). */
export function makePool(fabrica){const livres=[];
 return {get(){return livres.pop()||fabrica()},
         put(o){if(livres.length<600)livres.push(o)}}}
export const projPool=makePool(()=>({})), partPool=makePool(()=>({})), textPool=makePool(()=>({}));

/* Grade espacial: cada inimigo entra na célula da sua posição; pra
   consultar "quem está perto de (x,y)" só olhamos as células vizinhas,
   em vez de varrer centenas de inimigos. */
export class SpatialHash{
 constructor(cell){this.cell=cell||72;this.map=new Map()}
 clear(){this.map.clear()}
 _key(cx,cy){return cx*100000+cy}
 insert(o){const k=this._key(Math.floor(o.x/this.cell),Math.floor(o.y/this.cell));
  let a=this.map.get(k);if(!a){a=[];this.map.set(k,a)}a.push(o)}
 /* chama fn(o) pra cada objeto nas células que cobrem o círculo */
 query(x,y,r,fn){const c=this.cell;
  const x0=Math.floor((x-r)/c),x1=Math.floor((x+r)/c),y0=Math.floor((y-r)/c),y1=Math.floor((y+r)/c);
  for(let cx=x0;cx<=x1;cx++)for(let cy=y0;cy<=y1;cy++){
   const a=this.map.get(this._key(cx,cy));if(!a)continue;
   for(let i=0;i<a.length;i++)fn(a[i])}}
}
export const enemyHash=new SpatialHash(72);

