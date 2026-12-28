# Qualidade ULTRA: nada comprimido na corrida, a qualquer custo

> **Área:** GPU, carregamento · **Pedido:** R335 · **Código:** `src/render/quality.ts` (`ULTRA`, `QUALITIES`, `baseQuality`), `RENDER_RATIO`, `shadowMapSize`, `msaaFor` e `setLodUltra` em `src/renderer.ts`, `ULTRA_LOAD_STEPS` e `loadSteps` em `src/render/frameGovernor.ts`, `canvasTexture` e `setCanvasDetail` em `src/world/common.ts`, `refreshCircuitDetail` em `src/main.ts`, `--lod-only` em `development/models/upgrade-textures.mjs`

Como a nitidez da ALTA (`high-quality-sharpness.md`), esta técnica gasta em vez de economizar. Ela está aqui porque desliga uma otimização (o governador, `frame-governor.md`), troca arquivos do pipeline dos carros  e diz quanto custa.

> **Desde o R425** não há mais modelos de trânsito em arquivo: a parte dos mapas de 512 px vale só como registro.

## O problema

- O pedido (R335): "Vamos criar uma qualidade de gráfico muito alta, aonde nenhum gráfico durante a corrida é comprimido, mesmo que o meu pc chore um pouco".
- Mesmo depois do R334, a ALTA ainda cortava coisas para segurar 30 FPS:
  - o governador baixava a resolução até 80% da tela, o multisampling e a distância de desenho;
  - o trânsito usava mapas de 256 px;
  - as texturas geradas do circuito (asfalto, encostas, placas, paredes do túnel) eram desenhadas num canvas do tamanho lógico;
  - a sombra usava um mapa de 3072 px.

## A técnica

Uma terceira qualidade acima da ALTA, em que nada desce:

- **Superamostragem fixa.** O buffer de desenho fica em 1,5× a tela num monitor comum (até 2× numa tela HiDPI).
- **Governador parado.** Todos os passos da escada são a carga cheia, e a corrida nem é julgada.
- **Multisampling máximo** (até 8×, limitado pelo `MAX_SAMPLES` da GPU) e mapa de sombra de 4096 px.
- **Trânsito com mapas de 512 px:** arquivos `<id>-lod-ultra.glb`, a mesma versão leve com só as imagens trocadas.
- **Texturas geradas em dobro:** o canvas de cada textura do circuito tem o dobro de pixels, com o ruído por pixel ampliado sem suavização para não virar borrão.

As partes do jogo que só conhecem dois níveis (detalhe do mundo, céu, efeitos) tratam a ULTRA como a ALTA (`baseQuality`).

## Como está no jogo

- **Qualidades:** `QUALITIES = ['low', 'high', 'ultra']` (LEVE, ALTA, ULTRA), salvas em `rosso-quality`; um valor desconhecido continua ALTA (`parseQuality`). O botão da barra e a linha QUALIDADE do OPTIONS (pausa e menu principal) percorrem as três.
- **Buffer:** `RENDER_RATIO = { ultraMin: 1.5, ultraMax: 2, highMin: 1.25, highMax: 1.75, low: 1 }`. Em 1920×1080, a ULTRA desenha 2880×1620.
- **Governador:** `ULTRA_LOAD_STEPS` tem 8 passos, todos `{ scale: 1, msaa: 8, reach: 1, hudBlur: true, smoke: 1 }`. Com `quality === 'ultra'` o quadro não é julgado (`judged`), e o passo salvo de outra qualidade nunca vale para ela (`clampStep(next === 'ultra' ? 0 : …)`).
- **Multisampling:** `msaaFor(samples) = Math.min(samples, renderer.capabilities.maxSamples || 4)`.
- **Sombra:** `shadowMapSize('ultra') = 4096`. O mapa antigo é liberado e o quadro seguinte aloca o novo. O encaixe da sombra no texel acompanha o tamanho (`texel = (SHADOW_EXTENT * 2) / sun.shadow.mapSize.x`).
- **Trânsito de 512 px:** `setLodUltra(true)` carrega os 45 arquivos `-lod-ultra.glb` e troca a imagem de cada textura dos modelos leves já carregados, pela posição (a imagem i de um arquivo é a imagem i do outro). Como o tamanho muda, a textura precisa de `texture.dispose()` antes de receber a fonte nova; sem isso o WebGL reaproveita a textura de 256 px. Ao sair da ULTRA, as imagens de 256 px voltam.
- **Arquivos ULTRA:** `node development/models/upgrade-textures.mjs <modelsDir> <sourceDir> <outDir> --lod-only --lod=512` refaz só os mapas da versão leve a partir da fonte. A geometria fica byte a byte igual (o teste compara cada buffer view). São 11 MB nos 45 arquivos, contra 7,2 MB das versões leves de 256 px. Os créditos estão em `dist/assets/vehicle-credits.json` (papel `lod-ultra`).
- **Texturas geradas:** `setCanvasDetail(2)` dobra o canvas de `canvasTexture` até `CANVAS_DETAIL_MAX = 2048` px. O desenho vetorial passa por `ctx.scale(2, 2)`. O `putImageData` (ruído por pixel) vai para um canvas auxiliar no tamanho lógico e é copiado com `imageSmoothingEnabled = false`. O circuito é construído de novo quando o detalhe muda: nos menus, na hora; numa corrida, na volta aos menus (`refreshCircuitDetail`).

