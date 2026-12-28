# Spec 10 · Pistas, cenários, cursos e objetivos

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R049 · 2026-12-02 20:53 · ✅ Feito

> quero um leque de varidade maior de objetivos do que pode aparecer em cada checkpoint como por exemplo 'x tempo' em um 'y angulo', x pontuação, faça tal coisa x vezes

**Como ficou:** Objetivos variados por checkpoint (tempo em ângulo, pontuação, repetições). `src/stages.ts`.

## R066 · 2026-12-02 21:51 · ✅ Feito

> quero que sempre tenha 5 trechos e um pouco mais de tempo por fases, além disso os courses selects devem ser separados por dificuldade, como quantidade e direção de trafego

**Como ficou:** Sempre 5 trechos, mais tempo, cursos por dificuldade e tráfego. `src/courses.ts`.

## R071 · 2026-12-02 22:22 · ✅ Feito

> Baixe mais opções de cenários e construa novos ambientes , encontre assets e construa novas pistas para termos uma variedade de ambientes

**Como ficou:** Três circuitos: costa italiana, serra japonesa à noite e Miami. `src/circuits.ts`.

## R074 · 2026-12-02 22:27 · ✅ Feito

> Baixe o carro clássico de inicial D também ,
> Além também de ter pistas ao estilo inicial D que é uma pista feita com foco em drift aonde estamos descendo montanhas irregulares

**Como ficou:** AE86 e descida de serra estilo Initial D.

## R078 · 2026-12-02 22:36 · ✅ Feito

> Tenha fases com 0 tráfego

**Como ficou:** Cursos sem tráfego.

## R086 · 2026-12-02 23:02 · ✅ Feito

> Rotas focadas em Drift puramente descendo a montanha não tem tráfego

**Como ficou:** Descidas de drift sem tráfego.

## R141 · 2026-12-03 06:57 · ✅ Feito

> Hoje as placas de setas nos guardrails estão todas invertidas em todas as pistas, arrume elas

**Critérios de aceite:**
- [x] As placas de seta (chevrons) nos guardrails apontam para o lado da curva em todas as pistas.
- [x] Teste automático que confere o sentido das setas pela curvatura.

**Como ficou:** As setas dos chevrons apontam para dentro da curva e ficam do lado de fora em todas as pistas (`getChevronMatrix` em `src/world/common.ts`), com teste em todos os circuitos (`tests/chevrons.test.ts`).

## R188 · 2026-12-04 02:00 · ✅ Feito

> Em Shirakaba Forest, quando entro nela, tem um trecho que tem uma árvore no caminho; isso fica bugado na hora de ver aonde estou entrando

**Critérios de aceite:**
- [x] Nenhuma árvore ou objeto do cenário de Shirakaba Forest fica sobre a pista ou na frente da câmera na entrada das curvas; as árvores que caíam sobre outro trecho da estrada (curvas que passam perto umas das outras) saem, e isso vale para todos os circuitos.

**Como ficou:** A árvore no caminho da Shirakaba Forest vinha do campo de distância grosso (20 m) usado para os pinheiros da serra: 101 pinheiros ficavam sobre a pista, inclusive na boca do Shirakaba Tunnel. Agora há uma grade de segmentos com a distância exata até o eixo de toda a estrada (`src/world/clearance.ts`). Os pinheiros respeitam a largura da pista mais copa e folga, não ficam sobre outro trecho nem perto ou dentro dos túneis (`forestPines` em `src/world/touge.ts`). Em todos os circuitos, um modelo de cenário cuja base alcance o asfalto é descartado (`blocksRoad` em `src/world/common.ts` e `loadScenery` em `src/world.ts`). Testes em `tests/clearance.test.ts`. No navegador, de 4.180 a 4.520 m na serra não há árvore na pista. (R244: as árvores, o capim e as peças novas da serra passam pelo mesmo filtro da pista, e um teste garante que nenhuma placa, poste ou espelho fica sobre o asfalto.)

## R192 · 2026-12-04 03:00 · ✅ Feito

> Um novo tipo de circuito, puramente linha reta, focado em aceleração, com 5 estágios com variações, numa cidade noturna top com prédios iluminados, uma highway bem grande para pilotagem. Variações: zero tráfego, pouco tráfego, pouco tráfego na contramão, muito tráfego e muito tráfego na contramão

**Critérios de aceite:**
- [x] Um circuito novo de aceleração: uma highway larga, toda em linha reta, cortando uma cidade à noite com prédios iluminados (janelas acesas, letreiros, postes), com 5 estágios que mudam o cenário ao longo da reta.
- [x] Ele tem 5 percursos (variações) no COURSE SELECT: sem tráfego, pouco tráfego, pouco tráfego na contramão (o jogador anda contra o fluxo), muito tráfego e muito tráfego na contramão.
- [x] O circuito aparece no CIRCUIT SELECT com mapa, dados e a mesma navegação dos outros; o jogo inteiro (tempo, checkpoints, resultado, recordes) funciona nele.

**Como ficou:** Circuito novo NEON HIGHWAY (`src/circuits.ts` e `src/world/highway.ts`): 11 km de reta pura, 6 faixas e 5 trechos (Akari Gate, Glass Canyon, Harbor Span, Neon Elevated, Final Mile). A cidade é noturna, com arranha-céus acesos, outdoors e letreiros, passarelas, pórticos, ponte estaiada, elevado de neon, Canyon Cover e Akari Underpass. São 5 variações: OPEN ROAD (zero), LATE NIGHT (pouco), WRONG WAY (pouco, todos na contramão), RUSH HOUR (muito) e WRONG WAY RUSH (muito, todos na contramão). A contramão usa `TrafficConfig.wrongWay`, e os relógios foram calibrados na simulação. Só desafios de velocidade e câmbio (`STRAIGHT_CHALLENGES`); sem ultrapassagem na contramão. O CIRCUIT SELECT e o COURSE SELECT mostram o mapa reto e o diagrama de 6 faixas. Testes em `tests/circuits.test.ts`. Conferido no navegador: largada, ponte, elevado, túnel e chegada.

## R195 · 2026-12-04 05:00 · ✅ Feito

> As luzes dos prédios da Neon Highway estão explodindo muito; deixar menos estouradas

**Critérios de aceite:**
- [x] As janelas, letreiros e faixas de LED dos prédios da Neon Highway não estouram em branco nem fazem halos enormes de bloom.
- [x] A cidade continua acesa e colorida, só com o brilho mais contido.

**Como ficou:** As luzes dos prédios da Neon Highway ficaram menos estouradas (`HIGHWAY_LIGHT` em `src/world/highway.ts`). As janelas ficaram mais suaves (glow 0,4/0,44/0,85 em vez de 0,62/0,7/1,5) e com intensidade variada (`uVary`, novo e opcional em `buildingMaterial` de `src/world/miami.ts`, 0 por padrão). Os neons de LED baixaram de ×2,2 para ×1,45, e letreiros, outdoors, a placa do pedágio, as luzes da cobertura, o rail e o under-glow também baixaram. Conferido nas capturas antes e depois: sem quadrados creme estourados e sem manchas de bloom; a cidade segue acesa e colorida.

## R198 · 2026-12-04 05:00 · ✅ Feito

> A Neon Highway está muito escura: deixar mais iluminada, não só com poucos pontos de luz; a luz de vários prédios bate na pista, então dá para ver mais coisa

**Critérios de aceite:**
- [x] A pista, os acostamentos e os prédios da Neon Highway ficam bem mais visíveis à noite: luz ambiente da cidade, luz dos prédios e dos letreiros batendo no asfalto e nas fachadas.
- [x] Não fica só com poças isoladas de luz: a cena inteira tem um preenchimento de luz urbana.
- [x] Os outros circuitos não mudam.

**Como ficou:** A Neon Highway ficou bem mais iluminada, com a luz da cidade enchendo a cena. O tema ganhou `cityLight` (`CityLight` em `src/world/common.ts`), aplicado pelo renderer à noite: hemisfério +1,7 com tom lilás, ambiente +0,32 e névoa de cidade mais acesa (`applyAtmosphere` em `src/renderer.ts`). As fachadas ficaram mais claras à noite, as poças dos postes subiram para 0,62 e o asfalto ganhou reflexos coloridos dos prédios e letreiros: poças aditivas nas bordas, na cor dos neons ou das janelas, e mais fracas e largas nas faixas do meio (`city-spill`, nem sobre o porto nem nos túneis). Os outros circuitos não mudam. Conferido nas capturas: pista, acostamentos e prédios visíveis, não só os pontos de luz.

## R244 · 2026-12-04 05:10 · ✅ Feito

> Refinar todos os percursos do downhill (TSUKIMI TOUGE), baixando novos assets se precisar.

