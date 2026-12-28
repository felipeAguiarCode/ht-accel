# Técnicas de otimização do Rosso Coast

Cada técnica de otimização do jogo tem um arquivo aqui, com:

- **O problema:** o que custava, medido quando possível.
- **A técnica:** a ideia, com a referência dos jogos clássicos quando ela existe de verdade.
- **Como está no jogo:** arquivos, funções e parâmetros com os valores reais.
- **Números:** só o que foi medido, com o pedido de origem. Os detalhes de cada medição estão em `docs/verification.md`.
- **Como verificar:** testes, cenários headless e ganchos de `?debug`.
- **Limites:** o que a técnica não resolve.

**Regra (R297):** toda técnica de otimização nova ganha o seu arquivo nesta pasta no mesmo pedido em que é feita, e entra neste índice.

## Física

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Pool de corpos e bolha do trânsito](traffic-pool-bubble.md) | R295 | Corpos físicos criados no carregamento e presos só aos carros perto de quem pilota; o passo de física fica 35% a 60% mais barato |
| [Saltos e giros no referencial da pista](track-frame-jumps.md) | R410, R418, R421 | O carro voa sobre relevos e pontes numa conta de uma dimensão, com o mundo físico ainda plano; o número de giros sai do tempo de voo calculado na saída |
| [Loopings na pista desenrolada](unrolled-loops.md) | R427, R428 | A pista de verdade vira de cabeça para baixo; a física anda na mesma pista esticada em linha reta, e a pose do carro e da câmera é levada de uma para a outra |

## CPU e GPU do quadro

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Governador de quadros](frame-governor.md) | R293 | Resolução e qualidade descem sozinhas quando a máquina não segura 30 FPS, e sobem devagar |
| [Sombra do carro em proxy](shadow-proxy.md) | R293 | A sombra de um carro em uma ou duas chamadas, não uma por peça |
| [Uma geometria por malha instanciada](instanced-vao-views.md) | R293 | Cada `InstancedMesh` com o seu VAO, sem reenviar o layout a cada quadro |
| [Trânsito instanciado](traffic-instancing.md) | R293 | Um lote por peça de modelo, vagas preenchidas por quadro, peças pequenas só de perto |
| [Sampler da sombra sem upload duplicado](shadow-sampler-uniform.md) | R293 | Cerca de 170 chamadas WebGL a menos por quadro |
| [Linhas de velocidade no quadro WebGL](speed-lines-webgl.md) | R293 | As linhas de anime desenhadas no WebGL, não num canvas por cima |
| [Oclusão do sol desligada à noite](sun-occlusion-night.md) | R293 | Sem leitura de volta da GPU quando não há sol |
| [Fumaça invisível descartada no vertex shader](smoke-vertex-discard.md) | R293 | Baforadas apagadas não chegam a gerar fragmentos |
| [HUD em camadas do compositor](hud-compositor-layers.md) | R293 | Ponteiros e contadores em camadas próprias, estilos escritos só quando mudam |
| [Um material por tipo de malha](material-per-mesh-kind.md) | R294 | Sem trocas de programa do three.js entre malhas comuns e instanciadas: de 12–52 para 10–39 reavaliações por quadro |
| [Pista desenhada por um só shader](moulded-track-shader.md) | R402 | Peças coloridas, emendas, luzes e listras saem das UVs da pista: três malhas por bloco em vez de sete, com 7 a 29 chamadas de desenho a menos |
| [Céu HDRI pintado por shader, um ladrilho por quadro](procedural-hdri-sky.md) | R404 | Panorama de 360° com nuvens volumétricas para o céu, a luz e os reflexos, pintado em 256 faixas, uma por quadro |
| [Luz por dentro do plástico, do gelo e da neve](subsurface-toon.md) | R405 | Espalhamento de luz somado à função de luz do material, sem textura nem passe novo |
| [PBR na pista e no cenário](pbr-surfaces.md) | R416 | Rugosidade, metal e reflexo do céu em cada superfície, com relevo calculado no shader e sem textura nova |
| [Verniz sobre a pintura](paint-clear-coat.md) | R420 | Camada polida em toda pintura, com reflexos nítidos calculados no shader, sem textura nem luz nova |
| [Carro desenhado em lotes](car-draw-batching.md) | R422 | As peças opacas de um carro em cerca de 20 chamadas, com cor, posição e acabamento de cada peça numa tabela na placa |
| [Luz volumétrica](volumetric-light.md) | R416 | Feixes de sol e brilho da lava na neblina: 20 passos em meia resolução, dois mapas de sombra e lâmpadas por conta exata |
| [Cor no tone mapping e bloom que não estoura](film-look-bloom.md) | R406, R407, R408 | Correção e gradação numa matriz no lugar da exposição, sem passe extra; brilho por mistura que não passa do branco |
| [Cenário em blocos com alcance](scenery-chunks.md) | anterior às specs; alcance pelo governador no R293 | Blocos de 300 m visíveis só perto, com o detalhe escondido antes |
| [Partículas em pools de capacidade fixa](particle-pools.md) | R10, R122, R123, R338 | Fumaça, faíscas, fogo, estilhaços, marcas de pneu e os efeitos dos destroços reaproveitados em anel |
| [Partículas calculadas na placa de vídeo](gpu-particles.md) | R426 | Neve, brasas, folhas e confete de cada pista: 3.200 partículas numa chamada, sem enviar nada por partícula |
| [Título sobre uma print](title-print-backdrop.md) | R341 | O fundo 2D da carga para quando a print opaca o cobre; sem os raios girando, o título roda mais rápido com a print do que sem ela |
| [Título em vídeo sem o 3D embaixo](title-video-cover.md) | R342 | O 3D não é desenhado enquanto a print e o vídeo cobrem o título: o vídeo passa de 0,22–0,49× a 1,00× no headless e o título a 60 FPS |

