# Luz volumétrica

> **Área:** GPU do quadro · **Pedido:** R416 · **Código:** `src/render/volumetric.ts`, `src/render/airLights.ts`, `src/render/post.ts`, `src/render/atmosphere.ts`

## O problema

- Os raios de sol eram um borrão de tela a partir do disco do sol: sumiam com o sol fora do quadro, não sabiam o que estava na frente e não existiam à noite.
- Uma névoa com luz de verdade pede somar a luz ao longo de cada raio da câmera, com a sombra em cada ponto. Em tela cheia isso custa caro.

## A técnica

1. **Caminhada em meia resolução.** De cada pixel sai um raio com 20 passos, de até 340 m, mais curtos perto da câmera. Em cada passo entram a densidade da neblina, que cai com a altura, e a sombra do sol.
2. **Dois mapas de sombra.** Perto do carro, o que a cena já desenha (37 m para cada lado). Mais longe, um mapa próprio de 430 × 430 m, redesenhado só quando o carro anda 26 m. Entram nele os objetos sólidos e as copas das árvores, recortadas pela figura.
3. **Sol entre as nuvens.** Manchas claras e escuras, vistas do sol, andam devagar e viram feixes compridos no ar (`gaps`).
4. **Lâmpadas sem passos.** O brilho de uma luz pontual numa neblina uniforme tem conta exata (`lampInHaze`). Até 14 luzes por quadro: lava, cascatas de gelo, cratera e pórticos.
5. **Limpeza.** Os começos dos raios seguem um padrão de 4 × 4 pixels. Um filtro de 4 × 4 que respeita a profundidade junta exatamente um de cada, e a ampliação para a tela cheia também respeita a profundidade.

- **Não esconde a pista.** `hold` segura a luz forte antes de ela cobrir a imagem, mantendo a cor, e a soma na tela pesa menos onde a imagem já é clara (`POST.air.keep`).

## Como está no jogo

- **Neblina por lugar:** `haze` (por km) e `hazeHeight` em `atmosphere.ts`. A mais densa fica nas cataratas da selva; a mais fina, sobre as nuvens e no gelo.
- **Luz nova no ar:** `addAirLight(objeto, { x, y, z, color, power, radius })`, no espaço do objeto. `collectAirLights` acha todas ao montar o circuito.
- **Largada:** os programas entram no aquecimento do NOW LOADING (`post.primeAir`), para nada estrear na contagem.
- **Qualidade leve:** não tem pós-processamento e, por isso, não tem luz volumétrica.
- **Garagem e showroom:** desligada.

## Números

- **0,9 ms de GPU por quadro** a 2400 × 1350 numa RTX 3060 (0,88 na Forja Solar, 0,93 a 1,11 no Reino do Gelo), com a caminhada, o filtro e a sombra perto do carro. O mapa largo é refeito a cada 26 m e não entra nesse valor, medido com o carro parado.
- A comparação do quadro inteiro, antes e depois, está em [PBR na pista e no cenário](pbr-surfaces.md#números).

## Armadilhas

- **Um mapa extra não pode desenhar a cena da corrida.** O three.js guarda por cena as luzes que viu por último, e a câmera do mapa largo não vê nenhuma. Desenhado com a própria cena, o quadro seguinte escolhia de novo o programa de cada material, e a sombra do carro pedia variantes sem luzes que ninguém tinha aquecido: a largada do `grid` congelou 8,1 s. Por isso o mapa usa uma cena à parte (`casters`), que só empresta os objetos.
- **O mapa de sombra precisa ter filtro de comparação.** Com `PCFSoftShadowMap`, o r182 cria o mapa sem ele, e o driver recusa o desenho **sem mensagem no console**: a tela só fica sem o efeito. Por isso o `light-shots` lê `gl.getError()` em cada vista e falha se houver erro.
