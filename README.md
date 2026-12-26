# 🧟 Zombie Waves

Jogo web de sobrevivência em ondas, inspirado em Pixel Zombie Arena (Roblox) e Vampire Survivors. Um arquivo só (`index.html`), sem build e sem imagens externas — tudo desenhado em canvas.

## Como jogar

Abra o `index.html` no navegador (ou o link do GitHub Pages).

- **Jogar sozinho** — modo single, funciona offline.
- **Criar sala (duo)** — gera um código de 6 caracteres. Manda pra outra pessoa.
- **Entrar na sala** — a outra pessoa abre o mesmo link, digita o código e entra.

Antes de jogar, escolha **classe e skin** no menu (fica salvo no navegador). Também dá pra escolher **mapa** (Cemitério Neon ou Cidade em Ruínas) e **dificuldade** (Fácil, Normal ou Pesadelo) — no duo vale a escolha de quem cria a sala.

Cada run rende **moedas** pra meta-progressão permanente no menu (dano, vida, velocidade e ímã, 5 níveis cada) e desbloqueia **conquistas**. Tudo salvo no navegador de cada jogador; no duo, cada um entra com seus próprios upgrades permanentes.

### Controles

| Tecla | Ação |
|---|---|
| WASD / setas | Mover (as armas atiram sozinhas) |
| Q / E / Espaço | Habilidades da classe |
| V | Comprar arma/upgrade por 150 💎 |
| R | Comprar torretta por 135 💎 |
| T | Árvore de habilidades (1 ponto a cada 3 níveis) |
| 1 / 2 / 3 | Escolher recompensa ao subir de nível |
| P / Esc | Pausar |

No celular aparece joystick virtual e botões de habilidade.

## O jogo

- **4 classes**: Sobrevivente (torretta/barricada), Atirador (perfurante), Médica (cura/revive) e Criogênica (congela a horda) — cada uma com 3 habilidades e árvore de 9 nós (3 ramos × 3).
- **8 armas** automáticas (pistola, escopeta, metralhadora, arco perfurante, aura, machados giratórios, raio em cadeia, granadas), cada uma com **4 níveis** e **evolução** ao maxar tendo a passiva certa.
- Ao subir de nível, escolha 1 de 3: arma nova, upgrade, passiva (dano, área, velocidade, ímã, vida, regen) ou cura.
- Zumbis em ondas crescentes: normais, rápidos, tanques, cuspidores e **boss a cada 5 minutos**.
- Gemas de XP com ímã, diamantes pra comprar durante a partida, revive do parceiro caído ficando perto dele.

## Como funciona o online

Usa **PeerJS (WebRTC)**: os dois navegadores se conectam direto um no outro, sem servidor do jogo. Quem cria a sala é o **host** — roda a simulação inteira e manda o estado pro parceiro ~15x por segundo; quem entra manda só os comandos do teclado. O código da sala é o endereço da conexão.

Limitações honestas: depende da rede dos dois (Wi-Fi de casa costuma funcionar; rede corporativa/firewall pesado pode bloquear a conexão direta). Se o host fechar a aba, a partida acaba. O PeerJS é carregado de CDN só quando alguém cria/entra numa sala — o modo single não precisa de internet.
