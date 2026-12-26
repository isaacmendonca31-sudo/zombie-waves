# Estudo — Zombie Waves v3

Referências: Vampire Survivors, Brotato (variedade de inimigos/itens com trade-off; sem arena fechada nem loja entre ondas), Halls of Torment (bosses telegrafados, cor reservada de perigo), Soulstone Survivors (sinergia por tags), 20 Minutes Till Dawn (variantes de arma), Pixel Zombie Arena (classes, diamantes, torretas, boss nomeado).

## Princípios adotados
- Jogador só se posiciona; armas automáticas. Habilidade = geometria + build.
- Inimigos por papel (rusher, corredor, tanque, charger telegrafado, cuspidor, explosivo, escudo, curandeiro, invocador, elite mutante), silhueta/cor distintas, introdução escalonada, velocidade não escala (HP/dano/mix sim).
- Bosses: 3 ataques telegrafados (círculo/lane/leque), wind-up→strike→recovery, vermelho = perigo, roxo = projétil inimigo.
- Armas como dados (dano, cooldown, área, projéteis, penetração, knockback, status); 4 níveis + evolução com passiva pareada; passivas com trade-off; sinergias por tag.
- Level-up: 3 opções, raridades, viés pra itens possuídos, reroll/banir com cargas; gemas fundem; XP compartilhado no duo; escolha sem pausar o mundo no duo (slow-mo).
- Diretor de spawn por orçamento de pontos, teto de vivos; curva oscilante tensão/respiro; run ~15 min.
- Juice orçado: flash, knockback, partículas, números agregados; shake/hit-stop só em eventos grandes.
- Performance: spatial hash, pooling, culling, HUD com cache, sprites pré-renderizados, timestep fixo.
- Rede: host autoritativo, snapshot ~15Hz quantizado com seq, interpolação, input com fila de ações (não perder V/R do guest).

## Repositórios consultados (licenças)
- pedrobarretto/pokemon-survivors — MIT (código); arte/IP não usar. Arquitetura canvas/spatial hash/evoluções como referência.
- phaserjs/phaser — MIT; pixijs/pixijs — MIT; KilledByAPixel/LittleJS — MIT (estudo de loop/render).
- oguzeroglu/nearby — MIT (spatial hash); ksander/tinypool — MIT; chickendinosaur/pool — MIT (pooling).
- colyseus/colyseus — MIT (referência de netcode; mantemos PeerJS host-autoritativo).
- goemon-labs/pixel-grove — CC0; Kenney Tiny Dungeon/Graveyard — CC0 (referência visual; sprites do jogo são por código).
Não adaptar: assets dos jogos de referência, sprites de fan games, repos sem LICENSE.

## Fontes
- https://teemo.dev/game-design/vampire-survivors/systems/replayability-and-randomness/
- https://teemo.dev/game-design/brotato/systems/teardown/
- https://gamegeeks.net/games/brotato/wiki/enemies/
- https://fullcleared.com/reviews/halls-of-torment-review/
- https://pixelzombiearena.com/
- https://cobomakesgames.com/blog/telegraphing-attacks/
- https://www.donnyroufs.com/articles/multiplayer-game-netcode
- https://github.com/pedrobarretto/pokemon-survivors

## Adendo V3 — build estilo Risk of Rain 1/2 (referência de design)
- Itens empilháveis com raridades (comum/incomum/lendário) obtidos em baús/eventos/farol/loja; cada cópia soma ou melhora o efeito.
- Proc chains: crítico dispara raio, raio pode aplicar burn, morte explode e a explosão pode critar — com teto de profundidade (3) e orçamento de procs por tick pra não travar.
- Itens que mudam comportamento: projétil ricocheteia, dano vira área, cura ao matar, projétil extra com trade-off, revive.
- Dificuldade escala com o tempo de forma explícita: medidor de ameaça no HUD (nível a cada 75s, nome + barra), afetando HP/dano/orçamento de spawn.
- Evento tipo teleporter: farol — ative ficando na zona, sobreviva à carga, mate o guardião e pegue recompensa grande (baú lendário).
- Kits de classe bem distintos (6 classes: posição/torretta, crítico/perfuração, cura, controle de gelo, fogo em área, mobilidade/clone).
- Sem copiar nomes, arte ou textos dos jogos de referência; só os padrões de design.
