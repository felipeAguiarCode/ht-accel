# Verificação

## Automática

- Compilação estática com esbuild e verificação estrita dos tipos TypeScript (`npm run typecheck`, `npm run build`).
- **Testes automatizados** (`npm test`), que cobrem:
  - Regras: câmbio, limitador, trocas, pontuação, colisões, desafios, checkpoints, chegada e fim do tempo. Os cinco trechos, o relógio de cada percurso e a classificação.
  - Pista: referencial (direita = forward × up), curvas, projeção mundo → pista e cenário no lugar.
  - Entrada: teclado (duas colunas), gamepad, toque, rampa de volante e redefinição de teclas.
  - Física com Rapier:
    - Direção na tela e troca de faixa.
    - Drift de freio, troca rápida Q → E e transferência de lado.
    - Saída do drift, guard rail a 350 km/h e CCD a 97 m/s.
    - Trânsito, determinismo e fuzz com 200 roteiros.
  - Trânsito: seed, reciclagem e mão dupla (contramão nas faixas da esquerda, near miss sem contar ultrapassagem, batida de frente).
  - Skills: corrente, ranks de estilo, HEAD-ON DODGE e WRONG WAY. O melhor stylish rank da corrida sobrevive à perda da corrente.
  - Garagem: 21 carros de sete montadoras, cada um com física própria, som de motor e os dois arquivos de modelo (detalhado e leve) em glTF binário. Nos quatro japoneses, os nós `rc_wheel_FL/FR/RL/RR` e o material `rc_paint` existem nos dois arquivos; o 911 e o táxi têm pintura fixa e os quatro nós de roda nos dois arquivos. Os títulos não repetem a palavra comum à marca e ao nome ("Miami Cab 78").
  - Circuitos: os três são contínuos e não se cruzam; a serra desce mais de 200 m com 2 faixas, Miami tem 4; `selectCircuit` troca trechos, extensão, perfil e faixas (e um id desconhecido volta à costa); o percurso livre tem 0 carros e o maior tempo; a serra não tem trânsito em nenhum percurso; a paleta de cores valida as escolhas.
  - Interpolação do passo fixo com taxas de quadro irregulares.
  - Velocidade, túneis e som (`tests/speed-effects.test.ts`): dois túneis por circuito, longe dos portais de checkpoint, da largada e da chegada; `tunnelAt` sobe na boca do túnel e chega a 1 lá dentro; o cenário fica fora dos túneis e do morro, mas o guard rail e os refletores ficam; o rastro das lanternas só aparece em velocidade muito alta com o acelerador no fundo, tem comprimento limitado e some ao frear; o tranco de troca de marcha vai para cima ao subir (maior na troca perfeita), para baixo ao reduzir, e assenta em menos de um segundo; o fisheye é sutil; Doppler, grave, whine e os parciais inarmônicos do guard rail; a resposta ao impulso do reverb de túnel tem reflexões iniciais, cauda que decai e é estéreo.
  - Carros (`tests/cars.test.ts`): 47 carros em 10 montadoras (14 Ferrari, com a Dino 246 GTS), rodas e pintura `rc_paint` nos modelos novos, o AE86 sem o letreiro de loja e com crédito a Lexyc16, um crédito por carro.
  - Duas rodas (`tests/twoWheel.test.ts`, `tests/twoWheel-physics.test.ts`): o modificador sozinho não faz nada; modificador + direção sobe em ~250 ms e trava o lado; soltar desce em ~200 ms; nada abaixo de 60 km/h, desce sozinho abaixo de 40; um minuto no ar sem perder equilíbrio; impactos leve, moderado e severo; ziguezague em velocidade máxima desestabiliza, de forma determinística; o drift tem prioridade; escalas de 70%/95%/90%/85%/85% e ângulo entre 35° e 45°. No Rapier: uma fresta de 1,8 m entre centros bate nas quatro rodas e passa limpa nas duas (largura 0,686 ↔ 0,98), mesma velocidade final em seis carros, freio entre 80% e 100% do normal, drift desce o carro, batida forte derruba, reinício volta ao normal.
  - HUD: câmbio em H de 4 a 7 marchas em todos os carros (`tests/gearbox.test.ts`) e a fila da skill chain, que empilha repetições e descarta as mais antigas (`tests/skillFeed.test.ts`).
  - Linhas de velocidade (`tests/speedLines.test.ts`) e inclinação da câmera no duas rodas (`tests/camera.test.ts`: 2°, 1° a mais em velocidade, 1° a mais instável, nunca acima de 4°, nada com a inclinação desligada).
- Verificação numérica da pista: 17,5 km. Raio mínimo de ~243 m (Passo del Sole) e ~260 m nas falésias. Rampa máxima de 6,7%.

## No navegador (Chrome headless com SwiftShader, 1280×720)

Fluxo completo dirigido por teclado via DevTools Protocol, sem erros no console:

- Título, licença, modo, **seleção de percurso com os quatro níveis** (diagrama animado das faixas, rota com os cinco trechos), carro, câmbio, setup, corrida, GOAL e resultado.
- Corrida no percurso **CONTROMANO** à noite:
  - 36 carros, 18 na contramão.
  - Faróis acesos nos carros que vêm de frente.
  - HEAD-ON DODGE ao passar raspando.
  - Batida ao entrar na contramão.
- Corrida no **DOPPIO SENSO** de dia, com a faixa central amarela dupla, e tela de resultado sem o HUD por trás.
- HUD com "STAGE 1/5" e "17,5 KM".
- **Seleção de carro** percorrendo os 15 carros, de dia: cada modelo aparece parado no showroom, em vista 3/4 levemente de frente e com o nariz para a câmera (a orientação de cada modelo novo foi conferida assim). Os logotipos das fabricantes aparecem nas placas dos cartões, sem nenhum erro 404.
- Corrida com a McLaren F1 LM no DOPPIO SENSO e tela de resultado com o **BEST STYLISH RANK** (SSS, via `__rossoDebug.finish(true, 6)`).

### Midnight Miami Drift (circuitos, montadoras, cores)

Duas rodadas pelo mesmo protocolo, sem erros no console:

- Tela de título com o logotipo próprio, a via expressa ao entardecer, S/N e relógio no canto, FREE PLAY e o aviso de marcas; as fontes Yuji Syuku e Shippori Mincho B1 carregadas.
- Seleção de circuito (costa, serra, Miami) com mapa e perfil de elevação; percurso livre na serra (diagrama de 2 faixas, 98 s); seleção de montadora (Toyota e Nissan com letreiro próprio); AE86 na roleta em arco.
- Troca de cor com ← → (ARANCIO salva em `rosso-car-colors`); Skyline R34 e 180SX em Miami.
- Corrida na serra à noite com o AE86 e corrida em Miami com o R34; rodas girando e dianteiras esterçando.
- Ajustes conferidos depois da primeira rodada: títulos em uma linha, barra de etapas cabendo com o SELECT TIME, nomes longos reduzidos, mapa da costa na horizontal, reflexo do showroom mais fraco e nenhum desafio de trânsito no percurso livre.

### Menus R4, capa de revista, onomatopeias, 911 e táxi

Quatro rodadas pelo mesmo protocolo (`?debug`), sem erros no console:

- Título com o duelo de drift em 3D (F40 contra AE86, com fumaça) atrás do logotipo; modo, circuito, percurso, montadora, carro, câmbio e setup no visual R4, com as dicas de botão do teclado.
- Seleção de montadora com as **sete** placas numa linha (letreiros de Toyota, Nissan, Porsche e Miami Cab inteiros) e garagem da seleção de carro: abas (troca para Lamborghini com E), ficha com nota e barras, fileira de cartões centrada no carro escolhido, troca de cor com ↑ ↓ e de carro com ← → (do 911 ao táxi, `car "miami-cab"`).
- 911 Carrera RS: pintura branca, verde e vermelha visível no showroom, na miniatura e na corrida; drift de freio a 46° com fumaça.
- Táxi: no primeiro teste o carro media 2,18 m de altura e saía do quadro no showroom. A carroceria foi baixada para 78% (rodas intactas, 1,78 m) e a câmera do showroom recua para carros altos; depois disso, carro inteiro no quadro e drift de 48° na corrida, com "MIAMI CAB 78" no HUD.
- Capa na chegada (`__rossoDebug.finish(true, 4)` logo depois de um drift): no primeiro teste a fumaça do drift e a fumaça encenada da pose cobriam a foto. Agora a fumaça do drift é apagada ao montar a pose e os puffs encenados rolam para longe da câmera, como fundo; capas 峠王 TOUGE-OH (911) e STREET ANGLE conferidas, com o carro nítido, seguidas do resultado.
- Onomatopeias via `__rossoDebug.sfx(kind, side)`: palavra em pincel que surge, treme e some, fora da caixa de missão.
- Fontes japonesas reduzidas de novo: os 252 caracteres japoneses usados em `src/` existem nos três subconjuntos (Yuji Syuku, Shippori Mincho B1, Dela Gothic One).

### Garagem sem flicker, foto do goal, onomatopeias verticais, HUD e menus sem números

Rodadas no Chrome headless (SwiftShader, `?debug`), sem erros no console; `npx tsc --noEmit`, `npm test` (99/99) e `npm run build` limpos:

- **Seleção de carro sem flicker:** a troca de carro não reinicia a cena nem pisca a versão leve. Os shaders, as texturas e a geometria dos carros vizinhos (±1 e ±2) são preparados em segundo plano, em fatias de 3 ms por quadro. No headless, o pior quadro da primeira visita a um carro caiu de 250–770 ms para cerca de 60–200 ms, e as revisitas ficam em 40–60 ms (o quadro mediano do SwiftShader já é de 40 ms; numa GPU real os números são bem menores). Corrigido também um erro do three.js r182 (`readPixels: PIXEL_PACK buffer should not be bound`, que deixava miniaturas em branco).
- **Foto do goal:** `__rossoDebug.finish(true, 5, true)` no meio de um drift. A foto mostra o carro exatamente como estava (ângulo, parede de fumaça, lanternas), de um ângulo sorteado a cada corrida; o ângulo nunca é bem de trás e a câmera fica dentro dos guard rails.
- **Onomatopeias** (`__rossoDebug.sfx(kind, side)`): palavra curta em coluna vertical, levemente inclinada, saindo de cima do pneu traseiro do lado escolhido e acompanhando o carro, com contorno de mangá e tremor. Nas câmeras de para-choque e capô, onde o carro fica oculto, o código põe a palavra num canto baixo do mesmo lado (não fotografado).
- **Título:** sem o texto verde no canto; INSERT A COIN centralizado e piscando (sequência de quadros conferida); Start toca a ficha caindo e marca CREDIT 01.
- **Menus:** modo, circuito, percurso, montadora, carro, câmbio e setup sem números de item; moldura âmbar pulsando no item escolhido. Na tela de câmbio, o cartão escolhido (erguido e com brilho) era cortado no topo pela animação de entrada; a área do recorte foi ampliada e o cartão aparece inteiro.
- **Setup:** TRANSMISSÃO (AT/MT) e FARÓIS; sem escolha de horário, e todos os circuitos rodam à noite.
- **HUD na corrida:** TIME (maior) e SCORE na fonte de sete segmentos da tela de resultado, sem o nome do carro sob o SCORE e com a caixa de missão um pouco mais baixa. O cartão de CHECKPOINT (`__rossoDebug.checkpoint(30)`) aparece pequeno à direita, abaixo do ranking, no lugar da seta da próxima curva.

### Memória, título só com o logotipo, onomatopeias na diagonal e batidas no guard rail

Rodada no Chrome headless (`?debug`), sem erros no console; `npm test` (101/101) e `npm run build` limpos:

- **Memória** (`getState().renderer.memory`): ao percorrer os 21 carros da garagem, os modelos detalhados carregados ficaram em no máximo 5 (o carro em exibição e os vizinhos), e geometrias e texturas na GPU estabilizaram (cerca de 730–810 e 220–315) em vez de crescer a cada carro. Ao começar a corrida, caíram para 1 modelo detalhado, 661 geometrias e 181 texturas.
- **Título:** só o logotipo sobre a estrada vazia à noite, sem os carros; o duelo de drift continua nas telas de licença, modo e opções.
- **Onomatopeias** (`__rossoDebug.sfx`): coluna levemente na diagonal, letras pequenas junto ao pneu e maiores no alto, inclinada para fora nos dois lados.
- **Guard rail:** `__rossoDebug.railHit(1.2)` e uma batida real (esterçando contra o trilho a 82 km/h) mostram o clarão em estrela, os fragmentos (na cor do carro, plástico preto e vidro), a poeira, as faíscas (214 ativas logo após a batida) e o pulso de luz no trilho; ao raspar, o jato de faíscas e a luz piscando no ponto de contato.

### Efeitos do drift progressivos, marcas de pneu estilo Initial D, onomatopeias no pneu e menus sem a tela de câmbio

Rodada no Chrome headless (`?debug`), sem erros no console; `npm test` (107/107, com `tests/drift-effects.test.ts` e `tests/skid-marks.test.ts` novos) e `npm run build` limpos:

- **Menus:** o fluxo vai de modo, circuito, percurso, montadora e carro direto ao **setup** (TRANSMISSÃO e FARÓIS); a tela só de câmbio saiu, e o SELECT TIME fica no carro e no setup.
- **Drift longo** (F40 em MT, 1ª marcha, 82 km/h, segurando o drift por 18 s; `getState().renderer.effects`): a fumaça começou rala (10 nuvens, `build` 0,03) e engrossou até `build` 1 em cerca de 5 s (290 nuvens). As faíscas surgiram em torno de 4,5 s (`heat` 0,15), as primeiras labaredas em cerca de 11 s (`heat` 0,47) e o fogo completo em cerca de 17 s (`heat` 0,95, 40 chamas e 80 faíscas). Depois do drift, o fogo foi diminuindo (`heat` 0,8 → 0). A luz do fogo foi suavizada e recuada para trás do para-choque: com ela no máximo, a traseira do carro saía estourada em rosa.
- **Marcas de pneu:** `effects.marks` conta as faixas na pista (110 com 1 s de drift, 1.700 com 18 s). A primeira versão não aparecia: os quads estavam com a face virada para baixo e eram descartados. Corrigida a ordem dos vértices (o teste novo verifica a normal). Com as partículas escondidas pelo gancho `__THREE_DEVTOOLS__` (só no teste), o duelo do título mostra duas faixas contínuas curvando atrás da F40. A borracha preta quase sumia no asfalto escuro da noite, por isso ganhou um brilho frio de lua em ângulo rasante; vista de cima continua preta. Na câmera de perseguição as marcas ficam logo abaixo da borda da tela, atrás das rodas traseiras.
- **Onomatopeias** (`__rossoDebug.sfx`): saem do pneu traseiro (a primeira letra sobre ele) e curvam para fora, dos dois lados.

### Carros realistas: Skyline R34, Silvia S13, táxi Crown Victoria, clássicos dos anos 80 e categoria POLICE

Rodada no Chrome headless, sem erros no console; `npx tsc --noEmit`, `npm test` (107/107; `tests/cars.test.ts` agora exige 31 carros, 8 categorias, 7 viaturas, os nós de roda e a pintura `rc_paint` dos clássicos, e nenhum 180SX) e `npm run build` limpos:

- **Seleção de montadora:** as oito placas numa linha, com a nova **POLICE** (fundo azul-marinho com faixa vermelha e azul de giroflex) e o texto da categoria.
- **Garagem, uma a uma** (o SELECT TIME de 20 s obrigou a dividir a volta em três partes): as sete viaturas, o táxi, o Silvia S13, o Skyline R34, a Testarossa, o 288 GTO e o Countach aparecem com o nome certo, de frente para o lado da pista e com as quatro rodas no lugar. A troca de cor funciona nos clássicos (ROSSO na Testarossa e no Countach); no táxi e nas viaturas a pintura fica travada em COR DE FÁBRICA.
- **Countach:** na primeira versão só apareciam rodas gigantes. A carroceria estava presa a ossos (*skinned mesh*) e o arquivo tinha sido gerado antes da etapa que congela a pose; refeito, nenhum GLB novo tem mais *skin* nem animação.
- **Táxi:** o oval com o nome de uma empresa de táxi real foi coberto pelo emblema próprio “MIAMI CAB”, que aparece legível nas portas.
- **Corrida:** com o táxi (5,39 m) e a Thunderbolt '96, a câmera enquadra o carro inteiro, as rodas giram e o drift de freio entra (cerca de 44° a 48° a 160 km/h) com fumaça.
- **Pinturas das viaturas** conferidas textura por textura: “POLICE”, números inventados, bandeira, selos ilegíveis e as marcas fictícias do autor; nenhum órgão policial real nem referência a outro jogo.

### Mais clássicos: 512 TR, Dino 246, Countach 5000 QV e Diablo SV

Rodada no Chrome headless, sem erros no console; `npx tsc --noEmit`, `npm test` (107/107; `tests/cars.test.ts` agora exige 35 carros, 12 Ferrari, 7 Lamborghini, os nós de roda e a pintura `rc_paint` dos clássicos novos e a pintura fixa da Diablo) e `npm run build` limpos:

- **Garagem:** 512 TR e Dino 246 entre os clássicos da Ferrari, Countach 5000 QV e Diablo SV entre os Lamborghini, cada um com o nome, o ano e a ficha certos, de frente e com as quatro rodas no lugar. A cor troca na 512 TR, na Dino e no Countach QV (ROSSO); na Diablo SV fica travada em COR DE FÁBRICA, com o amarelo e os grafismos SV do modelo.
- **Rodas traseiras:** na primeira versão da 512 TR e do Countach QV as rodas traseiras saíram giradas 14° a 21°; o ajuste de esterço agora só vale para as dianteiras e só quando o eixo é claro.
- **Corrida:** com a Diablo SV e a 512 TR a câmera enquadra o carro inteiro e o drift de freio entra (cerca de 41° a 42° a 145 km/h) com fumaça e marcas.
- **Busca de modelos:** a F50 (inclusive a F50 Spider), a 308 GTS, a 348 e a 360 Spider existem no Sketchfab com CC BY, mas só baixam com conta e não há cópia pública; a 550 Barchetta e a F50 de Alex.Ka. são NC/ND; uma Diablo SV mais detalhada do Objaverse foi recusada por ter nomes de peças do GTA.

### Dino 246 GTS (2026-12-03)

A spec 125 pede uma Ferrari spider clássica dos anos 60 a 90. Sem cópia livre disponível, a Dino 246 GTS (targa de 1972) foi derivada do modelo CC BY 4.0 da Dino 246. Rodada no Chrome headless, sem erros no console; `npx tsc --noEmit`, `npm test` (116/116) e `npm run build` limpos.

- **Garagem:** a Dino 246 GTS entre a Dino 246 e a 166 MM, em amarelo de fábrica, com ficha 1972 · V6 2.4 · 195 CV · SPIDER COM TETO TARGA; sem o teto (bancos à vista), vidros das portas abaixados, arco targa e vidro traseiro no lugar.
- **Corrida:** na câmera de perseguição, a cabine aberta entre o para-brisa e o arco; drift de freio a 132 km/h com 45° de ângulo, quatro rodas girando, sem batidas.

### Clássicos do Objaverse, túneis, efeitos de velocidade e áudio (2026-12-03)

Rodada no Chrome headless, sem erros no console; `npx tsc --noEmit`, `npm test` (116/116) e `npm run build` limpos.

- **Garagem:** a 166 MM Barchetta entre as Ferrari; as novas placas MAZDA e HONDA (com letreiro próprio) e as dez placas de montadora cabendo na tela; RX-7 FC e FD, S30, R32, S14, 180SX, Sileighty, 300ZX, NSX e 911 Turbo (930) de frente, com as quatro rodas no lugar e a cor trocando. O AE86 novo (Lexyc16) sem o letreiro da loja e com placas lisas. Na seleção de carro não aparecem mais as duas bolinhas de luz dos faróis.
- **Túneis:** com `__rossoDebug.teleport`, a costa (Galleria San Rocco a 260–310 km/h), a serra (Shirakaba Tunnel, portal com moldura de concreto e face de rocha com a silhueta do morro) e Miami (Bayfront Tunnel, faixa rosa e rail ciano): faixas de luz de sódio passando sobre o carro, poças de luz laranja, placa com nome e extensão, saída com o cenário de volta. O primeiro portal da serra era um retângulo chapado flutuando sobre o vale e foi refeito com a silhueta do morro.
- **Rastro das lanternas:** a 280–295 km/h com o acelerador no fundo, rastros vermelhos atrás das lanternas; o primeiro ajuste ficou forte demais (parecia um feixe até a câmera) e foi encurtado e atenuado (2,6 m, mais fino e menos intenso).
- **Áudio:** a profundidade do reverb sobe de 0 para 0,41 na boca do túnel e fica em 1 lá dentro (`__rossoCoast.audio().tunnel`); uma batida no guard rail dispara as vozes do impacto metálico e a raspada mantém o rangido, o chiado de faíscas e as pancadas dos postes. O som em si (timbre do turbo, flutter, whine, Doppler) precisa ser ouvido no navegador de destino.

### Duas rodas, câmbio em H, skill chain e linhas anime (2026-12-03)

Rodada no Chrome headless com `?debug` (`__rossoDebug.teleport`, `twoWheel()` e `twoWheelKnock(sev)`).

- **Duas rodas:** Shift esquerdo + ← e + →: o carro sobe do lado certo (rodas da direita no chão com →), a carroceria gira sobre as rodas apoiadas sem flutuar nem afundar e o aviso TWO-WHEEL DRIVING aparece no estilo do feed. O colisor vai de 0,98 para 0,686 m e volta ao soltar; uma batida no trânsito derruba o carro.
- **Câmbio em H:** amostrada quadro a quadro, a bolinha passa pelo neutro e atravessa para a coluna da marcha nova.
- **Skill chain:** entrada com soco, saída subindo e esmaecendo e repetições empilhadas. No primeiro teste o feed cobria o rótulo ÂNGULO; ele desceu para 196 px e a saída ficou mais curta.
- **Linhas de velocidade:** a 289 km/h, agulhas finas das bordas para o ponto de fuga, centro e carro livres.

## Ensaio recomendado no navegador de destino (GPU real)

1. Jogue o percurso **DOMENICA** com a 458 Italia em AT para conhecer os cinco trechos.
2. Teste o drift de freio e a troca rápida Q → E em MT, e uma transferência de lado.
3. Jogue o **CONTROMANO** e confira a contramão (HEAD-ON DODGE, WRONG WAY, batidas de frente).
4. Confira a noite nos três circuitos (lua, postes e faróis) e a troca de carro na garagem sem piscar.
5. Desça o **TSUKIMI TOUGE** com o AE86 no percurso livre: freie antes dos grampos e contorne de lado.
6. Rode **MIDNIGHT MIAMI** à noite e confira o néon, as pontes e o trânsito.
7. Ligue um controle Xbox e depois um DualSense: confira a mensagem de conexão, os glifos nos menus, LB/RB nas abas e o layout OutRun 2 na corrida (gatilhos, X/▢ sobe, B/○ reduz).
8. Termine uma corrida e confira a capa de revista antes do resultado.
9. Meça o FPS em qualidade ALTA e LEVE.
10. Segure um drift longo (cerca de 15 s, em velocidade) e confira a passagem suave de fumaça rala a cheia e de faíscas a labaredas e fogo; troque para a câmera ALTA e veja as marcas de pneu nas curvas.
11. Passe pela categoria POLICE e pelos clássicos (Dino 246, 288 GTO, Testarossa, 512 TR, os dois Countach e a Diablo SV) na garagem e numa corrida, e ouça o V8 americano do táxi e das viaturas.
12. Passe pelos túneis dos três circuitos acima de 250 km/h: luzes do teto em sequência, reverberação do motor, rastro das lanternas e fisheye; ouça o assobio e o flutter de um turbo (RX-7, 180SX) ao soltar o acelerador, o Doppler ao passar pelo trânsito e o whine em giro alto.
13. Raspe e bata no guard rail: o aço ressoa do lado do trilho e as pancadas dos postes aceleram com a velocidade. Faça uma troca perfeita e ouça o whoosh com o tranco de câmera.
14. No percurso ORA DI PUNTA, suba nas duas rodas (Shift esquerdo + direção, ou o analógico direito) e passe entre dois carros lado a lado; solte no meio de uma curva, provoque um drift inclinado e bata de leve para sentir os três níveis de impacto.
15. Com um controle com vibração, passe por VIBRAÇÃO Fraca, Média e Forte e confira batidas, trocas, drift, guard rail e o duas rodas; teste as câmeras CHASE W e CHASE FOV Y e a INCLINAÇÃO NAS CURVAS.

Trata-se de uma física arcade própria, inspirada nas entradas de drift, corridas por trechos e desafios do gênero. Não é a implementação original de OutRun e não replica sua física quadro a quadro.

## Gabinete arcade (R149–R158), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720, `?debug`), sem erros no console:

- Título com o logotipo: `PRESS ENTER TO INSERT A COIN` e `INSERT COIN`; Enter → moeda cai, `CREDIT 03`, `PRESS ENTER TO START`.
- Licença → modo → circuito → percurso → montadora → carro → setup: cada tela com barra superior, etapas, anel SELECT TIME e barra de créditos; decisão com clarão e persianas. START → corrida, `CREDIT 02`.
- HUD: placa TIME no alto ao centro; mapa quadrado 150×150 com cantos âmbar; câmbio da 458 (7 marchas) do mesmo tamanho, bolinhas menores.
- Câmera WANGAN (salva por id): carro centrado, mais alta e afastada que a OUTRUN, FOV estreito.
- Onomatopeia sem linhas brancas em volta; lista de manobras abaixo do medidor de ângulo.
- Pausa: abas, 14 placas cabendo na tela, quadro de ajuda; ←/→ mudam valores.
- Fim: foto → capa → faixa GOAL! → placar, estatísticas, selo do rank → barra CONTINUE? (fase `menu`).
- `npm test`: 139/139. `npx tsc --noEmit -p .`: ok.

## Menus em azul de gabinete (R160), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720, `?debug`), sem erros no console:

- Título, licença, modo, circuito, percurso, montadora, carro, setup, pausa e resultado na paleta nova: barra superior azul com selo vermelho, placas de gel azul, seleção em gel dourado, quadros de vidro com cantoneiras ciano, grade hexagonal, feixes, partículas e flare atrás.
- Confirmação: `document.getAnimations()` logo após o Enter mostra `cab-flash` (tela), `cab-decide` (item) e `cab-burst` (anel da moldura); depois `cab-shut-a/b`, e na abertura `cab-seam` e `cab-flare-line`. Quadro congelado a 70 ms: placa branca, anel e clarão visíveis.
- Persianas azuis com hexágonos e bordas ciano/dourada; mapa do circuito com grade e elevação em ciano.
- Carro: sem tom azul sobre o modelo, flare e partículas mais fracos.
- `npm test`: 139/139. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Rodas que giram, eurobeat, GPS e menus de fliperama de shopping (R161–R167), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720, `?debug`), sem erros no console:

- **Rodas (R161):** `getStats().wheels` mostra 4 rodas no jogador e no rival e as peças de roda do trânsito instanciado. O ângulo cresce com a distância percorrida, e os quadros seguidos mostram os aros girando no jogador, nos rivais e no trânsito. Um teste novo garante um nó por roda em todos os modelos (carro e LOD).
- **GPS (R164):** a caixa do mapa sem as cantoneiras douradas e com a aba `GPS`.
- **Eurobeat (R165):**
  - `audio().music` mostra a música tocando, a posição andando e a próxima já gerada no worker.
  - Aparece NOW PLAYING no início de cada música, e a pausa retoma do mesmo ponto.
  - `tests/eurobeat.test.ts`: pulsação da bateria, baixo em oitavas, notas no tom e render determinístico e normalizado.
- **Menus (R162/R166):** título, licença, modo, circuito, percurso, montadora, carro, setup, pausa e resultado no layout da referência:
  - cartão do piloto prateado com a classe em gradiente;
  - ficha do carro e placas cinza;
  - painel laranja de mangá com o carro em duotom;
  - título na barra escura com legenda em japonês;
  - SELECT TIME dourado;
  - faixa de instrução;
  - carrossel de cartões inclinados com moldura dourada e etiquetas vermelhas;
  - contador de fichas e `CREDIT(S): 03` no rodapé, guia de botões e logotipo à direita.

  O quadro de confirmação e as persianas continuam (`cab-decide`, `cab-burst`, `cab-flash`, `cab-shut-a/b`). START → corrida, `CREDIT(S): 02`. O resultado chega à fase `menu`.
- **Seleção de carro (R163):** a câmera recuou (×1,35) e foi recentralizada (`setViewOffset` −100/80). A F40 aparece inteira entre a ficha técnica e o painel de cores, abaixo das abas e acima da faixa de instrução.
- **Caixa de combo (R167):** medido no DOM durante um drift.
  - A leitura do ângulo termina em y = 192 e o nome da manobra começa em y = 208 (antes, 228).
  - `getComputedStyle(nome, '::before').content` = `none`, ou seja, sem a barrinha sob o nome.
  - A saída da linha anterior sobe só 10 px.
- `npm test`: 145/145. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Sons de motor nos menus, músicas prontas, título e setup como antes, rodapé sem fichas, showroom sem guard rails (R168–R173), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Aceleradas nos menus (R168):** na tela de modo, mover o cursor sobe `audio().voices` de 7 para 10: o tique, a camada do cursor e a voz da acelerada. As cinco `ui-rev-*.mp3` são baixadas e decodificadas (`loaded` 28, `failed` 0). Confirmar usa o corte mais cheio. A pausa não chama esses sons.
- **Músicas prontas (R169):**
  - O jogo baixa `assets/audio/music/eurobeat.json` e os MP3 das duas primeiras músicas. Não pede mais `eurobeat-worker.js`, que o build deixou de gerar.
  - Na corrida, `audio().music` = `{ playing: true, track: "NEON APEX", tracks: 4 }`.
  - No Chrome, o MP3 decodificado tem o comprimento exato do render (cabeçalho gapless), sem atraso no início, no loop ou no fim.
  - Teste novo em `tests/eurobeat.test.ts`: o manifesto bate com o compositor (ids, títulos, BPM, amostras, ponto de loop) e cada arquivo existe.
- **Título (R170):** véu azul, raios azuis, flare e poeira; HI-SCORE com rótulo ciano no alto à esquerda; PRESS ENTER TO INSERT A COIN branco com brilho azul; INSERT COIN no canto. Depois da ficha, PRESS ENTER TO START dourado e `CREDIT 03` em texto simples no canto.
- **Rodapé (R171):** modo, montadora, carro, setup, pausa e resultado sem caixa de fichas. Barra escura com o guia de botões à esquerda e o logotipo com `CREDIT 03` à direita (substitui o `CREDIT(S): 03` do R166). O piloto na pausa e no resultado é uma linha de texto. START → `CREDIT 02`.
- **Showroom (R172):** nas telas de montadora e de carro não aparecem guard rails, postes nem refletores (`RaceWorld.setGuardrails(false)` no plano de showroom). Na corrida e no fundo das outras telas eles voltam.
- **Setup (R173):** painel central com o véu azul-marinho, sem painéis laterais.
  - Circuito e percurso em dourado, com FERRARI F40 cromado.
  - Faixas TRANSMISSION e HEADLIGHTS com placas em gel azul; a escolhida fica dourada na faixa selecionada.
  - START vermelho, dourado com moldura branca quando selecionado.
  - Marca-d'água MACHINE SETUP.
- `npm test`: 146/146. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Circuito e percurso Wangan, ícone do ARCADE, rastro das lanternas, ficha no título, câmera WANGAN padrão, câmbio X/B, farol de largada, montadora sem carro (R174–R182), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Circuito e percurso (R174):** no estilo do setup. Sem painel de mangá nem cartões de piloto e carro.
  - Véu azul-marinho sobre o cenário e quadro central de vidro escuro com o nome cromado.
  - O mapa do circuito é azul e ciano (trechos alternando ciano e branco, marcadores amarelos, elevação azul). No percurso: diagrama das faixas, dados, texto e rota em azul.
  - Placas em gel azul na faixa azul; a escolhida fica dourada, com tinta escura.
- **Ícone do ARCADE (R175):** um volante em linha, como os outros modos, sem a miniatura do carro.
- **Rastro das lanternas (R176):**
  - A 150 km/h constantes não aparece; acelerando forte (5 m/s²) aparece com mais de 0,6 de força e até 5 m. Com o nitro passa de 8 m (no máximo 10 m) e fica mais forte.
  - Numa curva, a fita se curva junto, e ela some suave ao tirar o pé.
  - No navegador: largada perfeita e 5ª marcha a 185 km/h acelerando mostram fitas vermelhas; com `__rossoDebug.nitro()` a 230 km/h ficam mais longas, com núcleo quase branco e sem cobrir a tela (esmaecem perto da lente).
  - Teste novo em `tests/speed-effects.test.ts`.
- **Ficha no título (R177):** a primeira tecla qualquer (`k`) liga o áudio e toca a ficha: `audio().voices` vai de 0 para 3. Entram os créditos e o texto vira PRESS ENTER TO START; o toque seguinte toca a ficha de novo e começa. A gravação `ui/coin-drop.mp3` (Krokulator, CC0) é baixada e decodificada (`loaded` 29, `failed` 0).
- **Câmera padrão (R178):** num perfil novo, `getState().cameraMode` = 1 e `rosso-camera-id` = `wangan`. As OPÇÕES mostram CÂMERA WANGAN.
- **Câmbio no controle (R179):**
  - X sobe e B reduz por padrão; LB/RB e Y não trocam marcha.
  - As OPÇÕES e a página CONTROLES da pausa mostram `CONTROLE · SUBIR MARCHA X / □` e `CONTROLE · REDUZIR MARCHA B / ○`, e o guia do controle segue a escolha.
  - Testes em `tests/input.test.ts`: troca para RB com A ignorado, troca de lugar entre as marchas, START cancela e os rótulos.
- **Farol de largada (R180/R181):**
  - Lâmpadas apagadas e LAUNCH "ACELERE PARADO", depois vermelho (0,6 s), amarelo (1,75 s) e verde (2,9 s).
  - Segurando W o giro sobe de 1.100 para 6.680 rpm em 0,6 s, com a velocidade em 0. Ao soltar, cai 4.600 rpm/s. No fundo, bate no limitador.
  - Grau da largada: no fundo, WHEELSPIN (`launch` = `spin`, fumaça); pedal 0,6 na F40 dá PERFECT START (`perfect`, nitro de 1,47 s, chiado leve); giro baixo dá SLOW START (`bog`).
  - Acelerando parado, a carroceria treme e agacha e a câmera chega perto com zoom (o carro fica maior no quadro do que com o pé solto).
  - A pausa no farol funciona e volta no mesmo ponto.
  - Testes novos em `tests/game.test.ts`: giro livre sem mover o carro, limitador, faixas e arrancada perfeita mais forte que a lenta e a patinada.
- **Montadora sem carro, carro chegando (R182):**
  - Em MAKER SELECT a reta do showroom fica vazia.
  - Ao confirmar, o primeiro carro da montadora (F40 na Ferrari, Aventador SVJ na Lamborghini) entra pela esquerda, vindo de trás, encosta no enquadramento em 2 s e segue andando reto. Conferido em 16 quadros seguidos.
- `npm test`: 151/151. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## HUD mais limpo, rodapé sem logo, aviso do controle, conta-giros, tela NOW LOADING, árvore na Shirakaba, card flutuante, rastro natural, barra do trecho e Neon Highway (R183–R192), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console em nenhuma das execuções:

- **Stylish rank oculto (R183):** num perfil novo a corrida não mostra o rank de estilo (`.rh.no-style`). Na pausa, a linha **STYLISH RANK NA TELA** aparece com OCULTO; mudar para VISÍVEL volta a mostrá-lo e grava a escolha (desde o R194, na chave `rosso-hud-style-rank`). A corrente de skills e o rank no resultado continuam iguais.
- **Rodapé sem logo (R184):** MODE SELECT, CIRCUIT SELECT, COURSE SELECT e MACHINE SETUP mostram só o guia de botões e CREDIT 03 no rodapé; o logotipo fica só no título.
- **Aviso do controle (R185):** `__rossoDebug.padToast()` (o mesmo caminho do evento `gamepadconnected`) faz o aviso subir embaixo, no centro, com o controle em linhas, CONTROLE CONECTADO, o modelo e os botões; com um DualSense desconectando, o aviso fica vermelho. Achado no teste: o id "Xbox Wireless Controller … Vendor: 045e" (Xbox por Bluetooth) era lido como PlayStation (glifos ✕ ○ nos menus). `isSonyPadId` agora exclui ids da Microsoft; com o controle simulado os menus mostram A e B.
- **Conta-giros pequeno (R186):** o velocímetro grande (escala até 360 km/h na F40) com a velocidade digital e a marcha; no canto superior esquerdo, o conta-giros menor com a faixa vermelha a partir do giro máximo e a luz de troca acesa no SHIFT UP. O rótulo ×1000 r/min foi descido para não encostar no 0 e no 9, e o KM/H repetido saiu.
- **NOW LOADING (R187):**
  - Teclado: depois do START, `getState()` dá `loading` true, `loadingMode` keyboard e a barra sobe (0,14 em 0,5 s; 0,93 em 2,9 s). O teclado em miniatura acende ↑ X W, ↓ Z S, ← A → D, Shift dir./E, Ctrl dir./Q, C, Esc/P e Shift esq., com a legenda ao lado e a dica embaixo.
  - Controle: com um controle simulado (`navigator.getGamepads` trocado no teste e o START apertado com o D-pad e o A), `loadingMode` gamepad e o controle em linhas com as oito linhas-guia (RT, LT, analógico, X, B, Y, START, analógico direito).
  - A tela sai sozinha uns 6,5 s depois do START; Enter/A sai antes, depois de carregado. Em seguida o farol acende do vermelho.
- **Árvore na Shirakaba (R188):** de 4.180 a 4.520 m na Tsukimi Touge (Shirakaba Forest e a boca do Shirakaba Tunnel) não há árvore na pista nem dentro do túnel. Teste `tests/clearance.test.ts`: o campo de distância bate com a força bruta em todos os circuitos, nenhum pinheiro fica a menos de `PINE_ROAD_ROOM` da pista, e o método antigo tinha intrusões (101 pinheiros sobre a pista).
- **Card flutuante (R189):** em CIRCUIT SELECT e COURSE SELECT o quadro virou um card grande (980 × 300 px em 1280×720) com cantos arredondados, sombra e um leve flutuar. Ficaram só os desenhos (mapa e elevação; faixas com trânsito e o traçado da rota) e os dados. `.cab-board-text` e `.cab-stages` não existem mais dentro do card. As placas de baixo não mudaram. Achado no teste: a classe `cab-card` já era do cartão de licença e deixava os valores escuros; o card usa `cab-float-card`.
- **Rastro natural (R190):** antes, faixas largas e chapadas desciam até a câmera e sumiam no drift. Agora são riscos finos de núcleo e halo gaussianos (ShaderMaterial), afinando e apagando até a ponta, com o comprimento pela velocidade. Num drift a 190–210 km/h (ângulo de 44°) o risco continua visível, mais fraco. Teste novo: no drift a força fica em `driftShare` (0,45), abaixo da força acelerando, e sem o drift iria a 0.
- **Barra do trecho (R191):** só "0,04 KM PERCORRIDOS" e "FALTAM 17,46 KM", sem o texto e a contagem até o checkpoint.
- **Neon Highway (R192):** circuito novo, reto, com 6 faixas, 5 trechos e 5 percursos (zero, pouco, pouco na contramão, muito, muito na contramão). No COURSE SELECT, o diagrama das 6 faixas da contramão tem todos os carros vindo de frente e não tem faixa amarela. Na corrida, a ponte, o elevado, o túnel e a chegada foram capturados, com os desafios de velocidade, e os relógios foram calibrados na simulação. Ajustes dos testes antigos: o circuito ganhou um segundo túnel (CANYON COVER, de 2.760 a 3.070 m, com a passarela movida para 3.240 m), e o teste dos chevrons aceita zero chevrons num circuito reto.
- `npm test`: 163/163. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Perfect start, stylish oculto, luz da Neon Highway, NOW LOADING sem pular, brilho laminado e câmera de crash (R193–R199), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Perfect start (R193):**
  - A faixa PERFEITO do medidor LAUNCH é um trechinho estreito no meio (63% a 68% do giro máximo).
  - Com o giro segurado ali (`launchPedal(0.571)` na F40) sai **PERFECT START**, com `launchSpin` 0,56 (fumaça nas rodas traseiras, visível na captura) e `launchBoost` 1,7.
  - O ângulo da carroceria (`renderer.getStats().body.pitch`) chega a −5,4° (frente para cima: 4,1° da levantada mais o agachamento) em 0,65 s e volta a −1° em 1,3 s. Numa largada boa fica em −0,9°, só o agachamento.
  - Teste novo em `tests/game.test.ts`: a janela tem no máximo 0,06 de largura e fica no meio da faixa boa; só a perfeita levanta a frente, solta fumaça (≥ 0,5) e empurra mais; o perfil sobe em 0,2 s e assenta no fim.
- **Stylish rank (R194):**
  - Num perfil novo, `.rh-style` fica com `hidden` e `display: none`; com `rosso-hud-style-rank` = 1 volta a aparecer.
  - A linha STYLISH RANK NA TELA está nas OPÇÕES do menu principal e na pausa.
  - O build agora põe `?v=<hash>` no `game.js` e em todas as folhas de estilo do `dist/index.html`, para o navegador não misturar um script novo com um CSS antigo.
- **Neon Highway (R195/R198):**
  - Capturas em 700, 1.240, 3.000, 4.500, 7.400 e 9.100 m, antes e depois.
  - As janelas deixaram de ser quadrados creme estourados: têm intensidade variada, e letreiros, outdoors e LEDs brilham sem virar manchas.
  - A pista inteira recebe luz colorida dos prédios (bordas mais fortes, faixas do meio mais fracas), as fachadas ficaram mais claras e a névoa de cidade mais acesa.
  - Os outros circuitos não mudam: `cityLight` só existe no tema da highway, `uVary` vale 0 por padrão e a poça dos postes continua em 0,42.
- **NOW LOADING (R196):**
  - Com Enter, Espaço e Esc apertados sem parar desde o START, a tela durou 5,9–6,0 s, nunca menos que o mínimo de 5,5 s.
  - A lista no rodapé terminou com PISTA, CARRO, GRÁFICOS e SOM marcados, e o farol acendeu em seguida.
- **Brilho laminado (R197):** numa sequência de capturas do MACHINE SETUP, a lâmina de luz aparece cruzando a linha selecionada num quadro e some nos seguintes. O `::after` da linha tem `animation-name: cab-laminate` e `mix-blend-mode: screen`.
- **Câmera de crash (R199):**
  - Batida real: `__rossoDebug.rearEnd(240)` põe o carro 14 m atrás de um carro do trânsito, na mesma faixa. A colisão veio 283 ms depois e disparou o crash (`crashState`: 2,2 s, carro 0).
  - As capturas mostram as faixas pretas, o flash, CRASH! e os dois carros de um ângulo lateral baixo, com os pedaços voando em câmera lenta. Depois, a câmera de perseguição e o HUD voltam.
  - Achado no teste: na física, o `state.speed` já vem reduzido pelo contato antes do `collide()`. A velocidade da batida agora vem da velocidade de antes do passo.
  - Com `rearEnd(165)` há colisão normal e nenhum crash.
  - Testes novos em `tests/camera.test.ts`: os ângulos sorteados nunca caem no cone atrás do carro e cobrem pelo menos 7 dos 8 setores; o evento de colisão leva a velocidade de antes da batida.
- `npm test`: 166/166. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Medidor de cada carro, no estilo das máquinas de rodovia (R200), 2026-12-03

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Um medidor por carro:** onze carros em corrida (`__rossoDebug.restart(id)`, `teleport` a 220 km/h). Cada um mostrou o seu estilo e as suas escalas:

  | Carro | Estilo | Velocímetro | Conta-giros |
  | --- | --- | --- | --- |
  | F40 | clássico italiano, aro cromado | até 360 | até 10 |
  | 458 | conta-giros amarelo | até 360 | até 10 |
  | Silvia S13 | mostrador branco, leitura escura | até 320 | até 9 |
  | Aventador | digital, arco verde na cor do carro | até 400 | até 10 |
  | Supra | esportivo japonês 90, arco laranja | até 360 | até 8 |
  | Countach | luz verde, números quadrados | até 320 | até 9 |
  | F1 LM | mostrador prata | até 400 | até 9 |
  | 911 | cinco relógios | até 320 | até 9 |
  | Crown Vic | V8 americano | até 320 | até 7 |
  | AE86 | japonês clássico | até 320 | até 9 |
  | 570S | TFT laranja | até 360 | até 10 |

- **Autoteste na largada:** com o farol acendendo, os dois ponteiros da F40 chegaram ao fim da escala (+135°) em 0,59 s e voltaram ao zero em cerca de 1,2 s. Depois o conta-giros assentou na marcha lenta.
- **Troca de marcha:** subindo de 1ª para 2ª a 7.100 r/min, o giro caiu para 4.807. O ponteiro desceu de +51° até −11°, passando um pouco do alvo de −5°, e assentou: o quique do ponteiro.
- **Limitador:** a 458 em 4ª no corte (9.000 r/min) teve o ponteiro oscilando entre 101° e 107° (8.680–9.000 r/min) durante todo o tempo no corte.
- **MEDIDOR:**
  - Nas OPÇÕES do menu principal, a linha MEDIDOR (logo abaixo de STYLISH RANK NA TELA) trocou para CORRIDA e gravou `rosso-meter` = `race`. Voltando para DO CARRO, gravou `car`.
  - Na PAUSA, trocar para CORRIDA redesenhou o painel na hora: mostrador branco, faixas âmbar e vermelha, ponteiro vermelho.
- **Achado no teste:** o conta-giros pequeno tinha `opacity: .92` no elemento inteiro, então um feixe de luz do cenário atravessava o mostrador e parecia um segundo ponteiro. Ele agora é opaco, com fundo mais denso e desfoque atrás.
- Testes novos em `tests/meters.test.ts`:
  - todo carro tem o seu medidor, em pelo menos 8 estilos;
  - o velocímetro termina entre 12 e 60 km/h acima da velocidade final;
  - o conta-giros vai pelo menos 500 r/min além do corte, com o vermelho dentro da escala;
  - o ponteiro do conta-giros passa do alvo entre 2% e 25% e assenta, e o do velocímetro é mais lento;
  - os batentes seguram os ponteiros;
  - a varredura passa de 95% e volta;
  - o limitador fica entre o corte e 320 r/min abaixo.
- `npm test`: 171/171. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Velocímetro chega na outra ponta e para no corte de cada marcha (R201), 2026-12-04

Referências: nos carros reais e nos painéis do Forza, o velocímetro mostra a velocidade real. Em cada marcha, no corte, a velocidade para de subir; o fim da escala só é alcançado na velocidade final. Nos carros japoneses com velocímetro até 180 km/h, o ponteiro fica no fim (*maxed*) depois disso.

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Corte em cada marcha:** a F40 em 2ª com o acelerador no fundo chegou a 132 km/h e 7.750 r/min.
  - A velocidade ficou em 132,0 o tempo todo no corte.
  - O ponteiro do velocímetro parou em −23,7° (estável a 0,1°), enquanto o do conta-giros tremulava entre 69,5° e 72,4°.
- **Velocidade final:** o ponteiro chegou no fim da escala (marca a +135°, pino a +141,75°) em todos os carros testados:

  | Carro | Velocidade | Escala | Ponteiro |
  | --- | --- | --- | --- |
  | F40 | 323,9 km/h | até 320 | +137,6° |
  | 458 | 324,8 km/h | até 320 | +138,6° |
  | 166 MM | 269,8 km/h | até 260 | no pino |
  | Silvia S13 | 297,8 km/h | até 280 | no pino |
  | Aventador | 349,8 km/h | até 340 | no pino |
  | F1 LM | 353,3 km/h | até 340 | no pino |
  | Crown Vic | 293,8 km/h | até 280 | no pino |
  | 812 | 339,8 km/h | até 340 | +134,4° (na última marca) |

  - Os números das escalas terminam na última marca: 0, 40 … 320 na F40; 20, 60 … 260 na 166 MM; 20, 60 … 340 no Aventador.
- **Simulação de todos os 47 carros com o mesmo modelo de velocidade do jogo:** todos alcançam exatamente a velocidade final, no corte da última marcha. Antes do R201, o ponteiro parava entre 84% e 90% da escala, que terminava acima da velocidade final.
- Testes novos em `tests/meters.test.ts`:
  - em todas as marchas abaixo da última, a velocidade nunca passa do limite da marcha; no corte, o ponteiro fica parado (variação < 0,05 km/h) e longe do fim;
  - em todos os carros, na velocidade final, o ponteiro chega na última marca e nunca passa do pino.
- `npm test`: 173/173. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Gritos no drift longo (R202), 2026-12-04

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- **Aparência:** com `__rossoDebug.driftCall`, as capturas mostram:
  - **NO LIFT!** em cromado dourado com contorno preto, a faixa de luz e a aba âmbar アクセル全開!;
  - **FULL SLIDE!** no cromado azul, com a aba azul フルスライド!.
  - A palavra some no fim da animação.
- **Caminho real:** em drifts longos de verdade (toque no freio, volante segurado), com a câmera cinematográfica:
  - um drift de 8,2 s teve uma palavra (FULL SLIDE!);
  - um drift de cerca de 55 s teve exatamente duas (DON'T STOP!, ALL THE WAY!), separadas por mais de 11 s, e depois mais nenhuma.
  - Todas apareceram do lado de dentro do drift, com o carro do lado de fora do quadro.
- **Achado no teste:**
  - nas primeiras capturas, a palavra do lado direito encostava na placa da próxima curva e as frases longas saíam pela borda;
  - a palavra agora fica a 26%/74% da largura e a 52% da altura, em tamanho proporcional à tela;
  - UNSTOPPABLE!, a mais larga, ocupou x 65–608 à esquerda e 674–1224 à direita, dentro da tela, sem cobrir o carro, os medidores, o cartão da missão nem a corrente de skills.
- **Fontes:** os subconjuntos japoneses (Dela Gothic One, Yuji Syuku, Shippori Mincho B1) foram regerados com `scripts/prepare-assets.mjs`, porque as novas linhas em japonês tinham kanji e kana que faltavam. A conferência dos glifos não acusou nenhuma falta, e `fonts.css` e os créditos não mudaram.
- Testes novos em `tests/driftCall.test.ts`:
  - drifts de até 3,1 s nunca mostram nada;
  - em 300 drifts de 9 s, alguns têm palavra e outros não, nunca mais de duas;
  - numa corrida de doze drifts longos, as palavras ficam a pelo menos 11 s uma da outra, sem repetir;
  - as frases fortes só aparecem a partir de 7 s;
  - toda palavra tem a sua linha em japonês;
  - uma corrida nova zera o silêncio.
- `npm test`: 177/177. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## NOW LOADING sem a lista de etapas (R203), 2026-12-04

Roteiro headless (Chrome por CDP, 1280×720), sem erros no console:

- A tela NOW LOADING não tem mais a lista PISTA / CARRO / GRÁFICOS / SOM: não há `.ld-steps` nem `[data-step]` no DOM. O rodapé mostra só a barra e a porcentagem; o texto do rodapé no meio do carregamento era "48%".
- Na captura aparecem o título, o circuito e o carro, o guia do teclado, a dica e a barra.
- **Continua sem poder pular:** com Enter e Espaço apertados sem parar, a tela durou 5,9 s, acima do mínimo de 5,5 s. As etapas de pré-carregamento continuam movendo a barra e sendo esperadas antes da largada.
- `npm test`: 177/177. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## SP BATTLE e RACE BATTLE (R204–R211), 2026-12-04

Roteiros headless (Chrome por CDP, 1280×720, `?debug`), sem erros no console:

- **Menus:**
  - ARCADE MODE abre com três cartões.
  - SP BATTLE → circuito → percurso → montadora → carro → RIVAL SELECT. O carrossel mostra rosto, miniatura do carro, nível e carimbo WIN; a ficha mostra piloto, carro, habilidade, SP, estilo, status e frase.
  - No setup do duelo, DIFICULDADE e DISTÂNCIA têm cada uma três opções numa linha, e o START cabe no quadro.
  - O resumo do topo mostra "SP BATTLE VS <apelido>".
- **NOW LOADING:** o teclado acende o H e a lista ganha "PISCAR FAROL (DESAFIO) · H". A dica do duelo explica o desafio. No controle aparece o RB, ou o LB quando o RB troca marcha (teste em `tests/controls-art.test.ts`).
- **Tela VS:** carros frente a frente e inteiros no quadro, com placas, faixa e VS. Conferida em quatro circuitos:
  - Costa Rossa e Neon Highway;
  - Tsukimi Touge: a câmera fica dentro do guard rail estreito e os carros se afastam dela;
  - Midnight Miami: as fachadas estouravam e agora não estouram, porque só as lanternas fazem bloom na VS.
- **Desafio:**
  - cruzeiro com "PISQUE O FAROL · H / RB" a 6–70 m do rival;
  - piscada → pisca-alerta âmbar → corte CHALLENGE ACCEPTED com os dois rostos → 3-2-1 no contador → duelo.
- **HUD:**
  - barras laranja e verde com rostos e contador em 7 segmentos com ▲/▼;
  - REMAIN DISTANCE;
  - seta R com a distância e, quando o rival fica atrás, seta na borda;
  - ponto do rival no minimapa;
  - na RACE BATTLE, o cabo de guerra puxa para o lado de quem lidera (jogador 68 m à frente → marcador em −0,45, do lado laranja).
- **Vácuo:** no duelo o rival chegou a 0,75 de vácuo e o jogador a 0,49.
- **Rival à noite no touge (Black Rotor):** em drift em 260 de 300 amostras, multiplicador até ×5, fumaça 18, faíscas 9, fogo 6 e 2.168 marcas de pneu, com o rastro das lanternas visível nas capturas.
- **Drift da IA na Costa, hora do rush** (medição no Rapier, 3 seeds × 60 s): 0,38 a 0,65 drift por km conforme o rival. A IA faz drift em quase toda curva com o corredor livre; as outras ficaram de fora pelo trânsito.
- **Fim:**
  - derrota por SP zero: ficha com os números alinhados;
  - vitória por distância: splash, capa com a manchete 紙提灯撃破 / PAPER LANTERN GOES DOWN e ficha;
  - WIN gravado em `rosso-battle-wins`;
  - OUTRO RIVAL volta ao RIVAL SELECT com o carimbo, e o crédito foi gasto;
  - REVANCHE abre o NOW LOADING do mesmo duelo.
- **Achados corrigidos no teste:**
  - a miniatura do carro sumia nos cartões de rival (faltava o CSS);
  - o setup do duelo empurrava o START para baixo do rodapé;
  - a VS cortava o carro do rival e, com a câmera afastada demais, ficava atrás do muro;
  - a barra do rival saía branca com carros brancos (agora é sempre verde);
  - o cabo de guerra puxava para o lado errado;
  - as linhas de contatos, drift e tempo da ficha saíam desalinhadas;
  - as tarjas verticais da capa usavam negrito sintético, que embolava os kanji.
- `npm test`: 219/219. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Largada lado a lado, chegada do rival e largada ProStreet nos duelos (R212), 2026-12-03

Substitui o desafio do farol de R204/R210: não há mais PISQUE O FAROL, pisca-alerta, corte CHALLENGE ACCEPTED nem contagem em movimento. O H voltou a ligar e desligar os faróis em todos os modos, e o NOW LOADING não lista mais a piscada.

Roteiros headless (Chrome por CDP, 1280×720, `?debug`), sem erros no console:

- **Grade:** depois da tela VS, os dois ficam parados na mesma distância. O jogador vai na faixa +2,05 e o rival na −2,05, à esquerda na câmera de perseguição e fora de trás dos medidores. A fase da sessão é `grid`, e nada se move com o acelerador.
- **Chegada (Costa Rossa à noite, MOON PASS):**
  - De 0 a 1,2 s, aproximação de frente pela beira da pista, de ~103 m atrás a 165 km/h.
  - De 1,2 a 2,95 s, câmera ao lado na freada de lado, com fumaça, marcas de pneu e chiado.
  - Close de três quartos na parada, exatamente na faixa e na linha, com velocidade 0.
  - O farol do rival pisca e a licença entra à direita: rosto, NAME · 氏名, CALL SIGN · 通り名 com katakana, MACHINE · 愛車 "TOYOTA SUPRA RZ 324 KM/H", classe A, frase e "COSTA ROSSA · INVICTO".
  - A tarja de cinema e "ENTER · PULAR" aparecem a partir de 0,8 s.
- **Pular:** um ENTER aos 0,3 s não pula. Aos 1,4 s pula direto para o semáforo, e o cartão some.
- **Semáforo:** HUD de volta, o semáforo do CHALLENGE e o medidor LAUNCH. O rival acelera em pulsos no vermelho e segura o giro escolhido (4.224 rpm com o giro fixado em 0,655 pelo debug).
  - No verde, os dois fazem a largada: jogador PERFECT com `launchPedal(0.575)` e rival PERFECT, com fumaça nos dois e o aviso "RIVAL: LARGADA PERFEITA!".
  - A fase vira `duel`, com início na linha.
  - Depois de 4 s: rival a 183 km/h em 4ª, jogador a 179 km/h.
- **RACE BATTLE (PAPER LANTERN, câmbio manual, DIFÍCIL):** chegada pulada. A largada do rival saiu pelo nível (giro 0,70, GOOD) e a do jogador sem acelerar saiu SLOW START.
- **CHALLENGE:** igual a antes, com NOW LOADING, semáforo, LAUNCH e corrida, sem HUD de duelo.
- **Correção encontrada:**
  - O renderer chamava `setQuality` dos efeitos do rival a cada quadro, e isso matava todas as partículas: a fumaça, as faíscas e o fogo do rival (e do carro do fundo do menu) duravam um quadro.
  - Agora só uma troca real de qualidade limpa os pools (teste em `tests/drift-effects.test.ts`).
  - Com isso, a fumaça do rival em drift fica como a do jogador.
- **Correção encontrada:** os rivais de câmbio manual nunca trocavam de marcha, porque a IA não pede troca. Agora o carro com regras `ai` troca sozinho (teste no duelo completo de `tests/duel.test.ts`, com PAPER LANTERN em 3ª ou mais depois de 7 s).
- **Testes:** grade (`gridLanes`), chegada (`arrivalPose`: começa `ARRIVAL_FROM` atrás, para na linha e na faixa, ângulo de 0,4 a 0,7 rad, espelhada), largada do rival (taxa de PERFECT C < B < A < S < X; C 12–32%, S 40–62%), pedal no semáforo (giro no verde a menos de 1% do escolhido) e sessão (nada se move na grade, `go()` abre o duelo na linha). `npm test`: 222 testes passando.

## Expressões e humor dos rivais, elenco das folhas do dono e tela VS intimista (R213, R214), 2026-12-03

**Recorte:** `scripts/crop-rival-sheets.py` processa as 26 folhas de `source-assets/rivals`, ao todo 342 retratos de 256 px (8,2 MB em `dist/assets/faces/<id>/`) mais as cópias numeradas em `source-assets/rivals/<Nome>/`.
- Leva cerca de 60 s.
- A cor de fundo de cada folha é detectada à parte (a de MERCANT MAN II é diferente das outras). O fundo só sai quando está ligado a pixels de fundo puro, para que os rosas de dentro do desenho não sumam (orelhas do capacete da UNKNOWN GIRL, hibisco).
- AGENT NITRO II tem colunas desiguais, com limites explícitos e enquadramento pelo alto.
- Na folha do MAFUNI, o letreiro de loja da porta e do boné foi apagado.
- Os mosaicos de conferência das 26 folhas foram revisados um a um.

**Elenco:** 23 rivais (C5, B6, A6, S6), mais dois mascarados liberados depois dos 23 e o chefe depois dos dois.
- Os ids antigos migram, e os saves de WIN continuam valendo.
- Ficaram de fora estas combinações: AE86, 180SX, Sileighty ou FC branco para o MAFUNI; 930 preto; Supra laranja.

**Fonte:** subset da Dela Gothic One regenerado. Os 323 caracteres CJK do código estão todos no arquivo (conferido com fontTools).

Roteiros headless e mudos (Chrome por CDP com `--mute-audio`, 1280×720, `?debug`), sem erros no console:

- **Ordem do fluxo:** NOW LOADING → `arrival` → `versus` → `countdown`. `battleSkipArrival()` leva à tela VS e `battleSkipVersus()` ao semáforo.
- **Tela VS (Costa Rossa à noite, ROYAL CLOWN):**
  - A câmera fica logo atrás dos dois carros parados na linha, com as duas traseiras inteiras e a estrada entre elas.
  - Faixa "コスタ・ロッサ／ラッシュアワー／SPバトル／夜 | COSTA ROSSA · ORA DI PUNTA · SP BATTLE · 6 KM · NORMAL" e VS cromado no centro.
  - Placas: DRIVER ドライバー / TESTE / FERRARI F40 / C · 324 KM/H e RIVAL ライバル LV A / ROYAL CLOWN / FERRARI 512 TR / NERO VALOIS / ロイヤル・クラウン.
  - O rosto do rival passa de smirk a signature (2,0 s) e depois a scoff (3,9 s; a folha não tem smug, então entra o mais próximo).
- **Correção encontrada:** o rival parou à esquerda do jogador, mas a placa dele ficava à direita, embaixo do carro errado. Agora a placa segue o lado em que o rival parou (`rivalSide`), e o brilho do V e do S e o filete da faixa também invertem. A câmera estava perto e baixa demais, cortando os carros nas bordas: agora fica 6,4 m atrás, a 1,32 m de altura, com FOV 48.
- **Caixa do rival no duelo:** à direita, logo abaixo da barra verde, com rosto de 128 px, katakana, apelido, nome, carro e humor.
  - No semáforo: 平常 CALM, azul.
  - Largada perfeita do rival: cue `launch-perfect`.
  - Lado a lado: 接戦 CLOSE FIGHT, laranja.
  - 220 m na frente: `far-ahead`, rindo, e 余裕 DOMINANT, dourado.
  - Ultrapassado: `passed`, susto e depois `passed+`.
  - Atrás: 劣勢 BEHIND, vermelho, pulsando.
  - SP do rival em 12: `sp-low` e 崖っぷち ON THE BRINK.
  - Derrota: 敗北 DEFEATED, com o rosto defeated.
  - Em ~25 s de duelo apareceram 11 expressões diferentes e 7 humores.
- **Correção encontrada:**
  - O segundo tempo de uma reação (o susto e depois a raiva) podia ser cortado por um gatilho fraco no exato quadro em que o primeiro tempo acabava. Agora o fim da reação é tratado antes dos gatilhos, e o segundo tempo mantém a prioridade do primeiro.
  - O "muito na frente / muito atrás" perdia a vez quando chegava junto com uma ultrapassagem. Agora espera a reação mais forte acabar.
- **CHALLENGE:** igual a antes, com TIME, missão, STAGE e SCORE, sem HUD de duelo nem tela VS.
- **Testes:** `tests/mood.test.ts` (7):
  - fallbacks de expressão;
  - todo rival com a sua pasta e os arquivos existentes;
  - humores por gap, SP, fim e resultado;
  - expressividade em 90 s: ≥ 30 trocas, ≥ 8 rostos, nunca mais de 7 s parado, com a mesma semente gerando a mesma sequência;
  - reações à largada, à ultrapassagem, às batidas e ao contato com culpa;
  - drift e exibição, duas rodas, caçada, muito na frente, erro e muito atrás depois de ser ultrapassado;
  - uma folha sem uma expressão nunca a mostra.

  Mais o teste de elenco em `tests/battle.test.ts`. `npm test`: 229/229. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.


## Gritos do duelo, carro por personagem e dificuldades de todos os tipos (R216–R218), 2026-12-03

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`.

- **RIVAL SELECT:**
  - MERCANT MAN: LV D, CARRO Ferrari 166 MM Barchetta, DIFICULDADE com medidor de um segmento verde e o número 4, SP 70, ESTILO GRIP グリップ.
  - NASH RASH: LV B, CARRO Miami Cab 2001, DIFICULDADE 37, SP 90, ESTILO FECHA A PORTA ブロック.
  - AKIRA AKIMOTO: LV S, CARRO Ferrari F40, DIFICULDADE 90, SP 140, ESTILO CIRÚRGICO 精密.
  - O medidor, o número e o estilo cabem em uma linha da ficha.
- **Carros novos no duelo:** o táxi do NASH RASH e a barchetta do MERCANT MAN chegam na cena de chegada, param na linha e aparecem na tela VS.
- **Correção encontrada:** a fumaça da derrapada de chegada ainda cobria a tela VS. Agora os efeitos do jogador e do rival são zerados no primeiro quadro da VS, e os dois carros aparecem limpos.
- **Gritos do duelo** (mesma vista dos gritos de drift, variante `duel`, no alto da tela):
  - TAKE THE LEAD! / トップ奪取!: dourado, entrando pela esquerda.
  - RIVAL AHEAD! / ライバル先行!: vermelho, entrando pela direita.
  - FINAL STRETCH! / ラストスパート!: azul, no centro.
  - RIVAL SP LOW!: dourado. SP LOW!: vermelho.
  - Natural, com `setGap`: TAKE THE LEAD! quando o jogador passou à frente.
  - Resultado real, com o SP do rival zerado (`sp(1, 0)`): YOU WIN! / 勝利! grande, dourado, no centro.
  - A antiga linha de aviso centralizada (`bh-callout`) não existe mais.
- **CHALLENGE:** igual a antes; os gritos de drift continuam com as cores de sempre (normal dourado, forte azul).
- **Testes:**
  - `tests/calls.test.ts` (5): palavras de todos os momentos no estilo dos gritos de drift, cores e lados; um por vez, por prioridade, com intervalo, descarte dos velhos e recarga por momento; o resultado furando a fila; lado a lado, o rival encostando, abrir e ficar 150 m; escolha de frase com semente e sem repetir; a linha antiga removida.
  - `tests/battle.test.ts`: elenco D 4, C 4, B 5, A 5, S 5, um carro por rival, sem carro de polícia, com as combinações proibidas fora; dificuldade subindo pela ordem, dentro da faixa de cada nível, no máximo 6 pontos de um para o outro, do 4 ao 100; todos os sete estilos usados e pelo menos quatro por nível; habilidade monotônica pela dificuldade e alterada pelo estilo; SP em ordem; largada do LARGADOR bem mais precisa.
  - `tests/ai.test.ts`: ordem dos níveis com o D.

  `npm test`: 235/235. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Caixa do rival sem rostinhos, humor por contato, corte de rosto, movimentos do retrato, efeitos de anime, VS desenhado com os carros chegando, GO! e AE86 do Taichi (R219–R227), 2026-12-03

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`. Os quadros das animações CSS foram congelados em tempos exatos pela Web Animations API (`getAnimations` + `currentTime`), e a rolagem dos carros foi lida pelo relógio do jogo (`battleState().versus`).

- **HUD do duelo (R219, R225):** nenhum rostinho nas barras (`.bh-top .face-box`: 0). A caixa do rival começa em 86 px e a barra de SP dele termina em 75 px, então ela não cobre mais a barra. A caixa da próxima curva fica em 248 px, embaixo da caixa do rival.
- **Humor por contato (R221)**, por `battleMood`:
  - Primeiro toque com culpa do jogador (culpa do rival 0,1): `got-hit`, retrato tremendo (`shake`), marca de surpresa e FURIOUS 激怒.
  - Segundo toque logo depois: `got-hit-again`, tremida forte (`shake-hard`), a veia de raiva, raiva 1,4, ainda FURIOUS.
  - Batida do rival no rail: susto (`scare`), "!!" e SHAKEN 動揺.
  - O rival bate no jogador (culpa 0,9): `rammed`, gingado (`swagger`) e TAUNTING 挑発.
  - Ultrapassado: tranco (`jolt`).
- **Troca de rosto em corte (R222) e movimentos (R224):** congelados a 90 e 200 ms, o rosto novo entra de lado com o brilho varrendo o retrato enquanto o antigo sai; susto a 110 ms com o retrato crescido; vitória com triunfo, brilho e WINNER 勝利.
- **Tela VS (R220):**
  - Os dois carros entram juntos por trás, lado a lado, com as luzes de freio acesas, e param nas posições de hoje em 2,1 s. Depois, o rival acelera parado duas vezes.
  - Congelado em 0,45 s, 0,85 s, 1,1 s, 1,3 s e 2,2 s: contorno do V, contorno do S, o corte, o cromo enchendo e o VS completo.
- **GO! (R227):** congelado em 120, 330, 700 e 1.150 ms, no duelo e no CHALLENGE. É uma palavra dourada, opaca e nítida no meio da tela, com raios e estouro de luz. O grito RIVAL PERFECT START! espera o GO! sair.
- **AE86 do Taichi (R223):** na chegada e na VS, aparece um Sprinter Trueno cinza-chumbo (#565b64), escuro de verdade sobre a saia preta.
- **Correções encontradas no teste:**
  - **Carros fora da tela na VS:** começavam 26 m atrás, então ficavam fora de quadro na maior parte da entrada. Agora começam 14 m e 15 m atrás.
  - **AE86 parecia o panda:** o primeiro cinza (#9a9ca2) parecia branco sobre a saia preta e lembrava o panda proibido. Trocado pelo cinza-chumbo.
  - **Faixa de brilho do VS antes da hora:** aparecia antes da animação atrasada começar. Agora fica invisível até lá.
  - **GO! coberto:** o grito de largada do rival cobria o GO! e agora espera.
  - **GO! borrado e apagado:** a animação de filtro borrava a palavra no hold, e o texto com gradiente em CSS (`background-clip: text`) ficava fosco e translúcido. A palavra virou um texto SVG com gradiente dourado, sem filtro animado.
  - **Aceleradas dos menus fora do índice:** `prepare-assets.mjs` reescreveu `audio-index.json` e `audio-assets.md` ao preparar a voz, e as cinco aceleradas dos menus saíram. `scripts/make-menu-revs.mjs` foi rodado de novo, e as cinco voltaram ao índice, à lista de áudio e aos créditos.
- **CHALLENGE:** igual a antes, a não ser pelo GO! no verde, que é o mesmo semáforo.
- **Testes:**
  - `tests/mood-contact.test.ts` (5):
    - raiva por contato, FURIOUS e esfriamento;
    - toque leve, batida dele → TAUNTING, batida dele no rail → SHAKEN com susto e choque, raspando porta com porta;
    - um movimento por momento, com id novo a cada vez;
    - efeitos de anime só em algumas expressões, espaçados e sem repetir;
    - HUD sem rostinhos, caixa abaixo da barra, caixa da curva abaixo dela, CSS do corte e de cada movimento.
  - `tests/versus-go.test.ts` (3):
    - Taichi no AE86, sem o branco e preto, um AE86 só e nenhum para a MAFUNI;
    - os carros chegando juntos com frenagem constante e parando antes do fim da VS, mais o traço do VS em SVG;
    - o GO! em SVG, a animação, a voz CC0 no manifesto, no índice e nos créditos, tocada com eco.
  - `tests/calls.test.ts`: `hold` segura os gritos.

  `npm test`: 244/244. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Falas dos rivais: entrada com a licença, deboche na batida, celular, resultado e personalidade (R228–R233), 2026-12-03

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`.

- **Entrada (R228):**
  - TROUBLE & DOUBLE: a caixa de diálogo entrou embaixo à esquerda (51–611 px), sem encostar na licença (702–1242 px). Mostrou a aba com nome e katakana e a frase "KAI: Dois contra um não é covardia. JIN: É estratégia!" sendo escrita e depois completa, com o ▼ piscando.
  - A cena passou a durar 6,9 s em vez de 6,6 s, para a frase ser lida.
  - NAMELESS LEADER: a frase longa coube em duas linhas, e a cena terminou sozinha e seguiu para a VS.
- **Corte da batida (R229):**
  - Forçado: o corte entrou deslizando com o brilho e o rosto grande rindo, com "KAI: Nota dez pra batida! JIN: Nota zero pra pilotagem!".
  - Natural: o jogador bateu dirigindo sem volante, e o motor de falas pôs o deboche sozinho ("KAI: Hahaha! JIN: HAHAHA! KAI: Olha isso, mano!"). Uma segunda batida dentro dos 15 s não gerou outro corte.
  - Com a BADDIE ANNIE, o corte natural mostrou o rosto de óculos rindo e "Isso foi tão feio que meu esmalte trincou de vergonha. 💅".
- **Celular (R230):**
  - Tocando aos 0,5 s (ícone vibrando), "digitando…" aos 1,4 s, o primeiro balão e o segundo "digitando…" aos 3,1 s, e os dois balões com horário aos 5,3 s.
  - A caixa da próxima curva passou de opacidade 1 para 0 durante as mensagens, com `data-phone`, e voltou a 1 quando o celular saiu.
  - As falas da dupla aparecem com os nomes coloridos (KAI laranja, JIN azul).
- **Gatilhos (R231):**
  - O NAMELESS LEADER largou perfeito e mandou "A noite me obedece." sozinho, aos 4 s.
  - Com a BADDIE ANNIE 300 m à frente, saiu "Bye bye 💅" sozinho, aos 10,1 s.
  - **Correção encontrada:** com o jogador batendo, o humor dela virava TAUNTING e escondia o DOMINANT, então a mensagem de domínio não saía. Agora o domínio conta também pela distância (150 m ou mais à frente).
  - Uma conversa aleatória ("chat") saiu aos 21 s.
- **Resultado (R232):**
  - Derrota: o rosto da dupla rindo, com "KAI: Boa tentativa! JIN: Mas encrenca em dobro sempre vence.".
  - Vitória (depois da capa): o NAMELESS LEADER em cinza, com "...Então é você. A última luz da estrada agora é sua. Cuide bem dela.".
- **Console:** nenhum erro nas três rodadas.
- **Testes:** `tests/rival-talk.test.ts` (6).
  - 26 rivais com falas próprias e os mínimos: 6 de entrada, 6 de deboche, 2 de domínio, 2 de largada, 3 de conversa, 2 de quem está atrás e 3 de cada resultado. Nenhuma fala repetida, tamanhos que cabem nas caixas, nenhum nome dos jogos de referência e nenhuma entrada copiada de outro rival. Pelo menos 12 rivais mandam mais de um balão seguido.
  - O sorteio tem semente e não repete a última fala, nem na revanche.
  - O deboche de batida respeita a força mínima, o atraso, o intervalo, o limite e a espera durante a câmera de batida.
  - O celular cobre a largada, o domínio (uma vez por fase, de novo depois de sair dele, e pela distância mesmo em TAUNTING), a conversa aleatória e as falas de quem está atrás, sempre uma mensagem de cada vez, com intervalo e limite, esperando o corte. Nada antes da largada nem depois do resultado.
  - A linha do tempo dos balões e a ligação com a cena de chegada, o HUD, o resultado e os sons.

  `npm test`: 250/250. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Efeitos na caixa do rival, mais situações, provocação ao volante e SMS 3D com telefone na entrada (R234–R239), 2026-12-03

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`.

- **Entrada (R238, R239):**
  - O telefone começou a tocar aos 4,38 s da chegada (licença aos 3,55 s + 0,8 s), vibrando, com as ondas.
  - A mensagem pousou aos 5,64 s, numa caixa de SMS inclinada em 3D, com espessura, sombra e brilho, acima da licença.
  - Geometria em 1920×1080: SMS em x 744–1189 e y 286–386; licença em x 702–1242 e y 400–635. Os centros ficaram em 966 e 972, e a SMS termina 14 px acima da licença.
  - A cena terminou sozinha depois de lida (fim por volta de 8,8–9,0 s) e seguiu para a VS.
  - O celular do duelo usa o mesmo ícone minimalista, vibrando e tocando antes do "digitando…".
- **Efeitos na caixa (R234):** cada efeito foi congelado no meio da animação e conferido na tela:
  - impacto na batida dele no rail;
  - raio na sua largada perfeita;
  - fantasma com as duas cópias do rosto na largada perfeita dele;
  - linhas de velocidade na reta final;
  - retícula na sua batida;
  - brilho quando ele ultrapassa;
  - sombra no SP baixo;
  - rachadura na batida forte, depois falha de sinal com tontura.
  - Ambiente: batimento no ON THE BRINK, aura vermelha com chamas no FURIOUS e aura roxa com faíscas ao se exibir.
  - **Correção encontrada:** a sua batida (prioridade 6) às vezes não mostrava a retícula, porque um brilho de menos de 0,6 s antes a segurava. Agora as reações de evento (largada, batida, contato, SP baixo) sempre mostram o efeito. Na segunda rodada, os sete efeitos bateram com a reação.
- **Situações novas (R235):** a batida forte (tremor e depois tontura), o respawn (tontura com falha de sinal), a retomada da ponta (tremor forte com raio), a exibição (TAUNTING) e o fim dela.
- **Provocação ao volante (R236, R237):**
  - Duelo real na Costa contra o ROYAL CLOWN (regra RACE, que começa com 60 m): ele abriu vantagem e fez uma serpente de drift com fumaça visível a 107 m, depois duas vezes duas rodas, sem bater em nada.
  - Antes de ajustar, ele não se exibia no navegador: exigir estrada livre de 30 m atrás a 4 s à frente era rígido demais com o trânsito. Agora cada número confere o espaço na própria faixa, e o critério de reta passou a valer em 54% da estrada, contra 10,8% antes.
  - A serpente parava depois de um drift só. Com o balanço maior (2 m) e cada drift mais curto (1–1,5 s), ela vira de 3 a 6 vezes na reta.
- **Console:** nenhum erro.
- **Testes:**
  - `tests/rival-show.test.ts` (10):
    - perfis por rival e o limiar com histerese;
    - serpente no Rapier (MISS BRAH), comparada com o AGENT WHEEL, que nunca se exibe;
    - duas rodas (BADDIE ANNIE) e alternância (ROYAL CLOWN);
    - limites: tempo, fim do duelo e trânsito;
    - batidas diferenciadas e as situações novas;
    - a exibição na caixa, os efeitos e o ambiente no CSS e na ligação;
    - a mensagem da entrada.
  - `tests/mood.test.ts` e `tests/mood-contact.test.ts` atualizados para os novos movimentos.

  `npm test`: 260/260. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Celular dos rivais: repertório grande por gatilho, conversa ao vivo, variações e entrada em vários balões (R240–R243), 2026-12-03

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720.

- **Repertório (R240, R242):** 2.329 mensagens de celular, de 84 a 95 por rival, em 12 gatilhos, mais 81 entradas em dois ou três balões. Uma amostra sorteada saiu no tom pedido, por exemplo:
  - "Corda bamba sobre quatro rodas! Quer dizer, duas! HAHAHA" (ROYAL CLOWN se exibindo);
  - "Quem colocou esse guard-rail aí? Ele não tava aí ontem 🙄" (ROSE RIVALZ depois de bater);
  - "Encoste em mim de novo e eu fecho todas as faixas." (AGENT WHEEL quando o jogador bate nele).
- **Duelo natural (MISS BRAH, regra RACE):** a distância foi trocada a cada 16 s para a ponta mudar de mão. Em 150 s saíram sozinhas oito mensagens de gatilhos diferentes:
  - domínio ("faltam 15,7 km e eu já tô escolhendo a roupa da comemoração", com a distância restante preenchida);
  - três ultrapassagens dele, cada uma com uma frase diferente;
  - duas conversas;
  - a exibição ("140 m?" / "dá pra desenhar um S no asfalto com fumaça", com a vantagem preenchida);
  - ser passado ("eu deixei" / "sério, deixei vc passar pra ficar mais emocionante").
- **Conversa ao vivo (R241):**
  - TROUBLE & DOUBLE, mensagem de três balões: "digitando…" e balão aos 0,2 s e 1,7 s, pausa de 1,1 s, "digitando…" de novo até 4,4 s, pausa e o terceiro. Nenhum balão apareceu de imediato.
  - Quatro balões forçados: no quarto "digitando…" o mais antigo saiu por cima e ficaram três na tela.
- **Entrada em vários balões (R243):** três balões forçados com `rivalIntro`:
  - os topos subiram de 299 para 225/293 e depois para 166/234/312, e o mais antigo recuou e ficou encaixado sob o segundo;
  - a base da conversa ficou entre 386 e 398 px, sempre acima da licença (400 px), e centrada nela (968 contra 972);
  - o "digitando…" aparece embaixo antes de cada novo balão.
- **Console:** nenhum erro.
- **Testes:**
  - `tests/rival-phone-lines.test.ts`:
    - mínimos de cada rival por gatilho (os dois que nunca se exibem dispensados do `show`);
    - sem repetição dentro do gatilho nem balão longo repetido entre gatilhos;
    - tamanho de até 80 caracteres no celular e 110 na entrada;
    - tokens só onde fazem sentido e nada dos jogos, apps e marcas de referência;
    - versões e tokens em todos;
    - duas ou mais entradas em vários balões em quase todos.
  - `tests/rival-phone.test.ts`:
    - cada gatilho com a mensagem certa depois do tempo de reação;
    - prioridade, notícia velha descartada, recarga, uma mensagem por vez e limite por duelo;
    - tokens preenchidos e versões variando;
    - memória das recentes, também na revanche;
    - a linha do tempo da conversa e a da entrada;
    - a ligação no `main.ts`, na interface e no som.
  - `tests/rival-talk.test.ts` e `tests/rival-show.test.ts` atualizados.

  `npm test`: 268/268. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Percursos do downhill refinados (R244), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720. A descida inteira foi fotografada em 21 pontos e as curvas fechadas e o lago em mais 8, com teleporte.

- **Percursos:** MOONLIGHT PRACTICE, FIRST DESCENT, TOUGE ATTACK, NIGHT DOWNHILL e GENKAI DOWNHILL no menu, com SENTIDO DESCIDA e trânsito ZERO. Os relógios, já com a escala da serra:

  | Percurso | Início | Bônus |
  | --- | --- | --- |
  | MOONLIGHT PRACTICE | 98 s | 86 s |
  | FIRST DESCENT | 85 s | 74 s |
  | TOUGE ATTACK | 80 s | 68 s |
  | NIGHT DOWNHILL | 74 s | 63 s |
  | GENKAI DOWNHILL | 69 s | 58 s |

- **Trechos:**
  - concreto projetado e susuki no cume;
  - grade de concreto nos cortes dos grampos, com a placa ヘアピン numerada sob o aviso;
  - bétulas de tronco branco na floresta;
  - muro baixo, casas, taboas e lago no fim.
- **Curvas fechadas:** os espelhos de curva estão virados para o piloto (face convexa com aro laranja) e os holofotes iluminam o asfalto do grampo. O marco 月見峠 aparece no estacionamento do cume.
- **Tela azul-clara:** em 4.800 m, 7.800 m e 7.980 m a tela toda ficava azul-clara. A causa era um NaN que o bloom espalhava pela imagem, vindo de duas fontes:
  - colunas achatadas da parede e da sarjeta, com normal nula: agora têm largura mínima e só geram triângulos onde a parede existe;
  - a taboa baixada, que vem sem normais: o carregador calcula as normais que faltam e aponta para cima qualquer normal nula.

  Depois da correção, os três pontos aparecem normais.
- **Desempenho:** no pior trecho de 300 m da floresta há 41 bétulas (1.704 triângulos cada, cerca de 70 mil instanciados). Os modelos ficam no grupo de detalhe, que se esconde antes do trecho. As peças geradas por código somam no máximo 7.200 triângulos por trecho.
- **Console:** nenhum erro.
- **Testes** (`tests/touge.test.ts`):
  - cinco nomes próprios e diferentes dos padrões, DESCIDA/ZERO, nada de trânsito ou "cinco trechos" nos textos, relógio apertando a cada nível, e a costa com os percursos de sempre;
  - um visual por trecho e os cinco grampos dentro do Hairpin Alley;
  - o corte sobe no lado da montanha e a beira cai no lado do vale, com os cortes mais altos nos grampos e os mais baixos no lago;
  - todos os trechos montados no Node: nenhuma placa, poste, espelho, poste de neve, seta ou refletor sobre o asfalto; bétulas, bordos, susuki, capim, taboas, píer e barcos sobrevivem ao filtro da pista, as bétulas ficam na floresta, e árvores e capim pisam no chão desenhado.

  `npm test`: 272/272. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## MAFUNI no AE86 (R245), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720. O duelo foi aberto com `__rossoDebug.battle({ rival: 'mafuni', rule: 'sp', difficulty: 'normal' })`.

- **Chegada:** o AE86 azul do MAFUNI chegou ao lado do jogador, com a licença "TOYOTA SPRINTER TRUENO…".
- **Tela VS:** "MACHINE TOYOTA SPRINTER TRUENO GT-APEX" na placa do rival, e o AE86 azul rolando até a vaga.
- **Duelo:** a caixa do rival mostra o carro novo, e o SP correu normalmente (fase `duel`, gap de 43 m depois de 5 s).
- **Cor:** azul (#1f4fbf) sobre a saia preta do modelo, sem o branco e preto panda e sem letreiro de loja. O TAICHI SUZUKI segue no AE86 cinza-chumbo.
- **Console:** nenhum erro.
- **Testes:**
  - `tests/versus-go.test.ts`: os dois AE86 do elenco, as cores de cada um, nenhuma pintura panda, e as falas do MAFUNI sem FC nem motor rotativo, falando do 86;
  - `tests/battle.test.ts`: um carro por rival fora os dois AE86.

  `npm test`: 272/272. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## MX-5 Miata NA e RX-7 FD de rua; Deora II sem modelo livre (R246), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720.

- **Duelo SP BATTLE com cada carro novo** (`__rossoDebug.battle({ rival: 'agent-nitro', rule: 'race', difficulty: 'normal', car })`):
  - chegada e tela VS com "MAZDA MX-5 MIATA (NA)" e "MAZDA RX-7 STREET (FD3S)";
  - largada com o pedal de launch e 3,5 s de aceleração com curva à esquerda;
  - estado depois: MX-5 a 145 km/h em 3ª e RX-7 de rua a 167 km/h em 3ª;
  - `renderer.wheels`: 4 rodas no jogador e 4 no rival, ângulo das rodas avançando.
- **Vitrine da montadora MAZDA (4 CARS)** e CAR SELECT com FC, FD, FD de rua e MX-5:
  - o FD de rua aparece preto (#17191d) nas rodas raiadas prata, com vidros escuros e sem letras no pneu;
  - o MX-5 aparece vermelho, conversível com a capota abaixada e os faróis escamoteáveis fechados;
  - ficha de cada um com ano, linha e notas.
- **Miniatura do FD de rua:** na primeira captura saiu só com as rodas, porque a versão leve tinha gastado o orçamento nas rodas e no cromado e a carroceria ficou com buracos. Ela foi refeita com as rodas e o cromado simplificados antes (`sloppyWheels`, `sloppyMats`): a carroceria tem 3.468 triângulos e o total é 11.029. A miniatura passou a mostrar o carro inteiro. O pneu e o aro cobrem a mesma área da roda nas duas versões (38/62 contra 36/64).
- **Console:** nenhum erro.
- **Testes** (`tests/cars.test.ts`): 49 carros, quatro Mazda na ordem FC, FD, FD de rua, MX-5 (garagem e créditos), artistas Lexyc16 e wallon, CC BY 4.0, carro do jogador entre 40 e 90 mil triângulos, versão leve abaixo de 12 mil triângulos e 120 KB, notas de licença, dirigibilidade própria, pintura livre, motores `rotary` e `i4`, MX-5 o Mazda mais lento e curto, FD de rua mais rápido que o FD de série, e a remoção das letras do pneu registrada na nota.

  `npm test`: 273/273. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.
- **Deora II:** sem modelo realista com licença aceita para baixar sem conta. A busca está em `docs/assets.md`, seção "Deora II, RX-7 and MX-5".

## MAFUNI de AE86 branco, seta R, duelos mais longos, barra de SP fina, celular sem círculo e cor em pilha (R247–R252), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`. O duelo foi aberto com `__rossoDebug.battle({ rival: 'mafuni', rule: 'sp', difficulty: 'normal' })`, em 1280×720 e em 1920×1080.

- **R247:** o AE86 do MAFUNI aparece branco na chegada (com a licença) e na tela VS.
- **R250, barra de SP:** duas barras finas lado a lado.
  - Em 1280×720: a do jogador vai de x=24 a 610, o SP fica em 622–658 e a do rival vai de 670 a 1256, com y=43–52 nas duas. Os nomes ficam embaixo (y=61–81), e o do rival termina na mesma borda direita da barra.
  - Em 1920×1080: a mesma grade, centrada em 1.240 px.
  - O contador fica acima do SP. A caixa do rival continua em top 86 px e à direita, sem mudanças.
- **R248, seta R:** o R magenta sobre o V dourado aparece sobre o AE86 a 25–28 m e encolhe com a distância.
- **R251, celular:** `__rossoDebug.rivalPhone([...])` mostra o aparelho sem círculo (`.rp .phone-badge` não existe), em x=1194–1228 e y=232–266, logo abaixo da caixa (que vai até y=221), na mesma borda direita. O "digitando…" e o balão descem alinhados à direita.
- **R252, cor em pilha:** na seleção de carro (F40), 13 chips.
  - Topo: escolhido o 0, rolagem 0, só ▼.
  - Seis ↓: escolhido o 6, rolagem 3, ▲ e ▼.
  - Mais seis ↓: escolhido o 12, rolagem 6, só ▲.
  - Mais um ↓ volta ao topo; ↑ ali vai ao fim; o clique no ▼ avança.
  - O chip escolhido fica sempre inteiro dentro da janela, em 1280×720 e em 1920×1080.
- **Console:** nenhum erro.
- **Testes:**
  - `tests/hud-txr.test.ts` (novo): markup e grade das barras, barra fina, origem do esvaziamento, caixa do rival intacta, marcador R/V/losango sem distância, celular sem círculo à direita, janela da pilha de cores e rótulos das distâncias;
  - `tests/battle.test.ts`: zona morta de 20 m e duração do SP por gap (R249);
  - `tests/duel.test.ts`: 5 km;
  - `tests/versus-go.test.ts` e `tests/battle.test.ts`: MAFUNI branco e TAICHI cinza-chumbo;
  - `tests/rival-show.test.ts`: telefone da corrida sem o círculo.

  `npm test`: 279/279. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Faróis por carro, vácuo, barra de SP com vão, gritos laterais, SP zero, sirenes e ultrapassagens por estilo (R253–R259), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720. Os duelos foram abertos com `__rossoDebug.battle({ rival: 'mafuni', rule, difficulty: 'normal', car })`.

- **R253, faróis:** as folhas de medição (vistas de frente e de lado com grade de 5 cm) deram o ponto de cada um dos 49 carros. À noite, F40, AE86, 458 e as viaturas mostraram o brilho na lente, os fachos e a mancha de luz no asfalto, de trás, de frente, de cima e no rival visto do carro do jogador. A mancha laranja que aparece em alguns quadros é a luz dos postes.
- **R254, vácuo:** com `__rossoDebug.draft(0 | 0.5 | 1)` (180SX atrás do rival), os filetes de ar aparecem em volta do teto e das laterais e vêm da frente do carro, sem cobrir a pista nem passar perto da câmera. A primeira versão tinha a cor atenuada duas vezes pela mistura aditiva; depois de corrigida, foi suavizada (12 filetes, rastro de 3 m, fade perto da câmera). As linhas de velocidade ficam azuladas. O som foi conferido por testes puros, porque o navegador estava sem som.
- **R255, barra de SP:** em SP BATTLE, a barra do jogador vai de x=24 a 548 e a do rival de 732 a 1256, as duas em y=25–34. O vão de 562 a 718 tem o contador (y=10–48), e os nomes ficam em y=51–71. O degradê vai do azul claro ao preto e do preto ao vermelho claro, também com SP baixo. Em RACE BATTLE, o cabo de guerra fica em y=10–19 e o contador em y=22–46, entre os nomes.
- **R256, gritos:**
  - RIVAL CLOSING IN / WATCH YOUR MIRROR saiu à direita e PULLING AWAY à esquerda, ao lado de um grito de drift à direita.
  - Com o celular aberto (três balões), CATCH UP passou para a esquerda.
  - Todos saíram inclinados para o centro, com letras decrescentes e os espaços entre as palavras mantidos; a primeira versão juntava as palavras.
  - Nenhum cobriu as barras, a caixa do rival, o celular nem os relógios.
- **R257, SP zero:** batida no rail e traseira no trânsito com o SP do jogador em 6 deram `{ winner: 1, reason: 'sp-zero' }` e a ficha DERROTA · SP BATTLE · YOUR SP ZERO, com a caixa do rival em RIVAL WINS.
- **R258, sirenes:** Crown Victoria e Urban '10 à noite, por trás, de lado e de frente. A barra pisca em vermelho e azul no lugar certo, com halo e o asfalto tingido (azul num quadro, vermelho no outro).
- **R259, ultrapassagens por estilo:** os testes puros cobrem os 26 rivais nos seis gatilhos; o envio do estilo pelo `main.ts` é conferido por teste de código.
- **Console:** nenhum erro.
- **Testes:**
  - novos: `tests/car-lights.test.ts`, `tests/slipstream-fx.test.ts`, `tests/duel-call-place.test.ts`, `tests/sp-zero.test.ts`, `tests/police-lights.test.ts` e `tests/pass-lines.test.ts`;
  - atualizados: `tests/hud-txr.test.ts` (vão e degradê) e `tests/rival-phone.test.ts` (ultrapassagem com estilo).

  `npm test`: 301/301. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Leques de ultrapassagem, quinze vozes novas, rodas do AE86, demonstração no RIVAL SELECT e menu SONS (R260–R266), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720.

- **R260, leques:** nos 26 rivais, cada um dos seis gatilhos de ultrapassagem tem 5 frases. Com 40 sementes, o sorteio sempre saiu do leque do próprio gatilho, usou pelo menos 4 frases diferentes e nunca repetiu a mesma duas vezes seguidas. São 3.123 mensagens de celular (118 a 127 por rival), 780 delas de ultrapassagem.
- **R261/R262, vozes:** os quinze rivais pedidos ganharam folhas próprias em `src/battle/lines/persona/`, com todas as falas reescritas nas vozes pedidas e a frase da ficha no RIVAL SELECT igual ao `QUOTE` da folha. AGENT NITRO e AGENT NITRO II são a mesma Naomi Kirishima, em carros diferentes, e a irmã saiu. Os testes conferem:
  - palavras de cada voz;
  - limites de tamanho dos balões;
  - ausência de nomes de jogos reais nas falas do GAMER GT123;
  - ausência de nomes da obra de referência nas falas do NASH;
  - ausência de palavrões e de ataques a grupos nas falas da dupla TROUBLE & DOUBLE.
- **R263, rodas do AE86:** antes, só a calota girava; o aro, a parede interna e parte do pneu ficavam presos à carroceria. Com o novo arquivo (25.984 triângulos; versão leve com 9.945), aro, pneu e lateral ficam nos nós `rc_wheel_*`. No RIVAL SELECT, com MAFUNI, as rodas aparecem girando e o aro não fica parado.
- **R264, RIVAL SELECT:**
  - aparece só o carro do rival, em alta resolução e de perto;
  - capturas em `__rossoDebug.rivalDemo('drive' | 'drift' | 'two')`: grip costurando entre as faixas, drift com fumaça de um lado para o outro, e duas rodas na 166 MM e no táxi do NASH;
  - nas duas rodas, a primeira câmera cortava a vista do táxi, então ela passou a recuar 28% e subir 0,7 m; com isso, o carro inteiro cabe no quadro;
  - trocar de rival troca o carro na hora;
  - o sorteio puro (`tests/rival-demo.test.ts`) mantém as duas rodas raras: nunca nos dois primeiros números e no máximo uma vez a cada quatro.
- **R265, SONS:** a pausa mostra a placa SONS no menu principal. A página lista SOM ◀ LIGADO ▶, MÚSICA, CARROS, EFEITOS e VOLTAR. Ao subir a MÚSICA um passo, ficou salvo `{"master":0.8,"engine":0.8,"sfx":0.8,"music":1,"ui":0.8,"v":2}` em `rosso-volumes`. As OPÇÕES do menu principal ganharam as mesmas três barras.
- **R266, mistura:** RMS medido por canal numa corrida em alta (`__rossoCoast.audio().buses`):

  | | Motor | Pneus e batidas | Música |
  | --- | ---: | ---: | ---: |
  | Antes | 0,095 | 0,056 | 0,042 |
  | Agora | 0,067 | 0,040 | 0,087 |

  - antes, a música ficava cerca de 8 dB abaixo dos carros; agora fica cerca de 1 dB acima do motor e dos pneus somados, com o total igual;
  - as fanfarras, a voz do GO! e as chamadas foram para o canal EFEITOS no mesmo nível de antes;
  - um save antigo mantém a proporção da escolha (`migrateVolumes`).
- **Console:** nenhum erro.
- **Testes:**
  - novos: `tests/rival-voices.test.ts`, `tests/rival-demo.test.ts` e `tests/sound-menu.test.ts`.

  `npm test`: 311/311. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## Ficha inteira e luzes no RIVAL SELECT, descida das cerejeiras Hanafubuki Touge e seus assets (R267–R270), 2026-12-04

Teste no navegador headless e sem som (`--mute-audio`, R215), com `?debug`, servidor em 8093 servindo o `dist`, em 1280×720 (e 1920×1080 no R267).

- **R267, ficha do rival:** a ficha ficou mais larga e avança sobre a área do carro, com os dados numa coluna ao lado do rosto e quebra de linha no lugar das reticências. Nos 26 rivais, em 1280×720 e em 1920×1080, nenhum elemento da ficha ficou cortado (largura do conteúdo igual à da caixa, sem reticências).
- **R270, luzes no RIVAL SELECT:** o carro da demonstração acende os faróis (brilho na lente, fachos e mancha de luz no asfalto) e as lanternas traseiras (brilho vermelho e o rastro de luz, mais fraco no drift), nos pontos medidos de cada carro. Conferido em grip, drift e duas rodas, trocando de rival.
- **R268, a pista nova:**
  - CIRCUIT SELECT mostra o cartão HANAFUBUKI TOUGE com o mapa (START, três checkpoints, GOAL), o perfil de descida e as linhas 7,5 km · 4 trechos · 2 faixas · 453 m de descida · trânsito zero. COURSE SELECT mostra os cinco percursos próprios.
  - Volta de capturas por 20 pontos do percurso (`teleport`):
    - linha de lanternas e cerejeiras desde a largada;
    - placas, placas numeradas, holofotes e paredões de rocha nos grampos;
    - os dois túneis;
    - no Yozakura, as copas sobre a pista, iluminadas, as lanternas dos dois lados e as pétalas no asfalto;
    - o vale com o pagode no terraço;
    - a foto da chegada com as pétalas na pista.
  - Pétalas no ar em todo o percurso, claras na luz do farol. Correção feita no teste: à noite elas eram escuras demais contra o céu e passaram de 0,42 para 0,8 de brilho. Os pinheiros e as pedras do kit ficavam azul-turquesa sob o céu da noite e ganharam tons de verde e cinza só nesta pista.
  - SP BATTLE contra a AGENT NITRO na pista nova: chegada, tela VS, largada e duelo; o RX-7 desce a 140–194 km/h. No RIVAL SELECT, com este circuito escolhido, a demonstração roda entre as cerejeiras e as lanternas, com as pétalas.
  - Custo de render: no headless (software), 26–30 fps nos mesmos pontos em que a Tsukimi Touge dá 24–32 fps.
  - Relevo medido: de 500 m a 46,5 m, rampas de −16,1% a +2,6%, 7 cristas e curvatura vertical máxima de 0,004/m. Descidas por trecho: 57, 151, 108 e 138 m.
  - Relógios: uma volta de envelope de velocidade dá cerca de 191 s (cornering de 12 m/s²). Os relógios usam as mesmas folgas da Tsukimi, nível a nível: o tempo inicial vai de 85 a 60 s e o bônus de 81 a 55 s.
  - IA no Rapier: dois rivais por 40 s descendo a serra fazem 155 e 158 km/h de média, 6 drifts cada, sem batida no rail nem respawn.
- **R269, assets:**
  - Baixados de Poly Pizza, cada um numa pasta própria e lidos só como dados:
    - quatro “Twisted Tree” de Quaternius (CC0);
    - “red lantern” de Sophie Kim (CC BY 3.0);
    - “Pagoda” de Poly by Google (CC BY 3.0).
  - Convertidos com glTF Transform:
    - cada árvore caiu de cerca de 3 MB e 10 mil triângulos para cerca de 300 KB e 4.500 a 5.000 triângulos;
    - o pagode caiu de 1,7 MB para 190 KB.
  - Créditos em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt` e na tela de créditos do jogo; notas de licença em `source-assets/environment/`.
- **Console:** nenhum erro.
- **Testes:** novo `tests/sakura.test.ts`, com 8 testes:
  - circuito, nomes originais (com bloqueio de nomes de lugares e personagens da obra de referência), relógios;
  - relevo acidentado;
  - ritmo das curvas e cinco grampos em ziguezague;
  - paredões;
  - cenário em todos os trechos (mais de 700 cerejeiras, que sobrevivem ao filtro da pista; lanternas; pagode; pétalas no chão);
  - nada no asfalto;
  - pétalas no ar;
  - duelo da IA.

  A regra de dois túneis por circuito (`tests/speed-effects.test.ts`) vale também para a pista nova.

  `npm test`: 319/319. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R271–R279 · câmera do RIVAL SELECT, árvores variadas e pétalas, pista larga e longa, emojis, aviso de celular (2026-12-04)

- **R271, RIVAL SELECT:** a câmera da demonstração desceu, e o carro do rival ficou centralizado no espaço livre (y de 180 a 350 de 720, com o espaço livre de 101 a 422). Conferido em 1280×720 e 1920×1080 com o FD, o Revuelto e a Barchetta.
- **R272 e R277 (regras):** todas as pistas são sempre à noite; as próximas pistas terão trechos de cerca de 3 km ou mais.
- **R275/R276, Hanafubuki Touge:**
  - 12,9 km em trechos de 3,0, 3,3, 3,2 e 3,4 km; quatro faixas (duas por sentido) em 14,4 m de asfalto.
  - Traçado sem cruzamentos (nenhuma passagem a menos de 70 m). 616 m de descida, rampas de −14,3% a +4,9%, 27 lombadas e 18 cristas.
  - Relógios recalibrados (envelope de cerca de 311 s): o tempo inicial vai de 143 a 100 s e o bônus de 131 a 88 s.
- **R273, árvores e pétalas das copas:**
  - Seis formatos de cerejeira (cada um com 10–25% delas), mais cerejeiras-choronas, bordos vermelhos e cedros, todos CC0 de Quaternius.
  - No primeiro teste, a cerejeira-chorona (“Willow” só recolorido) parecia um bloco liso lilás. Foi refeita: ficaram o tronco e os galhos, a copa virou um miolo rosa e ganhou 64 fios de flor pendentes e 30 cachos (cartões com uma textura de flores desenhada pelo script). Conferida de novo ao lado dos torii dos santuários.
  - Pétalas caindo das copas: cerca de 300 no ar ou pousadas perto da câmera, das cerca de 150 copas registradas em volta.
- **R274, pétalas no chão:**
  - Cerca de 1.700 deitadas no Yozakura e algumas centenas nas faixas da cumeeira e do vale; nenhuma nos grampos sem faixa e nos túneis.
  - A 150–180 km/h, cerca de 100 no ar atrás do carro; num SP BATTLE com a AGENT NITRO na frente, cerca de 200.
  - Primeira correção: no escuro elas ficavam lilases; passaram para um rosa mais forte, de brilho 0,58.
  - Para o teste do duelo, o `teleport` de depuração passou a mover o carro também no mundo do duelo.
  - Custo no headless (software GL): cerca de 18 fps andando a 140 km/h no Yozakura. Parado no mesmo ponto, um A/B com interruptor temporário (já removido) deu 22–32 fps com tudo ligado, sem as pétalas das copas e do chão e sem pétala nenhuma. A diferença ficou dentro do ruído, e a ordem dos testes não mudou o resultado.
- **R278, emojis dos rivais:** emojis coloridos nos balões do celular e do SMS; o emoji sozinho aparece maior. O auxiliar dos testes de fala (`tests/talk-helpers.ts`) passou a aceitar o emoji acrescentado e o balão só de emoji. Antes disso, um teste antigo (R259) falhava com a mensagem dos gêmeos terminada em 😂.
- **R279, aviso de celular:** aparece em 390×844 e 844×390. Enter continua e a escolha fica salva na sessão. Não aparece em 1280×720. Numa janela de 420×800 ele aparece e some ao alargar.
- **Console:** nenhum erro (SP BATTLE na pista nova, CHALLENGE com teleportes por cinco pontos).
- **Testes:**
  - `tests/sakura.test.ts` passou de 8 para 12 testes: variedade das árvores, pétalas das copas, onde ficam as pétalas no chão e a reação delas aos carros;
  - novos `tests/rival-emoji.test.ts` (5) e `tests/mobile-warning.test.ts`.

  `npm test`: 329/329. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R280 · capacete do cartão da licença trocado pelo sprite do autor (2026-12-04)

- **Sprite:** o PNG enviado (1254×1254, com transparência) tinha 16.155 pixels soltos do recorte do fundo. Ficou só a peça principal (o capacete com o contorno rosa) e uma faixa de 6 px em volta dela, para manter a borda suave. Depois foi recortado num quadrado com 4% de margem e convertido para WebP 320×320 (26 KB). O original está em `source-assets/ui/license-helmet.png`.
- **No cartão:** o SVG antigo saiu, e o sprite entra num quadro escuro do mesmo tamanho externo de antes (12,2u com a borda). No navegador headless e sem som:
  - 1280×720: quadro de 88 px, capacete de 77 px;
  - 1920×1080: quadro de 132 px, capacete de 116 px.

  Nos dois casos o capacete ficou nítido e centralizado, com `complete: true` e 320×320 natural. Console sem erros.
- **Testes:** novo `tests/license-helmet.test.ts` (2). `npm test`: 331/331. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R281 · refinamento da Costa Rossa e da Tsukimi Touge (2026-12-04)

"Primeiras pistas" foi entendido como as duas primeiras da lista de circuitos: COSTA ROSSA e TSUKIMI TOUGE. O refinamento usa só modelos que já tinham sido baixados, e nada reage à passagem dos carros: as pétalas e as cerejeiras continuam só na Hanafubuki. Traçado, faixas, relógios, trânsito e dirigibilidade não mudaram.

- **Costa Rossa:** conferida no navegador headless e sem som, comparada com a base em dez pontos da corrida e em vistas laterais e para o mar.
  - O que entrou:
    - ciprestes e palmeiras-rainha;
    - vilas mediterrâneas e vilarejos de sobrados, com as janelas acesas viradas para a estrada;
    - a cidade do Capo Rosso;
    - muro de pedra seca, buganvílias e agaves;
    - mirantes com barreiras;
    - marcos de quilômetro.
  - Correções feitas ao conferir:
    - os sobrados mostravam a parede lateral para a estrada e foram girados;
    - as rochas grandes das falésias tapavam a vista e viraram pedras menores mais longe;
    - os "portos" (píer na margem) nunca apareciam: a margem fica a ~80 m e ~20 m abaixo de um declive convexo, fora da linha de visão. Viraram barcos ancorados nas baías, a 120–140 m, onde a água aparece;
    - o teste novo achou um erro: a altura de cada barco usava a água medida no ponto da baía, então os barcos afastados flutuavam ou afundavam no declive. Agora cada barco usa a água medida no próprio ponto.
- **Tsukimi Touge:**
  - O que entrou:
    - cedros no cume e nos grampos (99);
    - samambaias nos trechos de baixo (409);
    - janelas acesas na vila;
    - estação de trem no lago, no próprio terraço plano depois do túnel Kohan, com as placas verdes acesas e um poste.
  - Correções e cortes:
    - a estação estava com os trilhos perpendiculares à estrada e foi girada 90°;
    - a fileira de barreiras no estacionamento do cume ficava no escuro, encostada no barranco, e não aparecia: saiu;
    - o píer original da chegada foi mantido.
- **FPS** (headless, software GL): Costa 21–31 (base 21–31) e serra 21–32. **Console:** nenhum erro nas duas pistas.
- **Testes:** novo `tests/track-refine.test.ts` (4). Ele verifica:
  - os modelos estão presentes e não há nada reativo nem cerejeira;
  - as janelas acesas são estáveis e acendem na proporção pedida;
  - na costa, os objetos ficam no chão desenhado e fora da pista, e os barcos boiam na água à vista da câmera;
  - na serra, há cedros e samambaias, e a estação fica no terraço plano sem árvores nem casas.

  `npm test`: 335/335. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R282 · card central explicando o jogo do ARCADE (2026-12-04)

- **Tela GAME do ARCADE:** ao selecionar CHALLENGE, SP BATTLE ou RACE BATTLE, um card retangular no centro da tela explica o jogo. Ele tem nome, etiqueta, uma frase do que é, três regras, VITÓRIA e etiquetas, e muda com a seleção (as linhas sobem de novo a cada troca).
- **Textos:** seguem as regras reais (`src/battle/rules.ts`). A frase antiga do SP BATTLE na faixa de instrução dizia "esteja na frente no fim da distância", mas quem tem mais SP vence (o empate fica com quem está na frente). Foi corrigida.
- **No navegador headless e sem som:**
  - 1280×720: card de 461×208–223 px em x 410–871 e y 122–345;
  - 1920×1080: card de 691×312 px em x 614–1305 e y 184–496.

  O conteúdo cabe sem rolagem (`scrollHeight` = `clientHeight`) e não toca nos cartões do piloto e do carro, na faixa de instrução, nos cartões dos jogos ou no rodapé. Duas regras deixavam uma palavra sozinha na segunda linha e foram encurtadas. Com `?model=legacy`, os duelos mostram INDISPONÍVEL e a explicação em vermelho. Console sem erros.
- **Testes:** novo `tests/game-card.test.ts` (3). `npm test`: 338/338. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R283 · céus noturnos refinados, um por circuito e por trecho (2026-12-04)

- **Linha de base** (headless, sem som): nos cinco circuitos, o mesmo degradê roxo, poucas estrelas, um disco branco sem detalhe e nuvens em sprite quase invisíveis. Na Costa Rossa, a Lua ficava sempre atrás do piloto.
- **Depois**, nos mesmos pontos, com vistas de perseguição, para a Lua, para o centro da Via Láctea, para o alto da faixa e para o zênite:
  - Costa: Lua prateada à frente e à direita, sobre o mar, com o reflexo nas ondas.
  - Tsukimi: Lua dourada grande, com mares visíveis, e a Via Láctea subindo atrás da serra.
  - Hanafubuki: Lua velada com coroa e névoa lilás.
  - Miami: céu rosa com nuvens acesas por baixo e relâmpagos nas nuvens.
  - Highway: céu laranja e magenta sob as nuvens.

  Os menus (título, modo, circuito, percurso, montadora e carro) foram conferidos na serra e na highway.
- **Ajustes feitos pelas capturas:**
  - a Lua estourava no bloom e perdia a textura: o disco ficou abaixo do limiar;
  - a Via Láctea parecia nuvem: entraram grão projetado em três eixos e mais estrelas na faixa;
  - a inclinação da faixa estava invertida (subia só até 40°) e foi corrigida;
  - a primeira versão do grão formava estrias.
- **Por trecho:** `__rossoDebug.sky()` no meio de cada trecho de cada circuito devolveu os valores esperados (estrelas, Via Láctea, nuvens, poluição luminosa, névoa). Os relâmpagos de Miami apareceram duas vezes em cerca de 40 s na Rickenbacker, como brilho nas nuvens perto do horizonte.
- **Custo:** A/B no mesmo ponto, com um interruptor temporário (já removido), entre o céu completo e um céu sem nuvens, sem Via Láctea e sem as estrelas fracas, três rodadas de 3 s cada, alternadas.

  | Ponto | Completo | Sem os extras |
  | --- | --- | --- |
  | Costa 1,5 km | 29,8 · 30,1 · 33,9 | 30,1 · 34,9 · 28,2 |
  | Costa 15,5 km | 28,8 · 27,3 · 31,3 | 27,3 · 32,9 · 26,6 |
  | Serra 1,5 km | 31,3 · 34,4 · 27,9 | 30,3 · 31,8 · 27,7 |
  | Serra 5,2 km | 35,3 · 34,4 · 33,8 | 33,2 · 32,3 · 31,7 |
  | Hanafubuki 2 km | 27,0 · 23,6 · 30,9 | 24,1 · 23,0 · 30,3 |
  | Hanafubuki 8 km | 26,5 · 23,3 · 22,6 | 24,1 · 21,9 · 22,9 |
  | Miami 1,5 km | 26,1 · 26,8 · 26,6 | 24,3 · 22,9 · 27,0 |
  | Miami 13,5 km | 36,4 · 35,7 · 33,7 | 34,7 · 32,2 · 37,1 |
  | Highway 1,2 km | 29,9 · 33,2 · 30,9 | 34,1 · 33,3 · 34,3 |
  | Highway 5,5 km | 35,1 · 35,2 · 31,5 | 31,9 · 37,2 · 33,3 |

  A diferença ficou dentro do ruído. **Console:** nenhum erro nos cinco circuitos.
- **Testes:** novo `tests/skies.test.ts` (9). Ele verifica:
  - valores noturnos e coerentes em todos os circuitos;
  - o caráter de cada um (serra com mais estrelas e a maior Lua, dourada; Hanafubuki com mais névoa e coroa; cidades com poluição luminosa e sem Via Láctea; relâmpagos só em Miami; o magenta da costa);
  - pelo menos três trechos com céu próprio em cada circuito, e a troca entre trechos sem saltos;
  - a Lua baixa e com frequência à frente na estrada;
  - a rotação da Via Láctea;
  - o ritmo dos relâmpagos;
  - o ruído das nuvens equalizado e sem emenda;
  - as texturas, as cópias, a nota de licença e os créditos (CC BY 4.0);
  - o renderer sem as nuvens em sprite e sem a Lua fixa.

  `npm test`: 347/347. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R284 · janelas de Miami sem estourar (2026-12-04)

- **Pedido:** "Implemente qualquer pendência faltando". Nenhuma spec estava pendente; o defeito veio das capturas do R283.
- **Antes** (headless, sem som): em Brickell, as janelas dos prédios (brilho 1,7, todas iguais) passavam do limiar do bloom e viravam uma parede branca, que cobria o painel de missão.
- **Depois**, em cinco vistas (Ocean Drive a 1,5 km, de frente e de lado; Brickell a 7,5, 7,9 e 8,8 km): as janelas aparecem uma a uma, com intensidades diferentes, abaixo do bloom; o painel de missão fica inteiro; os néons continuam coloridos. A cidade segue acesa à noite.
- **Valores:** `MIAMI_LIGHT` em `src/world/miami.ts`: janelas das torres 0,55 e do art déco 0,62, variação 0,5; letreiros de 1,35 para 1,1. Os outros circuitos não mudaram.
- **Desempenho:** 31,0 · 30,3 · 31,0 · 29,6 · 28,2 FPS nas cinco vistas, no nível das medidas do R283. Na checagem final, depois do build, a CPU estava a 74–87% por outro uso: Miami deu 21–23 FPS e a costa, medida logo em seguida, 19 FPS. A queda veio da carga da máquina; a mudança só troca valores do shader dos prédios. **Console:** sem erros.
- **Testes:** novo `tests/city-lights.test.ts` (2). Ele confere que as janelas de Miami e da Neon Highway ficam abaixo do limiar noturno do bloom, que as de Miami variam e que os letreiros ficaram mais suaves. `npm test`: 349/349. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R285 · nome da revista inteiro na capa (2026-12-04)

- **Antes** (headless, sem som, capa montada com o módulo do jogo sobre a página): na **STREET ANGLE**, o título em 15cqh media 580 px para um cabeçalho de 451 px, em 1280 × 720, e a capa mostrava só "STREET ANG". A **峠王 TOUGE-OH** estava inteira, mas o rodapé quebrava "4.210 / m".
- **Depois:** título em 11,2cqh, numa linha só (433 de 451 px). O `coverShot` mede o título ao abrir e de novo quando as fontes carregam, e diminui a fonte se ele não couber. Com o CSS antigo ainda no `dist`, esse ajuste sozinho já reduziu o título até caber. No rodapé japonês, os números ficaram numa linha e, com 9.999.999 pontos, o código de barras encolhe em vez de passar 41 px da borda.
- **Casos:** as duas revistas, com nomes curtos (GUEST, Ferrari F40) e longos (piloto WWWWWWWW, Lamborghini Countach 25th Anniversary, Nissan Skyline GT-R V-spec II, manchetes de vitória do SP BATTLE sobre AGENT NITRO II e TROUBLE & DOUBLE), em 1280 × 720, 1920 × 1080 e 1024 × 768. Nenhum texto passa da borda da capa. Também numa corrida de verdade na costa (chegada por `__rossoDebug.finish`), com as duas revistas: STREET ANGLE inteiro na foto do F40. Sem erros no console.
- **Testes:** novo `tests/cover.test.ts` (3). `npm test`: 352/352. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R286 · pasta development/, gerador de trajetos base e skills do projeto (2026-12-04)

- **Pedido:** "Faça uma refatoracao no projeto, crie uma pasta chamada development e lá deixe ferramentas de apoio e até crie skills na raiz do projeto com coisas para o desenvolvimento do jogo. Leve para essa nova pasta o gerador de músicas eurobeats e crie um gerador de trajetos base para depois você modelar, use o que você aprendeu nos últimos pedidos para refinar melhor o projeto quando tiver pedidos novos do mesmo estilo".
- **Mudanças sem efeito no jogo, conferidas por comparação:**
  - O núcleo de peças dos circuitos foi para `src/trackPieces.ts`. Um retrato numérico dos cinco circuitos (posições, rumos, elevações) ficou idêntico antes e depois.
  - O eurobeat foi para `development/music/`. A prévia de NEON APEX renderizada do novo lugar saiu **byte a byte igual** ao WAV de `source-assets/audio/music/`. Os testes do eurobeat passam.
  - O gerador de specs foi para `development/specs/specs.mjs`, em Node. Ele produz `specs/` idêntico ao gerador anterior.
  - Os scripts de assets foram para `development/assets/`, com 48 referências atualizadas em índices, créditos e documentos.
- **Gerador de trajetos base** (`npm run track`), com 48 seeds testadas (12 por estilo em touge, mountain, coast e city):
  - todas fecharam sem cruzamento, só 2 passando para a seed seguinte;
  - cada traçado leva de 0,2 a 1,5 s.
  - **Exemplos:**

    | Estilo e seed | Comprimento | Grampos | Descida | Estimativa | Passagem mais próxima |
    | --- | --- | --- | --- | --- | --- |
    | touge, seed 4 | 13,1 km | 12 | 668 m | 343,5 s | 76 m (mínimo 53,8 m) |
    | city, seed 2 | 16,3 km | — | — | 252,1 s | 372 m |

  - **Calibração:** o envelope dá 314,7 s na Hanafubuki (78/90/74/72 s), contra os 311 s (77/90/74/71 s) do R276. Os relógios sugeridos para a própria Hanafubuki voltam os relógios dela com diferença de até 2 s.
  - **Código gerado:** o `circuit.ts` dos cinco estilos passa no `tsc` e, carregado como módulo, constrói exatamente as peças, os trechos e o relevo planejados.
- **Harness headless sem som, em `development/headless/`:**
  - `smoke`: corrida na costa, drift 'brake', 21,9 FPS, 0 erros.
  - `tour`: Hanafubuki a 1,2 e 5,6 km, 20,4 e 25,4 FPS.
  - `sky`: Tsukimi, Lua a cerca de 12° acima do horizonte.
  - `menus`: as sete telas, em 1280 × 720, 1920 × 1080 e 1024 × 768.
  - Nenhum erro de console em nenhum cenário.
- **Achados do cenário `menus`, corrigidos:** na primeira rodada, depois de ensinar o detector a ignorar os cartões fora da tela no carrossel e a marca d'água vazada de propósito, sobraram dois textos cortados de verdade:
  1. **Cartão da licença:** a linha mostrava "MIAMI NIGHT RUNNERS · HI-SCORE 00…", porque o recorde era cortado (191 px para 179). Agora mostra "HI-SCORE 000000 · MIAMI NIGHT RUNNERS" inteira, com o espaçamento das letras de 0,08 para 0,03em.
  2. **Faixa de instrução da tela de montadora:** a descrição da Ferrari terminava em "ao 12Cilind…" (944 px para 762), e em 1024 × 768 perdia mais ainda. A faixa agora é ancorada logo acima do carrossel e cresce para cima, com até três linhas. Numa linha, fica no mesmo lugar de antes (58,6u). O texto aparece inteiro nas três resoluções, sem cobrir os cartões.
- **Testes:** novos `tests/track-generator.test.ts` (5) e `tests/menu-text.test.ts` (2). O `tests/game-card.test.ts` agora confere a faixa ancorada embaixo. `npm test`: 359/359. `npx tsc --noEmit -p .`: ok. `npm run build`: ok.

## R287 · Shiosai Skyway: circuito novo de pontes sobre o mar, feito com o gerador (2026-12-04)

- **Pedido:** "Gere um circuito novo pra mim, use o gerador de traçados, quero ela do mesmo tamanho mais ou menos da última que você fez pra mim, mas são pontes japonesas bem elevadas e com vista pro mar, deve ter bastante curva fechada e áreas circulares forçando os jogadores e rivais a fazerem Drift"
- **Gerador, estilo novo `bridge`:**
  - motivos `loop` (laço em buraco de fechadura), `span`, `snake` e `island`;
  - relevo `bridge` e a contagem de laços na prévia e no resumo;
  - pula as seeds cujo traçado construído passa perto demais de si mesmo.
  - Foram 16 opções geradas. A escolhida é a **seed 10**:

    | Comprimento | Laços | Grampos | Raio mínimo | Rampa máxima | Passagem mais próxima | Estimativa | Grandes vãos | Ilhas com túnel |
    | --- | --- | --- | --- | --- | --- | --- | --- | --- |
    | 13,0 km (4 × 3,1–3,4 km) | 11 | 6 | 49 m (construído 54 m) | 6,3% | 65 m | 382,4 s | 4 | 2 |

  - Os laços foram conferidos de perto: balões de cerca de 120 m com o gargalo aberto.
- **No jogo:**
  - `src/circuits.ts`: as peças, o relevo e os relógios exatamente como o gerador escreveu, com nomes originais;
  - `src/world/shiosai.ts`: o cenário;
  - `src/render/skies.ts`: o céu SHIOSAI (seed 6), mudando nos quatro trechos;
  - a ficha do circuito mostra "ATÉ 50 M SOBRE O MAR" em vez de desnível com descida (`CircuitConfig.seaLevel`).
- **Volta completa da IA** (física Rapier, dois rivais de nível S):
  - Mike 777, de 930: 328,0 s;
  - Agent Nitro, de FD: 326,7 s;
  - os dois passaram de 196 a 210 s de lado (64%), sem bater na mureta e sem respawn.
  - **Relógios:** o expert permite 442 s, ou 1,35 × o tempo da IA. Na Hanafubuki, com as mesmas contas, são 364 s contra 280 s da IA (1,30 ×). A margem é parecida e fica um pouco mais folgada, como pede a receita do gerador.
- **Headless sem som:**

  | Cenário | Resultado |
  | --- | --- |
  | `tour` (11 pontos: laços, os quatro vãos, túneis, ilhas, baía) | 20 a 33 FPS, 0 erros |
  | FPS no mesmo momento, Shiosai × costa | 29,6 a 30,3 contra 24,7 a 27,8 |
  | `sky` | Lua de prata a 10°, à frente, brilho verde-água, luzes da costa e a ponte no horizonte, 0 erros |
  | `menus` com a Shiosai | as sete telas sem texto cortado, seis circuitos no carrossel, 0 erros |
  | `battle` (novo) | Agent Nitro entra de lado nos laços de 6.933 e 12.428 m (9 de 12 amostras no segundo), com fumaça e 964 marcas de pneu, 0 erros |

- **Testes:**
  - novo `tests/shiosai.test.ts` (8 testes):
    - tamanho, trechos, nomes originais e cursos;
    - igual à seed 10 do gerador;
    - laços de raio constante com 190° ou mais;
    - tabuleiro a 25 m ou mais, vãos a 42 m ou mais, túneis nas ilhas;
    - cenário fora da pista;
    - vista;
    - sem pétalas;
    - céu;
    - dois rivais derrapando em mais da metade de cada laço.
  - `tests/track-generator.test.ts`: receita das pontes e snippet do bridge;
  - `tests/skies.test.ts`: Shiosai nas comparações.
  - Resultados: `npm test` 368/368, `npx tsc --noEmit -p .` ok, `npm run build` ok.

## R288 · Gerador de eurobeat no estilo Initial D: lotes de músicas novas (2026-12-04)

- **Pedido:** "Vamos melhorar a ferramenta que gera músicas de eurobeats, para gerar muitas mais ao estilo initial D, em questão de BPMs e estilo. Refine mais a ferramenta geradora e ao final vamos substituir as músicas do jogo por novas quando eu mandar"
- **Gerador novo** em `development/music`:
  - `styles.ts`, `titles.ts`, `compose.ts`, `synth.ts` e `playlist.ts`;
  - `render-music.mjs` ganhou `--generate`, `--seed`, `--seeds`, `--style`, `--form`, `--jobs`, `--dry` e `--list-styles`.
- **Estilos e BPM:**
  - `classic` 146–154, `millennium` 154–160 (peso dobrado), `hyper` 160–168 e `uplift` 152–160 (tom maior);
  - em 2.000 seeds, 83,6% ficam entre 150 e 165 BPM, com pico em 154–160;
  - os 2.000 títulos saíram todos diferentes e nenhum está na lista de títulos conhecidos.
- **Lote de exemplo:** `npm run music -- --generate=12 --seed=2026`, em `development/output/music/batch-2026/`:
  - 12 músicas de 2:58 a 3:17, entre 151 e 167 BPM, nos quatro estilos;
  - modulação de +1 ou +2 semitons no último refrão;
  - −11,33 a −11,45 LUFS pelo medidor do gerador. O `ebur128` do ffmpeg confirma −11,4 LUFS, com LRA de 1,1 a 1,6 LU e true peak de −0,2 a −0,3 dBTP;
  - 68,8 s com 6 processos; cada música leva de 22 a 40 s;
  - catálogo `catalog.md`/`catalog.json` e prévias de 30 s do refrão.
- **Equilíbrio**, medido com cada grupo renderizado sozinho contra a mistura inteira, em LU abaixo dela:

  | Grupo | Primeira mistura | Final |
  | --- | --- | --- |
  | bumbo | −2,4 (dominava) | −3,7 a −4,0 |
  | voz | −13,8 a −16,3 (sumia) | −6,4 a −8,7 |
  | riff | −9 a −14 | −5,9 a −7,0 |
  | baixo | | −6,4 a −7,3 |
  | palmas e caixa | | −7,6 a −7,9 |
  | acordes | | −13,3 a −13,8 |

- **Afinação** de uma nota sozinha, medida por autocorrelação:
  - harpa: 0 a −1 cent, depois do allpass fracionário (antes desafinava até 30 cents nos agudos);
  - voz: ±2 cents;
  - piano: dentro do esticamento de afinação de um piano real.
- **Varredura de 300 músicas:**
  - voz entre C#3 e C#6;
  - nenhum salto acima de uma oitava dentro de uma frase, nem acima de uma décima entre frases;
  - todas as notas no tom do compasso, inclusive depois de corrigir a nota de aproximação cromática do baixo.
- **Músicas atuais do jogo intactas:**
  - `npm run music -- --out=<prévia>` gerou os quatro WAV idênticos byte a byte aos de `source-assets/audio/music/`;
  - os quatro MP3 e o `eurobeat.json` também são idênticos aos de `dist/assets/audio/music/`, antes e depois do build;
  - `GAME_PLAYLIST` está vazio.
- **Troca testada, sem tocar no jogo:**
  - com duas músicas na playlist (uma em corte `radio`), `npm run music -- --out=<prévia>` gerou os MP3 e um manifesto com `passes` 2 e 1;
  - a playlist voltou a ficar vazia, conferida com `cmp`;
  - `src/audio/music.ts` lê `passes` (padrão 2), então as músicas atuais tocam como antes.
- **Testes:**
  - novo `tests/eurobeat-generator.test.ts` (13 testes):
    - lote, BPMs e títulos;
    - escolhas forçadas e título fixado sem mudar a música;
    - forma e modulação;
    - bateria do gênero;
    - baixo;
    - tom e notas do acorde;
    - voz;
    - arranjo;
    - títulos proibidos;
    - medidor BS.1770;
    - render no alvo de loudness;
    - playlist vazia;
    - catálogo do `--dry`.
  - novo `tests/music-radio.test.ts` (2 testes): ordem de execução da rádio com `passes` 2 (as atuais) e 1 (as geradas).
  - Resultados: `npm test` 383/383, `npx tsc --noEmit -p .` ok, `npm run build` ok.

## R289 · Músicas novas no jogo, uma de cada estilo, e documentação própria do gerador (2026-12-04)

- **Pedido:** "Crie uma documentação própria da ferramenta dentro da pasta dela, Substitua as músicas que tem hoje no jogo por novas, crie uma de cada estilo"
- **Documentação:** `development/music/README.md`, com:
  - uso rápido;
  - as músicas do jogo;
  - todas as opções da linha de comando;
  - o que sai de um lote;
  - estilos, forma, composição, síntese, mixagem e master;
  - títulos e seeds;
  - como trocar as músicas, criar um estilo e conferir uma música;
  - testes, arquivos e limites conhecidos.
  O `development/README.md`, o README e a skill `rosso-music` apontam para ela.
- **Escolha:** quatro lotes de 8 (`--generate=8 --style=<estilo> --seed=2891..2894 --dry`), comparando a melodia do refrão de 17 candidatas:

  | Música | Estilo | BPM | Tom → último refrão | Duração | Notas diferentes no refrão | Notas repetidas | Extensão |
  | --- | --- | --- | --- | --- | --- | --- | --- |
  | MIDNIGHT DRAGON | classic | 151 | Eb menor → E menor | 3:17 | 8 | 19% | 10 semitons |
  | BLAZING CORNER | millennium | 158 | D menor → Eb menor | 3:08 | 7 | 27% | 10 semitons |
  | ROLLING VOLTAGE | hyper | 164 | E menor → F# menor | 3:01 | 7 | 38% | 8 semitons |
  | TWILIGHT CITY | uplift | 154 | A maior → Bb maior | 3:13 | 7 | 29% | 11 semitons |

  Ficaram de fora, por exemplo, ENGINE PARADISE (55% de notas repetidas, 5 notas diferentes) e SHOOT YOUR PASSION (60%, 5).
- **Troca:**
  - `playlist.ts` com as quatro (seed, título fixado e estilo);
  - `npm run music` renderiza tudo em 26 s, com quatro processos;
  - os quatro WAV e MP3 antigos saíram de `source-assets/audio/music/` e `dist/assets/audio/music/`;
  - antes de apagar, `npm run music -- --legacy --out=<prévia>` reproduziu os nove arquivos antigos idênticos, conferidos com `cmp`;
  - sem `--out`, `--legacy` é recusado, para não sobrescrever o jogo.
- **Loudness:**
  - no primeiro render, os MP3 mediram −11,6 a −11,7 LUFS, contra −11,2 a −11,4 dos antigos (o MP3 perde cerca de 0,3 LU);
  - o alvo do WAV passou a −11 LUFS, e o limitador passou a vigiar os picos entre amostras;
  - resultado: MP3 de −11,3 a −11,4 LUFS, LRA de 1,1 a 2,1 LU, true peak de −0,2 a −0,4 dBTP.
- **Rádio** (`src/audio/music.ts`):
  - **Memória:** a próxima música era decodificada assim que a atual começava. Com músicas de 3 minutos, isso daria cerca de 150 MB de áudio, a cerca de 70 MB por música. Agora a busca acontece nos últimos 45 s, e no headless `ready` mostra só a música que toca.
  - **NOW PLAYING:** antes, sumia embaixo do NOW LOADING; agora aparece quando a tela sai (`unannouncedTrack` em `src/main.ts`).
- **Headless sem som:**
  - novo cenário `music` com `--races=4`: as quatro músicas tocam em sequência, uma por corrida, e cada uma mostra o NOW PLAYING com nome e katakana sobre o semáforo de largada; 41 a 45 FPS, 0 erros de console;
  - `smoke`: corrida e drift de freio, 41 FPS, 0 erros.
- **Créditos:** `dist/assets/CREDITS.txt`, `docs/credits.md` e os créditos do jogo (a frase antiga "trilha Coast FM sintetizada no navegador" virou a rádio eurobeat com os quatro nomes).
- **Testes:**
  - `tests/eurobeat-generator.test.ts`: as músicas do jogo, uma de cada estilo e todas diferentes, com manifesto e arquivos conferidos contra a playlist;
  - `tests/eurobeat.test.ts`: as antigas saíram do jogo, e o compositor delas continua;
  - `tests/music-radio.test.ts`: a busca da próxima música só nos últimos 45 s.
  - Resultados: `npm test` 384/384, `npx tsc --noEmit -p .` ok, `npm run build` ok.

## R290 · Gerador de jazz neo noir, separado do eurobeat, para os menus futuros (2026-12-04)

- **Pedido:** "Vamos criar um outro gerador de músicas, será focado em músicas de jazz neo noir, mais calmas, vamos usar em outros menus no futuro, por enquanto quero outro gerador dentro da developement, deixe em uma subpasta separada do anterior , capture bem a vibe do neo noir"
- **Onde:** `development/noir-jazz/` (`moods.ts`, `harmony.ts`, `titles.ts`, `compose.ts`, `instruments.ts`, `synth.ts`, `render-noir.mjs`, `README.md`), com `npm run noir`. Do eurobeat, só importa os filtros, osciladores e o medidor de loudness; nenhum arquivo de `development/music/` mudou. Nada entra no jogo: tudo sai em `development/output/noir-jazz/`.
- **Vibe:** quatro climas:

  | Clima | BPM | Som |
  | --- | --- | --- |
  | `smoke` | 50–62 | doom jazz |
  | `rain` | 62–76 | balada com swing e trompete com surdina |
  | `neon` | 68–86 | neo noir sintético, com pad anos 80 e bateria eletrônica em meio tempo |
  | `velvet` | 78–92 | lounge, com vibrafone, walking bass e ride |

  Todos em tom menor, com:
  - acordes estendidos: m9, m11, m(maj9), m6/9, ø7, 7♭9, 7alt, maj7♯11;
  - voicings sem fundamental com condução de vozes;
  - forma AABA com solo, tema de suspiro e sons da cidade (chuva, vinil, trânsito, sirene, trovão, carro);
  - master de fita: saturação, wow e flutter, sala longa e −16 LUFS.
- **Vitrine** (`npm run noir`, 52 s com 4 processos):

  | Música | Clima | BPM | Tom | Melodia | Duração |
  | --- | --- | --- | --- | --- | --- |
  | LOBBY CONFESSION | smoke | 56 | F menor | tenor | 2:34 |
  | EMPTY HARBOR | rain | 72 | G menor | trompete | 3:33 |
  | LAST LETTER | neon | 75 | C♯ menor | sintetizador | 3:25 |
  | BROKEN SUBWAY | velvet | 88 | G♯ menor | tenor | 2:55 |

  Também foi renderizado o lote `--generate=8 --seed=2900`, em 109 s.
- **Medidas:**
  - **loudness:** WAV em −16,0 LUFS e MP3 em −16,3 LUFS (`ebur128`), nas 12 músicas;
  - **pico:** de −2,4 a −4,8 dBFS;
  - **LRA:** de 2,6 a 7,4 LU;
  - **emenda do loop:** salto de 0,001 a 0,013, contra passos normais de até 0,016 a 0,040 nos últimos 0,1 s;
  - **espectro, em relação a 1 kHz:** de −4 a −11 dB em 4 kHz e de −11 a −17 dB em 8 kHz (escuro, como o noir pede);
  - **duração:** o arquivo tem exatamente as amostras do manifesto.
- **Equilíbrio**, medido com cada grupo renderizado sozinho antes do master:
  - **antes:** o tenor estava 8 dB acima do trompete com surdina, o piano 5 dB abaixo do Rhodes, o shaker em −50 LUFS e o ride do lounge em −41;
  - **depois:** melodia em cerca de −17, teclado em −24, baixo em −21, toques de bateria em −33, ride em −30 e cidade de −32 a −38 (`MIX` e `LEVEL` em `synth.ts`).
- **Melodia:**
  - **correções:** a cadência segurava notas que chocavam com o acorde seguinte; agora a nota fica num tom comum aos dois acordes ou para na troca. As caídas do sax e do trompete diminuíram para 1 a 3 semitons;
  - **tema:** é o mesmo em todo A;
  - **vitrine:** de 7 a 9 notas diferentes no primeiro tema e de 4% a 12% de notas repetidas.
- **Títulos:**
  - a vitrine sorteou AFTER THE RAIN, um standard famoso. Ele entrou em `KNOWN_TITLES`, junto com cerca de 60 outros títulos de jazz, noir e canções de chuva e de noite;
  - o título da vitrine mudou para BROKEN SUBWAY, e a música ficou igual, porque o título tem um sorteio próprio.
- **Testes:**
  - `tests/noir-jazz.test.ts`, 12 testes: lote, escolhas forçadas, títulos, forma e loop, harmonia e voicings, melodia, swing, baixo, bateria, cidade, render a 8 kHz (−16 LUFS, teto, loop sem emenda) e linha de comando;
  - `npm test` 396/396, `npx tsc --noEmit -p .` ok, `npm run build` ok;
  - headless `smoke` sem som, 0 erros de console. O jogo não mudou.
- **Documentação:**
  - `development/noir-jazz/README.md`;
  - `development/README.md`;
  - o README: a seção de som e a tabela de comandos;
  - skill nova `rosso-noir-jazz`, com a skill `rosso-music` apontando para ela.

## R291 · Os dois geradores de música no estúdio de áudio: development/audio-studio/eurobeat e noir-jazz (2026-12-04)

- **Pedido:** "Deixe os dois geradores de músicas em subpastas em development/áudio-studio e uma para eurobeat e uma para o noir jazz"
- **Pastas:**
  - `development/music/` → `development/audio-studio/eurobeat/`;
  - `development/noir-jazz/` → `development/audio-studio/noir-jazz/`;
  - `development/audio-studio/README.md`, novo: índice dos dois geradores, o que é compartilhado, os testes e a receita para um gerador novo.
  As pastas antigas não existem mais, e nada ficou duplicado. A pasta se chama `audio-studio`, sem acento, porque acento costuma quebrar scripts, terminal, git e URLs. O README do estúdio explica como renomear para `áudio-studio`.
- **Código ajustado:**
  - `render-music.mjs` e `render-noir.mjs`: a raiz do projeto sobe três pastas; o `generated` do manifesto e do catálogo e as mensagens trazem o caminho novo;
  - imports do noir: `../eurobeat/eurobeat.ts` e `../eurobeat/synth.ts`;
  - `package.json`: `npm run music` e `npm run noir` apontam para as pastas novas, com as mesmas opções;
  - imports e caminhos dos scripts em `tests/eurobeat.test.ts`, `tests/eurobeat-generator.test.ts` e `tests/noir-jazz.test.ts`;
  - comentários em `src/audio.ts` e `src/audio/music.ts`; caminhos em `dist/assets/CREDITS.txt` e `docs/credits.md`.
  As saídas não mudaram de lugar: `development/output/music/` e `development/output/noir-jazz/`.
- **O som não mudou.** Antes da mudança foram guardadas cópias dos arquivos; depois, tudo foi renderizado de novo do lugar novo. Os 34 arquivos saíram **iguais byte a byte** (`cmp`):
  - os 10 MP3 de `dist/assets/audio/music/`: as 4 músicas do jogo e os 6 efeitos de corrida;
  - os 4 WAV de `source-assets/audio/music/`;
  - as 4 músicas antigas do `--legacy`, em WAV e MP3;
  - as 4 músicas da vitrine do noir, em WAV, MP3 e prévia de 30 s.
  No `eurobeat.json`, só a linha `generated` mudou. No catálogo do noir, só o tempo de render (`seconds`).
- **Verificações:** `npx tsc --noEmit -p .` ok, `npm test` 396/396, `npm run build` ok, headless `smoke` sem som com 0 erros de console.
- **Documentação:**
  - README: a seção de som, a tabela de comandos e a linha de `development/`;
  - `development/README.md`: a tabela de pastas e uma seção `audio-studio/` com as duas subpastas;
  - os READMEs dos dois geradores;
  - as skills `rosso-music` e `rosso-noir-jazz`: caminhos novos e a lição da mudança de pasta.

## R292 · Vácuo refeito no espírito do NFS Underground 2: contador DRAFTING, túnel de vento e riscos de ar (2026-12-04)

- **Pedido:** "Refaça os efeitos de de vácuo, quero algo mais Need for speed underground 2"
- **Referência:** no NFSU2, o vácuo (*drafting*) aparece como style points que crescem quanto mais tempo você fica atrás do carro (e enchem o nitro), e a sensação de velocidade vem do desfoque forte nas bordas. A arte e os textos daqui são originais; o jogo não tem nitro, então os pontos vão para a skill chain.
- **Antes (R254):**
  - 12 filetes de ar contornando o carro pelo teto e pelas laterais;
  - linhas de anime 45% mais densas e azuladas;
  - um aviso SLIPSTREAM só no duelo;
  - um duplo ping ao encher a carga;
  - a skill SLIPSTREAM, 300 pontos a cada 1,5 s de vácuo, com espera de 4 s.
- **Depois:**
  - **Contador DRAFTING** (`src/draftRun.ts`, `src/ui/draftMeter.ts`), embaixo, no centro:
    - etiqueta cromada entre chevrons que acendem com a carga;
    - pontos subindo, 140 por segundo com carga cheia, até 60% a mais perto de 300 km/h, no máximo 3.000, de 10 em 10;
    - 0,7 s de tolerância fora do vácuo;
    - ao sair, um +N dourado e a skill DRAFTING com esses pontos na corrente;
    - menos de 1,2 s ou uma batida não pagam nada.
    No navegador, em cerca de 4 s de carga cheia, o contador chegou a 520–550 e depositou +590 e +660. Vale no CHALLENGE e no duelo; o aviso SLIPSTREAM do duelo saiu.
  - **Túnel de vento** (`POST.draftBlur`): desfoque radial de 0,045 contra 0,028 do de velocidade, começando a 0,12 da altura da tela a partir do centro (o de velocidade começa a 0,22), com bordas mais frias e até 22% mais escuras. Por cima, uma vinheta fria em CSS: opacidade 0,45 com o pós-processamento e 0,8 na qualidade leve.
  - **Riscos de vento** (`src/render/draftStreaks.ts`, no lugar de `draftWake.ts`):
    - 84 riscos que saem estreitos 11 m à frente do bico e vão até 12 m atrás da traseira, passando pela câmera;
    - cone de 0,4 da largura do carro na frente até 1,35 atrás;
    - o ar corre a 42% da velocidade do carro, e cada risco mede 0,8 m mais 0,045 m por m/s (3,9 m a 250 km/h);
    - cabeça brilhante, cauda apagando, nunca abaixo de 0,22 m e sumindo antes de 1,6–4,2 m da lente;
    - também no rival.
  - **Câmera** (`DRAFT_CAM`): FOV até +4° e uma trepidação de ar leve, de até 0,0017 rad.
  - **Linhas de anime:** brancas de novo, com só 12% a mais no vácuo.
  - **Som:** o sopro de túnel do R254 continua. O duplo ping deu lugar a dois sons do contador: o carro sugado ao começar e o depósito (ar soltando, metais e sinos, mais cheio a partir de 1.500).
- **Problemas achados nas capturas e corrigidos:**
  - **Tela inteira azul-clara:** com os riscos visíveis, o quadro 3D sumiu, com 0 erros de console. Era `pow(1 - fim, 1,4)` com o fim interpolado passando de 1: o NaN de um pixel virou a tela toda pelo bloom. Agora há `max(0, …)` e o vetor lateral é protegido.
  - **Rótulo cinza:** o gradiente recortado no texto com `filter` saía cinza no Chrome. Agora é branco com brilho em `text-shadow`.
  - **"+N" apagado:** a classe `held` continuava ligada depois do depósito.
  - **Barras grossas:** riscos colados na câmera viravam barras; o desvanecimento perto da lente foi de 0,8–2,5 m para 1,6–4,2 m.
  - **FPS:** a vinheta em tela cheia era repintada a cada mudança de opacidade (22,2 FPS com vácuo contra 26,8 sem). Com `will-change: opacity`, ficou em 28,2 com vácuo contra 25,2 sem, na mesma rodada headless (SwiftShader, com ruído).
- **Duelo de verdade** (`draft-duel`), atrás do rival na mesma faixa:
  - a carga chegou a 0,55, o contador apareceu e o vácuo curto não pagou;
  - o contador não bate na distância restante, no mapa nem no quadro do rival.
- **Disco cheio no meio do pedido:** os perfis do Chrome guardados pelo harness (319, cerca de 14 GB, só da sessão) foram apagados com autorização do usuário. O `close()` do driver agora apaga o perfil de cada rodada (`--keep-profile` mantém), e `game.logs()` mostra o console completo.
- **Testes:**
  - `tests/slipstream-fx.test.ts` reescrito, com 12 testes: a corrida do contador (início, pontos, carga, velocidade, teto, tolerância, depósito, curta e batida), a skill chain, chevrons e números, geometria e brilho dos riscos, túnel, câmera, linhas, sons e ligações;
  - `tests/slipstream.test.ts`: a skill DRAFTING só paga ao sair do vácuo;
  - `npm test` 402/402, `npx tsc --noEmit -p .` ok, `npm run build` ok;
  - headless sem som: `smoke`, `draft` e `draft-duel`, todos com 0 erros de console.

## R293 · 30 FPS no mínimo: benchmark, governador de quadros e quadros mais baratos (2026-12-05)

- **Pedido:** "Precisamos garantir sempre uma taxa de 30 fps momo benchmark"
- **Máquina:** Chrome headless sem som, GPU integrada Intel (ANGLE, Direct3D 11), janela 1920×1080, tela de 60 Hz. Como o navegador cadencia os quadros pela tela, um quadro dura 16,7, 33,3 ou 50 ms. Um "1% low" de 29,9 quer dizer que 99% dos quadros saíram em até dois quadros de tela, ou seja, a 30 FPS ou mais.
- **Benchmark** (`npm run bench`, `development/headless/scenarios/bench.mjs`):
  - **Cenas:** costa com trânsito, drift longo (fumaça, faíscas e fogo), vácuo, batida a 240 km/h, Tsukimi, Hanafubuki (pétalas), Shiosai, Miami, highway e um SP BATTLE com o rival ao lado.
  - **Medição:** cada cena é medida dentro da página (tempo entre quadros, sem tráfego do DevTools), por 6 s depois de 3 s de aquecimento. O relatório traz a média, o 1% low (1000 / percentil 99), o pior quadro, a fatia abaixo de 30 FPS, o passo do governador, o buffer, as chamadas de desenho, a memória da GPU e o uso da GPU por outros programas.
  - **Critério:** falha se a média ou o 1% low de alguma cena ficar abaixo de 30, com o percentil 99 no máximo em 34,5 ms.
  - **Saída:** grava `bench.md` e `bench.json`.
- **Antes** (governador inexistente, qualidade alta cheia; `development/output/bench-base-1080`): 17–24 FPS de média e 1% low de 8–13 em todas as cenas, com 40–99% dos quadros abaixo de 30 FPS.
- **Depois:**

  Cada célula traz FPS médio / 1% low (o pior quadro, quando indicado).

  | cena | antes, passo 0 | depois, passo 0 sem governador | depois, com governador (padrão) | passo e buffer | qualidade leve |
  | --- | --- | --- | --- | --- | --- |
  | coast | 17,6 / 8 | 29,4 / 20 | 49,6 / 29,9, pior 33,5 ms | 3→3 (1344×756) | 59,3 / 30 |
  | drift | 23,6 / 12 | 28,5 / 20 | 49,1 / 29,9, pior 33,6 ms | 4→4 (1190×669) | 59,5 / 59,2 |
  | draft | 18,7 / 10 | 34,6 / 20 | 56,4 / 29,9, pior 33,5 ms | 5→5 (1056×594) | 60 / 59,5 |
  | crash | 23,9 / 10 | 36,8 / 29,8 | 56,3 / 29,9, pior 33,4 ms | 5→6 (960×540) | 60 / 59,2 |
  | touge | 17,1 / 8 | 34,2 / 29,8 | 59,8 / 59,2, pior 33,2 ms | 5→4 (1190×669) | 60 / 59,2 |
  | sakura | 18,2 / 13,3 | 33,5 / 20 | 50,5 / 29,9, pior 33,6 ms | 3→3 (1344×756) | 57,5 / 29,9 |
  | shiosai | 21,3 / 10 | 35,3 / 29,9 | 51,1 / 29,9, pior 33,5 ms | 2→2 (1497×842) | 60 / 59,2 |
  | miami | 19,2 / 10,9 | 35 / 29,9 | 55,8 / 29,9, pior 33,5 ms | 3→3 (1344×756) | 60 / 59,5 |
  | highway | 17,1 / 9,2 | 32 / 20 | 56,3 / 29,9, pior 33,5 ms | 4→4 (1190×669) | 60 / 59,5 |
  | duel | 19 / 10 | 31,3 / 20 | 60 / 59,5, pior 16,9 ms | 5→5 (1056×594) | 58,8 / 29,9 |

  - **Com governador:** 0,0% de quadros abaixo de 30 FPS em todas as cenas, nas duas rodadas do dia (`bench-r293-a` e `bench-r293-b`, nenhuma cena precisou ser medida de novo). Outros programas usaram de 0 a 2% da GPU.
  - **Qualidade leve:** todas as cenas no passo 0 (1920×1080 cheio); só o duelo desceu um passo, para 1689×950.
  - **Sem governador:** o custo bruto da qualidade alta caiu cerca de 60% em tempo de quadro (de 17–24 para 28,5–36,8 FPS), mas metade das cenas ainda fica abaixo de 30 nessa GPU em 1080p cheio. Por isso o governador é a garantia, e a qualidade escolhida é o teto dele.
- **Governador de quadros** (`src/render/frameGovernor.ts`, aplicado em `src/main.ts` e em `RaceRenderer.setLoad`):
  - **Passos:** oito, de 0 (a qualidade escolhida) a 7: resolução de 100% a 45%; MSAA de 4 para 2 e para 0; vidro fosco do HUD desligado a partir do passo 4; alcance do cenário e do trânsito até 62%; fumaça até 60% das baforadas, cada uma um pouco mais opaca.
  - **Descida:**
    - média acima de 34 ms ou mais de 2,5% de quadros lentos em 2 s custa um passo;
    - mais de 10% em 1 s também;
    - a margem perto do limite (média acima de 24 ms com quadros ainda a 60) também desce;
    - abaixo de 20 FPS, desce dois passos.
  - **Momentos pesados:** em drift ou com o rival a menos de 40 m, o julgamento é em 1 s e não se sobe por 20 s.
  - **Subida:** só depois de 8 s com média abaixo de 17,5 ms.
  - **Sem oscilar:** um passo abandonado menos de 6 s depois de conquistado fica bloqueado por 12, 24, 48 s, até 120 s.
  - **Entre corridas:** o passo fica salvo por qualidade (`rosso-load-high` e `rosso-load-low`).
  - **Ignorado:** a tela de carregamento, o VS, a pausa e quadros acima de 250 ms.
- **Quadros mais baratos.** No perfil de CPU, o processo da GPU, que traduz as chamadas WebGL, era o gargalo, não os pixels:
  - **Sombra do carro** em uma ou duas chamadas, não uma por peça (`src/render/shadowProxy.ts`): eram cerca de 50 chamadas só para o carro do jogador.
  - **VAO próprio** para cada malha instanciada que divide uma geometria (`src/render/instanceGeometry.ts`): cerca de 200 chamadas WebGL a menos por quadro.
  - **Peças pequenas do trânsito** só de perto (`TRAFFIC_DETAIL`): menos de 0,6 m até 110 m, menos de 1,4 m até 260 m.
  - **Sampler da sombra** sem o segundo upload de uniform: cerca de 170 chamadas a menos por quadro.
  - **Linhas de anime** desenhadas no quadro WebGL, não num canvas por cima.
  - **Leitura de oclusão do sol** desligada à noite.
  - **Fumaça invisível** descartada no vertex shader.
  - **HUD:** ponteiros, marcadores, contadores e barras em camadas próprias, com os estilos escritos só quando mudam.
- **Engasgos de primeira vez:**
  - **Shaders:** todos os programas da corrida, com a sombra, são usados uma vez sob o NOW LOADING. Antes, a primeira vez de cada programa no meio da corrida custava um quadro de 80–280 ms.
  - **Sobreposições:** corte do rival, título de batida, onomatopeias e o celular são desenhados invisíveis por cerca de 1 s no carregamento (`src/ui/warmOverlays.ts`). Antes, a primeira vez custava 70–100 ms.
- **As falhas de madrugada** (`bench-gov10` a `bench-gov18`, de 0 a 4 cenas falhando por rodada, já no passo 7) não eram do jogo:
  - **Isoladas,** as mesmas cenas no passo 7 ficam presas em 60 FPS: highway 59,9, drift 60, Miami 60, sem nenhum quadro acima de 36 ms.
  - **Tempo:** 2,5 min na mesma cena não derrubam nada (58–60 FPS em 12 rodadas).
  - **Troca de circuitos:** seis rodadas trocando de circuito não acumulam carga (geometrias e texturas estáveis).
  - **Quadros longos:** os de 50 ms aparecem em rajadas esporádicas, com o JS do quadro em 6–10 ms, como em qualquer outro. A causa é a GPU dividida com outros programas, como outra rodada headless ou um vídeo.
  
  Por isso o bench agora mede o uso da GPU pelos outros programas (`development/headless/gpuLoad.mjs`, via WMI, porque os nomes dos contadores mudam com o idioma do Windows) e mede uma vez mais a cena que falha, guardando as duas medições. O caminho da nova medição foi testado com `--min=59`, que força a falha (`bench-r293-retrytest`).
- **Desempenho da CPU:** no highway, o JS de um quadro gasta 5,3 ms em média (p99 de 8,1 ms) e a CPU fica 51% ociosa (`profile`, passo 7).
- **Observação:** cada volta por seis circuitos deixa 5 geometrias a mais na GPU (4174 → 4199 em cinco voltas). É desprezível e não foi corrigido neste pedido.
- **Visual e handling:** nenhuma mudança do R293 está em `src/physics/` (o governador só mexe na renderização, no HUD e na fumaça), e os testes de física, determinismo e fuzz passam. Na qualidade escolhida, o visual é o mesmo; o governador só reduz a carga quando a máquina não aguenta. O smoke mostra sombra, fumaça e HUD normais.
- **Testes:**
  - `tests/frame-governor.test.ts`, com 14 testes: passos, 60 e 30 FPS estáveis, descida em 2 s e dupla abaixo de 20 FPS, margem perto do limite, momentos pesados, um engasgo isolado não conta, subida só com folga e nunca acima da qualidade, bloqueio contra oscilação, pausa no começo de cada cena, desligado, janela de quadros e o critério do benchmark;
  - `npm test` 416/416, `npx tsc --noEmit -p .` ok, `npm run build` ok;
  - headless sem som: `smoke` (60 FPS), `bench` (alta duas vezes, leve uma, passo 0 sem governador uma), `profile` e as sondas de engasgos, todos com 0 erros de console.

## R295 · Trânsito com pool de corpos e bolha (Object Pooling + Traffic Bubble) (2026-12-05)

- **Pedido:** "Vamos mudar o sistema de gerenciamento de tráfego, salve nas specs e implemente", com a especificação completa: pool de entidades físicas separado dos carros lógicos, bolha com zonas de preparação, ativa, retenção e inativa, distâncias dinâmicas, histerese, parâmetros centralizados, métricas de debug e validação com as mesmas seeds. A regra: "otimizar como o jogo funciona internamente, sem alterar como ele é jogado".
- **Arquitetura encontrada:**
  - **Carros lógicos** (`src/traffic.ts`): esteira com seed, todos andando a cada passo e reciclados à frente. Desenho, sons, ultrapassagens, quase-acidentes, vácuo e a IA do rival leem estes carros.
  - **Corpos físicos** (`src/physics/vehicle.ts`): antes, um corpo cinemático com collider por carro lógico, vivo a corrida inteira e movido a cada passo, mesmo a um quilômetro do jogador. No expert eram 36 corpos.
  - **Renderização:** os lotes instanciados já eram um pool de vagas por quadro desde o R293. Por isso, nada muda no desenho.
- **O que mudou** (`src/physics/trafficPool.ts`, puro e testável; ligado ao mundo em `createCarWorld`):
  - **Pool:** `min(20, carros do percurso)` corpos, nenhum sem trânsito, criados no primeiro reset depois dos carros pilotados.
    - Corpo livre: estacionado a y −40, longe no eixo z, desligado e sem grupos de colisão.
    - Ciclo: livre → reservado (posto sobre o carro, sem contato) → ativo (contato com o jogador depois de um passo) → liberando → livre.
    - Esgotado, cresce de 4 em 4, com contagem e registro, sem nunca deixar um carro relevante sem corpo.
  - **Bolha:** medida ao longo da pista a partir de cada carro pilotado (o jogador e, no duelo, o rival).
    - Ativa: de −40 m a +40 m. Preparação: até +80 m.
    - As bordas se afastam pela velocidade de aproximação, mais 15 m/s, projetada em 1,5 s.
    - Retenção: 30 m a mais antes de soltar.
    - Um carro mantém o corpo por 2,5 s depois de uma batida e enquanto toca algo.
    - A bolha é julgada a cada 6 passos (20 vezes por segundo), e os corpos ativos seguem os carros a cada passo.
  - **Parâmetros:** todos em `TRAFFIC_POOL` (capacidade, expansão, distâncias, margem, intervalo, distância dinâmica, visualização, ligado/desligado).
  - **Debug, só com `?debug`:**
    - painel com uma linha do pool, uma de zonas e tempos e a faixa da bolha de −300 m a +900 m;
    - `getState().trafficPool`;
    - `__rossoDebug.trafficPool(ligado, faixa)` e `__rossoDebug.trafficCars()`.
- **Armadilha encontrada e corrigida:**
  - **Sintoma:** na primeira versão, o pool era criado com o mundo, antes do carro do jogador, e 9 de 13 situações mudavam.
  - **Causa:** o Rapier orienta o par de contato pela ordem dos handles dos colliders, e a orientação invertida muda o resultado das batidas.
  - **Correção:** com o pool criado depois dos carros pilotados, as corridas ficaram idênticas. `development/perf/traffic-diverge.ts` mostra o passo e os contatos.
- **Antes e depois, com as mesmas seeds e os mesmos comandos** (`node --import tsx development/perf/traffic.ts --seconds=60 --repeat=3`, Rapier de verdade no Node, melhor de 3; "antes" é o pool desligado, que é o caminho antigo; as outras situações são na costa, expert, com 36 carros):

  | situação | passo antes → depois (ms) | p99 antes → depois | corpos | colliders | pico do pool | resultado |
  | --- | --- | --- | --- | --- | --- | --- |
  | cruzeiro (costa, normal) | 0,0469 → 0,0247 (−47%) | 0,159 → 0,064 | 27 → 21 | 71 → 65 | 4 | idêntico |
  | pé no fundo (highway) | 0,0440 → 0,0276 (−37%) | 0,117 → 0,072 | 35 → 21 | 79 → 65 | 14 | idêntico |
  | devagar | 0,0555 → 0,0239 (−57%) | 0,131 → 0,070 | 37 → 21 | 81 → 65 | 5 | idêntico |
  | parado | 0,0522 → 0,0200 (−62%) | 0,120 → 0,042 | 37 → 21 | 81 → 65 | 5 | idêntico |
  | drift entre os carros | 0,0593 → 0,0275 (−54%) | 0,149 → 0,079 | 37 → 21 | 81 → 65 | 6 | idêntico |
  | zigue-zague no trânsito denso (Miami) | 0,0888 → 0,0349 (−61%) | 0,182 → 0,093 | 37 → 21 | 81 → 65 | 10 | idêntico |
  | batidas (troca de faixa a 6 m, a cada 3 s) | 0,0577 → 0,0311 (−46%) | 0,138 → 0,103 | 37 → 21 | 81 → 65 | 7 | idêntico |
  | contramão | 0,0557 → 0,0295 (−47%) | 0,120 → 0,063 | 37 → 21 | 81 → 65 | 13 | idêntico |
  | serra sem trânsito | 0,0137 → 0,0144 (ruído) | 0,043 → 0,039 | 1 → 1 | 45 → 45 | (sem pool) | idêntico |
  | meia-volta (de frente para o trânsito) | 0,0578 → 0,0306 (−47%) | 0,118 → 0,072 | 37 → 21 | 81 → 65 | 14 | idêntico |
  | duelo (dois carros, Miami) | 0,0989 → 0,0478 (−52%) | 0,207 → 0,109 | 38 → 22 | 94 → 80 | 16 | ENGINE ORDER |
  | recomeços (a cada 12 s) | 0,0548 → 0,0240 (−56%) | 0,119 → 0,059 | 37 → 21 | 81 → 65 | 7 | idêntico |
  | trocas de circuito (a cada 15 s) | 0,0596 → 0,0265 (−56%) | 0,141 → 0,068 | 37 → 21 | 81 → 65 | 6 | idêntico |

  - **Idêntico:** a assinatura de tudo o que o jogador sente é igual, amostra por amostra, a cada meio segundo de 60 s. Ela inclui posição, velocidade, guinada, batidas, quase-acidentes, ultrapassagens, pontos, respawns e o próprio trânsito.
  - **ENGINE ORDER:** o duelo se separa aos 6,5 s, num passo em que dois contatos de guard rail começam juntos. O Rapier os resolve na ordem em que o broad phase os encontra, e essa ordem segue a árvore de todos os colliders do mundo. O controle, que é o jogo **sem** o pool mas com uma caixa estática a 9 km de qualquer estrada, se separa do original no mesmo passo e com o mesmo valor. A diferença é do motor diante de qualquer mudança no mundo, não do pool.
  - **Expansões:** nenhuma em todas as situações. O maior pico foi de 16 corpos, no duelo, para uma capacidade de 20.
  - **Sessão longa** (`--runs=restarts,circuits --seconds=600`): 10 minutos com recomeços a cada 12 s, idênticos com o pool ligado e desligado. Foram 650 vínculos, 643 deles reaproveitando corpos, com 21 corpos no máximo e nenhum crescimento. A troca de circuito ficou idêntica e estável.
- **No jogo de verdade** (cenário headless `traffic`, sem som, costa expert com 36 carros lógicos):
  - **Corpos presos:** 3,1 em média, com pico de 8, contra 36 com o pool desligado.
  - **Tempo:** o pool custa de 0,002 a 0,045 ms por passo.
  - **Lotes de trânsito desenhados:** 127,7 contra 130,5. A diferença vem do tempo real, que não é travado; os carros desenhados são os mesmos carros lógicos.
  - **Cobertura:** em nenhuma amostra houve carro a menos de 30 m sem corpo, e o pool não cresceu.
  - **Capturas:** `panel-cruise`, `panel-stopped` e `panel-drift` mostram o painel com a faixa da bolha.
- **FPS:** `npm run bench` passa, com todas as cenas a 30 FPS ou mais e 0 erros de console (`development/output/bench-r295`). O passo de física custa uma fração de milissegundo num quadro de 16,7 ms, então o ganho não aparece no FPS. Ele aparece no tempo de física medido acima.
- **Limitações:**
  - **Replay em passo travado de um duelo:** pode se separar depois de dois contatos simultâneos, pelo motivo acima. No jogo, nenhuma corrida é repetida passo a passo, porque o tempo real já varia de uma rodada para outra.
  - **Capacidade:** a capacidade inicial não diminui durante a corrida. Um crescimento vale até a troca de circuito, que cria um mundo novo.
  - **Modelo `?model=legacy`:** não tem corpos, e o pool fica nulo.
  - **Memória da renderização e do áudio:** ficam para o R294.
- **Testes:**
  - `tests/traffic-pool.test.ts`, com 12 testes:
    - zonas pela distância na pista e pela velocidade de aproximação;
    - ciclo de vida sem tocar no carro lógico;
    - corpo preso antes do alcance a 300 km/h contra um carro a 140 km/h na contramão;
    - histerese;
    - batida e contato mantêm o corpo;
    - expansão registrada;
    - nada duplicado nem herdado;
    - troca de percurso e corrida nova;
    - a mesma corrida, bit a bit, com o pool ligado e desligado (zigue-zague, batidas, contramão, serra);
    - carros longe sem corpo e recomeços sem crescer;
    - desligar e ligar no meio da corrida;
    - duelo com a bolha seguindo os dois carros.
  - `npm test` 428/428, `npx tsc --noEmit -p .` ok, `npm run build` ok.
  - Headless sem som: `traffic`, `smoke` (56 FPS) e `bench`, todos com 0 erros de console.

## R294 · Memória com as estratégias de Burnout 3 e Need for Speed (2026-12-05)

- **Pedido:** "Use estratégias conhecidas de outros jogos clássicos de corrida como burnout 3 e needs for speeds para gerenciar a memória de jeitos inteligentes". Os critérios: levantamento medido, cada estratégia com o porquê e o ganho, nada de engasgo, pop-in ou mudança de visual, handling ou jogabilidade, memória estável numa sessão longa.
- **Cada técnica explicada em `.docs/technical/`** (R297): `music-streaming.md`, `release-on-unload.md`, `gpu-meter-leak-census.md`, `long-session-soak.md`, `material-per-mesh-kind.md`, `engine-audio-release.md` e `allocation-rate.md`.
- **Levantamento** (cenário `memory`, uma corrida por circuito, depois de dois GCs; heap e ArrayBuffers do V8, recursos do three.js, bytes pedidos ao WebGL com `?debug&meter`, áudio decodificado e o processo da GPU do Chrome pelo WMI):

  | circuito | heap | ArrayBuffers | geometrias | texturas | WebGL | gravações de motor | música | processo da GPU |
  | --- | --- | --- | --- | --- | --- | --- | --- | --- |
  | título | 33,9 MB | 48,0 MB | 1.496 | 319 | 208,1 MB | | | 947 MB |
  | costa | 47,5 MB | 49,1 MB | 4.174 | 340 | 201,6 MB | 22,2 MB | 17,3 MB | 1.310 MB |
  | Tsukimi | 45,3 MB | 58,6 MB | 2.958 | 362 | 256,0 MB | 24,2 MB | 17,3 MB | 1.279 MB |
  | Hanafubuki | 52,4 MB | 60,9 MB | 4.071 | 356 | 218,4 MB | 22,2 MB | 17,3 MB | 1.331 MB |
  | Shiosai | 43,8 MB | 49,9 MB | 2.790 | 346 | 205,6 MB | 24,2 MB | 17,3 MB | 1.250 MB |
  | Miami | 48,4 MB | 53,5 MB | 2.829 | 364 | 203,8 MB | 22,2 MB | 17,3 MB | 1.292 MB |
  | highway | 51,9 MB | 53,5 MB | 2.612 | 371 | 193,3 MB | 22,1 MB | 17,3 MB | 1.257 MB |

  - **WebGL na costa, por tipo:** buffers 40,7 MB, imagens 78,9 MB, alvos de renderização 59,7 MB e renderbuffers 32,1 MB. Fora da GPU ficam 16,8 MB de cópias dos dados e 38,0 MB de imagens decodificadas.
  - **Música antes do R294:** de 61,1 a 66,3 MB por circuito, a maior coisa da página.
  - **Modelos detalhados:** um só em corrida (o do jogador), em todos os circuitos.
- **Estratégias, com o porquê e o ganho:**
  1. **Música em streaming** (a Crash FM do Burnout 3 e o EA Trax do NFS liam a trilha do disco por um buffer pequeno). A rádio decodifica só o bloco de 12 s que toca e os dois seguintes (`src/audio/music.ts`). Os blocos são gerados por `development/audio-studio/eurobeat/chunk-music.mjs`, também rodado por `npm run music`: 16 ou 17 por música, com 0,5 s de sobreposição de cada lado, 20 MB em `dist/assets/audio/music/chunks/`.
     - **Antes:** 61 a 66 MB, e cerca de 130 MB nos últimos 45 s, quando a próxima música também era carregada.
     - **Depois:** de 13,6 a 18,3 MB no jogo, com pico de 5 blocos e 20,9 MB perto de uma troca de música.
     - **Fidelidade:** a rádio renderizada pelo próprio Chrome (cenário `radio`) dá SNR de 146,5 dB contra a soma ideal dos blocos em 195 s e 16 fronteiras, com erro máximo de 1,26·10⁻⁷: nenhum buraco nem clique. Os blocos têm o comprimento exato e ficam tão perto do master quanto o MP3 inteiro (20,3–20,6 dB nos dois; o valor baixo é o corte de agudos do LAME a 192 kbps).
  2. **Descarte por evento** (o Burnout 3 monta cada evento e descarta o anterior inteiro). O jogo já descartava o circuito e os carros que saíam (R120). O censo achou dois vazamentos:
     - **`InstancedMesh`:** `world.dispose()` liberava geometrias e materiais, mas não os buffers de instância (matriz e cor), que o three.js só solta em `InstancedMesh.dispose()`. Ficavam na GPU de 450 (highway) a 3.100 (costa) buffers a cada troca de circuito. Agora `disposeObject` chama o `dispose()` de cada `InstancedMesh` (`src/render/dispose.ts`).
     - **Sombra do rival:** a geometria da sombra em proxy (R293) do carro do rival ficava a cada corrida. Agora `clearRivalBody()` (`src/renderer.ts`) a libera com os materiais. A geometria ganhou um nome (`shadow-proxy <modelo>`), para o censo apontar.
  3. **Orçamento medido** (os consoles mediam cada tipo de memória contra um orçamento nas versões de desenvolvimento). `src/render/gpuMeter.ts`, só com `?debug&meter`, conta os bytes pedidos ao WebGL por tipo. `__rossoDebug.leaks()` lista as geometrias que ficaram na GPU sem nenhum objeto da cena usando, agrupadas pelo nome. Foi assim que os dois vazamentos apareceram.
  4. **Gravações de motor reivindicadas.** Num duelo, o motor do rival soltava as gravações que não usava, inclusive as do jogador. O banco do jogador continuava tocando delas, mas a biblioteca as esquecia, e um novo pedido de uma delas decodificava uma segunda cópia. Agora cada voz de motor reivindica as suas (`claim` em `src/audio/assets.ts`), e uma gravação reivindicada nunca é solta.
  5. **Um material por tipo de malha.** O mesmo material desenhado por uma malha comum e por uma instanciada faz o three.js trocar de programa a cada mudança de tipo: reavalia o programa, refaz a lista de uniforms e reenvia todos eles. As malhas comuns do branco das faixas, do metal dos pórticos e da lanterna do farol da Shiosai ganharam cópias próprias (`src/world.ts`, `src/world/shiosai.ts`). Reavaliações por quadro, antes → depois:

     | costa | Tsukimi | Hanafubuki | Shiosai | Miami | highway |
     | --- | --- | --- | --- | --- | --- |
     | 44,7 → 34,3 | 11,8 → 10,0 | 27,0 → 16,0 | 26,2 → 14,0 | 49,3 → 38,7 | 52,4 → 36,0 |

     O que sobra são os materiais transparentes de dois lados (veja os limites), e varia com o trânsito à vista. O número de programas não muda: 212 na costa.

     O lixo das chaves de programa caiu de 2,80 para 2,25 MB/s na costa.
  6. **Lixo por quadro medido** (os consoles não alocavam durante a corrida). O cenário `alloc` mede a taxa com o perfilador de alocação do V8:
     - cruzeiro na costa: 18,06 → 17,17 MB/s (508,8 → 482,9 KB por quadro);
     - drift: 19,62 MB/s depois;
     - coleta de lixo: 0,1% do tempo de CPU no perfil do highway.

     Reescrever o laço para não alocar nada não compensa: o ganho máximo seria esse 0,1%, e o maior alocador é o envio de uniforms do three.js.
  - **Já existiam, e o levantamento confirmou:**
    - carregar por área: só o circuito em uso e o modelo detalhado do carro em uso;
    - streaming do cenário à frente: blocos de 300 m com alcance;
    - pools: partículas, vozes de áudio e corpos do trânsito (R295).

    Cada um tem o seu arquivo em `.docs/technical/`.
- **Sessão longa** (cenário `memory`: os seis circuitos, cada um com um carro, 8 s guiando a cada corrida):

  | | antes (3 voltas, 18 corridas) | depois (4 voltas, 24 corridas) |
  | --- | --- | --- |
  | buffers WebGL no fim | 31.541 (87,0 MB), de 5.009 no título | 8.271 (40,9 MB); da volta 3 para a 4, o mesmo número em cada circuito |
  | processo da GPU | de 931 para 2.035 MB | de 1.149 a 1.256 MB da volta 2 à 4 |
  | censo de vazamentos | +1 por corrida (a sombra do rival) | 2 fixas: o triângulo do pós-processamento e as linhas de velocidade |
  | geometrias da costa | 4.174 → 4.192, subindo | 4.180 nas voltas 2, 3 e 4 |

  - **Critério:** a volta 1 vem antes da primeira visita aos outros circuitos e carros. Os snapshots do heap mostram que o que cresce entre a volta 1 e a 2 é código compilado, programas de shader e os dados de primeira visita: a costa ganha 16,0 MB, e o highway, o último da volta, 2,5 MB. Por isso o cenário agora julga da volta 2 (`--from`) até a última e mostra a primeira visita à parte. Ele falha acima de 8 MB ou de 8 geometrias e texturas.
  - **Da volta 2 à 4, heap + ArrayBuffers:** costa +2,9, Tsukimi +1,9, Hanafubuki +1,6, Shiosai +1,1, Miami +0,7 e highway +1,2 MB. Da volta 3 à 4: +1,4, +0,6, +1,3, +0,5, +0,4 e +1,0 MB. Geometrias, texturas e áudio ficam iguais, e os buffers WebGL ficam idênticos da volta 3 para a 4. Uma sessão anterior, antes das cópias de material e das reivindicações de áudio, deu de +0,9 a +2,6 MB da volta 2 à 4.
  - **Cenário `heap`:** o heap **diminui** 2,5 MB da volta 2 para a 4 (54,4 → 52,0 MB). Pelo caminho de retenção, o maior crescimento é o `bindingStates` do three.js: +1,0 MB em 12 corridas, cerca de 90 KB por corrida (veja os limites).
  - **Resultado do cenário:** passa nos seis circuitos, com 0 erros de console (`development/output/memory-final`).
- **Sem engasgo, pop-in ou mudança:**
  - nenhuma mudança de visual, de handling ou de jogabilidade;
  - as cópias de material têm os mesmos parâmetros e passam pela mesma conversão de cel-shading;
  - as capturas do `smoke` (largada e drift na costa) ficam iguais às do R295;
  - o R294 não cria nada novo durante a corrida, fora os blocos da música, que são pedidos cerca de 26 s antes de tocar.
- **FPS:** o benchmark de 30 FPS **não ficou verificado em 1920×1080**.
  - **1280×720** (`run.mjs bench` sem `--w/--h`, depois do build final): passa, todas as cenas a 30 FPS ou mais (o drift na segunda medição), 0 erros de console (`development/output/bench-r294`).
  - **1920×1080** (`npm run bench`): falha no highway, com 1% low de 20,1 FPS nas duas medições. As outras nove cenas passam, mas o governador fica no passo mais leve em oito delas (`development/output/bench-r294-1080`). O bench do R295, às 12:37 do mesmo dia, passava com os passos de 3 a 7.
  - **A/B no mesmo build, intercalado** (blocos, música inteira, blocos, música inteira; a música inteira tirando `chunks` do manifesto em `dist`): a música em streaming não custa quadros. Na costa deu 55,5 e 47,6 FPS com blocos, contra 42,5 e 41,9 com a música inteira; no highway, 46,5 e 39,3 contra 39,9 e 35,0. As duas versões falharam em alguma cena.
  - **A máquina estava mais lenta:** com metade dos pixels do bench do R295 (864×486 contra 1190×669) e os mesmos triângulos e programas (212 na costa), a GPU do bench ficava em 65–68% de uso. O mesmo build deu de 55,5 a 41,9 FPS na costa em rodadas com minutos de diferença. As mudanças do R294 que rodam a cada quadro só tiram trabalho (menos trocas de programa), e o streaming foi medido no A/B.
  - **Última tentativa:** um `npm run bench` depois do build final foi interrompido pelo Claude Code com o sistema sem memória. Mediu só a costa (48,3 FPS, OK) e a primeira medição do drift (falhou).
  - **Fica para medir:** o `npm run bench` completo em 1920×1080, com a máquina descansada e memória livre.
- **Limitações:**
  - **Vidros:** materiais transparentes de dois lados ainda trocam de programa duas vezes por objeto e por quadro, porque o three.js os desenha em duas passadas. São de 10 a 39 reavaliações por quadro, conforme o circuito e o trânsito à vista. Dividir cada vidro em duas malhas resolveria; fica para quando o tempo de quadro pedir.
  - **`bindingStates` do three.js:** guarda um estado por geometria e por programa, num array esparso que só se compacta pelas regras do V8. Cresceu de 2,39 para 4,75 MB em 24 corridas. Não foi medido além de 24 corridas.
  - **Imagens decodificadas:** os 38 MB de imagens que ficam na memória do navegador servem para refazer as texturas se o contexto WebGL for perdido. Não foram soltos.
  - **Disco:** os blocos da música somam 20 MB, além dos MP3 inteiros, que continuam em `dist`.
  - **Engasgos da música:** o efeito de decodificar um bloco no tempo de quadro não foi medido à parte; o bench passa.
- **Testes:**
  - `tests/memory.test.ts`, com 5 testes:
    - o descarte de um circuito chega a toda `InstancedMesh`, com os buffers de instância;
    - o que `keep` lista não é descartado, malhas instanciadas incluídas;
    - o medidor da GPU conta por tipo o que o WebGL aloca e esquece o que é apagado;
    - o plano dos blocos da música (toda amostra coberta, sobreposição dos dois lados, o último bloco termina com a música);
    - uma gravação que outra voz de motor usa nunca é solta nem decodificada duas vezes.
  - `tests/music-radio.test.ts`: o momento de cada crossfade, a volta ao riff, o pico de blocos (≤ 5), pausa e retomada.
  - `npm test` 437/437, `npx tsc --noEmit -p .` ok, `npm run build` ok.
  - Headless sem som, todos com 0 erros de console: `memory`, `heap`, `alloc` (cruzeiro e drift), `radio`, `music`, `smoke` (57 FPS), `battle`, `bench` e a sonda das trocas de programa.

## R297 · Cada técnica de otimização explicada em .docs/technical (2026-12-05)

- **Pedido:** "Crie um .docs/technical. Cada técnica de otimização explicada em um .md que você escreveu ou está ou vai escrever para otimização, seja técnica de otimização de tráfego entre outras".
- **O que foi feito:** a pasta `.docs/technical/`, com o ponto como no pedido, tem 25 arquivos de técnica e um índice (`README.md`). O índice agrupa por área, com o pedido de origem e um resumo de uma linha:
  - **Física:** pool de corpos e bolha do trânsito (R295).
  - **CPU e GPU do quadro:**
    - do R293: governador de quadros, sombra em proxy, uma geometria por malha instanciada, trânsito instanciado, sampler da sombra sem upload duplicado, linhas de velocidade no WebGL, oclusão do sol desligada à noite, fumaça descartada no vertex shader e HUD em camadas do compositor;
    - do R294: um material por tipo de malha;
    - anteriores: cenário em blocos com alcance e pools de partículas.
  - **Memória:** liberar o que sai de uso, modelo detalhado sob demanda, cache de materiais de cel-shading, música em streaming e gravações de motor só do carro atual.
  - **Áudio:** pool de vozes e música em streaming.
  - **Carregamento:** pré-carga e aquecimento, e pipeline dos modelos dos carros.
  - **Medição:** benchmark de 30 FPS, medidor da GPU e censo de vazamentos, sessão longa medida e taxa de alocação.
- **Cada arquivo** tem as seções O problema, A técnica, Como está no jogo (arquivos, funções e parâmetros com os valores do código), Números, Como verificar e Limites. A referência a jogos clássicos só aparece onde ela existe de verdade.
- **Revisão dos números:** cada número foi conferido com o código, um log ou o `docs/verification.md`. Os que não tinham medição foram corrigidos:
  - a música inteira ocupava 61–66 MB, medidos, e não "61–72 MB";
  - o total dos LODs é de 5.376.796 bytes em 49 arquivos, não "2,1 MB";
  - o LOD aparece na seleção de carro só se o modelo detalhado demorar mais de 350 ms;
  - os comentários do aquecimento das telas (1,6 s, não "cerca de um segundo") e da amostragem da GPU (400 ms entre amostras) foram corrigidos;
  - o README dizia que `getState().renderer.memory` e `getState().load` precisavam de `?debug`, e não precisam.
- **Defeito achado ao escrever:** ao documentar as gravações de motor, a leitura do código mostrou que, no duelo, o motor do rival soltava as gravações do jogador, e uma nova carga decodificava uma segunda cópia. Foi corrigido no R294, com teste.
- **Regra para o futuro:**
  - a skill `rosso-finish-request` manda escrever ou atualizar o arquivo da técnica e a linha do índice no mesmo pedido;
  - a memória do projeto (`optimization-docs-technical.md`) guarda a regra.
- **Onde aparece:**
  - o README liga para a pasta na seção "Memória" e na tabela "Organização";
  - as entradas R294 e R297 deste arquivo também apontam para ela.
- **Testes:** só documentação e comentários; `npm test` 437/437, `npx tsc --noEmit -p .` ok, `npm run build` ok.

## R298 · RACE BATTLE renomeado para POINT-TO-POINT (2026-12-05)

- **Pedido:** "Vamos renomear as corridas de race battle para Point-to-Point;".
- **O que mudou para o jogador:** o duelo até a linha de chegada se chama **POINT-TO-POINT** em todas as telas:
  - no cartão e no card central da tela ARCADE MODE: `Point-to-Point`, com `ポイント・トゥ・ポイント` no lugar de `レースバトル`;
  - na frase da opção ARCADE ("SP BATTLE e POINT-TO-POINT");
  - no NOW LOADING ("POINT-TO-POINT VS …");
  - no resumo do setup e na marca d'água;
  - na faixa do VS, nas duas linhas;
  - no resultado ("DERROTA / POINT-TO-POINT · FIRST TO GOAL").
- **O que não mudou:** o identificador interno continua `race`, assim como o valor salvo em `rosso-game-type`. Quem já tinha escolhido o modo continua nele. Regras, HUD do cabo de guerra e jogabilidade estão iguais.
- **Arquivos:**
  - `src/ui/arcadeMenu.ts` (`GAMES`, `GAME_LABEL`, texto da opção ARCADE), `src/main.ts` (`ruleJp` do VS), `src/ui/battleResult.ts`;
  - comentários em `src/battle/` e `src/styles/battle.css`;
  - README (seção "SP BATTLE e POINT-TO-POINT (duelo 1x1)", a âncora e as outras menções) e `.docs/technical/hud-compositor-layers.md`.
- **O nome mais longo pediu três ajustes de tela:**
  - **Faixa do VS:** com fonte fixa de 34px, a linha japonesa (cerca de 25 caracteres) quebrava em duas linhas em 1024×768. Agora cada linha da faixa fica em uma linha só (`white-space: nowrap`), e `fitBand` (`src/ui/versusScreen.ts`) reduz a fonte até caber, medindo de novo quando as fontes carregam. Medido: 34px em 1280×720 e 1920×1080, 27px em 1024×768, uma linha em todas.
  - **Placa do VS:** em 1024×768, "MAZDA RX-7 TYPE R (FD3S)" saía com reticências: 274 px de texto numa caixa de 265. Esse corte já existia antes do nome novo. O retrato da placa agora tem `clamp(96px, 10.3vw, 132px)`: continua com 132 px a partir de 1280 px de largura e fica com 105 px em 1024. O nome aparece inteiro.
  - **Card da tela GAME:** em telas mais estreitas que 16:9, o card central ficava embaixo do cartão do carro, e o título aparecia como "-TO-POINT". Isso também já existia, com qualquer nome: o cartão do carro termina em 55,6u, e o card de 64u centrado só fica livre dele numa tela de pelo menos 178u. O 16:9 tem 177,8u e o 4:3 tem 133u (21u de sobreposição). Agora o centro do card é `max(50%, gutter + 87,2u)`: no 16:9 continua centrado; no 4:3 e no 16:10, ele fica à direita do cartão do carro.
- **Fonte:** a Dela Gothic One do jogo é um subconjunto. O cenário novo `glyphs` desenhou cada caractere de ポイント・トゥ・ポイント com a fonte e com o substituto sozinho: nenhum falta, e o caractere de controle (鬱) foi detectado como ausente.
- **Texto cortado** (`menus --gameType=race` e o cenário novo `duel-screens`, em 1280×720, 1920×1080 e 1024×768): nenhum texto cortado em nenhuma tela, do título ao setup, no NOW LOADING, no VS e no resultado. As capturas foram vistas nas três resoluções.
- **Ferramentas:**
  - `development/headless/scenarios/glyphs.mjs` e `duel-screens.mjs`;
  - `development/headless/sheet.mjs` agora encaixa as capturas 4:3 sem cortar o topo e a base.
- **Testes:**
  - `tests/game-card.test.ts`: o rótulo, o nome japonês, o `id` `race` e nenhuma menção ao nome antigo em `src/`; o card da tela GAME livre do cartão do carro, com a conta;
  - `tests/versus-go.test.ts`: a faixa do VS em uma linha com o ajuste, e o retrato da placa.
  - `npm test` 440/440, `npx tsc --noEmit -p .` ok, `npm run build` ok. Headless sem som, com 0 erros de console: menus, duel-screens, glyphs e smoke (49,8 FPS).

## R299 · Aquecimento das sobreposições por trás do NOW LOADING, que é opaco (2026-12-05)

- **Pedido:** "Na tela de loading, no aquecimento de alguns recursos, eles ficam aparecendo de fundo, quero que isso aconteça por de trás da tela de loading, ela não deve ser transparente, deve esconder do usuário".
- **Causa:** o NOW LOADING já tinha um fundo opaco (`z-index: 60`). O aquecimento do R293 (`src/ui/warmOverlays.ts`: título de batida, onomatopeia e, no duelo, o corte do rival e o celular) ficava **por cima** de tudo (`z-index: 2147483000`), com 1% de opacidade. Um título branco grande sobre o fundo escuro muda 2–3 níveis de cor, e as capturas mostravam um "CRASH!" fraco embaixo à esquerda e os contornos do corte e do celular.
- **O que mudou:**
  - `.warm-ghost` (`src/styles/controls.css`) agora fica logo abaixo da tela de carregamento (`z-index: 59`), com opacidade cheia. O navegador desenha as sobreposições de verdade, atrás da tela opaca;
  - o aquecimento para quando a tela começa a sair (`showLoading`, em `src/main.ts`) e quando a corrida é abandonada (`returnToGarage`). Assim ele nunca aparece no fade de saída, mesmo numa máquina lenta.
- **Antes e depois, medidos** (cenário novo `loading`: cada quadro do NOW LOADING com o aquecimento na página é comparado com o mesmo quadro sem ele; ficam de fora o cabeçalho e a barra, que animam):

  | | Capturas com o aquecimento | Em que ele aparece | Maior diferença |
  | --- | --- | --- | --- |
  | Antes (posição antiga, `--ghost=top`, mesmo build) | 2 | 2 | 3 níveis |
  | Depois, duelo | 2 | 0 | 0 |
  | Depois, CHALLENGE | 2 | 0 | 0 |
  | Depois, build final | 2 | 0 | 0 |

  Em nenhuma captura havia elemento visível acima da tela de carregamento, que fica com opacidade 1 até o fade.
- **O aquecimento ainda vale?** (cenário novo `warm --trace=true --settle=12000`: o trace do Chrome conta os programas que o Skia monta, `GrGLProgramBuilder::finalize`, em 1,5 s depois de cada primeira vez; a janela de controle, sem nada novo, deu 0–1):

  | Primeira vez | Sem aquecimento | Atrás da tela (R299) | Por cima a 1% (antes) |
  | --- | --- | --- | --- |
  | Corte do rival | 14 e 11 programas | 8 e 1 | 5 e 4 |
  | Título de batida | 2 e 1 | 1 e 1 | 1 e 1 |
  | Celular | 0 e 0 | 0 e 0 | 0 e 0 |

  Atrás da tela, o aquecimento evita em média tantas compilações quanto antes: no corte do rival, de 12,5 para 4,5 programas nas duas posições. A variação entre rodadas é maior (1 a 8, contra 4 a 5).
- **Achado, não corrigido:** o primeiro corte do rival ainda custa um quadro longo nas três situações: de 100 a 133 ms sem aquecimento, de 113 a 133 ms atrás da tela e de 133 a 217 ms na posição antiga. O R293 dizia que a primeira vez deixava de custar 70–100 ms; nesta máquina, o aquecimento corta a maior parte dos programas, mas não o quadro. A causa do restante não foi investigada. Os tempos de quadro sozinhos não servem para comparar as posições: com a GPU ocupada, quadros de 50–67 ms aparecem também antes de cada evento.
- **Ferramentas:** `development/headless/scenarios/loading.mjs` (com `pressStart`, o caminho do título ao START sem pular nada) e `warm.mjs`.
- **Documentação:** `.docs/technical/preload-and-warmup.md` (posição, números e limites), o índice `.docs/technical/README.md`, a seção de desempenho do README e as lições na skill `rosso-headless-test`.
- **Testes:** `tests/controls-art.test.ts` cobre o aquecimento abaixo da tela, sem opacidade própria; o fundo radial da tela, todo opaco; e a parada na saída e no abandono. `npm test` 440/440, tsc ok, build ok. Headless sem som, com 0 erros de console: loading (duelo, CHALLENGE e build final), warm (15 rodadas) e smoke.

## R300 · POINT-TO-POINT sem barras de SP, com a posição no canto superior esquerdo (2026-12-05)

- **Pedido:** "Nas corridas point to point não deve ter as barras de sp, deve ter posição no canto superior esquerdo, como na imagem de referência" (a imagem: um HUD de máquina de rodovia com "2/4" grande e inclinado no canto, uma barra listrada de km ao lado, TOTAL TIME embaixo e ADVANTAGE à direita).
- **Antes** (cenário `duel-screens --rule=race`, 1280×720, mesmo ponto: o rival 25 m à frente e depois 25 m atrás):
  - o topo tinha o cabo de guerra (1 barra visível), os nomes e o contador GAP;
  - embaixo à esquerda ficava REMAIN DISTANCE;
  - não havia posição (`.bh-pos` inexistente).

  A rodada falhava num corte que já existia, na caixa do rival: `MAZDA RX-7 TYPE R (FD3S)` media 184 px numa linha de 164 e saía com reticências.
- **Depois:**
  - **Topo:** no POINT-TO-POINT, nada na linha do topo, nem barras de SP, nem cabo de guerra, nem nomes (`.bh[data-rule='race'] .bh-top`). O cabo de guerra saiu do código. O SP BATTLE não mudou.
  - **Canto superior esquerdo** (`.bh-pos`, desenho próprio no espírito das máquinas de rodovia):
    - **1/2** ou **2/2** em Saira 900 itálico de 66 px, com o 1 dourado na liderança;
    - ao lado, uma barra inclinada com listras vermelhas que esvazia rumo à chegada, com a sua distância até ela em km nos 7 segmentos;
    - embaixo, **TOTAL TIME** no formato 0'31"35.
  - **Posição:** usa `battle.leader` das regras, que só troca quando a diferença passa de 0,5 m. Por isso não pisca com os carros lado a lado, e bate com as chamadas de liderança.
  - **Distância:** é a do jogador (`remain + max(0, gap)`). Com o rival na frente, é a dele mais a diferença. O REMAIN DISTANCE de baixo sai no POINT-TO-POINT, e a distância aparece uma vez só.
  - **ADVANTAGE** (`.bh-adv`): no canto superior direito, acima da caixa do rival, a diferença em metros, com ▲ ciano na frente e ▼ vermelho atrás. Antes ela ficava no contador do meio do topo.
  - **Caixa do rival (nos dois duelos):**
    - o nome do carro quebra em até duas linhas em vez de cortar. O mais longo do elenco é `TOYOTA SPRINTER TRUENO GT-APEX`;
    - um word joiner depois de cada hífen impede a quebra dentro de RX-7 ou GT-R. A primeira captura mostrava "MAZDA RX-" / "7 TYPE R"; agora mostra "MAZDA RX-7" / "TYPE R (FD3S)".
- **Medido** (`duel-screens --rule=race`; posição lida do `.bh-pos`, barras visíveis no topo e texto cortado no HUD):

  | Resolução | Rival 25 m à frente | Rival 25 m atrás | Barras no topo | Texto cortado (HUD, NOW LOADING, VS, resultado) | Erros de console |
  | --- | --- | --- | --- | --- | --- |
  | Antes, 1280×720 | sem posição | sem posição | 1 (cabo de guerra) | 1 (carro na caixa do rival) | 0 |
  | 1280×720 | 2/2 · 5.0 km | 1/2 · 4.9 km | 0 | 0 | 0 |
  | 1920×1080 | 2/2 · 5.0 km | 1/2 · 4.9 km | 0 | 0 | 0 |
  | 1024×768 | 2/2 · 5.0 km | 1/2 · 4.9 km | 0 | 0 | 0 |

  SP BATTLE no mesmo build (`--rule=sp`, 1280×720), sem mudança:
  - 2 barras no topo e nenhuma posição, nas duas situações;
  - REMAIN DISTANCE embaixo à esquerda;
  - 0 textos cortados e 0 erros de console.

  As capturas foram vistas nas três resoluções. Nada fica coberto:
  - o bloco da posição fica acima da linha em que o corte de batida do rival começa (`.tc`, top 150 px);
  - o ADVANTAGE (top 18 px) fica acima da caixa do rival (top 86 px).
- **Testes:**
  - `tests/hud-p2p.test.ts` (novo): topo e REMAIN ocultos só no POINT-TO-POINT; o bloco no canto com numerais, barra listrada e TOTAL TIME; o ADVANTAGE; a posição pelo líder das regras, com uma corrida de teste que mostra a tolerância de 0,5 m; a distância do jogador; o formato do tempo; o carro em duas linhas sem quebrar no hífen;
  - `tests/hud-txr.test.ts`: a asserção do cabo de guerra virou a do topo oculto.

  `npm test` 451/451, tsc ok, build ok. Headless sem som: `duel-screens` (POINT-TO-POINT nas três resoluções e SP BATTLE) e smoke.

## R301 · Pausa e OPTIONS organizadas como os jogos de corrida de PS2, com ícone em cada placa (2026-12-05)

- **Pedido:** "No menu de pause, cada item deve ter um ícone à esquerda / O menu câmera passa a agrupar o câmera (que é hoje, e passa a se chamar car câmera), o câmera de Drift é o inclinação nas curvas / Agrupe as opções do menu e de nome aos menus e organização de sub menus assim como os nomes e organizações de jogos de corrida clássicos de PS2".
- **Antes** (cenário novo `pause`, 1280×720):
  - a pausa era uma lista única de 14 placas: VOLTAR À PISTA, CÂMERA, CÂMERA DE DRIFT, INCLINAÇÃO NAS CURVAS, FARÓIS, STYLISH RANK NA TELA, MEDIDOR, CONTROLES ▶, VIBRAÇÃO DO CONTROLE, SONS ▶, GRÁFICOS, TELA CHEIA, RECOMEÇAR CORRIDA e MENU PRINCIPAL. Nenhuma tinha ícone;
  - as OPTIONS do menu principal eram outra lista única, de 15 placas mais VOLTAR. Em 1280×720, o VOLTAR ficava embaixo da barra de botões;
  - a pausa não tinha RÁDIO EUROBEAT, e as OPTIONS não tinham CÂMERA DE DRIFT.
- **Depois:**
  - **Pausa curta:** RESUME RACE, RESTART RACE, OPTIONS ▶ e QUIT RACE.
  - **OPTIONS (pausa e menu principal, mesmos grupos, nomes e ícones):**

    | Grupo | O que tem |
    | --- | --- |
    | GAME SETTINGS (ゲーム設定) | FARÓIS, STYLISH RANK NA TELA, MEDIDOR |
    | CAMERA (カメラ設定) | CAR CAMERA (a antiga CÂMERA), CÂMERA DE DRIFT, INCLINAÇÃO NAS CURVAS |
    | CONTROLLER (操作設定) | Na pausa: preset, as nove teclas, os botões de marcha do controle, VIBRAÇÃO e RESTAURAR PADRÃO. No menu principal: os botões de marcha e VIBRAÇÃO |
    | SOUND (サウンド設定) | SOM, RÁDIO EUROBEAT, MÚSICA, CARROS, EFEITOS |
    | DISPLAY (画面設定) | GRÁFICOS, TELA CHEIA |

    Depois dos grupos vem VOLTAR.
  - **Ícones:** cada placa tem um ícone de traço próprio à esquerda, num quadro de 24 × 24 com traço de 2. São 37 desenhos, nenhum repetido entre itens diferentes. Ficam em âmbar e escurecem na placa selecionada.
  - **Navegação:** ENTER ou clique abre o nível. ESC, B ou VOLTAR volta um nível, com o cursor na placa de onde saiu.
  - **Topo:** o título mostra o nível (PAUSE, OPTIONS, CAMERA…). Ao lado fica o caminho PAUSE › OPTIONS › CAMERA. No 4:3, a regra antiga esconde os passos e o guia de botões em todas as telas; o caminho da pausa ficou como exceção.
  - **Textos compartilhados:** nomes, legendas, ícones e a ordem ficam em `src/ui/menuOptions.ts`, usado pelos dois menus.
- **Medido** (cenário `pause`: entra em cada submenu com ENTER, volta com ESC e confere que voltou ao mesmo nível; captura, placas sem ícone e texto cortado em cada página):

  | Resolução | Páginas | Placas | Sem ícone | Texto cortado | Erros de console |
  | --- | --- | --- | --- | --- | --- |
  | 1280×720 | 13 | 69 | 0 | 0 | 0 |
  | 1920×1080 | 13 | 69 | 0 | 0 | 0 |
  | 1024×768 | 13 | 69 | 0 | 0 | 0 |

  Depois de mostrar o caminho da pausa em 4:3, a pausa foi rodada de novo em 1024×768 (`--where=pause`): 7 páginas, 42 placas, 0 sem ícone, 0 cortes, 0 erros, e o caminho fica no alto à direita sem encostar no título. Antes, a pausa principal tinha 14 placas sem ícone. As capturas foram vistas:
  - o CONTROLLER da pausa, com 15 placas, cabe em 1280×720 e em 1024×768;
  - o VOLTAR das OPTIONS agora fica acima da barra de botões.
- **Nada some e nenhum valor salvo muda:**
  - as mesmas chaves `rosso-*`;
  - a CÂMERA DE DRIFT do menu principal usa o mesmo ajuste da pausa (`cinematicSetting` em `src/main.ts`, chave `rosso-cinematic`);
  - os textos de ajuda da pausa são os de antes; só os botões de marcha ganharam a frase do padrão.
- **Fontes:** as legendas novas (ゲーム設定, カメラ設定, 画面設定, リタイア) usam a pilha de fontes do sistema (`--cab-jp-small`), como todas as legendas das placas. Elas não dependem dos subconjuntos japoneses, que não foram regerados nesta máquina: o `prepare-assets` não achou um Python com fontTools.
- **Testes:** `tests/menu-groups.test.ts` (novo):
  - a pausa curta;
  - os cinco grupos com as legendas;
  - o grupo CAMERA e o ajuste único da câmera de drift;
  - todo ajuste em exatamente um grupo;
  - um ícone próprio por placa nos dois menus;
  - ESC um nível acima.

  `tests/sound-menu.test.ts` passou a conferir o grupo SOUND nos dois menus. `npm test` 451/451, tsc ok, build ok. Headless sem som, com 0 erros de console: `pause` nas três resoluções, `menus` e smoke (58,6 FPS).

## R302 · SP BATTLE renomeado para OUTRUN, com a descrição de outros jogos (2026-12-05)

- **Pedido:** "Vamos renomear as corridas de sp battle para outrun e usar a mesma descrição que outros jogos — Outrun: desafia um rival e precisa abrir uma certa distância dele em um trajeto até vencer".
- **Escolha do usuário:** a pergunta foi se a regra de vitória mudava. A resposta foi "só nome e textos": a regra de SP, as barras e o HUD continuam iguais.
- **O que mudou na tela:**
  - **Cartão da tela ARCADE MODE:** Outrun / アウトラン.
  - **Faixa de instrução:** "Desafie um rival e abra uma certa distância dele no trajeto até vencer: quem fica atrás ou bate perde SP."
  - **Card central:** "Desafie um rival e abra distância dele no trajeto."; a primeira regra começa com "Abra distância: quem fica para trás perde SP…"; VITÓRIA: "Abra distância até zerar o SP do rival, ou tenha mais SP no fim do trajeto.".
  - **Frase da opção ARCADE:** "OUTRUN e POINT-TO-POINT".
  - **Demais telas:** NOW LOADING ("OUTRUN VS …"), resumo e marca d'água do setup, faixa do VS (アウトラン) e resultado ("DERROTA / OUTRUN · DISTANCE OVER").
- **O que não mudou:**
  - o identificador interno (gameType `sp`, valor salvo em `rosso-game-type`);
  - `src/battle/rules.ts`, as barras de SP e o HUD;
  - os comentários do código agora dizem OUTRUN, com o nome antigo citado em minúsculas onde conta a história.
- **Correção do R300:** o card central do POINT-TO-POINT ainda dizia "A barra do topo vira um cabo de guerra…", e essa barra tinha saído no R300. Agora diz "Sem barras no topo: a posição (1/2 ou 2/2), os km até a chegada e o tempo ficam no canto.".
- **Medido:**
  - **Fonte:** a Dela Gothic One, a Yuji Syuku e a Shippori Mincho B1 desenham アウトラン. O cenário `glyphs` detectou o caractere de controle e não achou falta.
  - **Texto cortado:** nenhum. Foram rodados `menus --gameType=sp` em 1280×720, 1920×1080 e 1024×768, `menus --gameType=race` em 1280×720 e `duel-screens --rule=sp` nas três resoluções (NOW LOADING, VS, HUD e resultado).
  - **Faixa do VS:** "コスタ・ロッサ／フリーラン／アウトラン／夜" cabe numa linha em 34 px nas três resoluções. Com o nome antigo, o ajuste do R298 reduzia a fonte em 1024×768.
  - **Barras de SP:** continuam 2 no topo, com o rival 25 m à frente e 25 m atrás.
  - **Erros de console:** 0.
  - **Capturas vistas:** a tela ARCADE em 16:9 e 4:3 (em 4:3, a faixa de instrução ocupa duas linhas e cresce para cima, como previsto no R286), o setup, o NOW LOADING e o VS.
- **Testes:** em `tests/game-card.test.ts`:
  - novo teste R302: rótulo, cartão, frase do ARCADE, nome japonês, resultado, card com a descrição nova, id `sp` mantido e nenhum "SP BATTLE / SP Battle / SPバトル" em `src/`;
  - o teste do R298 passou a esperar アウトラン;
  - a checagem do card do POINT-TO-POINT agora proíbe o cabo de guerra.

  `npm test` 452/452, tsc ok, build ok. Headless sem som, com 0 erros de console.

## R303 · ARCADE MODE como a seleção de volante de uma máquina de rodovia (2026-12-05)

- **Pedido:** "Ao selecionar o Arcade mode, deve ter uma tela de seleção de modos bem ao estilo wangan / Essa tela deve ficar metade de um volante pra cima mostrando e fazendo efeito se o jogador move pra esquerda ou direita, baixe asset se precisar".
- **Antes:** a tela ARCADE MODE tinha o visual quente (cartão do piloto, cartão do carro e painel de mangá), o card do jogo no meio e um carrossel de três cartões na faixa de baixo. Não havia volante.
- **Depois:**
  - **Visual:** azul, o mesmo das telas de circuito, percurso e setup. O card do jogo escolhido (R282) fica no alto, largo, com as regras à esquerda e a vitória e as etiquetas à direita. Embaixo dele vem a faixa de instrução: ハンドルで選んでください, piscando, e a descrição curta do jogo.
  - **Jogos:** em placas sobre um arco. A escolhida fica no topo, e as outras descem 22° de cada lado. O arco gira até a placa nova, e uma placa que dá a volta (última → primeira) entra por fora em vez de cruzar o arco.
  - **Volante:** a metade de cima de um volante esportivo no centro de baixo, com o cubo logo acima da borda da tela. É um desenho original em SVG (`src/ui/steeringWheel.ts`), por isso nenhum asset foi baixado. Tem:
    - aro de couro com pegas perfuradas às 9 e às 3, costura vermelha e faixa dourada às 12;
    - ponte de carbono com 10 LEDs de troca de marcha;
    - três raios de metal escovado com carbono e um botão de seta em cada raio lateral;
    - cubo com o emblema MMD do próprio jogo.
  - **O giro:**
    - cada movimento chuta o volante para o lado (0,85 do batente de 78°), que segura 0,14 s e volta ao centro com uma mola (amortecimento 0,61 do crítico, cerca de 9% de passagem);
    - a entrada de direção ao vivo também gira o volante: tecla segurada, analógico do controle e arraste do mouse;
    - **efeitos:** os LEDs acendem do centro para o lado do giro, o botão do raio daquele lado acende, uma luz dourada corre pelo aro, a seta curva daquele lado pisca, o aro brilha enquanto gira e o arco de placas se inclina um pouco ao contrário;
    - ao abrir a tela, o volante sobe com uma pequena sacudida.
  - **Mouse:**
    - arrastar o volante gira o volante; soltando além de 1/3 do batente, a seleção anda;
    - um clique num lado do volante ou numa seta curva anda uma vez;
    - a rodinha sobre as placas também anda.
- **Medido:** cenário novo `wheel`, sem som.

  | Passo | Resultado |
  | --- | --- |
  | Parado | 0°, 0 LEDs |
  | Toque em →, 90 ms depois | +50,7°, 3 LEDs, OUTRUN escolhido |
  | 1,2 s depois | 0° |
  | ← segurado por 0,7 s | −77,6°, 5 LEDs |
  | Arraste do mouse | +42°; ao soltar, a seleção andou |
  | Clique na seta esquerda | −43,9°, a seleção andou |

  Nas três resoluções (1280×720, 1920×1080 e 1024×768): 0 textos cortados e 0 erros de console. O cenário `menus` em 1024×768 também deu ok em todas as telas.
- **Desempenho:**
  - 1280×720 e 1024×768: 60 FPS na tela do volante;
  - 1920×1080: na mesma rodada, a MODE SELECT deu 39,5 FPS e a tela do volante deu 41,2 FPS. O que pesa nessa resolução é o fundo 3D; a tela nova não pesa mais que a anterior.
- **Capturas vistas:** parado, girado para os dois lados, segurado, arrastado, pedal do freio e do acelerador, em 16:9 e 4:3. O cubo aparece por inteiro sobre o rodapé, que se abre no meio nesta tela.
- **Testes:**
  - `tests/wheel-select.test.ts` (novo): a mola (chute, volta com passagem pequena, parada exata), o batente com a direção ao vivo, um quadro longo, os LEDs, as três camadas do desenho, os pedais, a montagem da tela, ↑/↓ como pedais, o arraste e as faixas de altura de cada parte, até o 4:3;
  - `tests/game-card.test.ts`: a posição do card passou a ser a do alto da tela.

  `npm test` 458/458, tsc ok, build ok.

## R304 · A seleção com cara de máquina de corrida de fliperama (2026-12-05)

- **Pedido:** "Quero essa nova tela de seleção de modos algo bem máquina de Arcade de corrida mesmo".
- **Feito:** a tela do R303 ganhou os controles da máquina:
  - **pedais:** um pedal de freio pendurado à esquerda e um acelerador de piso à direita, desenhados no projeto, com a tecla do aparelho em uso (↑/↓, RT/LT, R2/L2) e as legendas BRAKE 戻る e ACCEL 決定 (o 決定 pisca);
  - **como numa máquina:** o volante escolhe, **o acelerador decide e o freio volta**. ↑ e ↓ não andam a seleção nesta tela, porque são os pedais;
  - **pedal pisado:** afunda e acende, em dourado no acelerador e em vermelho no freio. Ele age uma vez por pisada e só depois de ser solto desde que a tela abriu, para que uma tecla segurada da tela anterior não decida sozinha;
  - **luz e chamada:** raios de luz saindo de baixo do volante, a chamada em japonês piscando e as setas curvas pulsando;
  - **SELECT TIME:** continua grande, no canto.
- **Medido:** cenário `wheel`:

  | Passo | Resultado |
  | --- | --- |
  | ↓ pisado | o freio aparece pisado; a tela voltou para MODE SELECT |
  | ↑ pisado | o acelerador aparece pisado; a tela foi para CIRCUIT SELECT com CHALLENGE salvo |

  0 erros de console nas três resoluções.
- **Testes:** em `tests/wheel-select.test.ts`, os pedais agem na pisada e depois de soltos, e a entrada ao vivo vem da amostragem do próprio jogo (`input.steer`, `input.throttle`, `input.brake`).

## R305 · Infinita Underground Expressway: um túnel sem fim, retas longas e quatro níveis de trânsito (2026-12-05)

- **Pedido:** "Gere um traçado novo de uma pista nova chamada "infinita Underground Expressway" / Vamos implementar essa nova pista que tem um foco em ter poucas curvas bem acidentadas, mas ser uma pista aonde o foco é um túnel interminável e sensação extrema de velocidade. / Quero variações dela sem trânsito , com pouco trânsito, trânsito intermediário e muito trânsito / Quero algo que passe essa vibe da foto em anexo, deixe pequenos trechos acidentados de pista e longos trechos retos / Baixe novos assets se precisar para a nova pista" (com a foto de um túnel rodoviário de luz de sódio).
- **Traçado:**
  - gerado pelo estilo novo `underground` (`npm run track -- --style=underground --seed=2 --name=underground`), escolhido entre oito seeds;
  - 13,8 km em quatro trechos de 3,4 a 3,5 km, três faixas de mão única;
  - cinco retas de 1,37, 1,27, 2,67, 2,87 e 2,83 km entre as curvas (curvatura abaixo de 1/1500), mais de 75% da pista;
  - um S curto por trecho, com raios de 172 a 239 m e no máximo 600 m de curva fechada; a curva mais fechada tem R 172 m;
  - 12 trancos (de 1,9 a 3 m) nos S e os mergulhos sob o rio (−9 m, km 5,42) e sob o canal (−8 m, km 8,61);
  - rampa máxima abaixo de 9%; até 23 m sob a rua.
- **Cenário** (`src/world/underground.ts`, todo em código, sem asset baixado):
  - o túnel: um só, de 200 m a 13.620 m, desenhado pelo tema (gancho `tunnels`) no lugar dos túneis padrão;
  - as paredes e o teto: painéis em faixas horizontais, faixa luminosa, passarela, teto chanfrado, duas fileiras de luminárias de sódio a cada 3 m, poças e reflexos;
  - os equipamentos: jato-ventiladores, saídas verdes, nichos SOS e olhos-de-gato;
  - a luz e a névoa próprias de cada trecho: névoa de 30 a 560 m (gancho `tunnelAir`, aplicado em `renderer.applyAtmosphere`) e alcance de desenho de 65%;
  - os cortes: trincheiras abertas na largada e na chegada, com muros de arrimo, postes e torres que respeitam a folga da pista;
  - na lateral: sem guard-rail (o meio-fio a 7,6 m é a parede física, aviso NA PAREDE), portões dos checkpoints pendurados no teto (gancho `roofAt`);
  - o céu próprio do circuito.
- **Velocidade:** dentro do túnel, +30% no blur radial (`TUNNEL_RUSH.blur`, dentro do limite de 0,3 do pass) e +25% de speed lines (`SPEED_LINES.tunnelBoost`), só em circuitos com `tunnelRush`.
- **Percursos:**
  - F EMPTY TUBE (0 carros) 94 + 80 s;
  - A LAST TRAIN GONE (10) 80 + 70 s;
  - B NIGHT FREIGHT (20) 82 + 71 s;
  - C GRIDLOCK RUSH (34) 84 + 72 s;
  - não há D: `circuitCourses` deixa de fora o curso `null`, e um D salvo cai no C.
- **Relógios** (`development/tracks/clock.ts`, volta inteira da IA no Node):

  | Circuito | Volta sem trânsito | Por trecho | Com o trânsito de cada percurso | Relógio ÷ volta vazia |
  | --- | --- | --- | --- | --- |
  | Infinita Underground | 204,5 s | 58,2, 49,6, 48,5 e 48,2 s | 275, 314 e 313 s | 1,63, 1,42, 1,44 e 1,47 |
  | Neon Highway | 153,5 s | | | 1,49, 1,26, 1,30, 1,34 e 1,38 |

  Os relógios do gerador (98/84 a 88/76) davam 1,55 a 1,71 e foram apertados. Contra as voltas da IA no trânsito, os relógios novos dão de 0,94 a 1,06; na Highway, a IA no trânsito fica entre 0,68 e 1,19.
- **Headless** (sem som):

  | Cenário | Resultado |
  | --- | --- |
  | `tour` a 120 km/h, dez pontos (cortes, portal, retas, S, mergulhos, saída) | 54,6 a 60,1 FPS, 174 a 183 chamadas, 165 a 192 mil triângulos |
  | `tour` a 300 km/h, mesmos cinco pontos (1000, 1480, 3330, 6730, 8000) | Underground: 60,4, 48,7, 50,1, 59,9 e 59,9 FPS, 180 a 196 chamadas, cerca de 191 mil triângulos. Costa: 51, 49, 59,2, 57 e 60,1 FPS, 291 a 344 chamadas, 281 a 639 mil triângulos |
  | `sky` (largada e chegada) | Lua a 12° de elevação, brilho da cidade 0,6 → 0,78 na saída, 0 erros |
  | `menus` em 1280 × 720, 1024 × 768 e 1920 × 1080 | Nenhum texto cortado com INFINITA UNDERGROUND EXPRESSWAY; a ficha mostra PROFUNDIDADE · ATÉ 23 M SOB A RUA |
  | `cover` com o nome nas duas revistas e na manchete de duelo, nas três resoluções | Nenhum corte. A coluna vertical da TOUGE-OH descia até o nome do carro; agora quebra em colunas (`max-height: 36cqh`), e a HANAFUBUKI TOUGE continua numa coluna só |
  | `smoke` | 0 erros |

  Capturas vistas: o clima da foto (luz laranja, faixas nas paredes, fileiras de luminárias, faixas da pista), a luz de cada trecho, o portão pendurado, as trincheiras com as torres e o efeito a 312 km/h.
- **Não testado:** um jogador humano nos relógios e no trânsito pesado das três faixas. A IA no trânsito é conservadora, e os relógios foram julgados pelas duas medidas acima. As falas dos rivais que citam "guard-rail" não foram adaptadas ao túnel.
- **Testes:** `tests/underground.test.ts`, novo, com 8 testes:
  - trechos, nomes e faixas;
  - os quatro percursos e a volta do D para o C;
  - as retas e os S;
  - os trancos, os mergulhos e o teto sob a rua;
  - o rush;
  - o tubo (meio-fio na física, luminárias a cada 3 m, portões no teto, névoa por trecho);
  - as torres fora da pista e o céu;
  - dois rivais da IA passando pelo mergulho e pelo S sem NaN.

  Também mudaram `tests/circuits.test.ts` (`previewShare` por percurso oferecido) e `tests/speed-effects.test.ts` (o túnel único). `npm test` 466/466, tsc ok, build ok.

## R306 · Volante sem texto e um card só, com ícone quadrado e descrição (2026-12-05)

- **Pedido:** "Tire o texto MMD da tela de volante / A tela de modo de jogo não deve ter aquela caixinha intermediária ao redor do volante, apenas o card maior, aonde é e ter uma caixa de ícone à esquerda num quadrado e a descrição à direita".
- **Feito:**
  - **volante:** o texto MMD saiu do cubo, e o emblema de divisas ficou sem texto;
  - **um card só:** as placas dos jogos em arco ao redor do volante e a faixa do meio (ハンドルで選んでください + frase curta) saíram. Fica só o card grande, centrado entre o título e o volante (de 19u, 43u de altura no máximo, 136u de largura ou a tela menos 4u de cada lado);
  - **card:** à esquerda, um quadrado de 30u com o ícone do jogo no gel azul, a etiqueta no canto e o nome em japonês na faixa dourada; à direita, o nome com a posição (1 / 3), a frase, as três regras, a VITÓRIA, as etiquetas e, no pé, os marcadores da posição e a chamada ハンドルで選んでください piscando;
  - **troca:** o quadrado entra deslizando do lado para onde o volante girou e as linhas sobem de novo;
  - **mouse:** a rodinha sobre o card anda e um clique no card decide; arrastar o volante, clicar nas setas e os pedais continuam iguais.
- **Medido:** cenário `wheel` (que agora também confere que não há placas, faixa nem texto no volante, e testa a rodinha sobre o card):

  | Resolução | Texto cortado | Erros | FPS (tela do volante / MODE SELECT) |
  | --- | --- | --- | --- |
  | 1280 × 720 | nenhum | 0 | 60,1 / 60 |
  | 1024 × 768 | nenhum | 0 | 60 / 59,8 |
  | 1920 × 1080 | nenhum | 0 | 42 / 38,9 |

  Em todas: um toque em → girou o volante (+55,9° em 720p) e trocou o card para OUTRUN 2 / 3; ← segurado chegou a −77,6° com 5 LEDs; o arraste, a seta e a rodinha trocaram o jogo; o freio voltou para MODE SELECT e o acelerador foi para CIRCUIT SELECT. Capturas vistas nas três resoluções.
- **Testes:** `tests/wheel-select.test.ts` (sem texto no volante, só o card sobre o volante, troca pelo lado do giro, clique decide, card acima das setas) e `tests/game-card.test.ts` (quadrado do ícone à esquerda e descrição à direita, sem faixa nem placas).


## R307 · ARCADE: um cartão por jogo, os outros apagados atrás, troca deslizando e o ícone do OUTRUN com duas dianteiras (2026-12-05)

- **Pedido:** "No card que fica no centro no topo, deixe outros cards em segundo plano quase apagado de ambos os lados mas na parte de trás, Tire as tags embaixo do card de "1 crédito" etc Deixe a transição entre uma e outra igual as transições de seleção do initial D / wangan … O modo outrun é duas dianteiras de carro disputando"
- **Antes:** um card só (R306), que trocava o conteúdo no lugar; etiquetas 1 CRÉDITO, RIVAL, TRÂNSITO… embaixo; o ícone do OUTRUN era genérico.
- **Feito:**
  - um cartão por jogo (`data-gi`): o escolhido no centro, no alto (z 6, tamanho cheio); os outros dois atrás, um de cada lado (`translateX(±58%)`, escala 0,78, opacidade 0,3, meio cinza);
  - troca como nas seleções dos jogos de corrida de fliperama: a fileira desliza (0,44 s, curva com um pequeno passo além que assenta), o cartão novo entra com o conteúdo subindo do lado do giro, e o cartão que dá a volta de uma ponta à outra surge no lugar (`wrap`) em vez de cruzar a tela;
  - divisas ≪ ≫ vermelhas dos dois lados do cartão da frente, piscando do lado do giro; um clique num cartão de trás gira a fileira até ele;
  - as etiquetas de baixo saíram (`chips` não existe mais em `GAME_INFO`);
  - o ícone do OUTRUN mostra duas dianteiras de carro lado a lado (duas cabines, dois para-choques, faróis) com traços de disputa entre elas.
- **Medido:** cenário `wheel` em 1280 × 720 (que agora lê o cartão da frente): toque → OUTRUN, ← segurado a −77,7° com 5 LEDs, arraste, seta e rodinha trocam, freio volta, acelerador vai para CIRCUIT; `failures: []`, 0 erros, 59,9 FPS. Cenário `menus` sem texto cortado no cartão da frente nas três resoluções (os cartões de trás ficam fora da medição de propósito).
- **Testes:** `tests/game-card.test.ts` (cartões por jogo, slot e frente, profundidade, `wrap`, divisas, sem chips, duas carrocerias no ícone) e `tests/wheel-select.test.ts`.

## R308 · CHALLENGE passa a se chamar TIME ATTACK (2026-12-05)

- **Pedido:** "O modo challenge vamos mudar de nome para "time attack""
- **Feito:** `GAME_LABEL.challenge = 'TIME ATTACK'`, `{ id: 'challenge', en: 'Time Attack', jp: 'タイムアタック' }`, a frase do ARCADE na MODE SELECT, o cartão e os comentários do código. O id continua `challenge`, então a escolha salva (`rosso-game-type`) continua valendo. Só a manchete em inglês da revista ("THE CHALLENGE GOES ON") ficou, porque é uma frase, não o nome do modo. README atualizado.
- **Testes:** `tests/game-card.test.ts` (rótulo, entrada do jogo, frase do ARCADE e nenhum `CHALLENGE`/チャレンジ/`'Challenge'` em `src/` fora da manchete).

## R309 · Menus no estilo das telas de seleção das máquinas de rodovia (2026-12-05)

- **Pedido:** "Refaça os main menus para terem cores e estilo mais wangan midnight, estou te enviando a base para remodelar a ui deles e componentes, fontes" (10 imagens de referência).
- **Feito:** `src/styles/wangan.css`, carregado depois de `cabinet.css` e restrito a `.cab-root:not([data-screen='title'])` (a pausa e o resultado ficam como estavam, o título mantém o azul):
  - paleta prata/branco no fundo claro com riscos de velocidade, carvão brilhante nos painéis, anéis cromados, vermelho no escolhido e no relógio, amarelo-laranja nas divisas e selos, verde-água nas linhas;
  - barra de título escura com a chamada em japonês, o nome da tela e a linha verde-água, encaixada no relógio TIME redondo (14,6u, anel cromado, números vermelhos em itálico com contorno branco);
  - cartões escuros arredondados, o escolhido maior com brilho vermelho e selo amarelo de contorno vermelho, divisas ≪ ≫; os modos em medalhões cromados;
  - rodapé em pílula escura com as teclas separadas por traços verde-água e CREDIT em letra de máquina;
  - fonte M PLUS 1p ExtraBold (SIL OFL, The M+ Project Authors) para o japonês e os rótulos: subconjunto `latin+ui-ja` de 56,2 KiB (de 1,77 MB), créditos em `docs/credits.md`, `LICENSES.md`, `CREDITS.txt`, na tela de créditos e no README; licença em `dist/assets/licenses/MPLUS1p-OFL.txt`. Os outros subconjuntos japoneses foram refeitos com os caracteres novos (Dela Gothic One 67,5 KiB, Yuji Syuku 358,8 KiB, Shippori Mincho B1 144,6 KiB) e as aceleradas do menu foram recortadas de novo depois do `prepare-assets`;
  - componentes e layout próprios, sem arte, logotipo ou texto das imagens.
- **Defeitos achados nas capturas e corrigidos:** o recorde do cartão do piloto passava 2 px da caixa na tela de montadora (`HI-SCORE … scroll 176>174`; espaçamento zerado); na RIVAL SELECT o cartão do piloto cobria o quadro do rival (os cartões de piloto e carro saem dessa tela).
- **Medido:** cenário `menus` (que agora também mede o texto dentro do cartão do jogo, do quadro do circuito, do quadro do percurso e da ficha do carro):

  | Resolução | Fluxo | Texto cortado | Erros |
  | --- | --- | --- | --- |
  | 1280 × 720 | TIME ATTACK | nenhum | 0 |
  | 1920 × 1080 | TIME ATTACK | nenhum | 0 |
  | 1024 × 768 | TIME ATTACK | nenhum | 0 |
  | 1280 × 720 | OUTRUN (com RIVAL SELECT) | nenhum | 0 |
  | 1024 × 768 | OUTRUN (com RIVAL SELECT) | nenhum | 0 |

  Cenário `pause`: 13 páginas, 69 placas, 0 sem ícone, 0 cortadas, 0 erros; a pausa manteve o visual quente e as OPÇÕES do menu principal usam o visual novo. `smoke`: título igual (azul), corrida e drift normais, 0 erros.
- **Testes:** `tests/wangan-menus.test.ts` (folha carregada por último e restrita aos menus, paleta, barra de título, TIME redondo, pílula, fonte com subconjunto, licença e créditos).

## R310 · CIRCUIT SELECT com a print do trecho principal em cada cartão e o mapa embaixo (2026-12-05)

- **Pedido:** "Deixe a tela de circuito select nesse estilo, com um mapa embaixo com o trecho do circuito e em cima uma print do trecho principal num card e seta para os lados."
- **Feito:**
  - no alto, a fileira de cartões: o nome em japonês em cima, a **print** do trecho principal e a distância embaixo; o escolhido maior, no centro, com o selo amarelo e as divisas ≪ ≫;
  - embaixo, o quadro: nome, lugar, o texto do circuito, os dados e o mapa numa placa cinza inclinada (traçado branco com contorno carvão, trechos em vermelho com brilho, marcas amarelas, START e GOAL, perfil de altitude); a tela de percurso ganhou o mesmo arranjo, com o texto do percurso;
  - as prints são capturas do próprio jogo, à noite e sem HUD, feitas pelo cenário novo `circuit-shots` (lente 3,6 m acima e 3 m à frente do carro, olhando 70 m adiante): 480 × 270 webp, de 7,5 a 18 KB cada (104 KB as sete). Pontos: o do segundo percurso em coast (7.648 m), touge (2.640 m) e underground (5.382 m); `SHOT_SHARE` em sakura 0,5 (cerejeiras e lanternas), shiosai 0,62 (a ponte pênsil com a Lua no mar; uma placa de divisa enchia o quadro), miami 0,22 (palmeiras, mar e prédios; o outro ponto era dentro de um túnel) e highway 0,62 (letreiros neon; um pórtico escurecia o pé do quadro), escolhidos numa rodada `--try` com cinco pontos por circuito.
- **Medido:** `menus` sem texto cortado no quadro do circuito nem no do percurso nas três resoluções; 0 erros com as prints no lugar (os 28 erros 404 da primeira rodada de captura eram as próprias prints, que ainda não existiam).
- **Testes:** `tests/wangan-menus.test.ts` (uma print webp 480 × 270 por circuito, a imagem no cartão, o quadro com texto, dados e mapa, placa cinza inclinada, traçado vermelho).

## R311 · Seleção de carro numa garagem giratória (2026-12-05)

- **Pedido:** "Após selecionar a montadora, deixe minha tela de seleção de carros, nesse mesmo formato, sendo no card o nome e stats do carro, é como se eu tivesse em uma garagem giratória"
- **Antes:** o carro acelerava pela reta mais longa do circuito, com a câmera acompanhando.
- **Feito:**
  - vista nova `turntable` no renderer: o carro parado no meio de um piso giratório, girando 0,3 rad/s (uma volta a cada ~21 s), nivelado mesmo com a rampa da estrada;
  - estúdio próprio (`src/render/turntableStudio.ts`, tudo sem neblina e sem depender da hora): piso de concreto polido com a poça de luz e juntas, parede redonda de 15 m com faixas de luz, faixa vermelha e linha verde-água, teto com anel de luz que faz bloom, piso de 3,4 m de raio com topo de metal escovado que gira junto, borda de LED verde-água e anel vermelho no chão;
  - o cenário, o céu e as pétalas somem enquanto o estúdio está na tela; as luzes de palco (chave e contra) ficam paradas enquanto o carro, que é o pai delas, gira; luz de preenchimento própria; farol a 40% e lanternas a 60%;
  - câmera fixa na frente-direita, um pouco acima do teto; em 4:3 ela recua (×1,33) e o carro anda para a direita, para não ficar atrás da ficha;
  - na tela: ficha escura à esquerda (montadora, nome, frase, nota, barras e números), divisas ≪ ≫ amarelas dos lados do carro (trocam de carro), abas de montadora no alto, cores à direita, miniaturas embaixo; a tela de montadora mostra o mesmo estúdio com o piso vazio, e o carro aparece nele ao confirmar;
  - defeito achado em 4:3: trocar de montadora rolava o menu inteiro uns 45 px para o lado (`scrollIntoView` da aba). Agora só a fileira de abas rola, e ela esmaece nas pontas quando não cabe.
- **Medido:** cenário novo `garage`:

  | Resolução | FPS na seleção de carro | Rolagem lateral do menu | Texto cortado na ficha | Erros |
  | --- | --- | --- | --- | --- |
  | 1280 × 720 | 59,5 | — | nenhum | 0 |
  | 1024 × 768 | 59,9 (antes da correção da aba) / 50,6 | 0 | nenhum | 0 |
  | 1920 × 1080 | 33,2 | 0 | nenhum | 0 |

  A/B na mesma sessão em 1920 × 1080, alternando a garagem (seleção de carro) e a reta do showroom (setup, o que a seleção de carro mostrava antes), três rodadas: garagem 33 (aquecimento) / 50,7 / 51,4 FPS com 99 chamadas e 152 mil triângulos; reta 27,9 / 44,1 / 44,5 FPS com 153–154 chamadas e 208–211 mil triângulos. Os números absolutos variam com a carga da máquina; a comparação intercalada mostra a garagem mais leve.
- **Testes:** `tests/wangan-menus.test.ts` (vista `turntable` na montadora e no carro, giro, mundo/céu/pétalas escondidos, luzes paradas, recuo em 4:3, peças do estúdio, materiais sem neblina, ficha à esquerda, abas sem `scrollIntoView`, RIVAL SELECT sem o cartão do piloto). `npm test` 474/474, `tsc` limpo, `npm run build` ok.


## R312 · ARCADE MODE: os cartões inclinam de novo com o volante (2026-12-05)

- **Pedido:** "Na tela de seleção de modos mantenha o efeito do volante"
- **Antes:** o volante continuava na tela ARCADE MODE com o giro, a mola, os LEDs, a luz no aro, as setas e os pedais, mas o efeito do arco que inclinava com ele (R303) tinha sumido quando as placas viraram cartões no R307: os cartões ficavam parados com o volante virado.
- **Depois:** a fileira de cartões inclina junto com o volante, girando em volta do cubo dele (abaixo da tela), até 4° no volante todo virado; volta ao centro com a mesma mola. Com "reduzir movimento" do sistema, a fileira fica parada. Todo o resto do R303/R307 igual.
- **Medido:** cenário `wheel` em 1280 × 720, que agora lê e confere a inclinação:

  | Passo | Volante | Cartões |
  | --- | --- | --- |
  | Parado | 0° | 0° |
  | Toque em →, 90 ms depois | +51,9° | +2,7° |
  | 1,2 s depois | 0° | 0° |
  | ← segurado 0,7 s | −77,6°, 5 LEDs | −4° |
  | Solto | 0° | 0° |

  Falhas: nenhuma (toque, segurar, arraste, seta, rodinha, freio e acelerador). Erros de console: 0. `menus` sem texto cortado na tela ARCADE em 1280 × 720, 1920 × 1080 e 1024 × 768.
- **Testes:** `tests/menus-r312-r316.test.ts`. `npm test` 480/480, `tsc` limpo, `npm run build` ok.

## R313 · Nome curto do modelo em cima de cada carro da fileira (2026-12-05)

- **Pedido:** "Na tela de seleção de carros, em cima do card do carro deve aparecer o nome do modelo do carro, exemplo "F40", "F1 LM" , sempre o nome curto e só o nome do modelo, deixe os cards levemente mais largo para caber em cima esses mini nomes, essas labels não devem ter fundo"
- **Depois:**
  - os 49 carros ganharam um nome curto, só o modelo (`short` em `src/game.ts`): F40, TESTAROSSA, 512 TR, 288 GTO, DINO, DINO GTS, 166 MM, 458, F430, 488, 812, SF90, 12CILINDRI, ROMA, AVENTADOR, COUNTACH 25, COUNTACH QV, DIABLO, HURACÁN, REVUELTO, TEMERARIO, F1 LM, 570S, ELVA, AE86, SUPRA, RX-7 FC, RX-7 FD, RX-7 STREET, MX-5, 240Z, GT-R R32, GT-R R34, 180SX, SILEIGHTY, 300ZX, SILVIA S13, SILVIA S14, NSX, 911 RS, 930 TURBO, CAB 2001 e as viaturas FAIRHEAVEN, NEGOTIATOR, PHOENIX, CROWN VIC, THUNDERBOLT, ENFORCER, SABA V12;
  - em cima de cada cartão da fileira, o nome em letras soltas sem fundo (carvão sobre o prata; o do escolhido em vermelho e maior junto com o cartão);
  - cartões de 11,4u para 13,6u de largura; a fileira cresceu para cima para caber os nomes, e os cartões ficaram onde estavam.
- **Medido:** cenário `garage`, que agora mede o nome de todos os 49 cartões (não só os visíveis):

  | Resolução | Nomes | Mais largo que o cartão | Com fundo | Nome mais largo | FPS | Erros |
  | --- | --- | --- | --- | --- | --- | --- |
  | 1280 × 720 | 49 | 0 | 0 | THUNDERBOLT 77/98 px | 60,1 | 0 |
  | 1024 × 768 | 49 | 0 | 0 | THUNDERBOLT 82/104 px | 59,6 | 0 |
  | 1920 × 1080 | 49 | 0 | 0 | THUNDERBOLT 115/147 px | 51,9 | 0 |

  Ficha sem texto cortado e rolagem lateral do menu 0 nas três.
- **Testes:** `tests/menus-r312-r316.test.ts` (nome curto em todo carro, em maiúsculas, até 11 letras, sem a montadora, sem repetir na montadora; marcação e CSS da etiqueta). `npm test` 480/480.

## R314 · Pausa no visual dos menus principais (2026-12-05)

- **Pedido:** "Atualize a ui do menu de pause para bater com a ui geral nova dos main menus"
- **Antes:** a pausa mantinha o visual quente (laranja, carvão e dourado) enquanto os menus principais estavam no visual R309.
- **Depois:** a pausa usa os componentes dos menus (`:is(.cab-root, .cab-pause)` em `src/styles/wangan.css`, 36 regras compartilhadas, e a paleta nas variáveis):
  - papel prata velando a corrida congelada (mais grosso à esquerda, embaixo das placas, mais fino à direita);
  - barra de título escura com o nome da página em japonês em letras grandes (一時停止, オプション, ゲーム設定…) e o nome em letras prateadas pequenas; o caminho PAUSE › OPTIONS › … em pílulas embaixo dela;
  - placas de vidro carvão com ícones verde-água e a escolhida em gel vermelho; quadro de ajuda em carvão com os títulos verde-água; pílula de teclas embaixo; RACE PAUSED em letra de máquina no canto.
  - A estrutura do R301 não mudou (itens, grupos, ícones, quadro de ajuda). A tela de resultado continua quente (`.rs-root` fora do wangan.css).
- **Medido:** cenário `pause` (13 páginas, 69 placas, pausa e OPTIONS do menu principal):

  | Resolução | Placas sem ícone | Placas cortadas | Erros |
  | --- | --- | --- | --- |
  | 1280 × 720 | 0 | 0 | 0 |
  | 1024 × 768 | 0 | 0 | 0 |
  | 1920 × 1080 | 0 | 0 | 0 |

  Capturas vistas. `smoke`: título ainda azul, corrida e drift normais, 58,3 FPS, 0 erros.
- **Testes:** `tests/menus-r312-r316.test.ts`; `tests/wangan-menus.test.ts` e `tests/wheel-select.test.ts` atualizados para os seletores compartilhados. `npm test` 480/480.

## R315 · MODE SELECT com o medalhão escolhido maior (2026-12-05)

- **Pedido:** "Na tela de seleção de inicial "arcade, control, etc, deixe a bolinha principal maior,"
- **Antes:** medalhão escolhido 1,26 × 21u (26,5u de diâmetro), vizinhos a 26u um do outro.
- **Depois:** escolhido 1,6 × 21u (33,6u, 27% maior); os outros se afastam (o primeiro a 31u do centro, os seguintes 24u adiante: o de fora fica a 55u, dentro dos 66,5u de cada lado de uma tela 4:3); o carrossel subiu 4,4u para o medalhão não encostar na dica embaixo; divisas e selo acompanham.
- **Medido:** `menus` sem texto cortado na MODE SELECT em 1280 × 720, 1920 × 1080 e 1024 × 768; em 1024 × 768 o medalhão de fora começa a ~25 px da borda. Capturas vistas. Erros: 0.
- **Testes:** `tests/menus-r312-r316.test.ts`. `npm test` 480/480.

## R316 · Só a licença do piloto no canto superior esquerdo (2026-12-05)

- **Pedido:** "Deixe a caixa de license driver apenas, sem a seleção de carro e circuito ali no canto superior esquerdo"
- **Antes:** nas telas MODE, MAKER e OPTIONS, embaixo da licença, ficavam o cartão do carro e as barras CIRCUIT e COURSE.
- **Depois:** o cartão do carro e as duas barras saíram do código e do CSS; o canto mostra só a licença. As outras telas não mudaram.
- **Medido:** `menus` nas três resoluções sem texto cortado e 0 erros; capturas da MODE SELECT e da MAKER SELECT vistas.
- **Testes:** `tests/menus-r312-r316.test.ts` (sem `carCard`, `cab-carcard`, `barCircuit`, `barCourse` no código e no CSS). `npm test` 480/480, `tsc` limpo, `npm run build` ok.

## R317 · Relógio dos menus com os efeitos e a contagem dos relógios das máquinas de rodovia (2026-12-05)

- **Pedido:** "O timer nos menus main menus deve ter os mesmos efeitos iguais dos timers de máquinas de wangan inclusive a animação de contagem"
- **Antes:** o relógio TIME mostrava o número e pulsava no fim; sem arco, sem animação de contagem e sem bipe.
- **Depois (desenho próprio, só o estilo do gênero):**
  - entra girando quando a tela abre;
  - um arco vermelho no anel esvazia com o tempo que resta, e uma luz corre o anel a cada segundo;
  - a cada segundo, o número novo entra num soco e o anterior sai voando como rastro;
  - nos últimos 10 s: soco maior, anel piscando e um bipe por segundo;
  - nos últimos 5 s: vermelho;
  - nos últimos 3 s: tremor e bipe agudo duplo com sino;
  - no zero: pisca branco e a máquina decide a escolha atual.
- **Medido** (cenário novo `timer` na MODE SELECT, 40 s, 1280×720):
  - na abertura, `wm-timer-in` rodando;
  - num segundo novo (+40 ms): número em escala 1,27, rastro "40" atrás do "39" com opacidade 0,79, e `wm-count-in`, `wm-count-out` e `wm-timer-spark` rodando;
  - +440 ms depois: escala 1, rastro em 0,00, arco em 0,959;
  - aos 9 s: classe `hurry`, `wm-count-in-hurry` e `wm-timer-flash` rodando, arco em 0,223;
  - aos 3 s: `hurry low last`, com `wm-timer-shake`, arco em 0,072;
  - no zero: classe `out`, arco em 0,000, e a tela passou para `arcade` (escolha decidida);
  - 0 erros. FPS na pressa: 45,8 (a máquina estava carregada; o `smoke` logo depois deu 44,5).
- **Não verificado:** os bipes, porque o Chrome headless roda mudo; só o código que os toca é conferido no teste.
- **Testes:** `tests/menus-r317-r320.test.ts` (marcação, classes por tempo, keyframes e bipes). `npm test` 486/486, `tsc` limpo, `npm run build` ok.

## R318 · Volante e pedais também na MODE SELECT (2026-12-05)

- **Pedido:** "Quero esse efeito e animação do volante na tela de seleções iniciais "seleção de arcade, how to play....""
- **Antes:** a MODE SELECT trocava de medalhão sem volante.
- **Depois:** a MODE SELECT tem o volante, as luzes e os pedais da ARCADE MODE:
  - ← → giram o volante: o toque dá o tranco e volta, segurar vira até o fim;
  - a fileira de medalhões inclina com o volante em torno do cubo;
  - o mouse arrasta o volante ou clica nas setas;
  - o acelerador decide e o freio volta.

  Os medalhões e a faixa de instrução subiram para o volante caber embaixo.
- **Medido** (`wheel`, 1280×720; fase nova da MODE SELECT):
  - em repouso, 0°, com 2 pedais;
  - no toque → (+90 ms), volante a 51,3°, medalhões inclinados 2,6°, 3 luzes, medalhão ARCADE → LICENSE;
  - depois de 1,2 s, 0° e 0°;
  - segurando ← por 0,7 s, −77,6°, −4° e 5 luzes, ainda na tela;
  - a ARCADE MODE seguiu igual (toque 54,9° e 2,8°; segurar −77,7° e −4°; o freio volta; o acelerador decide);
  - 0 erros;
  - `menus` nas três resoluções sem texto cortado; em 4:3 a licença não encosta no medalhão escolhido, e a pílula fica sobre a borda do volante como na ARCADE MODE.
- **Desempenho:** A/B na mesma rodada, na MODE SELECT, com o volante e os pedais e sem eles: 44,8 / 43,8 / 45,0 / 46,4 / 44,6 FPS. Não houve custo mensurável.
- **Não verificado:** volante e pedais físicos (sem hardware aqui).
- **Testes:** `tests/menus-r317-r320.test.ts` (marcação do cockpit na MODE SELECT, `stepCockpit` e `turnWheel` ao mover, inclinação no CSS). `npm test` 486/486.

## R319 · CREDIT um pouco maior (2026-12-05)

- **Pedido:** "Ali aonde fica escritos credits embaixo no canto inferior direito, deixe levemente maior"
- **Antes:** CREDIT 03 e INSERT COIN em 1,7u.
- **Depois:** 2,1u, em todas as telas dos menus e no título (INSERT COIN).
- **Medido:** `menus` nas três resoluções sem texto cortado. Capturas em 1024×768: CREDIT 03 longe da pílula de teclas e do pedal ACCEL.
- **Testes:** `tests/menus-r317-r320.test.ts`. `npm test` 486/486.

## R320 · Fileira de carros de ponta a ponta, em loop, numa barra com setas (2026-12-05)

- **Pedido:** "Na tela de seleção de carros, deixe as caixinhas pegando desde a esquerda a direita, e com setas para ir e voltar, deve ficar em looping, organize as caixas dos carros em bairro, to te mandando uma imagem em anexo como referência" ("em bairro" lido como "em barra", como na imagem de referência)
- **Antes:** a fileira de miniaturas ficava numa janela com margens e parava no primeiro e no último carro.
- **Depois:**
  - a fileira vai de ponta a ponta numa barra carvão que atravessa a tela;
  - os cartões das pontas são cortados pelas bordas, e o escolhido fica no meio;
  - é um loop: antes da F40 vêm as viaturas, e o cartão que dá a volta surge do outro lado sem cruzar a tela;
  - as setas ≪ ≫ nas pontas vão e voltam;
  - o passo entre os cartões se ajusta à forma da tela (`src/ui/stripLayout.ts`): 14,8u em 16:9 e 13,3u em 4:3, para as bordas sempre cortarem um cartão ao meio;
  - o nome curto (R313) continua em cima de cada cartão.
- **Achado na verificação:** na primeira rodada em 1024×768, com o passo fixo de 14,8u, os 9 cartões iam de 9 a 1015 px, deixando 9 px de barra vazia em cada ponta (a metade de uma tela 4:3 tem 4,5 passos). Com o passo ajustado, ficaram 11 cartões, de −43 a 1067 px.
- **Medido** (`garage`):

  | Resolução | Cartões à vista | De … até (px) | Maior passo por quadro no ← | FPS (fileira à mostra / escondida / à mostra) | Nome mais largo |
  | --- | --- | --- | --- | --- | --- |
  | 1280×720 | 13 | −45 … 1325 (tela 1280) | 110 px (passo 107) | 58,9 / 55,1 / 52,1 | THUNDERBOLT 77/98 px |
  | 1024×768 | 11 | −43 … 1067 (tela 1024) | 65 px | 55,1 / 58,9 / 60 | THUNDERBOLT 82/93 px |
  | 1920×1080 | 13 | −68 … 1988 (tela 1920) | 87 px | 34,6 / 34,0 / 31,4 | THUNDERBOLT 115/147 px |

  Nas três resoluções:
  - a barra tem a largura da tela;
  - o último carro (índice 48) fica à esquerda do primeiro;
  - ← na F40 vai ao SABA V12;
  - ≫ volta à F40;
  - os 49 nomes cabem, sem fundo;
  - menu sem rolagem lateral e 0 erros.
- **Desempenho:** o FPS variou para os dois lados entre rodadas e dentro delas. Um A/B intercalado na mesma rodada, em 1280×720, deu 59,5 com a fileira, 60 sem ela e 60 com ela de novo; com a fileira sem filtros, sem a barra ou numa camada própria, 59,7 a 60. A fileira não tem custo mensurável. O 1080 baixo era a máquina ocupada no momento (o `smoke` logo depois deu 44,5, contra 58,3 mais cedo no mesmo dia, no R312–R316).
- **Testes:** `tests/menus-r317-r320.test.ts`:
  - o passo dá um número inteiro de cartões em cada metade em sete formatos de tela (de 800×600 a 2560×1080), com o escolhido sem encostar no vizinho;
  - os deslocamentos dão a volta;
  - o cartão que dá a volta salta;
  - a barra e a janela têm largura total, com setas.

  A largura dos cartões no teste do R313 agora segue o passo. `npm test` 486/486, `tsc` limpo, `npm run build` ok.

## R321 · ARCADE MODE sem chacoalhar ao trocar de jogo (2026-12-05)

- **Pedido:** "Na tela de Arcade mode aonde selecionar o modo de jogo eu não quero aquele efeito de chacoalhar ao passar entre as opções"
- **Antes:** a cada troca de jogo:
  - o volante dava um tranco (`kickWheel`) e balançava além do centro, com cerca de 9% de sobressinal;
  - a fileira de cartões inclinava com o volante (R312);
  - o cartão passava do lugar e voltava;
  - o ícone entrava girando 30°.
- **Depois:**
  - sem tranco;
  - a fileira fica parada;
  - o cartão desliza até o lugar e para;
  - o ícone aparece por esmaecimento onde está.
  As medidas do volante estão no R333, que estendeu o pedido às outras telas com volante.
- **Medido:** `menus` em 1280×720, 1920×1080 e 1024×768, com todas as telas ok e 0 erros de console.
- **Testes:** `tests/menus-r321-r334.test.ts` (sem `kickWheel`, as regras do R321 no CSS) e o teste do R312 atualizado. `npm test` 497/497.

## R322 · CIRCUIT SELECT com a print em caixa reta (2026-12-05)

- **Pedido:** "Na tela de circuito select, o print de preview está num formato de losangulo, quero em formato de caixa"
- **Antes:** os cartões de circuito são placas (`.cab-plate`). O `cabinet.css` inclinava os filhos delas ao contrário (skewX 12°), o que transformava a print num losango.
- **Depois:** nos cartões de circuito e de percurso (`.cab-cc`), os filhos não têm transformação. A print, a etiqueta e o rótulo são caixas retas (regra R322/R323 em `src/styles/wangan.css`).
- **Medido:** `menus` nas três resoluções, sem texto cortado e com 0 erros. Na captura da CIRCUIT SELECT, a print é um retângulo.
- **Testes:** `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R323 · COURSE SELECT com a caixa do percurso reta (2026-12-05)

- **Pedido:** "No course select , a caixa com o ramo também está losangulo deixe uma caixa"
- **Depois:** a mesma regra do R322 vale para os cartões de percurso: a caixa do ramo e o texto ficam retos.
- **Medido:** `menus` nas três resoluções, sem texto cortado e com 0 erros.
- **Testes:** os do R322.

## R324 · MAKER SELECT no meio da tela, com o volante embaixo (2026-12-05)

- **Pedido:** "Na tela de maker select, deixe as caixas de montadoras no centro da tela, embaixo deixe aquele efeito de volante"
- **Depois:**
  - as montadoras ficam no meio da tela: o centro dos cartões em 47u e o escolhido entre 37,3 e 56,7u, longe do cartão da licença;
  - embaixo vem o cockpit do ARCADE MODE: o aro do volante a partir de 65u e os pedais entre 72 e 91,5u, com a pílula de controles à esquerda do volante;
  - o volante gira com as setas e a fileira não inclina com ele (R321).
- **Medido:**
  - `menus` nas três resoluções, sem texto cortado e com 0 erros;
  - o volante na MAKER SELECT: toque com pico de 11,6° e volta sem passar do centro (R333).
- **Testes:** `tests/menus-r321-r334.test.ts` (a posição do anel e as três telas com volante). `npm test` 497/497.

## R325 · MAKER SELECT sem a faixa com a contagem e o texto da marca (2026-12-05)

- **Pedido:** "Na tela de maker select remova aquela caixa que mostra 5/10... e uma leve descrição da marca"
- **Depois:** a faixa com "5 / 10", o nome e a descrição da montadora saiu da tela. Ficaram os logotipos e o volante.
- **Medido:** `menus` nas três resoluções, com 0 erros.
- **Testes:** `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R326 · Seleção de carro sempre com o modelo detalhado e um círculo de carregando (2026-12-05)

- **Pedido:** "Na tela de car select, deixe sempre os modelos ali em alta resolução, se ele não tiver carregado ainda, deixe um efeito de loading circular igual do YouTube ali aonde fica o carro"
- **Antes:** enquanto o modelo detalhado carregava, a garagem mostrava a versão leve (LOD).
- **Depois:**
  - a garagem giratória só mostra o carro no modelo detalhado;
  - enquanto ele carrega, um arco vermelho gira, crescendo e encolhendo, no ponto da tela onde o carro vai ficar;
  - o renderer projeta esse ponto (`carLoading()`), e o menu posiciona o círculo.
- **Medido** (sonda `r332-probe.mjs` em 1280×720, rede lenta): o círculo apareceu em 7 ms e ficou até 4779 ms, em 762,322 px (46 px), e sumiu quando o carro apareceu. 0 erros.
- **Testes:** `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R327 · RIVAL SELECT com o quadro mais baixo, sem contagem e com o modelo do carro (2026-12-05)

- **Pedido:** "Na tela de seleção do rival deixe o card mais para baixo, / Remova aquela contagem de "16/23 nome do rival" / No card embaixo, de cada carro no lugar do texto japonês deixe o modelo do carro (a versão resumida, sem montadora)"
- **Depois:**
  - o quadro do rival começa em 27u (era 13u);
  - a faixa "16 / 23 · nome" saiu;
  - cada cartão de baixo mostra o apelido e o nome curto do carro do rival (`car.short`, sem montadora) no lugar do texto japonês.
- **Medido:** `menus --gameType=sp` em 1280×720 com a RIVAL SELECT ok, mais as três resoluções do R332. 0 erros.
- **Testes:** `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R328 · LET'S RACE antes do NOW LOADING (2026-12-05)

- **Pedido:** "Antes da tela de loading pré corrida, exiba um efeito de fechado e escrito " let's race" com um efeito de som de aceleração rápida e um som bem arcade, quero algo bem dessas máquinas de arcade de corrida"
- **Depois:**
  1. Duas portas fecham sobre a tela e LET'S RACE aparece no meio, com uma acelerada curta de motor e um acorde de fliperama (`'lets-race'` em `src/audio/arcade.ts`).
  2. As portas abrem sobre o NOW LOADING (`src/ui/letsRace.ts`, CSS em `src/styles/controls.css`).
- **Medido** (sonda em 1280×720):
  - fechado em 482 ms;
  - abrindo, com o NOW LOADING por trás, em 1439 ms;
  - a palavra ocupa de 308 a 972 px;
  - 0 erros.
- **Não verificado:** o som, porque o headless roda mudo.
- **Testes:** `tests/menus-r321-r334.test.ts` (a chamada dura menos de 1,5 s, `letsRace.open()`, o som e o CSS). `npm test` 497/497.

## R329 · Carros da qualidade ALTA sem compressão nas texturas (2026-12-05)

- **Pedido:** "Na qualidade alta, os modelos dos carros estão compactando demais, melhore a qualidade disso"
- **Antes:** mapas de 512 px no modelo do jogador e de 128 px no LOD, em WebP com qualidade 80–82, e filtro anisotrópico 4×.
- **Depois:**
  - `development/models/upgrade-textures.mjs` refez os mapas a partir das imagens da fonte, achadas pela imagem e não pelo nome: até 1024 px no jogador e 256 px no LOD, em WebP 95, com teto de 64 MB por carro;
  - os mapas editados para o jogo ficaram como estavam;
  - na ALTA, as texturas dos carros usam o filtro anisotrópico máximo da GPU (16×), via `src/render/sharpTextures.ts`.
- **Medido:**
  - 323 mapas aumentados, 350 só recodificados e 119 mantidos, em 91 dos 98 arquivos;
  - download do jogador de 27.649 para 40.446 KB, e dos LOD de 5.252 para 7.205 KB;
  - GPU dos LOD de 19 para 65,6 MB; no jogador, média de 20,7 MB por carro e maior de 76 MB (Aventador, sem mudança);
  - as vistas de geometria dos 98 arquivos estão byte a byte iguais às de antes;
  - o pior bloco de 16 px entre mapa novo e antigo ficou em 13,9;
  - capturas da garagem em 1920×1080 (NSX, Supra, Temerario, F1 LM, RX-7 FD e viatura): texturas nítidas e no lugar, com as letras da viatura limpas;
  - nível anisotrópico 16, com 271 a 402 texturas registradas.
- **Créditos:** `refresh-credits.mjs` atualizou bytes e sha256 de 91 arquivos em `vehicle-credits.json` e acrescentou a frase "Textures rebuilt from the source images" às `modifications` de 46 carros. `docs/credits.md`, `VEHICLE_CREDITS.txt` e `docs/assets.md` também foram atualizados.
- **Não verificado:** a geometria não foi refeita. Os carros com fonte de 512 px só ganharam a recodificação.
- **Testes:** `tests/menus-r321-r334.test.ts` (largura dos mapas dentro dos GLB e o registro do filtro). `npm test` 497/497.

## R330 · Pista e trânsito da qualidade ALTA mais nítidos (2026-12-05)

- **Pedido:** "A qualidade da pista e carros do tráfego estão compactando muito na qualidade alta, melhore isso"
- **Depois:**
  - o asfalto, as encostas da serra e as paredes do túnel usam o filtro anisotrópico 16× na ALTA;
  - os carros do trânsito usam os LOD com mapas de 256 px (R329);
  - a sombra subiu de 2048 para 3072 px;
  - o governador da ALTA ganhou escada própria (detalhes no R334).
- **Medido:** a sonda `r330-traffic.mjs` (1920×1080, costa expert, o jogador a 14 m de um carro do trânsito) deu 3 capturas com o trânsito nítido e 0 erros.
- **Testes:** os do R329 e o do R334. `npm test` 497/497.

## R331 · Pausa de console: corrida congelada, película preta, quatro botões e OPTIONS em cartões (2026-12-05)

- **Pedido:** "[2 imagens] Quero que o pause menu se inspire na primeira imagem, deixando o jogo congelado , uma película preta e 4 opções lado a lado e a options algo mais parecido com a segunda imagem"
- **Depois:**
  - a corrida fica congelada sob uma película preta, e o HUD some;
  - RESUME, RESTART, OPTIONS e QUIT ficam lado a lado, com os dados da corrida em cima;
  - OPTIONS tem abas (GAME, CAMERA, CONTROLLER, SOUND e DISPLAY, trocadas com Q/E) e uma grade de cartões com ícone, título, descrição e valor;
  - a escolha abre um detalhe com a lista;
  - ESC volta.
- **Achados na verificação:**
  - os cartões de escolha herdavam a classe da lista (`pz-choice`) e ficavam deitados; a classe virou `pz-card-${kind}`;
  - o HUD aparecia por cima do título; agora ele some sob a pausa;
  - em 4:3, a última linha da grade era cortada; ganhou esmaecimento e margem de rolagem.
- **Medido:** cenário `pause` em 1280×720, 1920×1080 e 1024×768:
  - os quatro botões lado a lado;
  - as cinco abas;
  - clique em SOUND e em CONTROLLER;
  - o detalhe de uma escolha e o de volume;
  - a espera de nova tecla, ESC e RESUME;
  - 0 textos cortados e 0 erros.

  Em 1024×768, o último cartão (543–662 px) cabe na janela da grade (150–687 px) depois de rolar 137 px, e a rolagem volta ao topo.
- **Testes:** `tests/menus-r321-r334.test.ts`, mais os testes do R301 e do R314 atualizados para o layout novo. `npm test` 497/497.

## R332 · RIVAL SELECT com o rival estacionado num estacionamento mínimo (2026-12-05)

- **Pedido:** "Na tela de seleção de rival, abandone a câmera 3D ligada, exiba os modelos (assim como na seleção do meu carro) mas eles estão em um ambiente de estacionamento minimalista, 3D e estão numa pose estilo a da imagem em anexo / Use a imagem em anexo como referência pro ambiente e a posição do carro / Sempre exiba o carro em hi-res aqui, parado, e se ele demorar para aparecer aparece o efeito de carregando"
- **Antes:** o carro do rival dirigia, driftava e às vezes andava em duas rodas, com a câmera seguindo.
- **Depois:**
  - o carro do rival fica parado numa vaga de um estacionamento escuro e mínimo (`src/render/parkingStudio.ts`), visto em três quartos de frente, como na referência;
  - só aparece no modelo detalhado;
  - enquanto o modelo carrega, o mesmo círculo do R326 fica onde ele vai parar.
- **Medido** (rede lenta, 1280×720):
  - o círculo em 832,322 px na primeira RIVAL SELECT, ficando até o modelo chegar (7033 ms);
  - na troca para um rival já carregado, sem círculo;
  - FPS de 60, 47,8 e 60 em rodadas seguidas;
  - enquadramento conferido nas três resoluções;
  - 0 erros.
- **Testes:** `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R333 · Nenhuma tela com volante chacoalha ao trocar de opção (2026-12-05)

- **Pedido:** "Nas telas que tem o volante não quero aquele efeito de chacoalhar ao passar entre as opções"
- **Antes:** um toque girava o volante 51,3°, o anel inclinava 2,6° e o volante passava cerca de 9% do centro na volta. As setas do lado saltavam 2u.
- **Depois:**
  - o volante tem amortecimento crítico (razão ≥ 1), sem tranco e sem inclinar o anel nem os cartões;
  - a seta do lado do movimento só acende.
  Vale para ARCADE MODE, MODE SELECT e MAKER SELECT.
- **Medido** (amostra quadro a quadro):
  - pico do toque de 9,2° na MODE, 11,8° na ARCADE e 11,6° na MAKER, voltando sem passar do centro;
  - segurando a seta, −77,7°;
  - FPS de 58 e 60,1;
  - 0 erros.
- **Testes:** `tests/menus-r321-r334.test.ts` simula um toque: o pico fica abaixo da metade do ângulo máximo e o volante nunca cruza o centro. O teste do R303 foi atualizado. `npm test` 497/497.

## R334 · ALTA mais nítida, mesmo custando máquina (2026-12-05)

- **Pedido:** "Ainda tá comprimido demais, deixe um pouco melhor os gráficos mesmo que custe um pouco pra máquina"
- **Antes:**
  - a ALTA desenhava na resolução da tela (1920×1080), e o governador descia até 45% (864×486);
  - texturas de 512 e 128 px em WebP 80–82;
  - anisotropia 4×;
  - sombra de 2048.
- **Depois:**
  - superamostragem de 1,25× num monitor comum (`RENDER_RATIO`, até 1,75× em tela HiDPI);
  - o governador da ALTA (`HIGH_LOAD_STEPS`) devolve primeiro a superamostragem, depois tira efeitos e só então um pouco de resolução, nunca abaixo de 80% da tela;
  - mapas recodificados da fonte em WebP 95, inclusive os que não aumentaram;
  - sombra de 3072;
  - a LEVE continua como estava.
- **Critério ajustado:** a spec dizia que o governador nunca baixaria a resolução na ALTA. Na primeira tentativa (escala 1 em todos os passos), a sonda deu 14 FPS e o bench, de 15 a 24 FPS no último passo. Ficou o piso de 80% da tela.
- **Medido** (1920×1080, ALTA):

  | | Antes | Depois |
  | --- | --- | --- |
  | Buffer no passo 0 | 1920×1080 | 2400×1350 |
  | Buffer no último passo | 864×486 | 1536×864 |

  - **A/B intercalado com o governador parado** (`msaa` 0, `reach` 0,6):

    | Resolução | Costa (FPS) | Rodovia (FPS) | Duelo (FPS) |
    | --- | --- | --- | --- |
    | 0,8× | 27,6 / 30,6 | 27 / 29,4 | 32,3 / 35,4 |
    | 0,45× | 43 / 43,3 | 40,8 / 38 | 48 / 42,1 |

  - **`npm run bench` com o governador ligado:** todas as cenas no passo 7 (1536×864). FPS médio, 1ª/2ª medição, com outros programas usando 6–18% da GPU:

    | Cena | FPS médio |
    | --- | --- |
    | coast | 29,1 / 27 |
    | drift | 27,2 / 26,2 |
    | draft | 31,1 / 33,4 |
    | crash | 39,1 / 40,6 |
    | touge | 38,6 (OK) |
    | sakura | 31 / 30,7 |
    | shiosai | 35,4 / 33,8 |
    | miami | 29,6 / 28,4 |
    | highway | 24,9 / 25,2 |
    | duel | 31,7 / 25,1 |

    **Resultado: FALHOU** em nove cenas, pelo critério de média ≥ 30 FPS e p99 ≤ 34,5 ms. No R293, com o piso antigo, todas passavam.
  - **Outras rodadas:**
    - sonda `r334-look` com a mesma cena na razão antiga e na nova: a nova mais nítida no asfalto e no trânsito;
    - `smoke` a 42,3 FPS (1280×720);
    - 0 erros de console em todas.
- **Custo aceito:** a ALTA fica abaixo de 30 FPS nas cenas pesadas desta GPU integrada. Para segurar 30 FPS, use a LEVE. Detalhes em `.docs/technical/high-quality-sharpness.md`.
- **Testes:** `tests/menus-r321-r334.test.ts`:
  - escada da ALTA mais leve a cada passo e nunca abaixo de 0,8× da tela;
  - `loadSteps`;
  - sombra de 3072;
  - `applyLoad(loadSteps(quality)[…])`.

  `npm test` 497/497, `tsc` limpo, `npm run build` ok.

## R335 · Qualidade ULTRA: nada comprimido na corrida (2026-12-06)

- **Pedido:** "Vamos criar uma qualidade de gráfico muito alta, aonde nenhum gráfico durante a corrida é comprimido, mesmo que o meu pc chore um pouco"
- **Antes:** duas qualidades. A mais alta, a ALTA, deixava o governador descer até 80% da tela, MSAA 2 e alcance 0,85, com o trânsito em mapas de 256 px, as texturas geradas no tamanho lógico e a sombra em 3072 px.
- **Depois:** terceira qualidade, ULTRA (LEVE → ALTA → ULTRA no botão e no OPTIONS):
  - buffer em 1,5× a tela (até 2× em HiDPI);
  - governador parado: todos os passos em carga cheia, e a corrida não é julgada;
  - MSAA até 8× e sombra de 4096 px;
  - 45 carros com versão leve em mapas de 512 px (`<id>-lod-ultra.glb`, geometria idêntica, 11 MB contra 7,2 MB);
  - texturas geradas do circuito com o dobro de pixels, até 2048 px.
- **Medido** (Costa Rossa EXPERT, 1920×1080, GPU integrada Intel, A/B intercalado em duas rodadas no mesmo build):

  | | ALTA | ULTRA |
  | --- | --- | --- |
  | Buffer | 1727×971 no passo 4, 1536×864 no fim | 2880×1620 (razão 1,5), fixo |
  | Carga | escala 0,72, MSAA 2, alcance 0,85 | escala 1, MSAA 8, alcance 1 |
  | Sombra / trânsito em 512 px / detalhe do canvas | 3072 / 0 / 1 | 4096 / 45 / 2 |
  | FPS | 38,2 / 40,8 | 16,3 / 15,8 |
  | Chamadas de desenho | 346 | 435 / 436 |
  | Triângulos | 314.741 / 318.581 | 380.440 / 383.648 |

  0 erros de console nas duas.
- **Texto:** a descrição de GRÁFICOS ("LEVE para placas integradas; ULTRA não reduz nada na corrida, mesmo que pese.") cabe na pausa e no OPTIONS do menu principal em 1280×720, 1920×1080 e 1024×768 (cenário `pause`: 15 páginas, 27 linhas, 0 cortes, 0 erros em cada uma).
- **Não verificado:** a ULTRA numa GPU dedicada. Nesta GPU integrada ela fica em ~16 FPS.
- **Testes:** `tests/r335-ultra.test.ts` (5):
  - qualidades, ordem e valor salvo;
  - escada da ULTRA toda em carga cheia;
  - buffer, MSAA, sombra e encaixe da sombra;
  - canvas em dobro com o ruído sem suavização e o teto de 2048 px;
  - arquivos `-lod-ultra`: mesmas imagens, até 512 px, nenhuma menor, geometria igual, créditos e o `dispose()` na troca.

  `npm test` 516/516, `tsc` limpo, `npm run build` ok.

## R336 · CONTROLS no lugar de HOW TO PLAY: teclado ou joystick, mapeamento, salvar e padrão (2026-12-06)

- **Pedido:** "No menu inicial, nos main menu, aonde invés do botão how to play eu quero um chamado controls, aonde a pessoa pode configurar melhor os controles, se vai usar teclado ou joystick, mapeamento dos controles, opção de salvar ou voltar pro default"
- **Antes:** o MODE SELECT tinha HOW TO PLAY, que abria o guia de técnicas. As teclas só se trocavam na pausa, e no joystick só as duas marchas, entre B, X, Y, LB e RB.
- **Depois:** CONTROLS (操作設定) no MODE SELECT, com:
  - abas TECLADO e JOYSTICK, com o selo EM USO;
  - a linha do joystick conectado e o tipo dele;
  - 10 cartões por aparelho, com até 3 teclas ou 2 botões por ação;
  - captura pela tecla ou pelo botão, com troca com o dono e recusa quando uma ação ficaria vazia;
  - Del ou o botão direito do mouse limpam um espaço;
  - SALVAR, PADRÃO, TÉCNICAS (o guia antigo, com as teclas atuais) e VOLTAR, com a pergunta das mudanças não salvas.

  No joystick, ACELERAR, FREAR, TOQUE DE DRIFT, DUAS RODAS, as marchas e a CÂMERA aceitam A, B, X, Y, LB, RB, LT, RT, SELECT, L3 e R3. Os padrões de fábrica não mudaram.
- **Medido** (cenário `controls`, 1280×720, joystick falso por `navigator.getGamepads`):
  - ACELERAR ← I;
  - Z em ACELERAR levou X para FREAR;
  - ESPAÇO num espaço vazio da CÂMERA recusado (única tecla do TOQUE DE DRIFT);
  - DEL na única tecla da CÂMERA recusado;
  - o botão direito limpou um espaço;
  - ESC cancelou a espera;
  - PADRÃO voltou ao de fábrica;
  - remapeamento com o mouse.
- **No joystick:**
  - sem controle: "NENHUM JOYSTICK · CONECTE E APERTE UM BOTÃO";
  - com o id do Xbox: "JOYSTICK CONECTADO · XBOX";
  - ACELERAR ← LB pelo próprio controle;
  - REDUZIR MARCHA ← LB trocou e levou B para ACELERAR;
  - com o id do DualSense, os nomes viram ○ ✕ L1 e "✕ DECIDE".
- **Salvar e recarregar:**
  - ESC com mudanças abriu a pergunta, e ESC a fechou;
  - SALVAR gravou `rosso-bindings` (ACELERAR KeyI, KeyX, KeyW), `rosso-pad-bindings` (ACELERAR [1, 0], REDUZIR MARCHA [4]) e `rosso-input-device` = gamepad;
  - TÉCNICAS abriu o guia com ACELERAR "I / X / W";
  - depois de recarregar: EM USO no JOYSTICK e as teclas salvas;
  - DESCARTAR não gravou nada.
- **Na corrida:** ↑ deu 0 km/h e I deu 79 km/h.
- **Resoluções:** nenhum texto cortado em 1280×720, 1920×1080 e 1024×768. 0 erros de console.
- **Não verificado:** um volante ou joystick físico. O controle foi simulado.
- **Testes:**
  - `tests/r336-controls.test.ts` (7): troca entre ações, recusa, Del, padrões, tipo do joystick, markup e CSS em uma linha;
  - `tests/input.test.ts` (11): comparam as marchas com `padGears`, e o valor inválido salvo agora é START ou o D-pad.

  `npm test` 516/516.

## R337 · CONTINUE? de fliperama depois de perder: GAME OVER, 9 → 0, música de tensão (2026-12-06)

- **Pedido:** "Quando eu perder uma batalha para um rival ou para o time attack, eu quero um texto de game over e uma contagem bem grande ao estilo fliperamas de arcades de corrida mesmo , tendo mais créditos eu posso dar enter e continuar e ele exiba um barulho de aceleração, durante a contagem fazem uma música tipo o do sonic na água, quando vai chegando nos últimos números a. Música vai ficando mais intença, se o jogador não reagir da game over mesmo e volta pra tela de selecionar modo"
- **Antes:**
  - o duelo perdido ia para a folha YOU LOSE;
  - o TIME UP ia para o resultado com CONTINUE? parado;
  - nenhuma contagem e nenhuma música.
- **Depois** (`src/ui/continueScreen.ts`, `src/styles/continue.css`, `src/audio/continueMusic.ts`), sobre a corrida congelada:
  - a derrota bate em 1,4 s (YOU LOSE com o motivo e o rival, ou TIME UP com circuito e distância);
  - GAME OVER, CONTINUE? e um número de 34u de 9 a 0, um por segundo, com um anel que esvazia; do 3 para baixo, vermelho e alarme na borda;
  - com crédito, Enter, A, ✕, R ou um clique gastam um crédito e começam a mesma corrida com a acelerada do carro e o LET'S RACE;
  - sem crédito, o primeiro Enter põe ficha e o segundo continua;
  - Esc adianta um número;
  - no fim do 0, GAME OVER grande, o som final e o MODE SELECT.
- **Música:** original, uma figura em lá menor com o pedal na oitava e a voz de cima descendo até o trítono.
  - Notas por segundo: 4 nos números 9 a 7, 6 no 6 e no 5, 8 do 4 ao 2, e 12 no 1.
  - Um semitom acima a cada número.
  - Camadas: baixo; arpejo do 7; chimbal e bumbo do 6; metais diminutos do 4; alarme do 3; ruído subindo no 1.
- **Medido** (cenário `continue`, 1280×720, rodada completa):
  - números trocando a cada 997, 1000 e 1013 ms;
  - no 5, a música em 180 BPM, +4 semitons, com baixo, arpejo, chimbal e bumbo;
  - no 3, 240 BPM, +6 semitons, com metais e alarme;
  - ENTER com 2 créditos: crédito 1, corrida recomeçada e tela fechada.
- **No duelo:**
  - ENTER com 1 crédito deixou 0 créditos e recomeçou o duelo com o mesmo rival (carro `ferrari-166mm` antes e depois);
  - sem crédito: "PRESS ENTER TO INSERT A COIN"; o 1º ENTER deu 3 créditos e "PRESS ENTER TO CONTINUE", e o 2º continuou com 2 créditos.
- **Sem resposta:** GAME OVER em 11.382 ms depois de abrir (previsto 11,4 s) e MODE SELECT em 14.617 ms (modo garage, tela mode).
- **Resoluções:** 1280×720, 1920×1080 e 1024×768, com o rival de nome mais largo, TROUBLE & DOUBLE. Banner, contagem e GAME OVER sem texto cortado e sem blocos sobrepostos. 0 erros de console.
- **Não verificado:** a música, a acelerada e os sons, que não são ouvidos no headless mudo. O estado da música foi conferido por `__rossoCoast.audio().continue`.
- **Testes:** `tests/r337-continue.test.ts` (7):
  - linha do tempo;
  - música mais rápida, mais aguda e com mais camadas, e a figura que não é escala cromática subindo;
  - textos e escape da fala do rival;
  - contagem sozinha até GAME OVER e MODE SELECT, uma vez;
  - crédito, ficha e as teclas ignoradas no primeiro meio segundo;
  - ESC adiantando;
  - ligação no `main.ts`, no `index.html`, no áudio e no CSS em uma linha.

  O `continue.css` entra antes do `wangan.css`, que continua o último (teste do R309). `npm test` 516/516, `tsc` limpo, `npm run build` ok. `smoke` a 46,7 FPS e `menus` nas três resoluções sem cortes, com 0 erros.

## R338 · Batidas com peso, no estilo Burnout 3 (2026-12-06)

- **Pedido:** "Refine as batidas, hoje o meu carro e o carro quase não tem efeito e reação de colisão, melhore isso aí estilo burnout 3"
- **Antes:**
  - o carro do trânsito atingido só era empurrado de lado, e a câmera de crash do R199 o mostrava numa pose torta montada para a cena;
  - o seu carro só perdia velocidade e tremia a câmera.
- **Depois:**
  - o carro atingido reage pela simulação (`src/wreck.ts`, determinístico):
    - um toque leve o empurra de lado e ele volta para a faixa;
    - uma batida de verdade o empurra, o gira e, acima de 11 m/s de diferença, o joga no ar rodando e capotando;
    - ele quica, bate no guard-rail e desliza até parar sobre as rodas ou de teto, levando junto quem estiver no caminho;
    - os carros de trás desviam de faixa ou freiam;
  - o seu carro leva um tranco de giro (batida fora do centro) e um empurrão de lado, e os dois somem em menos de meio segundo. A carroceria sacode nas molas (também no contato com o rival do duelo), e a câmera treme conforme a força;
  - efeitos (`src/render/wreckFx.ts`, das mesmas pools, sem chamada de desenho a mais) e sons de queda, raspada, guard-rail e carro levado junto:
    - faíscas, clarão, vidro e lascas das duas pinturas;
    - faíscas raspando, fumaça dos pneus e do motor, poeira e pedaços na queda;
    - fumaça do capô depois de uma batida forte;
  - a câmera de crash acima de 200 km/h continua e sobe com o carro no ar até a metade.
- **Medido** (cenário novo `crash`, batida por trás a 240 km/h e de raspão a 150 km/h com 1,3 m de deslocamento):
  - **1920×1080:**
    - a batida aos ~281 ms, de 243 para 76 km/h;
    - aos 0,76 s o carro está a 3,05 m de altura, de nariz para cima (−121°);
    - aos 1,49 s ele leva junto um segundo carro (cadeia de profundidade 1);
    - aos 2,42 s está de teto (179°), depois de 2 quiques, raspando;
    - de raspão, o carro sai do chão (0,34 m) e o capô solta fumaça por 3,7 s;
  - **1024×768:** a batida aos 255 ms, de 244 para 75 km/h; de teto aos 2,37 s, depois de 2 quiques;
  - **1280×720:** o carro sobe 2,54 m, capota, quica 2 vezes e termina de teto raspando; fumaça do capô de 4,28 s depois da segunda batida; um segundo carro levado junto.
- **Desempenho, antes e depois:**
  - **Como foi montado o "antes":** o commit do git é de 3/12, muito anterior ao R338, então não servia. O código anterior ao R338 foi reconstruído numa pasta separada, desfazendo as 71 substituições dos scripts de edição do R338 (lidas do histórico da sessão; nenhum conflito) e o `sed` em `src/circuits.ts`, e apagando `src/wreck.ts` e `src/render/wreckFx.ts`. Essa cópia passou no `tsc`, sem nenhuma menção ao R338. Ela foi compilada com os mesmos assets e servida na porta 8094.
  - **Cenário novo `crash-ab`:** usa só o que existe nos dois builds (`teleport` e `rearEnd`, do R199). Mede o FPS e o JS por quadro em 2,5 s de cruzeiro, em 2,5 s depois de cada batida a 240 km/h (o cenário espera a queda de velocidade que confirma a batida) e nos 2,5 s seguintes, com duas batidas por rodada. As rodadas foram intercaladas: antes, depois, antes, depois.
  - **1280×720** (média de 4 rodadas de cada lado, com a batida confirmada em todas):

    | Build | Cruzeiro | Batida | Depois | JS na batida |
    | --- | --- | --- | --- | --- |
    | Antes do R338 | 38,1 FPS | 37,5 FPS | 34,9 FPS | 9,72 ms |
    | Com o R338 | 38,6 FPS | 39,2 FPS | 35,0 FPS | 10,07 ms |

    Somando as 3 rodadas de uma primeira série, sem a confirmação da batida, a janela da batida dá 36,0 FPS antes e 35,9 FPS depois (7 rodadas de cada lado).
  - **1920×1080** (média de 3 rodadas de cada lado):

    | Build | Cruzeiro | Batida | Depois | JS na batida |
    | --- | --- | --- | --- | --- |
    | Antes do R338 | 26,3 FPS | 29,4 FPS | 30,9 FPS | 12,48 ms |
    | Com o R338 | 28,2 FPS | 31,9 FPS | 32,2 FPS | 12,23 ms |
  - **Conclusão:** nenhuma perda de FPS mensurável. A diferença entre as rodadas do mesmo build (31,8 a 40,1 FPS no cruzeiro em 1280) é maior que a diferença entre os builds. O JS dos destroços custa cerca de +0,35 ms por quadro na janela da batida, e as partículas saem das pools que já existiam.
  - **Rodadas do cenário `crash`** (com o R338 apenas), com destroços e sem: 1280 de 32,2 para 29,3 FPS (10,31 → 10,66 ms de JS) e, noutra rodada, de 31,4 para 25,9; 1920 de 27,3 para 30,2; 1024 de 37,8 para 32,4. Essas rodadas comparam momentos diferentes da mesma corrida (cruzeiro a 200 km/h contra o carro freado no meio dos destroços), não builds; a comparação justa é a do `crash-ab` acima.
  - **`npm run bench`** (1920×1080, governador ligado, todas as cenas no passo 7, 1536×864; `development/output/bench-2026-12-06-11-41-30`): FPS médio, 1ª/2ª medição, com outros programas usando 0–1% da GPU:

    | Cena | R338 | R334 (último bench registrado) |
    | --- | --- | --- |
    | coast | 37,7 (OK) | 29,1 / 27 |
    | drift | 26,3 / 30,2 | 27,2 / 26,2 |
    | draft | 40,7 (OK) | 31,1 / 33,4 |
    | crash | 48,3 (OK) | 39,1 / 40,6 |
    | touge | 42,1 (OK) | 38,6 |
    | sakura | 35,9 / 36,9 (OK na 2ª) | 31 / 30,7 |
    | shiosai | 41,6 (OK) | 35,4 / 33,8 |
    | miami | 40,3 / 38,2 (OK na 2ª) | 29,6 / 28,4 |
    | highway | 36,8 / 35,1 | 24,9 / 25,2 |
    | duel | 40,2 / 38,5 (OK na 2ª) | 31,7 / 25,1 |

    **Resultado: FALHOU** no drift (1% low de 15 e 19,7 FPS) e no highway (1% low de 20 FPS nas duas medições), pelo critério do p99 ≤ 34,5 ms. Todas as cenas estão mais rápidas que no bench do R334, quando o custo da nitidez da ALTA foi aceito (R329–R335) e nove cenas falhavam. A cena `crash` passa com folga. 0 erros de console.
- **Console:** 0 erros nas três resoluções.
- **Testes:** `tests/r338-crashes.test.ts`, com 12 testes:
  - o toque que se recupera;
  - o destroço que decola, cai, para dentro dos guard-rails, sobre as rodas ou de teto;
  - os sinais de rolagem, arfagem e guinada, e o carro na contramão;
  - o determinismo e a profundidade da cadeia;
  - o desvio e a frenagem;
  - a batida por trás a 240 km/h no Rapier;
  - o tranco de giro que some;
  - o pool de corpos ligado e desligado;
  - as poses de teto e de lado, e o sacolejo da carroceria;
  - a ligação no renderizador e no som.

  `npm test` 529/529, `tsc` limpo, `npm run build` ok.

## R339 · Seis rivais fora do jogo (2026-12-06)

- **Pedido:** "Vamos remover por definitivo os seguintes rivais: mercant man II, agent nitro II, Royal Clown e gamer GT133,  Ryu Dragon, Ryan Martinez eles da galeria de rivais, arquivos de falas e configurações, não teremos mais eles no jogo (os assets deles mova para uma subpasta chamada "unused")" (o "gamer GT133" é o GAMER GT123).
- **Depois:**
  - MERCANT MAN II, AGENT NITRO II, ROYAL CLOWN, GAMER GT123, RYU DRAGON e RYAN MARTINEZ saíram de:
    - `src/battle/rivals.ts`;
    - todas as falas (as folhas próprias de AGENT NITRO II, ROYAL CLOWN, GAMER GT123 e RYAN MARTINEZ, e os blocos nas folhas compartilhadas);
    - emojis, exibição e toda configuração por rival.
  - Os ids ficam em `REMOVED_RIVALS`: um save com um deles escolhido volta para o primeiro rival, e as vitórias contra eles são descartadas.
  - Retratos, folhas de sprites e recortes foram para `source-assets/rivals/unused/`, fora do jogo publicado. MERCANT MAN e AGENT NITRO originais continuam.
- **Medido:**
  - RIVAL SELECT com 39 rivais selecionáveis depois do R340, nenhum dos seis, nas três resoluções;
  - duelos rodados com 0 erros.
- **Testes:** `tests/battle.test.ts` (elenco sem os seis, save com id removido) e `tests/rival-voices.test.ts` (nenhuma folha deles). `npm test` 529/529.

## R340 · Vinte e dois rivais novos, em todas as dificuldades (2026-12-06)

- **Pedido:** "Em source_assets/rivals/_news  Eu deixei spritesheet novas, recorte, crie suas devidas subpastas  Crie novos rivais, dose bem para todas dificuldades mantendo os colegiais na dificuldade facil  De um apelido cool para todos, um nome verdadeiro, uma personalidade, frase e carro que mais combina" (a pasta real era `source-assets/rivals/_new`).
- **Recorte:**
  - as 22 folhas renomeadas para `spritesheet - <Nome>.png`;
  - 12 expressões cada (264 retratos de 256 px em `dist/assets/faces/<id>/`), com a subpasta numerada em `source-assets/rivals/<Nome>/`;
  - `index.json` com 42 conjuntos;
  - duas opções novas no `crop-rival-sheets.py`:
    - `scrub_cap` apaga o nome de uma preparadora real e o de uma montadora em katakana no boné do SLOW BURN;
    - `wisps` deixa a fumaça dele branca e translúcida em vez de rosa.
- **Elenco:**
  - 39 regulares (D 8, C 8, B 8, A 8, S 7), mais os 2 mascarados e o chefe;
  - os cinco colegiais do Colégio Hamakaze no D;
  - degraus de no máximo 4 pontos (do MONSTER MOCHI, com 2, ao topo);
  - pelo menos 6 estilos por nível;
  - nenhum rival de viatura.
- **Falas:**
  - 22 folhas próprias de 128 mensagens cada, escritas em paralelo por seis agentes a partir de uma bíblia com os laços (família Kurogane, irmãos Kazama, turma do Hamakaze);
  - todas passam no `development/rivals/check-voice.ts`, com parcelas de emoji entre 2% e 34%, dentro de ±9 pontos do registro de cada um;
  - o celular tem agora 5.018 mensagens nos 42 pilotos, 1.260 delas de ultrapassagens.
- **Telas:**
  - cenário novo `rival-select`: os 39 rivais um a um, sem texto cortado em 1280×720, 1920×1080 e 1024×768, com 0 erros;
  - `duel-screens` com LADY KNUCKLES (1280, OUTRUN), THUNDER LILY (1024, POINT-TO-POINT), MONSTER MOCHI (1920) e TROUBLE & DOUBLE (1024).
- **Corte achado e corrigido:** o apelido no quadro do rival terminava em "…" ("LADY KNUCK…"). O defeito já existia com TROUBLE & DOUBLE e NAMELESS LEADER.
  - Agora a fonte encolhe até caber, medida ao subpixel. Ela é medida ao abrir, de novo quando as fontes chegam e sempre que o quadro ganha tamanho: LADY KNUCKLES fica em 18,8 px (160,1 de 164 px), MONSTER MOCHI em 18,1 px e TROUBLE & DOUBLE em 15,6 px.
  - A placa do VS faz o mesmo: TROUBLE & DOUBLE passava 374 px numa placa de 291 px em 1024×768.
- **Cenário corrigido:** o `duel-screens` com `--win=1` esperava a ficha de resultado, mas desde o R337 a derrota abre o CONTINUE?. Agora ele confere essa tela.
- **Testes:**
  - `tests/battle.test.ts`: contagens, colegiais no D, degraus e estilos;
  - `tests/rival-voices.test.ts`: 33 folhas e três marcas de voz por rival novo;
  - `tests/hud-txr.test.ts` e `tests/versus-go.test.ts`: o ajuste do apelido.

  `npm test` 529/529, `tsc` limpo, `npm run build` ok.

## R341 · Tela de título com faixas, print âmbar e selo próprio (2026-12-06)

- **Pedido:** "Deixe a tela de título mais parecida com isso, com esses adornos em cima e embaixo, tire um print de uma cena de dois carros fazendo drift com a câmera de frente numa curva para usar de fundo". A referência era a tela de título de um fliperama de corrida de rua dos anos 2000: faixa escura com grade em cima, foto âmbar com grade, logotipo grande com a linha em japonês, faixa clara embaixo com o selo do fabricante ao centro e a série num canto.
- **Composição** (`buildTitle` em `src/ui/arcadeMenu.ts`, bloco do título em `src/styles/cabinet.css`). Só a composição do gênero, com arte e marcas próprias. O teste confere que nem o título nem o CSS dele têm o nome do fabricante, do jogo ou da série da referência.
  - **Faixa escura em cima (8u):** carvão com grade âmbar de 1,6u, brilho na metade de cima, borda cromada e fio de luz quente. HI-SCORE à esquerda, "1 COIN · 3 CREDITS" à direita.
  - **Fundo:** a print, com `sepia` .4, `saturate` 1.4 e uma lavagem âmbar multiplicada (34%), sob uma grade fina de 3,2u e uma vinheta quente. Ela se aproxima devagar (de 1 a 1,06 em 26 s), enquadrada em 66% para os dois carros saírem inteiros em 4:3.
  - **Logotipo:** ao centro, com a linha **ミッドナイト・マイアミ・ドリフト** em M PLUS 1p preta com contorno branco (todos os caracteres já estavam no subconjunto da fonte; `document.fonts.check` verdadeiro).
  - **PRESS:** sobre a estrada, abaixo dos carros.
  - **Faixa clara embaixo (11,5u):** prata com bisel cromado. Selo próprio **ROSSO COAST** (pílula vermelha com fio branco), **SERIES #1** com quatro barras no canto esquerdo e o crédito à direita (INSERT COIN vermelho, CREDIT 03 grafite). O aviso de marcas fica na base.
  - **Saíram** os raios azuis girando e o véu azul. O flare e a poeira ficaram quentes.
- **Print do próprio jogo** (`dist/assets/ui/title-drift.webp`, 1920 × 1080, 80 KB). Feita pelo cenário novo `title-shot`, em ULTRA com o governador preso no passo cheio:
  - duelo OUTRUN contra AGENT NITRO (RX-7) com o F40 na curva à esquerda de 6.432 m da Infinita Underground Expressway, de raio mínimo 183 m, achada com o `development/tracks/bends.ts`, também novo;
  - a câmera fica 7 m à frente do carro da frente, 1 m acima, na direção da pista (opção nova `road` do `debug view`; sem ela a câmera giraria com a carroceria de lado), olhando entre os dois;
  - todas as sobreposições somem;
  - o quadro escolhido tem os dois de lado (escorregamento de 0,77 e 0,72) e 0,3 m de distância entre eles.
- **Tentativas até a cena:**
  - Com o jogador na faixa de fora, o rival não derrapava: o jogador fechava a linha dele.
  - Com o rival 4 a 7 m à frente, ele abria 23 m antes da curva e o F40 sumia na fumaça.
  - O que deu certo: o rival começa 14 m atrás e o jogador vai por dentro (-1,5 m). O rival, mais rápido, entra de lado ao lado do jogador. Duas rodadas seguidas deram a mesma cena (gap de -0,4 a 0,5 m nos quadros 0 a 5).
  - A chamada "RIVAL AHEAD!" aparecia na print. Ela mora no `#hud`, com `visibility: visible` próprio, que vence o `hidden` herdado; o cenário agora esconde também com `opacity: 0`.
- **Defeito achado e corrigido:** o crédito do título herdava a face do R319 da folha dos menus, carregada depois: branco ou amarelo com contorno preto, ilegível na faixa clara. Uma classe a mais no seletor o deixa grafite e vermelho no título. O cenário confere `rgb(200, 16, 28)`.
- **Cenário novo `title-screen`** em 1280×720, 1920×1080 e 1024×768:
  - nenhum texto cortado;
  - as partes sem se encostar: HI-SCORE e taxa, faixa e logotipo, logotipo e linha em japonês, linha em japonês e PRESS, PRESS e faixa de baixo, série, selo e crédito, aviso abaixo deles;
  - a print carregada em 1920 × 1080;
  - a ficha dá CREDIT 03, PRESS ENTER TO START (classe `coined`) e a moeda caindo;
  - o clique no PRESS leva ao MODE SELECT;
  - o áudio liga na primeira tecla, como antes, e nenhum código de áudio mudou: a música continua parada no título (a rádio é das corridas).
  - 0 erros de console.
- **FPS no título** (A/B intercalado no mesmo build; as camadas do R341 escondidas mostram o 3D por baixo):

  | Resolução | Com as faixas e a print | Sem elas |
  | --- | --- | --- |
  | 1920×1080 | 22,8 / 33,5 / 37,7 | 14,6 / 15,9 / 22,6 |
  | 1280×720 | 45,7 / 53,9 / 59,4 | 39,8 / 42,4 / 55 |

  Nenhuma perda. A tela fica mais leve com a print opaca por cima, e os raios girando de antes saíram. O fundo 2D da carga (`drawScene`) para de ser desenhado assim que a print carrega.
  Nota técnica: `.docs/technical/title-print-backdrop.md`.
- **Smoke:** 43,4 FPS, 0 erros.
- **Testes:** `tests/r341-title.test.ts`, com 4 testes:
  - ordem das faixas e o comportamento (ficha, PRESS, crédito);
  - nenhuma marca da referência;
  - o visual (grades, tinta, vinheta, bordas, cores do crédito, linhas sem quebra);
  - a print em 1920 × 1080 lida do cabeçalho WebP, o cenário que a refaz e a opção `road`.

  `npm test` 533/533, `tsc` limpo, `npm run build` ok.

## R342 · Fundo do título em vídeo de 10 s, em loop sem emenda visível (2026-12-06)

**Pedido:** "Muito bom, gostei desses carros, gostei dessa cena, mas ao invés de uma foto queria um vídeo de 10 segundos deles fazendo esse drift em looping, de maneira quase imperceptível que é um looping"

- **Antes:** o fundo do título era a print do R341 (um quadro).
- **Depois:** um vídeo de 9,9 s do próprio jogo, em loop. O F40 e o RX-7 de AGENT NITRO seguram um drift lado a lado pelo túnel laranja do Kawazoko Dive, vistos de frente e sem HUD.
  - **Arquivos:** `dist/assets/ui/title-drift.mp4` (H.264 High 5.0, 1920 × 1080, 30 quadros/s, 297 quadros, 5,0 MB) e `title-drift.webm` (AV1 Main, 1,7 MB).
  - A print (`title-drift.webp`, 64 KB) passou a ser o primeiro quadro do loop. Ela é o poster e o fundo com movimento reduzido.
- **Captura** (cenário novo `title-video`, ULTRA, 1920 × 1080):
  - relógio virtual na página; 465 quadros, cada um a média de 2 renders, capturados em 122 s;
  - os dois carros dirigidos por script (`__rossoDebug.drive`) pelas regras do jogo, com a câmera num carro na pista (`view({ rail })`);
  - na janela capturada, os dois ficam em drift o tempo todo: jogador a 144 km/h cravados, escorregamento de 0,57 a 0,63 nos dois, faixas a −3,3 ± 0,1 e 1,25 ± 0,1 m, distância de 0,1 a 0,3 m depois de assentar.
- **Loop:**
  - início 141, duração 297 quadros (busca entre 294 e 306);
  - diferença na emenda: 4,28 níveis de cinza contra 7,45 de um quadro para o seguinte (miniaturas 160 × 90; mediana dos candidatos 10,81);
  - os 24 primeiros quadros fundidos com os que seguem o fim.
  - **No vídeo decodificado**, o salto do último quadro para o primeiro é um passo comum:

    | Arquivo | Salto na emenda | Mediana entre quadros | Faixa | Percentil da emenda |
    | --- | --- | --- | --- | --- |
    | WebM | 7,42 | 7,35 | 6,18–8,48 | 57% |
    | MP4 | 7,44 | 7,32 | 6,15–8,47 | 62% |

- **Codec:**
  - todo VP9 testado (o primeiro, sem alt-ref, em 720p) deu `PIPELINE_ERROR_DECODE` depois do primeiro quadro no Chrome desta máquina;
  - AV1, VP8 e H.264 tocaram;
  - a página oferece H.264 primeiro e AV1 depois, e remove o vídeo se ele falhar (a print fica).
- **Servidor local:** `scripts/serve.mjs` ganhou `video/mp4` e `video/webm`, e responde a pedidos por faixa de bytes (206, `Content-Range`, 416 fora do arquivo).
- **Defeito achado e corrigido: o 3D embaixo do título**
  - Com o 3D desenhado embaixo da capa opaca, o vídeo andava a 0,22× (acompanhamento de 12 s em 1920 × 1080) e parava depois do loop. Sozinho, numa página só com ele, tocava a 1,00×.
  - Agora o laço não desenha o 3D enquanto a print e o vídeo cobrem o título (`menu.coversScene()`).
  - A/B/C intercalado (`title-screen --fps=2`), FPS e ritmo do vídeo:

    | Resolução | 3D pulado | 3D desenhado embaixo do vídeo | Só a print, 3D desenhado |
    | --- | --- | --- | --- |
    | 1920×1080 | 60 FPS ×1,00 / 55,5 FPS ×0,93 | 35,1 FPS ×0,49 / 31,2 FPS ×0,36 | 21,9 / 21,1 FPS |
    | 1280×720 | 59,9 FPS ×1,00 / 59,8 FPS ×0,99 | 54 FPS ×0,73 / 53,2 FPS ×0,68 | 44,9 / 44,1 FPS |

  Nota técnica: `.docs/technical/title-video-cover.md`.
- **Conferido** (cenário `title-screen` em 1920×1080, 1280×720 e 1024×768):
  - nenhum texto cortado, layout ok;
  - o vídeo toca mudo, em loop, sem controles, 1920 × 1080, 9,9 s, com a print de poster;
  - em 12 s acompanhados, o loop dá uma ou duas voltas e segue a 1,00×, com 0 a 5 quadros perdidos;
  - a ficha, o PRESS START e a MODE SELECT funcionam, e o 3D aparece inteiro atrás dela;
  - com `--reduced=true` não há vídeo e a print fica;
  - 0 erros de console.
- **Smoke:** 42,3 FPS, 0 erros.
- **Testes:**
  - `tests/r342-title-video.test.ts`, com 5 testes: marcação e movimento reduzido; os arquivos (duração e tamanho lidos do MP4, trilhas AV1 e H.264); o servidor de verdade (206, tipo, 416); o cenário e os ganchos de debug; o 3D pulado;
  - `tests/r341-title.test.ts` continua passando.

  `npm test` 538/538, `tsc` limpo, `npm run build` ok.

## R343 · BACKFIRE fora do jogo (2026-12-06)

**Pedido:** "Remova por completo o rival backfire"

- **Antes:** 39 rivais regulares (C com 8). BACKFIRE (Sho Kazama, Skyline GT-R R32 vinho, nível C, 30, caçador de vácuo) tinha folha de falas própria, emojis e exibição, e era o irmão citado em 30 falas de REDLINE.
- **Depois:** 38 regulares (D 8, C 7, B 8, A 8, S 7), mais os dois mascarados e o chefe (41 no total).
  - **O que saiu:** a entrada do elenco, `src/battle/lines/persona/backfire.ts`, a linha de emojis (`src/battle/emoji.ts`), a da exibição (`src/ai/showOff.ts`), a do recorte (`development/assets/crop-rival-sheets.py`) e o bloco do índice de rostos (`dist/assets/faces/index.json`, CRLF mantido).
  - **Assets:** `dist/assets/faces/backfire/`, `source-assets/rivals/Backfire/` e `spritesheet - Backfire.png` foram para `source-assets/rivals/unused/`, como no R339.
  - **Saves:** `backfire` entrou em `REMOVED_RIVALS`. Um save com ele escolhido volta para o primeiro rival, e a vitória contra ele é descartada.
  - **O estouro de escapamento** (efeito sonoro `sfx-backfire-*`) não é o rival e continua.
- **REDLINE:** as 30 falas que citavam o irmão agora falam dos alunos da escola de pilotagem dele, com o mesmo cuidado. Nenhuma passa do limite de cada caixa (intro 110, celular 80, batida 100, resultado 125). A assinatura do teste de voz passou de `meu irmão|sho` para `alunos?`.
- **Escada de dificuldade:** sem os 30, HUSH (27) → SLOW BURN (33) seria um salto de 6, acima do máximo de 4. MAFUNI passou de 24 para 25 e HUSH de 27 para 29; os passos ficaram 3, 4 e 4. O nível C tem seis dos sete estilos (o caçador de vácuo era ele).
- **Mensagens:** 4.899 mensagens de celular nos 41 pilotos (antes 5.018 em 42), 1.230 de ultrapassagens; continuam de 118 a 127 por rival.
- **Conferido:**
  - `rival-select` em 1280×720: 38 rivais percorridos, nenhum texto cortado, HUSH (29) seguido de SLOW BURN, 0 erros;
  - duelo contra REDLINE na costa (cenário `battle`): 0 erros.
- **Testes:** `tests/battle.test.ts` (38 regulares, C 7, C com seis estilos, seleção 38/40, `REMOVED_RIVALS`), `tests/rival-voices.test.ts` (32 folhas, REDLINE com alunos), `tests/pass-lines.test.ts` (41 pilotos).

  `npm test` 538/538, `tsc` limpo, `npm run build` ok.

## R345 · Faixas do título com recorte irregular, sem o selo ROSSO COAST (2026-12-06)

**Pedido:** "Os andor os em baixo e em cima devem ser como nessa imagem, são formas meio irregulares / Além disso tire o "rosso coast" debaixo" (com a imagem de referência de uma tela de título de fliperama: faixa escura em cima com a borda de baixo em degraus e rampas, faixa branca embaixo com uma aba alta no centro e um degrau baixo à esquerda com a marca da série).

- **Antes:** as duas faixas eram retângulos de borda reta (8u em cima, 11,5u embaixo). O selo vermelho **ROSSO COAST** ficava no centro da faixa clara e o crédito no canto direito.
- **Depois** (`src/styles/cabinet.css`, só CSS e a marcação do título):
  - **Faixa escura:** o corpo (`::before`) é recortado por um `clip-path: polygon()`. A borda de baixo fica funda à esquerda (9,2u, até 31% da largura, sob o HI-SCORE), sobe numa rampa para 6,4u no meio (sobre o logotipo) e desce noutra rampa para 7,8u a partir de 70% (sob a tarifa). O fio de luz âmbar sob a borda (`::after`) é o mesmo contorno 0,55u mais fundo, e a sombra da faixa virou `filter: drop-shadow`, que segue o recorte.
  - **Faixa clara:** 12,5u (a aba sobe 1u sobre a altura antiga). A borda de cima fica baixa à esquerda (6,4u do topo, até 15%), numa rampa sobe para 4,8u (até 29%), noutra rampa sobe para a **aba alta** (topo da faixa, de ~31% a ~69%) e desce para 3,4u à direita (a partir de 71%). O bisel cromado (`::after`) é o mesmo contorno 0,45u mais alto.
  - **SERIES #1** desceu para o degrau baixo (7,6u do topo). O **crédito** foi para o centro da aba (2,8u em vez de 2,3u), com a moeda caindo centrada sobre ele.
  - **O selo saiu:** `TITLE_MAKER` e o `<span class="cab-maker">` saíram de `src/ui/arcadeMenu.ts`, e a regra `.cab-maker` do título saiu do CSS.
- **Defeito achado e corrigido:** a regra `.cab-maker` do selo (R341) tinha seletor solto e pegava também os cartões da **MAKER SELECT**, que usam a mesma classe. Ela os deslocava meia largura para a esquerda (`translate: -50% 0`), e as divisas ≪ ≫ caíam por cima do cartão escolhido. Em 1280×720 o cartão escolhido começava em x≈406 px antes e começa em x≈513 px depois, centrado (513–767, centro 640), com as divisas dos dois lados (capturas `development/output/menus-r345-before/coast-05-maker.jpg` e `development/output/menus-r345-after/coast-05-maker.jpg`).
- **Conferido** (`title-screen` com as checagens novas: nenhum selo na faixa, a série abaixo da borda do degrau baixo e à esquerda de 15%, o crédito dentro da aba entre 31% e 69% e centrado a ±3 px):

  | Resolução | Texto cortado | Layout | Vídeo | Ficha / PRESS / MODE SELECT | Console |
  | --- | --- | --- | --- | --- | --- |
  | 1920×1080 | nenhum | ok | loop dá a volta, ×1,00 | ok | 0 erros |
  | 1280×720 | nenhum | ok | loop dá a volta, ×1,00 | ok | 0 erros |
  | 1024×768 | nenhum | ok | loop dá a volta, ×1,00 | ok | 0 erros |

  `menus` em 1280×720: as oito telas ok, 0 erros, MAKER SELECT centrada.
- **Testes:** `tests/r345-title-bands.test.ts` (3 testes: sem selo nem regra solta, os níveis da borda da faixa escura com as rampas, os degraus e a aba da faixa clara, a série e o crédito no lugar); `tests/r341-title.test.ts` atualizado (ordem sem o selo, crédito 2,8u).

  `npm test` 541/541, `tsc` limpo, `npm run build` ok.

## R346 · Ficha a qualquer momento com a tecla 1 (2026-12-06)

**Pedido:** "O jogador pode inserir novas fichas a qualquer momento digitando "1" no teclado, deve ser feito o som de uma ficha caindo e um barulho de novos créditos como em fliperama, 1 ficha da 3 créditos"

- **Antes:** a ficha só entrava pelo "qualquer tecla" do título sem créditos, pelo setup e pelo CONTINUE sem créditos (ENTER). O som era a gravação da ficha com dois bipes. O 1 não fazia nada fora da licença e podia ser mapeado numa ação.
- **Depois:**
  - **`src/ui/coinSlot.ts` (novo):** o 1 (`Digit1`, `Numpad1`, `COIN_KEY` em `src/input.ts`) põe uma ficha em qualquer modo. São 3 créditos (`COIN_CREDITS`), até 9 (`MAX_CREDITS`). Com a caixa cheia, a ficha volta com o bipe de erro e o aviso **CREDIT 09 · MAX**. O ouvinte fica em `window` na fase de captura, depois do desbloqueio do áudio, e tira a tecla dos outros ouvintes: no título ela não começa o jogo e na corrida nada mais a lê. A tecla segurada vale uma ficha.
  - **Exceções:** a licença (o 1 escreve no nome), a espera de tecla do CONTROLS e da pausa (`controls.capturing`) e campos de texto.
  - **Nenhuma ação tem o 1:**
    - o CONTROLS recusa com "1 É A TECLA DA FICHA · ESCOLHA OUTRA TECLA";
    - a troca pela pausa continua esperando;
    - `loadBindings` tira o 1 de um mapeamento salvo, e a ação que ficar vazia volta ao padrão.
  - **Som** (`src/audio/arcade.ts`, cue `credit`): a gravação CC0 da ficha caindo e, quando ela cai (0,3 s), o **som de créditos novos**. São três bipes subindo, um por crédito, 75 ms entre eles, com um tilintar; depois uma escala rápida pelo acorde de Lá maior e dois sinos FM. O som é composto no jogo, sem asset novo. Se a gravação não carregar, a ficha sintetizada vem com o mesmo som. Toda ficha que compra créditos usa o cue: ENTER no título e no setup, CONTINUE no resultado, CONTINUE? e o 1. O ENTER que começa o jogo com créditos segue com o cue `coin`.
  - **Aviso** (`.coin-notice` em `src/styles/hud.css`): onde não há contador na tela (corrida, pausa, capa do GOAL, resultado do duelo), aparece por 1,9 s **CREDIT 05** com uma moeda caindo. Ele fica embaixo no centro, na fonte do contador dos menus; na pausa, acima da barra de controles (na primeira rodada cobria a barra). Nos menus, no resultado e no CONTINUE?, o contador muda (`refreshCredits` no CONTINUE?), e no título a moeda cai no slot também com o 1.
- **Conferido** (cenário novo `coin-key`, 1280×720; também em 1024×768 e 1920×1080, sem problemas e com 0 erros):

  | Onde | Tecla | Créditos | Aviso | Vozes de áudio logo depois |
  | --- | --- | --- | --- | --- |
  | Título (fica no título, PRESS … TO START, moeda caindo) | 1 | 0 → 3 | — (contador) | 0 → 4 (o áudio abrindo na primeira tecla) |
  | Título | 1 do teclado numérico | 3 → 6 | — | 3 → 15 |
  | Licença (o nome recebe "1") | 1 | 6 → 6 | — | — |
  | MODE SELECT | 1 | 6 → 9 | — | 6 → 20 |
  | MODE SELECT, caixa cheia | 1 | 9 → 9 | CREDIT 09 · MAX | bipe de erro |
  | CONTROLS esperando tecla (nota "1 É A TECLA DA FICHA", ACELERAR continua ↑ X W) | 1 | 9 → 9 | — | — |
  | Corrida (segue em `race`) | 1 | 2 → 5 | CREDIT 05 | 8 → 17 |
  | Pausa | 1 | 5 → 8 | CREDIT 08 | 8 → 16 |
  | Capa do GOAL | 1 | 8 → 9 | CREDIT 09 | 8 → 17 |
  | Ficha de resultado, caixa cheia | 1 | 9 → 9 | CREDIT 09 · MAX | — |
  | CONTINUE? na contagem (a contagem segue no 9, PRESS ENTER TO CONTINUE) | 1 | 8 → 9 | — (contador) | 12 → 20 |
  | GAME OVER, caixa cheia | 1 | 9 → 9 | CREDIT 09 · MAX | — |

  - **Capturas:** o aviso não cobre texto em nenhuma tela; na pausa, ele fica acima da barra.
  - **Smoke:** 33,5 FPS, 0 erros. O código novo só roda no keydown, nada por quadro; o número reflete a carga da máquina na hora.
- **Testes:**
  - `tests/r346-coin-key.test.ts` (6 testes): a tecla, 3 créditos até o limite, repetição, caixa cheia, licença e captura, rebind e mapeamento salvo, aviso, ligação no jogo e som;
  - `tests/r337-continue.test.ts` com o cue `credit`.

  `npm test` 547/547, `tsc` limpo, `npm run build` ok.
- **Não verificado:** como o som soa. O Chrome headless roda mudo por regra; o que se mediu foram as vozes de áudio agendadas depois de cada tecla.

## R344 · OPTIONS › DEVELOPER com medidor de desempenho (2026-12-06)

**Pedido:** "No menu de options quero uma aba nova chamada de developer, lá eu posso ativar um medidor de fps ou até outros stats igual medidores de desempenho que temos em jogos de pc tradicionais"

- **Antes:** OPTIONS tinha cinco grupos (GAME SETTINGS, CAMERA, CONTROLLER, SOUND, DISPLAY). Não havia medidor de FPS no jogo, só os ganchos de `?debug` e os cenários headless.
- **Depois:**
  - **Grupo DEVELOPER (開発者設定)** com ícone `</>`, o sexto em `OPTION_GROUPS` (`src/ui/menuOptions.ts`). No menu principal é uma placa; na pausa, uma aba. Tem duas linhas:
    - **MEDIDOR DE DESEMPENHO** (パフォーマンス): DESLIGADO, FPS, FPS + MS ou COMPLETO;
    - **POSIÇÃO DO MEDIDOR** (表示位置): os quatro cantos.
  - **O medidor** (`src/ui/perfOverlay.ts`, `.perf-overlay` em `src/styles/hud.css`):
    - **FPS:** a taxa de quadros do último segundo;
    - **FPS + MS:** com o tempo médio de quadro e o 1% low (a média dos 1% de quadros mais lentos dos últimos ~4 s);
    - **COMPLETO:** com o maior quadro, o gráfico dos últimos 120 quadros, a CPU (JS do jogo por quadro, médio e máximo, medido em volta de `animate` pelo novo `frame` do `main.ts`), a GPU (draw calls, triângulos e programas de `renderer.perfReadings()`), a memória (heap do JS, texturas e geometrias), a resolução do drawing buffer com a escala e a qualidade com o passo do governador. No título, "3D NÃO DESENHADO (TÍTULO)".

    O FPS fica verde, amarelo ou vermelho pelo pior entre o FPS e o 1% low. A caixa é fixa num canto, sobre a corrida, a pausa e os menus, sem pegar o mouse.
  - **Salvo** em `rosso-dev-perf` e `rosso-dev-perf-corner`; desligado e no canto superior esquerdo por padrão.
- **Conferido** (cenário novo `developer`; 1280×720, 1024×768 e 1920×1080, sem problemas, nada cortado e 0 erros):
  - **Ponto de partida:** desligado, sem chave salva.
  - **Menu principal:** OPTIONS com seis grupos, DEVELOPER por último, e as duas linhas. Os três níveis apareceram sobre o menu dentro da tela. Em 1280×720, as caixas tinham 58×20 px (FPS), 120×39 (FPS + MS) e 227×156 (COMPLETO); em 1920×1080, o completo tinha 341×234.
  - **Cantos:** os quatro, dentro da tela (em 1280×720: [6,6]–[233,162], [1047,6]–[1274,162], [6,558]–[233,714], [1047,558]–[1274,714]).
  - **Salvo e recarregado:** `rosso-dev-perf` = 3 e `rosso-dev-perf-corner` = 0. Depois de recarregar, o completo volta no título, com "3D NÃO DESENHADO (TÍTULO)".
  - **Corrida:** o completo com o gráfico (por exemplo "33 FPS", "CPU JS 8.9 ms", "GPU 282 DRAW · 410.8 K TRI · 219 PROG", "RES 1280×720 ×1.00", "QUAL ALTA · PASSO 3/7"). No canto superior esquerdo ele cobre só o nome e a barra do trecho; tempo, placar, velocidade e próxima curva ficam livres.
  - **Pausa:** seis abas na tela; a aba DEVELOPER com os dois cartões e os valores (COMPLETO, CIMA · ESQUERDA).
- **Desempenho:**
  - **Custo de cada atualização** (COMPLETO, corrida, 1280×720): 0,43 ms em média e 0,90 ms no pior caso, em 173 atualizações, 4 por segundo.
  - **FPS sem e com** (A/B/A/B, 2,5 s cada): 1280×720 39,2 / 42,4; 1920×1080 27,8 / 26,9. A diferença fica dentro do ruído; em 1920×1080 as rodadas caem em sequência (29,1 → 28,2 → 26,5 → 25,5), com e sem o medidor.

  Nota técnica: `.docs/technical/perf-overlay-cheap.md`.
- **Testes:**
  - `tests/r344-developer.test.ts` (5 testes): o grupo e os textos, as estatísticas com engasgos, as linhas de cada nível, o custo (nada desligado; 8 ou 9 atualizações em 2 s ligado) e a ligação no jogo;
  - `tests/menu-groups.test.ts` e `tests/r342-title-video.test.ts` atualizados.

  `npm test` 552/552, `tsc` limpo, `npm run build` ok.
- **Não medido:** o tempo da GPU. O WebGL não o dá de forma confiável; o medidor mostra draw calls e triângulos.

## R347 · Música eurobeat nova nos menus (2026-12-06)

**Pedido:** "Quero que você gere uma música eurobeat nova, num ritmo bem animado ao estilo a música da tela de seleção de marvel vs Capcom 2, essa música é a que vai tocar nos menus"

- **Antes:** os menus não tinham música; a rádio eurobeat tocava só nas corridas.
- **Depois:**
  - **A música:** do título ao setup toca **RISING DREAM AGAIN** (ライジング・ドリーム・アゲイン, seed 927876829). É original, do gerador do projeto, num estilo novo, `select` (só forçado, peso 0 nos lotes).
    - 156 BPM, dó maior; o último refrão sobe para ré bemol.
    - Riff de metais, baixo `funk` em semicolcheias, acordes com sétima (`sevenths`) e piano de jazz-funk marcando contratempos em todas as partes (`comp`).
    - Orchestra hits, sinos, pandeiro e breakdown na ponte. Dura 3:11, com o loop no riff.
    - A referência pedida foi só o clima: nenhuma melodia, letra, título ou som de Marvel vs. Capcom 2.
  - **A escolha:**
    - um lote renderizado de 8 (`--generate=8 --style=select --seed=3471`) para ouvir o estilo;
    - depois um lote planejado de 40 (`--seed=3472 --dry`), medido sem renderizar;
    - a #39 tinha o refrão mais variado entre as de baixo funk e riff de metais: 10 notas diferentes, 18% repetidas, extensão de 13 semitons. A primeira candidata (NIGHT TONIGHT) tinha 51% de notas repetidas e ficou de fora.
  - **Os arquivos:** `npm run music -- --menu` grava:
    - o master `source-assets/audio/music/rising-dream-again.wav`;
    - o MP3 (4,58 MB) e 16 blocos de 12 s (4,96 MB) em `dist/assets/audio/music/`;
    - o manifesto próprio `menu.json`.

    Loudness: −11,14 LUFS no WAV e −11,4 LUFS no MP3 (`ebur128`), contra −11,3 da rádio. A renderização levou 58,6 s.
  - **No jogo** (`src/audio/menuMusic.ts`): um segundo rádio (`createEurobeatRadio` com `menu.json`), atrás de um passa-baixa e de um ganho, no barramento de música, onde valem SOM e MÚSICA.
    - É montado quando os menus pedem música e desmontado fora deles.
    - A corrida não guarda os blocos dele.
- **As músicas da rádio não mudaram:** as quatro, renderizadas de novo com `--out`, saíram idênticas byte a byte às do jogo (4 WAV e 4 MP3, `cmp`). A NEON APEX do `--legacy` também ficou igual à cópia de referência.
- **Conferido** (cenário novo `menu-music`, com som, em 1280×720, 1024×768 e 1920×1080, sem problemas e 0 erros):
  - **Antes da primeira tecla:** sem áudio (o navegador ainda não liberou).
  - **Depois de ↑ no título:** a música tocando, com a posição de 0,34 a 3,39 s em 3,5 s. O barramento de música ficou em 0,02–0,07 e a saída em 0,02–0,07 (1280×720).
  - **Tela seguinte:** a mesma música, `starts` 1, posição 13,8–18,6 s, 4 blocos e 19,8 MB decodificados.
  - **Corrida:** nenhuma música dos menus (`alive` false); a rádio tocando MIDNIGHT DRAGON.
  - **De volta aos menus:** recomeçou do começo (`starts` 2, posição 1,9–2,8 s).
- **Testes:**
  - `tests/r347-menu-music.test.ts` (6 testes):
    - o estilo só forçado;
    - a música: tom maior, 150–156 BPM, título livre, sétimas, piano no refrão, riff e estrofe, baixo funk, toda nota no tom;
    - a rádio com tríades e piano só nas estrofes;
    - os arquivos;
    - o ciclo do rádio dos menus num grafo falso;
    - a ligação no jogo.
  - O teste de nota no tom considera que o último compasso aproxima o compasso do loop (`song.loopBar`), que volta ao tom de casa.
- **Créditos:** `dist/assets/CREDITS.txt`, `docs/credits.md` e os créditos do jogo (`showCredits`).
- **Não verificado:** como a música soa aos ouvidos e se lembra o clima pedido. A escolha foi pelas métricas do refrão.

## R348 · LET'S RACE com som arcade e a música dos menus cortada (2026-12-06)

**Pedido:** "Quando aparecer o lets race deve fazer um barulho bem arcade e parar a música"

- **Antes:** a chamada tocava a acelerada e um sting (ar, pancada grave, clangor). Não havia música nos menus.
- **Depois:**
  - **`startRace(intro)`** chama `audio.cutMenuMusic()` antes do `playUi('lets-race')`. A música dos menus mergulha num passa-baixa (18 kHz → 120 Hz, exponencial) e o ganho vai a zero em 0,2 s, até a pancada das portas (`MENU_CUT`). O rádio é solto 0,35 s depois. Uma trava impede que volte antes de os menus saírem e pedirem de novo.
  - **O som** (`lets-race` em `src/audio/arcade.ts`):
    - um zap quadrado de 1.760 para 70 Hz em 0,2 s, com um gêmeo dente-de-serra desafinado e chiado em banda (`LETS_RACE_ZAP`);
    - o sting de antes;
    - uma fanfarra de chip de cinco notas subindo no fim (`LETS_RACE_CHIPS`).
- **Conferido** (`menu-music`, nas três resoluções):
  - **Depois de `debug('menuStart')`:** `cut` aos 14 ms e o rádio solto (`gone`) aos 790 ms, com 28 → 14 vozes de áudio. No fim, `cuts` 1 e nada vivo.
  - **Captura:** o LET'S RACE na tela durante o corte.
- **Testes:**
  - em `tests/r347-menu-music.test.ts`: o mergulho, a trava, a soltura e os regex da ligação;
  - `tests/r337-continue.test.ts` aceita a linha do corte antes da chamada.
- **Não verificado:** o som aos ouvidos. Foram medidas as vozes agendadas e o nível de saída.

## R349 · DRIFT POINTS no resultado, só os drifts confirmados (2026-12-06)

**Pedido:** "No resultado quero o total de pontos Drift também , somando apenas os pontos de Drifts efetivados"

- **Antes:** o resultado mostrava o placar total, o drift em metros e o melhor drift, mas não a soma dos drifts.
- **Depois:**
  - **`driftPoints`** no estado (`src/game.ts`), somado em `bankDrift` só quando o drift é confirmado (25 pontos ou mais, DRIFT CONFIRMADO). Uma batida (`clearDrift`) apaga o combo, que não entra.
  - **Resultado do TIME ATTACK:** a primeira placa, de largura inteira (`.rs-wide`), com DRIFT POINTS · PONTOS DE DRIFT · SÓ OS CONFIRMADOS, o número e os drifts. Ele sobe junto com o placar.
  - **Ficha do duelo:** a linha PONTOS DE DRIFT (`0 pts · 0 drifts`) antes de MELHOR DRIFT.
- **Conferido:**
  - **`menu-music` em 1280×720:** dois drifts confirmados (947 e 970, total 1.917). Um terceiro (combo de 323 a 383) não foi confirmado antes do GOAL e ficou de fora. O resultado mostrou "1.917 PTS · 2 DRIFTS", igual ao `debug('driftTotals')`.
  - **Outras resoluções:** em 1024×768 e 1920×1080 os drifts por teclado não confirmaram (0 = 0).
  - **Texto cortado:** nada no resultado nas três.
  - **Duelo:** `duel-screens --win=0`, com a ficha na tela e nada cortado.
- **Testes:**
  - `tests/r349-drift-points.test.ts` (2 testes): dois drifts confirmados somam; o terceiro, numa batida contra a parede, não entra. Também a placa, a rolagem e a linha do duelo.
- **Desempenho:** só uma soma por drift confirmado.

## R350 · Áudio de volta no PC e nos testes (2026-12-06)

**Pedido:** "O jogo hoje está mudo, remova isso e devolva o áudio para o meu pc e o jogo"

- **Diagnóstico:**
  - **O jogo:** não tinha mudo no código. SOM vem ligado (`rosso-sound`), e os menus não tinham música até o R347.
  - **O que deixava tudo mudo:**
    - os testes headless, que passavam `--mute-audio` por regra (R215);
    - o Windows, que não tinha dispositivo de saída padrão (`GetDefaultAudioEndpoint` = 0x80070490). O codec Realtek ficou fantasma depois de um recarregamento do DSP Intel Smart Sound em 04/12 às 22:56.
- **Depois:**
  - **Testes com som** (escolha do usuário): `driver.mjs` só passa `--mute-audio` com `openGame({ mute: true })`, e o `run.mjs` com `--mute`. A regra R215 virou `substituido`, a memória `test-headless-muted` virou `test-headless-sound` e a skill rosso-headless-test foi atualizada.
  - **O PC:**
    - religar o codec pedia administrador: `pnputil` deu "Acesso negado" e o reenumerar deu CR 0x33. Abrir um PowerShell elevado foi recusado pela permissão automática;
    - ficou o script `audio-fix.ps1` no scratchpad para rodar como administrador;
    - na conferência final, sem reinício (boot de 29/11) e sem o script ter rodado (não há log), os **Alto-falantes Realtek(R) Audio** voltaram como OK, e o dispositivo padrão existe de novo: sem mudo, volume em 11%. O que o trouxe de volta não foi identificado.
- **Conferido:**
  - os cenários headless desta rodada rodaram sem `--mute-audio`;
  - o AudioContext rodou e o nível de saída ficou acima de zero (por exemplo 0,03–0,14 em `menu-music`).
- **Docs:** `development/README.md`, `.docs/technical/fps-benchmark.md`, `.docs/technical/audio-voice-pool.md` e a linha do smoke no README.

## R351 · GRAPHICS na tela de título (2026-12-06)

**Pedido:** "Na tela inicial deixe uma opção chamada gráficos (em inglês) e com lá podemos escolher entre todas as 3 opções de qualidade de gráfico (por default vem em alta)"

- **Antes:** a qualidade só mudava em OPTIONS › DISPLAY › GRÁFICOS.
- **Depois:**
  - **No título:** no degrau da direita da faixa clara, **GRAPHICS** 画質 com ← → e as três placas LEVE · ALTA · ULTRA. A escolhida fica vermelha, com divisas amarelas ≪ ≫. ALTA por padrão.
  - **No `main.ts`:** no título, ← → (setas, A/D, D-pad, analógico) vão ao menu em vez de virar a ficha do "qualquer tecla". As outras teclas continuam pondo a ficha.
  - **A troca** passa por `host.quality.set`, a mesma de OPTIONS: `rosso-quality`, com efeito na hora. Antes de o jogo carregar, fica esmaecido e dá o bipe de erro.
- **Conferido** (`menu-music`, 1280×720, 1024×768 e 1920×1080):
  - **Sem nada salvo:** ALTA, com LEVE, ALTA e ULTRA, dentro da tela. As caixas: [1077,663]–[1255,702] em 1280×720, [808,707]–[997,749] em 1024×768 e [1619,995]–[1882,1053] em 1920×1080.
  - **Teclas:** → ULTRA (`ultra`), → LEVE (`low`), ← ULTRA, ← ALTA (`high`).
  - **Clique e recarga:** o clique em LEVE salva `low`, que continua depois de recarregar.
  - **Texto cortado:** nada no título. O `menus` passou nas três resoluções.
  - **Capturas:** a faixa com o bloco legível nas três.
- **Testes:** `tests/r351-title-graphics.test.ts` (2 testes): as qualidades e o padrão, a montagem, as teclas, o clique, a rota no `main.ts` e o CSS.

## R352 · Uma ficha = 1 crédito (2026-12-06)

**Pedido:** "uma ficha é 1 credito apenas agora e não 3"

- **Antes:** cada ficha dava 3 créditos (`COIN_CREDITS = 3`), e a tarifa dizia "1 COIN · 3 CREDITS".
- **Depois:**
  - **`COIN_CREDITS = 1`**, com o teto de 9 (nove fichas). Vale para todas as fichas: o "qualquer tecla" do título, o Enter sem crédito no setup, no CONTINUE? e no resultado, e a tecla 1.
  - **A tarifa** no singular, por `coinRate()`: "1 COIN · 1 CREDIT" no título e no setup sem crédito, "INSERT COIN · 1 COIN = 1 CREDIT" no resultado sem crédito.
  - **O toque de créditos novos** tem um bipe por crédito: agora um (`CREDITS_RING.pips = COIN_CREDITS`).
- **Conferido:**
  - **`coin-key`** (0 problemas, 0 erros):
    - título: 1 dá 01, e o 1 do numérico dá 02;
    - licença: o 1 escreve;
    - MODE SELECT: sete fichas de 03 a 09, depois MAX;
    - corrida 01 e pausa 02, com o aviso;
    - capa 03; resultado 04, no contador;
    - R gasta um (3);
    - CONTINUE? 04; GAME OVER 05, no contador.
  - **`continue`** (0 problemas): depois da largada, duas fichas pela tecla 1. Sem crédito, o primeiro Enter pôs 1 crédito e o segundo continuou.
  - **Capturas:** a tarifa "1 COIN · 1 CREDIT" no título (1024×768 e 1920×1080) e "1 COIN = 1 CREDIT" no resultado.
- **Testes:**
  - `tests/r352-one-credit.test.ts` (2 testes);
  - `tests/r346-coin-key.test.ts` com 1 crédito por ficha e nove fichas até o teto.

## Checagens do R347 ao R352

- `npm test` 564/564, `tsc` limpo, `npm run build` ok.
- Smoke: 47,2 FPS, 0 erros.
- Cenários headless, todos com som e 0 erros de console:
  - `menu-music` nas três resoluções;
  - `menus` nas três;
  - `coin-key`;
  - `continue`;
  - `duel-screens` (`--win=1` e `--win=0`).

## R353 · Mais frases de drift e YOU ARE THE DRIFT KING! (2026-12-06)

**Pedido:** "Mas cool frases que aparecem durante o Drift aparece, deve ter frases como "you are the Drift King""

- **Antes:** 8 frases no drift longo (a partir de 4 s) e 6 no muito longo (a partir de 7 s), todas sorteadas (45% por chance, no máximo 2 por drift, 11 s de silêncio). Nenhuma frase para o drift épico.
- **Depois:**
  - **Repertório:** 16 frases no nível normal (+8: NICE ANGLE!, SMOOTH!, SIDEWAYS!, STYLISH!, CLEAN LINE!, BURN RUBBER!, SMOKE IT UP!, LOOKING GOOD!) e 14 no forte (+8: SMOKE SHOW!, PURE STYLE!, INSANE ANGLE!, ON FIRE!, SIDEWAYS MASTER!, TIRE SLAYER!, CROWD GOES WILD!, THAT'S HOW IT'S DONE!), cada uma com a linha em japonês.
  - **Nível do rei** (10 frases): ao chegar ao ×5 (10 s de drift), sempre uma frase de rei, uma por drift, sem sorteio. A primeira de cada corrida é **YOU ARE THE DRIFT KING!** (お前がドリフトキングだ!); as seguintes são sorteadas sem repetir a anterior (KING OF THE NIGHT!, LEGENDARY!, MIDNIGHT LEGEND!, NOBODY DRIFTS LIKE YOU!, DRIFT GOD!, BOW TO THE KING!, THE ROAD IS YOURS!, ABSOLUTE KING!, HALL OF FAME!). `reset()` (corrida nova) volta a coroar com YOU ARE THE DRIFT KING!.
  - **Sem sobrepor:** a frase do rei não espera os 11 s nem conta nas 2 por drift, mas espera a frase anterior sair e mais 0,2 s (`kingGap`); o sorteio normal fica quieto logo antes dos 10 s (`kingAt − life − kingGap`), para a do rei não ser adiada. Depois dela, o silêncio de 11 s vale para as outras. As regras do R202 continuam iguais para os níveis normal e forte.
  - **Cromado do rei** (`.rh-call.king`, `data-tone='king'`): fonte maior (`clamp(38px, 5.4vw, 78px)`), degradê branco, ouro e magenta com contorno violeta, aro dourado e brilho rosa; faixa de luz violeta e ouro; aba roxa com letras douradas. Fica 2 s na tela (`kingLife`), contra 1,3 s das outras.
  - **Frases longas cabem:** `callFontScale` encolhe a fonte até a frase caber em 48% da largura no lado dela (90% no meio, `CALL_FIT`), medido antes do reflow da animação.
  - **Fonte japonesa:** o subconjunto da Dela Gothic One foi regenerado com `prepare-assets --only=font-dela-gothic-one` (o fontvenv foi reparado com `python -m venv --upgrade`). Ele agora cobre os 426 caracteres japoneses do `src/` (alguns de pedidos anteriores ao R353 também faltavam, porque o subconjunto não era regenerado desde o R301). Tamanho: de 69.160 para 72.736 bytes; os glifos antigos continuam. `make-menu-revs` recolocou as aceleradas do menu no `audio-index.json`, que ficou idêntico.
- **Conferido** (cenário novo `drift-calls`, com som, um percurso por nível, as 40 frases nos dois lados: 80 medidas por resolução):
  - **1024×768:** 0 problemas, 0 erros de console. 10 medidas encolhidas: YOU ARE THE DRIFT KING! em 40,5 px, caixa 18–428 px (esquerda) e 591–1008 px (direita); NOBODY DRIFTS LIKE YOU! em 39,3 px; THAT'S HOW IT'S DONE! em 44,9 px. SIDEWAYS MASTER! cabe sem encolher (51,2 px).
  - **1280×720:** 0 problemas, 0 erros. 10 encolhidas: YOU ARE THE DRIFT KING! em 50,7 px (21–525 px), NOBODY DRIFTS LIKE YOU! em 49,2 px, THAT'S HOW IT'S DONE! em 56,2 px.
  - **1920×1080:** 0 problemas, 0 erros. 4 encolhidas (só as duas frases de rei mais longas): YOU ARE THE DRIFT KING! em 76 px (29–752 px), NOBODY DRIFTS LIKE YOU! em 73,8 px. As do nível forte ficam no tamanho do CSS (70 px).
  - **Glifos:** `document.fonts.check` verdadeiro em todas as linhas japonesas, nas três resoluções.
  - **Cromado:** todas as frases de rei com `data-tone='king'` e a classe `king`. Na folha de contato, o cromado do rei aparece sem cobrir os medidores, a placa da curva nem a corrente de skills.
  - **Smoke** (1280×720): 40,3 FPS, 0 erros, corrida com drift.
- **Não verificado no jogo:** um drift real de 10 s disparando a frase do rei. Isso está coberto pelos testes de unidade; no headless as frases foram mostradas pelo `__rossoDebug.driftCall`.
- **Testes:** `tests/driftCall.test.ts` (8 testes, 4 do R202 e 4 novos): os do R202 ajustados (a frase do rei fica fora do silêncio, mas nunca sobre outra frase); os novos cobrem os tamanhos dos repertórios, frases únicas, maiúsculas e com até 24 caracteres; uma frase de rei por drift de 10 s ou mais, nunca antes do ×5; a primeira da corrida é DRIFT KING, as seguintes variam (6 ou mais diferentes); `reset` volta a coroar; e `callFontScale`.
- **Checagens:** `npm test` 568/568, `tsc` limpo, `npm run build` ok.

## R354 · YOU ARE THE DRIFT KING! na caixa de combo, LET'S GO! na lateral (2026-12-06)

**Pedido:** "O you are the drift king não é nessas cool frases ai, é naquelas que aparecem enquanto se faz drift , embaixo da caixa de combo de drift / Para não desperdiçar essa que você criou aí na lateral troque ela por " lets' go" / E implemente a do drift king naquelas caixas de combo de drift (a mesma que aparece "i feel the Need, the Need for speed")"

- **Antes (R353):** YOU ARE THE DRIFT KING! era a primeira frase lateral do nível do rei (×5, 10 s). As frases da caixa de combo (`HYPE_LINES`, a linha embaixo da caixa da corrente, onde já aparecia I FEEL THE NEED... FOR SPEED!) não tinham essa frase.
- **Depois:**
  - **Lateral:** LET'S GO! (レッツゴー!) entrou no lugar dela (`LETS_GO` em `src/ui/driftCall.ts`). É a primeira frase do nível do rei de cada corrida, com o mesmo cromado, os 2 s na tela e as regras do R353. As outras 9 frases do rei continuam.
  - **Caixa de combo:** YOU ARE THE DRIFT KING! (`HYPE_KING`) entrou no nível mais alto das `HYPE_LINES` (S a SSS, agora com 21 frases). O primeiro drift de cada corrida que chega a 10 s (`HYPE.kingAt`, o ×5 de `src/game.ts`) a recebe com certeza, na hora: ela não espera os 7 s depois da frase anterior, sai no estilo maior (`hype-2`, 24 px) e reinicia os 7 s para as outras. A marca fica na cadeia de skills, que é recriada a cada corrida.
  - **Na frente das outras:** a primeira rodada headless num drift real mostrou um defeito. Aos 10 s, o MARATHON DRIFT caiu num marco de skills, e a frase do marco ("CAN'T BE STOPPED!") saiu no mesmo passo, antes. A fila do HUD mostrou o drift king só aos 12,29 s. Agora a coroa vem antes das skills do passo, e o intervalo dela segura a frase do marco. Um teste de unidade cobre o caso; ele falha com a ordem antiga (conferido trocando a ordem e restaurando).
  - Os glifos de レッツゴー! já estavam no subconjunto da Dela Gothic One (conferido no cmap com fontTools), então a fonte não mudou.
- **Conferido** (cenário novo `drift-king`, com som): drifts reais dirigidos por script na reta da via subterrânea (Kawazoko Dive, curso livre, 0 carros de trânsito), sem `debug` para as frases.
  - **1280×720, dois drifts:** o primeiro durou 12,7 s, sem batidas. Aos 10,01 s, YOU ARE THE DRIFT KING! na caixa (`hype-2`, caixa 468–812 × 208–246 px, embaixo da `.rh-chain`, que vai até 172) e LET'S GO! / レッツゴー! ao lado no cromado do rei (caixa 172–450 px), no mesmo quadro. No segundo drift, aos 10 s, a lateral foi MIDNIGHT LEGEND! e a caixa não repetiu o drift king. 0 problemas, 0 erros.
  - **1024×768:** aos 10,01 s, caixa 340–684 × 208–246 e LET'S GO! em 138–364 px. 0 problemas, 0 erros.
  - **1920×1080:** aos 10,01 s, caixa 788–1132 × 208–246 e LET'S GO! em 316–629 px. 0 problemas, 0 erros.
  - **Capturas** (folha de contato vista): a frase embaixo da caixa de combo sem encostar em nada, e LET'S GO! dentro da sua metade nas três resoluções.
  - Isso também cobre o que ficou sem verificar no R353: um drift real de 10 s dispara a frase do rei.
  - **Smoke:** 28,5 FPS, 0 erros. Os 40,3 FPS do R353 foram medidos com a máquina menos ocupada; a mudança não mexe no desenho.
- **Testes:**
  - `tests/skills.test.ts` com 4 testes novos (13 no arquivo): a frase no nível mais alto; o drift king forçado só uma vez por corrida, aos 10 s, no estilo maior; sem esperar o intervalo e de novo numa corrida nova; nada na frente dele quando o MARATHON DRIFT cai num marco;
  - `tests/driftCall.test.ts` (8): LET'S GO! no lugar, e nenhuma frase lateral com DRIFT KING.
- **Checagens:** `npm test` 572/572, `tsc` limpo, `npm run build` ok.

## R355 · Limpeza de temporários (2026-12-06)

**Pedido:** "Limpe qualquer coisa temporária para liberar memória, limpe arquivos temporários"

- **`development/output`** (ignorado pelo git): de 2.784 MB para 1.175 MB, ou seja, 1,6 GB liberados. Saíram 306 pastas de capturas e relatórios headless, benches, perfis e quadros do vídeo do título. Ficaram as prévias que foram entregues para ouvir e escolher, que só se refazem com renderizações longas: `music` (3 lotes do gerador de eurobeat, 742 MB), `noir-jazz` (lote e vitrine do jazz, 424 MB; é a única cópia renderizada) e `tracks` (prévias do gerador de pistas, 9 MB).
- **TEMP do sistema:** saiu o scratchpad de uma sessão anterior deste projeto (`claude/5297b3281bda136b/3173c217…/scratchpad`, 4,6 GB em 28.517 arquivos, sem mudança desde 05/12 11:24). Antes, conferido que nenhuma outra sessão deste projeto estava aberta. O scratchpad desta sessão (163 MB, com o venv das fontes) foi apagado no fim, depois do commit.
- **Não mexido:** as pastas temporárias de outros projetos e de outras sessões (FloatFrameCam, retro-champions, code-inbox, outras pastas do Claude), um dump de 30/11 de origem desconhecida, o cache do tsx, nada versionado e nenhum asset.
- **Memória (processos):** nenhum processo desta sessão estava rodando. Os servidores e o Chrome dos testes headless fecham sozinhos no fim de cada rodada. O servidor `node scripts/serve.mjs` na porta 8080 continua: foi aberto às 08:40 por `cmd.exe /c` (o `npm start`), e nenhum comando desta sessão o abriu.
- **Disco C:** 9,3 GB livres depois da limpeza, antes de apagar o scratchpad desta sessão.

## R357 · Ghost Line, linha de trem elevada (2026-12-06)

**Pedido:** "Vamos criar uma nova pista, essa pista deve ser uma linha de trem estilo Nova York, deve ter vagões de trem entre aqui e ali,. E deve ser reta, assim como em Need for speed underground 2 / A corrida deve ser passar numa estação de trens abandonada, com vagões para atrapalhar e trilhos no chão em certos trechos / O circuito deve ser bem reto com poucas curvas e acidentações, quero algo com uma vibe bem cidade americana / Baixe assets que precisar"

- **Antes:** sete circuitos, nenhum de cidade americana, nenhum com obstáculos parados na pista.
- **Depois:** o oitavo circuito, **GHOST LINE** (ゴースト・ライン), gerado pelo estilo novo `elevated` do gerador (`npm run track -- --style=elevated --seed=1 --name=ghostline`).
  - **Pista:** 13,1 km, sempre à noite, em quatro trechos de 3,2 a 3,3 km: Rivet Avenue, Boxcar Yard, Vesper St. Station e Last Stop. Quatro faixas de 4,1 m. Brickport, Vesper Street, as lojas e os anúncios são inventados.
  - **Cidade:**
    - prédios de tijolo com janelas de guilhotina, cornija, escadas de incêndio e caixas d'água;
    - lojas acesas ou fechadas com porta de enrolar, letreiros de néon e outdoors inventados;
    - o elevado de aço com pórticos a cada 15 m, que cruza a pista duas vezes;
    - nove trens com 47 vagões, correndo nos dois sentidos.
  - **Pátio de cargas:** vagões parados em quatro linhas e três passagens de nível com luzes piscando.
  - **Estação abandonada** (galpão de tijolo, km 7,35 a 8,05): plataformas, colunas, treliças, claraboia, vidros quebrados, pichações e lâmpadas que piscam fora de compasso.
  - **Vagões na pista:** 24 vagões em 16 composições, sólidos na física (NO VAGÃO; no TIME ATTACK, VAGÃO · −1s).
    - Cada composição ocupa uma faixa e fica a pelo menos 100 m da próxima.
    - Os rivais e o trânsito desviam, e o respawn evita faixa com vagão logo à frente.
  - **Trilhos no asfalto** em cinco trechos, inclusive as quatro faixas da estação.
  - **Céu próprio** por trecho.
  - **Integração:** cartão do CIRCUIT SELECT com a foto e o mapa, cinco cursos com relógios próprios e os duelos.
- **Reta e plana** (medido no traçado construído):
  - 87,9% da pista quase reta;
  - retas de 1.545, 3.230, 3.265, 1.545 e 1.355 m;
  - a curva mais fechada com raio de 323 m;
  - 0,60 m de desnível.
- **Relógios** (volta inteira da IA no Node, `development/tracks/clock.ts`):
  - sem trânsito: 183,4 s (50,1, 45,8, 43,5 e 44,0 s por trecho), sem encostar em vagão;
  - com o trânsito de cada curso: 198,8, 201,2, 257,7 e 330,9 s (na costa, 277,5, 268,1, 326,7 e 459,0 s);
  - os relógios ficaram em EMPTY LINE 115 + 75, SUNDAY SERVICE 98 + 63, RUSH HOUR LOCAL 96 + 62, CROSSTOWN 96 + 62 e LAST TRAIN EXPRESS 94 + 60 s. Isso dá de 1,85 a 1,49 vezes a volta vazia (na costa, de 1,92 a 1,50).
- **Assets**, todos creditados em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt` e nos créditos do jogo; a nota de origem está em `source-assets/environment/ghostline.license.txt`:
  - três vagões do Sketchfab sob CC BY 4.0, baixados pelo Objaverse e otimizados por `development/models/optimize-props.mjs`, com as marcas borradas:
    - "Subway Car (R62A)", de Subin;
    - "Railroad Car", de Alana G;
    - "Graffiti Railway Tank", de Yaroslav Dubovikov;
  - dois tijolos do ambientCG sob CC0 (Bricks101 e Bricks097).
  - Tamanhos em `dist/assets/environment/`: GLB de 91 KB a 1,1 MB, versões leves de 32 a 123 KB, tijolos de 235 e 293 KB.
- **Defeitos achados e corrigidos durante o trabalho:**
  - `resetCar` não limpava o contato com vagão. Depois de um teleporte ou respawn, o carro ficava "raspando" e acusava NO VAGÃO falso.
  - O cartão `ghostline.webp` faltava: um 404 no console, que o driver headless agora mostra com a URL.
  - As malhas do galpão não tinham nome, e as faces das plataformas não viravam guard-rail.
  - As escadas de incêndio e as lojas foram redesenhadas depois das primeiras capturas.
- **Conferido no headless** (com som):
  - **Volta na Ghost Line com o build final**, nos km 0,3, 2,65, 4,3, 7,5 e 10,65: 45,0, 44,7, 44,3, 49,4 e 45,8 FPS, de 297 a 399 chamadas e de 316 mil a 595 mil triângulos, 0 erros de console. A folha de contato mostra a avenida sob o elevado, o trem passando, o pátio com vagões e a estação com o vagão na pista.
  - **FPS intercalado contra a costa**, no mesmo build e nos mesmos pontos:

    | Rodada | Costa (FPS) | Ghost Line (FPS) |
    | --- | --- | --- |
    | 1 | 54,2 / 46,2 / 50,6 / 47,1 / 58 | 48,7 / 47,9 / 41,8 / 48,9 / 33 |
    | 2 | 56,1 / 55,7 / 53,8 / 47,7 / 50,5 | 46,6 / 50,3 / 50,6 / 56,7 / 44,1 |

    A média ficou em 52 FPS na costa e 47 na Ghost Line. O mínimo de 33 FPS (km 10,65, rodada 1) deu 44,1 e 45,8 nas outras duas medições.
  - **Céu:** os quatro trechos com céu próprio.
  - **Duelo:** com agent-nitro a partir do km 6,75 (a entrada da estação), o rival desviou dos vagões; 0 erros.
  - **Menus** em 1280×720, 1920×1080 e 1024×768: o cartão novo no CIRCUIT SELECT, sem texto cortado e com 0 erros.
  - **Smoke** na costa: 51,9 FPS, 0 erros.
- **Já existente, não mexido:**
  - Em 1280×720, a parte de baixo do mapa do circuito (a faixa de altitude e, na Ghost Line, o GOAL) fica cortada pela inclinação em CSS. A Shiosai mostra o mesmo.
  - O minimapa da tela de curso é pequeno no canto em todos os circuitos.
- **Testes:**
  - `tests/ghostline.test.ts` (novo, 11 testes): traçado, cursos e relógios, reta e plana, vagões nos trilhos e numa faixa só, a batida na física, o trânsito nunca dentro de um vagão, dois rivais pela estação, o cenário, os trens, o bloom e o céu, créditos e licença.
  - `tests/speed-effects.test.ts`: a exceção de um túnel só, o galpão.
  - `tests/skies.test.ts`: a Ghost Line nas listas de comparação.
  - Doc de otimização: `.docs/technical/windowed-train-instances.md`, os trens numa janela de instâncias (5,1 vagões por quadro em média, máximo 22, de 47).
- **Checagens:** `npm test` 583/583, `tsc` limpo, `npm run build` ok.

## R358 · Ghost Line: o chão é ferrovia, não asfalto (2026-12-06)

**Pedido:** "O chão dessa nova pista deve ser trilhos de vagão e não de asfalto normal"

- **Antes (R357):** asfalto com tracejado branco e linhas de borda, e trilhos embutidos só em cinco trechos (a estação e mais quatro).
- **Depois:** a pista inteira é um leito de ferrovia, do começo ao fim e nas quatro faixas.
  - **Uma via por faixa:** dormentes de madeira escura sobre brita, com placas de apoio, pregos, óleo entre os trilhos e ferrugem junto deles. Faixas vizinhas têm dormentes diferentes.
  - **Os trilhos em 3D:** a alma enferrujada e o boleto de aço, 5,5 cm acima do chão, em segmentos de 10 m (480 instâncias por trecho de 300 m). Os trilhos da passagem de nível ficam na mesma altura.
  - **Os vagões parados** apoiados na altura do boleto, sobre os trilhos.
  - **Sem pintura:** sem tracejado, linhas de borda e linhas amarelas do mão dupla, pela flag nova `roadPaint: false` do tema (`src/world/common.ts`, `src/world.ts`). Os outros circuitos não mudam.
  - **A física, a direção e os relógios não mudam:** o carro anda no mesmo chão plano.
  - **O cartão do CIRCUIT SELECT** (`dist/assets/ui/circuits/ghostline.webp`) foi refeito com o chão novo.
- **A textura:** `dist/assets/environment/ghost_railbed.webp`, com 2048 × 1024 px e 922 KB.
  - **Escala:** duas faixas de 4,1 m por 4,1 m de comprimento, 4 mm por pixel, sem emenda.
  - **Ferramenta:** montada pela nova `development/assets/make-railbed.mjs` a partir de duas fotos CC0 do ambientCG (a brita Rocks006 com a oclusão e a madeira Wood035).
  - **Sombra:** assada na cor, porque a rampa toon faria faixas num mapa normal.
  - **Medidas:** dormentes de 2,59 × 0,23 m a cada 0,51 m e bitola de 1,435 m.
  - **Encaixe no jogo:** `RAILBED.repeat` liga o uv da pista (lateral e distância sobre 7 m) às metades da textura. As faixas 1 e 3 usam a metade esquerda; as 2 e 4, a direita.
  - **Primeira tentativa, com dois defeitos:**
    - os dormentes não apareciam, porque as pontas caíam em meio pixel (índices fracionários no buffer);
    - no jogo, o leito ficou escuro demais com o tom de 0x8a8784 e os boletos claros pareciam linhas pintadas.
    Ficaram o tom branco e o aço do boleto mais escuro (0x80858a), conferidos nas capturas.
- **Licença:** CC0 conferida nas duas páginas. As cópias de origem ficam em `source-assets/environment/` (`ghost_ballast.jpg`, `ghost_ballast_ao.jpg`, `ghost_ties.jpg`), com sha256 dos zips e as alterações em `ghostline.license.txt`. Créditos em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt` e nos créditos do jogo.
- **Conferido no headless** (com som):
  - **Voltas** nos km 0,3, 2,65, 4,3, 7,5 e 10,65 e depois nos km 3,59, 6,76, 7,4 e 10,65, todas com 0 erros. A avenida aparece com quatro vias de brita e dormentes, os trilhos com o contorno toon, a passagem de nível cruzando as vias na diagonal, a entrada da estação e o galpão.
  - **De perto:** o vagão de carga do km 2,7 com os truques sobre os trilhos, e o leito visto de baixo.
  - **No navegador:** o material toon da pista tem a textura (2048 × 1024, anisotropia 16×) nas 47 malhas de pista. As paredes do galpão têm o mapa de tijolos.
  - **FPS intercalado contra a costa** (mesmo build, mesmos pontos, máquina mais carregada que no R357):

    | Rodada | Costa (FPS) | Ghost Line (FPS) |
    | --- | --- | --- |
    | 1 | 30,3 / 41,4 / 44,9 / 30,5 / 39,8 | 34,2 / 37,3 / 37 / 37,1 / 42,6 |
    | 2 | 34 / 36,6 / 41 / 43,8 / 41,3 | 32,6 / 38,6 / 35,9 / 40,8 / 39,8 |

    A média ficou em 38,4 FPS na costa e 37,6 na Ghost Line: o leito não custa quadros perceptíveis.
  - **Smoke** na costa com o build final: 46,3 FPS, 0 erros.
- **Testes:**
  - `tests/ghostline.test.ts`, 12 testes. O dos vagões agora pede uma via em cada faixa de −300 m até 600 m depois da chegada.
  - **Teste novo do leito:**
    - a textura, as fontes e a ferramenta;
    - nenhum outro tema mexe na pista ou na pintura;
    - as vias da textura sob as faixas e o pé dos trilhos sob os trilhos 3D (menos de 1,5 px);
    - os trilhos de todas as faixas em todos os trechos, com o boleto a 5,5 cm;
    - os vagões apoiados nos trilhos.
  - Os créditos de Rocks006 e Wood035 no teste de licença.
- **Checagens:** `npm test` 584/584, `tsc` limpo, `npm run build` ok.


## R398 · Cinco carros novos: Celero GT, Chicane, Hollowback, Porsche 917-RS AI e Power Rage (2026-12-27)

**Pedido:** "veja na _to_import quais carros ainda não foram importados, descompacte cada um em uma pasta com nome do carro (não deixe os arquivos soltos) faça todo processo de importação e configuração do carro no jogo (efeitos de escapamento, rodas, etc....)"

- **O que faltava:** dos sete pacotes de `_to_import`, Bone Shaker e Twin Mill já estavam no jogo. Os outros cinco foram extraídos em `_to_import/<carro>/`, e os zips ficaram como estavam.
- **Em cada carro:** fábrica original, três versões (a de fábrica e duas skins, com rodas próprias), kit aerodinâmico, portas, capô e asa nos controles, faróis, lanternas, saídas de escape medidas no modelo, três perfis de som (60 arquivos), retratos (15), créditos com o SHA-256 da fábrica.
- **Fichas:** potência e câmbio são calibração de jogo. O 917-RS AI ficou com 725 PS para não passar do teto de 323 km/h da garagem. O ano dele (2025) não foi confirmado em fonte externa.
- **Garagem** (`acceleracers-import --phase=garage`): 0 erros.

  | Carro | Malhas | Triângulos (mil) |
  | --- | ---: | ---: |
  | Celero GT | 208 | 502 |
  | Chicane | 411 | 678 |
  | Hollowback | 380 | 814 |
  | Porsche 917-RS AI | 247 | 576 |
  | Power Rage | 330 | 516 |
  | Twin Mill (controle) | 355 | 633 |

  O primeiro quadro sai em 1,5 a 3,2 s.
- **Corrida de quatro carros em Ultra** (`--phase=race`), em FPS: Celero 56,9; Chicane 56,9; Hollowback 56,4; 917 55,3; Power Rage 54,1; Twin Mill, de controle, 57,1. 0 erros.
- **Chama, freio e faróis** conferidos de perto nos cinco carros, nas posições medidas.
- **Memória:** três voltas pelos cinco carros na garagem. Geometrias e texturas voltam ao mesmo número em cada carro (Celero 196 e 56; Power Rage 172 e 45), e o heap fica entre 93 e 103 MB a partir da segunda volta.
- **Testes:** `tests/cars.test.ts` com os doze carros e as skins novas.

## R399 · Toda corrida começa na câmera ALTA (2026-12-27)

**Pedido:** "a camera default desse jogo sempre ao iniciar qualquer tipo de corrida é a alta"

- **Antes:** o jogo guardava a última câmera (`rosso-camera-id`) e começava com ela; sem nada salvo, na WANGAN.
- **Depois:** `startRace` volta sempre à ALTA (`DEFAULT_CAMERA` em `src/render/camera.ts`). C e Y trocam durante a prova, e nada fica salvo. A opção CAR CAMERA saiu do OPTIONS do menu principal, onde não teria efeito, e continua na pausa.
- **No jogo:** CHECKPOINT RUSH, SPRINT DUEL, SPRINT GRID e CIRCUIT RACE começam na ALTA; C troca para a próxima, e reiniciar volta à ALTA nos quatro. Na pausa, CAR CAMERA mostra ALTA e troca na hora.
- **Testes:** `tests/camera.test.ts`, "R399".

## R400 · Velocímetro estudado quadro a quadro (2026-12-27)

**Pedido:** "estude quadro a quadro como é esse velocimetro (https://www.youtube.com/watch?v=GsYTnsVQ3WU) veja as aniamça~]oes, tamanho que ocupa em tela e etc, e implemente no nosso"

- **Medido no vídeo** (60 quadros por segundo; imagem 4:3 esticada para 16:9, corrigida nas medidas):
  - **Tamanho:** o mostrador tem 32,9% da altura da tela; o conjunto, 50,5% × 39,8% dela, com margens de cerca de 5%.
  - **Troca de marcha:** o número some em 35 ms, a placa vazia desliza entre 50 e 100 ms, fica vazia até 200 ms e o número novo está aceso em 235 ms.
  - **Ponteiro:** na redução cai de 8 para 5,8 mil rpm em 0,17 s e volta; na subida cai cerca de 3 mil em 0,1 s, sem passar do ponto. Deixa rastro de 4 a 5 quadros.
  - **Avisos:** as setas piscam com período de 0,66 s; a luz REV acende por 0,1 a 0,25 s no corte.
- **No jogo** (`src/ui/raceGauges.ts`, `src/styles/hud.css`): mesma disposição, proporção e tempos, com desenho próprio. No lugar da marca do original ficam a potência e o número de marchas do carro.
- **Conferido no jogo:** o mostrador ocupa 32,9% da altura em 1024 × 768 e em 1920 × 1080, e 30,2% em 1100 × 900. Nenhum texto cortado nas três.
- **Troca medida quadro a quadro no jogo:** a placa vazia sai em 50 ms e chega em 84 ms, e o número novo está aceso em 234 ms. De 3ª para 4ª, a 6.658 rpm, o ponteiro cai 49° em 0,1 s sem passar do ponto. Na redução, desce até 72% da leitura em 0,17 s e chega à rotação nova cerca de 0,1 s depois.
- **Testes:** `tests/gearbox.test.ts`, com a placa vazia no meio da troca, os três dígitos e a curva da animação.

## R401 · Fumaça dos pneus estudada quadro a quadro (2026-12-27)

**Pedido:** "Análise quadro a quadro do vídeo que te mandei pra você ver como a fumaça funciona e importe no nosso"

- **Medido no vídeo** (trechos de 228, 257, 283, 290 e 298 s em corrida; 839 e 914 s no replay):

  | Situação | O que aparece | Tempo |
  | --- | --- | --- |
  | Derrapagem rápida | Leque branco de pontas afiadas no pneu de fora, até a altura do teto, com riscos rentes ao chão; sem contorno | Nasce em 0,1 s, cheio em 0,3 s; cada desenho dura 5 a 9 quadros |
  | Derrapagem forte | Coluna de riscos verticais, de 5 a 6 m por 2 a 3 m, parada onde nasceu | Sobe em 2 a 3 quadros, some em 0,36 s de cima para baixo; volta a cada 0,5 a 0,8 s |
  | Derrapagem lenta (60 a 120 km/h) | Um ou dois riscos finos | Alguns quadros |
  | Largada | Nuvenzinhas redondas e macias dos dois lados | 0,35 s |
  | Areia | Poeira bege rente ao chão | 0,3 s |

- **Antes:** nuvens com contorno de tinta que giravam de frente para a câmera e ficavam de 1,2 a 2,2 s na pista. Num drift de 2,4 s, de 51 a 189 delas vivas, quase todas atrás da câmera; 0,5 s depois do drift ainda restavam 31.
- **Depois:** jatos presos ao pneu, com eixo próprio no mundo (`iAxis`), em cinco tipos desenhados por código em `src/procedural/smokeAtlas.ts` (leque, coluna, névoa rente ao chão, risco e nuvenzinha). De 15 a 32 vivos ao mesmo tempo; 0,5 s depois do drift, nenhum. Nenhuma arte do jogo do vídeo foi copiada.
- **Três defeitos achados nas capturas e corrigidos:**
  - o lado de fora da curva estava invertido na emissão (já vinha de antes);
  - em curva peraltada, a altura dos pneus vinha do centro da pista, e a fumaça e as labaredas nasciam enterradas ou no ar (`wheelContacts`, `src/renderer.ts`); no plano nada muda;
  - o traço de tinta do carro era desenhado por cima da fumaça. Agora ela deixa no alfa do quadro o quanto cobre, e o traço respeita isso (`src/render/post.ts`), sem passada extra.
- **Conferido quadro a quadro** (cenário novo `tyre-smoke`): Forja Solar para os dois lados, a 72, 150, 160 e 175 km/h; a curva peraltada do Reino do Vulcão para os dois lados; largada patinando; qualidades baixa (9 a 14 desenhos vivos), alta e Ultra; Deora II, Celero GT e Chicane. 0 erros de console.
- **Custo do quadro** (Ultra, 1920 × 1080, mesma pista, versões alternadas no mesmo navegador, quatro rodadas): no drift a 155 km/h, a mediana foi de 7,30 para 7,65 ms; na reta, sem fumaça, de 6,30 para 6,40. São 164 desenhos vivos antes e 29 depois, mas os novos cobrem mais tela. O quadro continua bem abaixo dos 16,7 ms de 60 FPS.
- **Testes:** `tests/drift-effects.test.ts`, com três testes novos: o tipo de fumaça de cada situação, a pista inclinada, e a coluna de 3,5 a 6 m que some com o resto em até meio segundo.

## R402 · Pista, guard-rails e checkpoints estudados quadro a quadro (2026-12-27)

**Pedido:** "https://youtu.be/iduVyPmzb_E Análise quadro a quadro e veja como são as pistas, guardrails e checkpoints. Adaptar ao nosso jogo, lembre se de tudo ser procedural"

- **Medido no vídeo** (*Hot Wheels Unleashed*, 1.013 s em 1080p):

  | Parte | O que aparece |
  | --- | --- |
  | Pista | Plástico acetinado em peças coloridas, com 6 a 8 larguras de carro; riscos finos no comprimento e, em cada emenda, três discos azuis (o maior com 22 a 25% da largura) |
  | Guard-rail | A própria pista sobe em curva até um lábio arredondado, a 0,65 a 0,75 da largura do carro; traços de luz a 60% da altura, ocupando 24% do passo; faixa amarela e preta em algumas curvas |
  | Placas de curva | Quatro setas verdes em matriz de pontos sobre a borda de fora; piscam juntas a cada 0,6 s (acesas por cerca de 0,25 s) |
  | Checkpoint | Torre treliçada de um lado só, com a placa acesa sobre metade da pista e chamas nas pontas |
  | Largada e chegada | Pórtico de lado a lado com duas torres, faixa grande e chamas; quadriculado no chão |

- **Antes:** pista toda laranja nos cinco circuitos, com borda reta, refletores azuis, placas de curva fixas e pórticos finos.
- **Depois**, tudo gerado por código em `src/procedural/orangeTrack/`, com desenho próprio (nenhum logotipo, imagem ou modelo do jogo do vídeo):
  - **Peças de cerca de 76 m** em até seis cores por circuito, sempre as mesmas (`livery.ts`). Laranja abre e fecha Forja Solar, Reino do Vulcão e Anel do Âmbar; cobalto, o Pico Cobalto; carmim, a Volta da Caldera.
  - **Superfície** num só shader (`surface.ts`, nota `.docs/technical/moulded-track-shader.md`).
  - **Guard-rail** em curva até 1,18 m (`deck.ts`). A linha de contato do carro não mudou.
  - **Placas de curva** com o ritmo medido (`turnBoards.ts`).
  - **Checkpoint, largada e chegada** novos (`trackGates.ts`), com a placa a mais de 5 m do chão. Em curva peraltada o portão inclina metade do que a pista inclina.
- **Defeitos achados nas capturas e corrigidos:** o leito aparecia por fora do casco; o arco descia por dentro da parede nos circuitos largos; os discos azuis apareciam embaixo do quadriculado; a ponta das placas passava 15 cm da linha da parede (achado pelo teste novo).
- **Fora de propósito:** as setas verdes de impulso do vídeo não entraram, porque mudariam a corrida.
- **Varredura de superfície e espaço livre** (`track-audit --at=features`): 57.836 sondagens nos cinco circuitos, nenhum achado inesperado, igual à versão anterior.

  | Circuito | Sondagens | Achados |
  | --- | ---: | ---: |
  | Forja Solar | 6.860 | 0 |
  | Reino do Vulcão | 8.442 | 0 |
  | Anel do Âmbar | 12.906 | 0 |
  | Pico Cobalto | 16.686 | 0 |
  | Volta da Caldera | 12.942 | 0 |

- **Trechos pilotados** por um controlador na página, passando por checkpoint ou linha: Forja, de 3.380 a 3.900 m a 170 km/h; Reino, de 2.350 a 2.800 m a 130; Pico Cobalto, de 2.350 a 2.700 m a 140. Nenhuma batida nem raspada. Pilares, portões e rochas conferidos também com a câmera fora da pista.
- **Desempenho** (Ultra, 1920 × 1080, versões alternadas no mesmo navegador, duas rodadas, mediana do quadro em ms):

  | Ponto | Antes | Depois | Chamadas de desenho |
  | --- | ---: | ---: | ---: |
  | Forja, 1.300 m | 6,2 | 6,8 | 472 → 449 |
  | Forja, 6.320 m | 7,3 | 7,6 | 496 → 467 |
  | Forja, 10.780 m | 7,9 | 8,4 | 507 → 483 |
  | Pico Cobalto, 420 m | 7,0 | 7,2 | 481 → 465 |
  | Pico Cobalto, 1.150 m | 6,4 | 6,4 | 451 → 444 |
  | Reino, 2.540 m (antes da correção do contorno) | 7,8 | 7,8 | 502 → 486 |
  | Reino, 8.700 m (antes da correção do contorno) | 6,7 | 6,8 | 487 → 466 |

  O quadro ficou de 0 a 0,6 ms mais caro, com variação de até 0,8 ms entre rodadas iguais. Continua na metade dos 16,7 ms de 60 FPS.
- **Fotos do jogo refeitas com a pista nova:** cinco cartões do CIRCUIT SELECT, doze fotos dos modos, vinte do carregamento e o vídeo do título (AV1 e H.264, 6 s). O cartão da Forja mostra agora o primeiro checkpoint. O cenário `title-video` estava quebrado, com um rival e um modo que não existem mais, e foi corrigido.
- **Defeito antigo, corrigido:** o contorno de tinta marcava faixas escuras no chão visto de raspão (`src/render/post.ts`). Duas causas: numa janela de 720p em Ultra, a distância era lida a 1,5 pixel, arredondado para 2 de um lado e 1 do outro; e a conta usava só a curvatura da distância, que cresce num plano inclinado. Agora a leitura é em pixels inteiros e a conta usa também o inverso da distância, que é zero em qualquer plano. Ainda sobra um pouco de pontilhado na crista das subidas, ao longe, menor que antes.
- **Testes:** `tests/toy-track.test.ts`, com quatro testes: pintura, perfil da parede, ritmo das luzes e folga das placas.

**Checagens de R398 a R402:** `npm test` 525/525, `tsc` limpo, `npm run build` ok. No jogo (headless): `smoke` e `menus` em 1280 × 720 e 1024 × 768, da tela MODE ao TRANSMISSION SELECT, sem texto cortado; as sete páginas do OPTIONS e as abas da pausa também. 0 erros de console.

- **Ferramentas corrigidas:** `menus` ficava preso em PERSONALIZAR e saía sem erro; agora falha se não chegar ao fim. `pause` e `startRace` ainda contavam com a ficha do título e com esperas fixas.
- **Não coberto:** a parte `--where=pause` do cenário `pause` descreve o painel antigo e falha. A pausa foi conferida com uma sonda avulsa.

## R403 · Três reinos novos: selva, nuvens e gelo (2026-12-27)

**Pedido:** "Crie 3 novas pistas completas, de reinos diferentes e use essas imagens como referência , tudo procedural, se precisar coisas novas geradas procedural gere" (com três imagens: selva com cachoeiras, estádio acima das nuvens, cânion de gelo e lava)

- **Circuitos**, ponto a ponto, com quatro trechos cada:

  | Circuito | Extensão | Altura | Rampas | Raio mínimo | Inclinação máxima |
  | --- | ---: | --- | --- | ---: | ---: |
  | Reino da Selva | 12.480 m | 27 a 139 m | −9,2% a +7,9% | 170 m | 22,0° |
  | Reino das Nuvens | 11.920 m | 96 a 214 m | −8,0% a +8,6% | 175 m | 23,7° |
  | Reino do Gelo | 10.560 m | 34 a 1.180 m | −27,7% a 0% | 125 m | 20,9° |

- **O que veio de cada imagem:** na selva, a pista azul de favos, a torre de cachoeiras com a espiral em volta e a mata densa. Nas nuvens, o mar de nuvens, os arcos brancos com holofotes, as treliças, a torre, as esferas rosa e brancas, os loopings e o pico nevado. No gelo, a descida íngreme à noite, as cascatas congeladas, a ponte de gelo, a lava no fundo e a pista de dois tons.
- **Peças novas**, em `src/procedural/kingdoms/`: terreno, paredões de colunas, cachoeiras, mar de nuvens, treliças e arcos, gelo, rio de lava e fitas de pista de cenário. A pista ganhou os acabamentos de favo e de dois tons (`orangeTrack/livery.ts`, `surface.ts`) e a mata, duas espécies (`vegetationAtlas.ts`). Nenhuma imagem, modelo ou logotipo de terceiros.
- **Os loopings são cenário.** O modelo de pista do jogo não permite dirigir de cabeça para baixo.
- **Pista sobre pista:** a selva cruza uma vez, com 16,0 m livres; as nuvens cruzam oito vezes, com 32,0 m no menor vão.
- **Varredura de superfície e espaço livre** (`track-audit --step=16 --at=features`):

  | Circuito | Sondagens | Achados |
  | --- | ---: | ---: |
  | Reino da Selva | 8.001 | 0 |
  | Reino das Nuvens | 6.678 | 0 |
  | Reino do Gelo | 7.161 | 0 |

- **Relógios** (`clock.ts`, volta inteira da IA, sem encostar na parede). Razão entre o relógio do nível expert e o tempo da IA:

  | Circuito | Tempo da IA | Razão |
  | --- | ---: | ---: |
  | Reino da Selva | 185,3 s | 1,65 |
  | Reino das Nuvens | 180,2 s | 1,70 |
  | Reino do Gelo | 162,8 s | 1,66 |
  | Reino do Vulcão (referência) | 185,1 s | 1,65 |

- **Custo do quadro** (Ultra, 1920 × 1080, 2880 × 1620 desenhados, CPU e GPU, melhor e mediana em ms):

  | Circuito | Pontos (m) | Melhor | Mediana | Chamadas de desenho |
  | --- | --- | --- | --- | --- |
  | Reino da Selva | 400, 1.500, 5.600, 7.000, 10.900 | 6,9 a 8,8 | 7,2 a 9,4 | 468 a 784 |
  | Reino das Nuvens | 300, 2.900, 5.400, 7.000, 9.400 | 6,9 a 8,5 | 7,1 a 8,8 | 470 a 538 |
  | Reino do Gelo | 500, 2.700, 4.500, 8.000 | 10,5 a 11,8 | 10,9 a 12,3 | 591 a 705 |
  | Forja Solar (referência) | 1.300, 6.320 | 6,9 a 7,9 | 7,4 a 8,4 | 449 a 467 |

  O Reino do Gelo é o mais pesado, ainda abaixo dos 16,7 ms de 60 FPS nesta máquina (RTX 3060).

- **Memória**, três voltas por cinco circuitos (geometrias / texturas / programas / heap em MB):

  | Circuito | Volta 1 | Volta 2 | Volta 3 |
  | --- | --- | --- | --- |
  | Forja Solar | 909 / 74 / 109 / 72 | 909 / 75 / 109 / 82 | 909 / 75 / 109 / 83 |
  | Reino da Selva | 1265 / 80 / 123 / 91 | 1265 / 80 / 123 / 96 | 1265 / 80 / 123 / 98 |
  | Reino das Nuvens | 1021 / 77 / 115 / 85 | 1021 / 77 / 115 / 90 | 1021 / 77 / 115 / 92 |
  | Reino do Gelo | 1317 / 76 / 117 / 115 | 1317 / 76 / 117 / 118 | 1317 / 76 / 117 / 119 |
  | Reino do Vulcão | 910 / 75 / 111 / 89 | 910 / 75 / 111 / 90 | 910 / 75 / 111 / 91 |

- **Defeitos achados e corrigidos:** a torre das cataratas ficava fora do centro da espiral; a espiral vinha antes do trecho com o seu nome; 41% das peças do Reino das Nuvens tinham faixa de aviso (agora 4,1%); as placas de lava esticavam com o tempo, porque o meio do rio corria mais que as margens; a neve não usava o espalhamento de luz do R405; nomes japoneses com caracteres que as fontes do jogo não têm foram trocados.
- **Fotos:** cartões e fotos de carregamento dos três circuitos novos, e refeitos os dos cinco antigos, as fotos dos modos e o vídeo do título.
- **Testes:** `tests/kingdoms.test.ts` (5).

## R404 · Céu HDRI em todas as pistas (2026-12-27)

**Pedido:** "Quero céu HDRI em todas pistas"

- **Antes:** degradê com nuvens planas no shader do céu, e uma luz ambiente à parte para os carros.
- **Depois:** nos oito circuitos, um panorama de 360° em valores acima de 1 (4096 × 2048, 2048 × 1024 na qualidade leve), com nuvens volumétricas, sol ou lua e estrelas. O mesmo panorama ilumina os carros e aparece nos reflexos. Nota técnica: `.docs/technical/procedural-hdri-sky.md`.
- **Gerado por código.** Nenhuma foto HDRI foi baixada: o pedido das pistas é ter tudo procedural, e a luz do jogo muda ao longo da prova.
- **Conferido nas capturas:** sem emenda, sem faixas no horizonte e com o sol do panorama na direção da luz e das sombras.
- **Defeitos corrigidos:** faixa escura abaixo do horizonte em pista alta; granulado na borda das nuvens; pontilhado nas nuvens distantes.
- **Tempo do quadro**, antes → depois (as cinco mudanças juntas, versões alternadas no mesmo navegador, duas rodadas, Ultra, 1920 × 1080):

  | Ponto | Melhor (ms) | Mediana (ms) |
  | --- | --- | --- |
  | Forja, 1.300 m (uma rodada) | 6,0 → 6,5 | 6,2 → 6,8 |
  | Forja, 6.320 m (uma rodada) | 7,0 → 7,5 | 7,3 → 7,8 |
  | Forja, 10.780 m (uma rodada) | 7,9 → 9,0 | 8,0 → 9,3 |
  | Reino do Vulcão, 2.540 m | 7,3 → 7,6 | 7,8 → 7,9 |
  | Reino do Vulcão, 8.700 m | 6,3 → 6,4 | 6,5 → 6,6 |
  | Pico Cobalto, 420 m | 7,1 → 7,6 | 7,5 → 7,9 |
  | Pico Cobalto, 1.150 m | 6,5 → 6,7 | 7,0 → 7,0 |

  O quadro ficou de 0 a 1,3 ms mais caro. Na Forja, a segunda rodada da versão antiga não terminou a tempo e ficou de fora.

- **Carregamento**, da chamada da corrida até 30 quadros desenhados, com o navegador recém-aberto:

  - Com os shaders já no cache da placa: 0,5 a 0,9 s, em Forja, Nuvens e Gelo.
  - Na primeira vez, com os shaders ainda por compilar, o tempo varia muito: a versão antiga levou 13,6 e 4,9 s em duas tentativas, e a Selva nova, 7,5 s. O cache da placa não é controlado, então isto não serve de comparação antes e depois.
  - O shader que pinta o céu leva 0,7 s para compilar, de 15,0 s somados pelos 110 programas da corrida. O maior continua sendo a pintura do carro (4,2 s), que já existia.

- **Testes:** `tests/skies.test.ts` (receita própria por circuito, volume de nuvens sem emenda, hora de cada reino).

## R405 · Luz por dentro do plástico, do gelo, da neve e das folhas (2026-12-27)

**Pedido:** "Vamos melhorar as iluminações das pistas com Subfarce scaterring"

- **Antes:** a luz parava na superfície. Contra o sol a parede ficava escura, e a borda da sombra ia direto para o cinza.
- **Depois:** contra o sol a parede acende na cor da peça; a borda da sombra do sol fica quente e saturada; os traços de luz e as luzes do chão vazam para o plástico em volta. Vale para a pista de todos os circuitos, para o gelo e a neve dos reinos e para as folhas. Nota técnica: `.docs/technical/subsurface-toon.md`.
- **Dentro da sombra fechada** sobra só um resto de luz, proporcional ao sol (5,5% no plástico).
- **Sem passe nem textura nova:** o custo está na tabela do R404.

## R406 e R408 · Gradação vibrante e correção de cor de cinema (2026-12-27)

**Pedidos:** "Color grade, deixe um estilo de cor vibrante e mais cinematográfica" e "Quero correção de cor para deixar mais cinematográfico"

- **Correção (R408):** exposição e balanço de branco por circuito, com pontos ao longo da pista e passagem sem degrau (`src/render/looks.ts`).
- **Gradação (R406):** contraste em S, cores apagadas mais vivas, sombras frias e luzes quentes, preto levemente levantado e cantos 18% mais escuros.
- **Sem passe extra:** as duas fazem parte do tone mapping (`src/render/colorGrade.ts`), então valem também na qualidade leve. Capturas da qualidade leve conferidas em quatro circuitos.
- **HUD e menus** são HTML e mantêm as cores.
- **Pixels em branco e preto puros e saturação média**, antes → depois, nos mesmos pontos (`:s` é a vista contra o sol):

  | Ponto | Branco puro (%) | Preto puro (%) | Saturação (%) |
  | --- | ---: | ---: | ---: |
  | Forja, 700 m | 0 → 0 | 0 → 0 | 38,5 → 44,1 |
  | Forja, 700 m `:s` | 5,69 → 1,88 | 0 → 0 | 29,9 → 32,1 |
  | Volta da Caldera, 350 m | 2,06 → 0,22 | 0 → 0 | 53,2 → 66,4 |
  | Volta da Caldera, 1.150 m | 0 → 0 | 0 → 0,01 | 25,8 → 29,1 |
  | Reino do Vulcão, 420 m | 0 → 0 | 0 → 0 | 25,8 → 28,7 |
  | Reino do Vulcão, 2.540 m | 0 → 0 | 0,01 → 0,03 | 30,6 → 38,3 |
  | Reino do Vulcão, 5.210 m `:s` | 2,95 → 0,47 | 0 → 0 | 38,6 → 48,3 |
  | Anel do Âmbar, 110 m | 0,10 → 0,01 | 0 → 0 | 56,6 → 60,8 |
  | Anel do Âmbar, 885 m `:s` | 3,45 → 0,75 | 0 → 0 | 41,1 → 41,0 |
  | Pico Cobalto, 190 m | 0,12 → 0,02 | 0,06 → 0 | 56,6 → 62,0 |
  | Pico Cobalto, 744 m | 0 → 0 | 0 → 0 | 53,1 → 51,3 |

  Nos três reinos novos, em 14 capturas: 0% de branco puro e no máximo 0,10% de preto puro.
- **Testes:** `tests/color-look.test.ts` (5).

## R407 · Bloom imersivo sem estourar (2026-12-27)

**Pedido:** "Quero efeito de bloom imersivo nos cenários sem ficar estourado"

- **Antes:** o brilho somava com a imagem e o sol virava uma mancha branca.
- **Depois:** halo largo em volta do sol, da lua, da lava, do gelo, da água e das lâmpadas. A luz entra no brilho por uma transição suave, cada pixel doa no máximo um valor fixo e a mistura nunca passa do branco (`src/render/bloom.ts`).
- **Branco puro contra o sol:** 5,69% → 1,88% na Forja, 2,95% → 0,47% no Vulcão e 3,45% → 0,75% no Anel do Âmbar.
- **Qualidade leve:** continua sem bloom, porque não tem passes de imagem.
- Nota técnica, junto com a cor: `.docs/technical/film-look-bloom.md`.

## R409 · Câmera, drift e velocidade do GIF (2026-12-27)

**Pedido:** "Análise quadro a quadro as gifs em questão https://pin.it/MPTfAgcoJ Veja como é a câmera e efeito do drift e fator de efeito de velocidade e aplique no nosso jogo"

- **Medido no GIF:** o carro ocupa cerca de 31% da largura, do meio ao pé da tela (topo a 55%, base a 96%), com o horizonte a 43–45%. No drift a câmera segue o caminho, não o nariz, e inclina para dentro até uns 12°. A velocidade vem de riscos no asfalto; o cenário fica nítido.
- **Câmera ALTA** com esse enquadramento, ainda a padrão ao iniciar (R399). A vista antiga virou **ALTA AFASTADA**. Nas curvas peraltadas a câmera inclinava para fora; agora inclina para dentro.
- **Velocidade:** riscos no próprio asfalto de 90 a 300 km/h (`DECK_RUSH`). Desfoque de tela e linhas nas bordas ficaram mais leves.
- **Drift:** colunas de fumaça mais baixas enquanto o drift segura e marcas de pneu que acompanham a pista peraltada (antes afundavam no asfalto).
- **Testes:** `tests/arcade-handling.test.ts` (câmera), `tests/camera.test.ts`.

## R410 · Jogabilidade arcade completa (2026-12-27)

**Pedido:** "Eu quero que você analise quadro a quadro desses dois vídeos abaixo […] e adapte por completo para a gente deixar essa mecânica arcade focada em alta velocidade e drifts épicos e fluidos." (três vídeos; texto completo na spec R410)

**Medido nos três vídeos:** entrada até 15° em 0,15 s, 25° em 0,30 s e 35° em 0,45 s; assenta em 33–36°, com 45–55° em alta velocidade; saída em 0,4 s com uns 4° de balanço contrário; o drift custa 6% a 10% da velocidade e retoma como na reta; saltos de 0,45 a 0,5 s.

**Antes e depois**, em passo fixo com a Deora II (`development/perf/handling.ts`):

| Situação | Medida | Antes | Depois |
| --- | --- | ---: | ---: |
| Drift, Forja 3.600 m, 250 km/h | até 35° | 0,49 s | 0,35 s |
| | ângulo no pico / segurado | 38° / 36° | 45° / 37° |
| | velocidade perdida | 11,4% | 6,1% |
| | retomada de lado | 3,7 km/h por s | 12,7 km/h por s |
| | saída até 3° | 1,35 s | 0,44 s |
| Drift, Forja, 310 km/h | velocidade perdida | 31,8% | 10,7% |
| Drift, Reino do Gelo 1.640 m, 230 km/h | velocidade perdida | 19,4% | 6,0% |
| | retomada de lado | −8,0 km/h por s | +7,1 km/h por s |
| Grip, Forja, 250 km/h | desvio para fora | 4,4 m | 3,4 m |
| Grip, Forja, 310 km/h | fim da curva | 228 km/h, 1 batida | 320 km/h, 0 batidas |
| Grip, Reino do Gelo, 230 km/h | fim da curva | 174 km/h, 1 batida | 272 km/h, 0 batidas |

- **Teclado** (curvas de 71 a 245 m de raio, 170 a 250 km/h): com a seta presa o drift inteiro, 0 batidas nas cinco curvas medidas. Alternando toque e soltura, 0 batidas em quatro e 1 na mais apertada para a velocidade (Vulcão, 97 m a 190 km/h), que pede volante cheio.
- **Saltos:** cristas nas oito pistas; tempos na nota `.docs/technical/track-frame-jumps.md`. No jogo, a 270 km/h no Reino do Gelo: 0,5 s no ar, 0,35 m de altura, dois tufos de poeira no pouso.
- **Carroceria e rodas:** nariz para dentro e rolagem para fora na curva em grip, mola no pouso, contraesterço das dianteiras no drift.
- **Marcas** com três nervuras e hachura; fumaça proporcional ao acelerador.

**IA, volta vazia** (s), antes → depois, 0 batidas em todas: Forja 188,0 → 181,7; Vulcão 185,1 → 177,9; Selva 185,3 → 177,3; Nuvens 180,2 → 172,5; Gelo 162,8 → 157,4; Âmbar 150,5 → 146,4; Cobalto 159,8 → 155,1; Caldera 139,3 → 136,7. Os relógios não mudaram, então a folga subiu de 2% a 5%.

**Quatro rivais juntos** (`clock.ts --pack`), nas oito pistas: os 32 carros terminam, com 1 toque no muro, 6 esbarrões e nenhum respawn.

**Ressalva da ferramenta:** `clock.ts pico-cobalto --traffic` com 36 carros trava num engarrafamento. O trânsito não existe nessas pistas (`trafficScale: 0`) e a ferramenta não usa o respawn do jogo.

**FPS do R409 e do R410** (drift na Forja, 3.650 m, 250 km/h, 1920 × 1080, quatro rodadas alternadas, limite de 60): antes 60 de média e 57,5 a 59,2 no 1% pior; depois 60 e 59,2 a 59,5. O tempo de script por quadro ficou igual (2,7 → 2,8 ms).

**Checagens de R403 a R410:** `npm test` 548/548, `tsc` limpo, `npm run build` ok. As oito pistas varridas (68.273 sondagens de superfície e espaço livre, 0 achados). No jogo (headless): `smoke`, `menus` (sete telas) e `arcade-order` nos quatro modos, 0 erros de console.

## R411 · Carregamento inicial com menus e carros prontos (2026-12-27)

**Pedido:** "Eu quero que na tela inicial, antes de tudo, tenha um load pré-inicial ali, já deixe pré-carregado ali algumas imagens do menu e alguns carros ali, independente de qual for o modo, porque hoje demora muito para aparecer os carros, então já aqueça isso."

- **Antes do título**, uma tela com o logo e uma barra que segue o trabalho real: física, imagens dos menus, os 12 carros da garagem (o salvo primeiro) e as telas até a corrida, percorridas por baixo sem o jogador ver.
- **Troca de carro**, antes → depois: primeiro carro 3.455 → 9 ms; mediana 7.224 → 14 ms; pior 17.087 → 24 ms. Com shaders inéditos: 19.375 → 91 ms, 2.778 → 14 ms e 26.475 → 21 ms.
- **O preço:** até o título, 6,3 a 6,5 s → 19,8 s com a máquina livre, e 20 a 55 s com ela ocupada (antes, 2,5 a 14,4 s). Memória do JavaScript no título: 29 → 396 a 504 MB; na corrida, 237 MB.
- **Depois de uma corrida** os carros são preparados de novo nos menus: mediana de 516 ms por troca e pior de 1.013 ms.
- **O percurso escondido não aparece:** 11 comparações em três tamanhos de tela, 0 pixels diferentes, nenhum texto cortado e o carro salvo intacto.
- Nota técnica: `.docs/technical/preload-and-warmup.md`.

## R412 · Travadas na contagem inicial (2026-12-27)

**Pedido:** "As vezes na contagem inicial da corrida o jogo trava, veja o que dá pra melhorar"

- **Causa:** cada efeito de tela ou shader desenhado pela primeira vez faz o driver de vídeo procurar o programa no cache dele, em disco, com a imagem parada até a resposta. A contagem estreava dezenas deles: ponteiros, etiqueta da música, sol, sombras.
- **Agora** a largada inteira é ensaiada durante o NOW LOADING, com o painel e as câmeras de verdade, sem aparecer.
- **Pior quadro da contagem, shaders inéditos**, antes → depois: `race` 3.883 → 50 ms; `challenge` 7.183 → 50 ms.
- **Estreias na contagem:** 0 efeitos e 0 programas nos quatro modos. Quadros acima de 60 ms: nenhum em `race` e `challenge`, um de 67 ms no `race4` e de um a três no `grid`, de 67 a 100 ms, no primeiro quarto de segundo, com a tela de carregamento ainda sumindo.
- **Nada muda para o jogador:** contagem, câmeras e largada iguais; o ensaio muda 0 pixels da tela de carregamento.

**Checagens de R411 e R412:** `npm test` 559/559, `tsc` limpo, `npm run build` ok. No jogo (headless), 0 erros de console: `smoke` (59,7 a 60,1 FPS), `menus`, `menu-load`, `loading`, `race-entry`, `arcade-order`, `rolling-intro`. Com 133 imagens bloqueadas, e com movimento reduzido, a abertura termina e entrega os 12 carros.

**Condições:** C: é um HD mecânico, e outra sessão usou a máquina em parte das medições. Os tempos de carregamento variam com isso; a contagem de estreias, não.

## R413 · Memória e preparo entre as telas (2026-12-27)

**Pedido:** "Quero que você veja o que você consegue melhorar, do que você precisa descarregar da memória quando não é mais necessário e o que dá para pré-aquecer antes de determinados menus, até para a corrida ser mais fluida também."

- **Causa:** o navegador guardava as 345 imagens usadas para criar as texturas (641 MB); cada carro prendia 9 MB de sombreamento de rodas; e a corrida jogava fora a garagem inteira, que era montada de novo na volta, com os rivais montados do zero no NOW LOADING.
- **Agora** as imagens saem depois do envio à placa, o sombreamento fica compactado, os carros da garagem saem da placa mas continuam montados, e os rivais correm com eles.

| Medida | Antes | Depois |
|---|---|---|
| Memória no título (placa + página) | 4.135 a 4.272 MB | 2.991 a 3.427 MB |
| Memória nos menus depois da 1ª corrida | 4.509 a 4.540 MB | 3.466 a 3.744 MB |
| Memória na corrida `race` | 2.415 a 2.426 MB | 2.418 a 2.646 MB |
| Trocar de carro na volta da corrida: pior quadro de cada troca | 361 a 22.986 ms | 70 a 161 ms |
| Colocar os rivais na pista | 1.594 a 2.597 ms | 22 a 137 ms |

- **Não mudou:** a memória dentro da corrida, a fluidez dela e o tempo total do NOW LOADING, que tem mínimo de 5,5 s. Na primeira visita, o driver de vídeo ainda para a tela de carregamento por segundos, nas duas versões.
- **Tentado e retirado:** montar o circuito na tela de transmissão, que congelava 3,5 s numa primeira visita.
- **Aparência:** 36 fotos (12 carros, 3 pinturas) com diferença máxima de 1 nível em 255. Um corpo devolvido por um rival é igual a um novo: 36 corpos, 797 texturas, 0 diferenças.

**Checagens:** `npm test` 570/570, `tsc` limpo, `npm run build` ok. No jogo (headless), 0 erros de console: `smoke`, `menus`, `menu-load`, `loading`, `race-entry`, `arcade-order`, `rolling-intro`, `body-reuse`, `memory-phases`. Contexto gráfico perdido e recuperado na seleção de carro e na corrida. `start-debuts` nos quatro modos: 0 efeitos e 0 programas estreando na contagem.

**Condições:** C: é um HD mecânico e outra sessão usou placa e disco durante as medições. Por isso as comparações foram feitas alternando as duas versões.

## R414 · Repositório novo ht-accel (2026-12-28)

**Pedido:** "Leve tudo para um novo repo chamado ht-accel"

- **Agora** o projeto está em `felipeAguiarCode/ht-accel` (privado), com todo o histórico, os três vídeos do Git LFS e o trabalho que ainda não tinha commit (`760bfd7`). O repositório antigo não foi alterado.
- **Commits que só estavam no GitHub:** o repositório antigo tinha dois, de 26/12, que esta pasta não conhecia (`d3fd378`, publicação no GitHub Pages, e `413fb09`, outra integração de Celero GT, Chicane, Hollowback, Twin Mill e 917-RS AI). Estão intactos na branch `acceleracers-main`, sem junção com a `main`: seriam 21 conflitos, quase todos nos mesmos cinco carros.
- **Teste corrigido:** a cortina de fumaça da entrada do drift (R401) ficou mais baixa no R409, mas o limite do teste continuou em 1,2 m. No primeiro quadro ela pode ter cerca de 1,07 m, e o teste falhava em 11 de 60 rodadas. Com o limite de 1 m, passou 150 de 150.

**Checagens:** `npm test` 570/570 e `tsc` limpo. O jogo não mudou desde as checagens do R413.

## R415 · Só a versão atual no ht-accel (2026-12-28)

**Pedido:** "Remova esses dois commits antigos conflituosos, preserve esse jogo nessa versão que temos aqui"

- **Agora** o `ht-accel` tem só a `main`, com a versão do jogo desta pasta. A branch `acceleracers-main` do R414 foi apagada, com os commits `d3fd378` e `413fb09`.
- **Não mudou:** nenhum arquivo do jogo. O repositório antigo `acceleracers` ainda tem os dois commits.

## R416 · PBR e luz volumétrica (2026-12-28)

**Pedido:** "Aplique PBR. E técnicas de luzes volumétricas"

- **PBR na pista e no cenário:** plástico, rocha, aço, gelo e neve têm rugosidade, metal e relevo próprios e refletem o céu HDRI de cada circuito. Os carros já eram PBR e não mudaram. Árvores e nuvens continuam pintadas, e o contorno de tinta continua.
- **Luz volumétrica:** a neblina recebe a luz do sol, e rochas, pontes, pórticos e árvores recortam feixes nela. À noite, a lava e as cascatas de gelo iluminam o ar. O facho dos faróis no ar é discreto. Substitui os raios de sol antigos, que eram um borrão de tela.
- **Sombras:** a borda serrilhada sumiu. O three.js r182 desenhava sem filtro o tipo de sombra que o jogo pedia.
- **Qualidade leve:** tem o PBR, mas não a luz volumétrica, porque não tem pós-processamento.
- **Fotos:** antes e depois das oito pistas, em três pontos cada (24 pares), 0 erros de console.

**Tempo de GPU por quadro** (RTX 3060, décimo mais rápido dos quadros):

| Trecho (2400 × 1350 desenhados) | Antes | Depois |
| --- | --- | --- |
| Forja Solar, 12% da pista | 3,7 ms | 5,0 ms |
| Forja Solar, 50% | 3,0 ms | 4,9 ms |
| Reino da Selva, 50% | 4,4 ms | 6,0 a 6,1 ms |
| Reino do Gelo, 50% | 5,7 a 5,9 ms | 5,7 a 7,1 ms |

A luz volumétrica responde por 0,9 ms. O tempo de CPU ficou igual. Em 1920 × 1080 no Reino do Gelo, na ordem novo, antigo, antigo, novo: 50,4, 60,1, 60,1 e 60,1 FPS. A primeira medição dividiu a placa com outra sessão.

- **Largada:** a primeira versão estreava na contagem o programa de sombra da luz volumétrica, com a imagem parada. Corrigido: `start-debuts` em `challenge`, `race` e `race4` mostra 0 efeitos e 0 programas estreando e nenhum quadro acima de 100 ms.
- **Sem explicação:** no `grid`, uma de três rodadas mostrou um programa novo 9,35 s depois da tela de carregamento, sem congelar quadro.
- Notas técnicas: `.docs/technical/pbr-surfaces.md` e `.docs/technical/volumetric-light.md`.

**Checagens:** `npm test` 578/578, `tsc` limpo, `npm run build` ok, 0 erros de console no jogo (headless).

**Condições:** outra sessão usou a placa e o HD durante quase todo o trabalho. As duas versões foram medidas alternadas, em navegadores separados, mais uma rodada num navegador só. As duas últimas passagens dela foram descartadas, porque a outra sessão voltou no meio. A tabela usa o décimo mais rápido dos quadros, que a disputa quase não altera.

## R417 · Drift e câmera no estilo dos vídeos (2026-12-28)

**Pedido:** "Melhore os efeitos de Drift, câmera, [...] deixe o carro fazendo efeitos e tenha dirigibilidade ao estilo:" os três vídeos do TikTok.

- **O que os vídeos mostram**, quadro a quadro: o nariz abre de 35° a 45°, o carro vai para o canto de fora em meio segundo, o horizonte fica quase reto, a câmera anda baixa e perto, a fumaça é fina e baixa e as marcas de pneu são contínuas.
- **Câmera no drift:** desce, chega perto e põe o carro inteiro no canto de fora. Antes ela cortava a traseira, e a fumaça ficava fora do quadro. Ela não atravessa mais a mureta quando o carro sai raspando nela.
- **Efeitos:** fumaça baixa nos dois pneus traseiros, rasgada para trás e para fora; marcas de pneu escuras desde o primeiro instante; faíscas e poeira no pouso; rastros claros no ar.
- **Direção**, no mesmo trecho da Forja Solar a 260 km/h, antes → depois:

| Medida | Antes | Depois |
| --- | --- | --- |
| Ângulo na entrada | 42° em 0,4 s, pico de 46° | 45° em 0,5 s, pico de 45° |
| Ângulo segurado | 39° a 41° | 40° a 42° |
| Menor velocidade e velocidade depois de 2,5 s | 239 → 261 km/h | 242 → 263 km/h |
| Soltar o volante no meio da curva | o ângulo caía para 18° | mantém de 35° a 36° |

- **Saída:** numa reta o carro endireita em cerca de 0,45 s, como antes. Na curva, sai quem vira para o lado contrário.

## R418 · Relevos e pontes que geram saltos (2026-12-28)

**Pedido:** "[...] deixe relevos e pontes em todas as pistas que geram saltos"

- **Agora** são 58 saltos: 34 relevos e 24 pontes em rampa. As oito pistas têm relevos; sete têm pontes. O Anel do Âmbar só tem relevos, porque não há reta longa o bastante para uma ponte.
- **Onde ficam** (metros a partir da largada; nos circuitos, de cada volta):

| Circuito | Pontes | Relevos |
| --- | --- | --- |
| Forja Solar | 480, 2100, 4000, 6750, 9150, 11600, 13150 | 1250, 3200, 7750, 8450, 10030, 13980 |
| Reino do Vulcão | 9715 | 2165, 4395, 5475, 7875, 9200 |
| Reino da Selva | 330, 3250, 7750, 9650, 12000 | 1480, 2660, 4530, 6500, 8345, 10920 |
| Reino das Nuvens | 320, 3920, 5550, 6900, 10770, 11480 | 1530, 2100, 4780, 8200, 9380, 9950 |
| Reino do Gelo | 3100, 7620, 10130 | 330, 1980, 3560, 4810, 6330, 9070 |
| Anel do Âmbar | nenhuma | 64, 940 |
| Pico Cobalto | 1190 | 68 |
| Volta da Caldera | 780 | 82, 1800 |

- **Altura e tempo no ar** a 220 km/h: relevos de 1,5 a 2,4 m e 1,0 a 1,25 s; pontes de 3,5 a 4,8 m e 1,5 a 1,8 s. A 340 km/h as pontes chegam a 10,5 m e 2,5 s. A tabela completa e os saltos por corrida estão em `.docs/technical/track-frame-jumps.md`.
- **Rivais:** 32 carros em oito corridas, todos fizeram os saltos. Nenhum precisou voltar para a pista; dois encostaram uma vez no guard-rail, nenhum ao pousar. Os tempos de prova mudaram até cerca de 3 s.
- **Vistoria** (`track-audit --at=jumps`): 66.161 sondagens nas oito pistas, com passo fino em cada salto, e 0 achados de superfície ou de espaço livre, inclusive no caminho do voo. Fotos da aproximação, do lado e de baixo mostram torres, cabos, treliças e apoios no lugar.

## R419 · Drift de ré sem soltar o acelerador (2026-12-28)

**Pedido:** "Implemente também a possibilitar de estar fazendo drift e ficar apertando para trás e dependendo da velocidade o carro fazer um backreserve drift sem parar de acelerar"

- **Como fazer:** no meio de um drift, com o acelerador no fundo, dois toques no freio em até 0,75 s, ou segurar. Vale no teclado, no controle, no volante e no toque, porque todos passam pelo mesmo comando.
- **O que acontece**, a 250 km/h: o carro gira de 40° até 160°, desliza de ré e completa a volta em cerca de 1,2 s, com a velocidade subindo de 252 para 265 km/h. Cada toque a mais segura a ré por mais meio segundo, até um limite de 0,35 s a 140 km/h e 2,2 s a 280 km/h.
- **Abaixo de 140 km/h** não acontece.
- **Não mudou:** o toque de freio que inicia o drift, o freio fora do drift e os rivais, que não fazem a manobra.
- **Painel:** o medidor de ângulo não entra em alerta durante a manobra, e aparece REVERSE DRIFT.

## R420 · Verniz na pintura dos carros (2026-12-28)

**Pedido:** "Aplique efeitos clear coat para dar um efeito shine nas pinturas dos carros"

- **Agora** a pintura dos doze carros tem uma camada polida, com reflexos nítidos que correm pelo capô, pelo teto e pelas asas. Antes a camada era fina e fosca (intensidade de 0,3 a 0,85 e rugosidade de 0,1 a 0,25; agora 1 e 0,035).
- **Só a pintura mudou.** Vidro, pneu, plástico, metal cru e as chapas acetinadas do Rivited ficaram iguais. As letras das pinturas continuam legíveis.
- **Fotos:** os doze carros na garagem, no mesmo ângulo, antes e depois.
- **Na corrida:** o mesmo quadro nas duas versões, com o Chicane a 12% da Forja Solar (dia) e do Reino do Gelo (noite). O verniz aparece nos para-lamas, no capô e no contorno das rodas, mais discreto à noite; nada estoura e TEKU, GT, JUMO e WESCO continuam legíveis. O RD-02, que tem pouca pintura à vista, mostra menos.
- Nota técnica: `.docs/technical/paint-clear-coat.md`.

## R421 · Giros automáticos no ar (2026-12-28)

**Pedido:** "Com base nos vídeos que te mandei analise os flips no ar, os carros devem fazer pelo Menos um no ar sozinhos sempre que possível"

- **O que os vídeos mostram:** o carro gira em torno do próprio comprimento, de 0,65 a 0,84 s por volta, duas ou três voltas por salto, e nivela de 0,1 a 0,25 s antes de tocar. A câmera não gira com ele.
- **Agora** todo voo com pelo menos 0,73 s tem um giro completo e automático; os longos têm dois ou três. O jogo calcula o tempo de voo na saída da rampa, e por isso a volta sempre fecha e o carro pousa nivelado, sobre as quatro rodas.
- **Na corrida**, por carro: 23 a 24 giros na Forja Solar, 17 no Reino da Selva, 19 a 20 no Reino das Nuvens, 13 no Reino do Gelo, 11 na Volta da Caldera, 7 no Reino do Vulcão, 6 a 8 no Pico Cobalto e 2 no Anel do Âmbar.
- **Sem giro:** voos curtos demais para uma volta inteira, como o do relevo de 940 m do Anel do Âmbar (0,4 s).
- **Nenhum canto da carroceria** entra na pista durante o giro, em nenhum dos 58 saltos, a 160, 220, 280 e 340 km/h.

## R422 · Desenho em lotes (draw call batching) (2026-12-28)

**Pedido:** "Aplique técnicas de draw call batching"

- **Causa:** cada carro tem de 160 a 250 peças, e cada peça era uma chamada de desenho na imagem e outra na sombra.
- **Agora** as peças opacas de um carro são desenhadas juntas, em cerca de 20 chamadas. Posição, cor e acabamento de cada peça ficam numa tabela na placa, então rodas, portas, asas e lâmpadas continuam se movendo. O terreno e a floresta usam blocos maiores.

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

- **A imagem não muda:** o mesmo quadro com e sem lotes tem diferença média de 0,000 a 0,002 em 255, igual à de repetir o mesmo quadro.
- **Nada parou de se mover:** nos doze carros, com cada comando de animação, a diferença entre o carro em lotes e o carro peça por peça ficou em 5 a 85 pixels de 360.000.
- **Corpo reaproveitado:** 36 corpos, 797 texturas e 8.786 peças conferidas, 0 diferenças.
- **Memória:** a primeira versão dos lotes guardava os vértices duas vezes e levava a página de 628 para 860 MB no título. Agora eles são copiados só quando a placa pede. Página no título, 628 → 634 MB; na corrida, 694 → 716 MB; de volta ao menu, 724 → 749 MB. Placa na corrida, 580 → 555 MB.
- **Congelamento antes do primeiro salto:** um programa de sombra das rampas estreava com a corrida andando e parava a tela por até 1,97 s. A vistoria nova (`late-programs`) percorreu as oito pistas inteiras: 0 programas estreando depois da largada.
- **FPS** em 1920×1080, alternando as versões no Reino do Gelo: 56,9 e 57,3 agora, 57,3 e 57,4 antes. Pior quadro em 10 s de corrida na Forja Solar: 21,1 ms.
- **Continua como era:** um quadro de 70 a 90 ms no GO, do primeiro passo da física. Já existia (80 ms na versão anterior).
- **Não foram agrupados:** cerca de 22 chamadas do céu e dos passes de tela cheia, porque cada um depende do anterior.
- Nota técnica: `.docs/technical/car-draw-batching.md`.

**Checagens de R417 a R422:** `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.

**Condições:** outra sessão usou a placa e o processador durante as medições. Contagens de chamadas não dependem disso; tempos foram comparados no mesmo navegador ou alternando as versões.

## R423 · Limpeza dos arquivos sem uso (2026-12-28)

**O que mudou:** saíram do projeto os arquivos que nada usava. Para quem joga, o jogo é o mesmo e o site ficou nove vezes menor.

| Tamanho | Antes | Depois |
| --- | ---: | ---: |
| Pasta do projeto | 8,31 GB, 28.564 arquivos | 2,39 GB, 7.508 arquivos |
| Arquivos versionados | 1.624 MB, 3.636 | 144 MB, 2.694 |
| Site (`dist`) | 351 MB | 39 MB |

**O que saiu do git** (recuperável no commit `3078b79`):

| Grupo | Arquivos | Tamanho |
| --- | ---: | ---: |
| Vídeos e imagens de referência e fotos de divulgação antigas (.inspo, .profs, .store) | 10 | 869,9 MB |
| Entregas dos carros já integrados (_to_import) | 280 | 85,6 MB |
| Músicas eurobeat que o jogo não toca (site) | 537 | 294,3 MB |
| Masters WAV dessas músicas | 5 | 167,7 MB |
| Pacotes .zip repetidos (a pasta extraída fica) | 4 | 8,1 MB |
| Gravações cruas de motor que ninguém toca | 8 | 8,2 MB |
| Jingles sem uso | 3 | 0,4 MB |
| Modelos e texturas das pistas antigas | 33 | 41,5 MB |
| Mapas do circuito C1 antigo | 2 | 0,6 MB |
| Logotipos das montadoras antigas e logo antigo | 38 | 3,5 MB |
| Código das pistas antigas, fora do jogo | 39 | 0,5 MB |
| Ferramentas que só faziam esses arquivos | 4 | < 0,1 MB |

- **Fora do git:** 3,6 GB de capturas, filmes, logs e perfis de Chrome dos testes, em `development/output`. Estes não voltam. A pasta `acceleracers-originals` ficou, porque tem a única cópia das entregas originais de cinco carros.
- **Vídeos de referência:** a cópia local do Git LFS (863 MB) saiu depois de conferida a do GitHub.
- **Como foi conferido:** o código morto saiu de um mapa de importações a partir de `src/main.ts`; os recursos, da busca de cada nome no código vivo, inclusive nomes montados. O cenário novo `site-check` percorreu menus, doze carros e oito pistas num servidor que imita o GitHub Pages: 0 arquivos ausentes.
- **Teste novo:** `tests/r423-clean.test.ts` falha se sobrar música que não toca, se um índice citar arquivo que não existe ou se um modelo de cenário não tiver quem o use.
- **Ficaram de propósito:** `.todo` (planos do projeto), `.prompts`, as fontes completas (para refazer os subconjuntos) e as gravações de origem.
- **Histórico:** o git ainda ocupa 2,06 GB, porque guarda as versões antigas. Encolher exige reescrever o histórico, o que não foi feito.

**Checagens:** `tsc` sem erros, `npm test` 593/593 (saíram os testes do código removido), build, 0 erros no console.

## R424 · Repositório público e GitHub Pages (2026-12-28)

**O jogo está publicado:** https://felipeaguiarcode.github.io/ht-accel/

- **Repositório público:** github.com/felipeAguiarCode/ht-accel. Antes de abrir, todo o histórico foi varrido atrás de chaves, senhas e arquivos de credencial: nada encontrado. Os e-mails dos autores dos commits ficam visíveis, como em todo repositório público.
- **Publicação:** `npm run build` e `npm run publish:pages`. O script põe só a pasta `dist` na branch `gh-pages`, sem mexer na branch atual.
- **Conferido no endereço público**, do título à corrida, nas oito pistas: 0 arquivos ausentes, 0 erros no console, cerca de 12 MB baixados. As corridas abrem em 5,5 a 20 s.

**Checagens:** as do R423, mais `site-check` no endereço público.

## R425 · Tudo gerado por código durante a corrida (2026-12-28)

**O que mudou:** durante a corrida, nada mais vem de terceiros. Os 26 sons gravados, as vinhetas, a voz do GO! e as músicas agora são gerados por código, numa thread própria. As trilhas são novas: Iron Boost e Redline Riot nas corridas, Night Garage nos menus.

**O que o jogo pede pela rede numa corrida** (medido nas oito pistas):

| Arquivo | Origem |
| --- | --- |
| Sons de motor dos carros e o índice deles | Nossos: saída dos sintetizadores de cada carro, gravada em arquivo |
| Foto da tela de carregamento e ícone da aba | Nossos: capturas do próprio jogo |
| Três fontes de letra (DSEG7 e Barlow Condensed) | De terceiros, licença livre OFL |

Antes eram também 26 sons de terceiros e um arquivo de música a cada 12 s.

**O que saiu do projeto:** 518 arquivos versionados, 56,7 MB: gravações e efeitos (30 MB), trechos de música, modelos e texturas externos, decodificador Draco, ferramentas e documentos que só serviam a eles. Tudo recuperável no commit `27d2732`. Créditos, licenças, manifesto e índices refeitos.

| Medida | Antes | Agora |
| --- | ---: | ---: |
| Som na memória, na corrida | 42,2 MB | 33,7 MB |
| Som na memória, nos menus depois da corrida | 66 a 74 MB | 44 a 47 MB |
| FPS médio (corridas alternadas de 30 s) | 57,3 | 57,2 |
| Site publicado | 39 MB | 23 MB |

- **Som conferido por medição e espectrograma, não de ouvido:** emendas da música com 137 dB de relação sinal-ruído; volumes de −11,4, −11,3 e −12,4 LUFS.
- **Continua de terceiros:** as fontes de letra e as bibliotecas Three.js e Rapier.
- **Travada de carregamento, já existente:** com o cache da placa de vídeo vazio, a primeira corrida às vezes fica de 15 a 30 s na tela de carregamento, compilando shaders. Acontece igual na versão anterior.
- **Editor de pistas:** a limpeza do R423 tinha tirado uma função que só ele usa; voltou, com um teste que monta o editor.
- **Testes novos:** `tests/r425-procedural.test.ts`. **Nota técnica:** `.docs/technical/runtime-synthesis.md`.

**Checagens:** `tsc` sem erros, `npm test` 596/596, build, menus, doze carros e oito pistas no headless com 0 arquivos ausentes e 0 erros no console.

## R426 · Partículas na placa de vídeo, próprias de cada pista (2026-12-28)

**O que mudou:** cada pista tem algo próprio no ar, que passa pelo carro com a velocidade, contorna a carroceria e gira na esteira dela.

| Pista | No ar |
| --- | --- |
| Forja Solar | Fagulhas douradas e poeira ao sol |
| Reino do Vulcão | Brasas caindo e cinza |
| Reino da Selva | Folhas e pólen |
| Reino das Nuvens | Confete, cristais e fiapos de nuvem |
| Reino do Gelo | Neve no alto; brasas e cinza na garganta de lava |
| Anel do Âmbar | Folhas cor de âmbar e poeira dourada |
| Pico Cobalto | Cristais azuis e neve leve |
| Volta da Caldera | Cinza densa e brasas subindo |

- **Na placa de vídeo:** 3.200 partículas (1.100 na qualidade leve) numa só chamada de desenho. O shader calcula cada uma pelo número dela e pelo tempo; nada é enviado nem guardado por partícula.
- **Por código:** forma, cor e movimento saem do shader, sem imagem nem arquivo.
- **FPS:** 57,2 com e 57,1 sem no Reino do Gelo; 57,2 nas duas no Reino do Vulcão.
- **Saiu:** o sistema antigo de pétalas, movido na CPU, que nenhuma pista usava.
- **Arquivos:** `src/render/airParticles.ts`, `src/renderer.ts`. **Testes:** `tests/r426-air-particles.test.ts`. **Fotos:** cenário `air-particles`. **Nota técnica:** `.docs/technical/gpu-particles.md`.

**Checagens:** `tsc` sem erros, `npm test` 596/596, build, oito pistas no headless com 0 erros no console.

## R427 · Loopings que se percorrem (2026-12-28)

**O que mudou:** as oito pistas foram revistas, e quatro ganharam loopings de verdade. A pista sobe 42 m, vira de cabeça para baixo e desce ao lado da própria entrada.

| Pista | Looping | Ponte quebrada | Por quê |
| --- | --- | --- | --- |
| Forja Solar | 1 (7.330 m) | 2 (2.100 e 11.713 m) | Retas longas e quase planas |
| Reino do Vulcão | — | 1 (9.715 m) | As retas compridas caem 14% |
| Reino da Selva | 1 (11.900 m) | 1 (9.650 m) | Lagoa aberta no fim |
| Reino das Nuvens | 2 (3.860 e 11.503 m) | 1 (7.013 m) | Pista suspensa, céu livre |
| Reino do Gelo | — | 1 (3.100 m) | Retas em descida de 9 a 16%, dentro do cânion |
| Anel do Âmbar | — | — | 69% da volta é curva; a maior reta tem 112 m |
| Pico Cobalto | — | 1 (1.190 m) | Uma só reta longa, de 408 m |
| Volta da Caldera | 1 por volta (800 m) | — | Reta de 504 m quase plana |

- **Carro colado:** as quatro rodas ficam a menos de 3 cm da superfície, em três faixas, a volta inteira.
- **Rápido completa:** a 300 km/h, os doze carros passam pelo topo a cerca de 237 km/h e saem a cerca de 310.
- **Devagar volta:** a 90, 140 e 170 km/h o carro perde força na subida, para, desce de ré pela entrada e completa na segunda tentativa. No navegador, a 120 km/h, foram de 12,3 a 15,2 s até sair do outro lado.
- **Aviso:** `LOOP 210+` no HUD e num pórtico antes da entrada; verde com velocidade, vermelho sem.
- **Rivais:** quatro por pista, da largada ao fim: nenhum voltou de ré, bateu ou precisou ser recolocado.
- **Rivais e quem desce de ré:** no site publicado, um rival acertava o carro que voltava e derrubava também a segunda tentativa: a volta passava de 12 para até 22 s. Agora quem desce de ré, ou toma o impulso, não é atingido por ninguém.
- **Defeitos achados e corrigidos na vistoria:** escoras que atravessavam a pista de saída e um degrau de 25 cm na borda, na boca do looping da Volta da Caldera.
- **Arquivos:** `src/stunts.ts`, `src/physics/loop.ts`, `src/render/loopView.ts`, `src/procedural/orangeTrack/loops.ts`. **Nota técnica:** `.docs/technical/unrolled-loops.md`.

## R428 · Pontes quebradas (2026-12-28)

**O que mudou:** seis pistas ganharam sete pontes quebradas. A pista termina numa ponta curvada para cima, some por 86 m e recomeça do outro lado, com lajes partidas, vergalhões tortos e cabos soltos.

| Pista, chegando a 290 km/h e acelerando | Altura | Da ponta ao pouso |
| --- | ---: | ---: |
| Forja Solar | 12,8 e 13,7 m | 241 e 252 m |
| Reino do Vulcão | 14,3 m | 272 m |
| Reino da Selva | 13,9 m | 247 m |
| Reino das Nuvens | 13,7 m | 253 m |
| Reino do Gelo | 14,0 m | 242 m |
| Pico Cobalto | 10,9 m | 188 m |

- **Maior que os saltos de antes:** a 290 km/h, mais de 30% mais alto e 15% mais longo que a ponte inteira na mesma reta.
- **Devagar demais:** o carro cai cerca de 16 m no vão e volta à pista do outro lado, a 95 km/h, em cerca de 3,5 s. Nunca fica preso.
- **Aviso:** `JUMP 200+` no HUD e num pórtico; a faixa listrada do outro lado marca o pouso.
- **Reino do Vulcão:** o terreno se abre num abismo com lava no fundo.
- **Arquivos:** `src/trackPieces.ts`, `src/physics/air.ts`, `src/procedural/orangeTrack/brokenBridge.ts`, `src/procedural/massif.ts`, `src/world/reinoVulcao.ts`.

**Checagens (R427 e R428):** `tsc` sem erros, `npm test` 608/608 e build. Varredura das oito pistas com 70.498 sondas e nenhum achado, cada looping sondado por inteiro. Headless com 0 erros no console em fotos, filmes, pausa no meio do looping, câmera de trás, câmera afastada e capô. FPS igual ao da versão publicada: 57,3 contra 57,0 na Forja Solar e 57,2 nas duas no Reino das Nuvens; 57,3 a 57,5 dentro do looping e sobre os vãos.
