/* Zombie Waves — dados.js
   Dados declarativos: inimigos, bosses, armas, passivas, itens, classes, mapas. */

/* ================= 1. DADOS DECLARATIVOS =================
   Quase tudo do jogo é descrito aqui como dados. Os sistemas abaixo só
   leem essas tabelas — pra criar um inimigo/arma/item novo, em geral
   basta adicionar uma entrada aqui (e, se tiver comportamento novo,
   um caso no sistema correspondente). */

/* --- Inimigos: cada um tem papel/comportamento próprio.
       intro = minuto em que começa a aparecer; custo = preço no
       orçamento do diretor de spawn; peso = chance relativa. --- */
export const ENEMY_DEFS={
 comum:    {nome:"Zumbi comum", hp:20, sp:60,  dmg:7,  r:16,xp:1,custo:1,  intro:0,   peso:10,cor:"#6fae4e",cor2:"#4a7a35",comp:"persegue"},
 corredor: {nome:"Corredor",    hp:14, sp:124, dmg:6,  r:13,xp:1,custo:1.4,intro:.7,  peso:5, cor:"#c9d64f",cor2:"#8a942e",comp:"matilha"},
 tanque:   {nome:"Tanque",      hp:190,sp:38,  dmg:16, r:27,xp:7,custo:6,  intro:3.2, peso:2.2,cor:"#4a7a5e",cor2:"#2f4f3c",comp:"persegue"},
 charger:  {nome:"Investidor",  hp:55, sp:66,  dmg:15, r:17,xp:4,custo:3.5,intro:2,   peso:3, cor:"#e08a3c",cor2:"#9c5a1e",comp:"charger"},
 cuspidor: {nome:"Cuspidor",    hp:36, sp:58,  dmg:11, r:16,xp:3,custo:3,  intro:1.6, peso:3.4,cor:"#9b59c9",cor2:"#6a358f",comp:"cuspidor"},
 explosivo:{nome:"Explosivo",   hp:30, sp:82,  dmg:22, r:16,xp:3,custo:3,  intro:2.6, peso:2.8,cor:"#e04a4a",cor2:"#8f2424",comp:"explosivo"},
 escudo:   {nome:"Escudeiro",   hp:95, sp:52,  dmg:12, r:19,xp:5,custo:4.5,intro:4,   peso:2.4,cor:"#7a8aa8",cor2:"#46536e",comp:"escudo"},
 curandeiro:{nome:"Curandeiro", hp:60, sp:62,  dmg:6,  r:16,xp:6,custo:5,  intro:4.6, peso:1.6,cor:"#57d7a8",cor2:"#2a7a5c",comp:"curandeiro"},
 invocador:{nome:"Invocador",   hp:85, sp:48,  dmg:8,  r:20,xp:7,custo:6,  intro:5.4, peso:1.5,cor:"#5a4ae0",cor2:"#352a8f",comp:"invocador"},
 splitter: {nome:"Rachador",    hp:70, sp:64,  dmg:10, r:20,xp:4,custo:3.6,intro:3.6, peso:2.6,cor:"#4ac9c0",cor2:"#247a74",comp:"splitter"},
 saqueador:{nome:"Saqueador",   hp:45, sp:138, dmg:0,  r:15,xp:2,custo:99, intro:1.2, peso:0, cor:"#ffd94d",cor2:"#a8841a",comp:"saqueador"},
 filhote:  {nome:"Filhote",     hp:10, sp:104, dmg:5,  r:11,xp:1,custo:99, intro:0,   peso:0, cor:"#8fd66a",cor2:"#5a942e",comp:"persegue"}
};
export const ENEMY_IDS=Object.keys(ENEMY_DEFS);
/* Elite: qualquer inimigo pode virar elite com um modificador.
   Aos 50% de HP ele "muta" (fica mais rápido e agressivo). */
