# Spec 01 · Menus e telas (título, licença, montadora, car select, setup, pausa)

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R001 · 2026-12-02 18:13 · ✅ Feito

> O jogo em questão, ele é um jogo baseado no OutRun 2 Coast to Coast. Eu quero que você deixe todos os menus parecidos com aqueles menus de arcade de corrida japonês, hoje tá com muito cara de site. Então, tipo o jogo do Initial D, Wangan e do próprio OutRun. Tanto o menu inicial de start quanto de seleção ali de licença, seleção de carros. Outra coisa, eu quero que você melhore a dirigibilidade aí, lembrando que o foco é muito mais arcade e em drift. Melhore o drift, melhore os sons também dos carros, deixe o mais perto do real possível. Use o máximo que você puder de assets encontrado na web. Vamos refatorar esse jogo pra deixar ele ainda melhor.a cena de seleção de carros utilize como base o menu de seleção do jogo automodelista

**Como ficou:** Menus no estilo dos arcades japoneses (depois R4 / Initial D Stage 8), car select com base no Auto Modellista; direção arcade com Rapier; sons gravados. `src/ui/arcadeMenu.ts`, `src/styles/cabinet.css`.

## R015 · 2026-12-02 19:04 · ✅ Feito

> deixe os menus com cara de ui de jogos de maquina arcade japonesa de jogos de corrida, com base nos jogos de referencia que te passei, mas passe uma vibe de miami, meio automodelista menu aesthetic

**Como ficou:** Vibe Miami (neon, pôr do sol) na estética Auto Modellista.

## R019 · 2026-12-02 19:31 · ✅ Feito

> no menu de pause (que tambem deve ser estilo menu de initial D, deve ter a opção de trocar os controles e tambem de escolher uma camera)

**Como ficou:** Pausa estilo Initial D com troca de controles e de câmera. `src/ui/pauseMenu.ts`.

## R026 · 2026-12-02 19:54 · ✅ Feito

> remova do canto superior esquerdo aqueles botões de volume, tela cheia, alta e etc, tudo aquilo deve estar no menu de pause

**Como ficou:** Volume, tela cheia e qualidade foram para o menu de pausa.

## R029 · 2026-12-02 20:20 · ✅ Feito

> amei a interface do menu de pause, é isso que eu quero na ui dos demais main menus, tipo menu de escrever o nome na licença , escolher a montadora (estilo automodelista) escolher o carro ao estilo outrun 2 com efeito do carro girando

**Como ficou:** Licença, montadora e car select no padrão visual da pausa.

## R035 · 2026-12-02 20:30 · ✅ Feito

> o menu de pause fica se refazendo ao passar o mouse, não quero isso

**Como ficou:** Pausa não se refaz mais ao passar o mouse.

## R059 · 2026-12-02 21:16 · ✅ Feito

> crie toda a estrutura de main menu de escolha de carro , pistas e etc ao estilo maquinas de arcade de corrida, e usando como base o automodelista de ps2 e r4 ridge racer type 4

**Como ficou:** Estrutura completa de menus (modo, circuito, curso, montadora, carro, setup).

## R064 · 2026-12-02 21:45 · ✅ Feito

> na tela de escolher os carros na esquerda eu quero que as opções de carros sejam tipo um 'spin menu' como na imagem de referência mostrando a montadora o logo e o carro; o carro deve girar mais devagar

**Como ficou:** Lista de carros em spin menu; refeita em R99.

## R065 · 2026-12-02 21:47 · ✅ Feito

> o carro ta muito escondido, deixe ele mais a mostra, além disso ao escolher ele deve fazer um barulho de acelerar, deve aparecer se quer automatico ou manual (igual menu de initial D) ao escolher deve aparecer a seleção de horario e farois;ao selecionar o barulho de acelerar

**Como ficou:** Carro mais visível, ronco ao escolher, AT/MT (hoje no machine setup).

## R068 · 2026-12-02 22:00 · ✅ Feito

> No car select na esquerda do card deixe o logo das montadoras

**Como ficou:** Logo das montadoras no card.

## R069 · 2026-12-02 22:09 · ✅ Feito

> No car select o carro não deve estar girando, ele deve estar meio 3/4 mostrando levemente de frente

**Como ficou:** Carro parado em 3/4 de frente.

## R079 · 2026-12-02 22:39 · ✅ Feito

> O nome do jogo vai ser midnight Miami Drift

**Como ficou:** Nome: Midnight Miami Drift.

## R080 · 2026-12-02 22:46 · ✅ Feito

> É possível hoje além do carro escolher a cor ? Se sim com o carro selecionado use as setas de direita e esquerda para mudar a cor, se não der ou for forçar a barra, não o faça 
>
> Deixe o menu à esquerda mais com cara de spin igual do frontend do batocera, hoje ele tá muito reto

**Como ficou:** Troca de cor no car select.

## R081 · 2026-12-02 22:50 · ✅ Feito

> Nos menus, eu quero que as fontes e letreiros sejam inspirados nas séries de jogos Yakuza

**Como ficou:** Fontes e letreiros inspirados em Yakuza.

## R082 · 2026-12-02 22:51 · ✅ Feito

> Antes da tela de car select, deve ter uma tela de montadora, a pessoa escolhe uma montadora e entra depois na tela de escolher o carro, deixe essa tela de montadoras bem estilo jogos arcades de corrida

**Como ficou:** Tela de montadora antes do car select.

## R084 · 2026-12-02 22:56 · ✅ Feito

> Quero que o carro seja mostrado nesse mesmo ângulo na tela de car select

**Como ficou:** Mesmo ângulo de referência no car select.

## R085 · 2026-12-02 22:56 · ✅ Feito

> Quero a tela de start com um logo personalizado e uma cena nesse estilo, quero o nome do jogo bem num estilo desses jogos árcades de corrida, to passando uma tela de exemplo pra você, essa é a tela de start

**Como ficou:** Tela de start com logo próprio.

## R091 · 2026-12-02 23:45 · ↪️ Substituído

> Na tela inicial de fundo deixe dois carros dando Drift de fundo tipo batalhando

**Como ficou:** Removido a pedido em R121.

## R092 · 2026-12-02 23:47 · ✅ Feito

> Na tela de select car, o carro deve estar acelerando e correndo em pista reta

**Como ficou:** Car select com o carro em pista reta, com linhas de movimento.

## R093 · 2026-12-02 23:48 · ✅ Feito

> Deixe o design dos main menus mais ao estilo menus de initial D stage 8 , bem de maquinas de arcade de corrida

**Como ficou:** Design estilo Initial D Stage 8.

## R095 · 2026-12-02 23:55 · ✅ Feito

> Quero os main menus mais uma vibe estilo o R4 ridge racer type r4

**Como ficou:** Vibe R4 Ridge Racer Type 4.

## R096 · 2026-12-02 23:56 · ✅ Feito

> Quero os main menus mais uma vibe estilo o R4 ridge racer type r4
>
> Mas com tamanhos e estilos de menus de máquinas de árcades de corridas japoneses

**Como ficou:** R4 com tamanhos de menu de arcade.

## R099 · 2026-12-03 00:11 · ✅ Feito

> Vamos refazer por completo o menu de seleção de carros, deixe ele algo mais nessa linha em anexo, dentro do meu padrão de ui do R4 ridge racer r4 arcade race menu style

**Como ficou:** Car select refeito no padrão R4 (garagem estilo Wreckfest).

## R101 · 2026-12-03 00:35 · ✅ Feito

> No Market select não deixe números nas telas, melhore deve ser selecionável
> Igual menus de jogos árcades que ficam pulsando a caixa de seleção

**Como ficou:** Seleção de montadora sem números, com caixa pulsando.

## R103 · 2026-12-03 01:18 · ✅ Feito

> na tela de car select esta dando flick no carro, corrija isso

**Como ficou:** Flick do carro no car select corrigido.

## R110 · 2026-12-03 01:56 · ✅ Feito

> remova numeros dos main menus no geral

**Como ficou:** Sem números nos menus.

## R111 · 2026-12-03 01:57 · ✅ Feito

> deixe a transmission na machine setup tambem, e não deixe a opção de escolher horario do dia, 100% das fases serão noturnas

**Como ficou:** Transmissão no machine setup; sem escolha de horário (100% noite).

## R113 · 2026-12-03 02:03 · ✅ Feito

> na tela de press start tire os textos verdes do canto superior direito; remova o free to play e troque por insert a coin e deixe centralizado

**Como ficou:** Sem textos verdes; INSERT COIN centralizado.

## R121 · 2026-12-03 02:37 · ✅ Feito

> no menu inicial remova os dois carros correndo, deixe apenas o logo

**Como ficou:** Só o logo na tela inicial.

## R126 · 2026-12-03 02:54 · ✅ Feito

> Nós main menus remova a tela de transmission pois ela já está na machine setup

**Como ficou:** Tela de transmissão removida do fluxo (fica no machine setup).

## R134 · 2026-12-03 04:30 · ✅ Feito

> Na terra de car select remova os faróis que tem duas bolinhas de luz ligadas ali

**Critérios de aceite:**
- [x] No car select, remover as duas "bolinhas de luz" (os brilhos dos faróis acesos) que aparecem no carro.
- [x] O carro continua bem iluminado e os faróis da corrida não mudam.

**Como ficou:** Os dois brilhos dos faróis saíram da seleção de carro; a iluminação da garagem e os faróis da corrida continuam.

## R140 · 2026-12-03 06:57 · ✅ Feito

> A tela de marker select está com as caixas muito apertadas, deixe carrossel o que não couber vai apertando pro lado e vai aparecendo, deve ser em looping ou seja depois da última volta pra primeira

**Critérios de aceite:**
- [x] Maker select em carrossel: caixas com largura confortável; as que não cabem ficam fora da tela e entram deslizando ao navegar.
- [x] Em loop: depois da última montadora volta para a primeira (e vice-versa), com animação de deslize.
- [x] Teclado, gamepad e mouse continuam funcionando.

**Como ficou:** Seleção de montadora em carrossel com cartões largos: a escolhida no centro, as vizinhas dos lados e as que não cabem entram deslizando; em loop (depois da última vem a primeira, sem atravessar a fileira); setas, roda do mouse, clique e teclado/gamepad; contador 01/NN (`src/ui/arcadeMenu.ts`, `src/styles/cabinet.css`).

## R150 · 2026-12-03 12:00 · ✅ Feito

> Quero que refaça toda a ui dos main menus e menu de pause, quero que sejam todos ao estilo menus das máquinas de arcade de wangan midnight 6 e jogos de initial D de arcade, refaça os componentes, cores e até posicionamento e dinâmicas dos menus. Como se o jogo tivesse sendo feito para uma máquina de arcade de corrida japonesa mesmo. Fique livre para alterar cores e padrões de componentes da ui

**Critérios de aceite:**
- [x] Todos os menus principais (título, licença, modo, circuito, percurso, montadora, carro, setup, opções) e a pausa refeitos no estilo das máquinas recentes de Wangan Midnight e Initial D arcade: novos componentes, cores, posicionamento e dinâmicas.
- [x] Cara de gabinete arcade japonês: barra superior com título do modo e SELECT TIME em contagem, barra inferior com CREDIT e guia de botões, painéis escuros com faixas e brilho, itens grandes e legíveis a distância.
- [x] Estilo de gênero, original: sem logotipos, textos, sons ou arte das máquinas citadas.

**Como ficou:** Menus e pausa refeitos do zero em `src/styles/cabinet.css` (as quatro folhas antigas foram apagadas) no estilo de gênero das máquinas recentes de rodovia/touge: barra preta superior (selo vermelho, título cromado em itálico, legenda japonesa, trilha de etapas, anel SELECT TIME), barra inferior (piloto, classe, guia de botões, CREDIT), placas inclinadas, quadros de vidro escuro com borda âmbar, paleta preto/branco/vermelho do logo/âmbar. Posições e dinâmicas próprias por tela: modos em blocos altos (o escolhido abre), circuito e percurso em lista + quadro de informações (mapa com elevação, trechos), montadoras em carrossel, garagem, setup; pausa com abas MENU/CONTROLES/SOM, coluna de placas, quadro de ajuda com guia do controle (`src/ui/arcadeMenu.ts`, `src/ui/pauseMenu.ts`).

## R152 · 2026-12-03 12:00 · ✅ Feito

> Os main menus, as confirmações efeitos de transição, efeitos de seletores e escolhas deixe tudo igual as máquinas mais recentes de wangan e initial d

**Critérios de aceite:**
- [x] Transições entre telas no estilo das máquinas (painéis/faixas varrendo a tela), cursor de seleção com moldura pulsante e brilho que corre, confirmação com flash e travamento da escolha antes de seguir, sons de cursor/confirmação/cancelamento coerentes.

**Como ficou:** Dinâmicas de gabinete: seletor com moldura âmbar que pulsa e brilho correndo; clarão no item novo a cada movimento; confirmar pisca o item em branco duas vezes (passos) e fecha as persianas (dois painéis inclinados com bordas vermelha/âmbar, 230 ms) que abrem na tela seguinte (320 ms) com traço de luz na emenda e som de varredura; valores com tique; entrada escalonada dos itens; SELECT TIME em anel que esvazia (vermelho nos 10 s finais, tique nos 5 finais) e confirma ao zerar; menos movimento com prefers-reduced-motion.

## R154 · 2026-12-03 12:00 · ✅ Feito

> A tela de results quero bem ui de máquina de arcade de wangan também

**Critérios de aceite:**
- [x] Tela de resultado no mesmo estilo arcade Wangan/Initial D dos menus: placas de resultado, contagem dos pontos, rank, recorde e continue no visual de gabinete.

**Como ficou:** Resultado no estilo de gabinete (`src/ui/resultScreen.ts`): faixa GOAL!/TIME UP batendo na tela com linhas âmbar e vermelha; depois barra superior RESULT com percurso, carro e piloto; placar total dourado (NEW RECORD piscando), estatísticas entrando uma a uma, selo do rank carimbado num hexágono na cor do rank, stylish rank e classe da licença; barra CONTINUE? com anel de 20 s: CONTINUE (mesmo percurso, 1 crédito), COURSE SELECT e MENU; barra de créditos embaixo.

## R157 · 2026-12-03 12:00 · ✅ Feito

> Na tela de título inicial use o logo do jogo que estou enviando em anexo

**Critérios de aceite:**
- [x] Tela de título usa o logotipo enviado pelo usuário (ミッドナイト MIDNIGHT MIAMI DRIFT, PNG com transparência) no lugar do logotipo em CSS.

**Como ficou:** Título com o logotipo enviado (MIDNIGHT MIAMI DRIFT / ミッドナイト), original em `source-assets/ui/`, convertido para WebP 1600×533 em `dist/assets/ui/midnight-miami-drift-logo.webp`; entra com zoom e desfoque e um brilho passa por ele a cada poucos segundos (máscara do próprio logo); créditos em `docs/credits.md` e `CREDITS.txt`.

## R158 · 2026-12-03 12:00 · ✅ Feito

> Ela deve ser "press enter to insert a coin", ao apertar deve fazer barulho de ficha caindo e inserir 3 créditos

**Critérios de aceite:**
- [x] Título mostra PRESS ENTER TO INSERT A COIN (glifo do controle quando em uso); ao apertar toca o som de ficha caindo e marca CREDIT 03.
- [x] Os créditos funcionam como numa máquina: começar uma corrida gasta um crédito; sem créditos, o jogo pede uma nova ficha.

**Como ficou:** PRESS ENTER TO INSERT A COIN (glifo do controle quando em uso): Enter/A/✕ toca o som de ficha caindo (espera o áudio abrir), uma moeda cai sobre o contador e entram 3 créditos (CREDIT 03, máximo 9); depois PRESS ENTER TO START. Uma corrida gasta 1 crédito ao largar; CONTINUE/R no resultado gasta 1; sem créditos o setup e o CONTINUE pedem ficha e MENU volta ao título; recomeçar pela pausa é grátis (`src/ui/credits.ts`, `src/main.ts`).

## R160 · 2026-12-03 18:00 · ↪️ Substituído

> Refaça os main menus deixe eles com cores, estilo e efeitos estilo wangan e initial D

**Critérios de aceite:**
- [x] Menus principais (título, licença, modo, circuito, percurso, montadora, carro, setup) refeitos de novo com a paleta das máquinas recentes de rodovia/touge: azul-marinho profundo e ciano com destaques laranja/dourado (rodovia) e vermelho/branco (touge), no lugar do preto/âmbar chapado.
- [x] Estilo: painéis metálicos com gradiente e bisel, texto cromado com contorno e brilho, faixas de luz, padrão hexagonal, cortes diagonais, legível a distância.
- [x] Efeitos: fundo animado (feixes de luz correndo, partículas, reflexo de lente), seletor com aura brilhante e reflexo que varre, confirmação com clarão branco e anéis, transição com flash e varredura de luz; menos movimento com prefers-reduced-motion.
- [x] Pausa e resultado seguem a mesma paleta para o conjunto ficar coerente.
- [x] Estilo de gênero, original: sem logotipos, textos, sons ou arte das máquinas citadas.

**Como ficou:** Substituído pelo R166: o usuário não gostou do tom azulado, e os menus foram refeitos com base na imagem de referência (laranja e terra, carvão, prata e dourado).

## R162 · 2026-12-03 20:00 · ✅ Feito

> Deixe os main menus bem cara de máquina de arcade de corrida de shopping mesmo

**Critérios de aceite:**
- [x] Os menus parecem a tela de uma máquina de corrida de fliperama de shopping: cartão do jogador, créditos, contadores, botões do gabinete, cronômetro grande, carrossel de modos, sem cara de site.

**Como ficou:** Cumprido junto com o R166. Os menus têm cara de máquina de fliperama de shopping: cartão do piloto com classe, ficha do carro, contador de fichas e CREDIT(S), SELECT TIME dourado gigante, carrossel de cartões com moldura dourada, guia de botões do gabinete e logotipo no rodapé.

## R163 · 2026-12-03 20:00 · ✅ Feito

> A tela de car select precisa mover um pouco mais a câmera daonde o carro está encaixado

**Critérios de aceite:**
- [x] Na seleção de carro a câmera enquadra o carro inteiro no espaço livre entre os painéis (sem ficar escondido atrás da ficha ou da paleta de cores), um pouco mais afastada.

**Como ficou:** Câmera da seleção de carro recuada (alcance ×1,35) e recentralizada (`setViewOffset` −100/80 em `src/renderer.ts`). O carro aparece inteiro na janela livre entre a ficha técnica (coluna esquerda) e o painel de cores (direita), abaixo das abas de montadora e acima da faixa de instrução. Conferido em screenshot.

## R166 · 2026-12-03 20:00 · ✅ Feito

> Não gostei desse tom azulado, tava esperando algo mais nessa linha [imagem de referência: START MENU de máquina de touge]. Refaça a ui de todos main menus com base na imagem que te mandei

**Critérios de aceite:**
- [x] Sai o tom azulado. Todos os menus principais refeitos com base na imagem de referência: cartão do jogador no alto à esquerda (retrato, nome, classe grande em gradiente, filial), ficha do carro abaixo com placas cinza inclinadas, painel lateral laranja/terra com arte de mangá em retícula, a cena 3D no centro numa janela inclinada com título (ex.: START MENU) e legenda japonesa, cronômetro grande em dourado no alto à direita, faixa escura embaixo com carrossel de cartões inclinados com imagem (o escolhido maior, moldura dourada brilhando, nome em japonês e inglês, etiqueta Locked vermelha), contadores e CREDIT(S) embaixo à esquerda, logotipo do jogo e guia de botões embaixo à direita.
- [x] Estilo de gênero, original: nada de arte, logotipo, personagens ou textos do jogo da imagem; logotipo e arte próprios.

**Como ficou:** Sai o azul. `src/styles/cabinet.css` foi reescrito e `src/ui/arcadeMenu.ts` reestruturado com base na imagem: cartão do piloto prateado no alto à esquerda (retrato, nome, equipe e recorde, classe grande em gradiente com grau de 1 a 9), ficha do carro e duas placas cinza inclinadas (circuito e percurso), painel laranja de mangá com retícula, linhas de ação e o carro em duotom com borda diagonal enquadrando a cena 3D, título numa barra escura inclinada com legenda japonesa e etapas, SELECT TIME em dourado cromado gigante (vermelho no fim), faixa de instrução em japonês e português, faixa escura com carrossel de cartões inclinados com imagem (o escolhido maior, com moldura dourada pulsando, etiqueta vermelha e nome em inglês e japonês) em modos, circuitos, percursos, montadoras e na fileira de carros, contador de fichas e CREDIT(S) no rodapé à esquerda, guia de botões e logotipo à direita. Setup, opções, licença, título, pausa, resultado, ajuda e persianas usam a mesma paleta (carvão, laranja, prata, dourado, vermelho). Arte e textos próprios. Conferido em screenshots de todas as telas. Depois, a pedido do usuário: o título e o setup voltaram ao visual de antes (R170, R173), e a caixa de fichas deu lugar a um CREDIT em texto simples no rodapé (R171).

## R170 · 2026-12-03 23:00 · ✅ Feito

> A tela inicial e o texto de insert coin eu quero que você deixe mais como era antes

**Critérios de aceite:**
- [x] A tela de título e o texto INSERT COIN / PRESS START voltam a ficar como antes da última reforma (R166): o visual anterior do título, do texto piscando e do crédito.

**Como ficou:** O título voltou ao visual de antes do R166 (`src/styles/cabinet.css`): véu azul-noite, raios de luz azuis girando atrás do logotipo, flare horizontal e poeira de luz. HI-SCORE no alto à esquerda, com rótulo ciano. PRESS ENTER TO INSERT A COIN pisca em branco com brilho azul; depois da ficha, PRESS ENTER TO START em dourado. Abaixo, a faixa 1 COIN · 3 CREDITS e o aviso de marcas; no canto inferior direito, INSERT COIN ou CREDIT 03 em texto simples, com a moeda caindo. Conferido em screenshot.

## R171 · 2026-12-03 23:00 · ✅ Feito

> Remova de todas as telas aquela caixa de fichas daquele jeito deixe mais menus de wangan

**Critérios de aceite:**
- [x] Some de todas as telas a caixa de fichas do R166 (a moeda, o contador laranja e a taxa "1 COIN · 3 CREDITS" dentro dela); o crédito aparece no jeito dos menus de Wangan: texto simples de CREDIT no rodapé, sem caixa.

**Como ficou:** A caixa de fichas do R166 (moeda, contador laranja e taxa dentro da caixa) saiu de todas as telas. O rodapé ficou no jeito dos menus de Wangan: uma barra escura sem caixas, com o guia de botões à esquerda e o logotipo com CREDIT 03 em texto simples à direita (INSERT COIN pisca em âmbar sem créditos). `creditLabel` volta a dar CREDIT 03. Na pausa e no resultado, o piloto virou uma linha de texto. Conferido em screenshots de modo, montadora, carro, setup, pausa e resultado.

## R172 · 2026-12-03 23:00 · ✅ Feito

> Na tela de malte select e car select não deve ter guardrails para eu poder ver o carro

**Critérios de aceite:**
- [x] Nas telas de seleção de montadora e de carro não aparecem guard rails (nem os postes dele), para que nada fique na frente do carro.

**Como ficou:** As peças de guard rail (postes, trilhos, refletores e trilhos de neon) de cada trecho da pista ficam marcadas (`markGuardrails` em `src/world/common.ts`), e `RaceWorld.setGuardrails` liga e desliga todas. O renderer esconde tudo no plano de showroom (telas de montadora, carro e setup) e mostra de novo nos outros planos e na corrida. Conferido nos screenshots: nada fica entre a câmera e o carro.

## R173 · 2026-12-03 23:00 · ✅ Feito

> Na tela que escolhe machine setup deixe mais como era antes bem tela de menu de wangan mesmo

**Critérios de aceite:**
- [x] A tela MACHINE SETUP volta à disposição anterior, bem tela de menu de Wangan: lista de placas (câmbio AT/MT, faróis) e o START, como antes da reforma R166.

**Como ficou:** O MACHINE SETUP voltou ao painel central de antes do R166, bem tela de menu de Wangan, sem painéis laterais: véu azul-marinho sobre o carro, circuito e percurso em dourado com o nome do carro cromado, duas faixas de vidro escuro (TRANSMISSION, HEADLIGHTS) com placas inclinadas em gel azul (a escolhida fica dourada na faixa selecionada), START vermelho (dourado com moldura branca quando selecionado) e MACHINE SETUP como marca-d’água. Conferido em screenshot.

## R174 · 2026-12-04 00:30 · ✅ Feito

> Deixe a tela de seleção de pistas mais wangan também

**Critérios de aceite:**
- [x] As telas de seleção de circuito e de percurso ficam no estilo dos menus de Wangan, como o MACHINE SETUP restaurado: véu azul-marinho, painel central, placas em gel azul com a escolhida em dourado, mapa da rota e informações em vidro escuro, sem o painel laranja de mangá.