**Critérios de aceite:**
- [x] Os cinco percursos do downhill ganham identidade própria de serra: nomes, textos e etiquetas certos para uma descida sem trânsito, de mão dupla e em quatro trechos (nada de "faixas cheias", "trânsito" ou "cinco trechos"), e o relógio de cada um ajustado à descida.
- [x] Os quatro trechos da descida (cume, grampos, floresta de bétulas e lago) ficam visualmente refinados e diferentes entre si, com elementos de estrada de montanha japonesa: muros de contenção e cortes de rocha mais convincentes, delineadores, espelhos de curva, placas de curva e de limite, sarjetas, redes e telas de proteção, árvores do tipo certo em cada trecho (bétulas brancas na floresta), margem do lago, iluminação nos grampos.
- [x] Assets novos, se precisar, só com licença CC0, CC BY 3.0 ou CC BY 4.0, baixados com segurança e creditados em docs/credits.md, LICENSES.md e dist/assets/CREDITS.txt.
- [x] Nada fica sobre a pista nem no caminho do carro (testado), e o desempenho continua bom.
- [x] O CHALLENGE (regras), os outros circuitos e a física ficam iguais.

**Como ficou:** Percursos (`TOUGE_COURSES` em `src/circuits.ts`): a serra não tem trânsito, então cada nível é uma descida com relógio próprio, com SENTIDO DESCIDA e trânsito ZERO no menu e textos sem trânsito nem "cinco trechos":
- MOONLIGHT PRACTICE 月夜の練習走行: 98 s de início e 86 s de bônus;
- FIRST DESCENT はじめての下り: 85 s e 74 s;
- TOUGE ATTACK 峠アタック: 80 s e 68 s;
- NIGHT DOWNHILL 夜のダウンヒル: 74 s e 63 s;
- GENKAI DOWNHILL 限界ダウンヒル: 69 s e 58 s.
Os tempos já incluem a escala da serra.
Trechos (`src/world/touge.ts`, texturas originais desenhadas em canvas em `src/world/tougeArt.ts`). Uma única função de altura da beira (`roadsideRise`) serve às faces e aos objetos, então tudo pisa no chão. Cada trecho tem a sua face de contenção:
- **cume:** concreto projetado com drenos, susuki, placa de 40 km/h, estacionamento com vagas e o marco de madeira 月見峠;
- **Hairpin Alley:** cortes altos com grade de concreto e musgo, e placa azul ヘアピン numerada de 1/5 a 5/5 sob o aviso de cada grampo;
- **Shirakaba Forest:** tela sobre a rocha, bétulas brancas e placas de veado;
- **Mizuumi Finish:** muro de pedra baixo, bordos, vila, taboas e capim na margem, píer com barcos.
Em toda a descida:
- sarjeta;
- espelho de curva convexo, virado para o piloto, e holofote em cada curva fechada;
- marcas de pneu nas curvas fechadas;
- postes de neve com seta no lado do vale;
- placas de pedras;
- terraços planos nos santuários.
Assets novos via Poly Pizza, creditados em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt`, nas notas de `source-assets/environment/` e na tela de créditos:
- CC0 de Quaternius: Birch Tree, Autumn Tree, Dock Long, Boat, Tall Grass e Grass Wispy;
- CC BY 3.0: Cattail, de Poly by Google.
O tema ajusta as cores na carga (`modelTints`: casca da bétula quase branca, outono mais vermelho).
Corrigida uma tela toda azul-clara no lago e em 4.800 m. Era um NaN espalhado pelo bloom, com duas origens: colunas achatadas da parede com normal nula, e a taboa, que vem sem normais. O carregador agora calcula as normais que faltam e aponta para cima qualquer normal nula (`sanitizeNormals` em `src/world.ts`).
Testado em `tests/touge.test.ts`, com 272 testes passando: nomes e relógios; um visual por trecho; o corte e a queda; nada de placa, poste, espelho, seta ou refletor sobre o asfalto; os modelos novos sobrevivem ao filtro da pista e pisam no chão. No navegador headless e sem som, os 29 pontos da descida foram fotografados, sem erros no console. O desempenho fica no máximo em cerca de 70 mil triângulos de bétulas por trecho de 300 m, no grupo de detalhe. CHALLENGE, física e outros circuitos ficaram iguais.

## R268 · 2026-12-04 16:00 · ✅ Feito

> Crie uma nova pista por completo: uma downhill de montanha com a pista bem acidentada, usando a imagem em anexo (mapa de uma descida de serra com 4 trechos, checkpoints e START/GOAL, 7.552 m) como referência para as curvas. Devem ter árvores de cerejeira e pétalas flutuando. Essa deve ser uma pista descendo a montanha.

**Critérios de aceite:**
- [x] Um circuito novo e completo no CIRCUIT SELECT, com nome, kanji, cartão, banners, trechos, os cinco percursos e o relógio próprios, todos originais, sem nomes, lugares nem marcas de outras obras.
- [x] Descida de montanha do cume até a base, com cerca de 7,5 km em quatro trechos e checkpoints entre eles. A pista é estreita, de mão dupla, e bem acidentada: ladeiras íngremes, lombadas, quedas, cristas e mudanças bruscas de inclinação.
- [x] As curvas seguem o ritmo da imagem de referência: curvas rápidas e um grampo no 1º trecho, um complexo de grampos no 2º, grampos seguidos em ziguezague no 3º e curvas encadeadas no 4º. O traçado é original, sem copiar a pista de nenhum jogo.
- [x] Cerejeiras em flor ao longo da descida e nas encostas, e pétalas cor-de-rosa flutuando e caindo no ar em volta do carro e da câmera. O cenário de montanha tem encostas, rochas, guard rails e vista do vale.
- [x] Funciona no CHALLENGE e nos duelos (SP BATTLE e RACE BATTLE), com física, IA, HUD, minimapa, capa e prévia de percurso. Os outros circuitos não mudam.
- [x] Testado (traçado, inclinação, trechos, percursos e cenário) e conferido no navegador headless e sem som; README, docs e specs atualizados.

**Como ficou:** Pista nova e completa: **HANAFUBUKI TOUGE** (花吹雪峠ダウンヒル), uma descida de montanha entre cerejeiras, à noite. Tem 7,55 km em quatro trechos com checkpoints: Kasumi Ridge, Tsuzura Switchbacks, Yozakura Sweep e Hanami Valley. O traçado segue o ritmo do mapa de referência, com nomes e lugares originais:
- curvas em S na cumeeira;
- cinco grampos em ziguezague (R 42–48 m) no 2º trecho;
- o laço longo, a sequência ondulada e o grampo duplo no 3º;
- a última encosta com o laço no pé da montanha;
- dois túneis (Kasumi e Sakurazaka), pela regra de todo circuito.
É muito acidentada: 453 m de descida, rampas de até 16%, 14 lombadas e quedas, 7 cristas cegas e trechos que voltam a subir (`src/circuits.ts`).
O cenário fica em `src/world/sakura.ts`:
- montanha com manchas cor-de-rosa de bosques de cerejeira;
- paredões de rocha irregular, mais altos nos grampos;
- cerejeiras em flor por toda a descida, fechando um túnel de copas iluminadas no Yozakura;
- linhas de lanternas de papel que brilham à noite;
- placas e placas numeradas dos grampos, holofotes, marcas de pneu, santuários;
- o pagode num terraço no vale, a vila, o rio e as luzes da cidade.
Pétalas caem e giram no ar em volta da câmera e brilham no farol (`src/render/petals.ts`), e ficam acumuladas na beira da pista. Os cinco percursos são próprios (PETAL PRACTICE, FIRST BLOSSOM, SAKURA ATTACK, YOZAKURA DOWNHILL e HANAFUBUKI LIMIT), sem trânsito, com o relógio calibrado pelas folgas da Tsukimi Touge.
Funciona no CHALLENGE e nos duelos: a IA desce a 155–158 km/h de média, sem bater. Também no minimapa, no cartão do CIRCUIT SELECT e na prévia. Os outros circuitos não mudaram. Testado em `tests/sakura.test.ts` (8 testes) e no navegador headless e sem som (volta por 20 pontos, SP BATTLE, RIVAL SELECT, pagode). README, docs e specs atualizados.

## R269 · 2026-12-04 16:00 · ✅ Feito

> Baixe assets do que precisar para implementar essa nova pista.

**Critérios de aceite:**
- [x] Os assets da pista nova (por exemplo, modelos de cerejeira, texturas de pétala, casca, rocha, grama ou céu) são baixados de fontes com licença CC0, CC BY 3.0 ou CC BY 4.0.
- [x] Cada download fica numa pasta própria e não é executado; os arquivos são otimizados para o jogo.
- [x] Todos ficam creditados em docs/credits.md, LICENSES.md, dist/assets/CREDITS.txt e nos créditos do jogo.

**Como ficou:** Assets baixados de Poly Pizza, cada um numa pasta própria e lidos só como dados:
- quatro variações da “Twisted Tree” de Quaternius (CC0), que viraram as cerejeiras;
- a lanterna “red lantern” de Sophie Kim (CC BY 3.0);
- o “Pagoda” de Poly by Google (CC BY 3.0).
Foram otimizados com glTF Transform. As folhas viraram flor rosa com recorte por alfa, as duas faces e um leve brilho à noite; a casca perdeu o mapa de normais e foi simplificada; as texturas ficaram menores. Cada árvore caiu de cerca de 3 MB para 300 KB, e o pagode de 1,7 MB para 190 KB.
Os arquivos estão em `dist/assets/environment/sakura_*.glb`. As cerejeiras inclinadas são presas pelo tronco (`modelAnchors` no tema). Créditos em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt` e na tela de créditos do jogo; notas de licença em `source-assets/environment/`.

