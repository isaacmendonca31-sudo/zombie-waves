# 🧟 Zombie Waves V3

Jogo web de sobrevivência em ondas (estilo Vampire Survivors / Pixel Zombie Arena, com build de itens empilháveis inspirada em roguelikes como Risk of Rain — sem copiar nomes nem arte). Sem build: HTML enxuto + CSS + módulos ES nativos + assets, servidos direto pelo GitHub Pages. Sprites do jogo desenhados por código em canvas; ícones/sprites do menu gerados em `assets/`. O código é comentado em português e organizado em sistemas (dados declarativos, input, simulação, diretor de spawn, colisão com spatial hash, render com culling, áudio, rede), pensado pra quem está estudando programação ler e mexer.

## Como jogar

Abra o `index.html` no navegador (ou o link do GitHub Pages).

- **Jogar sozinho** — modo single, funciona offline.
- **Criar sala (duo)** — gera um código de 6 caracteres. Manda pra outra pessoa.
- **Entrar na sala** — a outra pessoa abre o mesmo link, digita o código e entra.

Antes de jogar, escolha **classe e skin** no menu (fica salvo no navegador). Também dá pra escolher **mapa** (Cemitério Neon, Cidade em Ruínas e Laboratório 7 desbloqueável) e **dificuldade** (Fácil, Normal ou Pesadelo) — no duo vale a escolha de quem cria a sala. Opções de som, reduzir shake e reduzir flash ficam salvas.

Cada run rende **moedas** pra meta-progressão permanente no menu (5 upgrades com teto de 5 níveis, desbloqueios de classe/arma/mapa, conquistas e recordes). Tudo salvo no navegador de cada jogador; no duo, cada um entra com seus próprios upgrades e desbloqueios.

### Controles

| Tecla | Ação |
|---|---|
| WASD / setas | Mover (as armas atiram sozinhas) |
| Q / E | Habilidades da classe |
| Espaço | Ult (quando a barra roxa encher — carrega acertando e matando) |
| V | Loja rápida: compra upgrade/item por 150 💎, subindo a cada compra (desconto na zona da loja) **sem pausar** |
| R | Comprar torretta por 135 💎 |
| T | Árvore de habilidades (1 ponto a cada 3 níveis) |
| 1 / 2 / 3 | Escolher recompensa ao subir de nível / abrir baú |
| P / Esc | Pausar |

No celular: joystick flutuante (nasce onde o polegar esquerdo toca) e botões grandes de habilidade/ult/loja/torretta/árvore/pausa.

## O jogo (run de ~15 minutos)

- **Ameaça**: a dificuldade escala com o tempo de forma explícita — a cada 75s o nível de ameaça sobe (medidor no HUD, de "Calmo" a "Fim do mundo"), deixando zumbis mais fortes e o diretor de spawn mais generoso. Vença derrotando o boss final aos 15 min.
- **6 classes** com kits bem distintos: Sobrevivente (torretta/barricada/adrenalina), Atirador (perfuração/crítico), Médica (cura/revive), Criogênica (congela a horda), Piromante (fogo/magma/meteoros) e Sombra (dash/clone, desbloqueável) — cada uma com Q, E, ult e árvore de 9 nós (3 ramos × 3).
- **13 armas** automáticas, 4 níveis + **evolução** com a passiva pareada (a carta mostra a receita). Slots limitados: 4 armas e 4 passivas. Passivas têm trade-off (ganha algo, perde algo) e efeitos como ricochete, cadeia, crítico, vampirismo com teto, explosão ao matar, ímã e área. **Sinergias por tag** (fogo/gelo/crítico) com limiares em 2 e 4.
- **Itens empilháveis** (comum/incomum/lendário) vindos de baús, eventos, farol e loja: cada cópia soma. Eles criam **proc chains** — crítico dispara raio, raio pode queimar, morte explode e a explosão pode critar — com tetos de profundidade e orçamento por tick pra não travar. Alguns mudam o comportamento (ricochete, dano vira área, cura ao matar, projétil extra, revive).
- **12 tipos de inimigo** com comportamento próprio: comum, corredor em matilha, tanque, investidor com lane telegrafada, cuspidor que mantém distância, explosivo que incha/pisca e explode (machuca zumbis também), escudeiro com escudo frontal, curandeiro, invocador de filhotes, rachador (splitter), saqueador que foge com o loot e filhote. **Elites** têm modificador, mutam aos 50% de HP e dropam baú garantido. Introdução escalonada por tempo, diretor por orçamento e teto de vivos.
- **3 bosses** (~5, 10 e 15 min) com fases, ataques telegrafados (slam em círculo, investida em lane, leque/anel de projéteis roxos, invocação), barra de boss no HUD e enrage abaixo de 30% de HP.
- **Farol (teleporter)**: ative ficando na zona, segure a carga enquanto a horda aperta, mate o guardião e pegue baú lendário + diamantes.
- **Eventos**: onda elite anunciada, baú, santuário de cura, supply drop e loja rápida.
- **Level-up**: 3 opções com raridades e viés pra itens que você já tem, 2 rerolls e 1 banimento por run. Gemas de XP fundem quando acumulam; XP é compartilhado no duo e a escolha de um **não congela o parceiro** (slow-mo + timer que escolhe sozinho se demorar).