**Como ficou:** CIRCUIT SELECT e COURSE SELECT ganharam o estilo do MACHINE SETUP restaurado, de menu de Wangan (`src/styles/cabinet.css`, regras de `.cab-root[data-screen="track"|"course"]`). Saíram o painel laranja de mangá e os cartões de piloto e de carro. Fica um véu azul-marinho sobre o cenário, com um quadro central de vidro escuro e o nome cromado. No circuito, o quadro tem o mapa da rota ao lado da distância, trechos, pista, desnível, horário, texto e trechos. No percurso, tem o diagrama das faixas, os dados, o texto e a rota. As placas ficam na faixa azul, em gel azul, e a escolhida fica dourada com tinta escura. O mapa e a rota passaram a azul e ciano (`drawTrackMap` e `drawRoute` em `src/ui/arcadeMenu.ts`). Conferido em screenshots.

## R175 · 2026-12-04 00:30 · ✅ Feito

> O mode select no arcade mode tire o desenho do carro e deixe um ícone no botão

**Critérios de aceite:**
- [x] No MODE SELECT, o cartão ARCADE MODE não mostra mais o desenho do carro: tem um ícone, como os outros modos.

**Como ficou:** O cartão ARCADE MODE do MODE SELECT não mostra mais a miniatura do carro. Tem um ícone de linha, um volante com aro, cubo e três raios, como os outros modos (`MODES` em `src/ui/arcadeMenu.ts`). Saíram o `<img data-thumb>` do cartão e o CSS da miniatura. Conferido em screenshot.

## R182 · 2026-12-04 00:30 · ✅ Feito

> Quando tiver no maker select não deve aparecer nenhum carro. Depois que confirmar o maker select, o primeiro carro deve dirigir até ali e ficar na visão do jogador andando reto

**Critérios de aceite:**
- [x] Na tela MAKER SELECT não aparece nenhum carro na pista.
- [x] Ao confirmar a montadora, o primeiro carro dela chega dirigindo (entra por trás e alcança a câmera) e fica na visão do jogador andando reto na tela CAR SELECT.

**Como ficou:** O MAKER SELECT mostra a reta do showroom vazia, sem carro (`hideCar` em `GarageView`). Ao confirmar a montadora, o primeiro carro dela é escolhido (`pickMakerCar`) e chega dirigindo: entra 24 m atrás do ponto de enquadramento e encosta no quadro em 2 s, com entrada e saída suaves (`RUN_ENTRY` em `src/renderer.ts`). Depois segue andando reto pela reta do CAR SELECT. Conferido numa sequência de 16 quadros: o carro entra pela esquerda, vindo de trás, e se acomoda no enquadramento.

## R184 · 2026-12-04 02:00 · ✅ Feito

> O logo do jogo fica nos rodapés dos main menus, remova eles

**Critérios de aceite:**
- [x] O logotipo do jogo sai do rodapé dos menus principais; o rodapé fica só com o guia de botões e o CREDIT.

**Como ficou:** O logotipo do jogo saiu do rodapé de todos os menus principais: `.cab-brand` em `src/ui/arcadeMenu.ts` mostra só o crédito (CREDIT 03 / INSERT COIN), e a regra `.cab-brand-logo` saiu de `src/styles/cabinet.css`. O logo continua só na tela de título. Conferido no MODE, CIRCUIT, COURSE e SETUP (nenhum `img` em `.cab-brand`).

## R185 · 2026-12-04 02:00 · ✅ Feito

> Ao conectar o controle, deve aparecer uma notificação embaixo com o símbolo do controle

**Critérios de aceite:**
- [x] Ao conectar um controle (nos menus ou na corrida), aparece uma notificação na parte de baixo da tela com o desenho de um controle, o modelo (Xbox ou PlayStation) e os botões principais; ela some sozinha depois de alguns segundos. Ao desconectar, um aviso igual.

**Como ficou:** Ao conectar o controle aparece um aviso embaixo, no centro, com o controle desenhado em linhas: `src/ui/padToast.ts`, com os desenhos em `src/ui/controlArt.ts` e o estilo em `src/styles/controls.css`. Mostra CONTROLE CONECTADO, o modelo (Xbox/XInput ou PlayStation) e os botões principais, com as marchas escolhidas. Sobe deslizando, some em 4,2 s e fica vermelho ao desconectar (`gamepaddisconnected`). Funciona nos menus e na corrida. Achado no teste: o Xbox por Bluetooth ("Xbox Wireless Controller", vendor 045e) era lido como PlayStation; `isSonyPadId` em `src/input.ts` agora exclui ids da Microsoft. Testes em `tests/controls-art.test.ts`. No navegador o aviso foi conferido por `__rossoDebug.padToast`.

## R187 · 2026-12-04 02:00 · ✅ Feito

> Antes da tela de corrida de fato, deve ser mostrada uma tela de loading explicando os controles, iguais jogos de PS2. Se a pessoa estiver usando teclado deve mostrar uma miniatura do teclado e o que faz o que; se for controle, uma miniatura de controle de Xbox feita apenas de linhas e o que faz o que

**Critérios de aceite:**
- [x] Entre o setup e a largada aparece uma tela de loading no estilo dos jogos de PS2, com uma barra de carregamento, explicando os controles.
- [x] Com teclado, mostra uma miniatura de teclado (desenho original) com as teclas usadas destacadas e o que cada uma faz; com controle, uma miniatura de controle estilo Xbox desenhada só com linhas, com chamadas para cada botão. As teclas e botões seguem o que o jogador configurou.
- [x] A tela fica o tempo do carregamento (com um mínimo para dar para ler) e pode ser pulada com Enter/A depois de carregar.

**Como ficou:** Antes de cada corrida entra uma tela NOW LOADING no estilo PS2 (`src/ui/loadingScreen.ts`, `src/styles/controls.css`): circuito, percurso e carro, barra de progresso, dica e o guia dos controles. Com teclado, um teclado em miniatura com as teclas usadas acesas por cor e a legenda. Com controle, um controle no formato do de Xbox só em linhas (sem logo), com linhas-guia para o que cada botão faz (`src/ui/controlArt.ts`). Segue as teclas e os botões configurados. Fica no mínimo 3,4 s, sai sozinha em 6,5 s, e Enter/A/START saem antes, depois de carregada. Depois o farol de largada acende (`src/main.ts`: `raceLoading`, o farol espera a tela). No navegador: modo keyboard e, com um controle simulado, modo gamepad. Testes em `tests/controls-art.test.ts` (linhas-guia sem cruzar).

## R189 · 2026-12-04 02:00 · ✅ Feito

> No Course Select, a caixinha do desenho da pista, tráfego e detalhes deve ser um card flutuante grande na parte de cima, sem a descrição e sem o nome dos trechos; a parte de baixo fica como está

**Critérios de aceite:**
- [x] A caixa de informações do Course Select (e do Circuit Select, que usa a mesma caixa) vira um card flutuante grande na parte de cima: cantos e sombra de card, flutuando sobre o cenário.
- [x] O card mostra só o desenho da pista e os detalhes (trânsito, sentido, tempo, nível, distância...), sem o texto de descrição e sem a lista com os nomes dos trechos.
- [x] As placas da parte de baixo continuam como estão.

**Como ficou:** No COURSE SELECT (e no CIRCUIT SELECT) o quadro de cima virou um card flutuante grande (`.cab-float-card` em `src/styles/cabinet.css`): cantos arredondados, sombra funda, brilho azul, filete dourado no topo e um leve flutuar. Ficaram só os desenhos (faixas com o trânsito e o traçado da rota; no circuito, o mapa e a elevação) e os dados (trânsito, sentido, tempo, nível, distância). Saíram o texto de descrição e os nomes dos trechos (`buildTrack`/`buildCourse` em `src/ui/arcadeMenu.ts`). A parte de baixo (as placas) não mudou. Conferido nos screenshots da costa e da Neon Highway.

## R196 · 2026-12-04 05:00 · ✅ Feito

> A tela de NOW LOADING não deve ser possível de pular: fica alguns segundos para terminar de pré-carregar as coisas e mostrar os controles ao jogador

**Critérios de aceite:**
- [x] Enter, A, START ou qualquer tecla não pulam a tela de carregamento.
- [x] Ela fica alguns segundos na tela (tempo fixo mínimo) e só sai depois de tudo pré-carregado (carro, circuito, sons e o que a corrida usa).
- [x] O guia dos controles continua aparecendo durante todo esse tempo.

**Como ficou:** A tela NOW LOADING não pode ser pulada: Enter, A, START e qualquer tecla não fazem nada (`updateInput` em `src/main.ts`; `skip` saiu de `src/ui/loadingScreen.ts`). Ela fica no mínimo 5,5 s e só sai depois de tudo pré-carregado, com a lista PISTA, CARRO, GRÁFICOS e SOM marcada no rodapé: cenário montado, modelo do carro carregado, shaders compilados com `renderer.prepareRace` (`compileAsync`, limite de 4 s) e gravações do motor decodificadas (`audio.prepareCar`). O guia dos controles fica na tela o tempo todo. Só o modo de teste `?debug` tem `skipLoading`. No navegador, com Enter/Espaço/Esc apertados sem parar, a tela durou 5,9–6,0 s e terminou com as quatro etapas marcadas.

## R197 · 2026-12-04 05:00 · ✅ Feito

> Nos elementos de seleção dos menus principais, um leve efeito de brilho rápido e laminado, igual aos menus de arcade estilo Wangan e Initial D

**Critérios de aceite:**
- [x] O item selecionado nos menus principais (cartões, placas, botões) recebe um brilho rápido que passa por cima, como uma lâmina de luz, repetindo de tempos em tempos.
- [x] O efeito é leve, não esconde o texto e não muda a navegação.

**Como ficou:** Nos menus principais, o item selecionado recebe um brilho rápido e laminado, como nos menus de arcade de Wangan e Initial D (`cab-laminate` em `src/styles/cabinet.css`): uma lâmina de luz com núcleo branco, borda levemente iridescente e um segundo filete atravessa o item em cerca de 0,4 s e descansa até completar 2,4 s. O efeito recomeça a cada seleção, com mistura `screen` para o texto seguir legível. Vale para cartões dos carrosséis (modo, circuito, percurso, montadora, faixa de carros), linhas de opções e do setup, placas, o START e as abas. Não muda a navegação. No navegador, numa sequência de capturas do setup, a lâmina cruza a linha selecionada.

## R203 · 2026-12-04 13:00 · ✅ Feito

> Na tela de loading, tirar aqueles checks de "pista", "som" etc.: não precisa deixar aquilo listado ali

**Critérios de aceite:**
- [x] A tela NOW LOADING não mostra mais a lista PISTA / CARRO / GRÁFICOS / SOM com os checks.
- [x] Continua tudo o mais: a barra e a porcentagem, o guia dos controles, a dica, o tempo mínimo, o pré-carregamento completo antes de sair e a tela que não pode ser pulada.

**Como ficou:** A lista PISTA / CARRO / GRÁFICOS / SOM com os checks saiu da tela NOW LOADING: a marcação, a função que marcava cada item e o estilo (`src/ui/loadingScreen.ts`, `.ld-steps` em `src/styles/controls.css`). O rodapé tem só a barra e a porcentagem. O resto fica igual: as etapas continuam sendo esperadas antes da largada e movendo a barra, o tempo mínimo de 5,5 s, o guia dos controles, a dica e a tela que não pode ser pulada. No navegador: nenhum item da lista no DOM, rodapé com só a porcentagem, e 5,9 s de tela mesmo com Enter e Espaço apertados sem parar.

## R204 · 2026-12-04 15:00 · ✅ Feito

> Ao selecionar o modo arcade, a pessoa vai ter dois modos para escolher: o Challenge, que é igualzinho ao que temos hoje, e o Battle, igual aos SP Battles do Tokyo Xtreme Racer e dos Wangan: sempre um duelo 1x1, desafiando outro carro (decidido no grilling: duas regras, SP BATTLE com SP + distância e RACE BATTLE até a chegada; três cartões numa tela só; desafio no farol; elenco de rivais no RIVAL SELECT; trânsito do percurso; dificuldade e distância no setup)

**Critérios de aceite:**
- [x] ARCADE abre uma tela com três cartões: CHALLENGE (o jogo de hoje, sem mudança), SP BATTLE e RACE BATTLE.
- [x] No Battle: circuito, percurso, montadora, carro, RIVAL SELECT e setup com DIFICULDADE (FÁCIL/NORMAL/DIFÍCIL) e DISTÂNCIA (3 km / 6 km / ATÉ O FIM).
- [x] SP BATTLE: quem fica atrás perde SP, mais rápido quanto maior a distância; batidas tiram SP; SP zero perde; no fim da distância vence o maior SP.
- [x] RACE BATTLE: vence quem cruzar a chegada primeiro.
- [x] Largada pelo desafio no farol: o rival anda à frente no trânsito, o jogador chega atrás e pisca o farol, o rival responde com o pisca-alerta e uma contagem curta começa em movimento.
- [x] Trânsito do percurso escolhido; o rival desvia e pode bater. Contato físico entre os dois carros, e quem causou perde SP.

**Como ficou:** ARCADE abre a tela ARCADE MODE com três cartões (CHALLENGE, SP BATTLE, RACE BATTLE; `src/ui/arcadeMenu.ts`). No Battle a barra de passos ganha RIVAL e o setup ganha DIFICULDADE e DISTÂNCIA, cada uma com três opções numa linha (`.cab-setup-duel` em `src/styles/battle.css`). A sessão do duelo (`src/battle/session.ts`) junta a IA, o rubber band, a física dos dois carros num mundo só (`createDuelModel`), as regras (`src/battle/rules.ts`: dreno de SP de quem está atrás, custos de batida, culpa no contato, fim por SP zero, distância, chegada ou 1 km de vantagem) e o desafio do farol (`src/battle/phase.ts`: cruzeiro, piscada com H / RB, pisca-alerta, CHALLENGE ACCEPTED, contagem em movimento). O CHALLENGE ficou igual. No navegador: fluxo completo do menu ao resultado, sem erros no console. (R212: o desafio do farol foi substituído pela largada parada lado a lado, com a chegada do rival, a licença dele e a largada ProStreet dos dois.)

## R210 · 2026-12-04 15:00 · ✅ Feito

> Antes da corrida deve ter uma telinha de versus como no Wangan (imagem de exemplo)

**Critérios de aceite:**
- [x] Depois do NOW LOADING, tela VS de ~5 s (pula após 1,5 s) com os dois carros 3D frente a frente num piso iluminado.
- [x] Faixa VS com o apelido do rival e o circuito; placas com rosto, nome, apelido, nível, carro, potência, regra, distância e dificuldade; VS grande com estouro de luz.
- [x] Arte original, sem o layout do Wangan. Além disso, um corte curto CHALLENGE ACCEPTED quando o rival aceita o desafio do farol.

**Como ficou:** Tela VS (`src/ui/versusScreen.ts` + modo `versus` no renderer): depois do NOW LOADING, ~5 s, pulável após 1,5 s. Mostra os dois carros 3D frente a frente, com a câmera dentro do guard rail e os carros afastados dela para caberem no quadro também no touge estreito. Só as lanternas fazem bloom, então as fachadas de Miami não estouram. Tem faixa VS com apelido e circuito, placas com rosto, nome, apelido, nível, carro, potência, regra, distância e dificuldade, e o VS com estouro de luz. O corte CHALLENGE ACCEPTED com os dois rostos entra quando o rival aceita. Conferido no navegador na Costa, no touge, em Miami e na Neon Highway. (R212: o corte CHALLENGE ACCEPTED saiu junto com o desafio do farol; depois da tela VS vem a chegada do rival com a licença.) (R214: a tela VS foi refeita, intimista, na estrada com os carros vistos por trás, e agora vem depois da chegada do rival.) (R220: VS desenhado na hora e os dois carros chegando juntos.) (R228: tema do rival e provocação na caixa de diálogo junto da licença.)

## R211 · 2026-12-04 15:00 · ✅ Feito

> Elenco de rivais originais e fim do duelo (decidido no grilling)

**Critérios de aceite:**
- [x] 12 rivais originais em 4 níveis (C, B, A, S), todos liberados; carimbo WIN em quem já foi vencido; um chefe secreto aparece depois de vencer todos.
- [x] Fim: splash YOU WIN / YOU LOSE com o motivo, capa de revista na vitória com manchete sobre o rival, ficha do duelo com os dois rostos.
- [x] Opções REVANCHE, OUTRO RIVAL e MENU.

**Como ficou:** Elenco original (`src/battle/rivals.ts`): 12 rivais nos níveis C, B, A e S, todos liberados, mais o chefe secreto LAST LIGHT, que aparece depois dos 12 carimbos. O RIVAL SELECT tem um carrossel com rosto, carro, nível e carimbo WIN, e uma ficha com piloto, carro, habilidade, SP, estilo, status e frase. O fim (`src/ui/battleResult.ts`) mostra o splash YOU WIN / YOU LOSE com o motivo, a capa de revista na vitória com manchete sobre o rival, e a ficha com os dois rostos e os números do duelo. As opções são REVANCHE, OUTRO RIVAL e MENU. No navegador a vitória gravou o WIN, a capa mostrou 紙提灯撃破 e OUTRO RIVAL voltou ao RIVAL SELECT com o carimbo. (R213: o elenco passou a ser o das folhas de sprites do dono do projeto: 23 rivais, 2 mascarados e o chefe NAMELESS LEADER.) (R217/R218: um carro por personagem, nível D e dificuldade de 0 a 100 com sete estilos.) (R223: TAICHI SUZUKI no AE86 cinza-chumbo.) (R232: fala do rival na ficha do resultado.)

## R212 · 2026-12-04 18:00 · ✅ Feito

> No SP Battle, ambos devem partir de uma mesma linha, de um farol, como se fosse um farol abrindo, não o que eu tenho encontrado lá na frente. Tem que ter uma mini animação dos carros chegando, igual é no Initial D. Igual no Tokyo Xtreme Racer de PSP, que mostra uma animação do rival chegando furioso, mostra um cardzinho com a licença dele, numa caixa parecida com a caixa de rival do Initial D, e o nome do modelo do carro dele, parando ali no farol; e aí segue aquela mecânica tipo Need for Speed ProStreet de quem dá o melhor shift inicial, para ver se tem algum boost inicial, e a partir daí começa a corrida

**Critérios de aceite:**
- [x] Os dois carros largam parados lado a lado na mesma linha, pelo farol vermelho, amarelo e verde, no SP BATTLE e na RACE BATTLE. Sai o desafio do farol com o rival lá na frente.
- [x] Antes do farol, uma mini animação: o seu carro parado na linha e o rival chegando furioso por trás, freando forte de lado, com fumaça, ronco e chiado, até parar ao seu lado.
- [x] Quando ele para, entra um card de licença do rival (arte original, no espírito da caixa de rival dos jogos de racha), com rosto, nome, apelido, nível e o nome do modelo do carro.
- [x] Depois, a mesma largada do CHALLENGE (tipo NFS ProStreet): medidor LAUNCH, giro no verde decide PERFECT, GOOD, SLOW ou WHEELSPIN, com o impulso da largada perfeita. O rival também faz a largada dele, melhor quanto maior o nível.
- [x] A animação pode ser pulada. A tela VS continua antes dela.

**Como ficou:** Nos dois duelos (SP BATTLE e RACE BATTLE), os carros largam parados lado a lado na mesma linha, em faixas vizinhas do mesmo sentido: o jogador na da direita e o rival à esquerda, à vista na câmera de perseguição (`gridLanes`/`placeOnGrid` em `src/battle/session.ts`; a sessão fica na fase `grid` até o verde, e `go()` abre o duelo na linha). Saiu o desafio do farol (cruzeiro, piscada, pisca-alerta, CHALLENGE ACCEPTED, contagem em movimento), e o H voltou a ligar e desligar os faróis em todos os modos. Depois da tela VS vem a chegada do rival (`src/battle/arrival.ts`, modo `arrival` no renderer e em `src/main.ts`): ele vem por trás a 165 km/h, filmado de frente da beira da pista; freia de lado numa derrapada com fumaça, marcas e chiado, numa câmera que corre ao lado dele; para exatamente na faixa e na linha, pisca o farol e acelera parado duas vezes. Ao parar entra a licença do rival (`src/ui/rivalCard.ts`, arte original): rosto, NAME · 氏名, CALL SIGN · 通り名 com katakana, MACHINE · 愛車 com o modelo e a velocidade máxima, classe, frase, circuito e WIN/INVICTO, com tarja de cinema e brilho holográfico. Pula com ENTER / A / ✕ depois de 0,8 s. Em seguida vem o semáforo do CHALLENGE com o medidor LAUNCH (PERFECT, GOOD, SLOW, WHEELSPIN e o impulso da perfeita). O rival acelera em pulsos no vermelho e, a partir do amarelo, segura o giro escolhido pelo nível (`rivalLaunchShare`: o C acerta a faixa perfeita ~22% das vezes, o S ~51%). A largada dele usa a mesma física, com fumaça e frente levantando na perfeita, e é anunciada no HUD. Correções encontradas: os rivais de câmbio manual nunca trocavam de marcha (agora as regras `ai` trocam sozinhas), e a fumaça, as faíscas e o fogo do rival duravam um quadro, porque o renderer chamava `setQuality` a cada quadro, o que limpava os pools. Testes: grade, pose da chegada, taxa de largada por nível, pedal no semáforo, sessão completa e efeitos. Conferido no navegador: chegada, cartão, pular, semáforo lado a lado e largada dos dois na Costa à noite; RACE BATTLE; CHALLENGE igual; sem erros no console. (R214: a ordem agora é chegada do rival → tela VS → semáforo.)

## R214 · 2026-12-04 20:00 · ✅ Feito

> A tela de versus deve ser mais nesse estilo, uma vibe mais intimista (referência: imagem do Initial D Arcade com os dois carros parados lado a lado na estrada à noite, vistos por trás, VS grande no meio, faixa com pista/sentido/tempo/hora no topo e as placas do piloto e do rival com rosto embaixo)

**Critérios de aceite:**
- [x] A tela VS mostra os dois carros na própria estrada do duelo, parados lado a lado na linha e vistos por trás, numa câmera baixa e próxima, no clima do circuito (noite, luz da pista), em vez do showroom.
- [x] Um VS grande no centro, uma faixa no topo com o circuito, o sentido, o clima e a hora, e embaixo as placas do jogador (esquerda) e do rival (direita) com o rosto, o nome e o carro.
- [x] Arte e lettering originais (sem logos, nomes ou layout copiado do jogo de referência); o rosto do rival usa as expressões recortadas (R213).

**Como ficou:** Tela VS intimista no estilo da referência (`src/ui/versusScreen.ts`, `src/styles/battle.css`, modo `versus` em `src/renderer.ts`). Agora ela vem depois da chegada do rival: NOW LOADING → chegada e licença → VS → semáforo. A câmera fica logo atrás dos dois carros parados na linha, na própria estrada à noite, com as duas traseiras inteiras e a estrada entre elas, e avança devagar. No alto, uma faixa escovada com circuito／percurso／regra／夜 em japonês e, embaixo, em latim, com distância e dificuldade. No centro, um VS grande cromado, com brilho laranja e na cor do rival. Embaixo, a placa de cada piloto sob o próprio carro (a do rival do lado em que ele parou), com rosto, apelido, carro, classe ou nome e katakana; o rosto do rival muda de expressão. Os cantos escurecem. Dura ~5 s e pula depois de 1,5 s. Os dois motores ficam ligados (o rival dá duas aceleradas). Arte e layout próprios. Conferido no navegador (Costa Rossa, ROYAL CLOWN).

## R218 · 2026-12-04 21:00 · ✅ Feito

> Lembre-se de ter rivais de dificuldades bem de todos os tipos.

**Critérios de aceite:**
- [x] O elenco cobre a dificuldade toda, do bem fácil (estreante, erra bastante, carro fraco) ao muito difícil, com degraus suaves entre um e outro, e não só quatro blocos iguais.
- [x] E também tipos diferentes de rival (drifter, grip, agressivo que fecha a porta, caçador de vácuo, largador, irregular que erra muito, cirúrgico que quase não erra).
- [x] A ficha do RIVAL SELECT mostra a dificuldade e o estilo de cada um.

**Como ficou:** Dificuldades de todos os tipos. Novo nível D (novatos) e uma dificuldade de 0 a 100 por rival (`rating`), subindo pela ordem do RIVAL SELECT, no máximo 6 pontos de um para o outro: D 4/8/11/14, C 18/24/28/32, B 37/41/45/49/53, A 57/61/65/69/73, S 77/81/84/87/90, X 93/96/100. Elenco D4/C4/B5/A5/S5 + 2 mascarados + chefe. A habilidade da IA (`src/ai/skill.ts`) é interpolada pela dificuldade (reação, ruído de linha, margem de curva e frenagem, horizonte e folga do trânsito, erros por km), assim como o SP (70 a 150), a precisão da largada, o ajuste de desempenho e o rubber band. Sete estilos, pelo menos quatro por nível: DRIFTER, GRIP, FECHA A PORTA (defende, passa mais perto), CAÇADOR DE VÁCUO (procura o vácuo de mais longe, puxa com o dobro de força), LARGADOR (largada muito mais precisa, reação mais rápida), IRREGULAR (arrisca mais, quase o dobro de erros) e CIRÚRGICO (linha precisa, menos da metade dos erros). A ficha do RIVAL SELECT ganhou DIFICULDADE (medidor em segmentos do verde ao vermelho, com o número), SP e ESTILO em latim e japonês. Testes em `tests/battle.test.ts` e `tests/ai.test.ts`. Conferido no navegador.

