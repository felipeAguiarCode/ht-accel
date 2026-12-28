---
name: rosso-new-track
description: Criar ou remodelar um circuito/pista do Rosso Coast — traçado base com o gerador (npm run track), código para src/circuits.ts, cenário, céu, túneis, relógios e testes. Use para pedidos de pista nova, trechos mais longos, descida de serra, estrada costeira, cidade, ou para mudar o traçado de um circuito existente.
---

# Pista nova (ou traçado novo)

## Regras fixas do usuário

- **Sempre à noite:** todo circuito e todo trecho (`defaultTime: 'night'`).
- **Trechos longos:** pistas novas têm trechos de cerca de **3 km ou mais**, com espaço para encadear drifts (R276).
- **Nomes originais:** trechos, túneis, placas e faixas de largada/chegada. Nada de pista, equipe ou personagem de outro jogo.
- **O ar da pista (R426):** toda pista tem partículas próprias em `AIRS` (`src/render/airParticles.ts`): neve, brasas, folhas, confete. Uma pista nova ganha a sua entrada, com pelo menos dois tipos que combinem com o lugar.
- **Loopings e pontes quebradas (R427, R428):** o circuito declara `loops: [{ at, side }]` e saltos `kind: 'broken'` sobre o traçado base; `stuntCourse` (`src/tracks/pieceCourse.ts`) acrescenta os metros do looping e move saltos e trechos junto. Um looping pede reta quase plana, com 90 m livres antes da entrada e 240 m depois da saída, e nenhuma outra pista por perto. Depois de uma curva fechada os rivais chegam lentos e voltam de ré: confira com `clock.ts --pack`. Quem desenha o cenário lê a vista `ground`, e quem precisa do piso usa `roadParts` e `hasDeck` (`src/stunts.ts`).
- **Descida de serra sem trânsito:** a descida é drift puro, com `trafficScale: 0`. Os níveis só mudam o relógio (R244).
- **Céu próprio:** cada circuito, e cada trecho, tem o seu céu noturno (R283, skill `rosso-sky-lighting`).

## 1. Traçado base com o gerador

```bash
npm run track -- --list                                    # estilos e motivos
npm run track -- --style=mountain --seed=1 --batch=8       # 8 opções lado a lado para escolher
npm run track -- --style=touge --seed=4 --name=<id> --names="Nome 1,Nome 2,Nome 3,Nome 4"
```

**Estilos:**

| Estilo | Inspirado em | Pista |
| --- | --- | --- |
| `touge` | Tsukimi | 2 faixas, estreita |
| `mountain` | Hanafubuki | 4 faixas, acidentada |
| `coast` | Costa Rossa | Rápida |
| `city` | Midnight Miami | Expressa, pontes |
| `highway` | Neon Highway | Reta |
| `bridge` | Shiosai Skyway (R287) | Pontes sobre o mar, 4 faixas, laços circulares, vãos e ilhas com túnel |
| `underground` | Infinita Underground (R305) | Um túnel só, 3 faixas de mão única, retas de 1 a 3 km e um S curto e acidentado por trecho, mergulhos |

**Saída** em `development/output/tracks/<id>/`:

| Arquivo | Conteúdo |
| --- | --- |
| `preview.png` / `.svg` | Mapa por trecho, km, START/GOAL, grampos, túneis, altitude e velocidade estimada |
| `summary.md` | Números e relógios |
| `circuit.ts` | O código para colar |
| `plan.json` | O plano completo |

**Olhe o `preview.png` antes de seguir.** Rejeite a seed se:
- a área for comprida demais;
- os trechos estiverem sem caráter;
- houver aviso de passagem perto demais.

O gerador (`development/tracks/generator.ts`) já embute:

