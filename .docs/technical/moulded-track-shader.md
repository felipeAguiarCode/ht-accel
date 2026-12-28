# Pista desenhada por um só shader

> **Área:** CPU e GPU do quadro · **Pedido:** R402, R409 · **Código:** `src/procedural/orangeTrack/surface.ts`, `livery.ts`, `deck.ts`

## O problema

- A pista de brinquedo tem muito detalhe pequeno: emendas, discos de encaixe, faixas, traços de luz na parede, listras de aviso.
- Até o R401 cada tipo de detalhe era uma malha com material próprio: sete por bloco de pista, além do asfalto (casco, lábio, linha de molde, conector, refletor, faixas da borda e emenda).
- O estudo do R402 pediu mais detalhes ainda e pistas de várias cores. Nesse modelo, cada cor e cada marca nova seria mais uma malha por bloco.

## A técnica

- As UVs das fitas já guardam a posição na pista: distância lateral e distância percorrida, em unidades de 7 m. Um shader com essas duas coordenadas sabe onde está cada marca e a desenha por conta, sem geometria.
- A cor de cada peça vem de uma textura minúscula, com uma coluna por peça e três linhas (chão, faixa central e parede).
- O alfa das linhas guarda o que é ligado ou desligado em cada peça: luz no chão, faixa central e listras de aviso.
- Linhas finas somem com a distância em vez de piscar: `deckBand` calcula que parte do pixel a linha cobre, com `fwidth`.

## Como está no jogo

- **`trackLivery`** sorteia as peças com semente fixa: a mesma pintura em toda corrida. Nos circuitos de volta, a volta é dividida em peças inteiras, e a pintura fecha na linha de chegada.
- **`mouldedMaterial`** registra os uniforms num `WeakMap`, e `applyMouldedTrack` junta o shader à versão toon do material (`src/render/toon.ts`).
- **`addOrangeDeck`** cria três malhas por bloco: paredes e casco numa só, placas de encaixe e presilhas. As duas últimas ficam no detalhe do bloco e somem ao longe.
- **`DECK_RUSH` (R409)** desenha a velocidade no próprio asfalto: riscos claros e escuros ao comprido, de 90 a 300 km/h. É um uniform só (`setDeckRush`), sem passe de tela nem geometria, e por isso o efeito nunca cobre o HUD nem os carros.
- **`deckGlow`** acompanha o horário: os traços de luz ficam mais fortes com os faróis acesos.

## Números

Ultra, 1920 × 1080 (2880 × 1620 desenhados), Deora II parado no ponto. Cada quadro é desenhado e lido de volta, então o tempo é o custo inteiro (CPU e GPU). As duas versões foram alternadas no mesmo navegador, em duas rodadas:

| Ponto | Tempo do quadro, mediana (ms) | Chamadas de desenho | Triângulos (mil) |
| --- | --- | --- | --- |
| Forja Solar, 1.300 m | 6,2 → 6,8 | 472 → 449 | 1.583 → 1.605 |
| Forja Solar, 6.320 m | 7,3 → 7,6 | 496 → 467 | 1.588 → 1.612 |
| Forja Solar, 10.780 m | 7,9 → 8,4 | 507 → 483 | 1.590 → 1.622 |
| Pico Cobalto, 420 m | 7,0 → 7,2 | 481 → 465 | 1.569 → 1.623 |
| Pico Cobalto, 1.150 m | 6,4 → 6,4 | 451 → 444 | 1.545 → 1.574 |
| Reino do Vulcão, 2.540 m | 7,8 → 7,8 | 502 → 486 | 1.663 → 1.713 |
| Reino do Vulcão, 8.700 m | 6,7 → 6,8 | 487 → 466 | 1.669 → 1.722 |

O quadro ficou de 0 a 0,6 ms mais caro, com variação de até 0,8 ms entre rodadas do mesmo build: o ganho está nas chamadas de desenho, não no tempo. O Reino foi medido antes da correção do contorno de tinta (`src/render/post.ts`); os outros, depois.

## Como verificar

- `tests/toy-track.test.ts`: a pintura é sempre a mesma e fecha na volta; a parede fica fora da linha dos carros; as UVs seguem o lado certo da pista.
- `node development/headless/run.mjs track-audit --serve --circuits=forja-solar,reino-vulcao --at=features`: superfície e espaço livre.

## Limites

- O shader depende das UVs de `getRibbon` e `mould`. Uma malha da pista com outra UV sai com a pintura errada.
- As marcas são planas: não têm relevo nem sombra própria. A curva da parede e o lábio continuam sendo geometria.