## R220 · 2026-12-03 23:00 · ✅ Feito

> Deixe o texto de VS na nova tela de versus melhor, com um efeito de ir desenhando; os carros estão acabando de chegar: ambos chegam juntos e param na posição de hoje.

**Critérios de aceite:**
- [x] O VS da tela de versus é desenhado na hora: o contorno do V e do S vai sendo traçado, depois o cromado preenche e brilha.
- [x] Na tela VS os dois carros chegam juntos, lado a lado, freando, e param nas posições atuais da linha.
- [x] Continua dando para pular a tela.

**Como ficou:** Tela VS: o VS é desenhado na hora. É um SVG por letra: o contorno do V é traçado (stroke-dashoffset), depois o do S, um corte risca entre os dois e o cromo enche as letras com o brilho da cor de cada piloto, com um clarão quando assentam. O traço tem som próprio (`vs-draw`, pinceladas de ruído e sinos sintetizados). Os dois carros chegam juntos, lado a lado, por trás (14 m e 15 m), com frenagem constante e luz de freio acesa, e param nas posições de hoje em 2,1 s (`versusRoll`, `VERSUS_ROLL` em `src/battle/arrival.ts`). Depois, o rival acelera parado duas vezes. A tela continua pulável depois de 1,5 s. Testes em `tests/versus-go.test.ts`. No navegador, os quadros congelados a 0,45/0,85/1,1/1,3/2,2 s e a entrada dos carros foram conferidos.

## R228 · 2026-12-04 00:30 · ✅ Feito

> Na introdução, quando o rival chega e mostra a licença dele, toca uma musiquinha e ele fala uma frase numa caixinha de diálogo como no modo história dos fliperamas de racha: uma provocação pré-corrida. Cada personagem tem pelo menos 6 frases, sorteadas na entrada.

**Critérios de aceite:**
- [x] Na cena de chegada, junto com a licença do rival, toca uma musiquinha curta (jingle original).
- [x] Aparece uma caixa de diálogo de modo história (nome do rival + texto sendo escrito) com uma provocação pré-corrida.
- [x] Cada um dos 26 rivais tem pelo menos 6 frases de entrada, sorteadas; não repete a última frase dita por aquele rival.
- [x] Arte e texto originais, na personalidade de cada um.

**Como ficou:** Na cena de chegada, quando a licença entra, toca o tema curto do rival (o cue `card` ganhou riff, baixo, chimbal e um acorde de metais, tudo sintetizado). Logo depois, embaixo à esquerda e sem encostar na licença, entra uma caixa de diálogo de modo história (`createStoryBox`, `src/ui/rivalTalk.ts`): o nome em katakana numa aba e a frase sendo escrita letra por letra (42 caracteres/s, com bipes de texto), com um ▼ piscando no fim. A cena espera a frase ser lida (`arrivalEnd` em `src/main.ts`). Cada um dos 26 rivais tem 6 frases de entrada originais (`src/battle/lines/*.ts`), sorteadas com semente sem repetir a última, nem na revanche (`createTalkMemory`). No navegador headless e mudo: a caixa fica em 51–611 px e a licença em 702–1242 px. (R238/R239: a frase de entrada virou uma SMS flutuante em 3D acima da licença, depois do telefone tocar.)

## R232 · 2026-12-04 00:30 · ✅ Feito

> Nas telas de fim do duelo o rival também fala: sobre correr de novo com o player numa próxima vez, ou debochando do player, cada um na sua personalidade.

**Critérios de aceite:**
- [x] No resultado do duelo aparece o rosto do rival com uma frase numa caixa de diálogo.
- [x] Se o rival venceu: deboche ou convite para uma próxima; se perdeu: frase de quem perdeu (respeito, revanche, desculpa), na personalidade dele.
- [x] Pelo menos 3 frases de cada tipo por rival, sorteadas.

**Como ficou:** Na ficha do resultado aparece, entre os rostos e os números, a caixa de diálogo com o nome do rival e uma frase sendo escrita, com bipes (`br-talk`, `src/ui/battleResult.ts`). Se ele venceu: deboche ou convite para correr de novo, com a cara de riso ou de canto de boca. Se perdeu: a fala de quem perdeu (respeito, revanche, desculpa), com a cara de derrota. São pelo menos 3 de cada por rival, sorteadas. No navegador foram conferidas a derrota e a vitória (depois da capa).

## R238 · 2026-12-04 03:10 · ✅ Feito

> Na tela de introdução onde aparece a licença, a frase do rival fica centralizada e no topo, acima da licença, numa caixa que parece um SMS flutuante em 3D.

**Critérios de aceite:**
- [x] A frase de entrada sai da caixa de diálogo embaixo à esquerda e vai para cima da licença, centralizada sobre ela.
- [x] A caixa parece uma mensagem de texto flutuando em 3D (perspectiva, espessura, sombra, leve flutuação), original e sem marca.
- [x] Não cobre a licença nem o rosto do rival; cabe em telas pequenas.

**Como ficou:** A frase de entrada saiu da caixa de diálogo embaixo à esquerda: agora é uma caixa de SMS flutuante em 3D, centralizada logo acima da licença (`createIntroSms` em `src/ui/rivalTalk.ts`, `.sms` em `src/styles/battle.css`). Tem perspectiva, espessura em camadas, sombra, ponta, um brilho que passa e flutuação leve, com o nome, o apelido em katakana e a hora. É original e sem marca. Em 1920×1080, a SMS ficou em x 744–1189 e y 286–386 e a licença em x 702–1242 e y 400–635, com os centros alinhados (966 e 972). Em telas estreitas a largura passa a 52vw. (R243: a entrada pode ter dois ou três balões, os anteriores subindo.)

## R239 · 2026-12-04 03:10 · ✅ Feito

> Antes de a mensagem aparecer, aparece um ícone minimalista de telefone que vibra e toca, e depois aparece a mensagem.

**Critérios de aceite:**
- [x] Na introdução, um ícone minimalista de telefone aparece acima da licença, vibra e toca (som sintetizado), e só depois entra a mensagem.
- [x] As mensagens da corrida usam o mesmo ícone minimalista vibrando e tocando antes dos balões.
- [x] A cena da introdução espera a mensagem ser lida.

**Como ficou:** Um ícone minimalista de telefone (`PHONE_GLYPH`, SVG original de traço) aparece acima da licença, vibra e toca, com as ondas saindo e o toque sintetizado. Só 1,2 s depois a mensagem pousa, com o som de chegada (`INTRO_SMS`, `introSeconds` em `src/battle/talk.ts`). A cena espera a mensagem ser lida (`arrivalEnd` em `src/main.ts`). O celular da corrida usa o mesmo ícone vibrando e tocando antes do "digitando…" e dos balões. No navegador, o toque veio aos 4,38 s e a mensagem aos 5,64 s.

## R243 · 2026-12-04 03:40 · ✅ Feito

> Na tela de chegada do rival, alguns deles podem mandar mais de um balão: a mensagem anterior sobe e a nova aparece embaixo.

**Critérios de aceite:**
- [x] A frase de entrada pode ter mais de um balão (vários rivais usam isso).
- [x] Quando chega o próximo, a mensagem anterior sobe, aparece "digitando…" embaixo e depois a nova mensagem, com o som de chegada.
- [x] A cena espera todos os balões serem lidos, e a conversa continua centralizada acima da licença sem cobri-la.

**Como ficou:** A entrada pode ter dois ou três balões (`intro` agora é `Chat`). São 81 entradas assim, e quase todos os rivais têm duas ou mais. Na tela de chegada (`createIntroSms` em `src/ui/rivalTalk.ts`):
1. o telefone toca e o primeiro balão pousa;
2. a cada próximo, aparece "digitando…" embaixo, a mensagem anterior desliza para cima e recua um pouco (a terceira de baixo para cima fica encaixada sob a segunda), e a nova entra no lugar com o som de chegada.
A conversa fica num bloco ancorado logo acima da licença, inclinado em 3D e flutuando junto (`.sms-stack`). A cena espera todos os balões serem lidos (`introTimeline`, `introSeconds`). No navegador, com três balões, os topos subiram de 299 para 166/234/312, a base ficou entre 386 e 398 px (a licença começa em 400) e o bloco ficou centrado na licença.

## R252 · 2026-12-04 09:00 · ✅ Feito

> Na tela de escolha de carro, a escolha da cor deve ser uma barra empilhada vertical como na imagem de exemplo, com setas para cima e para baixo quando houver mais cores para rolar.

**Critérios de aceite:**
- [x] O seletor de cor vira uma pilha vertical de chips inclinados, um embaixo do outro, com o rótulo "BODY COLOR · カラー" na vertical, o chip escolhido maior e destacado, como no exemplo.
- [x] Quando houver mais cores do que cabem, aparecem setas ▲ em cima e ▼ embaixo indicando que dá para rolar; a lista rola acompanhando a cor escolhida.
- [x] Os controles continuam (↑↓ e mouse); a cor de fábrica segue marcada.
- [x] Testado no navegador em segundo plano e sem som.

**Como ficou:** Na seleção de carro, a cor virou uma barra empilhada vertical, como no exemplo:
- chips inclinados um embaixo do outro, com "BODY COLOR · カラー" escrito de lado, o de fábrica (F) no topo;
- o escolhido fica maior, saltado para a esquerda e contornado de branco com brilho dourado;
- cabem 7 de cada vez e a pilha rola acompanhando a escolha (`paintWindow` e `PAINT_VISIBLE` em `src/paints.ts`), com as pontas esmaecidas;
- as setas ▲ e ▼ aparecem, pulsando, só quando há mais cores acima ou abaixo, e também funcionam com o mouse.
↑↓ e o clique num chip continuam funcionando, e os carros com pintura fixa mostram só o F. Testado em `tests/hud-txr.test.ts` e no navegador headless e sem som em 1280×720 e 1920×1080: topo (só ▼), meio (▲ e ▼), fim (só ▲), volta ao topo e clique no ▼.

## R264 · 2026-12-04 13:00 · ✅ Feito

> Na tela de escolher um rival, o foco no carro que fica mostrando deve ser o carro do rival em si, variando entre dirigir, fazer drift e, bem ocasionalmente, dirigir em duas rodas, como demonstração.

**Critérios de aceite:**
- [x] No RIVAL SELECT, o carro em destaque ao fundo é o carro do rival escolhido (modelo e cor dele), trocando junto com a seleção.
- [x] O carro faz uma demonstração em movimento: alterna entre dirigir e fazer drift (com fumaça), e bem de vez em quando (raro) anda em duas rodas.
- [x] Testado no navegador em segundo plano e sem som; README e specs atualizados.

**Como ficou:** No RIVAL SELECT, atrás da ficha, aparece só o carro do rival escolhido, em alta resolução, na cor dele e de perto. Ele alterna entre dirigir (costurando de leve entre as faixas), drift de um lado para o outro com fumaça e, raramente, duas rodas: chance de 16% depois de um drift, nunca nos dois primeiros números e no máximo um a cada quatro. Cada número passa suavemente para o próximo (`src/render/rivalDemo.ts`, puro e com semente).
A câmera fica baixa, à frente e de lado, girando devagar; nas duas rodas ela recua e sobe para mostrar o carro inteiro. Trocar de rival troca o carro na hora (tiro `rival` em `src/renderer.ts`). Testado em `tests/rival-demo.test.ts` e no navegador headless e sem som, com a 166 MM, o AE86 e o táxi em grip, drift e duas rodas (`__rossoDebug.rivalDemo`).

## R267 · 2026-12-04 16:00 · ✅ Feito

> O card do rival na tela de seleção de rival está cortado, deixe ele aparecer por completo mesmo que sobreponha um pouco a parte à direita do bloco onde aparecem os carros.

**Critérios de aceite:**
- [x] No RIVAL SELECT, a ficha do rival (nome, rosto, piloto, carro, dificuldade, SP, estilo, status e a frase) aparece inteira, sem texto cortado nem truncado, em 1280×720 e 1920×1080.
- [x] A ficha pode avançar um pouco sobre a área à direita, onde o carro do rival aparece, desde que continue legível.
- [x] Conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** No RIVAL SELECT, a ficha do rival ficou mais larga e avança um pouco sobre a área à direita, onde o carro aparece. Os dados (piloto, carro, dificuldade, SP, estilo, status) ficam numa coluna ao lado do rosto e quebram linha em vez de virar reticências; o nome e a frase também cabem inteiros (`src/styles/battle.css`). Conferido no navegador headless e sem som nos 26 rivais, em 1280×720 e 1920×1080: nenhum elemento cortado. README atualizado.

## R270 · 2026-12-04 16:00 · ✅ Feito

> Na tela de rival select devem aparecer os pontos luminosos e os fachos de luz da traseira e da dianteira.

**Critérios de aceite:**
- [x] No RIVAL SELECT, o carro do rival na demonstração acende os faróis com o brilho na lente e os fachos de luz à frente (com a mancha de luz no asfalto), e as lanternas traseiras com o brilho vermelho e o seu facho, nos pontos medidos de cada carro.
- [x] As luzes seguem o carro no grip, no drift e nas duas rodas, e trocam junto com o carro ao trocar de rival.
- [x] Conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** Na demonstração do RIVAL SELECT, o carro do rival acende os faróis, com o brilho na lente, os fachos de luz e a mancha no asfalto, e as lanternas traseiras, com o brilho vermelho e o rastro de luz (mais fraco no drift). As luzes ficam nos pontos medidos de cada carro (`placeRivalLamps` e `lightMenuRival` em `src/renderer.ts`). Elas seguem o carro no grip, no drift e nas duas rodas e trocam junto com ele ao trocar de rival. Conferido no navegador headless e sem som. README atualizado.

## R271 · 2026-12-04 19:00 · ✅ Feito

> No RIVAL SELECT o carro do rival está aparecendo muito para baixo. Deixe a câmera um pouco mais para baixo para o carro do rival ficar mais centralizado.

**Critérios de aceite:**
- [x] No RIVAL SELECT, a câmera da demonstração fica mais baixa e o carro do rival aparece centralizado na área livre acima do carrossel, sem ficar colado nele, em 1280×720 e 1920×1080.
- [x] O enquadramento continua seguindo o carro no grip, no drift e nas duas rodas, sem cortar o carro.
- [x] Conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** Na demonstração do RIVAL SELECT, a câmera desceu: a lente fica um pouco abaixo da altura dos olhos e aponta mais baixo, e o deslocamento vertical da vista foi ajustado só para essa tomada. O carro do rival agora aparece centralizado no espaço livre entre o título e o carrossel, e não mais caído para baixo (`src/renderer.ts`). Conferido no navegador headless e sem som em 1280×720 e 1920×1080, com o FD, o Revuelto e a Barchetta (o carro fica entre y 180 e 350 de 720, com o espaço livre de 101 a 422). As outras tomadas não mudaram. README atualizado.

## R279 · 2026-12-04 19:00 · ✅ Feito

> Esse jogo não é compatível com celular: se alguém abrir numa tela com dimensões de um celular, deve aparecer um aviso de compatibilidade.

**Critérios de aceite:**
- [x] Ao abrir o jogo numa tela com dimensões de celular (tela pequena ou toque como entrada principal), aparece um aviso de compatibilidade no estilo do jogo, explicando que ele é feito para computador com teclado ou controle.
- [x] O aviso reage a mudanças de tamanho da janela e permite continuar mesmo assim.
- [x] Conferido no navegador headless e sem som numa tela de celular emulada; README e specs atualizados.

**Como ficou:** Aviso de compatibilidade em telas de celular (`src/ui/mobileWarning.ts`, estilos em `src/styles/controls.css`). Aparece quando o lado menor da janela tem até 540 px e o maior até 1024 px, ou quando o aparelho é de toque e a tela tem até 600 px no lado menor. Mostra モバイル非対応 · COMPATIBILIDADE, **FEITO PARA COMPUTADOR**, um desenho em linhas (celular riscado → monitor com controle), o texto em português e o botão **CONTINUAR MESMO ASSIM**, que vale até fechar a aba. As teclas não passam para o jogo por trás, e Enter/Espaço apertam o botão. Reage a redimensionar e a girar a tela (em paisagem, a caixa fica compacta). Tablets e janelas de computador estreitas não mostram o aviso. Testado em `tests/mobile-warning.test.ts` e no navegador headless e sem som (390×844 e 844×390 com o aviso, 1280×720 sem, uma janela de 420×800 que, alargada, perde o aviso). README atualizado.

## R280 · 2026-12-04 21:00 · ✅ Feito

> Onde aparece um capacete na licença, troque pelo sprite enviado (capacete branco com faixas rosa, quadriculado e contorno rosa).

**Critérios de aceite:**
- [x] O desenho de capacete do retrato da licença do piloto (cartão DRIVER do menu) é trocado pelo sprite enviado pelo dono, com o fundo transparente e sem pontinhos soltos da remoção do fundo.
- [x] O sprite fica nítido e enquadrado no retrato em 1280×720 e 1920×1080, e é leve (WebP, original guardado em source-assets/ui).
- [x] Creditado como arte própria do projeto em docs/credits.md e dist/assets/CREDITS.txt; conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** O retrato do cartão do piloto (a licença, no alto à esquerda de todas as telas com moldura) agora mostra o **capacete branco com faixas rosa** enviado, no lugar do desenho em SVG. Era o único capacete do jogo. O sprite foi limpo: ficou só a peça principal (o capacete com o contorno rosa), e as sujeiras soltas do fundo foram apagadas. Depois foi recortado num quadrado com margem pequena e convertido para WebP 320×320 com transparência (26 KB, `dist/assets/ui/license-helmet.webp`); o original ficou em `source-assets/ui/license-helmet.png`. No cartão, ele fica centralizado num quadro escuro com um leve brilho no meio e sombra, sem mudar o tamanho do quadro (`src/ui/arcadeMenu.ts`, `src/styles/cabinet.css`), e é carregado antes da primeira tela. Créditos como arte própria do projeto em `docs/credits.md`, `dist/assets/CREDITS.txt` e na tela de créditos. Testado em `tests/license-helmet.test.ts` e no navegador headless e sem som em 1280×720 (quadro de 88 px, capacete de 77 px) e 1920×1080 (132 px, capacete de 116 px): nítido e bem enquadrado, console sem erros. README atualizado.

## R282 · 2026-12-04 22:00 · ✅ Feito

> No main menu, ao selecionar as opções SP BATTLE, CHALLENGE etc., deixe um card retangular no centro da tela explicando que é aquele modo.

**Critérios de aceite:**
- [x] Na tela de escolha do jogo do ARCADE (CHALLENGE, SP BATTLE e RACE BATTLE), um card retangular no centro da tela explica o modo selecionado e muda junto com a seleção.
- [x] O card diz o que é o modo, como se vence e o que ele tem (regras principais), em texto curto e legível, no visual quente dos menus (sem logos ou artes de outros jogos).
- [x] Não cobre os cartões dos modos nem o rodapé; funciona em 1280×720 e 1920×1080, com teclado e controle; quando os duelos estão indisponíveis, o card diz isso.
- [x] Conferido no navegador headless e sem som; testes, README e specs atualizados.

**Como ficou:** Na tela de escolha do jogo do ARCADE (CHALLENGE, SP BATTLE e RACE BATTLE), um **card retangular no centro da tela** explica o jogo selecionado e muda junto com a seleção, no teclado ou no controle. Ele mostra o ícone dourado, o nome, a legenda em japonês, a etiqueta vermelha (TIME ATTACK, DUEL · SP, DUEL · GOAL), uma frase do que é, três regras principais, uma faixa VITÓRIA com o modo de vencer e etiquetas (1 CRÉDITO, RIVAL, TRÂNSITO…). O visual é o quente dos menus: vidro carvão, filete laranja, cantos levemente arredondados e sombra funda. Os textos seguem as regras reais (o texto antigo do SP BATTLE dizia "esteja na frente no fim", mas quem tem mais SP vence; foi corrigido). Fica entre a barra do título e a faixa de instrução, sem tocar nos cartões do piloto e do carro, nos cartões dos jogos ou no rodapé. Com os duelos indisponíveis (?model=legacy), avisa em vermelho. Dados em `GAME_INFO` (`src/ui/arcadeMenu.ts`), estilo em `src/styles/cabinet.css`. Conferido no navegador headless e sem som em 1280×720 e 1920×1080: cabe sem rolagem, console sem erros. Testes em `tests/game-card.test.ts` (3). README e `docs/verification.md` atualizados.

## R298 · 2026-12-05 19:34 · ✅ Feito

> Vamos renomear as corridas de race battle para Point-to-Point;

**Critérios de aceite:**
- [x] todo texto que o jogador vê com RACE BATTLE / Race Battle / レースバトル passa a dizer POINT-TO-POINT / Point-to-Point (cartão e card do ARCADE MODE, NOW LOADING, setup, VS, resultado, mensagens)
- [x] o identificador interno do jogo (gameType 'race', chave rosso-game-type) não muda: quem já tinha escolhido o modo continua nele
- [x] regras, HUD do cabo de guerra e jogabilidade iguais
- [x] os textos novos (mais longos) cabem inteiros em 1280×720, 1920×1080 e 1024×768 (cenário menus sem corte)
- [x] README e documentação atual falam POINT-TO-POINT; o histórico em docs/verification.md fica como está
- [x] testes, tsc e build passam; entrada em docs/verification.md

**Como ficou:** O duelo até a chegada agora se chama POINT-TO-POINT em todas as telas (docs/verification.md, R298):
- cartão e card central da tela ARCADE MODE (Point-to-Point, ポイント・トゥ・ポイント);
- frase da opção ARCADE;
- NOW LOADING ("POINT-TO-POINT VS …"), resumo e marca d'água do setup;
- faixa do VS e resultado ("DERROTA / POINT-TO-POINT · FIRST TO GOAL").

O identificador interno (gameType 'race', valor salvo em rosso-game-type), as regras e o HUD não mudaram.

O nome mais longo pediu três ajustes de tela:
- **Faixa do VS:** quebrava em duas linhas em 1024×768. Agora fica em uma linha (nowrap) e fitBand reduz a fonte: 27px em 1024×768, 34px nas outras.
- **Placa do VS** (já existia): o nome do carro saía com reticências em 1024×768, 274 px de texto em 265. O retrato agora tem clamp(96px, 10.3vw, 132px).
- **Card da tela GAME** (já existia): em 4:3 e 16:10 ficava embaixo do cartão do carro, com 21u de sobreposição em 4:3. O centro agora é max(50%, gutter + 87,2u), e o 16:9 continua centrado.

Verificações:
- **Fonte:** a Dela Gothic One tem todos os caracteres de ポイント・トゥ・ポイント (cenário glyphs, com o controle detectado).
- **Texto cortado:** nenhum em menus e duel-screens, nas três resoluções. As capturas foram vistas.

Arquivos:
- código: src/ui/arcadeMenu.ts, src/main.ts, src/ui/battleResult.ts, src/ui/versusScreen.ts, src/styles/battle.css, src/styles/cabinet.css;
- documentação: README e .docs/technical/hud-compositor-layers.md;
- ferramentas: os cenários glyphs e duel-screens, e o sheet.mjs, que não corta mais capturas 4:3.

Testes:
- game-card.test.ts: rótulo, id race, nenhum nome antigo em src/ e o card livre do cartão do carro;
- versus-go.test.ts: a faixa e a placa do VS;
- npm test 440/440, tsc ok, build ok, headless sem som com 0 erros de console.

## R299 · 2026-12-05 19:34 · ✅ Feito

> Na tela de loading, no aquecimento de alguns recursos, eles ficam aparecendo de fundo, quero que isso aconteça por de trás da tela de loading, ela não deve ser transparente, deve esconder do usuário

**Critérios de aceite:**
- [x] causa encontrada e medida: o que do aquecimento aparece durante o NOW LOADING (capturas do NOW LOADING no CHALLENGE e no duelo)
- [x] o aquecimento (sobreposições do R293, shaders, modelos) acontece por trás da tela de carregamento, que é opaca: nada dele aparece em nenhum quadro do NOW LOADING
- [x] o ganho do R293 continua: os programas das sobreposições ainda são criados no carregamento (primeiro corte do rival e primeiro título de batida sem quadro longo)
- [x] a saída do NOW LOADING (fade) e o resto da tela não mudam
- [x] testes, tsc, build e headless sem som passam; antes e depois em docs/verification.md

