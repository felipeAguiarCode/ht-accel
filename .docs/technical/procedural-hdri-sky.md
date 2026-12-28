# Céu HDRI pintado por shader, um ladrilho por quadro

> **Área:** GPU do quadro e carregamento · **Pedido:** R404 · **Código:** `src/render/hdri/panorama.ts`, `cloudVolume.ts`, `recipes.ts`, `src/render/skyDome.ts`

## O problema

- Um céu HDRI pronto é uma foto de 360° com dezenas de megabytes por circuito e uma hora do dia só. O jogo tem oito circuitos, a luz muda ao longo da prova e todo o cenário é gerado por código.
- Marchar nuvens volumétricas em cada pixel da tela, a cada quadro, custa caro numa imagem interna de 2880 × 1620.
- Pintar um panorama de 4096 × 2048 de uma vez, com a prova andando, trava o quadro.

## A técnica

- **Um panorama só para tudo.** Um shader pinta a esfera inteira em valores acima de 1. O domo do céu, a luz ambiente dos carros e os reflexos leem a mesma figura.
- **Pintura em fatias.** A figura nova é pintada numa textura reserva, uma faixa por quadro. Quando fica pronta, entra por cima da antiga em alguns segundos.
- **Primeira pintura inteira.** Na troca de circuito, ou num salto na pista, a figura é pintada de uma vez com menos amostras, ainda atrás da tela de carregamento.
- **Marcha em dois passos.** O raio anda em passos longos até achar uma nuvem, volta um pouco e segue com passos de 30% do tamanho enquanto está dentro dela.
- **Cópia para a luz.** Uma segunda pintura, de 1024 × 512, tem o sol limitado e menos cor, e passa pelo filtro de rugosidade do three.js (`PMREMGenerator`). A luz direta do sol continua sendo a lâmpada da cena, na mesma direção do disco do panorama.
- **Textura compacta.** `R11F_G11F_B10F`: valores altos em 4 bytes por texel, metade do meio float com alfa.

## Como está no jogo

| Parâmetro (`PANORAMA`) | Alta e Ultra | Leve |
| --- | ---: | ---: |
| Largura do panorama | 4096 | 2048 |
| Amostras por raio | 72 | 44 |
| Amostras da primeira pintura | 40 | 30 |

- 256 faixas por panorama, uma por quadro, e 5 s para a figura nova entrar.
- Uma pintura nova começa quando a cor do ar muda de forma visível, ou a cada 24 s, para as nuvens andarem.
- **`recipes.ts`** guarda o que muda entre os circuitos: quantidade, altura e tamanho das nuvens, nuvens altas em fios, cor do chão visto pela luz e a semente. As cores e a hora vêm de `src/render/atmosphere.ts`.
- **`cloudVolume.ts`** gera o volume de ruído que dá forma às nuvens. Não há foto nem arquivo de terceiros.
- O domo lê quatro amostras em volta de cada texel, o que tira o granulado da borda das nuvens.

## Números

Ultra, 1920 × 1080 (2880 × 1620 desenhados), RTX 3060. Cada quadro é desenhado e lido de volta, então o tempo é o custo inteiro (CPU e GPU). As versões foram alternadas no mesmo navegador. A tabela junta o céu, o espalhamento de luz, a cor e o bloom do mesmo dia (R404 a R408):

| Ponto | Tempo do quadro, mediana (ms) |
| --- | --- |
| Forja Solar, 1.300 m | 6,2 → 6,8 |
| Forja Solar, 6.320 m | 7,3 → 7,8 |
| Forja Solar, 10.780 m | 8,0 → 9,3 |
| Reino do Vulcão, 2.540 m | 7,8 → 7,9 |
| Reino do Vulcão, 8.700 m | 6,5 → 6,6 |
| Pico Cobalto, 420 m | 7,5 → 7,9 |
| Pico Cobalto, 1.150 m | 7,0 → 7,0 |

O shader que pinta o céu leva 0,7 s para compilar na primeira vez, de 15,0 s somados pelos 110 programas de uma corrida.

## Como verificar

- `tests/skies.test.ts`: todo circuito jogável tem receita própria, o volume de nuvens fecha sem emenda e cada reino tem a sua hora.
- `node development/headless/run.mjs circuit-shots --serve --circuits=<id> --try=0.2,0.5 --write=false`: o céu em vários pontos, sem gravar os cartões.
- No console com `?debug`: `__rossoDebug.three().scene.environment` é o panorama filtrado.

## Limites

- Entre uma figura e outra as nuvens não andam: elas trocam de posição na passagem de 5 s.
- O sol da cópia de luz é limitado. O brilho forte nos carros vem da lâmpada da cena, não do panorama.
- Um salto na pista (depuração) pinta a figura inteira de uma vez e custa um quadro longo.