## R273 · 2026-12-04 19:00 · ✅ Feito

> Na pista nova (Hanafubuki Touge), procure modelos variados de árvores. Se são árvores de cerejeira, devem cair delas pequenas pétalas, esvoaçando.

**Critérios de aceite:**
- [x] A pista das cerejeiras usa mais modelos de árvore, variados (outras cerejeiras e outras espécies), baixados de fontes CC0, CC BY 3.0 ou CC BY 4.0, otimizados e creditados em docs/credits.md, LICENSES.md, dist/assets/CREDITS.txt e nos créditos do jogo.
- [x] Das copas das cerejeiras perto da pista caem pequenas pétalas que esvoaçam no vento até o chão, além das que já flutuam no ar.
- [x] Testado e conferido no navegador headless e sem som; README, docs e specs atualizados.

**Como ficou:** Árvores variadas na Hanafubuki Touge (`src/world/sakura.ts`). Os assets são todos CC0, de Quaternius, via Poly Pizza, convertidos para o jogo:
- duas cerejeiras novas (“Tree”, uma redonda e uma alta), somando **seis formatos** misturados nas fileiras, cada um com 10–25% delas;
- **cerejeiras-choronas** (shidarezakura) no terraço da largada, dos dois lados de cada santuário, em volta do pagode e em cerca de 8% da fileira da beira na cumeeira e no vale. O “Willow” manteve o tronco e os galhos, a copa virou um miolo rosa e dela pendem 64 fios de flor e 30 cachos (cartões com textura de flores desenhada para o jogo);
- **bordos japoneses vermelhos** (“Maple Trees”, dois dos cinco) na segunda fileira, fora do Yozakura;
- **cedros altos** (“Pine”, 12–20 m) com os pinheiros nos grampos e no alto da encosta.
**Pétalas caindo das copas:** o carregador registra a copa de cada cerejeira que ficou na pista (`canopies` do tema, `Chunk.canopies`, `RaceWorld.canopies`). Cada copa perto da câmera solta algumas pétalas por segundo de algum ponto dela, mais nas rajadas. Elas descem esvoaçando, balançando e girando com a mesma brisa das pétalas do ar, e pousam no asfalto quando o vento as leva sobre a pista, ou ao pé da árvore. Ficam ali um instante e somem (`src/render/petalShed.ts`, até 640 ao mesmo tempo). A nuvem de pétalas no ar fica mais rala onde há poucas cerejeiras. Créditos em `docs/credits.md`, `dist/assets/CREDITS.txt`, nas notas de `source-assets/environment/` e na tela de créditos. Testado em `tests/sakura.test.ts` (variedade, alturas, onde cada árvore fica, quais soltam pétalas, a queda, o pouso e a saída das pétalas) e no navegador headless e sem som (santuários, grampos, vale; cerca de 300 pétalas caindo das copas). README e `docs/environment-assets.md` atualizados.

## R274 · 2026-12-04 19:00 · ✅ Feito

> Em alguns trechos da pista das cerejeiras devem ter pétalas no chão que reagem à velocidade dos carros passando.

**Critérios de aceite:**
- [x] Em alguns trechos da Hanafubuki Touge há pétalas caídas sobre o asfalto e a beira da pista.
- [x] Quando um carro (o jogador ou o rival) passa, as pétalas levantam com força proporcional à velocidade (mais no drift), giram no ar e voltam a pousar.
- [x] Testado e conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** Pétalas no chão que reagem aos carros (`src/render/petalCarpet.ts`). Onde elas ficam (`sakuraPetalCarpet` em `src/world/sakura.ts`):
- o Yozakura inteiro, como um tapete;
- faixas de 60 a 150 m na cumeeira e no vale, uma a cada 320–380 m;
- algumas ralas nos grampos;
- nenhuma nos túneis.
São até 2.400 pétalas deitadas no asfalto numa janela de 30 m atrás a 150 m à frente do carro; as que ficam para trás voltam como o próximo trecho, mais juntas na beira da pista. Um carro que passa por cima (o seu e o do rival) as levanta conforme a velocidade: a 60 km/h, umas 20 em meio segundo, até 0,5 m; a 200 km/h, cerca de 76, até 1,8 m, mais longe e mais para os lados; no drift, mais ainda (até 2,5 m). Elas seguem o vácuo do carro por um instante, giram, descem esvoaçando, voltam a pousar e podem ser levantadas de novo. No escuro ficam rosadas e acendem no farol. Testado em `tests/sakura.test.ts` (onde ficam, a reciclagem, a reação por velocidade e drift, o pouso) e no navegador headless e sem som: cerca de 1.700 pétalas deitadas no Yozakura, cerca de 100 no ar atrás do carro a 150–180 km/h e cerca de 200 com o rival na frente num SP BATTLE. Console sem erros. README e `docs/environment-assets.md` atualizados.

## R275 · 2026-12-04 19:00 · ✅ Feito

> A pista das cerejeiras deve caber pelo menos 2 carros lado a lado e ter espaço para quando houver a versão dela com trânsito.

**Critérios de aceite:**
- [x] A pista da Hanafubuki Touge fica mais larga: cabem pelo menos dois carros lado a lado com folga em cada sentido (quatro faixas), com espaço para uma futura versão com trânsito.
- [x] A IA, o duelo, os paredões, os guard rails, as lanternas e o cenário se ajustam à nova largura, sem nada sobre o asfalto.
- [x] Testado e conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** A Hanafubuki Touge ficou larga: **quatro faixas, duas em cada sentido** (`SAKURA_LANES = [-5,25, -1,75, 1,75, 5,25]`, 14,4 m de asfalto, rail a 8,5 m). Cabem dois carros lado a lado em qualquer sentido, e a pista já está pronta para uma versão com trânsito (as faixas estão no circuito; os percursos atuais seguem sem trânsito). Testado em `tests/sakura.test.ts` (quatro faixas, duas por sentido, espaçamento ≥ 3,4 m, faixas externas ≥ 1,6 m dentro da borda). O duelo da IA na pista larga continua sem NaN e quase sem tocar no rail.

## R276 · 2026-12-04 19:00 · ✅ Feito

> Os trechos da pista nova (Hanafubuki Touge) devem ser maiores, ainda mais pensando que são para drift.

**Critérios de aceite:**
- [x] Cada um dos quatro trechos da Hanafubuki Touge fica mais longo (cerca de 3 km ou mais), mantendo o ritmo das curvas da referência, com curvas longas para o drift.
- [x] Elevação, túneis, cenário, percursos e relógio são recalibrados para o novo comprimento.
- [x] Testado e conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** Trechos bem maiores, pensando no drift: **12,9 km** em quatro trechos de 3,0, 3,3, 3,2 e 3,4 km (antes, 7,55 km). O traçado novo não cruza a si mesmo (nenhuma passagem a menos de 70 m) e mantém o ritmo da referência:
- S na cumeeira com um grampo de R 54 m no fim;
- cinco grampos em ziguezague (R 46–50 m);
- o laço longo e o grampo duplo no Yozakura;
- o laço no pé da montanha.
É ainda mais acidentada: 616 m de descida, rampas de −14,3% a +4,9%, 27 lombadas e 18 cristas. Os túneis foram movidos (Kasumi em 5.420–5.780 m e Sakurazaka em 11.560–11.920 m), assim como os santuários e as lanternas. Os relógios foram recalibrados por uma volta de envelope de cerca de 311 s: o tempo inicial vai de 143 a 100 s e o bônus de 131 a 88 s. Testado em `tests/sakura.test.ts`, `tests/circuits.test.ts` e `tests/speed-effects.test.ts`. README atualizado.

## R277 · 2026-12-04 19:00 · 📌 Regra permanente

> As próximas pistas também devem ter trechos maiores, pensando no drift.

**Critérios de aceite:**
- [x] Toda pista nova tem trechos longos (cerca de 3 km ou mais cada), com curvas pensadas para o drift.

**Como ficou:** As próximas pistas também têm trechos maiores, pensando no drift: cada trecho com cerca de 3 km ou mais.

## R281 · 2026-12-04 22:00 · ✅ Feito

> Refine as primeiras pistas, melhorando elas com refinamento nas pistas, use os objetos que você já baixou. Não use coisas reativas na pista igual na pista das cerejeiras (Hanafubuki); aquilo é exclusivo daquela pista.