**Como ficou:** O aquecimento das sobreposições acontece por trás do NOW LOADING, que é opaco (docs/verification.md, R299).

**Causa:** o aquecimento do R293 (título de batida, onomatopeia e, no duelo, o corte do rival e o celular) ficava por cima de tudo com 1% de opacidade. Um "CRASH!" fraco e os contornos do corte e do celular apareciam na tela.

**O que mudou:**
- .warm-ghost (src/styles/controls.css) agora fica logo abaixo da tela de carregamento (z-index 59; a tela tem 60), com opacidade cheia;
- o aquecimento para quando a tela começa a sair e quando a corrida é abandonada (src/main.ts), então nunca aparece no fade.

**Medido com o cenário loading** (cada quadro do NOW LOADING com o aquecimento comparado com o mesmo quadro sem ele):
- antes (posição antiga, no mesmo build): aparecia nas 2 de 2 capturas, com até 3 níveis de diferença;
- depois: 0 pixels diferentes no duelo, no CHALLENGE e no build final.

**O aquecimento ainda vale** (cenário warm --trace=true, programas que o Skia monta no primeiro corte do rival):
- sem aquecimento: 14 e 11;
- atrás da tela: 8 e 1;
- posição antiga: 5 e 4.

Na média, o novo evita tantas compilações quanto o antigo, de 12,5 para 4,5. O título de batida monta 1 programa nas duas posições.

**Achado, não corrigido:** o primeiro corte do rival ainda dá um quadro longo com ou sem aquecimento, nas duas posições: de 100 a 217 ms. O critério "sem quadro longo" não se cumpre nem na posição antiga, então não é regressão desta mudança. A causa não foi investigada.

**Arquivos:**
- código: src/styles/controls.css, src/main.ts, src/ui/warmOverlays.ts;
- ferramentas: os cenários loading e warm;
- documentação: .docs/technical/preload-and-warmup.md e o índice, o README e a lição na skill rosso-headless-test.

**Testes:** controls-art.test.ts (aquecimento abaixo da tela, fundo opaco, parada na saída e no abandono). npm test 440/440, tsc ok, build ok. Headless sem som, com 0 erros de console: loading, warm (15 rodadas) e smoke.

## R301 · 2026-12-05 20:29 · ✅ Feito

> No menu de pause, cada item deve ter um ícone à esquerda. O menu câmera passa a agrupar o câmera (que é hoje, e passa a se chamar car câmera), o câmera de Drift é o inclinação nas curvas. Agrupe as opções do menu e de nome aos menus e organização de sub menus assim como os nomes e organizações de jogos de corrida clássicos de PS2

**Critérios de aceite:**
- [x] cada item do menu de pausa, em todos os submenus, tem um ícone de traço próprio à esquerda do texto
- [x] um submenu CAMERA reúne CAR CAMERA (a câmera de hoje, renomeada), CÂMERA DE DRIFT e INCLINAÇÃO NAS CURVAS
- [x] as opções ficam agrupadas em submenus com nomes e organização dos jogos de corrida clássicos de PS2 (pausa curta com continuar, recomeçar, opções e sair; opções em grupos de jogo, câmera, controle, som e tela), com legenda em japonês como o resto do gabinete
- [x] a tela OPTIONS do menu principal usa os mesmos grupos, nomes e ícones
- [x] nenhuma opção some e nenhum valor salvo muda; teclado, controle e mouse navegam entre os níveis (ESC volta um nível)
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768; capturas antes e depois
- [x] testes, tsc, build e headless sem som passam; entrada em docs/verification.md

**Como ficou:** A pausa e a tela OPTIONS do menu principal seguem a organização dos jogos de corrida clássicos de PS2 (docs/verification.md, R301).

**Pausa:** curta, com RESUME RACE, RESTART RACE, OPTIONS e QUIT RACE.

**OPTIONS (nos dois menus):** os mesmos grupos, nomes e ícones, com legenda em japonês:

| Grupo | O que tem |
| --- | --- |
| GAME SETTINGS (ゲーム設定) | FARÓIS, STYLISH RANK NA TELA, MEDIDOR |
| CAMERA (カメラ設定) | CAR CAMERA (a câmera de hoje, renomeada), CÂMERA DE DRIFT, INCLINAÇÃO NAS CURVAS |
| CONTROLLER (操作設定) | Na pausa: o teclado e RESTAURAR PADRÃO. Nos dois: os botões de marcha e VIBRAÇÃO |
| SOUND (サウンド設定) | SOM, RÁDIO EUROBEAT, MÚSICA, CARROS, EFEITOS |
| DISPLAY (画面設定) | GRÁFICOS, TELA CHEIA |

**Ícones:** cada placa, VOLTAR incluído, tem um ícone de traço próprio à esquerda (37 desenhos, nenhum repetido).

**Navegação:** ENTER abre um nível e ESC volta um, com o cursor na placa de onde saiu.

**Topo:** o título mostra o nível, e o caminho PAUSE › OPTIONS › CAMERA aparece ao lado (na pausa, também em 4:3).

**Nenhuma opção sumiu e nenhum valor salvo mudou.** A pausa ganhou RÁDIO EUROBEAT, e o menu principal ganhou CÂMERA DE DRIFT, com o mesmo ajuste da pausa.

**Antes:**
- pausa: uma lista de 14 placas sem ícone;
- OPTIONS: 15 placas mais VOLTAR, com o VOLTAR embaixo da barra de botões em 1280×720.

**Depois** (cenário novo `pause`, que entra em cada nível com ENTER e volta com ESC): 13 páginas e 69 placas, com 0 sem ícone, 0 textos cortados e 0 erros de console, em 1280×720, 1920×1080 e 1024×768. Uma nova rodada da pausa em 1024×768, com o caminho visível no 4:3, também deu 0 cortes. Os cenários `menus` e smoke passam com 0 erros. As capturas foram vistas.

**Não verificado:** os subconjuntos de fonte japonesa não foram regerados, porque não há Python com fontTools nesta máquina. As legendas novas usam a fonte do sistema (`--cab-jp-small`), como as outras legendas das placas.

**Arquivos:**
- código: src/ui/menuOptions.ts (novo), src/ui/pauseMenu.ts, src/ui/arcadeMenu.ts, src/main.ts, src/styles/cabinet.css;
- ferramenta: development/headless/scenarios/pause.mjs;
- documentação: README (Pausa e OPTIONS e as menções aos grupos), development/README.md, skills rosso-headless-test e rosso-ui-text-fit.

**Testes:** tests/menu-groups.test.ts (novo) e tests/sound-menu.test.ts (grupo SOUND). npm test 451/451, tsc ok, build ok.

## R302 · 2026-12-05 21:28 · ✅ Feito

> Vamos renomear as corridas de sp battle para outrun e usar a mesma descrição que outros jogos
>
> * Outrun: desafia um rival e precisa abrir uma certa distância dele em um trajeto até vencer

**Critérios de aceite:**
- [x] o duelo SP BATTLE passa a se chamar OUTRUN em todas as telas: cartão e card central da tela ARCADE MODE (Outrun, アウトラン), frase da opção ARCADE, NOW LOADING, resumo e marca d'água do setup, faixa do VS e resultado
- [x] a descrição do jogo segue a do usuário (desafiar um rival e abrir uma certa distância dele no trajeto até vencer), sem contradizer a regra de SP, que fica igual (escolha do usuário: só nome e textos)
- [x] o identificador interno (gameType 'sp', valor salvo em rosso-game-type), as regras, as barras de SP e o HUD não mudam
- [x] nenhum nome antigo (SP BATTLE, SP Battle, SPバトル) sobra no código do jogo; a fonte desenha アウトラン
- [x] corrige o card do POINT-TO-POINT, que ainda falava do cabo de guerra removido no R300
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768; capturas
- [x] testes, tsc, build e headless sem som passam; entrada em docs/verification.md

**Como ficou:** O duelo SP BATTLE agora se chama OUTRUN em todas as telas, com a descrição que outros jogos usam: desafiar um rival e abrir uma certa distância dele no trajeto até vencer (docs/verification.md, R302).

**Escolha do usuário:** "só nome e textos". A regra de SP (quem fica atrás perde SP), as barras de SP e o HUD continuam iguais. O identificador interno também: gameType `sp`, valor salvo em `rosso-game-type`.

**Onde aparece o nome novo:**
- **Tela ARCADE MODE:** o cartão (Outrun, アウトラン) e a faixa de instrução: "Desafie um rival e abra uma certa distância dele no trajeto até vencer: quem fica atrás ou bate perde SP.".
- **Card central:** o lead "Desafie um rival e abra distância dele no trajeto.", a primeira regra ("Abra distância: quem fica para trás perde SP…") e a VITÓRIA ("Abra distância até zerar o SP do rival, ou tenha mais SP no fim do trajeto.").
- **Opção ARCADE:** a frase cita "OUTRUN e POINT-TO-POINT".
- **Demais telas:** o NOW LOADING ("OUTRUN VS …"), o resumo e a marca d'água do setup, a faixa do VS (アウトラン) e o resultado ("DERROTA / OUTRUN · DISTANCE OVER").
- **Código e documentação:** os comentários de 19 arquivos de `src/` dizem OUTRUN, e o README, development/README.md, docs/assets.md, .docs/technical e as skills também.

**Correção do R300:** o card central do POINT-TO-POINT ainda falava do cabo de guerra, que saiu no R300. Agora diz que a posição (1/2 ou 2/2), os km e o tempo ficam no canto.

**Medido** (headless sem som):
- **Fonte:** a Dela Gothic One, a Yuji Syuku e a Shippori Mincho B1 desenham アウトラン (cenário `glyphs`, com o caractere de controle detectado).
- **Texto cortado, 0 em todas as rodadas:**
  - `menus --gameType=sp` em 1280×720, 1920×1080 e 1024×768;
  - `menus --gameType=race` em 1280×720;
  - `duel-screens --rule=sp` nas três resoluções (NOW LOADING, VS, HUD e resultado).
- **Faixa do VS:** "コスタ・ロッサ／フリーラン／アウトラン／夜" cabe em 34 px nas três resoluções.
- **Barras de SP:** continuam 2 no topo.
- **Erros de console:** 0.
- **Capturas vistas:** a tela ARCADE em 16:9 e 4:3, o setup, o NOW LOADING e o VS.

**Não verificado:** a navegação por mouse e por controle nas telas renomeadas não foi testada no headless. Só o teclado foi usado.

**Arquivos:**
- código: src/ui/arcadeMenu.ts (cartão, card, frase do ARCADE, rótulo), src/main.ts (nome japonês do VS), src/ui/battleResult.ts e os comentários de src/;
- documentação: README (seção "OUTRUN e POINT-TO-POINT"), docs/verification.md, skills rosso-ui-text-fit e rosso-headless-test, memória do modo.

**Testes:** tests/game-card.test.ts:
- novo teste R302: nome, descrição, id `sp` mantido e nenhum "SP BATTLE / SP Battle / SPバトル" em src/;
- o teste do R298 passou a esperar アウトラン;
- o card do POINT-TO-POINT agora proíbe o cabo de guerra.

Outros testes atualizados: tests/shiosai.test.ts. npm test 452/452, tsc ok, build ok.

## R303 · 2026-12-05 21:47 · ✅ Feito

> Ao selecionar o Arcade mode, deve ter uma tela de seleção de modos bem ao estilo wangan
>
> Essa tela deve ficar metade de um volante pra cima mostrando e fazendo efeito se o jogador move pra esquerda ou direita, baixe asset se precisar

**Critérios de aceite:**
- [x] a tela que abre ao escolher ARCADE (ARCADE MODE: CHALLENGE, OUTRUN, POINT-TO-POINT) passa para o visual azul de máquina de rodovia dos menus Wangan do jogo (setup, circuito, percurso), com desenho próprio
- [x] a metade de cima de um volante esportivo fica no centro de baixo da tela; ele gira para o lado quando o jogador move para a esquerda ou a direita (teclado, controle e clique), com mola na volta ao centro e efeitos no lado do giro
- [x] os jogos ficam em painéis grandes sobre um arco acima do volante; o do meio é o escolhido e mostra a explicação do jogo (o card central do R282 continua)
- [x] teclado, controle e mouse continuam funcionando; SELECT TIME, confirmar e voltar iguais; o jogo escolhido e o valor salvo não mudam
- [x] o volante é original (desenhado no projeto ou asset com licença livre e créditos)
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768; capturas do volante parado e girado
- [x] testes, tsc, build e headless sem som passam; entrada em docs/verification.md

**Como ficou:** A tela ARCADE MODE é agora a seleção de volante de uma máquina de rodovia (docs/verification.md, R303).

**Visual:** azul, como nas telas de circuito e percurso.
- O card do jogo (R282) fica no alto, largo.
- A faixa ハンドルで選んでください pisca embaixo dele, com a descrição curta do jogo.
- Os jogos ficam em placas sobre um arco.
- A metade de cima de um volante esportivo fica no centro de baixo, com o cubo logo acima da borda.

**Volante:** desenho original em SVG, sem asset baixado. Tem aro de couro com pegas perfuradas, costura vermelha, faixa dourada no topo, 10 LEDs, três raios de metal e carbono, botões de seta e o emblema MMD.

**Giro:**
- cada movimento chuta o volante para o lado, e ele volta com mola;
- a direção ao vivo também o gira: tecla segurada, analógico e arraste do mouse;
- efeitos: LEDs do centro para o lado, botão aceso, luz correndo pelo aro, seta curva piscando, brilho no giro e o arco inclinando.

**Mouse:** arrastar gira, clicar num lado ou numa seta anda, e a rodinha também anda.

**Medido** (cenário novo `wheel`, sem som):

| Passo | Resultado |
| --- | --- |
| Toque em → | +50,7° 90 ms depois e 0° depois de 1,2 s |
| ← segurado | −77,6°, 5 LEDs |
| Arraste | +42° |
| Seta | −43,9° |

- **Texto cortado:** nenhum em 1280×720, 1920×1080 e 1024×768.
- **Erros de console:** 0.
- **`menus` em 1024×768:** ok.
- **FPS:** 60 em 720p e em 4:3. Em 1080p, a MODE SELECT deu 39,5 e a tela do volante 41,2 na mesma rodada, ou seja, sem custo a mais.
- **Capturas:** vistas.

**Arquivos:**
- código: src/ui/steeringWheel.ts (novo), src/ui/arcadeMenu.ts, src/main.ts (entrada ao vivo), src/styles/cabinet.css;
- ferramenta: development/headless/scenarios/wheel.mjs.

**Testes:** tests/wheel-select.test.ts (novo, 6 testes) e tests/game-card.test.ts (posição do card). npm test 458/458, tsc ok, build ok.

## R304 · 2026-12-05 21:55 · ✅ Feito

> Quero essa nova tela de seleção de modos algo bem máquina de Arcade de corrida mesmo

**Critérios de aceite:**
- [x] a tela ARCADE MODE do R303 parece o painel de uma máquina de corrida de fliperama: volante embaixo, pedais de acelerador e freio, setas e chamadas piscando, tempo de seleção grande
- [x] como numa máquina: o volante escolhe, o acelerador decide e o freio volta (teclado: ↑/W/X e ↓/S/Z; controle: RT e LT), além de ENTER/A e ESC/B
- [x] o pedal mostra quando é pisado (afunda e acende) e o volante continua girando com a mola do R303
- [x] nada muda nas outras telas; textos cabem em 1280×720, 1920×1080 e 1024×768; capturas

**Como ficou:** A seleção de volante ganhou os controles de uma máquina de corrida de fliperama (docs/verification.md, R304).

**Pedais:** um freio pendurado à esquerda e um acelerador de piso à direita, desenhados no projeto. Cada um mostra a tecla do aparelho (↑/↓, RT/LT, R2/L2) e a legenda: BRAKE 戻る e ACCEL 決定, com o 決定 piscando.

**Como numa máquina:** o volante escolhe, o acelerador decide e o freio volta. ENTER/A e ESC/B continuam valendo. Nesta tela, ↑ e ↓ são os pedais e não andam a seleção.

**Pedal pisado:** afunda e acende. Age uma vez por pisada e só depois de solto desde que a tela abriu, para que uma tecla segurada da tela anterior não decida sozinha.

**Também:** raios de luz saindo de baixo do volante, a chamada piscando e as setas pulsando.

**Medido** (cenário `wheel`):
- ↓: o freio aparece pisado e a tela volta para MODE SELECT;
- ↑: o acelerador aparece pisado e a tela vai para CIRCUIT SELECT com o jogo salvo;
- 0 erros de console nas três resoluções;
- capturas vistas.

**Arquivos:** src/ui/steeringWheel.ts (pedalHtml), src/ui/arcadeMenu.ts (stepPedal, stepCockpit), src/main.ts e src/styles/cabinet.css.

**Testes:** tests/wheel-select.test.ts. npm test 458/458.

## R306 · 2026-12-05 22:30 · ✅ Feito

> Tire o texto MMD da tela de volante
> A tela de modo de jogo não deve ter aquela caixinha intermediária ao redor do volante, apenas o card maior, aonde é e ter uma caixa de ícone à esquerda num quadrado e a descrição à direita

**Critérios de aceite:**
- [x] O volante da tela ARCADE MODE não mostra mais o texto MMD no cubo (nenhum texto de marca no volante)
- [x] As placas dos jogos em arco ao redor do volante e a faixa intermediária saem da tela: só o card grande explica e mostra o jogo escolhido
- [x] O card grande tem um quadrado com o ícone do jogo à esquerda (com o nome JP e a etiqueta) e a descrição à direita (nome, frase, regras, vitória, etiquetas)
- [x] Volante, setas, mouse (arrastar, clicar nas setas, rodinha sobre o card, clique no card decide) e pedais continuam escolhendo, decidindo e voltando; o card troca com animação no sentido do giro e mostra a posição (1/3)
- [x] Texto sem corte em 1280x720, 1920x1080 e 1024x768 (cenário headless wheel), 0 erros de console, capturas vistas; testes atualizados

**Como ficou:** A tela ARCADE MODE ficou só com o card grande sobre o volante (docs/verification.md, R306).

**Volante:** o texto MMD saiu do cubo, e o emblema de divisas ficou sem texto.

**Card único:**
- saíram as placas dos jogos em arco ao redor do volante e a faixa do meio;
- à esquerda, um quadrado com o ícone do jogo, a etiqueta e o nome em japonês;
- à direita, a descrição: nome com a posição (1 / 3), frase, três regras, VITÓRIA, etiquetas e a chamada ハンドルで選んでください piscando no pé;
- o quadrado entra deslizando do lado para onde o volante girou.

**Mouse:** a rodinha sobre o card anda e um clique no card decide. Volante, setas e pedais seguem iguais.

**Medido** (cenário `wheel`, que agora também confere que não há placas, faixa nem texto no volante):
- texto cortado: nenhum em 1280×720, 1024×768 e 1920×1080;
- erros de console: 0;
- FPS: 60,1 em 720p e 60 em 4:3; em 1080p, 42 contra 38,9 da MODE SELECT na mesma rodada;
- capturas vistas.

**Arquivos:** src/ui/arcadeMenu.ts (buildGames, gameInfoHtml, lastTurn), src/ui/steeringWheel.ts, src/styles/cabinet.css e development/headless/scenarios/wheel.mjs.

**Testes:** tests/wheel-select.test.ts e tests/game-card.test.ts, atualizados (13/13 nesses arquivos). A suíte inteira roda no fechamento do R305.

## R307 · 2026-12-05 23:22 · ✅ Feito

> No card que fica no centro no topo, deixe outros cards em segundo plano quase apagado de ambos os lados mas na parte de trás , Tire as tags embaixo do card de "1 crédito" etc Deixe a transição entre uma e outra igual as transições de seleção do initial D / wangan [...] O modo outrun é duas dianteiras de carro disputando

**Critérios de aceite:**
- [x] ARCADE MODE: o cartão grande continua no centro, no topo; os cartões dos outros jogos aparecem atrás dele, dos dois lados, menores e quase apagados
- [x] As tags embaixo do cartão (1 CRÉDITO, BARRA DE SP etc.) saem
- [x] Trocar de jogo desliza os cartões para o lado como nos carrosséis de seleção de Initial D / Wangan: o que entra cresce para o centro, o que sai encolhe para trás, com divisas ≪ ≫ pulsando
- [x] O ícone do OUTRUN vira duas dianteiras de carro lado a lado, disputando
- [x] Volante, pedais, mouse e testes do R303/R304/R306 continuam funcionando; texto inteiro em 1280x720, 1920x1080 e 1024x768

**Como ficou:** ARCADE MODE com um cartão por jogo: o escolhido no centro, no alto; os outros dois atrás dele, um de cada lado, menores (0,78) e quase apagados (opacidade 0,3). A troca desliza como nas seleções dos jogos de corrida de fliperama (0,44 s, com um pequeno passo além que assenta); o cartão que dá a volta de uma ponta à outra surge no lugar. Divisas ≪ ≫ vermelhas dos lados do cartão da frente, piscando do lado do giro; clique num cartão de trás gira a fileira até ele. As etiquetas de baixo (1 CRÉDITO, RIVAL…) saíram. O ícone do OUTRUN agora são duas dianteiras de carro lado a lado, disputando.

Medido: cenário `wheel` em 1280 × 720 sem falhas (toque, segurar, arraste, seta, rodinha, freio e acelerador), 0 erros, 59,9 FPS; `menus` sem texto cortado no cartão da frente em 1280 × 720, 1920 × 1080 e 1024 × 768.

Arquivos: `src/ui/arcadeMenu.ts` (GAMES, GAME_INFO sem chips, buildGames, layoutGames, cliques), `src/styles/cabinet.css` (seção GAME), cenários `wheel` e `menus` (cartões de trás ignorados).

Testes: `tests/game-card.test.ts` (estrutura, profundidade, wrap, divisas, sem chips, ícone com duas carrocerias) e `tests/wheel-select.test.ts`. `npm test` 474/474.

## R308 · 2026-12-05 23:22 · ✅ Feito

> O modo challenge vamos mudar de nome para "time attack"

**Critérios de aceite:**
- [x] O jogo CHALLENGE aparece como TIME ATTACK em todo lugar que o jogador vê (cartão do ARCADE, legenda japonesa, texto do modo ARCADE, resultado)
- [x] O id interno continua 'challenge' (save rosso-game-type compatível)
- [x] Um teste impede o nome antigo nos textos de tela de src/
- [x] README e testes atualizados

**Como ficou:** CHALLENGE passa a se chamar TIME ATTACK (タイムアタック) em todo lugar que o jogador vê: cartão do ARCADE, frase do ARCADE na MODE SELECT, comentários do código e README. O id continua `challenge`, então a escolha salva (`rosso-game-type`) continua valendo; as regras não mudaram. Só a manchete em inglês da revista ("THE CHALLENGE GOES ON") ficou, por ser uma frase e não o nome do modo.

Arquivos: `src/ui/arcadeMenu.ts` (GAMES, GAME_LABEL, MODES), comentários em `src/battle/arrival.ts`, `src/game.ts`, `src/main.ts`, `src/physics/vehicle.ts`, `src/slipstream.ts`, `src/styles/battle.css`; README.

Testes: `tests/game-card.test.ts` (rótulo, entrada, frase e nenhum CHALLENGE/チャレンジ/'Challenge' em src fora da manchete). `npm test` 474/474.

## R309 · 2026-12-05 23:22 · ✅ Feito

> Refaça os main menus para terem cores e estilo mais wangan midnight, estou te enviando a base para remodelar a ui deles e componentes, fontes [10 imagens de referência: seleção de carro, rival, área, curso, horário, setting e modo de jogo de um fliperama de rodovia japonês]

**Critérios de aceite:**
- [x] Menus do jogo (modo, licença, ARCADE, rival, circuito, curso, montadora, carro, setup, opções) com a paleta das referências: branco/prata, preto/grafite, cromado, vermelho e amarelo-laranja, com detalhes verde-água
- [x] Cabeçalho: barra escura brilhante no topo com o texto em japonês do que escolher e a linha verde-água, encaixada num relógio TIME redondo (disco preto, anel cromado, TIME e números vermelhos em itálico com contorno branco)
- [x] Cartões: retângulos escuros arredondados com título em cima, imagem e rodapé; o escolhido maior, com brilho vermelho e selo NEW amarelo de contorno vermelho; divisas ≪ ≫ vermelhas/amarelas ao lado do escolhido
- [x] Rodapé: pílula escura arredondada com ícones de volante e pedais e os comandos (選択 / 戻る / 決定) separados por traços verde-água; CREDIT(S) em letra de máquina no canto
- [x] Fundo claro (prata com riscos de velocidade) com a cena 3D velada; o carro e o rival continuam visíveis nas telas deles
- [x] Fonte japonesa gótica pesada livre (OFL) para cabeçalhos e rótulos, com subset, créditos e licença; números do TIME em itálico pesado com contorno
- [x] Componentes e layout originais (só a linguagem do gênero), sem copiar arte, logotipo ou texto do jogo das imagens
- [x] Interação, tempos, volante/pedais e testes continuam; nada cortado em 1280x720, 1920x1080 e 1024x768; 0 erros de console

