# Governador de quadros (resolução dinâmica e escada de qualidade)

> **Área:** GPU · **Pedidos:** R293; escada própria da ALTA no R330/R334 · **Código:** `src/render/frameGovernor.ts`, aplicado em `src/main.ts` (`applyLoad`, `animate`) e em `RaceRenderer.setLoad` (`src/renderer.ts`)

## O problema

- O pedido: "Precisamos garantir sempre uma taxa de 30 fps momo benchmark".
- Na máquina do benchmark (GPU integrada Intel, 1920×1080, tela de 60 Hz), a qualidade alta cheia rodava a 17–24 FPS de média, com 1% low de 8–13.
- Mesmo depois de deixar cada quadro mais barato (veja os outros arquivos desta pasta), metade das cenas ainda ficava abaixo de 30 FPS em 1080p cheio.
- Uma qualidade fixa não serve a todas as máquinas: o que sobra numa GPU dedicada falta numa integrada.

## A técnica

- **Resolução dinâmica com escada de qualidade**, comum em jogos de console: o jogo mede o tempo real entre os quadros e, quando passa do orçamento, reduz a carga um passo de cada vez.
- Primeiro cai a resolução de render (menos pixels). Depois caem os efeitos mais caros.
- Desce rápido e sobe devagar (histerese), com bloqueio contra oscilação.
- O passo 0 é a qualidade escolhida pelo jogador. O governador nunca sobe acima dela.

## Como está no jogo

**Os passos** (`LOAD_STEPS`, tipo `RenderLoad`). Desde o R330/R334 esta é a escada da LEVE; a ALTA tem `HIGH_LOAD_STEPS`, que nunca desce abaixo de 80% da tela (tabela em `high-quality-sharpness.md`). `loadSteps(quality)` devolve a escada da qualidade, e todas têm 8 passos. Na ULTRA (R335), `ULTRA_LOAD_STEPS` é a carga cheia em todos os passos e o quadro nem é julgado: o governador fica parado no passo 0 (veja `ultra-quality.md`). A escada da LEVE:

| passo | `scale` | `msaa` | `reach` | `hudBlur` | `smoke` |
| --- | --- | --- | --- | --- | --- |
| 0 | 1 | 4 | 1 | sim | 1 |
| 1 | 0,88 | 4 | 1 | sim | 1 |
| 2 | 0,78 | 4 | 1 | sim | 1 |
| 3 | 0,7 | 2 | 1 | sim | 1 |
| 4 | 0,62 | 2 | 0,85 | não | 1 |
| 5 | 0,55 | 0 | 0,8 | não | 0,85 |
| 6 | 0,5 | 0 | 0,72 | não | 0,72 |
| 7 | 0,45 | 0 | 0,62 | não | 0,6 |

**A cada quadro** (`animate` em `src/main.ts`):

1. `interval` é o tempo desde o quadro anterior (timestamp do `requestAnimationFrame`).
2. Só as cenas de corrida são julgadas: `race`, `countdown`, `arrival` e `versus`, fora da tela de carregamento. A largada e a corrida contam como uma cena só.
3. Ao entrar numa cena nova (inclusive voltando da pausa), `holdGovernor` dá uma espera de `startHold` = 1,5 s e zera a janela.
4. `governor.heavy` marca os momentos pesados: drift, ou o rival a menos de 40 m no duelo.
5. `stepGovernor(governor, interval)` devolve a mudança de passo, quando há. O jogo chama `applyLoad(loadSteps(quality)[to])` e grava o passo em `rosso-load-high` ou `rosso-load-low`.
6. `applyLoad` chama `renderer.setLoad(load)` e liga `body.hud-lite` quando `hudBlur` é falso (o CSS em `src/styles/hud.css` tira o `backdrop-filter` do HUD e põe um tom escuro no lugar).

**`setLoad`** (`src/renderer.ts`):

- `post.setSamples(msaa)`: o alvo multisample da cena só é refeito quando o valor muda (`src/render/post.ts`).
- `world.setReach(reach)`: limitado a 0,5–1. Os trechos do cenário vão até 1350 m (alta) ou 900 m (leve) vezes `reach`; o detalhe, até 950 ou 520 m vezes `reach`.
- O trânsito usa `(1050 alta | 750 leve) × reach`, e as peças pequenas encurtam junto (veja `traffic-instancing.md`).
- `effects.setDensity(smoke)` e `rivalEffects.setDensity(smoke)`: menos jatos de fumaça (e, abaixo de 0,7, colunas de uma folha só), cada um mais opaco por `(1 / densidade) ** 0.75`.
- Pixel ratio = `scale ×` (na alta, `devicePixelRatio` entre 1,25 e 1,75, `RENDER_RATIO`; na leve, `min(devicePixelRatio, 1)`). Até o R329 a alta usava `min(devicePixelRatio, 1,5)`. Só muda o buffer quando `scale` muda.

**As regras** (`GOVERNOR`):

