# Verniz sobre a pintura

> **Área:** Imagem · **Pedido:** R420 · **Código:** `src/render/clearCoat.ts`, `src/render/shaderSteps.ts`, `src/render/proceduralCar.ts`

## O problema

- As pinturas já tinham uma camada de verniz, mas fina e fosca: intensidade de 0,3 a 0,85 e rugosidade de 0,1 a 0,25. O reflexo saía borrado, e a pintura parecia plástico.
- Só aumentar os números quase não aparecia. O céu refletido é um mapa suave, sem nada nítido para espelhar.

## A técnica

- **Camada cheia e polida** em toda pintura: intensidade 1, rugosidade 0,035.
- **Reflexos nítidos calculados no shader:** fileiras de painéis de luz 13 m acima do carro, encontradas pelo raio espelhado. Não há textura nem luz nova na cena. Eles correm pelo capô, pelo teto e pelas asas conforme o carro anda ou vira.
- **Faixa clara do horizonte** ao longo das laterais.
- **Teto para o brilho das lâmpadas** (`glint`), abaixo do ponto em que o bloom tomaria o painel.

## Como está no jogo

- **`applyClearCoat(car, paint, reflections)`** roda depois que o carro é montado e a cada troca de skin. Pode ser chamado de novo sem efeito acumulado.
- **O que é pintura:** material opaco com verniz de pelo menos 0,3, ou a cor principal do carro. Vidro, lente, pneu, plástico, metal cru e chapas acetinadas (como o grafite do Rivited) ficam como estavam.
- **`CLEAR_COAT`** reúne os números. No estúdio e nos túneis os painéis são fortes; a céu aberto, seguem a cor e a luz do céu.
- Vale para o jogador e para os rivais, porque os dois passam pela mesma montagem.

## Como verificar

- `node --import tsx --test tests/r422-car-batch.test.ts` (o caso do R420)
- `node development/headless/run.mjs paint-shots --mute --against=<outro build>`: os doze carros no mesmo ângulo da mesa giratória, antes e depois.

## Limites

- Os painéis são uma ilusão com altura fixa: não mostram o cenário de verdade nem os outros carros.
- O verniz não reflete o próprio carro.