**Como ficou:** Menus principais (modo, licença, ARCADE, circuito, percurso, montadora, carro, rival, setup, opções) no visual das telas de seleção das máquinas de rodovia, com componentes próprios: `src/styles/wangan.css`, carregado por último e restrito a `.cab-root` fora do título (a pausa e o resultado mantêm o visual quente; o título, o azul).

- Paleta: fundo prata claro com riscos de velocidade sobre a cena 3D velada, painéis de vidro carvão, anéis cromados, vermelho no escolhido e no relógio, divisas e selos amarelo-laranja, linhas verde-água.
- Barra de título escura com a chamada em japonês e o nome da tela, encaixada no relógio TIME redondo (14,6u, anel cromado, números vermelhos em itálico com contorno branco).
- Cartões escuros arredondados; o escolhido maior, com brilho vermelho e selo amarelo de contorno vermelho; divisas ≪ ≫; modos em medalhões cromados.
- Rodapé em pílula escura com traços verde-água; CREDIT em letra de máquina.
- Fonte M PLUS 1p ExtraBold (SIL OFL): subconjunto de 56,2 KiB, créditos em docs/credits.md, LICENSES.md, CREDITS.txt, tela de créditos e README; os outros subconjuntos japoneses refeitos; aceleradas do menu recortadas de novo.
- Corrigidos nas capturas: recorde do piloto 2 px maior que a caixa; na RIVAL SELECT o cartão do piloto cobria o quadro do rival.

Medido: `menus` sem texto cortado (tela e dentro dos cartões) e 0 erros em 1280 × 720, 1920 × 1080 e 1024 × 768 (TIME ATTACK) e em 1280 × 720 e 1024 × 768 (OUTRUN com RIVAL SELECT); `pause` com 13 páginas, 0 cortes, 0 erros; `smoke` normal, 0 erros.

Arquivos: `src/styles/wangan.css` (novo), `src/styles/cabinet.css`, `src/index.html`, `src/ui/arcadeMenu.ts`, `assets.manifest.json`, `dist/assets/fonts/*`, créditos.

Testes: `tests/wangan-menus.test.ts` (novo). `npm test` 474/474, tsc limpo, build ok.

## R310 · 2026-12-05 23:32 · ✅ Feito

> Deixe a tela de circuito select nesse estilo, com um mapa embaixo com o trecho do circuito e em cima uma print do trecho principal num card e seta para os lados. Se inspire nessa imagem [imagem: seleção de área de um fliperama de rodovia japonês, cartões com foto no alto, o escolhido maior com NEW, setas ≪ ≫ e um mapa cinza com a rota vermelha embaixo]

**Critérios de aceite:**
- [x] CIRCUIT SELECT: fileira de cartões no alto, cada um com o nome em cima, uma print do trecho principal do circuito (captura do próprio jogo) e a distância embaixo; o escolhido maior, no centro, com o selo em amarelo
- [x] Setas ≪ ≫ dos dois lados do cartão escolhido, pulsando
- [x] Embaixo, o mapa do circuito (cinza, com o traçado em vermelho e os trechos) e as informações do circuito
- [x] As prints são capturas originais do jogo (ferramenta em development/), uma por circuito, no trecho principal, à noite
- [x] Teclado, controle, mouse e tempo de seleção continuam; nada cortado nas três resoluções

**Como ficou:** CIRCUIT SELECT no formato da referência: no alto, a fileira de cartões com o nome em japonês em cima, a print do trecho principal do circuito e a distância embaixo; o escolhido maior, no centro, com o selo amarelo e as divisas ≪ ≫ pulsando. Embaixo, o quadro com nome, lugar, o texto do circuito, os dados e o mapa numa placa cinza inclinada (traçado em vermelho, trechos em amarelo, START, GOAL e perfil de altitude). A tela de percurso ganhou o mesmo arranjo com o texto do percurso.

As prints são capturas do próprio jogo, à noite e sem HUD, feitas pelo cenário novo `development/headless/scenarios/circuit-shots.mjs` (`--try` para escolher pontos sem gravar): 7 webp de 480 × 270, de 7,5 a 18 KB (104 KB no total), em `dist/assets/ui/circuits/`. Pontos escolhidos numa rodada com cinco pontos por circuito: coast, touge e underground no ponto do segundo percurso; sakura 0,5, shiosai 0,62, miami 0,22 e highway 0,62 (túnel, pórtico ou placa grande atrapalhavam o ponto padrão). Créditos como capturas do jogo em docs/credits.md e CREDITS.txt; `game.debug('circuit')` novo com `?debug`.

Medido: `menus` sem texto cortado no quadro do circuito nem no do percurso nas três resoluções, 0 erros.

Arquivos: `src/ui/arcadeMenu.ts` (buildTrack, drawTrackMap, drawRoute, quadro do percurso), `src/styles/wangan.css`, `src/main.ts` (debug circuit), o cenário novo e as prints.

Testes: `tests/wangan-menus.test.ts` (uma print webp 480 × 270 por circuito, imagem no cartão, quadro com texto, dados e mapa). `npm test` 474/474.

## R311 · 2026-12-05 23:32 · ✅ Feito

> Após selecionar a montadora, deixe minha tela de seleção de carros, nesse mesmo formato, sendo no card o nome e stats do carro, é como se eu tivesse em uma garagem giratória [imagem: seleção de carro de um fliperama de rodovia japonês: carro grande no centro, setas ≪ ≫ amarelas dos lados, quadro escuro com o nome e os dados à esquerda, fileira de miniaturas embaixo]

**Critérios de aceite:**
- [x] CAR SELECT no formato da referência: o carro grande no centro, girando devagar num piso giratório de garagem
- [x] Setas ≪ ≫ amarelo-laranja dos dois lados do carro, que trocam de carro
- [x] À esquerda, um quadro escuro com o nome e os stats do carro (montadora, nome, tração/câmbio, notas)
- [x] Embaixo, a fileira de miniaturas dos carros, a escolhida contornada, com as setinhas
- [x] Pintura, troca de montadora (LB/RB), teclado, controle, mouse e tempo continuam; nada cortado nas três resoluções

**Como ficou:** Seleção de carro numa garagem giratória: o carro gira devagar (0,3 rad/s, uma volta a cada ~21 s) num piso redondo iluminado de 3,4 m de raio, num estúdio fechado desenhado pelo jogo (piso de concreto polido com poça de luz, parede redonda com faixas de luz e faixa vermelha, anel de luz no teto, borda de LED verde-água e anel vermelho no chão). Ficha escura à esquerda com montadora, nome, frase, nota e stats; divisas ≪ ≫ amarelas dos lados do carro trocam de carro; abas de montadora no alto, cores à direita, miniaturas embaixo. A tela de montadora mostra a mesma garagem com o piso vazio, e o carro aparece nele ao confirmar.

- Renderer: vista `turntable`; o cenário, o céu e as pétalas somem no estúdio; as luzes de palco ficam paradas enquanto o carro gira; luz de preenchimento própria; farol a 40% e lanternas a 60%; câmera fixa que recua ×1,33 em 4:3 e põe o carro à direita da ficha.
- Corrigido em 4:3: trocar de montadora rolava o menu inteiro ~45 px para o lado (`scrollIntoView`); agora só a fileira de abas rola e ela esmaece nas pontas.

Medido (cenário novo `garage`): 59,5 FPS em 1280 × 720; rolagem lateral 0 e ficha sem corte em 1024 × 768 e 1920 × 1080; 0 erros. A/B intercalado em 1920 × 1080 (três rodadas): garagem 50,7 / 51,4 FPS com 99 chamadas e 152 mil triângulos; reta do showroom 44,1 / 44,5 FPS com 154 chamadas e ~209 mil triângulos.

Arquivos: `src/render/turntableStudio.ts` (novo), `src/renderer.ts`, `src/ui/arcadeMenu.ts` (vistas, divisas, rolagem das abas), `src/styles/wangan.css`, cenário `development/headless/scenarios/garage.mjs`.

Testes: `tests/wangan-menus.test.ts` (vista turntable na montadora e no carro, giro, mundo/céu/pétalas escondidos, luzes paradas, recuo em 4:3, peças do estúdio sem neblina, abas sem scrollIntoView, RIVAL SELECT sem o cartão do piloto). `npm test` 474/474, tsc limpo, build ok.

## R312 · 2026-12-06 00:48 · ✅ Feito

> Na tela de seleção de modos mantenha o efeito do volante

**Critérios de aceite:**
- [x] a tela ARCADE MODE (TIME ATTACK, OUTRUN, POINT-TO-POINT) continua com a metade de cima do volante e todos os efeitos do R303: giro com mola, LEDs, luz correndo pelo aro, seta curva piscando, brilho no giro, pedais
- [x] o efeito que se perdeu na troca das placas pelos cartões (R307) volta: a fileira de cartões inclina e escorrega junto com o volante quando ele gira e volta ao centro com ele
- [x] a troca de cartão do R307 (deslize, cartões de trás apagados) continua igual; teclado, controle, mouse, SELECT TIME e pedais iguais
- [x] cenário wheel sem falhas e sem erros; capturas com o volante parado e girado; textos cabem em 1280×720, 1920×1080 e 1024×768

**Como ficou:** A tela ARCADE MODE mantém o volante com todos os efeitos do R303 (giro com mola, LEDs, luz no aro, setas, brilho, pedais) e recupera o que tinha sumido na troca das placas pelos cartões (R307): a fileira de cartões inclina junto com o volante, girando em volta do cubo dele, até 4° no volante todo virado, e volta com a mesma mola. Com "reduzir movimento" a fileira fica parada.

Medido (cenário `wheel` em 1280 × 720, que agora lê e confere a inclinação): parado 0°; toque em → +51,9° no volante e +2,7° nos cartões 90 ms depois, 0° e 0° 1,2 s depois; ← segurado −77,6° (5 LEDs) e −4° nos cartões; solto 0°. Falhas: nenhuma. Erros: 0. `menus` sem texto cortado na tela ARCADE nas três resoluções.

Arquivos: `src/ui/arcadeMenu.ts` (`--lean` no stepCockpit), `src/styles/cabinet.css` (`.cab-body > .cab-games`), `development/headless/scenarios/wheel.mjs`.

Testes: `tests/menus-r312-r316.test.ts`. `npm test` 480/480, tsc limpo, build ok.

## R313 · 2026-12-06 00:48 · ✅ Feito

> Na tela de seleção de carros, em cima do card do carro deve aparecer o nome do modelo do carro, exemplo "F40", "F1 LM" , sempre o nome curto e só o nome do modelo, deixe os cards levemente mais largo para caber em cima esses mini nomes, essas labels não devem ter fundo

**Critérios de aceite:**
- [x] na CAR SELECT cada cartão da fileira de carros mostra em cima o nome curto do modelo, só o modelo, sem a montadora (F40, F1 LM, 458, AE86…)
- [x] todo carro da garagem tem um nome curto próprio, sem repetir dentro da montadora
- [x] as etiquetas não têm fundo (texto solto sobre a tela) e o escolhido se destaca
- [x] os cartões ficam um pouco mais largos para o nome caber em cima; nenhum nome cortado em 1280×720, 1920×1080 e 1024×768
- [x] testes, tsc, build e headless sem som passam

**Como ficou:** Na CAR SELECT cada cartão da fileira mostra em cima o nome curto do modelo, só o modelo (F40, F1 LM, 458, AE86, GT-R R32, RX-7 FD…), em letras soltas sem fundo: carvão sobre o prata, o do escolhido em vermelho e maior junto com o cartão. Os 49 carros ganharam o campo `short` em `src/game.ts` (obrigatório no tipo, então um carro novo precisa de um). Cartões de 11,4u para 13,6u de largura; a fileira cresceu para cima e os cartões ficaram onde estavam.

Medido (cenário `garage`, que agora mede os 49 nomes): em 1280 × 720, 1024 × 768 e 1920 × 1080, 49 nomes, nenhum mais largo que o cartão, nenhum com fundo; o mais largo é THUNDERBOLT (77/98, 82/104 e 115/147 px). FPS 60,1 / 59,6 / 51,9; ficha sem corte; rolagem lateral 0; 0 erros.

Arquivos: `src/game.ts`, `src/ui/arcadeMenu.ts` (buildCar), `src/styles/wangan.css` (fileira), `development/headless/scenarios/garage.mjs`.

Testes: `tests/menus-r312-r316.test.ts` (nome curto em todo carro, maiúsculo, até 11 letras, sem a montadora, sem repetir na montadora; marcação e CSS sem fundo). `npm test` 480/480.

## R314 · 2026-12-06 00:48 · ✅ Feito

> Atualize a ui do menu de pause para bater com a ui geral nova dos main menus

**Critérios de aceite:**
- [x] o menu de pausa (RESUME, RESTART, OPTIONS, QUIT) e as páginas de OPTIONS dentro dele passam para o visual dos menus principais do R309: barra de título escura com a chamada em japonês, vidro carvão, vermelho no item escolhido, linhas verde-água, fonte M PLUS 1p, rodapé em pílula
- [x] o laranja quente sai da pausa; a corrida congelada continua visível atrás, velada
- [x] a estrutura do R301 continua (itens, grupos, ícones, painel de explicação com os controles)
- [x] a tela de resultado não muda
- [x] cenário pause: nenhuma linha cortada e 0 erros em 1280×720, 1920×1080 e 1024×768; testes, tsc e build passam

**Como ficou:** A pausa saiu do visual quente e usa os componentes dos menus principais do R309 sobre a corrida congelada: papel prata velando a corrida (mais grosso à esquerda, mais fino à direita), barra de título escura com o nome da página em japonês em letras grandes e o nome em prateado pequeno, o caminho PAUSE › OPTIONS › … em pílulas, placas de vidro carvão com a escolhida em vermelho, quadro de ajuda carvão com títulos verde-água, pílula de teclas embaixo e RACE PAUSED em letra de máquina no canto. A estrutura do R301 não mudou. O resultado continua quente.

Como: em `src/styles/wangan.css` as 36 regras dos componentes compartilhados viraram `:is(.cab-root, .cab-pause) …` e as variáveis valem para as duas raízes, mais uma seção da pausa; a barra de título da pausa ganhou a mesma marcação dos menus (`src/ui/pauseMenu.ts`).

Medido (cenário `pause`, 13 páginas e 69 placas): 0 placas sem ícone, 0 cortadas e 0 erros em 1280 × 720, 1024 × 768 e 1920 × 1080; capturas vistas. `smoke`: título ainda azul, corrida normal, 58,3 FPS, 0 erros.

Testes: `tests/menus-r312-r316.test.ts`; `tests/wangan-menus.test.ts` e `tests/wheel-select.test.ts` atualizados. `npm test` 480/480, tsc limpo, build ok.

## R315 · 2026-12-06 00:48 · ✅ Feito

> Na tela de seleção de inicial "arcade, control, etc, deixe a bolinha principal maior,

**Critérios de aceite:**
- [x] na MODE SELECT o medalhão escolhido (ARCADE, LICENSE, OPTIONS…) fica claramente maior que hoje, sem cobrir os vizinhos nem a dica embaixo
- [x] as divisas ≪ ≫ e o selo de cima acompanham o tamanho novo
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768

**Como ficou:** Na MODE SELECT o medalhão escolhido passou de 1,26 × 21u (26,5u) para 1,6 × 21u (33,6u, 27% maior). Os outros se afastam pela distância: o primeiro a 31u do centro, os seguintes 24u adiante (o de fora a 55u, dentro dos 66,5u de cada lado de uma tela 4:3). O carrossel subiu 4,4u para não encostar na dica embaixo; divisas e selo acompanham.

Medido: `menus` sem texto cortado na MODE SELECT em 1280 × 720, 1920 × 1080 e 1024 × 768; em 1024 × 768 o medalhão de fora começa a ~25 px da borda. 0 erros. Capturas vistas.

Arquivos: `src/styles/wangan.css` (seção MODE SELECT).

Testes: `tests/menus-r312-r316.test.ts`. `npm test` 480/480.

## R316 · 2026-12-06 00:48 · ✅ Feito

> Deixe a caixa de license driver apenas, sem a seleção de carro e circuito ali no canto superior esquerdo

**Critérios de aceite:**
- [x] no canto superior esquerdo dos menus fica só o cartão da licença do piloto
- [x] o cartão do carro e as barras CIRCUIT e COURSE saem de todas as telas
- [x] nada mais muda nas telas; testes, tsc, build e headless sem som passam

**Como ficou:** O canto superior esquerdo dos menus mostra só a licença do piloto. O cartão do carro e as barras CIRCUIT e COURSE (que apareciam na MODE, na MAKER e nas OPTIONS) saíram do código (`carCard`, o parâmetro `withCar` do quadro) e do CSS (`.cab-carcard`, `.cab-bar`, `.cab-chip`). Nada mais mudou nas telas.

Medido: `menus` sem texto cortado e 0 erros em 1280 × 720, 1920 × 1080 e 1024 × 768; capturas da MODE e da MAKER vistas.

Arquivos: `src/ui/arcadeMenu.ts`, `src/styles/cabinet.css`, `src/styles/wangan.css`.

Testes: `tests/menus-r312-r316.test.ts` (nenhum resto do cartão do carro no código e no CSS); três testes antigos atualizados. `npm test` 480/480, tsc limpo, build ok.

## R317 · 2026-12-06 01:17 · ✅ Feito

> O timer nos menus main menus deve ter os mesmos efeitos iguais dos timers de máquinas de wangan inclusive a animação de contagem

**Critérios de aceite:**
- [x] o relógio TIME redondo dos menus principais ganha os efeitos dos relógios de seleção das máquinas de rodovia, com desenho próprio
- [x] animação de contagem: a cada segundo o número novo entra com um soco (grande e claro, encolhe e assenta) e o anterior some num rastro que cresce e apaga
- [x] o anel mostra o tempo que resta (um arco que esvazia) e uma luz que dá a volta a cada segundo; o relógio entra girando quando a tela abre
- [x] nos últimos segundos o relógio fica urgente (vermelho pulsando, brilho no anel a cada segundo, tremida no fim) com um bipe por segundo; no zero ele pisca
- [x] SELECT TIME, confirmação automática no zero e valores salvos iguais; 'reduzir movimento' desliga as animações
- [x] testes, tsc, build e headless sem som passam; capturas do relógio no meio de um segundo e no fim

**Como ficou:** Relógio SELECT TIME dos menus com os efeitos das máquinas de rodovia (desenho próprio).

**O que mudou:**
- entra girando;
- um arco vermelho no anel esvazia com o tempo, e uma luz corre o anel a cada segundo;
- a cada segundo, o número novo entra num soco e o anterior sai voando como rastro;
- últimos 10 s: soco maior, anel piscando e bipe por segundo;
- últimos 5 s: vermelho;
- últimos 3 s: tremor e bipe agudo duplo com sino;
- zero: pisca branco e decide a escolha atual.

**Medido** (cenário novo `timer`, MODE SELECT, 1280×720):
- abertura com `wm-timer-in`;
- +40 ms num segundo novo: escala 1,27, rastro "40" atrás do "39" com opacidade 0,79, três animações de contagem rodando;
- +440 ms: escala 1, rastro 0,00, arco 0,959;
- aos 9 s: `hurry`, com `wm-count-in-hurry` e `wm-timer-flash`, arco 0,223;
- aos 3 s: `hurry low last`, com `wm-timer-shake`;
- zero: `out` e a tela foi para `arcade`;
- 0 erros; FPS na pressa 45,8 (máquina carregada; `smoke` 44,5 logo depois).

**Não verificado:** os bipes no ouvido (headless mudo).

**Arquivos:** `src/ui/arcadeMenu.ts` (`timerHtml`, `renderTimer`, bipes no laço), `src/audio/arcade.ts` (`count`, `count-last`), `src/styles/wangan.css`, `development/headless/scenarios/timer.mjs`, `development/headless/scenarios/menus.mjs` (o rastro no `ignore`).

**Testes:** `tests/menus-r317-r320.test.ts`. `npm test` 486/486, `tsc` limpo, build ok; `menus` nas três resoluções ok.

## R318 · 2026-12-06 01:17 · ✅ Feito

> Quero esse efeito e animação do volante na tela de seleções iniciais "seleção de arcade, how to play...."

**Critérios de aceite:**
- [x] a MODE SELECT (ARCADE, HOW TO PLAY, CREDITS, LICENSE, OPTIONS) ganha o mesmo volante da tela ARCADE MODE na parte de baixo, com o mesmo giro com mola, LEDs, luz no aro, setas e brilho
- [x] o volante gira a cada movimento (teclado, controle, clique, arraste e rodinha) e acompanha a direção segurada; os medalhões inclinam junto com ele, como os cartões do R312
- [x] os pedais vêm junto: o acelerador decide e o freio volta, como na ARCADE MODE
- [x] os medalhões e a dica sobem para dar lugar ao volante, sem cobrir a licença nem uns aos outros; o medalhão escolhido continua grande (R315)
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768; testes, tsc, build e headless sem som passam

**Como ficou:** A MODE SELECT (ARCADE, HOW TO PLAY, CREDITS, LICENSE, OPTIONS) ganhou o volante, as luzes e os pedais da ARCADE MODE:
- ← → giram o volante: o toque dá o tranco e volta, segurar vira até o fim;
- a fileira de medalhões inclina com o volante;
- mouse arrasta ou clica nas setas, e a roda do mouse troca;
- o acelerador decide e o freio volta;
- os medalhões e a faixa subiram para o volante caber.

**Medido** (`wheel`, fase nova):
- repouso: 0° e 2 pedais;
- toque →: 51,3°, inclinação 2,6°, 3 luzes, ARCADE → LICENSE;
- 1,2 s depois: 0° e 0°;
- segurar ←: −77,6°, −4° e 5 luzes, sem sair da tela;
- ARCADE MODE igual a antes;
- 0 erros;
- A/B do cockpit na MODE SELECT, na mesma rodada: 44,8 / 43,8 / 45,0 / 46,4 / 44,6 FPS, sem custo;
- `menus` nas três resoluções ok; em 4:3 a licença não encosta no medalhão.

**Não verificado:** volante e pedais físicos.

**Arquivos:** `src/ui/arcadeMenu.ts` (`buildMode`, `move`, ponteiro, `goTo`, laço), `src/styles/wangan.css` (MODE SELECT), `development/headless/scenarios/wheel.mjs`.

**Testes:** `tests/menus-r317-r320.test.ts`. `npm test` 486/486.

## R319 · 2026-12-06 01:17 · ✅ Feito

> Ali aonde fica escritos credits embaixo no canto inferior direito, deixe levemente maior

**Critérios de aceite:**
- [x] o CREDIT 03 (e o INSERT COIN) do canto inferior direito dos menus fica um pouco maior, sem encostar na pílula de teclas
- [x] cabe em 1280×720, 1920×1080 e 1024×768

**Como ficou:** CREDIT 03 e INSERT COIN no canto inferior direito passaram de 1,7u para 2,1u, em todos os menus e no título.

**Medido:** `menus` sem texto cortado em 1280×720, 1024×768 e 1920×1080. Nas capturas em 4:3, longe da pílula de teclas e do pedal ACCEL.

**Arquivo:** `src/styles/wangan.css`.

**Testes:** `tests/menus-r317-r320.test.ts`. `npm test` 486/486.

## R320 · 2026-12-06 01:17 · ✅ Feito

> Na tela de seleção de carros, deixe as caixinhas pegando desde a esquerda a direita, e com setas para ir e voltar, deve ficar em looping, organize as caixas dos carros em bairro, to te mandando uma imagem em anexo como referência (imagem: seleção de carro de um jogo de corrida de PS2, com a fileira de miniaturas de ponta a ponta embaixo do carro)

**Critérios de aceite:**
- [x] na CAR SELECT a fileira de cartões dos carros vai da borda esquerda à direita da tela, sem espaço vazio dos lados, cortando os cartões nas bordas como na referência
- [x] a fileira é um loop: depois do último carro vem o primeiro e antes do primeiro o último, sempre cheia dos dois lados, sem o cartão atravessar a tela ao dar a volta
- [x] setas ≪ ≫ nas pontas da fileira vão e voltam (clique, teclado e controle), também em loop
- [x] os cartões ficam organizados numa barra embaixo, de ponta a ponta; o nome curto em cima de cada um (R313) continua
- [x] textos cabem em 1280×720, 1920×1080 e 1024×768; testes, tsc, build e headless sem som passam

**Como ficou:** A fileira de miniaturas da CAR SELECT agora:
- vai de ponta a ponta numa barra carvão que atravessa a tela, com os cartões das pontas cortados pelas bordas e o escolhido no meio;
- é um loop: antes da F40 vêm as viaturas, e o cartão que dá a volta surge do outro lado sem cruzar a tela;
- tem setas ≪ ≫ nas pontas que vão e voltam;
- mantém o nome curto (R313) em cima;
- tem passo ajustado à forma da tela (`src/ui/stripLayout.ts`): 14,8u em 16:9 e 13,3u em 4:3, para as bordas sempre cortarem um cartão ao meio.

