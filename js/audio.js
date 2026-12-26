/* Zombie Waves — audio.js
   Áudio procedural (WebAudio): SFX com throttle e trilha que intensifica. */
import { estado, prefs } from "./estado.js";
import { rnd } from "./utils.js";

/* ================= 4. ÁUDIO (procedural, com throttle) =================
   SFX têm limite de vozes simultâneas e intervalo mínimo por tipo —
   senão 200 zumbis morrendo viram ruído. A trilha intensifica com a
   ameaça e muda no boss. Mute fica salvo. */
let AC=null,vozes=0;const sfxUltimo={};
export function ensureAC(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();
 if(AC.state==="suspended")AC.resume()}catch(e){}return AC}
export function beep(f,d,type,v,slide){if(prefs.mute||vozes>=14||!ensureAC())return;
 try{const o=AC.createOscillator(),g=AC.createGain();o.type=type||"square";o.frequency.value=f;
 if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),AC.currentTime+d);
 g.gain.setValueAtTime(v||.05,AC.currentTime);
 g.gain.exponentialRampToValueAtTime(.0001,AC.currentTime+d);
 o.connect(g).connect(AC.destination);vozes++;o.onended=()=>vozes--;
 o.start();o.stop(AC.currentTime+d)}catch(e){}}
export function sfx(nome,f,d,type,v,slide,intervalo){const agora=performance.now();
 if(sfxUltimo[nome]&&agora-sfxUltimo[nome]<(intervalo||70))return;
 sfxUltimo[nome]=agora;beep(f,d,type,v,slide)}
export const sShoot=()=>sfx("tiro",rnd(600,900),.06,"square",.014,-400,90);
export const sHit=()=>sfx("hit",160,.05,"sawtooth",.016,-60,80);
export const sGem=()=>sfx("gema",rnd(900,1300),.07,"sine",.024,300,90);
export const sBoom=()=>sfx("boom",90,.3,"sawtooth",.07,-50,160);
export const sHurt=()=>sfx("hurt",220,.12,"sawtooth",.045,-120,200);
export const sLvl=()=>[523,659,784,1046].forEach((f,i)=>setTimeout(()=>beep(f,.16,"triangle",.055),i*90));
export const sChest=()=>[392,523,659,784].forEach((f,i)=>setTimeout(()=>beep(f,.14,"triangle",.05),i*80));
let musicTimer=null,musicStep=0;
export function musicNote(f,d,type,v){if(prefs.mute||vozes>=14||!ensureAC())return;
 try{const o=AC.createOscillator(),g=AC.createGain(),t=AC.currentTime;
 o.type=type;o.frequency.value=f;g.gain.setValueAtTime(v,t);
 g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(AC.destination);
 vozes++;o.onended=()=>vozes--;o.start(t);o.stop(t+d)}catch(e){}}
export function startMusic(){stopMusic();if(prefs.mute)return;ensureAC();
 const bass=[55,55,65.4,55,49,49,73.4,82.4],arp=[220,261.6,329.6,440,392,329.6,261.6,196];
 musicTimer=setInterval(()=>{if(prefs.mute||!estado.G||estado.G.over||estado.paused)return;
  const nivel=estado.G.threat?estado.G.threat.nivel:1,boss=!!estado.G.boss;musicStep++;
  musicNote(bass[musicStep%8]*(boss?.89:1),.22,"triangle",.05);
  if(musicStep%2===0)musicNote(arp[(musicStep>>1)%8]*(nivel>=4?2:1),.16,"square",.016);
  if(nivel>=3&&musicStep%4===2)musicNote(110,.3,"sawtooth",.022);
  if(boss&&musicStep%2===1)musicNote(58,.18,"sawtooth",.04);
 },225)}
export function stopMusic(){if(musicTimer){clearInterval(musicTimer);musicTimer=null}}