export const ELITE_MODS={
 veloz:   {nome:"Veloz",    hpMul:3.2,spMul:1.35,dmgMul:1.1,cor:"#ffe94d"},
 blindado:{nome:"Blindado", hpMul:5,  spMul:.82, dmgMul:1.2,cor:"#c7cede"},
 furioso: {nome:"Furioso",  hpMul:3.6,spMul:1.12,dmgMul:1.55,cor:"#ff5d73"},
 vampirico:{nome:"Vampírico",hpMul:4, spMul:1,   dmgMul:1.25,cor:"#c98aff"}
};
export const ELITE_IDS=Object.keys(ELITE_MODS);

/* --- Bosses: 3, com fases e ataques telegrafados.
       ataques = lista que ele alterna; cada ataque tem wind-up
       (telegraph vermelho) antes de acertar. --- */
export const BOSS_DEFS=[
 {id:"rei",   nome:"👑 REI DO CEMITÉRIO", tempo:300,hp:3400, sp:46,dmg:26,r:46,xp:80, cor:"#b03a4b",cor2:"#6e1f2c",
  ataques:["slam","invocar","leque"]},
 {id:"rainha",nome:"🕷️ RAINHA DO VENENO", tempo:600,hp:7200, sp:52,dmg:32,r:44,xp:140,cor:"#7a3ac9",cor2:"#4a1f7a",
  ataques:["leque","anel","charge","invocar"]},
 {id:"colosso",nome:"🌋 COLOSSO FINAL",   tempo:900,hp:12500,sp:42,dmg:40,r:56,xp:260,cor:"#e05a2a",cor2:"#8f3312",
  ataques:["slam","charge","anel","leque","invocar"]}
];

/* --- Armas automáticas: 13, 4 níveis + evolução.
       kind = como ela atira; passiva = passiva pareada da evolução;
       tags alimentam as sinergias. --- */
export const WEAPON_DEFS={
 pistola:     {nome:"Pistola",ico:"🔫",kind:"tiro", cd:.38,dmg:17,n:1,alcance:580,tags:["critico"],passiva:"velocidade",evo:"Pistolas duplas",desc:"Tiros rápidos no mais perto."},
 escopeta:    {nome:"Escopeta",ico:"💥",kind:"leque",cd:1.05,dmg:10,n:5,alcance:340,tags:["fogo"],passiva:"dano",evo:"Canhão de mão",desc:"Leque de chumbo de perto."},
 metralhadora:{nome:"Metralhadora",ico:"🔥",kind:"tiro",cd:.13,dmg:7,n:1,alcance:540,tags:["fogo"],passiva:"area",evo:"Minigun",desc:"Rajada contínua."},
 arco:        {nome:"Arco perfurante",ico:"🏹",kind:"flecha",cd:.8,dmg:26,n:1,alcance:640,tags:["critico"],passiva:"dano",evo:"Arco fantasma",desc:"Flechas que atravessam fileiras."},
 aura:        {nome:"Aura sagrada",ico:"✨",kind:"aura",cd:.5,dmg:11,n:0,alcance:120,tags:["gelo"],passiva:"area",evo:"Sol nascente",desc:"Dano em volta de você."},
 machado:     {nome:"Machados giratórios",ico:"🪓",kind:"orbita",cd:9,dmg:19,n:2,alcance:95,tags:["critico"],passiva:"velocidade",evo:"Tornado de lâminas",desc:"Lâminas orbitando você."},
 raio:        {nome:"Raio em cadeia",ico:"⚡",kind:"cadeia",cd:1.15,dmg:21,n:3,alcance:560,tags:["critico"],passiva:"ima",evo:"Tempestade",desc:"Salta entre zumbis."},
 granada:     {nome:"Granadas",ico:"💣",kind:"granada",cd:1.5,dmg:36,n:1,alcance:520,tags:["fogo"],passiva:"vida",evo:"Bombardeio",desc:"Explosões em área."},
 missil:      {nome:"Mísseis teleguiados",ico:"🚀",kind:"missil",cd:1.7,dmg:30,n:2,alcance:700,tags:["fogo"],passiva:"ricochete",evo:"Enxame",desc:"Perseguem e explodem."},
 gelo:        {nome:"Nova de gelo",ico:"❄️",kind:"nova",cd:2.2,dmg:16,n:0,alcance:190,tags:["gelo"],passiva:"area",evo:"Zero absoluto",desc:"Congela em volta de você."},
 chamas:      {nome:"Lança-chamas",ico:"🌋",kind:"cone",cd:.16,dmg:6,n:2,alcance:270,tags:["fogo"],passiva:"dano",evo:"Inferno",desc:"Cone de fogo que queima."},
 bumerangue:  {nome:"Bumerangues",ico:"🪃",kind:"bumerangue",cd:1.3,dmg:24,n:1,alcance:480,tags:["gelo"],passiva:"ricochete",evo:"Ciclone",desc:"Vão e voltam cortando."},
 drone:       {nome:"Drone de combate",ico:"🛸",kind:"drone",cd:.55,dmg:13,n:1,alcance:520,tags:["critico"],passiva:"cadeia",evo:"Esquadrão",desc:"Um drone atira por você."}
};
export const WEAPON_IDS=Object.keys(WEAPON_DEFS);
export const MAX_WEAPON_SLOTS=4, MAX_PASSIVE_SLOTS=4;