- **Peças:** usa as peças do jogo (`[reta, raio, graus]`, + = direita, em `src/trackPieces.ts`) e a mesma linha central que o jogo constrói. O que ele planeja é o que o carro dirige.
- **Receita da Hanafubuki nas descidas:**
  1. S na cumeeira e um grampo no fim;
  2. escada de grampos em ziguezague;
  3. laço, ondulado e grampo duplo;
  4. última encosta e reta de chegada.
- **Regra de não cruzar** de `tests/circuits.test.ts`: pontos a 400 m ou mais de distância ao longo da pista não chegam a menos de 2 × `railOffset` + 40 m. O traçado guarda 4 m a mais.
- **Relevo:**
  - na descida: queda por trecho, ondas de asfalto e lombadas, com o cume alto o bastante para acabar acima do vale;
  - nos outros estilos: subida ondulada, elevado e pontes.
- **Relógios:** um envelope de velocidade calibrado na Hanafubuki (~315 s contra os 311 s do R276), com as **margens lidas do circuito de referência** do estilo. Os relógios sugeridos acompanham quando os do jogo mudam.
- **Túneis:** procura dois trechos calmos, perto de 40% e de 85% do percurso. Os túneis existentes aceitam curvas até R 110 m.
- **Traçado construído:** confere o traçado já com as transições do jogo e pula a seed que passa perto demais de si mesma. A seed escolhida vai para `usedSeed` e as puladas para `skipped`.

## 2. Colocar no jogo

1. **`src/circuits.ts`:**
   - cole o `circuit.ts`, que mostra no topo os imports necessários, já presentes no arquivo;
   - adicione o id em `CircuitId` e a entrada em `CIRCUITS` (vem comentada no fim do snippet);
   - renomeie trechos, cursos (`name`, `jp`, `tag`, `text`), banners, túneis e `accent`, com nomes originais.
2. **O `tsc` aponta os registros por circuito** (`Record<CircuitId, …>`):
   - `src/render/skies.ts` (`SKIES`): o céu do circuito, com mudanças por trecho;
   - `src/render/skyDome.ts` (`SEEDS`);
   - `src/world.ts` (`THEMES`): um tema em `src/world/<id>.ts` com terreno, cenário e beira de pista. Os temas existentes são o modelo: `sakura.ts` (serra acidentada), `touge.ts`, `coast.ts`, `shiosai.ts` (pontes sobre o mar, sem terreno além das ilhas), `miami.ts` (cidade), `highway.ts` e `underground.ts` (um túnel do começo ao fim, desenhado pelo próprio tema).
3. **Detalhes por id** em `src/world.ts` (asfalto, chevrons amarelos nas serras) e em `src/world/tunnels.ts` (pedra e mato do portal). Confira se o circuito novo deve entrar nessas condições.
4. **Cenário fora da pista:** todo objeto passa por `src/world/clearance.ts` (R188). Num traçado sinuoso, um objeto de uma passagem cai na estrada da outra; a regra de não cruzar só garante espaço entre as passagens.
5. **Relógios:** use os sugeridos e confira numa volta real (headless). O `timeScale` do circuito multiplica o `time` dos cursos.

## 3. Verificar

- Na pista finalizada, aplique [rosso-validate-track](../../../.agents/skills/rosso-validate-track/SKILL.md) antes da entrega.

- **`npm test`:**
  - `tests/circuits.test.ts` cobre todo circuito: trechos encadeados, sem cruzar, `previewShare` com 5 valores;
  - `tests/skies.test.ts` pede pelo menos 3 trechos com céu próprio;
  - escreva o teste do circuito, como `tests/sakura.test.ts`: comprimento, faixas, descida, túneis, cenário fora da pista.
- **Headless** (skill `rosso-headless-test`): rode `smoke` e `tour --circuit=<id> --at=…`, incluindo túneis, grampos e trechos com cenário denso, e `sky --circuit=<id>`. Meça o FPS comparando com a costa no mesmo momento.
- **README:** a seção "Circuitos" com o texto do circuito. **Specs:** o critério de cada parte.

## Lições