**Critérios de aceite:**
- [x] As primeiras pistas da lista (COSTA ROSSA e TSUKIMI TOUGE) ganham um refinamento visual da beira da pista e do cenário: mais variedade e detalhe, objetos bem assentados no terreno e coerentes com cada trecho, sem buracos vazios nem repetição evidente.
- [x] Só objetos que já foram baixados (os kits CC0 da Kenney e da Quaternius e os modelos CC0/CC BY do Poly Pizza já no projeto ou já baixados), convertidos para o jogo quando preciso, com créditos e notas de licença atualizados.
- [x] Nada reativo como na Hanafubuki: sem pétalas no ar, caindo das copas ou no chão levantadas pelos carros, e sem cerejeiras; isso continua exclusivo da pista das cerejeiras.
- [x] O traçado, as faixas, os relógios, o trânsito e a dirigibilidade não mudam; as pistas continuam à noite, sem objetos na pista ou nos túneis, e o desempenho continua parecido.
- [x] Conferido no navegador headless e sem som (vários pontos de cada pista, antes e depois); testes, README, docs/environment-assets.md e specs atualizados.

**Como ficou:** "Primeiras pistas" = as duas primeiras da lista de circuitos, **COSTA ROSSA** e **TSUKIMI TOUGE**. O refinamento usa só modelos já baixados (Poly Pizza CC BY 3.0, KayKit, Kenney e Quaternius CC0), convertidos por `gltf-tools/r281-opt.mjs` em onze arquivos novos. Nada reage à passagem dos carros: pétalas e cerejeiras continuam exclusivas da Hanafubuki. **Costa Rossa** (`src/world/coast.ts`, reescrito): ciprestes italianos em fila, em pares e em grupos nas colinas; palmeiras-rainha na orla; vilas mediterrâneas de telhado de terracota; vilarejos (borghi) de sobrados coloridos em terraços e a cidade do Capo Rosso, com janelas acesas à noite; muro de pedra seca, buganvílias e agaves; dois mirantes com recuo e barreiras de concreto; barcos de pesca ancorados em três baías (a margem nunca aparece da estrada, então eles ficam a 120–140 m, onde a água aparece); pedras pequenas nas falésias sem tapar a vista; marcos de quilômetro. Todo objeto fica no chão desenhado (`coastGround`). **Tsukimi Touge** (`src/world/touge.ts`): cedros altos no cume e nos grampos, samambaias nas bordas e no alto dos cortes, janelas acesas na vila e uma pequena estação de trem no lago depois do túnel Kohan, num terraço plano próprio, com as placas verdes acesas e um poste. As janelas acesas usam uma máscara gerada na carga (`modelGlow`, `src/world.ts`), e a variante de cada prédio é estável. Traçado, faixas, relógios, trânsito e dirigibilidade não mudaram. Conferido no navegador headless e sem som, antes e depois, em vários pontos das duas pistas: console sem erros, FPS parecido com a base. Testes em `tests/track-refine.test.ts` (4). Créditos e notas de licença atualizados (`docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt`, tela de créditos, `source-assets/environment/*.license.txt`, novo `kaykit-city-builder-bits.license.txt`), assim como `docs/environment-assets.md`, o README e `docs/verification.md`.

## R283 · 2026-12-04 22:00 · ✅ Feito

> Refine os céus nas fases; se for preciso, baixe mais assets.

**Critérios de aceite:**
- [x] O céu noturno de todas as pistas (Costa Rossa, Tsukimi Touge, Hanafubuki Touge, Midnight Miami e Neon Highway) fica mais rico e bonito: gradiente, estrelas, lua, nuvens e brilho no horizonte com mais detalhe e variação.
- [x] Cada pista ganha um céu com caráter próprio, coerente com o lugar (mar, serra, cerejeiras, cidade), e ele pode variar entre os trechos.
- [x] Se precisar, baixar texturas ou outros assets com licença livre (CC0, CC BY 3.0 ou CC BY 4.0), com créditos e notas de licença; o que for gerado por código continua original.
- [x] Tudo continua à noite, sem perder desempenho perceptível e sem atrapalhar a leitura da pista e do HUD.
- [x] Conferido no navegador headless e sem som em vários pontos de cada pista; testes, README, créditos e specs atualizados.

**Como ficou:** Cada circuito tem agora **seu próprio céu noturno**, e ele muda de trecho para trecho, com uma troca gradual de 700 m em volta de cada divisa. O céu tem: degradê de horizonte, meio e zênite; brilho no horizonte; poluição luminosa nas cidades; duas camadas de estrelas, mais densas na Via Láctea; a Via Láctea; a Lua com textura (mares e crateras), halo, coroa e névoa; nuvens que andam com o vento, iluminadas pela Lua e, nas cidades, por baixo; névoa no horizonte; e relâmpagos distantes em Miami. Foram baixadas duas texturas do **Solar System Scope** (INOVE, baseadas em dados da NASA, CC BY 4.0), adaptadas para `assets/sky/`: a face visível da Lua num disco e o brilho difuso da Via Láctea, sem as estrelas pontuais. O resto é desenhado pelo shader (`src/render/skyDome.ts`), com a configuração em `src/render/skies.ts`. As antigas nuvens em sprite saíram. Os caracteres: **Costa Rossa**, noite limpa do Mediterrâneo, Lua prateada sobre o mar (que antes ficava sempre atrás do piloto) e o magenta de sempre no horizonte. **Tsukimi**, Lua cheia grande e dourada, ar limpo, muitas estrelas e a Via Láctea mais forte. **Hanafubuki**, oborozuki: Lua velada com coroa rosada e névoa lilás. **Miami**, poluição luminosa rosa e laranja, nuvens acesas por baixo e relâmpagos de calor ao longe. **Neon Highway**, teto de nuvens laranja e magenta e Lua velada pela fumaça. Em cada circuito, pelo menos três trechos têm céu próprio. Continua tudo à noite; o disco da Lua fica abaixo do limiar do bloom e baixo no céu, longe do topo do HUD; nada no céu reage aos carros. Conferido no navegador headless e sem som nos cinco circuitos, com vistas de perseguição, da Lua, da Via Láctea e do zênite, além dos menus. Um A/B no mesmo ponto (completo × sem os extras) deu diferença dentro do ruído; console sem erros. Testes em `tests/skies.test.ts` (9). Créditos e licença atualizados (`docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt`, tela de créditos e a nova `source-assets/sky/solarsystemscope-textures.license.txt`), assim como `docs/environment-assets.md`, o README e `docs/verification.md`.

## R284 · 2026-12-04 23:00 · ✅ Feito

> Implemente qualquer pendência faltando.

**Critérios de aceite:**
- [x] Rever as specs e implementar o que estiver pendente; se nenhuma estiver, corrigir o que contrariar pedidos antigos nas capturas do jogo.
- [x] Achado nas capturas de Midnight Miami: as janelas dos prédios (Brickell e o art déco) estouravam em branco no bloom e chegavam a apagar o painel de missão, contra o R057 ("os efeitos de iluminação estão muito estourados").
- [x] As janelas acesas e os letreiros de Miami brilham abaixo do limiar do bloom, com variação de intensidade entre as janelas, como a Neon Highway já faz; a cidade continua acesa e viva à noite.
- [x] Sem perda de desempenho; os outros circuitos não mudam.
- [x] Conferido no navegador headless e sem som em vários pontos de Miami; teste, README, verificação e specs atualizados.

**Como ficou:** Nenhuma spec estava pendente (271 feitas, 5 regras, 7 substituídas). Nas capturas, porém, apareceu um defeito que contrariava o R057: em **Midnight Miami**, as janelas dos prédios (o shader procedural `buildingMaterial`, com brilho 1,7 e todas iguais) estouravam em branco no bloom. Em Brickell, a parede de janelas chegava a apagar o painel de missão. Agora as janelas ficam abaixo do limiar do bloom (torres 0,55, art déco 0,62) e variam de intensidade umas das outras (vary 0,5); os letreiros de néon caíram de 1,35 para 1,1. É o mesmo tratamento que a Neon Highway já tinha. Os valores ficam em `MIAMI_LIGHT` (`src/world/miami.ts`); os outros circuitos não mudaram. Conferido no navegador headless e sem som em cinco vistas de Miami (Ocean Drive e Brickell): Brickell legível e ainda viva, o painel de missão inteiro, 28 a 31 FPS e console sem erros. Novo `tests/city-lights.test.ts` (2), que também confere as janelas da Neon Highway. README e `docs/verification.md` atualizados.

## R287 · 2026-12-04 20:16 · ✅ Feito

> Gere um circuito novo pra mim, use o gerador de traçados, quero ela do mesmo tamanho mais ou menos da última que você fez pra mim, mas são pontes japonesas bem elevadas e com vista pro mar,  deve ter bastante curva fechada e áreas circulares forçando os jogadores e rivais a fazerem Drift