/* --- Passivas: sobem no level-up, têm trade-off (ganha algo, perde algo). --- */
export const PASSIVE_DEFS={
 dano:      {nome:"Força bruta",ico:"💪",max:5,tags:["fogo"],desc:"+12% dano, -2% velocidade"},
 area:      {nome:"Área ampliada",ico:"🌀",max:5,tags:["gelo"],desc:"+15% área, +4% cooldown"},
 velocidade:{nome:"Botas velozes",ico:"👟",max:5,tags:[],desc:"+7% velocidade, -6% cooldown"},
 ima:       {nome:"Ímã de gemas",ico:"🧲",max:5,tags:[],desc:"+45% raio de coleta"},
 vida:      {nome:"Coração forte",ico:"❤️",max:5,tags:[],desc:"+25 vida máxima e cura 25"},
 regen:     {nome:"Regeneração",ico:"🌿",max:5,tags:[],desc:"+0,7 vida/s, -3% dano"},
 critico:   {nome:"Olho certeiro",ico:"🎯",max:5,tags:["critico"],desc:"+8% chance de crítico (x2)"},
 ricochete: {nome:"Ricochete",ico:"↩️",max:3,tags:["critico"],desc:"Projéteis ricocheteiam +1 vez"},
 cadeia:    {nome:"Bobina viva",ico:"🔌",max:3,tags:["critico"],desc:"Acertos saltam pra +1 zumbi"},
 vampiro:   {nome:"Vampirismo",ico:"🧛",max:3,tags:[],desc:"Cura ao matar (com teto/s), -10 vida máx"},
 explosao:  {nome:"Pólvora viva",ico:"🧨",max:3,tags:["fogo"],desc:"Zumbis explodem ao morrer"}
};
export const PASSIVE_IDS=Object.keys(PASSIVE_DEFS);

/* --- Itens empilháveis (inspirado em roguelikes de build, sem copiar
       nomes/arte): vêm de baús, farol, eventos e loja. Cada cópia soma.
       É aqui que nascem as "proc chains": crítico dispara raio, raio
       pode queimar, morte explode e a explosão pode critar... sempre
       com tetos (profundidade e orçamento por tick) pra não travar. --- */