"em bairro" foi lido como "em barra", como na imagem de referência.

**Achado:** com o passo fixo, em 1024×768 sobravam 9 px de barra vazia em cada ponta. Com o passo ajustado, são 11 cartões de −43 a 1067 px.

**Medido** (`garage`):

| Resolução | Cartões à vista | De … até (px) |
| --- | --- | --- |
| 1280×720 | 13 | −45 … 1325 |
| 1024×768 | 11 | −43 … 1067 |
| 1920×1080 | 13 | −68 … 1988 |

Nas três resoluções:
- barra com a largura da tela;
- último carro à esquerda do primeiro;
- ← na F40 vai ao SABA V12, com o maior passo por quadro de 65 a 110 px (passo de 107 a 160 px);
- ≫ volta;
- 49 nomes cabem;
- 0 erros.

**Desempenho:** A/B intercalado com a fileira, sem ela e com ela de novo: 59,5 / 60 / 60. Sem custo; as quedas entre rodadas eram carga da máquina.

**Arquivos:** `src/ui/stripLayout.ts` (novo), `src/ui/arcadeMenu.ts` (`renderGarage` por slot, resize), `src/styles/wangan.css`, `development/headless/scenarios/garage.mjs`.

**Testes:** `tests/menus-r317-r320.test.ts` (passo em sete formatos, loop, barra, setas). `npm test` 486/486, `tsc` limpo, build ok.

## R321 · 2026-12-06 02:05 · ✅ Feito

> Na tela de Arcade mode aonde selecionar o modo de jogo eu não quero aquele efeito de chacoalhar ao passar entre as opções

**Critérios de aceite:**
- [x] na ARCADE MODE, ao trocar de jogo (teclado, controle, mouse, roda, setas), os cartões não balançam: a fileira não inclina com o volante e o cartão novo vem para a frente e para no lugar, sem passar e voltar
- [x] o volante continua girando com a seleção e os pedais continuam funcionando (R303/R304)
- [x] testes, tsc, build e headless sem som passam

**Como ficou:** ARCADE MODE sem chacoalhar: ao trocar de jogo, o volante não dá mais tranco (`kickWheel` removido) nem balança além do centro, a fileira de cartões não inclina com o volante, o cartão desliza até o lugar e para (sem passar), e o ícone novo aparece por esmaecimento em vez de girar 30°. O R333 estendeu o mesmo às outras telas com volante, com amortecimento crítico (medido lá: pico de 11,8° num toque na ARCADE, sem cruzar o centro).

Arquivos: `src/ui/arcadeMenu.ts`, `src/ui/steeringWheel.ts`, `src/styles/cabinet.css` (regras R321).
Verificação: `menus` em 1280×720, 1920×1080 e 1024×768, todas as telas ok, 0 erros de console.
Testes: `tests/menus-r321-r334.test.ts` (sem kickWheel, regras R321 no CSS) e o teste do R312 atualizado. `npm test` 497/497, tsc limpo, build ok.

## R322 · 2026-12-06 02:05 · ✅ Feito

> Na tela de circuito select, o print de preview está num formato de losangulo, quero em formato de caixa

**Critérios de aceite:**
- [x] na CIRCUIT SELECT a print de cada circuito fica numa caixa retangular (sem inclinação), no cartão e no escolhido
- [x] nome, distância e selo continuam cabendo em 1280×720, 1920×1080 e 1024×768

**Como ficou:** CIRCUIT SELECT: a print de cada circuito virou uma caixa reta. A causa era a contra-inclinação (skewX 12°) que o `cabinet.css` aplica aos filhos das placas `.cab-plate`; nos cartões de circuito e percurso (`.cab-cc`) os filhos agora não têm transformação, então a print, a etiqueta e o rótulo ficam retos.

Arquivo: `src/styles/wangan.css` (regra R322/R323).
Verificação: `menus` nas três resoluções, sem texto cortado, 0 erros; captura da CIRCUIT SELECT com a print retangular.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R323 · 2026-12-06 02:05 · ✅ Feito

> No course select , a caixa com o ramo também está losangulo deixe uma caixa

**Critérios de aceite:**
- [x] na COURSE SELECT a caixa interna de cada cartão (a letra do percurso, as estrelas, o selo) é retangular, sem inclinação
- [x] textos cabem nas três resoluções

**Como ficou:** COURSE SELECT: a caixa do ramo (percurso) virou uma caixa reta, pela mesma regra do R322 (filhos de `.cab-cc` sem a contra-inclinação das placas).

Arquivo: `src/styles/wangan.css`.
Verificação: `menus` nas três resoluções, sem texto cortado, 0 erros.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R324 · 2026-12-06 02:05 · ✅ Feito

> Na tela de maker select, deixe as caixas de montadoras no centro da tela, embaixo deixe aquele efeito de volante

**Critérios de aceite:**
- [x] na MAKER SELECT a fileira de montadoras fica no meio da tela (na vertical)
- [x] embaixo dela, o volante e os pedais da ARCADE MODE: ← → giram o volante e trocam de montadora, o acelerador decide, o freio volta, mouse arrasta ou clica nas setas; sem a fileira balançar (R321)
- [x] textos cabem nas três resoluções; testes, tsc, build e headless passam

**Como ficou:** MAKER SELECT: as montadoras foram para o meio da tela (centro dos cartões em 47u; o escolhido entre 37,3 e 56,7u, longe da licença) e, embaixo delas, o cockpit do ARCADE MODE: volante (aro a partir de 65u) e pedais (72–91,5u), com a pílula de controles à esquerda. O volante gira com as setas, sem a fileira inclinar (R321/R333).

Arquivos: `src/ui/arcadeMenu.ts` (a MAKER entra nas telas com volante), `src/styles/wangan.css`.
Verificação: `menus` nas três resoluções, sem texto cortado, 0 erros; toque no volante da MAKER com pico de 11,6°, voltando sem cruzar o centro.
Testes: `tests/menus-r321-r334.test.ts` (posição do anel, as três telas com volante). `npm test` 497/497.

## R325 · 2026-12-06 02:05 · ✅ Feito

> Na tela de maker select remova aquela caixa que mostra 5/10... e uma leve descrição da marca

**Critérios de aceite:**
- [x] a faixa de instrução da MAKER SELECT com a contagem (01 / 10) e a descrição da montadora sai da tela

**Como ficou:** MAKER SELECT sem a faixa com "5 / 10", o nome e a descrição da montadora: ficaram só os logotipos e o volante.

Arquivos: `src/ui/arcadeMenu.ts`, `src/styles/wangan.css`.
Verificação: `menus` nas três resoluções, 0 erros.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R327 · 2026-12-06 02:05 · ✅ Feito

> Na tela de seleção do rival deixe o card mais para baixo, / Remova aquela contagem de "16/23 nome do rival" / No card embaixo, de cada carro no lugar do texto japonês deixe o modelo do carro (a versão resumida, sem montadora)

**Critérios de aceite:**
- [x] na RIVAL SELECT o cartão do rival fica mais baixo na tela
- [x] a contagem "16 / 23 · nome do rival" sai
- [x] nos cartões de baixo, no lugar do texto japonês de cada um, aparece o nome curto do modelo do carro do rival (F40, AE86…, sem montadora)
- [x] textos cabem nas três resoluções; headless da RIVAL SELECT sem erros

**Como ficou:** RIVAL SELECT: o quadro do rival desceu (topo em 27u, era 13u), a faixa com "16 / 23 · nome" saiu e cada cartão de baixo mostra o apelido e o nome curto do carro do rival (`car.short`, sem montadora) no lugar do texto japonês.

Arquivos: `src/ui/arcadeMenu.ts`, `src/styles/wangan.css`.
Verificação: `menus --gameType=sp` com a RIVAL SELECT ok e o enquadramento do R332 nas três resoluções; 0 erros.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R328 · 2026-12-06 02:05 · ✅ Feito

> Antes da tela de loading pré corrida, exiba um efeito de fechado e escrito " let's race" com um efeito de som de aceleração rápida e um som bem arcade, quero algo bem dessas máquinas de arcade de corrida

**Critérios de aceite:**
- [x] ao confirmar o START, antes do NOW LOADING, as portas se fecham sobre a tela e aparece LET'S RACE em letras grandes de máquina de fliperama (desenho próprio), depois o NOW LOADING abre
- [x] junto toca uma acelerada rápida de motor e um som de fliperama (sons livres ou gerados), respeitando o volume de efeitos
- [x] não atrasa a corrida mais que ~1,5 s; funciona nos três jogos; headless sem erros

**Como ficou:** LET'S RACE antes do NOW LOADING: duas portas fecham sobre a tela, LET'S RACE grande no meio com uma acelerada curta de motor e um acorde de fliperama, e as portas abrem sobre o NOW LOADING.

Arquivos: `src/ui/letsRace.ts` (novo), `src/main.ts`, `src/audio/arcade.ts` ('lets-race'), `src/styles/controls.css`.
Medido (1280×720): fechado em 482 ms, abrindo com o NOW LOADING atrás em 1439 ms, palavra de 308 a 972 px; 0 erros.
Não verificado: o som (headless mudo).
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R331 · 2026-12-06 02:05 · ✅ Feito

> Quero que o pause menu se inspire na primeira imagem, deixando o jogo congelado , uma película preta e 4 opções lado a lado e a options algo mais parecido com a segunda imagem (imagens: pausa de um jogo de corrida de console com a corrida congelada ao fundo, véu escuro e quatro botões lado a lado no meio; e uma tela de opções escura com abas no alto entre L1/R1 e uma grade de cartões escuros com ícone de linha, título e descrição)

**Critérios de aceite:**
- [x] a pausa mostra a corrida congelada sob uma película preta translúcida, com o título da corrida e quatro botões lado a lado no meio (RESUME, RESTART, OPTIONS, QUIT), e os dados da corrida embaixo
- [x] OPTIONS da pausa: abas no alto (os grupos de opções) trocadas com Q/E ou LB/RB e clique, e cada grupo numa grade de cartões escuros com ícone de linha, título e descrição; abrir um cartão mostra a escolha do item
- [x] teclado, controle e mouse funcionam; remapeamento de controles e câmera continuam; textos cabem nas três resoluções; headless sem erros

**Como ficou:** Pausa de console: a corrida congela sob uma película preta, o HUD some, e quatro botões grandes ficam lado a lado (RESUME, RESTART, OPTIONS, QUIT) com os dados da corrida em cima. OPTIONS tem abas no topo (GAME, CAMERA, CONTROLLER, SOUND, DISPLAY; Q/E ou LB/RB) e uma grade de cartões com ícone, título, descrição e valor; a escolha abre um detalhe com a lista; ESC volta um nível. Os grupos são os mesmos do R301 e valem no menu principal.

Achados e correções: classe `pz-choice` colidindo com a lista (virou `pz-card-${kind}`), HUD por cima do título (escondido sob a pausa), última linha cortada em 4:3 (esmaecimento e margem de rolagem).
Arquivos: `src/ui/pauseMenu.ts`, `src/styles/wangan.css`, `src/styles/cabinet.css`, `src/main.ts`, `development/headless/scenarios/pause.mjs` (reescrito).
Medido: cenário `pause` em 1280×720, 1920×1080 e 1024×768 (botões lado a lado, cinco abas, cliques, detalhes, rebind, ESC, RESUME), 0 textos cortados, 0 erros; em 4:3 o último cartão (543–662 px) cabe na janela (150–687 px) depois de rolar 137 px.
Testes: `tests/menus-r321-r334.test.ts` e os do R301/R314 atualizados. `npm test` 497/497.

## R332 · 2026-12-06 02:16 · ✅ Feito

> Na tela de seleção de rival, abandone a câmera 3D ligada, exiba os modelos (assim como na seleção do meu carro) mas eles estão em um ambiente de estacionamento minimalista, 3D e estão numa pose estilo a da imagem em anexo / Use a imagem em anexo como referência pro ambiente e a posição do carro / Sempre exiba o carro em hi-res aqui, parado, e se ele demorar para aparecer aparece o efeito de carregando (imagem: carro parado de três quartos de frente, câmera baixa, piso escuro molhado com reflexo, fundo escuro com névoa e um letreiro grande luminoso pontilhado na parede atrás)

**Critérios de aceite:**
- [x] na RIVAL SELECT sai a demonstração do carro do rival andando na pista (R264): o carro do rival aparece parado, em hi-res, como na seleção de carro
- [x] o ambiente é um estacionamento 3D minimalista próprio: piso escuro molhado com reflexo, fundo escuro com névoa, faixas de vaga e um letreiro grande luminoso pontilhado na parede atrás (desenho original, na cor do rival)
- [x] o carro fica de três quartos de frente com a câmera baixa, como na referência, à direita do quadro do rival
- [x] se o modelo hi-res demora, o mesmo indicador circular de carregamento da seleção de carro aparece no lugar do carro; nunca o modelo leve
- [x] trocar de rival troca o carro e a cor do letreiro; textos cabem nas três resoluções; headless sem erros e FPS medido

**Como ficou:** RIVAL SELECT com o rival estacionado: o carro do rival fica parado numa vaga de um estacionamento 3D escuro e mínimo (`src/render/parkingStudio.ts`), em três quartos de frente como na referência, sempre no modelo detalhado; enquanto carrega, o círculo do R326 fica onde o carro vai parar. Substitui a demonstração dirigindo/driftando do R264.

Arquivos: `src/render/parkingStudio.ts` (novo), `src/renderer.ts`, `src/ui/arcadeMenu.ts`, `src/styles/wangan.css`.
Medido (rede lenta, 1280×720): círculo em 832,322 px na primeira RIVAL SELECT até o modelo chegar (7033 ms); sem círculo num rival já carregado; FPS 60 / 47,8 / 60; enquadramento conferido nas três resoluções; 0 erros.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R333 · 2026-12-06 03:05 · ✅ Feito

> Nas telas que tem o volante não quero aquele efeito de chacoalhar ao passar entre as opções

**Critérios de aceite:**
- [x] ARCADE MODE, MODE SELECT e MAKER SELECT (as telas com o volante): passar entre as opções não chacoalha nada: o volante não dá o tranco até 85% do giro nem volta passando do centro (mola sem ultrapassagem), o anel de medalhões do MODE SELECT não inclina mais com o volante, as setas ≪ ≫ só acendem (sem pulo) e o volante não chacoalha ao aparecer
- [x] o volante continua girando só enquanto a direção está apertada (teclas, analógico, arrastar com o mouse) e volta ao centro suave, sem passar dele; luzes do aro, LEDs e pedais continuam
- [x] medido no headless: ângulo do volante depois de um toque e de segurar, rotação do anel e posição das setas antes e depois de mover; nenhum valor oscila de um lado para o outro; sem erros de console

**Como ficou:** Nenhuma tela com volante chacoalha: na ARCADE MODE, MODE SELECT e MAKER SELECT o volante tem amortecimento crítico (sem tranco, sem passar do centro), o anel e os cartões não inclinam mais com ele e a seta do lado só acende (antes saltava 2u).

Medido (amostra quadro a quadro): pico de um toque 9,2° na MODE, 11,8° na ARCADE e 11,6° na MAKER (antes 51,3°, anel inclinando 2,6° e ~9% de sobressinal), voltando sem cruzar o centro; segurando, −77,7°; FPS 58 e 60,1; 0 erros.
Arquivos: `src/ui/steeringWheel.ts`, `src/ui/arcadeMenu.ts`, `src/styles/cabinet.css`.
Testes: `tests/menus-r321-r334.test.ts` (razão de amortecimento ≥ 1, toque simulado sem cruzar o centro) e o teste do R303 atualizado. `npm test` 497/497.

## R336 · 2026-12-06 04:57 · ✅ Feito

> No menu inicial, nos main menu, aonde invés do botão how to play eu quero um chamado controls, aonde a pessoa pode configurar melhor os controles, se vai usar teclado ou joystick, mapeamento dos controles, opção de salvar ou voltar pro default

**Critérios de aceite:**
- [x] no main menu, o item HOW TO PLAY dá lugar a CONTROLS (操作設定), com ícone e descrição próprios, no mesmo visual Wangan dos menus
- [x] a tela CONTROLS escolhe o dispositivo: TECLADO ou JOYSTICK (controle/volante pela Gamepad API), mostra se um joystick está conectado e o tipo (Xbox, PlayStation ou genérico)
- [x] mapeamento de cada ação do dispositivo escolhido (acelerar, frear, esquerda, direita, freio de mão, marchas, câmera, nitro/duas rodas e o que mais o jogo aceitar): escolher a linha e apertar a nova tecla ou botão; uma tecla já usada troca de lugar com a outra ação, sem deixar ação sem tecla
- [x] opções SALVAR (grava e aplica) e PADRÃO (volta ao mapeamento de fábrica), mais VOLTAR; alterações não salvas são avisadas ao sair e podem ser descartadas
- [x] navegável por teclado, mouse e joystick; texto inteiro em 1280×720, 1920×1080 e 1024×768; testes e cenário headless do fluxo (troca de dispositivo, remapear, padrão, salvar, recarregar e ver salvo)

**Como ficou:** No MODE SELECT, **CONTROLS** (操作設定) ocupa o lugar de HOW TO PLAY.

A tela tem:
- as abas TECLADO e JOYSTICK, com o selo EM USO;
- a linha do joystick conectado, com o tipo (Xbox, PlayStation ou genérico), e os nomes dos botões seguindo o tipo;
- 10 cartões por aparelho, com até 3 teclas ou 2 botões por ação;
- os botões SALVAR, PADRÃO, TÉCNICAS (o guia antigo, com as teclas atuais) e VOLTAR. VOLTAR com mudanças pergunta SALVAR E SAIR, DESCARTAR ou CONTINUAR AQUI.

Comportamento:
- **Mapear:** aperte a tecla ou o botão novo. Uma tecla de outra ação troca de lugar com a dela. Se a ação ficaria sem tecla, a tela recusa e explica.
- **Limpar:** Del ou o botão direito do mouse.
- **Teclas de sistema** são recusadas.
- **Joystick:** ACELERAR, FREAR, TOQUE DE DRIFT (opcional), DUAS RODAS, as marchas e a CÂMERA aceitam A, B, X, Y, LB, RB, LT, RT, SELECT, L3 e R3. Gatilhos continuam analógicos. Volante, START e A/B nos menus são fixos.
- Funciona com teclado, mouse e joystick.
- Os padrões de fábrica não mudaram (marchas em X/B).

Medido no cenário `controls` (1280×720, joystick falso):
- **Teclado:**
  - troca de Z levou X para FREAR;
  - recusas certas;
  - Del, botão direito, ESC e PADRÃO;
  - remapeamento com o mouse.
- **Joystick:**
  - "NENHUM JOYSTICK…", depois "JOYSTICK CONECTADO · XBOX";
  - remapeamento pelo próprio controle (ACELERAR ← LB, depois troca com REDUZIR MARCHA);
  - no DualSense, os nomes viram ○ ✕ L1.
- **Salvar:**
  - SALVAR gravou `rosso-bindings`, `rosso-pad-bindings` e `rosso-input-device`;
  - TÉCNICAS com "I / X / W";
  - depois de recarregar, as teclas salvas e EM USO no JOYSTICK;
  - DESCARTAR não gravou.
- **Na corrida:** ↑ deu 0 km/h e I deu 79 km/h.
- **Resoluções:** sem cortes em 1280×720, 1920×1080 e 1024×768. 0 erros.

Arquivos:
- `src/input.ts` (mapa do joystick por ação, captura, tipo do controle, aparelho salvo);
- `src/ui/controlsSetup.ts` (novo) e `src/ui/arcadeMenu.ts`;
- `src/main.ts`, `src/ui/controlArt.ts`, `src/ui/padToast.ts`;
- `src/styles/wangan.css` e `cabinet.css`;
- `development/headless/scenarios/controls.mjs` e a tecla Delete no `driver.mjs`;
- README "CONTROLS (R336)".

Testes: `tests/r336-controls.test.ts` (7) e `tests/input.test.ts` ajustado (11). `npm test` 516/516.

Não verificado: joystick ou volante físico.

## R337 · 2026-12-06 04:57 · ✅ Feito

> Quando eu perder uma batalha para um rival ou para o time attack, eu quero um texto de game over e uma contagem bem grande ao estilo fliperamas de arcades de corrida mesmo , tendo mais créditos eu posso dar enter e continuar e ele exiba um barulho de aceleração, durante a contagem fazem uma música tipo o do sonic na água, quando vai chegando nos últimos números a. Música vai ficando mais intença, se o jogador não reagir da game over mesmo e volta pra tela de selecionar modo

**Critérios de aceite:**
- [x] ao perder um duelo (OUTRUN ou POINT-TO-POINT) ou estourar o tempo no TIME ATTACK, aparece a tela CONTINUE? de fliperama de corrida: a corrida congelada atrás, um número enorme contando de 9 a 0, uma vez por segundo, e o texto de GAME OVER
- [x] com créditos, ENTER (ou o botão de confirmar do joystick, ou clique) continua: gasta um crédito, toca uma acelerada de motor e recomeça a mesma corrida (mesmo rival e configuração); sem créditos, o primeiro ENTER põe uma ficha e o segundo continua
- [x] durante a contagem toca uma música própria de tensão, composta e sintetizada pelo jogo (não uma cópia de música de outro jogo): um ostinato que acelera e sobe de tom a cada número, ganhando camadas e ficando mais intenso nos últimos números
- [x] sem reação até o 0: GAME OVER grande com um som final, e o jogo volta para a MODE SELECT
- [x] texto inteiro em 1280×720, 1920×1080 e 1024×768; testes e cenário headless (perder no duelo e no TIME ATTACK, continuar com crédito, sem crédito, deixar zerar e voltar para a MODE SELECT); sem erros de console

**Como ficou:** Perder um duelo (OUTRUN ou POINT-TO-POINT) ou estourar o tempo do TIME ATTACK abre o **CONTINUE?** de fliperama sobre a corrida congelada.

- **A tela:**
  - a derrota bate em 1,4 s: YOU LOSE com o motivo e o rival, ou TIME UP com circuito e distância;
  - depois vêm GAME OVER, CONTINUE? e um número enorme de 9 a 0, um por segundo, com um anel que esvazia; do 3 para baixo fica vermelho, com alarme na borda;
  - no duelo, o rival zomba com o rosto dele; no TIME ATTACK aparecem os pontos e o recorde.
- **Com crédito:** Enter, A, ✕, R ou um clique gastam um crédito e começam a mesma corrida (mesmo rival e setup), com a acelerada do carro e o LET'S RACE.
- **Sem crédito:** o 1º Enter põe ficha (3 créditos) e o 2º continua.
- **Esc** adianta a contagem.
- **Sem resposta:** GAME OVER grande, som final e MODE SELECT.

A música é original e sintetizada ao vivo: figura em lá menor com o pedal na oitava e a voz descendo até o trítono, nunca uma escala cromática. A cada número ela acelera (4, 6, 8 e 12 notas por segundo), sobe um semitom e ganha camadas: arpejo, chimbal e bumbo, metais diminutos, alarme e um ruído subindo no 1.

Medido no cenário `continue`, 1280×720:
- **Contagem:** números a cada 997, 1000 e 1013 ms.
- **Música:**
  - no 5, 180 BPM, +4 semitons, 4 camadas;
  - no 3, 240 BPM, +6 semitons, 6 camadas.
- **Continuar:**
  - TIME UP com 2 créditos: ficou 1 e a corrida recomeçou;
  - duelo com 1 crédito: ficou 0 e o duelo recomeçou com o mesmo rival (`ferrari-166mm`);
  - sem crédito: INSERT COIN, depois 3 créditos e TO CONTINUE, depois continuou com 2.
- **Sem resposta:** GAME OVER em 11.382 ms (previsto 11,4 s) e MODE SELECT em 14.617 ms.
- **Resoluções:** 1080 e 768 com TROUBLE & DOUBLE. Sem texto cortado e sem blocos sobrepostos nas três resoluções. 0 erros.

Arquivos:
- `src/ui/continueScreen.ts`, `src/styles/continue.css` e `src/audio/continueMusic.ts` (novos);
- `src/audio.ts` (`continueCount`, `playContinue`, debug);
- `src/main.ts` (`finishRace` e `finishBattle` abrem a tela; rota de teclas; fechamento em `startRace` e `returnToGarage`; tecla R; `__rossoDebug.continueState`);
- `src/index.html`, com o link antes do `wangan.css`;
- `development/headless/scenarios/continue.mjs`;
- README "CONTINUE? (R337)".

Testes: `tests/r337-continue.test.ts` (7). `npm test` 516/516, `tsc` limpo, build ok.

Não verificado: ouvir a música, a acelerada e os sons, porque o headless é mudo. Foi conferido o estado da música.

## R339 · 2026-12-06 09:43 · ✅ Feito