- R276: trechos de 3 km ou mais tornam a pista mais longa. Recalibre os relógios (envelope) e mova túneis, santuários e lanternas junto.
- R268: uma pista "inspirada" numa referência segue o **ritmo** da referência, com nomes e traçado próprios.
- O teste de não cruzar só olha a linha central. Cenário e túneis precisam do `clearance` e de uma volta headless.
- R287, áreas circulares: um laço de mais de 180° cruza a própria pista, e o jogo não tem viaduto sobre viaduto. O motivo `loop` é um buraco de fechadura: abre para fora, faz um círculo de 200 a 250 graus e volta, com virada líquida de 150 a 170 graus. Confira de perto numa prévia ampliada antes de escolher.
- R287, túneis: com muitas curvas fechadas não sobra trecho calmo para um túnel. A receita precisa de um motivo calmo próprio (`island`) e os túneis precisam ficar longe dos vãos, senão a descida para a ilha come a lombada da ponte.
- R287, seeds: algumas seeds passam no traçado planejado e falham no construído (55,9 m, abaixo dos 57 m). Por isso o gerador confere o traçado construído e pula a seed.
- R287, pista elevada sem terreno: o tema monta o tabuleiro com `sweep` (exportado de `tunnels.ts`), os pilares até o nível do mar, e a mureta e o corrimão marcados como guard-rail. O terreno só existe nas ilhas, e o chão que chega perto de outra passagem afunda no mar. Os objetos das ilhas também conferem `getRoadClearance().distance` contra **todas** as passagens: na primeira volta, uma rocha da ilha caiu a 129 m de outro trecho da pista.
- R287: a ficha do circuito mostrava "DESNÍVEL · DESCIDA" porque olhava só o `gradeShare`. Com `seaLevel`, um circuito de pontes mostra "ATÉ N M SOBRE O MAR".
- R287, relógios: confira com uma volta inteira da IA em Node (`createDuelModel` + `aiStep`). Num script com import dinâmico, leia `ROSSO_TRACK` e `TOTAL_LENGTH` do módulo **depois** do `selectCircuit`, porque desestruturar antes guarda a pista da costa. Compare a razão relógio do expert ÷ tempo da IA com a de um circuito parecido: 1,35 na Shiosai, 1,30 na Hanafubuki.
- R305, percursos a menos: um circuito pode deixar um curso de fora com `courses: { expert: null }`. `circuitCourses()` não o lista, o `previewShare` tem um valor por curso oferecido, e `circuitCourse('expert')` cai no mais difícil abaixo dele (o D salvo vira C). Os menus já usam `circuitCourses()`; ao escrever código novo, nunca indexe `COURSES` direto.
- R305, ganchos do tema para um túnel que é o circuito inteiro:
  - `tunnels(chunk, circuit, materials)` desenha o tubo no lugar de `world/tunnels.ts`. Ele roda **fora** do `keepClear`, porque dentro dele `getMatrix` zera tudo o que fica na zona do túnel;
  - `guardrails: false` tira postes e trilhos; aí o tema desenha a parede que o carro raspa, com a face no `railOffset` (é onde a física para o carro);
  - `roofAt(d)` pendura os portões dos checkpoints sob o teto, porque a placa normal fica a 7,15 m;
  - `tunnelAir` dá a névoa e a luz próprias, aplicadas pelo renderer na proporção do `tunnelAt`;
  - `reach` encurta o desenho até onde a névoa deixa ver;
  - `tunnelRush` no circuito reforça o blur e as speed lines lá dentro;
  - `wallNote` e `streetLevel` ajustam o aviso de batida e a ficha (PROFUNDIDADE · ATÉ N M SOB A RUA).
