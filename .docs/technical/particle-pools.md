# Pools de partículas de capacidade fixa, reaproveitados em anel

> **Área:** CPU do quadro · memória · **Pedido:** R10, R122, R123; pétalas R268, R273, R274; destroços R338 · **Código:** `src/render/effects.ts`, `src/render/impact.ts`, `src/render/wreckFx.ts`, `src/render/skidMarks.ts`, `src/render/petals.ts`, `src/render/petalShed.ts`, `src/render/petalCarpet.ts`

## O problema

- Um drift longo solta dezenas de baforadas por segundo em cada roda traseira (até o R400, 36 nuvens e 120 jatos por segundo na qualidade alta). Uma batida no guard rail solta até 150 faíscas × a severidade.
- Criar um objeto JS e uma malha por partícula geraria lixo a cada quadro (pausas do coletor no meio da corrida) e uma chamada de desenho por partícula.
- As marcas de pneu de uma corrida inteira somam milhares de segmentos.

## A técnica

- **Pool criado no carregamento**, com capacidade fixa: os objetos e os buffers da GPU existem desde o início.
- **Cursor em anel:** cada partícula nova pega a próxima vaga. Com o pool cheio, a mais antiga é reaproveitada.
- **Uma chamada por tipo:** todas as partículas de um tipo saem numa malha instanciada, com um buffer dinâmico reescrito a cada quadro.
- É o pool de objetos e o buffer em anel, técnicas clássicas dos jogos de console.

## Como está no jogo

**Fumaça, faíscas, chamas e vento** (`createDriftEffects`, `src/render/effects.ts`):

- Capacidades em `MAX`:

  | Tipo | Alta | Leve |
  | --- | ---: | ---: |
  | `smoke` (R401; antes 1500 e 520) | 640 | 320 |
  | `sparks` | 520 | 180 |
  | `flames` | 260 | 110 |
  | `wind` | 160 | 70 |

- `createPool(count, dataSize, material, withVelocity, renderOrder)`: uma `InstancedBufferGeometry` sobre um quad, com `iPos`, `iData` (e `iVel` nos riscos) em `DynamicDrawUsage`. A fumaça tem também `iGround` e `iAxis` (o eixo do jato, da raiz à ponta). Os arrays têm o tamanho da qualidade alta. `frustumCulled = false`.
- `makeParticles(count)` cria as partículas JS uma vez, todas com `alive: false`.
- `take(list, pool, kind)` devolve `list[pool.cursor % max]` e avança `cursor = (cursor + 1) % max`, com `max` da qualidade atual. Sempre há vaga: cheio, sobrescreve a mais antiga.
- A cada quadro, `update` envelhece e move as vivas. `writeSmoke` (R401) e `writeFlames` gravam só as vivas no começo dos arrays, com `instanceCount` igual a elas (na fumaça, no mínimo 1, escondida, para manter o programa aquecido). `writeStreaks` copia tudo para os arrays (vagas mortas com tamanho e alfa 0), põem `instanceCount = max` e marcam `needsUpdate`.
- No shader da fumaça, um sprite que não pode aparecer é cortado inteira no vertex shader (R293).
- A poeira da batida (`dustBurst`) e as faíscas do guard rail (`railShower`, `sparkBurst`) usam os mesmos pools.
- `setQuality` só limpa os pools quando a qualidade muda de verdade (correção do R212). `reset()` marca todas como mortas. `setDensity` (governador) solta menos jatos, cada um mais opaco.
- O jogador (`effects`) e o rival (`rivalEffects`) têm pools próprios (`src/renderer.ts`).

**Estilhaços da batida** (`createImpactEffects`, `src/render/impact.ts`):

- `IMPACT.maxDebris` = 180 (alta) e 72 (leve). Cada batida cria `IMPACT.debris` (26 ou 12) × a severidade (0,35 a 1,4).
- Uma `InstancedMesh` de `TetrahedronGeometry` com `DynamicDrawUsage`. Uma vaga vazia recebe uma matriz de escala zero.
- `spawnShard` usa `shards[cursor % max]` e avança o cursor em anel.
- `debrisMesh.count` vai só até o último estilhaço vivo (no mínimo 1, para manter o programa aquecido).
- O clarão e a luz existem desde o início, em zero: nada compila na primeira batida.

**Destroços do trânsito (R338)** (`createWreckFx`, `src/render/wreckFx.ts`):

- Os efeitos de um carro atingido (faíscas raspando de teto ou de lado, fumaça dos pneus derrapando, fumaça do motor amassado, poeira e pedaços onde ele cai, chuva no guard-rail, estouro ao levar outro carro junto) não têm pool próprio: saem dos pools de fumaça e faíscas do jogador (`effects.smokePuff`, `sparkBurst`, `dustBurst`, `railShower`) e dos estilhaços (`impact.debris`). **Uma batida não acrescenta nenhuma chamada de desenho.**
- Só os destroços até `WRECK_FX.reach` (140 m pela pista, para os dois lados) soltam partículas, com taxas fixas por segundo (`sparks` 110 na raspada cheia, `skidPuffs` 26, `enginePuffs` 9 por 7 s). Um destroço longe continua na simulação, mas não gasta partícula.
- A fumaça do capô do jogador depois de uma batida forte também é `effects.smokePuff`.