**Critérios de aceite:**
- [x] Traçado feito com o gerador (npm run track), num estilo novo de pontes sobre o mar; o mapa de prévia é conferido antes de entrar no jogo
- [x] Tamanho parecido com a Hanafubuki (cerca de 13 km, quatro trechos de cerca de 3 km ou mais), sempre à noite
- [x] Pontes japonesas bem elevadas sobre o mar (vãos estaiados e pênseis, viadutos sobre pilares altos), com o mar à vista: água abaixo, ilhas, luzes da costa
- [x] Muitas curvas fechadas e áreas circulares (laços de raio constante) que obrigam a fazer drift, tanto o jogador quanto os rivais do SP BATTLE
- [x] Nomes originais (circuito, trechos, túneis, percursos), céu noturno próprio por trecho, sem pétalas (exclusivas da Hanafubuki)
- [x] Selecionável no menu com os cinco percursos e os relógios sugeridos pelo gerador; funciona no CHALLENGE e nos duelos
- [x] Testes (regras de pista, céu, circuito novo) e verificação headless sem som: volta pelo circuito, céu, FPS, sem erros de console; README e specs atualizados

**Como ficou:** Feito. A **SHIOSAI SKYWAY** (潮騒スカイウェイ) foi gerada pelo gerador de traçados, com o estilo novo `bridge` e a seed 10: `npm run track -- --style=bridge --seed=10 --name=shiosai`.

**Traçado**
- 13 km em quatro trechos de 3,1 a 3,4 km: Shiokaze Viaduct, Kamome Loops, Tsukinami Ohashi e Isaribi Bay. A Hanafubuki tem 12,9 km.
- **Onze laços circulares**: círculos de raio constante, 57 a 65 m, por 200 a 230 graus, em forma de buraco de fechadura.
- Seis grampos. Mais de um terço da pista é curva com raio abaixo de 120 m.

**Pontes**
- O tabuleiro fica a cerca de 30 m do mar, sobre pilares, com mureta, corrimão e LED na lateral. O LED fica verde-água nos laços.
- Dois vãos pênseis e dois estaiados, com torres de 54 a 68 m, cabos iluminados e luzes de aviação.
- Duas ilhas com túnel, pinheiros, vila de pescadores, torii e farol.
- Na vista: luzes de navegação no meio dos laços, barcos de pesca acesos, ilhotas, as luzes da costa e uma ponte no horizonte.

**No jogo**
- Céu próprio por trecho, sem trânsito e sem pétalas.
- Cinco percursos com os relógios do gerador: tempo inicial de 177 a 124 s, bônus de 158 a 106 s.
- Funciona no CHALLENGE e nos duelos.

**Verificação**
- Volta completa da IA: 327 s, 64% do tempo de lado, sem batidas.
- Headless sem som (tour, céu, menus e o cenário novo `battle`): 0 erros. FPS de 29,6 a 30,3, contra 24,7 a 27,8 da costa medidos no mesmo momento.
- Novo `tests/shiosai.test.ts`, com 8 testes. `npm test` 368/368, `tsc` ok, `build` ok.
- README, `development/README.md`, `docs/verification.md` e as skills `rosso-new-track`, `rosso-sky-lighting` e `rosso-headless-test` foram atualizados.

## R305 · 2026-12-05 21:55 · ✅ Feito

> Gere um traçado novo de uma pista nova chamada "infinita Underground Expressway"
>
> Vamos implementar essa nova pista que tem um foco em ter poucas curvas bem acidentadas, mas ser uma pista aonde o foco é um túnel interminável e sensação extrema de velocidade.
>
> Quero variações dela sem trânsito , com pouco trânsito, trânsito intermediário e muito trânsito
>
> Quero algo que passe essa vibe da foto em anexo, deixe pequenos trechos acidentados de pista e longos trechos retos
> Baixe novos assets se precisar para a nova pista
> (foto: dois carros esportivos à noite num túnel de rodovia iluminado em laranja de sódio, paredes com faixas horizontais, luminárias no teto, faixas brancas no asfalto)

**Critérios de aceite:**
- [x] traçado novo gerado com npm run track, circuito INFINITA UNDERGROUND EXPRESSWAY no jogo (id próprio), sempre à noite, trechos de cerca de 3 km ou mais
- [x] a pista é quase toda um túnel sem fim: paredes com faixas horizontais, luminárias de sódio no teto, luz laranja quente como na foto, faixas brancas no asfalto
- [x] poucas curvas, longos trechos retos e pequenos trechos acidentados (curvas mais fechadas e ondulações curtas)
- [x] sensação extrema de velocidade: luzes do teto e juntas das paredes passando rápido, linhas de velocidade e o efeito de túnel
- [x] quatro variações de trânsito: sem trânsito, pouco, intermediário e muito (cursos do circuito)
- [x] nomes originais (trechos, cursos, placas); assets novos só com licença livre e créditos
- [x] céu/iluminação próprios do circuito, teste do circuito, tour headless no túnel e FPS comparado com a costa; README e docs/verification.md

**Como ficou:** Circuito novo INFINITA UNDERGROUND EXPRESSWAY (無限地下高速, id `underground`), à noite, com entrada em `docs/verification.md` (R305).

**Traçado:** gerado pelo estilo novo `underground` (`npm run track -- --style=underground --seed=2 --name=underground`, a melhor de oito seeds).
- 13,8 km em quatro trechos de 3,4 a 3,5 km: Sodium Portal, Kawazoko Dive, Unga Crossing e Last Light.
- Três faixas de mão única.
- Cinco retas de 1,27 a 2,87 km, que somam mais de 75% da pista.
- Um S curto e acidentado por trecho (R 172 a 239 m), com 12 trancos de 1,9 a 3 m.
- Mergulhos sob o rio (−9 m) e sob o canal (−8 m); até 23 m sob a rua.

**Túnel** (`src/world/underground.ts`, todo em código, sem asset baixado): um só tubo, de 200 m a 13.620 m.
- **Paredes:** painéis creme em faixas horizontais, uma faixa luminosa e uma passarela.
- **Teto:** duas fileiras de luminárias de sódio a cada 3 m, poças de luz e reflexo nas paredes.
- **Equipamentos:** jato-ventiladores, saídas verdes, nichos SOS e olhos-de-gato.
- **Cada trecho:** luz e névoa próprias (névoa de 30 a 560 m).
- **Largada e chegada:** em trincheiras abertas, com as torres da cidade em volta.
- **Lateral:** sem guard-rail; o meio-fio é a parede física, e a batida aparece como NA PAREDE.
- **Checkpoints:** portões pendurados no teto.
- **Céu:** próprio, com mudanças por trecho.

**Velocidade:** dentro do túnel, +30% de blur radial e +25% de speed lines (`tunnelRush`). Só neste circuito.

**Percursos:** quatro, um por nível de trânsito, sem o D (um D salvo vira C):

| Percurso | Trânsito | Relógio (inicial + por checkpoint) |
| --- | --- | --- |
| EMPTY TUBE | 0 | 94 + 80 s |
| LAST TRAIN GONE | 10 carros | 80 + 70 s |
| NIGHT FREIGHT | 20 carros | 82 + 71 s |
| GRIDLOCK RUSH | 34 carros | 84 + 72 s |

**Relógios:** conferidos com uma volta inteira da IA (`development/tracks/clock.ts`, ferramenta nova).
- Sem trânsito: 204,5 s.
- No trânsito de cada percurso: 275, 314 e 313 s.
- Os relógios dão 1,63 a 1,47 vezes a volta vazia; na Highway, 1,49 a 1,34.

**Medido** (headless, sem som):
- **FPS a 300 km/h** (`tour`), nos mesmos cinco pontos:

  | Circuito | FPS | Chamadas | Triângulos |
  | --- | --- | --- | --- |
  | Underground | 48,7 a 60,4 | 180 a 196 | cerca de 191 mil |
  | Costa | 49 a 60,1 | 291 a 344 | 281 a 639 mil |

- **Textos:** os menus nas três resoluções e a capa não têm texto cortado. Na capa TOUGE-OH, a coluna do nome agora quebra em colunas, em vez de descer até o nome do carro.
- **Erros de console:** 0.
- **Capturas:** vistas.

**Não testado:** jogador humano nos relógios e no trânsito pesado. As falas dos rivais que citam guard-rail continuam iguais.

**Arquivos:**
- `src/circuits.ts` (circuito, `courses` com `null`, `TUNNEL_RUSH`, `tunnelRushAt`, `wallNote`, `streetLevel`) e `src/world/underground.ts`.
- `src/world.ts` e `src/world/common.ts`: os ganchos do tema `tunnels`, `guardrails`, `roofAt`, `tunnelAir` e `reach`.
- `src/renderer.ts`, `src/render/speedLines.ts`, `src/render/skies.ts`, `src/render/skyDome.ts`, `src/main.ts` e `src/ui/arcadeMenu.ts` (ficha PROFUNDIDADE).
- `src/styles/cover-sfx.css`.
- `development/tracks/` (estilo `underground`, `clock.ts`) e `tour --kmh --gear`.