- R305, relógios com trânsito: `node --import tsx development/tracks/clock.ts <id> <id parecido> [--traffic]`. A IA no trânsito é muito cautelosa: na Neon Highway ela leva 295 s no RUSH HOUR, contra um relógio de 206 s. Julgue pelas duas medidas: relógio ÷ volta vazia, comparado com o circuito parecido, e relógio ÷ volta da IA no trânsito. Poucas faixas com o mesmo número de carros pesam mais que seis faixas.
- R305, nome comprido: INFINITA UNDERGROUND EXPRESSWAY (31 letras) coube nos menus, mas na capa TOUGE-OH a coluna vertical do circuito descia até o nome do carro. Agora a coluna tem `max-height` e quebra. Rode `cover --cases=` com o nome novo e **olhe** a captura: o `clippedText` não acusa um texto que cobre outro.
- **R357, estilo `elevated` (Ghost Line):** reta longa, curva longa e suave (raio de 290 a 490 m) e outra reta por trecho, relevo `kind: 'flat'` (ondulação de 0,3 m, sem lombadas). As lombadas de ponte (a do porto da Neon Highway) só entram com `bumpsPerKm > 0`.
- **R357, obstáculos parados na pista:** os vagões ficam em `ROAD_OBSTACLES` (por circuito, `src/obstacles.ts`). Uma lista só alimenta:
  - a física (uma caixa fixa por composição, contatos e o evento de batida);
  - o planejador da IA, o trânsito (troca de faixa ou para) e o respawn (não volta numa faixa com vagão logo à frente).
  Regras que os testes cobram: uma faixa por composição, pelo menos 100 m entre composições, nada a menos de 150 m das linhas de checkpoint.
- **R357, `resetCar` limpa o contato com obstáculo:** sem `touchingObstacles.clear()`, `obstacleHit = null` e `wasTouchingObstacle = false`, um teleporte ou respawn deixava o carro "raspando" e acusando batida falsa. Todo estado de contato novo no rig precisa entrar no `resetCar`.
- **R357, modelos sobre a pista:** os modelos de cenário com `onRoad` pulam o teste `blocksRoad` do `loadScenery` (senão o vagão na pista some). O lateral do cenário é o oposto do lateral da física (positivo = esquerda da tela): o tema põe o vagão em `-lateral`.
- **R357, um galpão como única parte coberta:** desenhe-o no gancho `tunnels` do tema (fora do `keepClear`), declare-o em `circuit.tunnels` e dê `mesh.name` às faces das plataformas antes de `markGuardrails` (o nome só na geometria não basta). `tests/speed-effects.test.ts` pede 2 túneis por circuito; a Ghost Line é a exceção com 1.
- **R357, testes de circuito:** `STAGES` do módulo `circuits.ts` é o estado do circuito selecionado (a costa, por padrão). Num teste, leia `circuit.stages` do circuito testado. Para a ida e volta do elevado, conte as trocas de lado sem `Math.sign(0)`, que conta o zero duas vezes.
- **R358, chão que não é asfalto (a Ghost Line sobre ferrovia):**
  - o tema troca o asfalto devolvendo `road` em `materials()`, que é espalhado depois do material padrão em `createWorld`;
  - `roadPaint: false` tira tracejado, linhas de borda e linhas do centro; `setTwoWay` já aceita `centreDashes` nulo e `centreLines` vazio;
  - o uv da pista é (lateral, distância) / 7 m (`getRibbon`). Uma textura com faixas desenhadas precisa de `repeat` que leve o centro de cada faixa ao centro da via na textura. O teste confere isso com a fórmula do próprio `getRibbon`; o uv é Float32, então use tolerância de 1e-6;
  - **textura que carrega depois:** o `toToon` copia a referência do mapa uma vez só, quando converte o mundo, e isso acontece antes do `ready`. Crie o objeto da textura já em `materials()` (`TextureLoader.load` devolve o objeto na hora, e a imagem chega depois) e ponha a promessa no `ready` do fundo. Registre o `sharpTexture` só no `onLoad`: antes disso, o `needsUpdate` sem imagem faz o three.js reclamar.