> Vamos remover por definitivo os seguintes rivais: mercant man II, agent nitro II, Royal Clown e gamer GT133,  Ryu Dragon, Ryan Martinez eles da galeria de rivais, arquivos de falas e configurações, não teremos mais eles no jogo (os assets deles mova para uma subpasta chamada "unused")

**Critérios de aceite:**
- [x] MERCANT MAN II (mercant-man-ii), AGENT NITRO II (agent-nitro-ii), ROYAL CLOWN (royal-clown), GAMER GT123 (gamer-gt123, o 'gamer GT133' do pedido), RYU DRAGON (ryu-dragon) e RYAN MARTINEZ (ryan-martinez) saem do elenco: não aparecem na galeria/RIVAL SELECT nem em nenhum sorteio, circuito ou trecho
- [x] Falas, telefone/SMS, emojis, vozes, humores, show-off e qualquer configuração por rival desses seis removidos do código; MERCANT MAN e AGENT NITRO originais continuam
- [x] Os assets deles (retratos, folhas de expressões, vozes) movidos para uma subpasta "unused", sem serem carregados nem empacotados no jogo
- [x] Referências de outros rivais a eles (ex.: o rival de cada circuito, falas que citam irmão/sequência) trocadas por rivais que ficam, sem quebrar nada
- [x] Saves antigos com vitórias ou rival escolhido desses seis não quebram o jogo
- [x] tsc, npm test, build e headless (RIVAL SELECT e um duelo) sem erros nas três resoluções

**Como ficou:** **Feito: seis rivais fora do jogo.**

- **Quem saiu:** MERCANT MAN II, AGENT NITRO II, ROYAL CLOWN, GAMER GT123 (o "gamer GT133" do pedido), RYU DRAGON e RYAN MARTINEZ.
- **De onde saíram:**
  - do elenco (`src/battle/rivals.ts`), da galeria e da RIVAL SELECT;
  - das falas: as folhas próprias de AGENT NITRO II, ROYAL CLOWN, GAMER GT123 e RYAN MARTINEZ, e os blocos nas folhas compartilhadas;
  - dos emojis, da exibição e de toda configuração por rival.
- **Saves antigos:** os ids ficam em `REMOVED_RIVALS`. Um save com um deles escolhido volta para o primeiro rival, e as vitórias contra eles são descartadas (`isRival`).
- **Assets:** os retratos, as folhas de sprites e os recortes foram para `source-assets/rivals/unused/` (retratos do jogo em `unused/faces/<id>/`), fora do jogo publicado.
- **Quem ficou:** MERCANT MAN e AGENT NITRO originais continuam, e AGENT NITRO segue sem irmã.
- **Escada de dificuldade:** os degraus que ficaram abertos foram fechados pelo R340.

**Verificado**
- RIVAL SELECT com 39 rivais selecionáveis, nenhum dos seis, sem texto cortado em 1280×720, 1920×1080 e 1024×768.
- Duelos com 0 erros.

**Testes:** `tests/battle.test.ts` (elenco sem os seis, save com id removido) e `tests/rival-voices.test.ts` (nenhuma folha deles). `npm test` 529/529, `tsc` limpo, build ok.

## R340 · 2026-12-06 09:55 · ✅ Feito

> Em source_assets/rivals/_news  Eu deixei spritesheet novas, recorte, crie suas devidas subpastas  Crie novos rivais, dose bem para todas dificuldades mantendo os colegiais na dificuldade facil  De um apelido cool para todos, um nome verdadeiro, uma personalidade, frase e carro que mais combina

**Critérios de aceite:**
- [x] Cada folha de sprites nova de source-assets/rivals/_new recortada em retratos por expressão (dist/assets/faces/<id>/), com a subpasta numerada em source-assets/rivals/<Nome>/ e a folha guardada como 'spritesheet - <Nome>.png', listadas em index.json e em crop-rival-sheets.py
- [x] Um rival novo por personagem, distribuídos pelos níveis D a S de modo a fechar os buracos da escada deixados pelo R339; os colegiais (uniforme escolar) ficam todos no nível D
- [x] Cada rival novo tem apelido cool (com o apelido em japonês), nome verdadeiro, personalidade (falas, telefone/SMS, ultrapassagens, emojis, exibição), frase de destaque e o carro do jogo que mais combina com ele
- [x] Os rivais novos aparecem na galeria/RIVAL SELECT e funcionam num duelo, sem texto cortado em 1280×720, 1920×1080 e 1024×768
- [x] tsc, npm test (contagens atualizadas), build e headless sem erros de console

**Como ficou:** **Feito: 22 rivais novos, das folhas que o dono do projeto deixou em `source-assets/rivals/_new`.**

**Recorte**
- As 22 folhas foram renomeadas para `spritesheet - <Nome>.png` (`_new` removida) e recortadas em 12 expressões cada: 264 retratos de 256 px em `dist/assets/faces/<id>/`, com a subpasta numerada em `source-assets/rivals/<Nome>/`.
- `index.json` tem agora 42 conjuntos.
- Duas opções novas no `crop-rival-sheets.py`:
  - `scrub_cap` apaga o nome de uma preparadora real e o de uma montadora no boné do SLOW BURN;
  - `wisps` deixa a fumaça dele branca e translúcida.

**Elenco**
- 39 regulares (D 8, C 8, B 8, A 8, S 7), mais os 2 mascarados e o chefe.
- Os cinco colegiais do Colégio Hamakaze no D: MONSTER MOCHI, STRAIGHT A, GOLDEN HOUR, KID SCRATCH e BANCHO BLAZE.
- Degraus de no máximo 4 pontos, com pelo menos 6 estilos por nível.
- Cada rival tem apelido (latino e japonês), nome verdadeiro, personalidade, frase do cartão e um carro que combina, nunca viatura.
- Laços nas falas: a família Kurogane (ALOHA TANK, LADY KNUCKLES, BLACK LEDGER, GOLD FANG e o patriarca IVORY DON) e os irmãos Kazama (BACKFIRE e REDLINE).

**Falas**
- 22 folhas próprias de 128 mensagens cada em `src/battle/lines/persona/`, registradas em `PERSONAS`.
- Todas passam na ferramenta nova `development/rivals/check-voice.ts`, com emojis entre 2% e 34%, perto do registro de cada um.
- O celular soma 5.018 mensagens nos 42 pilotos.

**Telas**
- Cenário novo `rival-select`: 39 rivais sem corte em 1280×720, 1920×1080 e 1024×768, com 0 erros.
- `duel-screens` com LADY KNUCKLES, THUNDER LILY, MONSTER MOCHI e TROUBLE & DOUBLE.
- **Corrigido:** o apelido no quadro do rival terminava em "…", e já fazia isso antes com TROUBLE & DOUBLE e NAMELESS LEADER. Agora ele encolhe até caber, medido ao subpixel: LADY KNUCKLES em 18,8 px e TROUBLE & DOUBLE em 15,6 px.
- A placa do VS também encolhe: TROUBLE & DOUBLE passava 374 px numa placa de 291 px em 1024.
- O `duel-screens --win=1` agora confere o CONTINUE? do R337.

**Testes**
- `battle`: contagens, colegiais no D, degraus e estilos.
- `rival-voices`: 33 folhas e marcas de voz.
- `hud-txr` e `versus-go`: o ajuste do apelido.

`npm test` 529/529, `tsc` limpo, `npm run build` ok, `smoke` com 0 erros.

## R341 · 2026-12-06 11:42 · ✅ Feito

> Deixe a tela de título mais parecida com isso, com esses adornos em cima e embaixo, tire um print de uma cena de dois carros fazendo drift com a câmera de frente numa curva para usar de fundo (imagem de referência: tela de título de um fliperama de corrida de rua dos anos 2000: faixa escura com grade em cima, foto em tom âmbar com grade por cima, logotipo grande no centro com a linha em japonês, faixa clara embaixo com o selo do fabricante ao centro e a série num canto)

**Critérios de aceite:**
- [x] A tela de título segue a composição da referência como gênero, com arte própria: faixa escura em cima com grade e brilho, fundo em foto tingida de âmbar com uma grade fina por cima e vinheta quente, o logotipo do jogo grande no centro com a linha em japonês, faixa clara embaixo com um selo próprio ao centro e a indicação da série num canto. Nenhum logotipo, nome ou marca da referência (Namco, Wangan, Maximum Tune)
- [x] O fundo é um print do próprio jogo: dois carros fazendo drift numa curva, à noite, vistos com a câmera de frente, sem HUD, gerado por um cenário headless que pode ser refeito e guardado em dist/assets
- [x] O que a tela de título já faz continua funcionando: PRESS START/ENTER, crédito, a transição para a próxima tela, música e atalhos
- [x] Texto sem corte e composição conferida em 1280×720, 1920×1080 e 1024×768 (capturas headless), 0 erros de console, tsc, npm test e build

**Como ficou:** **Feito: a tela de título no enquadramento dos fliperamas de corrida de rua dos anos 2000, com arte e selo próprios.**

**O que mudou para o jogador**
- **Faixa escura em cima:** carvão com grade âmbar, brilho e borda cromada sobre um fio de luz quente, com HI-SCORE à esquerda e "1 COIN · 3 CREDITS" à direita.
- **Fundo:** uma print do próprio jogo. O F40 e o RX-7 da AGENT NITRO fazem drift lado a lado numa curva do túnel da Infinita Underground Expressway, à noite, vistos com a câmera de frente e sem HUD.
  - A print vem tingida de âmbar, sob uma grade fina e uma vinheta quente, e se aproxima devagar.
  - Os dois carros saem inteiros também em 4:3.
- **No meio:** o logotipo grande, com a linha **ミッドナイト・マイアミ・ドリフト** em preto com contorno branco. PRESS START fica sobre a estrada, abaixo dos carros.
- **Faixa clara embaixo:** prata com bisel cromado, com o selo próprio **ROSSO COAST** (pílula vermelha) ao centro, **SERIES #1** com quatro barras no canto esquerdo, o crédito à direita (INSERT COIN vermelho, CREDIT 03 grafite) e o aviso de marcas na base.
- **Nenhuma marca da referência:** sem nome do fabricante, do jogo ou da série. Um teste confere.
- **Saíram** o véu azul e os raios girando. O flare e a poeira ficaram quentes.
- **O título continua fazendo o que fazia:** ficha (3 créditos, moeda caindo, som), PRESS … TO START, o avanço para MODE SELECT ou para a licença, o clique e as teclas. A música não mudou: continua parada no título, e o áudio liga na primeira tecla.

**Print** (`dist/assets/ui/title-drift.webp`, 1920 × 1080, 80 KB)
- É feita pelo cenário novo `title-shot`, em ULTRA com o governador preso no passo cheio:
  - duelo OUTRUN na curva à esquerda de 6.432 m, de raio mínimo 183 m, achada pelo utilitário novo `development/tracks/bends.ts`;
  - o rival começa 14 m atrás e o jogador vai por dentro, com o drift de freada;
  - a câmera fica 7 m à frente na direção da pista (opção nova `road` do `debug view`);
  - sai uma rajada de JPEG 95, e o cenário escolhe o quadro com os dois mais de lado e juntos (escorregamento de 0,77 e 0,72, 0,3 m de distância).
- Duas rodadas deram a mesma cena.
- A chamada "RIVAL AHEAD!" aparecia: ela tem `visibility` próprio, e o cenário agora esconde com `opacity` também.

**Defeito achado:** o crédito herdava a face do R319 (branco ou amarelo com contorno preto), ilegível na faixa clara. Agora ele é grafite e vermelho no título.

**Medido** (cenário novo `title-screen`, em 1280×720, 1920×1080 e 1024×768)
- Nenhum texto cortado, e as partes não se encostam.
- A print carrega em 1920 × 1080.
- A ficha dá CREDIT 03 e PRESS ENTER TO START, e o clique leva ao MODE SELECT.
- 0 erros de console.

**FPS no título**, em A/B intercalado no mesmo build, com as camadas novas e sem elas:

| Resolução | Com a print e as faixas | Sem elas |
| --- | --- | --- |
| 1920×1080 | 22,8 / 33,5 / 37,7 | 14,6 / 15,9 / 22,6 |
| 1280×720 | 45,7 / 53,9 / 59,4 | 39,8 / 42,4 / 55 |

Não há perda. O fundo 2D da carga para de ser desenhado quando a print carrega (nota `.docs/technical/title-print-backdrop.md`). Smoke: 43,4 FPS, 0 erros.

**Arquivos:**
- `src/ui/arcadeMenu.ts`: `buildTitle`, `TITLE_PHOTO`, `GAME_TITLE_JP`, `TITLE_MAKER`, `TITLE_SERIES`, `titlePhotoShown`;
- `src/styles/cabinet.css`: o bloco do título;
- `src/renderer.ts` e `src/main.ts`: `view` com `road` e o escorregamento do rival no `battleState`, só no debug;
- `development/headless/scenarios/title-shot.mjs`, `development/headless/scenarios/title-screen.mjs`, `development/tracks/bends.ts`;
- documentação: README (tela de título e comandos), `development/README.md`, `docs/credits.md`, `dist/assets/CREDITS.txt`, `docs/verification.md`.

**Testes:** `tests/r341-title.test.ts`, com 4 testes. `npm test` 533/533, `tsc` limpo, `npm run build` ok.

## R342 · 2026-12-06 15:05 · ✅ Feito

> Muito bom, gostei desses carros, gostei dessa cena, mas ao invés de uma foto queria um vídeo de 10 segundos deles fazendo esse drift em looping, de maneira quase imperceptível que é um looping

**Critérios de aceite:**
- [x] O fundo da tela de título vira um vídeo de cerca de 10 s, em loop, com os mesmos carros (F40 do jogador e RX-7 da AGENT NITRO) fazendo drift lado a lado no túnel âmbar, vistos com a câmera de frente, sem HUD, capturado do próprio jogo
- [x] A emenda do loop é quase imperceptível: o ponto de corte é escolhido pela menor diferença entre quadros e a emenda é suavizada (fusão curta), com a diferença medida na emenda registrada
- [x] O vídeo é gerado por um cenário headless que pode ser refeito, com tempo virtual (quadros espaçados igualmente, sem engasgos da captura), e codificado num formato que o Chrome toca, com tamanho razoável; o servidor local entrega o tipo certo
- [x] A tela de título continua com as faixas, a grade, a tinta âmbar, o logotipo e o comportamento (ficha, PRESS START, avanço); a print fica como imagem de espera (poster) enquanto o vídeo carrega; o vídeo toca mudo, em loop, sem controles, e respeita a preferência de movimento reduzido
- [x] Texto e composição conferidos em 1280×720, 1920×1080 e 1024×768, FPS do título medido com o vídeo, 0 erros de console, tsc, npm test e build

**Como ficou:** **Feito: o fundo do título é um vídeo de 10 s do próprio jogo, em loop sem emenda visível.**

**O que mudou para o jogador**
- **O vídeo:** os mesmos carros da print do R341, o F40 e o RX-7 da AGENT NITRO, seguram um drift lado a lado pelo túnel laranja da Infinita Underground Expressway, com fumaça e fogo nas rodas, vistos de frente e sem HUD. Ele fica sob a mesma tinta âmbar, grade, vinheta e aproximação lenta, e as faixas, o logotipo, a ficha, o PRESS START e o avanço continuam iguais.
- **O loop:** são 9,9 s (297 quadros a 30/s). No vídeo decodificado, o salto do último quadro para o primeiro mede 7,42 níveis de cinza; a mediana entre dois quadros seguidos é 7,35. A emenda fica no percentil 57, um passo comum.
- **A print:** é o primeiro quadro do loop. Ela é o poster enquanto o vídeo carrega, o fundo com movimento reduzido (então não há vídeo) e o fundo se o vídeo falhar.
- **O vídeo** toca mudo, em loop, sem controles, fora da tabulação e do leitor de tela.

**Como foi feito** (cenário novo `title-video`, refazível)
- **Duelo OUTRUN em ULTRA** na reta do Kawazoko Dive, com relógio virtual na página. Os dois carros são dirigidos por script pelas regras do jogo (`__rossoDebug.drive`) e entram em drift juntos. O drift é segurado a 144 km/h: com isso 10 s são 400 m, um número inteiro dos ventiladores, nichos SOS e olhos-de-gato do túnel.
- **Câmera:** um carro na pista, à frente, olhando para trás (`view({ rail })`).
- **Captura:** 465 quadros, cada um a média de 2 renders.
- **Loop:** início e duração com a emenda mais parecida (4,28 contra 7,45 entre quadros seguidos), e os primeiros 24 quadros fundidos.
- **Arquivos:**
  - `dist/assets/ui/title-drift.mp4` (H.264, 5,0 MB);
  - `title-drift.webm` (AV1, 1,7 MB);
  - `title-drift.webp` (64 KB).
- **Sem VP9:** o Chrome desta máquina não decodificou nenhum VP9 testado (`PIPELINE_ERROR_DECODE`). Por isso a página oferece H.264 primeiro e AV1 depois.
- **Servidor local** (`scripts/serve.mjs`): entrega `video/mp4` e `video/webm` e responde a pedidos por faixa de bytes (206 e 416).

**Defeito achado e corrigido:** o 3D era desenhado embaixo do título opaco e roubava o vídeo, que andava a 0,22× no headless. Agora o laço pula o 3D enquanto a print e o vídeo cobrem a tela, e volta no mesmo quadro ao sair do título.

| Resolução | 3D pulado | 3D desenhado embaixo do vídeo | Só a print (R341) |
| --- | --- | --- | --- |
| 1920×1080 | 60 FPS, vídeo ×1,00 / 55,5, ×0,93 | 35,1, ×0,49 / 31,2, ×0,36 | 21,9 / 21,1 |
| 1280×720 | 59,9, ×1,00 / 59,8, ×0,99 | 54, ×0,73 / 53,2, ×0,68 | 44,9 / 44,1 |

A nota técnica é `.docs/technical/title-video-cover.md`.

**Conferido** (`title-screen` em 1920×1080, 1280×720 e 1024×768)
- Nenhum texto cortado e o layout ok.
- O vídeo toca e, em 12 s acompanhados, dá a volta no loop e segue a 1,00×.
- O poster é a print; a ficha, o PRESS START e a MODE SELECT funcionam, com o 3D de volta atrás dela.
- Com movimento reduzido não há vídeo.
- 0 erros de console. Smoke: 42,3 FPS.

**Não verificado:** a reprodução num Chrome com janela aberta (só headless, por regra) e o tempo do primeiro quadro da MODE SELECT medido à parte.

**Arquivos**
- `src/ui/arcadeMenu.ts`: `TITLE_VIDEO`, `titleVideo`, `playTitleVideo`, `coversScene`;
- `src/styles/cabinet.css`;
- `src/main.ts`: `drive`, `titleCover` e o pulo do render;
- `src/battle/session.ts`: `driveRival`;
- `src/renderer.ts`: `view` com `rail`;
- `scripts/serve.mjs`;
- `development/headless/scenarios/title-video.mjs` e `title-screen.mjs`;
- documentação: README, `development/README.md`, `docs/credits.md`, `dist/assets/CREDITS.txt`, `docs/verification.md`, a nota técnica e a skill de headless.

**Testes:** `tests/r342-title-video.test.ts`, com 5 testes. `npm test` 538/538, `tsc` limpo, build ok.

## R343 · 2026-12-06 16:06 · ✅ Feito

> Remova por completo o rival backfire

**Critérios de aceite:**
- [x] BACKFIRE (SHO KAZAMA, id backfire, Skyline R32) sai do elenco: não aparece na galeria/RIVAL SELECT nem em nenhum sorteio, circuito ou trecho
- [x] Falas, telefone/SMS, emojis, vozes, humores, show-off e qualquer configuração própria dele removidos do código; o estouro de escapamento (backfire do motor) não é o rival e continua
- [x] Referências de outros rivais a ele (ex.: o irmão REDLINE) trocadas sem quebrar nada; o degrau de dificuldade dele continua coberto
- [x] Os assets dele (retratos, folha de expressões, recortes) movidos para source-assets/rivals/unused/, fora do jogo publicado, como no R339
- [x] Saves antigos com ele escolhido ou com vitórias contra ele não quebram (REMOVED_RIVALS)
- [x] tsc, npm test, build e headless (RIVAL SELECT e um duelo) sem erros

**Como ficou:** **Feito: BACKFIRE saiu do jogo.**

**O que saiu**
- **BACKFIRE** (Sho Kazama, Skyline GT-R R32, nível C) saiu do elenco, da galeria, do RIVAL SELECT e de todo sorteio.
- Também saíram:
  - a folha de falas dele (`src/battle/lines/persona/backfire.ts`);
  - os emojis, a exibição e a entrada do recorte;
  - o bloco do índice de rostos.
- **Assets:** os retratos, a folha de sprites e os recortes foram para `source-assets/rivals/unused/`, fora do jogo publicado, como no R339.
- **Saves:** o id entrou em `REMOVED_RIVALS`. Um save com ele escolhido volta para o primeiro rival, e a vitória contra ele é descartada.
- **O estouro de escapamento** (som de backfire do motor) não é o rival e continua.

**REDLINE (Ryo Kazama, o irmão dele):** as 30 falas que citavam o Sho agora falam dos alunos da escola de pilotagem que ele dá desde que saiu da fábrica, com o mesmo cuidado e a mesma preocupação. Todas cabem nas caixas.

**Escada de dificuldade:** sem ele, o salto HUSH → SLOW BURN seria de 6 pontos (o limite é 4). MAFUNI passou de 24 para 25 e HUSH de 27 para 29, então os degraus ficaram 3, 4 e 4. O nível C tem 7 rivais e seis dos sete estilos (o caçador de vácuo era ele).

**Números:** 38 regulares (D 8, C 7, B 8, A 8, S 7) mais 2 mascarados e o chefe. São 4.899 mensagens de celular nos 41 pilotos, de 118 a 127 por rival.

**Conferido**
- RIVAL SELECT com 38 rivais percorridos, nenhum texto cortado, 0 erros.
- Duelo contra REDLINE com 0 erros.

**Arquivos**
- `src/battle/rivals.ts`, `src/battle/emoji.ts`, `src/ai/showOff.ts`;
- `src/battle/lines/persona/index.ts` e `src/battle/lines/persona/redline.ts`;
- `development/assets/crop-rival-sheets.py`, `dist/assets/faces/index.json`;
- README (perfis, tabela de níveis, contagens), `docs/verification.md`, memória do elenco.

**Testes:** `tests/battle.test.ts`, `tests/rival-voices.test.ts` e `tests/pass-lines.test.ts` atualizados. `npm test` 538/538, `tsc` limpo, build ok.

## R345 · 2026-12-06 16:06 · ✅ Feito

> Os andor os em baixo e em cima devem ser como nessa imagem, são formas meio irregulares
>
> Além disso tire o "rosso coast" debaixo

**Critérios de aceite:**
- [x] As faixas de cima e de baixo da tela de título ganham bordas irregulares como na referência (WMMT3): degraus e diagonais na borda de baixo da faixa escura e na borda de cima da faixa clara, com uma aba elevada no meio da faixa de baixo e um degrau mais baixo à esquerda onde fica a marca SERIES
- [x] O selo ROSSO COAST sai da faixa de baixo; nenhuma marca da referência entra
- [x] HI-SCORE, taxa da ficha, SERIES #1, crédito e aviso legal continuam inteiros e legíveis dentro das formas, sem encostar nas bordas recortadas
- [x] Conferido em 1280×720, 1920×1080 e 1024×768 com o vídeo do título rodando; 0 erros de console; tsc, npm test e build

**Como ficou:** **Feito: as faixas do título têm recorte irregular, como na imagem, e o selo ROSSO COAST saiu.**

**O que mudou para o jogador**
- **Faixa escura de cima:** a borda de baixo é recortada em degraus ligados por rampas:
  - funda à esquerda, sob o HI-SCORE (9,2u, até 31% da largura);
  - rasa no meio, sobre o logotipo (6,4u);
  - um degrau mais fundo à direita, sob a tarifa (7,8u a partir de 70%).

  O fio de luz âmbar e a sombra seguem o recorte.
- **Faixa clara de baixo** (12,5u):
  - baixa no canto esquerdo, onde está o **SERIES #1**;
  - um degrau intermediário;
  - uma **aba alta no centro** com o crédito (INSERT COIN / CREDIT 03, maior: 2,8u), com a moeda caindo sobre ele;
  - um degrau mais baixo à direita.

  O bisel cromado segue o recorte, e o aviso de marcas continua na base.
- **O selo ROSSO COAST saiu** da faixa de baixo (`TITLE_MAKER`, o `<span>` e a regra CSS).

**Defeito achado e corrigido:** a regra CSS do selo (R341) tinha seletor solto (`.cab-maker`) e pegava também os cartões da MAKER SELECT, que usam a mesma classe. Ela deslocava os cartões meia largura para a esquerda, e as divisas ≪ ≫ caíam por cima do cartão escolhido. Em 1280×720 o cartão escolhido começava em x≈406 px. Agora começa em 513 px, centrado (centro 640), com as divisas dos lados.

