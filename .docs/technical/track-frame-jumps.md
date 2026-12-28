# Saltos no referencial da pista

> **Área:** Física e tráfego · **Pedido:** R410 · **Código:** `src/physics/air.ts`, `src/physics/vehicle.ts`, `src/trackPieces.ts` (`withBrows`)

## O problema

- O pedido quer que o carro saia do chão nas cristas, como nos arcades estudados: cerca de meio segundo no ar, pouso com a suspensão comprimindo e o carro sempre dirigível.
- O mundo do Rapier é **plano**: carros, trânsito e guard-rails são caixas num só nível, e a altura da pista só existe no desenho. Passar tudo para 3D mudaria batidas, IA, trânsito e o custo de cada passo.

## A técnica

- O voo é uma conta de **uma dimensão**: a altura do carro sobre o asfalto. O resto continua plano.
- A crista tira peso das rodas: `carga = −d(rampa)/ds × v² / 9,81`. Passou de 30% do peso e começou a cair (o topo da crista), o carro salta com 1,6 a 2,5 m/s para cima.
- A gravidade do voo é 13 m/s². Meia dúzia de números em `JUMP` decide a sensação; o resultado não depende do tamanho do passo.
- No ar, o volante guarda 55% da força do grip e o freio, 25%. O contato lateral com carros e guard-rails continua valendo.

## Como está no jogo

- **`stepAir`** roda no `preStep` do carro e devolve `jump` ou `land`. Os eventos ligam som, vibração, poeira do pouso e a mola da carroceria (`BodySuspension.land`).
- **Não salta:** abaixo de 130 km/h, em duas rodas, encostado no guard-rail, curvando em grip acima de 11 m/s², ou a menos de 160 m do último pouso.
- **`state.airHeight`** é interpolado como o resto da pose. A câmera sobe 55% da altura, com atraso; a sombra fica no asfalto.
- **`withBrows(altura, cristas)`** soma lombadas suaves de 0,95 m ao perfil da pista. A mesma função alimenta o desenho, a rampa da física e a IA, então não há malha nem colisão novas.

## Números

Volta vazia da IA, em passo fixo (`clock.ts --walls`):

| Circuito | Saltos na volta | Tempo no ar (s) | Batidas |
| --- | ---: | --- | ---: |
| Forja Solar | 4 | 0,32 a 0,57 | 0 |
| Reino do Vulcão | 3 | 0,42 a 0,49 | 0 |
| Reino da Selva | 3 | 0,50 a 0,52 | 0 |
| Reino das Nuvens | 3 | 0,48 a 0,53 | 0 |
| Reino do Gelo | 8 | 0,29 a 0,54 | 0 |
| Anel do Âmbar | 3 | 0,30 a 0,38 | 0 |
| Pico Cobalto | 6 | 0,28 a 0,38 | 0 |
| Volta da Caldera | 3 | 0,29 a 0,38 | 0 |

O mesmo salto calculado a 120 e a 480 passos por segundo difere menos de 0,02 s (`tests/arcade-handling.test.ts`).

## Como verificar

- `node --import tsx --test tests/arcade-handling.test.ts`
- `node --import tsx development/tracks/clock.ts <circuito> --walls`: onde a IA salta, por quanto tempo e com que força pousa.
- `node development/headless/run.mjs tyre-smoke --mode=line --circuit=reino-gelo --at=9075 --speed=270 --frames=24 --every=3`: o salto quadro a quadro, com a altura escrita em cada um.

## Limites

- No ar o carro ainda bate nos outros: ninguém passa por cima de ninguém.
- O carro não gira nem capota no voo; a inclinação da carroceria é visual.