**Testes:**
- `tests/underground.test.ts` (8 testes);
- `tests/circuits.test.ts` e `tests/speed-effects.test.ts` atualizados;
- `npm test` 466/466, tsc ok, build ok.

## R357 · 2026-12-06 22:12 · ✅ Feito

> Vamos criar uma nova pista, essa pista deve ser uma linha de trem estilo Nova York, deve ter vagões de trem entre aqui e ali,. E deve ser reta, assim como em Need for speed underground 2
>
> A corrida deve ser passar numa estação de trens abandonada, com vagões para atrapalhar e trilhos no chão em certos trechos
>
> O circuito deve ser bem reto com poucas curvas e acidentações, quero algo com uma vibe bem cidade americana 
>
>
> Baixe assets que precisar

**Critérios de aceite:**
- [x] Circuito novo e original com vibe de cidade americana estilo Nova York, à noite: uma linha de trem elevada de aço acompanha a pista, com prédios de tijolo, caixas d'água e escadas de incêndio; nomes de trechos, placas e estação originais (nenhuma marca, linha ou estação real)
- [x] Traçado bem reto, com poucas curvas e pouco desnível (no espírito das retas do NFSU2, sem copiar pista), trechos de cerca de 3 km ou mais, sempre à noite, com céu próprio por trecho
- [x] Vagões de trem aqui e ali: trens na linha elevada e vagões parados em pátios ao lado da pista
- [x] A corrida passa por uma estação de trem abandonada (plataformas, colunas, luzes falhando); nela, vagões parados na pista atrapalham (obstáculos com colisão que o jogador e os rivais precisam desviar) e há trilhos no chão em certos trechos
- [x] Assets baixados com licença livre (CC0, CC BY 3.0 ou 4.0), modelos realistas, creditados em todos os lugares
- [x] Integrado ao jogo: seleção de circuito (print e mapa), cursos e relógios, duelos com rivais; testes de unidade (circuits, céu e um teste próprio do circuito) e headless (tour, céu, smoke e FPS comparado com a costa no mesmo momento)

**Como ficou:** Feito. O oitavo circuito, GHOST LINE (ゴースト・ライン), gerado pelo estilo novo `elevated` do gerador de traçados.

**Para o jogador:**
- Uma avenida de uma cidade americana inventada (Brickport), à noite, sob uma linha de trem elevada estilo Nova York.
- 13,1 km em quatro trechos de 3,2 a 3,3 km: Rivet Avenue, Boxcar Yard, Vesper St. Station e Last Stop. Quatro faixas, céu próprio por trecho.
- **A cidade:** prédios de tijolo com escadas de incêndio, caixas d'água, lojas e néon. O elevado cruza a pista duas vezes, e nove trens (47 vagões) correm nos dois sentidos.
- **O pátio de cargas:** vagões parados e três passagens de nível.
- **A estação abandonada da Vesper Street:** um galpão com plataformas, colunas e lâmpadas piscando fora de compasso.
- **Vagões na pista:** 24 vagões em 16 composições, sólidos (NO VAGÃO; no TIME ATTACK, VAGÃO · −1s).
  - Cada composição ocupa uma faixa e fica a pelo menos 100 m da próxima.
  - Rivais e trânsito desviam, e o respawn evita faixa com vagão logo à frente.
- Trilhos no asfalto em cinco trechos.
- Cartão do CIRCUIT SELECT com foto e mapa, cinco cursos com relógios próprios e os duelos.

**Números:**
- 87,9% da pista quase reta, cinco retas de 1,36 a 3,27 km, a curva mais fechada com raio de 323 m e 0,60 m de desnível.
- **Volta da IA:** 183,4 s sem trânsito, sem encostar em vagão; com o trânsito de cada curso, 198,8, 201,2, 257,7 e 330,9 s.
- **Relógios:** 115 + 75, 98 + 63, 96 + 62, 96 + 62 e 94 + 60 s, de 1,85 a 1,49 vezes a volta vazia (na costa, de 1,92 a 1,50).
- **FPS no headless**, intercalado no mesmo build: a Ghost Line em média com 47 e a costa com 52.
  - Volta final com o build final: 44,3 a 49,4 FPS, de 297 a 399 chamadas e 0 erros.
  - Trens numa janela de instâncias: 5,1 vagões por quadro em média, no máximo 22, de 47.

**Assets:**
- três vagões CC BY 4.0 do Sketchfab, pelo Objaverse:
  - "Subway Car (R62A)", de Subin;
  - "Railroad Car", de Alana G;
  - "Graffiti Railway Tank", de Yaroslav Dubovikov;