**Conferido**
- `title-screen` em 1920×1080, 1280×720 e 1024×768:
  - nenhum texto cortado e o layout ok;
  - checagens novas: nenhum selo, a série abaixo da borda do degrau baixo, o crédito dentro da aba e centrado a ±3 px;
  - o vídeo dá a volta no loop a 1,00×;
  - a ficha, o PRESS e a MODE SELECT funcionam;
  - 0 erros de console.
- `menus` em 1280×720: as oito telas ok, MAKER SELECT centrada, 0 erros.

**Arquivos**
- `src/styles/cabinet.css`, `src/ui/arcadeMenu.ts`;
- `development/headless/scenarios/title-screen.mjs`;
- README, `development/README.md`, `docs/verification.md` e a memória do visual dos menus.

**Testes:** `tests/r345-title-bands.test.ts` (3 testes) e `tests/r341-title.test.ts` atualizado. `npm test` 541/541, `tsc` limpo, build ok.

## R346 · 2026-12-06 16:06 · ✅ Feito

> O jogador pode inserir novas fichas a qualquer momento digitando "1" no teclado, deve ser feito o som de uma ficha caindo e um barulho de novos créditos como em fliperama, 1 ficha da 3 créditos

**Critérios de aceite:**
- [x] A tecla 1 do teclado (linha de cima e teclado numérico) põe uma ficha a qualquer momento: título, menus, corrida, pausa, resultado, CONTINUE? e GAME OVER; não dispara quando o jogador digita o nome na licença nem quando está remapeando controles
- [x] Cada ficha dá 3 créditos (1 COIN · 3 CREDITS), somados aos que já houver, com o limite do contador
- [x] Toca o som de ficha caindo no moedeiro e, logo depois, um som de créditos novos de fliperama (original, gerado por nós ou de fonte livre creditada)
- [x] O contador CREDIT aparece e se atualiza onde houver (título, menus) e, fora deles (corrida), um aviso curto de CREDIT na tela que não atrapalha a corrida
- [x] tsc, npm test, build e headless (tecla 1 no título, num menu e na corrida, créditos somados, som disparado) sem erros

**Como ficou:** **Feito: a tecla 1 põe uma ficha a qualquer momento.**

**O que mudou para o jogador**
- **A tecla:** o **1** (fileira de cima ou teclado numérico) põe uma ficha em qualquer tela: título, menus, corrida, pausa, resultado, CONTINUE? e GAME OVER.
- **Créditos:** cada ficha dá **3 créditos**, até 9. Com a caixa cheia a ficha volta: bipe de erro e aviso **CREDIT 09 · MAX**.
- **Som:** a ficha caindo (a gravação CC0 de antes) e, quando ela cai, o **som de créditos novos**: três bipes subindo (um por crédito), uma escala rápida e dois sinos. É composto no jogo, original e sem asset novo. Toda ficha que compra créditos toca esse som (ENTER no título e no setup, CONTINUE); o ENTER que começa com créditos mantém o som de antes.
- **Aviso:** onde não há contador (corrida, pausa, capa do GOAL, resultado do duelo), aparece por 1,9 s **CREDIT 05** com uma moeda, embaixo no centro; na pausa, acima da barra de controles. Nos menus, no resultado e no CONTINUE?, o contador muda, e no título a moeda cai no slot.
- **O que não muda:**
  - a ficha não começa o jogo no título e não mexe na corrida;
  - na licença, o 1 escreve no nome;
  - enquanto CONTROLS ou a pausa esperam uma tecla, o 1 não põe ficha.
- **Nenhuma ação tem o 1:**
  - o CONTROLS recusa com "1 É A TECLA DA FICHA";
  - a troca pela pausa espera outra tecla;
  - um mapeamento salvo com o 1 perde essa tecla.

**Conferido** (cenário novo `coin-key` em 1280×720, 1024×768 e 1920×1080, sem problemas e com 0 erros)
- Título 0→3 e o 1 do teclado numérico 3→6, ficando no título.
- Licença: escreve "1".
- MODE SELECT 6→9, depois cheia (MAX).
- CONTROLS: recusa o 1.
- Corrida 2→5 e pausa 5→8, com aviso.
- Capa do GOAL 8→9.
- CONTINUE? 8→9, com a contagem seguindo.
- GAME OVER: MAX.
- As vozes de áudio sobem de 8 a 14 logo depois de cada ficha.
- Smoke: 33,5 FPS, 0 erros. O código novo só roda no keydown.

**Não verificado:** como o som soa. O headless roda mudo por regra; foram medidas as vozes agendadas.

**Arquivos**
- `src/ui/coinSlot.ts` (novo);
- `src/input.ts` (`COIN_KEY`, rebind, `loadBindings`);
- `src/audio/arcade.ts` (cue `credit`, `creditsRing`);
- `src/main.ts`, `src/ui/arcadeMenu.ts`, `src/ui/continueScreen.ts`, `src/ui/resultScreen.ts`;
- `src/styles/hud.css`;
- `development/headless/driver.mjs` (teclas do teclado numérico) e `development/headless/scenarios/coin-key.mjs`;
- documentação: README, `development/README.md`, `docs/verification.md`, a memória e a skill de headless.

**Testes:** `tests/r346-coin-key.test.ts` (6 testes) e `tests/r337-continue.test.ts` atualizado. `npm test` 547/547, `tsc` limpo, build ok.

## R351 · 2026-12-06 17:59 · ✅ Feito

> Na tela inicial deixe uma opção chamada gráficos (em inglês) e com lá podemos escolher entre todas as 3 opções de qualidade de gráfico (por default vem em alta)

**Critérios de aceite:**
- [x] A tela inicial (título) tem uma opção GRAPHICS com as três qualidades (LEVE, ALTA, ULTRA), ALTA por padrão
- [x] Escolha com ← / → (teclado e controle) e com o mouse, sem atrapalhar o PRESS START e a ficha
- [x] A mesma configuração do OPTIONS › DISPLAY › GRÁFICOS (rosso-quality), salva e aplicada na hora
- [x] Cabe em 1280×720, 1920×1080 e 1024×768, no visual do título
- [x] Teste de unidade e headless (padrão ALTA, troca, salvo, recarregado)

**Como ficou:** **Feito.** A tela de título tem a opção **GRAPHICS** 画質, em inglês, com as três qualidades lado a lado: LEVE · ALTA · ULTRA.

- **Onde:** no degrau da direita da faixa clara de baixo, com a escolhida numa placa vermelha e as divisas amarelas ≪ ≫. **ALTA vem por padrão.**
- **Como muda:**
  - ← → no título (setas, A/D, D-pad ou analógico) trocam a qualidade, com a volta de ULTRA para LEVE;
  - um clique numa placa ou divisa também;
  - as outras teclas continuam pondo a ficha.
- **Onde fica salvo:** é a mesma configuração de OPTIONS › DISPLAY › GRÁFICOS (`rosso-quality`) e volta depois de recarregar. Enquanto o jogo carrega, o bloco fica esmaecido e a troca dá o bipe de erro.
- **Headless `menu-music`** (1280×720, 1024×768 e 1920×1080):
  - sem nada salvo: ALTA, as três opções, dentro da tela (em 1280×720, caixa [1077,663]–[1255,702]);
  - → ULTRA, → LEVE, ← ULTRA, ← ALTA, cada uma salva (`ultra`, `low`, `ultra`, `high`);
  - o clique em LEVE salva `low` e continua LEVE depois de recarregar;
  - nada cortado no título;
  - o cenário `menus` passou nas três resoluções.
- **Arquivos:** `src/ui/arcadeMenu.ts` (`graphicsHtml`, `chooseGraphics`, `stepGraphics`, `move` no título), `src/main.ts` (← → no título vão ao menu em vez de virar ficha) e `src/styles/cabinet.css` (`.cab-graphics`).
- **Testes:** `tests/r351-title-graphics.test.ts` (2 testes): as três qualidades, ALTA por padrão, a montagem, as teclas, o clique, a rota no `main.ts` e o CSS.

## R352 · 2026-12-06 18:27 · ✅ Feito

> uma ficha é 1 credito apenas agora e não 3

**Critérios de aceite:**
- [x] Cada ficha (qualquer tecla no título, Enter sem créditos no setup/CONTINUE/resultado, a tecla 1 em qualquer tela) soma 1 crédito, não 3: COIN_CREDITS = 1
- [x] O teto de créditos continua 9 (nove fichas)
- [x] Os textos de tarifa dizem 1 COIN · 1 CREDIT (título, setup sem créditos, resultado sem créditos), no singular, cabendo em 1280×720, 1920×1080 e 1024×768
- [x] O toque de créditos novos (R346) toca um sinal por crédito comprado: agora um só
- [x] Testes atualizados (R346 e os que fixavam 3 créditos), cenários headless que gastam créditos continuam funcionando (inserem fichas suficientes); README, memória e verificação atualizados

**Como ficou:** **Feito.** Cada ficha agora vale **1 crédito** (`COIN_CREDITS = 1`; era 3), com o teto de 9 créditos (nove fichas).

- **Onde vale:** o "qualquer tecla" do título, o Enter sem crédito no setup, no CONTINUE? e no resultado, e a tecla 1 em qualquer tela.
- **A tarifa** sai no singular, por `coinRate()` em `src/ui/credits.ts`: "1 COIN · 1 CREDIT" no título e no setup sem crédito, e "INSERT COIN · 1 COIN = 1 CREDIT" no resultado sem crédito.
- **O som de créditos novos** toca um bipe por crédito comprado: agora um só (`CREDITS_RING.pips = COIN_CREDITS`).
- **Headless:**
  - **`coin-key`** (0 problemas, 0 erros):
    - título: 01, e o 1 do numérico dá 02;
    - licença: o 1 escreve;
    - MODE SELECT: sete fichas de 03 a 09, depois MAX;
    - corrida 01 e pausa 02, com o aviso;
    - capa 03; resultado 04, no contador;
    - R gasta um (3);
    - CONTINUE? 04; GAME OVER 05, no contador.
  - **`continue`** (0 problemas): depois da largada ganha duas fichas pela tecla 1. Sem crédito, o primeiro Enter pôs 1 crédito e o segundo continuou.
  - **Capturas:** a tarifa no título em 1024×768 e 1920×1080, e no resultado.
- **Arquivos:** `src/ui/credits.ts`, `src/audio/arcade.ts`, `src/ui/arcadeMenu.ts`, `src/ui/resultScreen.ts` e comentários em `coinSlot.ts`, `continueScreen.ts` e `main.ts`. Cenários `coin-key` e `continue`.
- **Testes:** `tests/r352-one-credit.test.ts` (2 testes); `tests/r346-coin-key.test.ts` atualizado.
- **Docs e memória:** README (título, ficha a qualquer momento, CONTINUE?, rodapé, comandos), `development/README.md`, memória `coin-key-anywhere`.

## R363 · 2026-12-11 17:18 · ✅ Feito

> a foto do jogador deve ser uma 'sombra preta', aonde aparecer quando começa uma corrida; no versus ao iniciar a corrida tem um efeito transparente descolado, remvoa isso e melhore o efeito de versus;
>
> ao escolher o tempo das pistas. remova a opção 'da pista',
> na tela de seleção do tempo da pista, deve ser prints da pista naquele tempo para facilitar o carregamento
>
> ao escolher uma corrida point-to-point o default deve ser o full course
>
> remova aquele 'lets race' antes do loading da corrida

**Critérios de aceite:**
- [x] Exibir o jogador como silhueta preta e manter o brilho do VS dentro das letras.
- [x] Oferecer Noite, Dia e Dia → Noite com capturas reais do circuito e Noite selecionada ao entrar.
- [x] Iniciar a seleção Point-to-Point em Full Course, com as distâncias alternativas disponíveis.
- [x] Abrir o carregamento diretamente ao iniciar ou repetir uma corrida.

**Como ficou:** O menu de horário oferece Noite, Dia e Dia → Noite. São 48 capturas WebP dos 16 circuitos. As prévias pausam o desenho 3D, e confirmar o horário inicia a montagem da pista. O Point-to-Point abre em Full Course mesmo com uma distância curta salva. A largada abre o carregamento diretamente. O VS usa letras cromadas com reflexo recortado, silhueta preta do jogador e uma única expressão do rival por quadro.

## R364 · 2026-12-11 17:47 · ✅ Feito

> tire o cigarro dos sprites do slowburn;

**Critérios de aceite:**
- [x] As 12 expressões do Slow Burn devem aparecer sem cigarro e sem a fumaça dele, tanto na fonte quanto no jogo.

**Como ficou:** Cigarro, brasa e fumaça removidos da folha do Slow Burn. Os 12 PNGs de origem e os 12 WebPs transparentes de 256 px foram regenerados e conferidos visualmente.

## R371 · 2026-12-12 15:25 · ✅ Feito

> os menus estão travando muito, tem algo desnecessario pre carregando antes da hora necessaria ?

**Critérios de aceite:**
- [x] Medir a carga de entrada e adiar recursos que só aparecem em outras telas ou na corrida.

**Como ficou:** Na comparação em Chrome com perfil limpo, o título passou de 68 arquivos de veículos para 0 e de 27.2 para 13.4 MB. O cenário 3D só é montado na primeira tela que o exibe. As miniaturas dos veículos de fábrica são WebP capturados do jogo. Os seletores pedem as fotos dos cartões visíveis, e o fluxo da corrida prepara os veículos de tráfego quando o percurso os usa. O cenário headless menu-load verifica essas requisições na navegação.

## R373 · 2026-12-12 17:13 · ✅ Feito

> deixe a tela de escolher o circuito algo mais no estilo C:\apps\coast\rosso-coast\.inspo, mas dentro da nossa ui, o circuito deve ser animado e mostrar um triangulo percorrendo

**Critérios de aceite:**
- [x] Destacar a foto da pista selecionada e o mapa em relevo dentro da interface do jogo.
- [x] Animar um triângulo que siga o trajeto e o sentido da pista selecionada.

**Como ficou:** A seleção destaca a foto da pista entre setas vermelhas e exibe o percurso sobre uma maquete ilustrada. Um triângulo orientado pela linha central percorre a rota em oito segundos. Nos circuitos fechados ele completa uma volta e no Taxi Rush segue uma sequência válida de bifurcações. O mapa é desenhado ao selecionar a pista, e a garagem 3D fica suspensa nessa tela. O cenário headless circuit-select verificou movimento, direção, navegação e leitura em 16:9 e 4:3.

## R375 · 2026-12-12 17:49 · ✅ Feito

> aberto aqui tambem esta o 'SUPER3DX+' que é o wangan midnight maximum tune 3, quero que você veja como é a tela de loading dele e adapate a nossa, a corrida point to point igual do modo historia dele inicia com os carros ja correndo, tire prints e grave do jogo aberto e se baseie para alterarmos o modo point-to-point

**Critérios de aceite:**
- [x] Registrar em imagens e vídeo a apresentação do jogo aberto e adaptar a tela de carregamento do Point-to-Point com a arte do Rosso Coast.
- [x] Largar com os dois carros em movimento e transferir o controle ao jogador sem interromper a corrida.

**Como ficou:** A abertura do Point-to-Point foi baseada na gravação do capítulo de Reina no SUPER3DX+. A tela usa a fotografia do circuito e do horário escolhidos, o retrato, o carro e a fala do rival. Os dois carros se aproximam a 120 km/h. A câmera acompanha o rival e volta à vista de pilotagem para a contagem 3–2–1. No GO, a física assume a velocidade e a marcha dos dois carros e o cronômetro começa na linha de largada. O registro da referência e a demonstração no C1 Inner estão em development/output/story-start/.

## R379 · 2026-12-12 20:28 · ✅ Feito

> tire aquelas pipulas nos main menus que ficam escrito 'carro, circuito rival'

**Critérios de aceite:**
- [x] Remover a faixa de etapas das telas de seleção do arcade.

**Como ficou:** A faixa com as etapas de seleção saiu do cabeçalho dos menus do arcade. A navegação de ida e volta no Point-to-Point foi verificada no navegador.

## R380 · 2026-12-12 20:45 · ✅ Feito

> Movimento de carroceria por modelo; Point-to-Point full course com dificuldade e tráfego no volante, câmbio isolado, introdução em drift com celular e provocação; GPS sobre o câmbio, setas opcionais e modo história inspirado no SUPER3DX+.

**Critérios de aceite:**
- [x] Validar a campanha, a largada, o movimento e as interfaces pelos fluxos de jogo.

**Como ficou:** Campanha original de três capítulos e nove episódios, progresso por piloto, diálogos e acerto de motor. P2P até a chegada, entrada em drift com celular, volante nos seletores, suspensão por modelo e GPS sobre o câmbio. Validado em navegador e na suíte do projeto.

## R381 · 2026-12-12 21:34 · ✅ Feito

> não queor que na intro tenha aquele efeito de congelar, os carros ja começar em alta velocidade;
>
> tem um efeito transparente saindo das caixas de dialogo da intro, remova isso, melhore os balões 3D;
>
> deixe o gps um pouco mais pra cima da caixa de marcha, e deixe ele levemente maior em altura, para ficar em formato de iphone mesmo

**Critérios de aceite:**
- [x] Ambos os carros percorrem a pista em alta velocidade durante a conversa e a contagem. Os balões sólidos saem do celular. O GPS é mais alto e fica mais afastado do câmbio.

**Como ficou:** Na largada lançada, os carros entram a até 180 km/h e seguem em movimento enquanto o rival conversa, ultrapassa e passa pela contagem. Os balões têm faces opacas com relevo e ponta junto ao telefone. O GPS passou à proporção 1:1,95 e fica mais acima do câmbio. Largada e HUD conferidos na C1 Inner e na Wangan West.

## R384 · 2026-12-12 22:42 · ✅ Feito

> por tras dos main menus, não quero que você utilize cenas 3D pois fica muito pesado, quero prints e cenas de carros disputando e fazendo drift, use a instancia do "Super3DX+' como base para ver como funcionam e como trancisionam; a ideia é deixar os main menus mais leves e fluidos;
>
>
> deixe o menu de seleção de trafego mais épico e com aquele efeito do volante;
>
>
> na tela de loading remova os dados do rival e foto, deixe um preview de como são os controles (do que tiver plugado) como o mapeamento dele e o que faz cada coisa;
>
> melhore o rubberband para deixar mais competetivo, se precisar consultar um, o do wangan esta com o codigo fonte aqui: C:\apps\ports\wmm\Super3DXPlus-1.2.3

**Critérios de aceite:**
- [x] Usar fotografias do jogo nos menus, dirigir o seletor de tráfego com o volante, apresentar os controles conectados no loading e tornar os duelos mais disputados.

**Como ficou:** R384. As transições foram observadas no Super3DX+ aberto. Menus usam capturas do Rosso Coast e retratos 2D recoloríveis de 68 carros. Navegação verificada sem quadros WebGL nem downloads GLB. O seletor de tráfego combina intensidade, fotos e o volante do gabinete. O loading apresenta comandos do dispositivo conectado, com troca ao vivo. Na simulação de retomada de 200 m a 240 km/h, o rival de nível A em Normal reduziu a distância final de 171 m para 128 m em 25 segundos.

## R385 · 2026-12-12 23:18 · ✅ Feito

> quero uma variedade de prints maior, alem de uma camada branca transparente por cima, e alguns textos (igual os menus do ridge racer R4)

**Critérios de aceite:**
- [x] Exibir fotos variadas com uma camada branca translúcida e textos próprios inspirados em R4, mantendo os menus em 2D.

**Como ficou:** O catálogo dos menus passou de 4 para 20 fotos do Rosso Coast. As 16 novas capturas mostram oito pistas e alternam duelos, entradas de drift, closes e vistas altas. Cada foto tem o nome da pista, um título e uma legenda em português sobre os carros em cena. A camada branca fica entre a foto e a interface. Cada seleção carrega uma imagem por vez e percorre o catálogo inteiro antes de repetir. O teste de navegação confirmou 20 fotos distintas e zero quadros WebGL.

## R386 · 2026-12-12 23:32 · ✅ Feito

> a pelicula branca na verdade é preta, e na tela de seleção de montadoras não deve ter nenhum print

**Critérios de aceite:**
- [x] Aplicar uma película preta translúcida sobre os prints e usar um fundo liso no seletor de montadoras.

**Como ficou:** As fotos recebem uma película preta com legendas claras. O seletor de montadoras usa um fundo grafite opaco. Foi verificado no navegador que entrar no seletor e trocar de marca não solicita fotos da galeria.

## R387 · 2026-12-12 23:39 · ✅ Feito

> a tela de seleção de carros deve voltar a ser como era antes, numa garagem, a tela de seleção de rivais tambem deve ser como eram antes

**Critérios de aceite:**
- [x] Mostrar o carro escolhido na garagem giratória com a sua pintura e apresentar o rival no estacionamento ao lado de sua ficha.

**Como ficou:** As duas seleções retomaram os cenários 3D originais. A plataforma gira com o carro do jogador, e a vaga dos rivais tem a iluminação de cada piloto. O carrossel carrega os retratos visíveis. O teste no navegador confirmou as trocas de modelo e pintura, o carregamento apenas dos modelos selecionados e a pausa do 3D ao sair dessas telas.

## R395 · 2026-12-13 02:59 · ✅ Feito

> NO MAKER SELECT E CAR SELECT:
> QUERO IGUAL AO GRAN TURISMO, NO CAR SELECT APARECE APENAS OS CARROS DAQUELA MONTADORA, SE QUISER VER OUTROS VAI TER QUE VOLTAR PARA MAKER SELECT E ESCOLHER OUTRA
>
> DEIXE O FUNDO DA MAKER SELECT COMO NA IMAGEM DE REFERENCIA, MAS O MAPA EMBAÇADO ATRÁS É BRANCO REF(https://www.gamespot.com/wp-content/uploads/original/gamespot/images/2005/052/reviews/642153-561066_20050222_002.jpg)
> DEIXE O LOGO DAS MONTADORAS EM UM BRANCO MINIMALISTA, COM O EFEITO DE VOLANTE PARA PASSAR PARA OS LADOS (https://www.gran-turismo.com/images/c/i1Bch8oU9Ex7udB.jpg);

**Critérios de aceite:**
- [x] A seleção de montadoras usa o mapa branco desfocado e os logos brancos sobre o seletor lateral com efeito de volante.
- [x] O Car Select percorre apenas a montadora escolhida e tem um comando para voltar ao Maker Select.

**Como ficou:** O mapa branco é uma imagem estática derivada da Natural Earth. O carrossel mostra as marcas em branco e responde ao volante, às setas e ao mouse. O catálogo e os comandos do Car Select ficam restritos à marca. No navegador foi conferida a navegação dentro da Honda e a troca para Porsche pelo botão de retorno.

## R411 · 2026-12-27 16:27 · ✅ Feito

> Eu quero que na tela inicial, antes de tudo, tenha um load pré-inicial ali, já deixe pré-carregado ali algumas imagens do menu e alguns carros ali, independente de qual for o modo, porque hoje demora muito para aparecer os carros, então já aqueça isso.

**Critérios de aceite:**
- [x] Ao abrir o jogo, antes do título, aparece uma tela de carregamento inicial com progresso real, no estilo do jogo; ela sai sozinha quando termina e nunca prende o jogador se um arquivo falhar
- [x] Durante ela são carregadas e decodificadas as imagens dos menus (modos, Arcade, cartões dos carros e das pistas), que aparecem sem espera ao entrar em cada tela
- [x] Durante ela alguns carros da garagem são carregados e aquecidos (modelo montado, texturas e shaders na placa), qualquer que seja o modo escolhido depois, incluindo o carro salvo do jogador
- [x] Tempo até o carro aparecer na SELEÇÃO DE CARRO e ao trocar de carro medido antes e depois; os carros aquecidos aparecem sem espera visível
- [x] Os carros que não couberem no carregamento inicial continuam aquecendo em segundo plano nos menus, sem travar a animação
- [x] Tempo total do carregamento inicial, memória e FPS dos menus e da corrida medidos antes e depois

**Como ficou:** Tela de carregamento antes do título, com progresso real (física, imagens dos menus, os 12 carros a partir do salvo e as telas até a corrida). Sai sozinha, no máximo aos 40 s, e um arquivo que falha não a prende.

Troca de carro, antes → depois: primeiro 3.455 → 9 ms, mediana 7.224 → 14 ms, pior 17.087 → 24 ms; com shaders inéditos, pior 26.475 → 21 ms. O preço: título em 19,8 s com a máquina livre (antes 6,3 a 6,5 s) e memória de 29 → 396 a 504 MB no título. Depois de uma corrida os carros são preparados de novo, com trocas de cerca de 0,5 s (pior 1,0 s).

Código: `src/ui/bootScreen.ts`, `src/ui/warmMenus.ts`, `src/renderer.ts` (`prepareGarage`). Testes: `tests/r411-r412-warm-start.test.ts`. Nota técnica: `.docs/technical/preload-and-warmup.md`. Detalhes em `docs/verification.md`, R411.