export const ITEM_DEFS={
 lente:      {nome:"Lente rachada",ico:"🔍",rar:"comum",   desc:"+7% crítico por cópia"},
 bota:       {nome:"Bota de fuga",ico:"🥾",rar:"comum",    desc:"+5% velocidade por cópia"},
 bateria:    {nome:"Bateria reserva",ico:"🔋",rar:"comum",desc:"-6% cooldown por cópia"},
 placa:      {nome:"Placa de sucata",ico:"🛡️",rar:"comum", desc:"+18 vida máx por cópia"},
 ima_forte:  {nome:"Ímã industrial",ico:"🧲",rar:"comum",  desc:"+35% coleta por cópia"},
 bobina:     {nome:"Bobina de tempestade",ico:"⚡",rar:"incomum",desc:"Crítico dispara raio em cadeia (+dano/cópia)"},
 incendiario:{nome:"Fósforo eterno",ico:"🔥",rar:"incomum",desc:"Acertos têm chance de queimar (+chance/cópia)"},
 sanguessuga:{nome:"Sanguessuga mansa",ico:"🩸",rar:"incomum",desc:"Cura ao matar (+cura/cópia, com teto)"},
 espinho:    {nome:"Espinho ricochete",ico:"↩️",rar:"incomum",desc:"+1 ricochete por cópia"},
 barril:     {nome:"Barril instável",ico:"🛢️",rar:"incomum",desc:"Mortes explodem (+dano/cópia, pode critar)"},
 gelo_quebra:{nome:"Gelo que quebra",ico:"🧊",rar:"incomum",desc:"Zumbi lento/congelado toma +dano (+/cópia)"},
 coracao_tempestade:{nome:"Coração da tempestade",ico:"🌩️",rar:"lendario",desc:"Raios também queimam e critam; +15% crítico"},
 espelho:    {nome:"Espelho duplicador",ico:"🪞",rar:"lendario",desc:"+1 projétil em tudo, -12% dano (empilha!)"},
 nucleo:     {nome:"Núcleo expansor",ico:"💠",rar:"lendario",desc:"Dano vira área: +35% área e explosões maiores/cópia"},
 fenix:      {nome:"Pena de fênix",ico:"🪶",rar:"lendario",desc:"Revive 1x por cópia com 60% de vida"},
 ampulheta:  {nome:"Ampulheta viva",ico:"⏳",rar:"lendario",desc:"Ult carrega 60% mais rápido por cópia"}
};
export const ITEM_IDS=Object.keys(ITEM_DEFS);
export const RARIDADES={comum:{nome:"Comum",cor:"#9aa3c7",peso:60},incomum:{nome:"Incomum",cor:"#57d7ff",peso:27},
 raro:{nome:"Raro",cor:"#c98aff",peso:10},lendario:{nome:"Lendário",cor:"#ffd94d",peso:3}};
/* Sinergias por tag: conte tags de armas+passivas; limiares 2 e 4. */
export const SYNERGY_DEFS={
 fogo:   {nome:"🔥 Fogo",   n2:"Queimadura +50% de dano", n4:"Zumbis queimando explodem ao morrer"},
 gelo:   {nome:"❄️ Gelo",   n2:"Slow mais forte",          n4:"Chance de congelar ao acertar"},
 critico:{nome:"🎯 Crítico",n2:"+10% crítico",             n4:"Críticos causam x2,6"}
};

/* --- Classes: 6 kits bem distintos. hab[0]=Q, hab[1]=E, hab[2]=ult
       (Espaço, carrega matando/acertando). Árvore 3x3 por ids: cada nó
       tem id próprio e "req" apontando pro nó anterior do ramo. --- */
export function arvore(ramos){ // ramos: 3 listas de [id,nome,desc]
 const nos=[];ramos.forEach((ramo,ri)=>ramo.forEach((n,i)=>
  nos.push({id:n[0],nome:n[1],desc:n[2],ramo:ri,req:i?n[0].replace(/_(\d)$/,m=>"_"+(+m[1]-1)):null})));
 return nos}