## Como funciona o online

Usa **PeerJS (WebRTC)**: os dois navegadores se conectam direto um no outro, sem servidor do jogo. Quem cria a sala é o **host autoritativo** — roda a simulação inteira e manda snapshots ~15x por segundo (posições quantizadas, com sequência pra descartar pacote velho; o guest interpola). Quem entra manda só o input, com **fila de ações numerada** pra Q/E/Espaço/V/R nunca se perderem. O snapshot é guiado pelas tabelas de dados do jogo e inclui tipo/estado visual dos inimigos, bosses, eventos e telegraphs — o guest vê os avisos de perigo igual ao host.

Limitações honestas: depende da rede dos dois (Wi-Fi de casa costuma funcionar; rede corporativa/firewall pesado pode bloquear a conexão direta). Se o host fechar a aba, a partida acaba. A árvore de habilidades do guest é só leitura por enquanto (os pontos ficam guardados). O PeerJS é carregado de CDN só quando alguém cria/entra numa sala — o modo single não precisa de internet.

## Performance

Spatial hash pra colisão/vizinhos, pooling de projéteis/partículas/textos, culling no render, sprites pré-renderizados, HUD com dirty-check e timestep fixo com acumulador. Na simulação headless de teste, um tick com 300 zumbis levou ~2 ms (orçamento de 16,7 ms a 60 fps) na máquina de desenvolvimento.

## 📱 No celular (PWA)

O jogo é um **PWA instalável**: abre em tela cheia na paisagem, vibra ao tomar dano/subir de nível (dá pra desligar no menu), segura a tela acesa durante a partida e o modo single funciona offline depois da primeira visita. O duo continua precisando de internet.

**Instalar:** abra o link do jogo no celular e toque em **📱 Instalar o jogo** no menu (quando aparecer), ou pelo navegador:

- **Android (Chrome):** menu ⋮ → **Instalar app** / **Adicionar à tela inicial**.
- **iPhone (Safari):** botão Compartilhar → **Adicionar à Tela de Início**.

Dica: jogue com o celular **deitado (paisagem)** — em retrato aparece um aviso gentil, e ao tocar em jogar o jogo tenta entrar em tela cheia e travar a orientação (quando o navegador permite).

## Estrutura do projeto

Sem build e sem framework: o GitHub Pages serve os arquivos como estão, e o navegador carrega os módulos ES nativos direto.

```
index.html              página enxuta (menu, HUD e telas)
css/style.css           visual + layout responsivo/mobile
js/main.js              entrada: input (teclado/toque), telas e loop
js/dados.js             tabelas do jogo (inimigos, armas, itens, classes…)
js/estado.js            estado compartilhado, meta-progressão, mobile/PWA
js/utils.js             matemática, pools e spatial hash
js/combate.js           dano, status e proc chains
js/armas.js             armas automáticas, habilidades e ults
js/mundo.js             inimigos, bosses, diretor de spawn, eventos, farol
js/escolhas.js          level-up, baús e loja
js/simulacao.js         simulação em timestep fixo
js/rede.js              duo via PeerJS (host autoritativo + snapshots)
js/render.js            desenho em canvas e HUD
js/sprites.js           sprites pixel por código (cache)
js/audio.js             SFX e trilha procedural (WebAudio)
assets/icons/           ícones do PWA (192/512/maskable/apple)
assets/sprites/         sprite do menu e folha de sprites gerados
manifest.webmanifest    manifesto do PWA
sw.js                   service worker (cache offline do single)
```

Os módulos se importam entre si (imports circulares só entre funções, que o ES resolve). O estado que vários sistemas compartilham fica num objeto só (`estado`, em `js/estado.js`), porque módulo ES não deixa reatribuir variável importada. Web Worker ficou de fora de propósito: a simulação compartilha estado com render/rede o tempo todo, e separar isso complicaria o duo sem ganho claro — em vez disso, no celular o jogo limita partículas e reduz a qualidade sozinho se o aparelho engasgar.
