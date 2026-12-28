# Saltos e giros no referencial da pista

> **Área:** Física e tráfego · **Pedidos:** R410, R418, R421 · **Código:** `src/physics/air.ts`, `src/physics/vehicle.ts`, `src/trackPieces.ts` (`withJumps`), `src/procedural/orangeTrack/jumps.ts`

## O problema

- As pistas precisam de relevos e pontes que façam o carro voar, com pelo menos um giro no ar sempre que houver tempo, e o carro sempre de volta à pista, sobre as quatro rodas.
- O mundo do Rapier é **plano**: carros e guard-rails são caixas num só nível, e a altura da pista só existe no desenho. Passar tudo para 3D mudaria batidas, IA e o custo de cada passo.

## A técnica

- O voo é uma conta de **uma dimensão**: a altura do carro sobre a pista. O resto continua plano.
- O carro guarda a subida que tinha quando a pista caiu debaixo dele. A gravidade curva esse caminho, e o encontro com a pista é o pouso.
- **O giro é planejado na saída.** Como a pista à frente é conhecida, o tempo de voo é calculado antes, e o número de voltas inteiras sai dele. O carro fecha a última volta e nivela 0,16 s antes de tocar.
- O giro é desenho, não física: não muda a rota, e nenhum canto da carroceria entra na pista (`rollClearance`).

## Como está no jogo

- **Três peças** (`JUMP_SHAPES`): o relevo, de 2,3 m, com 50 m de subida e 66 m de descida; a ponte, de 6 m, com 88 m e 118 m; e a ponte quebrada (R428), que termina numa ponta curvada e deixa 86 m sem pista ([nota](unrolled-loops.md)). A subida fica mais íngreme até o topo. A lista de cada pista está em `jumps`, no circuito.
- **`withJumps(altura, saltos)`** soma as peças ao perfil da pista. A mesma função alimenta o desenho, a rampa da física e a IA, então não há malha nem colisão novas. A pintura da rampa, a luz do topo e os apoios da ponte ficam em `orangeTrack/jumps.ts`.
- **`stepAir`** roda no passo do carro e devolve `jump` ou `land`. Os eventos ligam som, vibração, poeira, faíscas, clarão e a mola da carroceria.
- **Não salta:** abaixo de 110 km/h, em duas rodas, ou curvando em grip acima de 26 m/s².
- **Giros** (`FLIP`): um a partir de 0,73 s de voo, até três nos longos, com 0,62 s ou mais cada quando há mais de um. O lado segue o volante; sem volante, alterna.
- **No ar** o volante guarda 80% da força do grip e o freio, 25%.
- A câmera sobe com o carro, olha para cima na subida e para baixo na queda, e não gira com ele. A sombra fica na pista.

## Números

Cada salto simulado em passo fixo, do chão ao pouso, nas 58 peças que as oito pistas tinham no R421 (desde o R428 são 54, sete delas quebradas):

| Velocidade | Relevo | Ponte |
| --- | --- | --- |
| 160 km/h | 0,7 a 1,0 s · 0,5 a 1,2 m · 1 giro | 1,2 a 1,5 s · 1,5 a 2,5 m · 1 giro |
| 220 km/h | 1,0 a 1,25 s · 1,5 a 2,4 m · 1 giro | 1,5 a 1,8 s · 3,5 a 4,8 m · 2 giros |
| 280 km/h | 1,1 a 1,5 s · 2,6 a 3,8 m · 1 a 2 giros | 1,6 a 2,2 s · 5,7 a 8,0 m · 2 a 3 giros |
| 340 km/h | 1,2 a 1,7 s · 2,9 a 4,8 m · 1 a 2 giros | 1,6 a 2,5 s · 7,0 a 10,5 m · 2 a 3 giros |

As exceções são os relevos do Anel do Âmbar (940 m), logo depois de uma curva, com voo de 0,4 s, e do Pico Cobalto (68 m) a 160 km/h: não há tempo para um giro inteiro, e o carro só salta.

Quatro rivais, da largada ao fim (`clock.ts --pack`):

| Circuito | Peças | Saltos por carro, antes → depois | Giros por carro |
| --- | ---: | --- | ---: |
| Forja Solar | 13 | 4 → 13 | 23 a 24 |
| Reino do Vulcão | 6 | 3 → 6 | 7 |
| Reino da Selva | 11 | 3 → 11 | 17 |
| Reino das Nuvens | 12 | 3 a 4 → 12 | 19 a 20 |
| Reino do Gelo | 9 | 7 → 9 | 13 |
| Anel do Âmbar (3 voltas) | 2 | 2 a 4 → 5 | 2 |
| Pico Cobalto (3 voltas) | 2 | 2 a 5 → 5 | 6 a 8 |
| Volta da Caldera (3 voltas) | 3 | 2 → 8 | 11 |

Nenhum dos 32 carros precisou voltar para a pista. Dois encostaram uma vez no guard-rail, nenhum ao pousar.

## Como verificar

- `node --import tsx --test tests/r417-stunts.test.ts`
- `node --import tsx development/tracks/clock.ts <circuito> --pack`: saltos, giros, tempo no ar e batidas dos quatro rivais.
- `node development/headless/run.mjs stunt-film --mute --circuit=forja-solar --shots=jump@2100`: o salto quadro a quadro, com altura e giro escritos em cada um.

## Limites

- No ar o carro ainda bate nos outros: ninguém passa por cima de ninguém.
- O jogador não controla o giro: ele é automático e sempre completo.