export const CLASS_DEFS={
 sobrevivente:{nome:"Sobrevivente",ico:"🛡️",hp:140,speed:186,cor:"#57d7ff",arma:"pistola",
  desc:"Equilibrado: torretta, barricada e adrenalina. Segura posição como ninguém.",
  hab:[{nome:"Torretta",ico:"🔫",cd:16},{nome:"Barricada",ico:"🧱",cd:13},{nome:"Adrenalina",ico:"⚡",ult:true}],
  tree:arvore([[["sob_vida_1","Blindagem","+25 vida máxima"],["sob_vida_2","Colete","-15% dano recebido"],["sob_vida_3","Último suspiro","Revive 1x com 50%"]],
               [["sob_tor_1","Torretta forte","+60% dano da torretta"],["sob_tor_2","Barricada longa","+80% duração"],["sob_tor_3","Fortaleza","Torretta atira em 2 alvos"]],
               [["sob_mob_1","Botas","+8% velocidade"],["sob_mob_2","Ímã grande","+60% coleta"],["sob_mob_3","Sobrevivente nato","+15% dano e regen"]]])},
 atirador:{nome:"Atirador",ico:"🎯",hp:95,speed:202,cor:"#ffd94d",arma:"arco",
  desc:"Vidro e canhão: dano alto, perfuração e crítico. Não deixe encostarem.",
  hab:[{nome:"Tiro perfurante",ico:"➶",cd:7},{nome:"Chuva de balas",ico:"🌧️",cd:15},{nome:"Foco total",ico:"🔥",ult:true}],
  tree:arvore([[["ati_dano_1","Mira firme","+10% dano"],["ati_dano_2","Crítico","+15% crítico"],["ati_dano_3","Executor","+35% dano em boss/elite"]],
               [["ati_perf_1","Perfuração","+1 perfuração"],["ati_perf_2","Munição extra","+1 projétil"],["ati_perf_3","Tiro final","Habilidades +50%"]],
               [["ati_mob_1","Pés leves","+8% velocidade"],["ati_mob_2","Recarga rápida","-15% cooldowns"],["ati_mob_3","Olho de águia","+25% alcance e dano"]]])},
 medica:{nome:"Médica",ico:"💉",hp:105,speed:192,cor:"#7CFC98",arma:"aura",
  desc:"Mantém a dupla de pé: cura em área, estação médica e desfibrilador.",
  hab:[{nome:"Pulso de cura",ico:"💚",cd:11},{nome:"Estação médica",ico:"🏥",cd:20},{nome:"Desfibrilador",ico:"⚡",ult:true}],
  tree:arvore([[["med_cura_1","Primeiros socorros","+20 vida máxima"],["med_cura_2","Cura maior","+50% nas curas"],["med_cura_3","Milagre","Revive instantâneo 1x"]],
               [["med_reg_1","Regeneração","+1 vida/s"],["med_reg_2","Aura vital","Parceiro regenera +0,6/s"],["med_reg_3","Anjo da guarda","Cura total ao subir de nível"]],
               [["med_def_1","Passos rápidos","+8% velocidade"],["med_def_2","Imunidade","-20% dano recebido"],["med_def_3","Revive rápido","Revive 2x mais rápido"]]])},
 criogenica:{nome:"Criogênica",ico:"❄️",hp:115,speed:196,cor:"#9be7ff",arma:"gelo",
  desc:"Controla a horda: congela, desacelera e quebra zumbi congelado.",
  hab:[{nome:"Granada de gelo",ico:"🧊",cd:8},{nome:"Emissor criogênico",ico:"🌨️",cd:16},{nome:"Zero absoluto",ico:"🥶",ult:true}],
  tree:arvore([[["cri_gelo_1","Casaco térmico","+20 vida máxima"],["cri_gelo_2","Congelamento longo","+50% duração do freeze"],["cri_gelo_3","Era do gelo","Ult congela o mapa todo"]],
               [["cri_dano_1","Gelo fino","Zumbi lento toma +15% dano"],["cri_dano_2","Cristais","Congelado explode ao morrer"],["cri_dano_3","Geada permanente","Aura de slow ao redor"]],
               [["cri_mob_1","Patins","+8% velocidade"],["cri_mob_2","Nevasca","Habilidades +40% área"],["cri_mob_3","Zero grau","-15% cooldowns"]]])},
 piromante:{nome:"Piromante",ico:"🔥",hp:100,speed:198,cor:"#ff8a5d",arma:"chamas",
  desc:"Tudo queima: poças de magma, explosões e chuva de meteoros. Dano em área puro.",
  hab:[{nome:"Explosão ígnea",ico:"💥",cd:8},{nome:"Poça de magma",ico:"🌋",cd:14},{nome:"Chuva de meteoros",ico:"☄️",ult:true}],
  tree:arvore([[["pir_fogo_1","Gasolina","Queimadura +60%"],["pir_fogo_2","Propagação","Fogo pula pra vizinhos"],["pir_fogo_3","Inferno ambulante","Aura de fogo permanente"]],
               [["pir_exp_1","Pólvora","+15% dano de explosão"],["pir_exp_2","Magma duradouro","Poças duram +80%"],["pir_exp_3","Supernova","Ult com o dobro de meteoros"]],
               [["pir_vida_1","Pele de cinza","+20 vida máxima"],["pir_vida_2","Botas de brasa","+8% velocidade"],["pir_vida_3","Fênix menor","Revive 1x queimando tudo"]]])},
 sombra:{nome:"Sombra",ico:"🌑",hp:88,speed:224,cor:"#c98aff",arma:"bumerangue",
  desc:"Velocidade e crítico: dash que atravessa a horda e clone que distrai.",
  hab:[{nome:"Dash sombrio",ico:"💨",cd:5},{nome:"Clone de sombra",ico:"👥",cd:16},{nome:"Dança das lâminas",ico:"🌀",ult:true}],
  tree:arvore([[["som_crit_1","Lâmina afiada","+12% crítico"],["som_crit_2","Ponto fraco","Crítico x2,4"],["som_crit_3","Assassino","+40% dano em elite/boss"]],
               [["som_dash_1","Passos leves","+8% velocidade"],["som_dash_2","Dash cortante","Dash causa dano"],["som_dash_3","Intangível","Invulnerável após dash"]],
               [["som_clone_1","Clone forte","Clone dura +60%"],["som_clone_2","Dois clones","Invoca 2 clones"],["som_clone_3","Exército de sombras","Ult também invoca clones"]]])}
};
export const CLASS_IDS=Object.keys(CLASS_DEFS);
export const SKINS=[
 {nome:"Clássico",corpo:"#3b6ea5",pele:"#f2c79b",detalhe:"#ffd94d",acc:"bone"},
 {nome:"Rosa",corpo:"#e05a9b",pele:"#f7d3ae",detalhe:"#ffffff",acc:"laco"},
 {nome:"Ninja",corpo:"#23232e",pele:"#e8b88a",detalhe:"#ff5d73",acc:"bandana"},
 {nome:"Robô",corpo:"#8b93a7",pele:"#c7cede",detalhe:"#57d7ff",acc:"antena"},
 {nome:"Mago",corpo:"#5b3ea8",pele:"#f2c79b",detalhe:"#ffd94d",acc:"chapeu"},
 {nome:"Verde",corpo:"#2f9e57",pele:"#c98d5e",detalhe:"#eaffea",acc:"bone"},
 {nome:"Dourado",corpo:"#c99612",pele:"#f7d3ae",detalhe:"#fff3c4",acc:"coroa"},
 {nome:"Zumbi",corpo:"#5a7a4a",pele:"#9db87a",detalhe:"#3a4a2a",acc:"nenhum"}
];
/* --- Mapas, dificuldades, eventos --- */
export const MAP_DEFS={
 cemiterio:{nome:"Cemitério Neon",chao1:"#1e2447",chao2:"#191f3d",detalhe:"#33406e",borda:"#ff5d73",prop:"lapide",luz:"rgba(87,215,255,"},
 cidade:{nome:"Cidade em Ruínas",chao1:"#2a2438",chao2:"#211c30",detalhe:"#4a3a52",borda:"#ffb84d",prop:"caixa",luz:"rgba(255,184,77,"},
 laboratorio:{nome:"Laboratório 7",chao1:"#14262b",chao2:"#0f1e23",detalhe:"#24505a",borda:"#7CFC98",prop:"tanque",luz:"rgba(124,252,152,"}
};
export const DIFF_DEFS={
 facil:{nome:"Fácil",hp:.75,dmg:.7,orcamento:.8,cap:.8,reward:.8},
 normal:{nome:"Normal",hp:1,dmg:1,orcamento:1,cap:1,reward:1},
 pesadelo:{nome:"Pesadelo",hp:1.35,dmg:1.25,orcamento:1.3,cap:1.25,reward:1.65}
};
/* Eventos da run (o diretor agenda; farol é o "teleporter": ative,
   segure a zona, mate o guardião e pegue a recompensa grande). */
