---
name: rosso-sky-lighting
description: Mexer no céu noturno, Lua, Via Láctea, nuvens, neblina, bloom, luzes da cidade, janelas, letreiros e iluminação da pista no Rosso Coast. Use para pedidos de céu, lua, "estourado", brilho, luz da cidade, faróis, neon ou atmosfera de um circuito ou trecho.
---

# Céu e iluminação

## Regras fixas

- **Sempre noite** em todo circuito e trecho.
- **Céu próprio por circuito e por trecho** (R283), em `src/render/skies.ts` (`SKIES`):

| Circuito | Céu |
| --- | --- |
| Costa | Lua prateada sobre o mar |
| Tsukimi | Lua dourada e Via Láctea |
| Hanafubuki | Lua velada pela névoa de primavera, com coroa |
| Miami | Brilho da cidade e relâmpagos ao longe |
| Highway | Smog |

- **Lua baixa e à frente:** fica baixa no horizonte, longe do HUD do topo e com frequência à frente na estrada. O disco fica **abaixo do limiar do bloom**, sem virar mancha branca.
- **Neon Highway e Miami:** a luz da cidade ilumina a pista e as fachadas, mas janelas e letreiros **não estouram** (R284). Não há luz de cidade nos outros circuitos.
- **Texturas:** Lua e Via Láctea vêm do Solar System Scope (CC BY 4.0, INOVE), em `dist/assets/sky/`. As cópias de origem e a nota de licença estão em `source-assets/`, com créditos em todos os lugares (skill `rosso-assets-licensing`).

## Onde está cada coisa

- **`src/render/skies.ts`:**
  - posicionamento (`moon`, `galaxy`, deriva das nuvens) e aparência (`SkyLookSpec`: gradiente, brilho do horizonte, poluição luminosa, estrelas, Via Láctea, Lua, nuvens, névoa, relâmpagos);
  - cada trecho é a aparência base com as mudanças daquele trecho, misturadas em `STAGE_BLEND` m perto das fronteiras.
- **`src/render/skyDome.ts`:** o shader do domo, com estrelas, nuvens, névoa e relâmpagos (`SEEDS` por circuito).
- **`src/render/atmosphere.ts`:** `createAtmosphere().get({warmth, night})` dá a névoa, a exposição e o **`bloomThreshold`** da noite.
- **`src/render/post.ts`:** bloom e pós-processamento.
- **Faróis e luzes dos carros:** `src/carLights.ts`, `src/render/headBeams.ts`, `src/render/lightTrails.ts`.

## Como mudar sem estourar

1. **Confira contra o limiar:** um valor emissivo vira mancha quando brilho × cor passa de `bloomThreshold`. Deixe o brilho pelo menos 0,07 abaixo do limiar em qualquer luz nova.
2. **Varie as luzes:** janelas iguais formam uma parede branca, e a variação (`vary`) quebra isso.
3. **Fixe a câmera para comparar:** `sky --circuit=<id> --at=600,5200` e `tour --circuit=miami --at=1500,7900`, com `__rossoDebug.view(...)` fixando a câmera no mesmo ponto antes e depois.
4. **Teste:**
   - `tests/skies.test.ts`: valores noturnos, caráter de cada céu, pelo menos 3 trechos com céu próprio, transição suave, Lua baixa, relâmpagos, nuvens sem emenda, licença.

## Lições

- R284: as capturas do R283 mostraram as janelas de Brickell a 1,7 de brilho, todas iguais, cobrindo o painel de missão. Baixar para 0,55–0,62 com variação de 0,5 resolveu sem apagar a cidade.
- R283: a Lua alta demais batia no HUD do topo. A elevação baixa e o azimute à frente da estrada vieram do teste de "Lua à frente com frequência".
- R287: um circuito novo entra em `SKIES` e em `SEEDS` (`skyDome.ts`). Em `tests/skies.test.ts`, inclua o id nas listas de comparação (Tsukimi com mais estrelas e a maior Lua, Hanafubuki a mais enevoada, sem relâmpago), que só cobrem os ids listados. Na Shiosai, a Lua ficou com azimute de 10°, porque o traçado corre quase sempre para o norte (+z).
- R287: as luzes de fundo de um circuito (costa, ponte distante, barcos) são `Points` sem fog, com a opacidade ligada a `atmosphere.lamps` em `setAtmosphere`, e não passam pelo bloom das janelas.
- O FPS das vistas de céu depende da carga do PC. Compare com a costa medida no mesmo momento (skill `rosso-headless-test`).