- Quadro lento: acima de `slowFrame` = 36 ms (33,3 ms mais a variação do relógio).
- **Desce um passo** quando:
  - em 2 s (`downWindow`), a média passa de `downMean` = 34 ms ou mais de `downSlowShare` = 2,5% dos quadros são lentos;
  - em 1 s (`fastWindow`), a média passa de 34 ms ou mais de `fastSlowShare` = 10% são lentos;
  - perto do limite: média acima de `nearMean` = 24 ms com pelo menos `nearFastShare` = 5% dos quadros abaixo de `fastFrame` = 20 ms. A janela é de 2 s, ou de 1 s num momento pesado.
- **Desce dois** quando a média passa de `jumpMean` = 50 ms (abaixo de 20 FPS).
- **Sobe um passo** só depois de `upWindow` = 8 s com média abaixo de `upMean` = 17,5 ms e menos de `upSlowShare` = 0,5% de quadros lentos, e `heavyHold` = 20 s depois do último momento pesado.
- **Sem oscilar:** um passo abandonado menos de `bounce` = 6 s depois de conquistado fica bloqueado por `blockBase` = 12 s, dobrando a cada nova queda, até `blockMax` = 120 s.
- Depois de cada mudança, os quadros esperam `settle` = 0,6 s. Quadros acima de `ignore` = 250 ms são pausa, não lentidão. A janela guarda até `history` = 1000 quadros.

**Capa de revista:** `capturePhoto` fotografa na resolução cheia da qualidade (pixel ratio dividido por `scale`) e volta à escala do governador logo depois.

## Números

R293, `docs/verification.md` (antes da escada da ALTA do R334; os números dela estão em `high-quality-sharpness.md`). Cada célula traz FPS médio / 1% low.

| cena | antes, passo 0 | depois, passo 0 sem governador | depois, com governador | passo e buffer |
| --- | --- | --- | --- | --- |
| coast | 17,6 / 8 | 29,4 / 20 | 49,6 / 29,9 | 3→3 (1344×756) |
| drift | 23,6 / 12 | 28,5 / 20 | 49,1 / 29,9 | 4→4 (1190×669) |
| draft | 18,7 / 10 | 34,6 / 20 | 56,4 / 29,9 | 5→5 (1056×594) |
| crash | 23,9 / 10 | 36,8 / 29,8 | 56,3 / 29,9 | 5→6 (960×540) |
| touge | 17,1 / 8 | 34,2 / 29,8 | 59,8 / 59,2 | 5→4 (1190×669) |
| sakura | 18,2 / 13,3 | 33,5 / 20 | 50,5 / 29,9 | 3→3 (1344×756) |
| shiosai | 21,3 / 10 | 35,3 / 29,9 | 51,1 / 29,9 | 2→2 (1497×842) |
| miami | 19,2 / 10,9 | 35 / 29,9 | 55,8 / 29,9 | 3→3 (1344×756) |
| highway | 17,1 / 9,2 | 32 / 20 | 56,3 / 29,9 | 4→4 (1190×669) |
| duel | 19 / 10 | 31,3 / 20 | 60 / 59,5 | 5→5 (1056×594) |

- **Com governador:** 0,0% de quadros abaixo de 30 FPS em todas as cenas, nas duas rodadas do dia (`bench-r293-a` e `bench-r293-b`).
- **Qualidade leve:** todas as cenas no passo 0 (1920×1080 cheio); só o duelo desceu um passo, para 1689×950.
- O pior quadro com governador ficou entre 33,2 e 33,6 ms (16,9 ms no duelo).

## Como verificar

- `tests/frame-governor.test.ts` (14 testes): passos, 60 e 30 FPS estáveis, descida em 2 s e dupla abaixo de 20 FPS, margem perto do limite, momentos pesados, engasgo isolado, subida só com folga, bloqueio contra oscilação, espera no começo da cena, desligado, janela de quadros e o critério do benchmark.
- `npm run build` e depois `npm run bench`. Para medir um passo sem o governador: `npm run bench -- --governor=off --step=N`. Para uma carga própria: `--load=scale,msaa,reach`. Veja `fps-benchmark.md`.
- `window.__rossoCoast.getState().load` traz `{ step, enabled, changes, quality }`, e `getState().renderer.buffer` traz o buffer e a carga atual.
- Com `?debug`: `__rossoDebug.load(passo, ligado, carga)` força um passo, liga ou congela o governador e devolve `step`, `enabled`, `changes`, `load`, `blockedUntil` e `time`.

## Limites

- **Reage, não prevê:** os primeiros quadros lentos de um momento pesado ainda acontecem, até a janela de 1 ou 2 s decidir.
- **Mede o quadro inteiro, não só o jogo:** outro programa usando a GPU também derruba o passo. No R293, as falhas de madrugada vieram disso, já no passo 7.
- **Piso:** o passo 7 é o último. Se a máquina não sustentar 30 FPS nele, o governador não tem mais o que cortar. Na ALTA, desde o R334, o piso é 80% da tela (1536×864 em 1080p), e na GPU do benchmark as cenas pesadas ficam abaixo de 30 FPS nele; a LEVE mantém o piso de 45%.
- **Primeira corrida:** numa máquina nova, o governador começa no passo 0 e leva alguns segundos para descer. Nas seguintes, começa no passo salvo.
- **Qualidade leve:** não tem pós-processamento, então `msaa` não muda nada nela.
- **Visual:** nos passos altos, a imagem fica mais suave e o cenário some mais cedo. No passo 0, o visual é o mesmo.
