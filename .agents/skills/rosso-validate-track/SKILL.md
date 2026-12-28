---
name: rosso-validate-track
description: Valida uma pista do Rosso Coast antes da entrega ou depois de mudanças em traçado, elevação ou cenário. Confere o asfalto renderizado, espaço para o carro, colisões, altura e apoio da decoração no terreno, túneis, emendas e bifurcações.
---

# Validação final de pista

Comece quando a pista estiver jogável e todo o cenário estiver carregado. Use a versão de entrega e os modos em que a pista aparece.

1. Confira traçado, largura, faixas, greide, elevação e emendas com os testes da pista e `tests/circuits.test.ts`, `tests/clearance.test.ts` e `tests/speed-effects.test.ts`.
2. Faça o build e rode as sondagens em Chrome headless.

   ```sh
   npm run build
   node development/headless/run.mjs track-audit --serve --circuit=<id> --step=16 --at=<metros>
   ```

   Passe em `--at` as distâncias das emendas, dos portais, dos ápices mais fechados e dos objetos suspeitos, separadas por vírgulas. A opção refaz uma sondagem mais fina ao redor desses pontos. Leia `track-audit.json` e as imagens dos primeiros achados. O teste compara a superfície visível à altura da pista usada pela física e sonda o espaço de circulação pelas faixas, no centro e junto às bordas.
   Numa pista com saltos, use `--at=jumps` (R418): sonda cada relevo e ponte e fotografa a aproximação, o lado e a parte de baixo. Confira os saltos dos rivais com `node --import tsx development/tracks/clock.ts <id> --pack`: ninguém pode voltar para a pista nem bater ao pousar.
   Com loopings ou pontes quebradas (R427, R428), `--at=jumps` também percorre cada looping inteiro. Rode `stunts --circuit=<id> --runs` para fotografar e percorrer cada um rápido e devagar, e confira no `clock.ts --pack` que nenhum rival volta de ré nem cai no vão. O looping pede uma reta com piso quase plano, 90 m livres antes e 240 m depois.

3. Use `tour` e a câmera deslocada para inspecionar também fora do asfalto. Confira o apoio de árvores, postes, cercas e construções no terreno, a altura das copas, a junção dos portais com o terreno e as extremidades de pontes, taludes e barreiras. Revise a aproximação e a saída de cada ponto. Faça trechos pilotados ou uma volta da IA para confirmar colisões, passagem por portões e comportamento nas mudanças de greide.
4. Investigue cada achado pelo circuito, metragem, faixa e objeto. Cruze a captura com `src/world/clearance.ts`, `src/world/sceneryClearance.ts`, o traçado e a configuração de colisão. Os vagões do Ghost Line com posição compatível com a colisão aparecem no relatório como `planned`. Verifique visualmente o espaço para contorná-los. Corrija a fonte da colocação ou da malha, repita as sondagens afetadas e registre a cobertura e qualquer ressalva antes de concluir.

A distância entre sondas limita o tamanho das falhas detectadas. Para um item estreito ou uma dúvida de alinhamento, reduza o passo ou inclua o ponto em `--at` e confira a captura. A inspeção do apoio dos objetos no solo continua visual.
