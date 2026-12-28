# Carro desenhado em lotes, com uma tabela por peça

> **Área:** GPU e CPU · **Pedido:** R422 · **Código:** `src/render/carBatch.ts`, `src/render/proceduralCar.ts`, `src/renderer.ts`, `src/procedural/kingdoms/terrain.ts`, `src/procedural/vegetation.ts`

## O problema

- Um carro da garagem tem de 160 a 250 peças separadas, com 60 a 115 materiais que quase sempre só diferem em cor e acabamento.
- Cada peça custava uma chamada de desenho na imagem e outra na sombra do sol. Só o carro do jogador somava cerca de 320 chamadas; com quatro carros na largada, o quadro passava de 2.100.
- As peças se movem (rodas, portas, asas, lâmpadas), então juntar tudo numa malha rígida não serve.

## A técnica

- **Um conjunto de vértices por carro.** As peças opacas são copiadas para os mesmos buffers, cada uma no seu próprio espaço, com o número da peça em cada vértice.
- **Uma tabela na placa** (textura de 6 texels por peça) guarda o que é de cada peça: posição, cor, metal, brilho próprio, rugosidade e verniz. O shader de vértice lê a linha da sua peça.
- **Uma chamada por diferença real:** outra imagem, outro lado, outro shader. Cor e acabamento não separam mais nada.
- **A sombra** usa os mesmos buffers: uma chamada por lado, mais uma por peça recortada por imagem.
- **Terreno e floresta** usam a versão simples da ideia: blocos vizinhos na mesma malha.

## Como está no jogo

- **`batchCar(model, resources)`** é chamado quando o carro é montado, para o jogador, os rivais e a garagem. O modelo continua inteiro: as peças ficam no lugar delas, com a camada em 0, e só o desenho é feito junto.
- **Peça que se move:** a cada atualização das matrizes, a tabela é reescrita. Ela só vai para a placa se algum número mudou; um carro parado não envia nada.
- **Peça escondida:** a linha dela vira zeros, e os triângulos somem.
- **Troca de skin, imagem ou geometria:** o lote percebe e é refeito uma vez.
- **Garagem:** um carro que ninguém vê devolve os buffers à placa, e o lote é refeito quando ele volta.
- **Ficam de fora:** vidro e tudo que é transparente, que dependem da ordem de desenho, e materiais com recursos que o lote não carrega (`APART`).
- **Terreno dos reinos:** blocos de 42 células perto da pista e 28 ao longe (`TILES`); eram 14.
- **Floresta:** blocos de 240 m; eram 120 m.

| Quadro (só o carro do jogador) | Chamadas, antes → depois | Sombra | CPU por quadro |
| --- | --- | --- | --- |
| Forja Solar, a 12% e 50% da pista | 458 → 209; 411 → 148 | 129 → 11; 133 → 15 | 3,9 → 3; 3,3 → 2,2 ms |
| Reino do Vulcão, a 12% e 50% da pista | 436 → 169; 423 → 156 | 129 → 11; 133 → 15 | 2,8 → 1,8; 3 → 2 ms |
| Reino da Selva, a 12% e 50% da pista | 508 → 190; 631 → 248 | 129 → 12; 133 → 15 | 4 → 2; 4,3 → 2,4 ms |
| Reino das Nuvens, a 12% e 50% da pista | 433 → 171; 505 → 240 | 129 → 11; 133 → 17 | 3,5 → 1,9; 4,1 → 1,4 ms |
| Reino do Gelo, a 12% e 50% da pista | 633 → 206; 584 → 232 | 129 → 11; 133 → 15 | 4,6 → 2,4; 3,7 → 2,3 ms |
| Anel do Âmbar, a 12% e 50% da pista | 383 → 116; 378 → 110 | 129 → 11; 129 → 11 | 4,1 → 2,1; 3,7 → 2,5 ms |
| Pico Cobalto, a 12% e 50% da pista | 393 → 114; 391 → 127 | 129 → 11; 129 → 14 | 3,7 → 2,4; 3,5 → 2,4 ms |
| Volta da Caldera, a 12% e 50% da pista | 391 → 127; 403 → 137 | 129 → 13; 129 → 11 | 3,4 → 2,4; 3,1 → 2,4 ms |
| Garagem | 352 → 81 | 129 → 11 | não medido |
| Largada no Anel do Âmbar, quatro carros | 1.478 → 275 | 282 → 31 | 10,3 → 6,4 ms |
| Largada no Pico Cobalto, quatro carros | 1.280 → 297 | 129 → 11 | 12,8 → 6,0 ms |
| Grid da Forja Solar, quatro carros | 1.941 → 349 | 804 → 55 | 15,0 → 6,3 ms |
| Grid do Reino do Gelo, quatro carros | 1.745 → 370 | 735 → 50 | 9,7 → 3,5 ms |

## Como verificar

- `node --import tsx --test tests/r422-car-batch.test.ts`
- `node development/headless/run.mjs draw-calls --mute --circuits=forja-solar --same`: chamadas por origem, com e sem lote, e a distância entre as duas imagens.
- `… draw-calls --circuits=none --live=anel-ambar`: a largada com quatro carros.
- `__rossoDebug.batches(false)` desliga os lotes no jogo aberto com `?debug`; `batches(true)` religa.

## Limites

- Os vértices de um carro existem duas vezes na placa enquanto ele está em cena depois de uma troca de aparência, até os antigos serem devolvidos.
- Os vértices dos lotes não ficam na memória da página. O `array` de cada buffer é um getter que enche um rascunho único, compartilhado por todos os carros, quando a placa pede. Quem só quer medir memória deve pular esses buffers (`isPoured`), porque ler `array` refaz a cópia.
- Todo material que entra em cena depois da largada precisa usar um programa que já existe. A sombra de dois lados das rampas era um programa só dela e congelava a corrida; com `shadowSide: THREE.BackSide` ela usa o das outras peças. O cenário `late-programs` confere isso nas oito pistas.
- O carro inteiro é descartado ou desenhado de uma vez: não há corte por peça fora da tela.
- Os passes de tela cheia (brilho, luz volumétrica) e o céu são cerca de 22 chamadas por quadro. Cada um depende do resultado do anterior e não pode ser agrupado.
