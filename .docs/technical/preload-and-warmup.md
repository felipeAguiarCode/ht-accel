# Pré-carregamento e aquecimento (abertura do jogo, NOW LOADING, ensaio da largada e garagem)

> **Área:** carregamento · **Pedido:** R196, R293, R299, R411, R412 e R413 (o aquecimento da garagem vem da seção "Garagem sem flicker" de `docs/verification.md`) · **Código:** `src/ui/bootScreen.ts`, `src/ui/warmMenus.ts`, `src/ui/loadingScreen.ts`, `src/ui/warmOverlays.ts`, `src/main.ts` (`startRace`, `rehearseStart`, `warmStage`), `src/renderer.ts` (`prepareGarage`, `prepareRace`, `primePrograms`, `rehearse`)

## O problema

- **Primeira vez de um shader 3D:** o primeiro uso de um programa espera tudo o que está na fila do driver. No meio da corrida, era um quadro de 80–280 ms por coisa nova.
- **Primeira vez de um efeito da interface:** o painel é HTML, e o navegador monta um programa de GPU para cada efeito (desfoque, texto com degradê, recorte, sombra). Montar leva menos de 1 ms. Depois o driver procura esse programa no cache dele, em disco, e a imagem fica parada até ele responder: de 70 ms a 58 s no HD desta máquina.
- **Uma cópia parada do painel não basta (R412).** O mesmo elemento pede programas diferentes parado, em movimento e ao lado de outros. Os ponteiros varrendo o mostrador e a etiqueta da música congelavam a contagem mesmo com cópias deles já desenhadas.
- **Primeiro quadro da corrida:** com a tela de carregamento por cima, o jogo não desenhava nenhum quadro de verdade. O céu, as sombras, o brilho do sol e as câmeras da abertura estreavam com a contagem andando.
- **Garagem:** montar um carro é um bloco único de 0,38 a 0,72 s, mais os programas e as texturas dele.
- **Caminho até os carros (R411).** Ter os carros prontos não bastava: 62 efeitos da interface estreavam entre o título e a largada, e um deles congelou a seleção de carro por 10 s.

## A técnica

- **Tela de carregamento que não pode ser pulada**, como nos jogos de corrida de PS2: ela fica até tudo estar pronto.
- **Aquecimento de shaders** (*shader warm-up*): usar cada programa uma vez antes de precisar dele.
- **Ensaio** (R412): em vez de listar o que aquecer, tocar a largada inteira escondida, com as peças de verdade. O que ela usar fica pronto.
- **Carros residentes** (R411): a frota do jogo é pequena, então os carros da garagem são preparados uma vez e ficam prontos até a corrida começar.

## Como está no jogo

**Abertura** (`src/ui/bootScreen.ts`, R411), antes do título:

- Está no próprio `index.html`, com o CSS à parte (`styles/boot.css`): aparece antes de o jogo carregar.
- A barra anda com o que ficou pronto: física, imagens dos menus (baixadas e decodificadas), carros e telas.
- **Carros:** os `BOOT.cars` = 5 primeiros juntos, a partir do carro salvo e dos vizinhos dele na lista. Depois os outros, um por vez, enquanto a abertura tiver menos de `BOOT.whole` = 28 s.
- **Telas** (`src/ui/warmMenus.ts`): o próprio menu percorre o caminho até a corrida, `flat` (título, MODE, ARCADE, pista e transmissão) enquanto os carros são montados e `showroom` (carro, variantes e pintura) depois. Em cada uma a seleção anda, o relógio SELECT TIME bate e a escolha pisca. Uma tela dura `hold` = 0,75 s de quadros desenhados e só acaba com `still` = 5 quadros seguidos abaixo de 70 ms, ou em 2,5 s.
- Durante o percurso o menu fica por cima da tela de carregamento com 0,2% de opacidade, inerte e mudo: nenhuma tecla chega nele e nada é salvo. Trocar de carro só vale para o palco, e `leaveBoot` devolve o carro do jogador e abre o título.
- Sai sozinha. Depois de `BOOT.limit` = 40 s, contados do começo, sai com o que houver, e um arquivo que falha não a prende.
- O carro que faltar é preparado com o jogador nos menus, só depois de `GARAGE_QUIET` = 900 ms sem nenhum comando.