export const EVENT_DEFS={
 onda_elite:{nome:"Onda elite",ico:"⭐"},
 bau:{nome:"Baú",ico:"🧰"},
 santuario:{nome:"Santuário de cura",ico:"⛲"},
 supply:{nome:"Supply drop",ico:"📦"},
 loja:{nome:"Loja rápida",ico:"🛒"},
 farol:{nome:"Farol",ico:"🗼"}
};
/* --- Meta-progressão (localStorage): moedas, upgrades com cap,
       conquistas, recordes e desbloqueios. --- */
export const META_DEFS={
 dano:{nome:"Dano permanente",ico:"💪",desc:"+4% dano/nível",max:5,base:60},
 vida:{nome:"Vida permanente",ico:"❤️",desc:"+10 vida máx/nível",max:5,base:50},
 velocidade:{nome:"Velocidade permanente",ico:"👟",desc:"+2% velocidade/nível",max:5,base:45},
 ima:{nome:"Ímã permanente",ico:"🧲",desc:"+12% coleta/nível",max:5,base:40},
 moedas:{nome:"Ganho de moedas",ico:"🪙",desc:"+10% moedas/nível",max:5,base:70}
};
export const UNLOCK_DEFS={
 classe_sombra:{nome:"Classe Sombra 🌑",custo:350,tipo:"classe",alvo:"sombra"},
 arma_drone:{nome:"Arma Drone 🛸",custo:220,tipo:"arma",alvo:"drone"},
 arma_missil:{nome:"Arma Mísseis 🚀",custo:220,tipo:"arma",alvo:"missil"},
 mapa_laboratorio:{nome:"Mapa Laboratório 7 🧪",custo:280,tipo:"mapa",alvo:"laboratorio"}
};
export const ACH_DEFS={
 primeira:{nome:"Primeira onda",desc:"Sobreviva 1 minuto"},
 cinco:{nome:"Sobrevivente",desc:"Sobreviva 5 minutos"},
 dez:{nome:"Lenda da arena",desc:"Sobreviva 10 minutos"},
 quinze:{nome:"Amanheceu",desc:"Vença a run (15 min + boss final)"},
 cacador:{nome:"Caçador de zumbis",desc:"Derrote 800 zumbis numa run"},
 boss:{nome:"Matador de boss",desc:"Derrote um boss"},
 farol:{nome:"Guardião do farol",desc:"Complete um farol"},
 build:{nome:"Build maluca",desc:"Tenha 8 itens empilhados"},
 dupla:{nome:"Dupla dinâmica",desc:"Termine uma run em duo"}
};
/* Ameaça: a dificuldade escala com o tempo, de forma explícita.
   A cada 75s sobe 1 nível (HUD mostra nome + barra até o próximo). */
export const THREAT_NAMES=["Calmo","Inquieto","Agitado","Perigoso","Brutal","Implacável","Pesadelo","Apocalipse","Fim do mundo"];
export function threatAt(t){const nivel=1+Math.floor(t/75);
 return {nivel,nome:THREAT_NAMES[Math.min(nivel-1,THREAT_NAMES.length-1)],
  prog:(t%75)/75,hpMul:1+(nivel-1)*.21+Math.max(0,nivel-7)*Math.max(0,nivel-7)*.035,dmgMul:1+(nivel-1)*.085,orcMul:1+(nivel-1)*.15}}