- dois tijolos CC0 do ambientCG;
- créditos em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt`, nos créditos do jogo e em `source-assets/environment/ghostline.license.txt`.

**Arquivos principais:**
- **Código novo:** `src/world/ghostline.ts`, `src/obstacles.ts` e `src/world/sceneryLoader.ts`.
- **Código alterado:**
  - `src/circuits.ts`, `src/physics/vehicle.ts`, `src/ai/driver.ts` e `src/traffic.ts`;
  - `src/render/skies.ts`, `src/render/skyDome.ts`, `src/world.ts` e `src/world/common.ts`;
  - `src/game.ts` e `src/main.ts`.
- **Ferramentas:** `development/tracks/generator.ts` (estilo `elevated`) e `development/models/optimize-props.mjs` + `props.config.mjs`.
- **Documentação:** `.docs/technical/windowed-train-instances.md`.

**Testes:**
- `tests/ghostline.test.ts` (novo, 11 testes);
- `tests/speed-effects.test.ts` e `tests/skies.test.ts` ajustados;
- `npm test` 583/583, `tsc` limpo, `npm run build` ok.

**Headless (com som):**
- tour e volta final;
- céu dos 4 trechos;
- duelo com agent-nitro pela estação (o rival desviou dos vagões);
- menus em 1280×720, 1920×1080 e 1024×768;
- smoke na costa;
- todos com 0 erros.

**Já existente, não mexido:** em 1280×720 o pé do mapa do circuito fica cortado pela inclinação em CSS (a Shiosai mostra o mesmo).

## R358 · 2026-12-06 23:30 · ✅ Feito

> O chão dessa nova pista deve ser trilhos de vagão e não de asfalto normal

**Critérios de aceite:**
- [x] Ghost Line: o chão da pista inteira (as quatro faixas, do começo ao fim, inclusive a estação) é um leito de ferrovia, com brita, dormentes e um par de trilhos de aço por faixa; nada de asfalto
- [x] Sem pintura de asfalto na Ghost Line: sem tracejado de faixa, linhas de borda e linhas amarelas do centro (os trilhos marcam as faixas)
- [x] Visual realista e nítido na ALTA (textura de foto com licença livre, creditada em todo lugar), sem moiré forte nem custo de FPS notável contra a costa medida no mesmo momento
- [x] A física e a direção do carro não mudam (o chão continua plano para o carro); os vagões parados ficam sobre os trilhos
- [x] Os outros circuitos continuam com o asfalto deles
- [x] Cartão do CIRCUIT SELECT e textos (README, créditos) atualizados; testes de unidade e headless (tour e FPS contra a costa)

**Como ficou:** Feito. O chão da Ghost Line é ferrovia em toda a pista, não asfalto.

**Para o jogador:**
- **Uma via por faixa**, nas quatro faixas e do começo ao fim (inclusive a estação): dormentes de madeira escura sobre brita, placas de apoio, pregos, óleo e ferrugem.
- **Os trilhos são 3D:** alma enferrujada e boleto de aço, a 5,5 cm do chão. Os vagões parados ficam sobre eles, e os trilhos da passagem de nível cruzam as vias.
- **Sem pintura** (tracejado, bordas, linhas amarelas): as vias marcam as faixas.
- **A física, a direção e os relógios não mudaram:** é o mesmo chão plano para o carro.
- **O cartão do CIRCUIT SELECT** foi refeito com o chão novo.

**Números:**
- **Textura:** `ghost_railbed.webp`, 2048 × 1024 px, 922 KB, 4 mm por pixel, sem emenda; dormentes de 2,59 × 0,23 m a cada 0,51 m, bitola de 1,435 m.
- **Trilhos 3D:** 480 instâncias por trecho de 300 m.
- **FPS intercalado contra a costa** (mesmo build, mesmos pontos): 37,6 FPS na Ghost Line contra 38,4 na costa, sem custo perceptível.
- **Headless:** voltas em 8 pontos e smoke (46,3 FPS), todos com 0 erros. No navegador, o material toon da pista tem a textura (anisotropia 16×).

**Assets:** a brita Rocks006 e a madeira Wood035 do ambientCG (CC0, licença conferida nas páginas).
- Cópias de origem em `source-assets/environment/` e nota em `ghostline.license.txt`, com sha256 e alterações.
- Créditos em `docs/credits.md`, `LICENSES.md`, `dist/assets/CREDITS.txt` e nos créditos do jogo.

**Arquivos principais:**
- `src/world/ghostline.ts`: `RAILBED`, `railBedTexture`, os trilhos 3D, os vagões na altura do boleto e `roadPaint: false`;
- `src/world/common.ts` e `src/world.ts`: a flag `roadPaint`;
- `src/circuits.ts`: `GHOSTLINE_TRACKS` com todas as faixas, do começo ao fim;
- `development/assets/make-railbed.mjs`: a ferramenta nova;
- README e `development/README.md`.

**Testes:**
- `tests/ghostline.test.ts`, com o teste novo do leito e o teste dos vagões e dos créditos atualizados;
- `npm test` 584/584, `tsc` limpo, `npm run build` ok.

## R362 · 2026-12-11 16:28 · ✅ Feito

> melhore as texturas das matas e vegetações de todas as pistas no jogo, algumas tem parte da pista vazadas e abertas ao lado dos guardrails, arrume isso, melhore as iluminações norturnas e reflexos dos carros a luz do luar e luz de postes e etc, deixe mais texturas e efeitos nas florestas e pistas

**Critérios de aceite:**
- [x] Detalhar vegetação e superfícies das pistas.
- [x] Fechar frestas entre pista, guardrails e terreno, inclusive em bifurcações.
- [x] Exibir reflexos da lua e dos postes na carroceria à noite e conferir as pistas no jogo.

**Como ficou:** As pistas ganharam folhagem texturizada, variação de luz nas copas e relevo no piso. Os acostamentos sustentam as defensas nas curvas e bifurcações. O terreno da Tsukimi Touge acompanha a largura correta e os troncos nos circuitos de Grand Prix respeitam as áreas de escape. A pintura e os vidros refletem o luar e a luz de postes e túneis. A varredura cobriu 16 circuitos e 24 combinações de Taxi Rush, com 293.326 sondagens e apenas os vagões previstos da Ghost Line. Os 659 testes passaram.

## R366 · 2026-12-11 19:29 · ✅ Feito

> melhore as texturas de agua, melhore os respingos dos animais que pulam, a agua precisa parecer mais viva e com maisn textura, a floresta tambem precisa ter mais arte final de textura, refine isso

**Critérios de aceite:**
- [x] Dar movimento e textura à água do mar, dos lagos e dos canais, de dia e à noite.
- [x] Diferenciar a saída e a queda dos animais na água, com espuma, gotas e ondas que se dissipam.
- [x] Dar acabamento distinto às folhagens de coníferas e árvores de folhas largas nas pistas.

**Como ficou:** O mar, os rios e os lagos ganharam ondulação de vento em três escalas, espuma nas cristas e reflexos que acompanham o sol e a lua. No Taxi Rush, a saída e a queda da orca, do tubarão e do leviatã têm jatos direcionais, gotas e ondas que se dissipam. As copas receberam texturas próprias de folhas, agulhas e frondes, e os troncos ganharam relevo de casca. As 48 prévias do menu de horário foram fotografadas novamente. Os 662 testes passaram. A validação percorreu as 16 pistas e as 24 combinações de bifurcações do Taxi Rush. Das 325.226 sondagens, apenas os vagões previstos apareceram na Ghost Line.

## R367 · 2026-12-12 00:24 · ✅ Feito

> quero que você implemente uma pista nova no modo point to point, A C1 Inner (ou C1 Inward) é o circuito interno da rota circular da Via Expressa de Tóquio (Shuto Expressway / Shutokou), famoso na franquia Wangan Midnight, baixe novos objetos e deixe ela o mais fiel possivel a uma rodovia C1 Inner

**Critérios de aceite:**
- [x] Oferecer a C1 Inner no Point-to-Point, com percurso completo e seleção de horário.
- [x] Reproduzir o sentido interno e as curvas de Tóquio, com túneis, viadutos, sinalização e objetos novos baixados e creditados.
- [x] Validar a superfície, o espaço livre e o cenário com uma corrida no jogo.

**Como ficou:** A C1 Inner está disponível no Point-to-Point. O Full Course percorre 13,64 km da via interna mapeada, com duas faixas de sentido único, quatro túneis, seis travessias cobertas em Ginza e linhas distintas em Shiba-kōen. A cidade incorpora contornos de 3.816 edifícios, sete modelos de Kenney em 59 locais, parques, canais, viadutos e a Tokyo Tower. A seleção de horário usa fotos do jogo e abre em Noite. O rival completou os cinco setores na simulação. A inspeção visual incluiu portais e junções, e as 17.178 sondagens encontraram zero falhas, com diferença máxima de 3,7 mm entre o asfalto e a física. Os 664 testes passaram.

## R372 · 2026-12-12 15:25 · ✅ Feito

> gostei muito da C1 Inner, veja mais trajetos urbanos baseados em wangan e crie 3 novas pistas para o modo point to point baseado em trajetos populares em wangan midnight maximum tune, desde o trajeto ao formato, baixe novos objetos se precisar

**Critérios de aceite:**
- [x] Três percursos urbanos distintos e exclusivos do modo Point to Point, com referências identificadas, miniaturas e validação de superfície e espaço livre.

**Como ficou:** Wangan West (22,94 km), Yokohane Down (16,03 km) e Hanshin Osaka (7,37 km) seguem as vias reais do OpenStreetMap. As referências da Bandai Namco, o importador e os créditos da base ODbL estão em docs/credits.md. Cada circuito tem cinco setores, fluxo de mão única e fotos próprias para as três opções de horário. A IA completou todas as provas. A varredura do asfalto e do espaço de circulação fez 24.745 sondagens sem obstruções e com diferença máxima de 1,47 mm. Foram inspecionadas capturas da ponte Tsurumi Tsubasa, dos portais duplos, do pedágio, dos canais e do viaduto urbano.

## R391 · 2026-12-13 02:18 · ✅ Feito

> garanta que todos os circuitos do point to point tenham pelo menos 3 pistas ali de alternância, que nenhuma seja menor do que 10km; use a instância do 'Super3DX+' para ver o efeito do icone acima do R, e dos efeitos do céu para melhorar o céu de todas as pistas

**Critérios de aceite:**
- [x] Três faixas lado a lado e pelo menos 10 km de traçado físico em cada circuito do Point-to-Point. Conferir o marcador do rival e o céu em corrida.

**Como ficou:** Os treze percursos completos têm de três a seis faixas. Tsukimi percorre 10,4 km no duelo e a Hanshin segue até Kujō, totalizando 12,881 km. O céu usa luz direcional nas nuvens e névoa baixa. O marcador do rival combina R, reflexo animado e seta dourada. A câmera e as sondas conferiram as vias reformadas.

## R402 · 2026-12-27 11:39 · ✅ Feito

> https://youtu.be/iduVyPmzb_E?is=lO1VSiYGnnT7w7po
>
> Análise quadro a quadro e veja como são as pistas, guardrails e checkpoints 
>
> Adaptar ao nosso jogo, lembre se de tudo ser procedural

**Critérios de aceite:**
- [x] Estudo quadro a quadro do vídeo: superfície e perfil da pista, guard-rails e checkpoints, com medidas
- [x] Pista, guard-rails e checkpoints do jogo adaptados a esse estilo, com desenho próprio
- [x] Tudo gerado por código (geometria e texturas procedurais), sem imagem ou modelo de terceiros
- [x] Varredura de superfície e espaço livre das pistas aprovada (rosso-validate-track), sem perda de FPS

**Como ficou:** Pistas, guard-rails, placas de curva e checkpoints refeitos nos cinco circuitos a partir do estudo quadro a quadro do vídeo. Tudo gerado por código em `src/procedural/orangeTrack/`, com desenho próprio.

- Pista de plástico em peças coloridas de cerca de 76 m, com emendas, riscos finos e discos azuis.
- Guard-rail que sobe em curva da própria pista, com traços de luz e faixa amarela e preta em algumas curvas. A linha de contato do carro não mudou.
- Placas de quatro setas verdes que piscam a cada 0,6 s.
- Checkpoint com torre de um lado, placa acesa e chamas; largada e chegada com pórtico de duas torres.

As setas verdes de impulso do vídeo ficaram de fora, porque mudariam a corrida. Fotos dos menus, do carregamento e vídeo do título refeitos com a pista nova.

Também corrigido um defeito antigo: o contorno de tinta marcava faixas escuras no chão ao longe. Sobra um pouco de pontilhado na crista das subidas.

Varredura de superfície e espaço livre: 57.836 sondagens, 0 achados. Trechos pilotados em três circuitos sem batida. O quadro ficou de 0 a 0,6 ms mais caro (6,2 a 7,9 ms antes; 6,4 a 8,4 depois, em Ultra 1920 × 1080), na metade dos 16,7 ms de 60 FPS, com 7 a 29 chamadas de desenho a menos.

Nota técnica: `.docs/technical/moulded-track-shader.md`. Testes: `tests/toy-track.test.ts` (4 novos); `npm test` 525/525.

## R403 · 2026-12-27 13:36 · ✅ Feito

> Crie 3 novas pistas completas, de reinos diferentes e use essas imagens como referência , tudo procedural, se precisar coisas novas geradas procedural gere
>
> (Três imagens anexas: 1) Deora II numa pista laranja em meio a selva densa, paredões de rocha e cachoeiras, com uma pista azul descendo junto à queda d'água; 2) complexo de pistas laranja entrelaçadas acima das nuvens, com looping alto, treliças metálicas brancas, arco branco gigante, balões e um pico rochoso; 3) descida íngreme à noite por um cânion de rocha escura, com paredes e ponte de gelo iluminadas de azul e lava acesa no fundo.)

**Critérios de aceite:**
- [x] Três circuitos novos, cada um de um reino diferente e reconhecível pela imagem de referência: selva com cachoeiras, estádio nas nuvens, cânion de gelo e lava à noite
- [x] Cada pista completa: traçado próprio com subidas, descidas e curvas peraltadas, trechos com nome, checkpoints, largada, chegada, cenário, céu e luz próprios
- [x] Aparecem no CIRCUIT SELECT com cartão, mapa e fotos, e correm nos modos de corrida do jogo
- [x] Tudo gerado por código (geometria, texturas, água, gelo, nuvens, vegetação), sem imagem, modelo ou logotipo de terceiros
- [x] Varredura de superfície e espaço livre aprovada nas três (rosso-validate-track), capturas de elevação e cenário conferidas, FPS comparável ao dos circuitos atuais

**Como ficou:** Três circuitos ponto a ponto, todos por código: Reino da Selva (12.480 m), Reino das Nuvens (11.920 m) e Reino do Gelo (10.560 m), cada um com quatro trechos, cenário, céu, relógios, fotos de cartão e de carregamento. Peças novas em `src/procedural/kingdoms/`; nenhuma imagem de referência entrou no jogo. Os loopings são cenário: o modelo de pista não permite dirigir de cabeça para baixo.

Varredura de superfície e espaço livre dos oito circuitos: 68.273 sondagens, 0 achados. Capturas de elevação e de posicionamento do cenário conferidas. Memória estável em três voltas por cinco circuitos. Testes: `tests/kingdoms.test.ts` (5). Detalhes em `docs/verification.md`, R403.

## R418 · 2026-12-28 12:40 · ✅ Feito

> [...] deixe relevos e pontes em todas as pistas que geram saltos

**Critérios de aceite:**
- [x] Os oito circuitos têm relevos e pontes que fazem o carro saltar, com a lista de saltos por pista
- [x] O salto acontece em velocidade normal de corrida, com altura e tempo no ar medidos em cada pista
- [x] O carro sempre volta à pista: pouso sem atravessar o chão, sem prender e sem sair da pista, também para os rivais
- [x] Varredura de superfície e espaço livre da skill rosso-validate-track sem falhas, com capturas de elevação e do cenário

**Como ficou:** - **Agora** são 58 saltos: 34 relevos e 24 pontes em rampa. As oito pistas têm relevos; sete têm pontes. O Anel do Âmbar só tem relevos, porque não há reta longa o bastante para uma ponte.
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

Checagens: `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.