## Números

R335, `docs/verification.md`. Costa Rossa EXPERT, 1920×1080, GPU integrada Intel da máquina de teste, A/B intercalado em duas rodadas no mesmo build:

| | ALTA | ULTRA |
| --- | --- | --- |
| Buffer | 1727×971 → 1536×864 (governador no piso de 80%) | 2880×1620 (1,5×), fixo |
| Carga | escala 0,72, MSAA 2, alcance 0,85, sem vidro fosco, fumaça 0,7 | escala 1, MSAA 8, alcance 1, vidro fosco, fumaça 1 |
| Sombra | 3072 px | 4096 px |
| Trânsito | mapas de 256 px | 45 carros com mapas de 512 px |
| Texturas geradas | detalhe 1 | detalhe 2 |
| FPS (rodada 1 / 2) | 38,2 / 40,8 | 16,3 / 15,8 |
| Chamadas de desenho | 346 | 435–436 |
| Triângulos | 315–319 mil | 380–384 mil |
| Erros de console | 0 | 0 |

## Como verificar

- `tests/r335-ultra.test.ts`:
  - as três qualidades, o valor salvo e a ordem do botão;
  - a escada da ULTRA toda em carga cheia e o governador sem julgar;
  - buffer, MSAA, sombra e o encaixe da sombra;
  - o canvas em dobro com o ruído sem suavização, o teto de 2048 px e a reconstrução do circuito;
  - os arquivos `-lod-ultra` (mesmas imagens, até 512 px, nenhum mapa menor, geometria igual, crédito com tamanho certo) e o `dispose()` na troca.
- `getState().renderer.memory.ultra` traz `{ lodCars, shadowMap, msaa, canvasDetail, worldDetail }`, e `getState().renderer.buffer` traz o buffer.
- `npm run bench -- --quality=ultra` mede as dez cenas na ULTRA, mas o critério de 30 FPS do benchmark é da ALTA e da LEVE: a ULTRA não promete 30 FPS.

## Limites

- **Custa muitos quadros:** na GPU integrada da máquina de teste, a ULTRA ficou em ~16 FPS na costa. É para máquinas com GPU dedicada, ou para quem aceita o custo; para 30 FPS, a LEVE.
- **Geometria:** os modelos não foram refeitos. A quantização Draco e a simplificação (cerca de 70 mil triângulos no jogador e 9 mil na versão leve) são as mesmas da ALTA.
- **Troca no meio da corrida:** as texturas geradas do circuito só mudam de resolução na volta aos menus. Buffer, MSAA, sombra e trânsito mudam na hora.
- **Download:** a LEVE e a ALTA também baixam os arquivos maiores do R334. Os `-lod-ultra` só são baixados na ULTRA.