**`prepareGarage`** (`src/renderer.ts`, R411), por carro: carrega, monta, pede todos os programas de uma vez (o driver compila em paralelo), espera ficarem prontos (`programsLinked`) e desenha uma vez num alvo de 1×1 (`drawOnce`), com as peças escondidas também. Os programas da sombra também são pedidos antes (`shadowCasters`): o motor 3D só os escolhe ao desenhar, e a grade recortada por textura do Celero GT prendeu a página por 31 s esperando o dela.

**NOW LOADING** (`src/ui/loadingScreen.ts`, R187, R196, R203):

- `LOADING.minimum` = 5,5 s na tela, no mínimo; `LOADING.fade` = 0,35 s. `LOADING_STEPS` = `circuit`, `car`, `shaders`, `sound`.
- Com tudo pronto, sai depois de `calmFrames` = 8 quadros seguidos abaixo de `calmFrame` = 45 ms, ou de `calmLimit` = 6 s sem eles (R412).
- Nenhuma tecla ou botão encerra a tela. Só o `?debug` tem `__rossoDebug.skipLoading()`, para testes.

**A ordem em `startRace`** (`src/main.ts`):

1. `showLoading` abre a tela, e `renderer.leaveGarage()` para o preparo da garagem.
2. Espera o circuito e monta o estado da corrida e o painel.
3. Liga `warmOverlays` (o ensaio do painel, abaixo).
4. Em paralelo: os modelos, `renderer.prepareRace` e `rehearseStart` (nesta ordem) e os sons.
5. Espera uma volta fluida do ensaio do painel (`rehearsed()`).
6. `loading.markReady()`.

**`prepareRace`** (`src/renderer.ts`):

1. `compileAsync` de toda a cena, e depois `programsLinked()`: `compileAsync` só espera a última variante de cada material, e as outras continuavam na fila.
2. `primePrograms()` (R293): usa cada programa da corrida uma vez.
   - Mostra toda malha, `Points`, `Sprite` e `Line` escondida (e os pais), e desliga o recorte por frustum.
   - Liga também os materiais desligados (`showMaterials`, R412): o brilho de freio de alguns carros apaga pelo material, e estreava quando um rival freava.
   - Não liga luzes escondidas: isso mudaria o número de luzes de todos os programas.
   - No passe de sombra, cada malha marca `depthMaterial.needsUpdate = true`, para cada peça pedir o próprio programa de profundidade.
   - Desenha a cena uma vez num alvo de 1×1 e devolve tudo como estava.
3. `quietShadowSamplers()` (veja `shadow-sampler-uniform.md`), o pós-processamento (`post.warm`) e `cardIdle()`, que espera a placa terminar sem prender a página.

**Ensaio da abertura em 3D** (`rehearseStart` + `renderer.rehearse`, R412): desenha a sequência de câmeras da largada a cada 0,4 s dela, o grid e o primeiro quadro da corrida, até dois giros seguidos sem quadro acima de 40 ms (no máximo 6 giros ou 15 s). Depois volta o relógio, as posições e as câmeras.

**Ensaio do painel** (`src/ui/warmOverlays.ts`, R412):

