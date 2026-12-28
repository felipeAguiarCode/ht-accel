# Partículas calculadas na placa de vídeo

> **Área:** GPU · CPU do quadro · **Pedido:** R426 · **Código:** `src/render/airParticles.ts`

## O problema

Neve, brasas e folhas em volta do carro pedem milhares de partículas. O sistema anterior (as pétalas de uma pista que saiu do jogo) movia 1.100 delas na CPU e reenviava a matriz e a cor de cada uma a cada quadro.

## A técnica

Nada é guardado por partícula. O vertex shader calcula cada uma a partir do próprio número (`gl_InstanceID`), por um hash, e do tempo. É uma simulação sem estado: a CPU manda um punhado de valores por quadro, seja qual for a quantidade.

## Como está no jogo

- **Uma chamada de desenho:** um quadrado de quatro vértices, com 3.200 instâncias na qualidade alta e 1.100 na leve. O governador de quadros reduz esse número junto com a fumaça.
- **Presas ao mundo:** cada tipo preenche uma caixa que anda com a câmera. Quem sai por um lado volta pelo outro, a uma caixa inteira de distância, e as bordas esmaecem. As contas de resto são feitas na CPU em precisão dupla.
- **Queda sem salto:** há oito velocidades de queda, múltiplas exatas entre si, para a distância caída recomeçar sem degrau.
- **Rastro:** cada partícula é esticada pelo caminho que a câmera a vê fazer em 1/80 s, até 1,15 m. Uma câmera reposicionada não deixa borrão.
- **Carros:** até quatro abrem o ar. A partícula contorna a carroceria e gira na esteira. À noite, os faróis a iluminam.
- **Formas no fragment shader:** floco de seis pontas, brasa, cinza, folha, confete, cristal e fiapo de nuvem. Não há textura.
- **Mistura:** cor pré-multiplicada, para a mesma chamada desenhar o que cobre (neve, folha) e o que só soma luz (brasa).
- **Por pista:** a tabela `AIRS`. `course` muda a quantidade ao longo do percurso: no Reino do Gelo a neve dá lugar às brasas.

| Pista | No ar |
| --- | --- |
| Forja Solar | Fagulhas douradas e poeira ao sol |
| Reino do Vulcão | Brasas caindo e cinza |
| Reino da Selva | Folhas e pólen |
| Reino das Nuvens | Confete, cristais e fiapos de nuvem |
| Reino do Gelo | Neve; brasas e cinza na garganta de lava |
| Anel do Âmbar | Folhas cor de âmbar e poeira dourada |
| Pico Cobalto | Cristais azuis e neve leve |
| Volta da Caldera | Cinza densa e brasas subindo |

## Números

| Medida | Sem | Com 3.200 partículas |
| --- | ---: | ---: |
| FPS médio, Reino do Gelo, 30 s | 57,1 | 57,2 |
| FPS médio, Reino do Vulcão, 30 s | 57,2 | 57,2 |
| Quadro no percentil 99 (ms) | 20,6 e 18,9 | 19,9 e 18,9 |
| Chamadas de desenho | | +1 |

## Como verificar

- `tests/r426-air-particles.test.ts`: uma chamada, nada enviado por partícula, posição presa ao mundo, pausa, túnel e corte de câmera.
- `node development/headless/run.mjs air-particles --serve --mute --slow`: fotos das oito pistas, com FPS e contagem.

## Limites

- Sem estado, uma partícula não colide com a pista nem se acumula no chão.
- Os carros além do quarto não movem o ar.
