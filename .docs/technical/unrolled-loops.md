# Loopings na pista desenrolada

> **Área:** Física e tráfego · **Pedidos:** R427, R428 · **Código:** `src/stunts.ts`, `src/physics/loop.ts`, `src/physics/air.ts`, `src/physics/vehicle.ts`, `src/render/loopView.ts`, `src/procedural/orangeTrack/` (`loops.ts`, `brokenBridge.ts`, `stuntSigns.ts`)

## O problema

- O pedido é um looping em que o carro fica colado na pista, só completa com velocidade e volta de ré quando falta.
- O mundo do Rapier é **plano**, com carros e guard-rails em x e z. Num looping, a pista passa duas vezes pelo mesmo x e z, de cabeça para baixo.
- Terreno, IA, minimapa, câmera e cenário leem a pista por distância e supõem que "para cima" é o céu.

## A técnica

A mesma distância tem **três vistas**:

| Vista | O que é | Quem usa |
| --- | --- | --- |
| `track` | A pista de verdade, com o "para cima" próprio em cada ponto (`frameInto`) | Desenho, carros, sombras, vistoria |
| `track.flat` | A pista esticada: o looping vira uma reta do mesmo comprimento | Física, IA e a armação da câmera |
| `track.ground` | O chão embaixo: o passo curto da entrada à saída | Terreno, mata, rochas, minimapa |

- **O looping é distância a mais** posta no traçado base (`withStunts`). A forma é uma gota: a curva fecha aos poucos nos dois pés (`LOOP.closing`) e é mais apertada no topo. A pista desliza para o lado na parte alta e sai 23 m ao lado da entrada; depois volta à linha do traçado em 240 m.
- **A física não sabe que há um looping.** Ela anda na reta e soma só o que a gravidade faz no ângulo daquele metro (`RIDE`).
- **A velocidade mínima vem da forma:** `holdSpeed` é a velocidade que cada ponto exige. Abaixo dela o carro perde força, para e volta de ré; ao chegar ao pé, ganha um impulso para tentar de novo.
- **A câmera anda na pista esticada**, com a mola e os ajustes de sempre, e o resultado é dobrado pela pista de verdade (`loopView.ts`).
- **A ponte quebrada** é um salto cuja descida não tem piso. O voo é a conta de uma dimensão dos outros saltos; se ele termina dentro do vão, o carro cai e volta à pista do outro lado.

## Números

Todos os doze carros, em passo fixo:

| Entrada no looping | O que acontece |
| --- | --- |
| 300 km/h | Topo a cerca de 237 km/h, saída a cerca de 310, 2,3 s de volta |
| 210 km/h (a placa) | Completa |
| 170 km/h ou menos | Perde força na subida, volta de 40 a 75 m antes da entrada e completa na segunda tentativa; menos de 13 s ao todo |

- As quatro rodas ficam a menos de 3 cm da superfície em toda a volta, em três faixas.
- A entrada mínima é de cerca de 190 km/h. A placa pede 210, com folga.

| Velocidade na ponta | Voo na ponte quebrada (Deora II) |
| --- | --- |
| Até 174 km/h | Cai e volta do outro lado |
| 182 km/h | 1,8 s · 95 m · 5,3 m de altura |
| 207 km/h | 2,1 s · 120 m · 6,8 m |
| 261 km/h | 2,7 s · 194 m · 10,8 m |
| 320 km/h | 3,2 s · 281 m · 16,5 m |

Quatro rivais em cada pista, da largada ao fim (`clock.ts --pack`): nenhum voltou de ré, nenhum caiu no vão e nenhum bateu ao pousar.

## O que deu errado no caminho

- **Volta da Caldera:** com o looping aos 1.700 m, logo depois de uma curva fechada, todos os rivais chegavam a 170 km/h e voltavam de ré. Aos 800 m, numa reta, nenhum volta.
- **Escoras na saída:** as pernas de apoio usavam a vista `ground`, que também desliza para o lado, e atravessavam a pista de saída. A vistoria achou uma delas, e a foto mostrou as outras. Agora um teste confere todas.
- **Degrau na boca:** a pista inclinada em curva chegava ao looping ainda inclinada, com 25 cm de diferença na borda. A inclinação agora some 45 m antes e volta 45 m depois (`LOOP.level`).

- **Atropelado na descida:** os rivais acertavam o carro que voltava de ré, e os dois perdiam o looping de novo (até 22 s, contra 12 s). Quem desce ou toma o impulso fica sem contato com os outros, com a mesma regra do carro recém-recolocado (`haunt`, em `vehicle.ts`).

## Como verificar

- `node --import tsx --test tests/r427-loops.test.ts`
- `node development/headless/run.mjs stunts --mute --circuit=forja-solar --runs`: fotos e corridas rápidas e lentas.
- `node development/headless/run.mjs stunt-film --mute --circuit=forja-solar --shots=loop@7330 --kmh=300 --seconds=3.6`
- `node development/headless/run.mjs track-audit --mute --circuit=<id> --at=jumps`: a sonda gira junto com a pista dentro do looping.

## Limites

- Dentro do looping não há drift nem giro: o carro fica com o nariz na direção da pista.
- Um looping precisa de reta quase plana e de espaço livre em volta; ele não faz curva.