- O **painel verdadeiro** toca a largada do modo: luzes com o giro subindo por todas as faixas, ou os dígitos 3, 2, 1 e GO!, ou a volta lançada. Em seguida, o que os primeiros segundos trazem: etiqueta da música, checkpoint, troca de posição, placas dos rivais, vácuo, drift com a sequência de pontos e todas as placas de curva.
- Uma volta leva `WARM.round` = 2,9 s. Vale quando nenhum quadro dela passou de `WARM.smooth` = 70 ms, porque um quadro perdido pode levar um efeito junto. A espera é de no máximo `WARM.limit` = 8 s, e só na primeira corrida de cada tipo de largada em cada visita.
- Uma volta estragada pelo carregamento recomeça assim que o resto fica pronto (R413). Antes ela tocava até o fim, sem valer, e só então vinha a volta boa: até 2,9 s de espera à toa.
- Trabalha numa cópia do estado da corrida. `warmStage().restore()` devolve o painel ao começo, sem transição (`.rh-still`).
- Amostras à parte (`.warm-ghost`) cobrem o que só uma batida ou um drift pede: quatro letreiros de batida ao mesmo tempo, 11 tamanhos de desfoque, camadas esmaecidas, com sombra, inclinadas e recortadas, e formas e letras pintadas depois de uma sombra.
- **Sombra que enche a textura.** O navegador guarda cada sombra numa textura de 32, 64, 128… pixels, com 1 pixel de borda de cada lado, e usa outro programa quando ela fica cheia. Medido numa página vazia: acontece com formas de 30, 62 e 126 pixels, qualquer que seja o desfoque. Daí `WARM.fullShapes` = 30 e 62.
- Tudo fica **por cima** da tela de carregamento (`z-index: 61`) com `opacity: .002`, menos de meio nível de cor. De R299 a R411 ficava por baixo, e o navegador não desenha o que uma camada opaca cobre.

**Na tela de transmissão** (R413), a última antes da corrida, `host.prepare()` lê e decodifica as gravações do motor do jogador. O som não passa pela placa de vídeo, então não pode segurar a imagem.

- Com isso o som fica pronto até 0,5 s depois dos carros em 9 de 10 sessões. Sem isso, em 6 de 11 sessões ele atrasava de 1,7 a 23,5 s, lendo do disco.
- **O circuito não é adiantado ali.** Foi feito, medido e retirado: pedir os programas congelava a tela 3,5 s numa primeira visita (duas de duas rodadas com shaders inéditos), e só montar o cenário já estreava ali os efeitos de canvas das placas (157 e 235 ms). O NOW LOADING dura no mínimo 5,5 s de qualquer forma, e a montagem leva 0,2 s dele.

**Durante a corrida e na garagem:** `warmCar` continua preparando em fatias de `WARM_BUDGET_MS` = 3 ms por quadro o carro que ainda não estiver pronto. Na largada, `releaseHiRes` deixa na placa só o carro do jogador e os dos rivais (veja [Memória dos carros](car-memory.md)).

## Números

Medido no Windows 11, i7-13700, RTX 3060 e C: em HD mecânico, com Chrome headless de perfil novo, 1920 × 1080. Outra sessão usou a máquina em parte das medições, então os tempos de carregamento variam bastante entre rodadas; a contagem de estreias não.

**Troca de carro na garagem** (R411, `garage-wait`, 12 trocas):

| | Antes | Depois |
| --- | ---: | ---: |
| Primeiro carro | 3.455 ms | 9 ms |
| Mediana das trocas | 7.224 ms | 14 ms |
| Pior troca | 17.087 ms | 24 ms |
| Primeiro carro, shaders inéditos | 19.375 ms | 91 ms |
| Mediana, shaders inéditos | 2.778 ms | 14 ms |
| Pior troca, shaders inéditos | 26.475 ms | 21 ms |

**O preço, na abertura:** até o título, 6,3 a 6,5 s antes e 19,8 s depois, com a máquina livre. Com a máquina ocupada, 2,5 a 14,4 s antes e 20 a 55 s depois; o limite de 40 s, que contava só a partir da física, passou a contar do começo. Memória do JavaScript no título: 29 MB antes, 396 a 504 MB depois (12 carros). Durante a corrida, 237 MB.