## Memória

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Memória dos carros](car-memory.md) | R413 | O corpo montado fica, a placa esvazia; rivais correm com os carros da garagem; canvases soltos depois do envio |
| [Liberar o que sai de uso](release-on-unload.md) | R120, R294 | Circuitos, carros e rivais descartados inteiros; o R294 fechou os vazamentos das `InstancedMesh` e da sombra do rival |
| [Modelo detalhado sob demanda](hires-on-demand.md) | R120, R411 | O detalhado só enquanto pode ser visto: a frota inteira nos menus, só os carros da corrida na pista |
| [Cache de materiais convertidos](toon-material-cache.md) | R120 | Uma conversão por material, esquecida quando o material sai |
| [Música em streaming por blocos](music-streaming.md) | R294, R425 | Blocos de 10 s em vez da música inteira: de cerca de 54 MB para 11–18 MB. Desde o R425 os blocos são sintetizados, não baixados |
| [Música dos menus solta fora dos menus](menu-music-release.md) | R347 | Um rádio de streaming só dos menus, montado sob demanda e solto 0,55 s depois do LET'S RACE: 0 blocos na corrida |
| [Gravações de motor só do carro atual](engine-audio-release.md) | R120, R294 | As outras gravações são soltas; reivindicações impedem o rival de soltar as do jogador |

## Áudio

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Pool de vozes](audio-voice-pool.md) | anterior às specs | Número máximo de sons simultâneos por grupo; um som novo com o pool cheio é descartado |
| [Sons e músicas sintetizados numa thread própria](runtime-synthesis.md) | R425 | Efeitos, vinhetas e músicas saem do código, sem arquivo; os blocos da música são iguais na amostra onde se encontram |
| [Música em streaming por blocos](music-streaming.md) | R294 | (também em Memória) |

## Carregamento

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Pré-carga e aquecimento](preload-and-warmup.md) | R196, R293, R299, R411, R412, R413 | Carregamento antes do título com imagens e carros prontos, e a largada inteira ensaiada, em 3D e no painel, durante o NOW LOADING |

## Qualidade de imagem

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Nitidez da qualidade ALTA](high-quality-sharpness.md) | R329, R330, R334 | Texturas dos carros refeitas da fonte (1024 px, LOD 256 px, WebP 95), filtro anisotrópico 16×, superamostragem de 1,25× e piso de 80% da tela no governador; custa FPS, medido |
| [Qualidade ULTRA](ultra-quality.md) | R335 | Buffer em 1,5×–2× da tela, MSAA 8×, sombra de 4096 px, governador parado, trânsito com mapas de 512 px e texturas do circuito em dobro; ~16 FPS contra ~39 da ALTA na GPU integrada, medido |

## Medição

| Técnica | Pedido | Em uma linha |
| --- | --- | --- |
| [Benchmark de 30 FPS](fps-benchmark.md) | R293 | Dez cenas fixas em todos os circuitos; falha abaixo de 30 FPS |
| [Medidor da GPU e censo de vazamentos](gpu-meter-leak-census.md) | R294 | Bytes por tipo pedidos ao WebGL e as geometrias esquecidas na GPU, pelo nome |
| [Sessão longa medida](long-session-soak.md) | R294 | Todos os circuitos várias vezes; a memória para de subir depois da primeira visita |
| [Medidor de desempenho que não pesa](perf-overlay-cheap.md) | R344 | OPTIONS › DEVELOPER: por quadro só dois números num anel; texto e gráfico 4×/s, a 0,43 ms cada |
| [Taxa de alocação por quadro](allocation-rate.md) | R294 | Quanto lixo uma corrida produz e quem produz; a coleta custa 0,1% da CPU |