**Marcas de pneu** (`createSkidMarks`, `src/render/skidMarks.ts`):

- `SKID.segments` = 9000 quads num anel, dividido pelos quatro pneus, numa só malha e numa só chamada. `minStep` 0,35 m; um salto acima de `maxStep` 4 m começa outra faixa.
- Os buffers (posições, UV, nível e índices) são criados uma vez. Os índices nunca mudam.
- `lay` grava o quad na vaga `cursor`, avança `cursor = (cursor + 1) % count` e envia só essa vaga (`addUpdateRange`). `laid` conta até 9000.
- Jogador (`skidMarks`) e rival (`rivalMarks`) têm um anel cada.

**Pétalas da Hanafubuki:**

- `petals.ts`: `PETALS.count` = 1100 pétalas numa `InstancedMesh`. Quem sai da caixa em volta da câmera (24 m para cada lado, 3 m abaixo, 13 m acima) volta pelo lado oposto: as mesmas pétalas a corrida inteira. `mesh.count` segue a densidade de cerejeiras.
- `petalShed.ts`: `SHED.count` = 640. `freeSlot()` procura, a partir de `cursor`, uma pétala livre (estado 0). Sem vaga, nenhuma pétala nova cai. As vivas são agrupadas no começo do buffer (`mesh.count = live`).
- `petalCarpet.ts`: `CARPET.count` = 2400 pétalas numa janela de 30 m atrás a 150 m à frente do carro. As que ficam para trás voltam ao pool livre e `layCarpet` as deita no trecho à frente. Só as pétalas marcadas `dirty` recalculam a matriz.

## Números

- **Drift longo do R123** (`docs/verification.md`, `getState().renderer.effects`): a fumaça foi de 10 a 290 nuvens em cerca de 5 s; o fogo completo teve 40 chamas e 80 faíscas. As marcas eram 110 com 1 s de drift e 1.700 com 18 s.
- **Batida no guard rail** (medição do R122): 214 faíscas ativas logo depois do impacto.
- **Rival à noite na Tsukimi** (duelos, R204–R211): 2.168 marcas de pneu.
- Todos ficaram abaixo da capacidade: 290 de 1500 nuvens, 2.168 de 9000 marcas.
- **Batidas do R338, antes e depois** (cenário `crash-ab`, rodadas intercaladas contra um build do código anterior ao R338): em 1280×720, a janela da batida deu 37,5 FPS antes e 39,2 FPS depois (4 rodadas de cada lado); em 1920×1080, 29,4 antes e 31,9 depois (3 rodadas de cada lado). Não há perda mensurável. O JS por quadro na batida sobe cerca de 0,35 ms (9,72 → 10,07 ms em 1280), o custo da simulação dos destroços. Os efeitos não acrescentam chamada de desenho nem pool.
- **Pelo código:** cada anel de marcas aloca 1.080.000 bytes (posições, UV, nível e índices de 9000 quads).

## Como verificar

- `tests/drift-effects.test.ts`: a fumaça cresce com o tempo e some meio segundo depois do drift, cada situação solta o seu tipo de jato (R401), o calor passa de faíscas a chamas e a fogo, e "setting the same quality every frame keeps the smoke".
- `tests/skid-marks.test.ts`: faixas contínuas viradas para cima, um salto começa outra faixa e `clear` esvazia a pista.
- `tests/sakura.test.ts`: a caixa de pétalas dá a volta com a câmera (R268), as pétalas caem das copas e somem (R273), e a janela de pétalas no chão tem mais de 2000 deitadas (R274).
- No jogo: `getState().renderer.effects` (`smoke`, `sparks`, `flames`, `wind`, `build`, `heat`, `marks`), `getState().renderer.impact` (`debris`, `light`) e `getState().renderer.rival`. Com `?debug`, `__rossoDebug.railHit(1.2)` e `__rossoDebug.crash(240)` disparam batidas.
- `node development/headless/run.mjs alloc --serve --scene=drift` (cenário do R294) mede a taxa de alocação de uma corrida.

## Limites

- **Pool cheio:** fumaça, faíscas e estilhaços sobrescrevem a partícula mais antiga, que some antes da hora. Pétalas que caem e pétalas no chão simplesmente não nascem.
- **Arrays do tamanho da qualidade alta**, mesmo na leve: a leve usa só as primeiras vagas.
- **Vagas mortas desenhadas** (faíscas e vento): `instanceCount = max` todo quadro. As mortas viram quads de tamanho zero, que custam vértices, mas nenhum pixel.
- **Não é zero alocação absoluto.** Nada é criado por partícula, mas sobram temporários pequenos:
  - `lay` passa listas literais a `positions.set` em cada segmento e clona o ponto ao começar uma faixa;
  - `update` dos efeitos monta a lista `sources` com fumaça e faz dois `clone()` por quadro na raspada;
  - a nuvem de pétalas no ar é recriada (1100 objetos) ao voltar de um túnel ou de outro circuito.