**Depois de uma corrida** (R411) os carros eram soltos e montados de novo: primeiro carro em 16 ms, mediana de 516 ms e pior troca de 1.013 ms. O R413 acabou com essa remontagem: números em [Memória dos carros](car-memory.md).

**Do título à transmissão** (`menu-debuts`): sem o percurso das telas, 62 efeitos e 16 programas novos, com 23 quadros acima de 60 ms (até 10,3 s). Com o percurso e a frota inteira, 3 efeitos, 0 programas e 2 quadros de 150 ms, nenhum nas telas de carro.

**Contagem da largada, shaders inéditos** (R412, `start-stalls --fresh=true`), pior quadro:

| Modo | Antes | Depois |
| --- | ---: | ---: |
| `race` | 3.883 ms | 50 ms |
| `challenge` | 7.183 ms | 50 ms |

**Estreias na contagem** (`start-debuts`, versão nova): 0 efeitos e 0 programas nos quatro modos. Quadros acima de 60 ms: nenhum em `race` e `challenge`, um de 67 ms no `race4` e de um a três no `grid`, de 67 a 100 ms, no primeiro quarto de segundo, com a tela de carregamento ainda sumindo.

**Antes do R412:**

- **R293, shaders:** a primeira vez de cada programa no meio da corrida custava um quadro de 80–280 ms.
- **R299, nada aparece:** cada quadro do NOW LOADING com o aquecimento na página foi comparado com o mesmo quadro sem ele, com 0 pixels diferentes. Na posição mais antiga (1% de opacidade) havia até 3 níveis de diferença.

## Como verificar

- `node development/headless/run.mjs start-debuts --url=http://localhost:<porta>/?debug --game=race|race4|grid|challenge` (R412): o que estreia depois que a tela de carregamento sai. O certo é zero na contagem. A quantidade não depende de a máquina estar ocupada, ao contrário do tempo de um congelamento.
- `… start-stalls --game=race,race4,grid,challenge` (R412): os quadros longos da contagem e o que os segurou; `--fresh=true` torna cada shader inédito para o driver.
- `… loading --game=race` (R299, R412): os pixels que o ensaio muda na tela de carregamento (no máximo 1 nível).
- `… menu-debuts` (R411): o que estreia em cada tela, do título à transmissão, e os congelamentos de cada uma.
- `… garage-wait` (R411): tempo até cada carro aparecer na seleção.
- `__rossoDebug.boot()`: quando cada parte do carregamento inicial terminou.
- `__rossoDebug.rehearsal()`: giros e tempos dos dois ensaios. `__rossoDebug.garageCars()`: carros prontos.
- `__rossoDebug.firstUse()`: a primeira chamada arma; as seguintes listam os objetos que criaram um programa novo desde a anterior.
- `tests/r411-r412-warm-start.test.ts` e `tests/controls-art.test.ts`.

## Limites

- **O cache do driver é do sistema**, não do jogo. Num HD mecânico ocupado, o próprio carregamento pode demorar bem mais; o ensaio muda onde a espera acontece, não a faz sumir.
- **Tempo fixo:** a tela fica pelo menos 5,5 s, mesmo numa máquina que carrega tudo antes.
- **O que nasce bem depois da largada** (um efeito novo, um objeto tardio de um circuito) só é coberto se estiver no ensaio ou nas amostras. `start-debuts --after=30` acha esses casos.
- **Efeitos por disposição:** o navegador escolhe o programa conforme o que divide a mesma camada. Uma tela ou painel novo na largada pede uma nova rodada de `start-debuts`.
- **Memória:** os carros prontos ficam na memória enquanto o jogador está nos menus, e saem quando a corrida começa. Por isso a garagem volta a ter trocas de cerca de meio segundo logo depois de uma corrida, até os carros ficarem prontos de novo.
- **A abertura ficou mais longa:** cada carro é um bloco de cerca de meio segundo, e aqui a espera foi posta toda antes do título. `BOOT.whole` menor abre antes e devolve parte dela aos menus.