## R427 · 2026-12-28 16:53 · ✅ Feito

> É que você reveja todas as pistas, e em algumas delas, inclua loopings, que é muito comum em pistas de Hot Wheels, ter aqueles loopings, e o grid do carro tem que ficar certinho, ele tem que ficar grudado ali, mas ele tem que estar em alta velocidade, porque senão ele volta. Igual tem nos desenhos de Hot Wheels, pistas comuns de Hot Wheels.

**Critérios de aceite:**
- [x] As oito pistas foram revistas e há uma lista do que cada uma recebeu e por quê.
- [x] Em algumas pistas há loopings que se percorrem de verdade: a pista sobe, fica de cabeça para baixo e volta, com entrada e saída lado a lado.
- [x] O carro fica colado na superfície o looping inteiro: as quatro rodas na pista, sem vão nem atravessar, medido ao longo da volta e visto em fotos.
- [x] Só completa quem entra rápido: abaixo da velocidade mínima o carro perde força, para e volta de ré pela entrada; medido nas duas situações.
- [x] Rivais, câmera, minimapa, relógio, checkpoints e pontuação funcionam no looping; o jogador é avisado da velocidade necessária antes da entrada.
- [x] tsc, npm test N/N, varredura das pistas (rosso-validate-track), headless com 0 erros e FPS igual ao de antes, site publicado atualizado.

**Como ficou:** As oito pistas foram revistas e quatro ganharam loopings que se percorrem (cinco ao todo): Forja Solar aos 7.330 m, Reino da Selva aos 11.900 m, Reino das Nuvens aos 3.860 e 11.503 m, e Volta da Caldera aos 800 m de cada volta. O motivo de cada escolha está na tabela do README e em docs/verification.md.

- O carro fica colado: as quatro rodas a menos de 3 cm da superfície em três faixas, a volta inteira, com 42 m de altura.
- Os doze carros completam a 300 km/h (topo a cerca de 237, saída a cerca de 310). A 90, 140 e 170 km/h perdem força, voltam de ré pela entrada e completam na segunda tentativa.
- Aviso LOOP 210+ no HUD e num pórtico, verde ou vermelho conforme a velocidade.
- Quem desce de ré não é atingido pelos outros carros.
- Rivais: nenhum voltou de ré, bateu ou precisou ser recolocado, com quatro por pista da largada ao fim.
- Arquivos: src/stunts.ts, src/physics/loop.ts, src/render/loopView.ts, src/procedural/orangeTrack/loops.ts. Nota técnica: .docs/technical/unrolled-loops.md. Testes: tests/r427-loops.test.ts.
- `tsc` sem erros, `npm test` 608/608 e build. Varredura das oito pistas com 70.498 sondas e nenhum achado, cada looping sondado por inteiro. Headless com 0 erros no console em fotos, filmes, pausa no meio do looping, câmera de trás, câmera afastada e capô. FPS igual ao da versão publicada: 57,3 contra 57,0 na Forja Solar e 57,2 nas duas no Reino das Nuvens; 57,3 a 57,5 dentro do looping e sobre os vãos.

## R428 · 2026-12-28 16:53 · ✅ Feito

> Outra coisa também é que eu quero que em algumas pistas tenham áreas quebradas. Aquelas pontes lá que ele vai correr, e aí ele vai dar um grande salto dali, né? Aquelas partes quebradas, curvadas para frente, feitas justamente para impulsionar o carro e ele voar por um leve trecho, igual um corrida de Need for speed underground.

**Critérios de aceite:**
- [x] Em algumas pistas há pontes quebradas: a pista termina numa ponta curvada para cima e para a frente, há um vão sem pista e ela recomeça do outro lado, com as bordas partidas à vista.
- [x] A ponta lança o carro num salto grande, maior que os dos relevos de hoje; altura, distância e tempo no ar medidos.
- [x] Em velocidade de corrida o carro atravessa o vão e pousa na pista; devagar demais há uma saída definida (sem travar nem ficar preso).
- [x] Rivais saltam o vão também; câmera e efeitos de salto acompanham.
- [x] Fotos do salto em cada pista que recebeu ponte quebrada; tsc, npm test N/N, varredura das pistas, headless com 0 erros e site publicado atualizado.

**Como ficou:** Seis pistas ganharam sete pontes quebradas: Forja Solar (2.100 e 11.713 m), Reino do Vulcão (9.715 m, sobre um abismo de lava), Reino da Selva (9.650 m), Reino das Nuvens (7.013 m), Reino do Gelo (3.100 m) e Pico Cobalto (1.190 m, sobre o mar).

- A ponta é curvada para cima, faltam 86 m de pista e as duas bordas estão partidas, com vergalhões e cabos soltos.
- A 290 km/h o salto passa de 30% mais alto e 15% mais longo que o da ponte inteira. No jogo, de 10,9 a 14,3 m de altura.
- Devagar demais o carro cai no vão e volta do outro lado a 95 km/h em cerca de 3,5 s. Aviso JUMP 200+.
- Os rivais saltam todas sem cair nem bater ao pousar.
- Arquivos: src/trackPieces.ts, src/physics/air.ts, src/procedural/orangeTrack/brokenBridge.ts, src/procedural/massif.ts, src/world/reinoVulcao.ts. Testes: tests/r427-loops.test.ts.
- `tsc` sem erros, `npm test` 608/608 e build. Varredura das oito pistas com 70.498 sondas e nenhum achado, cada looping sondado por inteiro. Headless com 0 erros no console em fotos, filmes, pausa no meio do looping, câmera de trás, câmera afastada e capô. FPS igual ao da versão publicada: 57,3 contra 57,0 na Forja Solar e 57,2 nas duas no Reino das Nuvens; 57,3 a 57,5 dentro do looping e sobre os vãos.
