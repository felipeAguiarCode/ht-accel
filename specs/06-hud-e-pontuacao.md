# Spec 06 · HUD, pontuação, skill chain e ranking

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R004 · 2026-12-02 18:20 · ✅ Feito

> deixe as huds durante o jogo em si muito mais parecida com as de maquinas de arcade de wagan midnight, (se precisar baixar assets baixe)

**Como ficou:** HUD inspirada no Wangan; depois refinada para o estilo Forza Horizon (R54, R57, R61).

## R021 · 2026-12-02 19:42 · ✅ Feito

> quero o sistema de pontuação e barra de equilibrio do drift um pouco mais pra cima, fora da visão do carro, quero algo mais ao estilo forza horizon 5, aonde os numeros e multiplicador vão subindo, e dependendo do tipo de drift ele vai aparecendo embaixo tipo 'gear drift', 'awsome drift', e dependendo do nivel e combo de diferente tipos ganho selos igual em forza horizon 5 que aparece em uma caixinha como 'awesome skill chain', 'drift king', etc; quero esse menu de drift estilo forza horizon e um sistema de equilibrio como tem hoje um ranking ao estilo devil may cry que vai subindo tipo 'd' de 'drifter', 'c' de 'crazy'. com efeitos parecidos e supindo até o SSS, dependendo do nível ele vai mudando de cor e o efeito estilo devil may cry

**Como ficou:** Skill chain estilo FH5 no alto e rank estilo DMC de D a SSS. `src/skills.ts`, `src/ui/hud.ts`.

## R022 · 2026-12-02 19:44 · ✅ Feito

> ações como passar por entre carros, quase bater, passar por um fio e etc vão combando no drift e vai aparecendo o nome do efeito, crie mais situações que vão combando igual no forza horizon

**Como ficou:** Near-miss, passar entre carros e outras situações entram no combo.

## R024 · 2026-12-02 19:51 · ✅ Feito

> hoje durante a gameplay tem no canto superior esquerdo o nome do jogo remova isso

**Como ficou:** Nome do jogo removido da gameplay.

## R027 · 2026-12-02 19:55 · ✅ Feito

> remova do canto inferior esquerdo aqueles atalhos de significado de controles

**Como ficou:** Atalhos de controle removidos do canto inferior esquerdo.

## R038 · 2026-12-02 20:31 · ✅ Feito

> quero o sistema de pontuação e barra de equilibrio do drift um pouco mais pra cima, fora da visão do carro, quero algo mais ao estilo forza horizon 5, aonde os numeros e multiplicador vão subindo, e dependendo do tipo de drift ele vai aparecendo embaixo tipo 'gear drift', 'awsome drift', e dependendo do nivel e combo de diferente tipos ganho selos igual em forza horizon 5 que aparece em uma caixinha como 'awesome skill chain', 'drift king', etc; quero esse menu de drift estilo forza horizon e um sistema de equilibrio como tem hoje um ranking ao estilo devil may cry que vai subindo tipo 'd' de 'drifter', 'c' de 'crazy'. com efeitos parecidos e supindo até o SSS, dependendo do nível ele vai mudando de cor e o efeito estilo devil may cry; coisas como drift quebrado por um fio etc aparece ali de maneira discreta ao invés de uma caixa

**Como ficou:** Igual a R21.

## R039 · 2026-12-02 20:32 · ✅ Feito

> tire do velocimento 'proxima troca'

**Como ficou:** "Próxima troca" removido do velocímetro.

## R040 · 2026-12-02 20:33 · ✅ Feito

> a pontuação deve ficar no alto do canto superior direito

**Como ficou:** Pontuação no canto superior direito.

## R041 · 2026-12-02 20:33 · ✅ Feito

> a linha de trecho deve ficar no canto superior esquerdo

**Como ficou:** Linha de trecho no canto superior esquerdo.

## R044 · 2026-12-02 20:45 · ✅ Feito

> perfect shift não deve contar pro combo, alem disso as tecnicas de drifts não devem empilhar uma embaixo da outra, devem ir substituindo a outra

**Como ficou:** Troca perfeita fora do combo; técnicas substituem a anterior.

## R045 · 2026-12-02 20:46 · ↪️ Substituído

> os selos devem ser menores e aparecem no lugar da ultima tecnica de drift

**Como ficou:** Selos removidos em R52.

## R046 · 2026-12-02 20:49 · ↪️ Substituído

> os selos devem aparecer bem menores e devem ter mensagens tipo 'you are very cool', 'man this is insane', 'i feel need, the need for speed', e frases curtas, postivas e encorajadoras

**Como ficou:** Frases viraram as "cool phrases" de R52.

## R048 · 2026-12-02 20:50 · ↪️ Substituído

> o selo desbloqueado deve aparecer no lado direito de baixo da barrinha de ranking

**Como ficou:** Selos removidos em R52.

## R051 · 2026-12-02 20:59 · ✅ Feito

> hoje o 'SSS' fica brilhando com cores de arco iris, não gostei disso, ficou muito epilético, deixe epico mais sem esse efeito

**Como ficou:** SSS épico sem arco-íris.

## R052 · 2026-12-02 21:00 · ✅ Feito

> remova a ideia dos selos, deixe essa frase de afirmação ali aonde fica aparecendo as tecnicas de drift que foram utilizadas, sempre frases curtas e de afirmação, elas ficam um tempo na tela, depois são trocadas novamente pelas técnicas, devem aparecer de tempo em tempo, frases cool sempre em ingles

**Como ficou:** Frases curtas em inglês alternam com as técnicas de drift.

## R054 · 2026-12-02 21:02 · ✅ Feito

> tanto o mapa no radar quanto o velocimetro estão muito coloridos, deixe eles mais como o estilo da hud do forza horizon 5

**Como ficou:** Radar e velocímetro discretos, estilo FH5.

## R055 · 2026-12-02 21:03 · ✅ Feito

> o velocimentro pode ser como é hoje de gauge, ou uma caixa inspirada em outrun 2 coast to coast

**Como ficou:** Velocímetro em gauge.

## R057 · 2026-12-02 21:11 · ✅ Feito

> as huds durante a gameplay tão muito coloridas, quero algo 'branco' quase transparente igual as forza horizon

**Como ficou:** HUD branca quase transparente.

## R060 · 2026-12-02 21:17 · ✅ Feito

> a parte do proximo trecho eu quero que fique no lado direito, abaixo da barra do rank e que tenha efeito de aparecer igual é nos jogos rally da FIA

**Como ficou:** Próximo trecho à direita, abaixo do rank, com entrada estilo rally.

## R061 · 2026-12-02 21:41 · ✅ Feito

> a hud da gameplay esta muito branca, quero uma leve cor de acento; no radar de roadmap deixe uma borda (tipo do need for speed undeground 2)

**Como ficou:** Cor de acento e borda no radar.

## R063 · 2026-12-02 21:42 · ✅ Feito

> o quadro da missão deixe levemente mais para baixo

**Como ficou:** Quadro da missão mais baixo.

## R067 · 2026-12-02 21:59 · ✅ Feito

> No resultado final também deixe o melhor stylish ranking

**Como ficou:** Melhor style rank no resultado. `src/ui/resultScreen.ts`.

## R072 · 2026-12-02 22:24 · ✅ Feito

> A caixinha de pontuação deve ficar levemente mais para baixo está muito grudado hoje no tempo

**Como ficou:** Caixa de pontuação afastada do tempo.

## R075 · 2026-12-02 22:28 · ✅ Feito

> Deixe o radar a esquerda sem as ranhuras, deixe mais minimalista igual em forza horizon

**Como ficou:** Radar minimalista, sem ranhuras.

## R097 · 2026-12-03 00:10 · ✅ Feito

> Deixa a caixa de missão levemente mais para baixo 
>
>
> A caixa de curva deixe levemente maior

**Como ficou:** Missão mais baixa e caixa de curva maior.

## R107 · 2026-12-03 01:46 · ✅ Feito

> checkpoint e minutos extras após checkpoint aparecem muito grande no centro da tela e tiram a visão, quero eles menores e embaixo da parte da parte de ranking a direita (temporariamente no lugar da seta de próxima curva)

**Como ficou:** Checkpoint e tempo extra menores, à direita.

## R108 · 2026-12-03 01:47 · ✅ Feito

> quero que o score e o tempo apareçam com a mesma fonte que aparece na tela de results

**Como ficou:** Score e tempo na fonte da tela de resultados.

## R115 · 2026-12-03 02:04 · ✅ Feito

> aumente o leque de variedade de cool frases e de possibilidades de técnicas de drift

**Como ficou:** Mais frases e técnicas de drift.

## R117 · 2026-12-03 02:21 · ✅ Feito

> na tela de gameplay: tire o nome do carro de debaixo do score; deixe a caixa de missão levemente mais para baixo

**Como ficou:** Nome do carro fora do score; missão mais baixa.

## R118 · 2026-12-03 02:23 · ✅ Feito

> deixe o o timer levemente maior

**Como ficou:** Timer maior.

## R145 · 2026-12-03 06:57 · ✅ Feito

> Na hora de combar os drift e ir surgindo os textos e ir trocando por outros use as animações como nesse vídeo 
>
> https://pin.it/6Y5BHgXC8

**Critérios de aceite:**
- [x] Animações da skill chain como no vídeo de referência (Forza Horizon 5): cada skill nova entra com pop/escala e deslize, a anterior sai para cima esmaecendo, o nome é trocado com transição, o contador de pontos sobe rolando e o multiplicador dá um soco ao mudar.

**Como ficou:** Skill chain no estilo Forza Horizon: cada skill entra deslizando com escala e soco, o nome abre com wipe e um risco de luz, sublinhado que se desenha e some; a anterior sobe encolhendo e esmaecendo; a mesma skill repetida empilha na linha ("DRIFT ×3") com os pontos somando; os pontos sobem rolando; o total da chain dá um soco a cada skill e o multiplicador soca com giro, flash e um anel que explode (`src/ui/hud.ts`, `src/styles/hud.css`, `tests/skillFeed.test.ts`).

## R148 · 2026-12-03 06:57 · ✅ Feito

> No canto inferior esquerdo eu quero uma caixa de marchas (de acordo com a quantidade de marchas que aquele carro tiver, ao passar deve ter uma animação da marcha trincada indo pra lá, a caixa do mapa minimalista como na imagem em questão, mas ainda quadrada

**Critérios de aceite:**
- [x] Canto inferior esquerdo: caixa de marchas em H com o número de marchas do carro (4, 5, 6 ou 7; o jogo não tem ré), estilo da referência (círculos numerados com linhas de trilho).
- [x] A marcha engatada fica destacada; ao trocar, o pino anima deslizando pelo trilho até a nova marcha.
- [x] Mostra AT ou MT embaixo (como o "SMT" da referência).
- [x] Ao lado, o mapa minimalista como na referência: caixa quadrada translúcida com o traçado em linha clara fina e o ponto do jogador.

**Como ficou:** Canto inferior esquerdo: câmbio em H com as marchas do carro (4 a 7; o jogo não tem ré), ímpares em cima e pares embaixo, marcha engatada em vermelho; ao trocar, a bolinha passa pelo neutro, atravessa para a coluna nova, passa um pouco e assenta (230 ms) com um tranco; AT/MT embaixo. Ao lado, o mapa quadrado minimalista translúcido com o traçado em linha clara fina (`src/ui/hud.ts`, `src/styles/hud.css`, `tests/gearbox.test.ts`).

## R149 · 2026-12-03 12:00 · ✅ Feito

> Deixe a caixa de mini mapa quadrada e o timer ali igual é em wangan midnight

**Critérios de aceite:**
- [x] Minimapa numa caixa exatamente quadrada (aspect-ratio 1) em qualquer resolução.
- [x] Timer da corrida no estilo das máquinas de Wangan Midnight: painel próprio com rótulo TIME, dígitos grandes em itálico com centésimos menores, alerta em vermelho perto do fim; posicionado como na referência.

**Como ficou:** Mapa numa caixa quadrada travada (150 × 150, aspect-ratio 1, sem cantos arredondados) com moldura de monitor de gabinete: vidro escuro com grade fina, borda branca, cantos âmbar e aba MAP. TIME no alto ao centro como nas máquinas de rodovia: placa escura inclinada com filete âmbar, aba TIME, números grandes em itálico amarelo e centésimos menores; abaixo de 10 s fica vermelho e pulsa (`src/styles/hud.css`).

## R155 · 2026-12-03 12:00 · ✅ Feito

> Veja como fica a caixa de câmbio quando o carro tem mais de 5 marchas, não quero que ele cresça muito

**Critérios de aceite:**
- [x] Com 6 e 7 marchas o câmbio em H mantém praticamente a largura do de 5 (colunas mais próximas), sem crescer na tela; conferido com carros de 6 e 7 marchas.

**Como ficou:** Com 7–8 marchas (quatro colunas) a caixa mantém a largura de 120: bolinhas de raio 9,5 em vez de 11, números e alavanca menores e trilho mais fino (classe `dense`), colunas a pelo menos 2r+6 de distância (`gearGate` em `src/ui/hud.ts`, `tests/gearbox.test.ts`). Conferido com a 458 (7 marchas).

## R156 · 2026-12-03 12:00 · ✅ Feito

> Desgrude a lista de manobras da amostragem do ângulo, puxe levemente pra baixo

**Critérios de aceite:**
- [x] A lista de manobras (skill feed) fica com um respiro claro abaixo do medidor de ângulo, um pouco mais para baixo que hoje.

**Como ficou:** A lista de manobras (feed) desceu para 228 px, separada do medidor de ângulo da corrente de skills (`.rh-feed` em `src/styles/hud.css`).

## R164 · 2026-12-03 20:00 · ✅ Feito

> No radar, tire aqueles detalhes dourados e a palavra "map" troque por "gps"

**Critérios de aceite:**
- [x] A caixa do mapa na corrida não tem mais as cantoneiras douradas e a aba diz GPS em vez de MAP.

**Como ficou:** Cantoneiras douradas do mapa removidas (`.rh-map::before`), e a aba diz GPS (`src/styles/hud.css`).

## R167 · 2026-12-03 21:00 · ✅ Feito

> na caixa de combos de drift, deixe o nome da tecnica levemente mais pra cima, ta muito espaçado com a caixa principal; embaixo do nome da técnica fica uma segunda barrinha, não quero essa segunda barra, deixe só a principal de angulo

**Critérios de aceite:**
- [x] Na caixa de combo de drift, o nome da técnica fica um pouco mais perto da caixa principal (pontos, multiplicador e barra de ângulo), sem encostar na leitura do ângulo.
- [x] Some a barrinha que aparecia embaixo do nome da técnica; a única barra é a principal, a de ângulo.

**Como ficou:** O nome da manobra subiu 20 px (`.rh-feed` de 228 para 208 px) e fica logo abaixo da leitura do ângulo sem encostar nela. O sublinhado sob o nome (`b::before`) foi removido, e a única barra é a de ângulo. A linha que sai sobe só 10 px. Medido no DOM durante um drift.

## R183 · 2026-12-04 02:00 · ✅ Feito

> Vamos ocultar o ranking de stylish temporariamente da hud da gameplay (não delete nada, apenas não vamos exibi-lo temporariamente pois a tela de gameplay tá muito poluída), se o player quiser ele volta a habilitar ela pelo menu de pause

**Critérios de aceite:**
- [x] O stylish rank (D → SSS) deixa de aparecer na HUD da corrida por padrão, sem apagar o código nem o cálculo (o rank continua contando para o resultado).
- [x] No menu de pausa há uma opção para mostrar de novo o stylish rank na HUD, e a escolha fica salva.

**Como ficou:** O stylish rank (D a SSS) fica oculto por padrão no HUD da corrida: `RaceHud.setStyleVisible` em `src/ui/hud.ts` liga a classe `.rh.no-style`, que esconde `.rh-style` (`src/styles/hud.css`). Nada foi apagado: a corrente de skills, os pontos e o rank no resultado continuam. Na pausa há a linha nova STYLISH RANK NA TELA (OCULTO/VISÍVEL) em `src/ui/pauseMenu.ts`, salva em `rosso-hud-style` (`src/main.ts`). No navegador: perfil novo sem o rank; na pausa, VISÍVEL o mostra de novo e grava 1.

## R186 · 2026-12-04 02:00 · ✅ Feito

> Além do velocímetro, adicione também de maneira sutil ao canto do velocímetro um conta-giros menor, igual em jogos de Wangan

**Critérios de aceite:**
- [x] O mostrador grande vira o velocímetro (ponteiro em km/h, com a velocidade digital e a marcha), e um conta-giros menor e discreto fica no canto dele, como nas máquinas de Wangan, com faixa vermelha e luz de troca.

**Como ficou:** O mostrador grande virou velocímetro (ponteiro em km/h com a escala pela velocidade final do carro, `speedScale`, arco aceso, velocidade digital e marcha). No canto superior esquerdo dele fica um conta-giros menor e discreto, como nas máquinas de Wangan: ×1000 r/min, faixa vermelha a partir do giro máximo, ponteiro, arco e luz de troca (`buildSpeedo`/`buildTach` em `src/ui/hud.ts`, `.rh-revs` em `src/styles/hud.css`). Conferido no navegador: rótulo sem encostar nos números e um só KM/H. Teste da escala em `tests/controls-art.test.ts`.

## R191 · 2026-12-04 02:00 · ✅ Feito

> Na barra de stage remova aquele texto de checkpoint e a contagem até ele, deixe só a quilometragem percorrida / restante

**Critérios de aceite:**
- [x] A barra de stage do alto não mostra mais "CHECKPOINT x KM"; fica só a quilometragem percorrida e a que falta.

**Como ficou:** A barra do trecho (alto à esquerda) mostra só a quilometragem percorrida e a restante ("0,04 KM PERCORRIDOS" e "FALTAM 17,46 KM"). Saíram o texto de checkpoint e a contagem até ele (`src/ui/hud.ts`). Conferido no navegador.

## R194 · 2026-12-04 05:00 · ✅ Feito

> Por padrão o stylish ranking (o rank de estilo D, C… no estilo Devil May Cry) deve ficar oculto na tela; a pessoa pode ativar depois no menu se quiser

**Critérios de aceite:**
- [x] Num perfil novo e também em perfis que já jogaram antes, nenhuma letra ou nome do rank de estilo aparece durante a corrida.
- [x] O rank volta só se o jogador ligar a opção STYLISH RANK NA TELA no menu (pausa ou opções).
- [x] O resultado e a pontuação continuam funcionando; só a exibição na corrida fica oculta.

**Como ficou:** O stylish rank fica oculto por padrão em qualquer perfil: chave nova `rosso-hud-style-rank` (a antiga `rosso-hud-style`, que podia estar ligada, é ignorada). Além da classe `.rh.no-style`, o elemento fica `hidden` (`setStyleVisible` em `src/ui/hud.ts`), então continua fora da tela mesmo com uma folha de estilo antiga em cache. A opção STYLISH RANK NA TELA está na PAUSA e nas OPÇÕES do menu principal (`OPTION_ROWS` em `src/ui/arcadeMenu.ts`), as duas ligadas à mesma configuração em `src/main.ts`. O build agora põe `?v=<hash>` no script e em todas as folhas de estilo (`scripts/build.mjs`), para o navegador não misturar versões. No navegador: num perfil novo `hidden` com `display: none`; salvo como 1, volta a aparecer.

## R200 · 2026-12-04 07:00 · ✅ Feito

> Garantir que a dinâmica do conta-giros e do velocímetro funcione como nos jogos Wangan de arcade (corrida japonesa): até onde o velocímetro vai, o conta-giros, personalizados por carro, para ficar mais perto desse jogo

**Critérios de aceite:**
- [x] Cada carro tem o seu medidor padrão, como no Wangan Maximum Tune ("Normal: medidor padrão do carro que você está usando"): o desenho do velocímetro e do conta-giros (fundo, números, ponteiros, luz) segue o estilo do painel daquele carro ou da sua família, com arte original e sem logotipos.
- [x] O velocímetro vai até um fim de escala próprio de cada carro, perto da velocidade final dele (sem bater no fim nem sobrar escala demais), e o conta-giros tem a escala e a faixa vermelha do motor daquele carro.
- [x] Os ponteiros se movem como num medidor de arcade: sobem e caem com inércia de ponteiro de verdade, o conta-giros cai na troca de marcha, tremula no corte do limitador, e os ponteiros fazem a varredura de abertura (até o fim e de volta) quando a corrida começa.
- [x] Há a opção de medidor de corrida (um desenho único de competição) além do medidor do carro, como no Wangan.

**Como ficou:** Cada carro anda com o seu próprio medidor, como nas máquinas japonesas de rodovia (`src/ui/meters.ts`, desenho em `src/ui/hud.ts`, estilo em `src/styles/hud.css`). São 11 estilos de painel originais, sem logotipos, escolhidos pela família e época do carro: clássico italiano, conta-giros amarelo, cunha dos anos 80, painel digital com o arco na cor do carro, mostrador prata, TFT laranja, esportivo japonês 90, mostrador branco, japonês clássico, cinco relógios e V8 americano. O velocímetro termina no valor redondo logo acima da velocidade final de cada carro (de 20 em 20 km/h até 240, de 40 em 40 acima: 320, 360 ou 400). O conta-giros tem a escala do carro (cerca de 1.000 r/min além do corte; F40, RX-7 FD, 12Cilindri e Revuelto até 10; viaturas até 7; Temerario até 11), a faixa vermelha 400 r/min antes do corte e a faixa âmbar onde o painel tem. Os ponteiros são molas amortecidas: o conta-giros passa um pouco do alvo e assenta, despenca na troca de marcha, tremula no limitador (cerca de 11 vezes por segundo) e para nos batentes; o velocímetro é mais lento. Quando o farol acende, os dois ponteiros varrem até o fim da escala e voltam. A opção MEDIDOR (DO CARRO / CORRIDA, salva em `rosso-meter`) fica nas OPÇÕES e na PAUSA; CORRIDA é o medidor de competição branco, igual para todos. Testes em `tests/meters.test.ts`. No navegador: onze carros com estilo e escalas próprios, a varredura da largada, o quique na troca, a tremida no limitador da 458 e a troca para CORRIDA nos dois menus.

## R201 · 2026-12-04 09:00 · ✅ Feito

> O ponteiro do velocímetro: hoje o conta-giros chega no máximo e o velocímetro fica travado numa parte. Verificar como funciona nos jogos de corrida de referência e implementar: se o velocímetro tem que ir até o fim, que chegue na outra ponta; e, de fato, ele tem que parar (mesmo antes de trocar a marcha)

**Critérios de aceite:**
- [x] Comportamento conferido nas referências (máquinas Wangan/Initial D e outros jogos e carros reais) e explicado: em cada marcha, quando o conta-giros chega no corte, a velocidade para de subir e o ponteiro do velocímetro para ali até a troca; ele só chega no fim da escala na velocidade final, na última marcha.
- [x] No jogo, a velocidade não passa do limite de cada marcha no corte: o ponteiro do velocímetro fica parado enquanto o conta-giros tremula, até a troca de marcha.
- [x] Na velocidade final de cada carro, o ponteiro do velocímetro chega na outra ponta da escala e para no batente, como o conta-giros chega no vermelho; o fim da escala de cada carro é a velocidade final que ele alcança de verdade no jogo.
- [x] A dirigibilidade arcade continua a mesma fora do corte do limitador.

**Como ficou:** Conferido nas referências: nos carros reais e nos painéis do Forza o velocímetro mostra a velocidade real; em cada marcha, no corte, a velocidade para de subir e o ponteiro fica parado até a troca; o fim da escala só vem na velocidade final, e os carros japoneses com velocímetro até 180 ficam com o ponteiro no fim. No jogo, a velocidade já parava no limite de cada marcha (`integrateSpeed`, `getGearLimit` em `src/game.ts`), e todos os carros alcançam a velocidade final no corte da última marcha. O problema era a escala, que terminava acima da velocidade final, então o ponteiro parava entre 84% e 90%. Agora a última marca é a velocidade final do carro arredondada para baixo de 20 em 20 km/h (`meterSpeedScale` em `src/ui/meters.ts`), sempre numerada, com números contados a partir do fim. Um pino de batente fica logo depois dela (`SPEED_PIN`, desenhado em `src/ui/hud.ts`): na velocidade final o ponteiro chega na outra ponta e para ali. A dirigibilidade não mudou. Testes em `tests/meters.test.ts`. No navegador: F40 em 2ª no corte com o ponteiro parado em 132 km/h enquanto o conta-giros tremula; oito carros com o ponteiro no fim da escala na velocidade final.

## R205 · 2026-12-04 15:00 · ✅ Feito

> Usar muito como inspiração aquela barrinha de SP Battle do Wangan (imagem de exemplo). Deixar caixinhas ali também para futuros rostos, que no futuro vou colocar, assim como têm os jogos de Initial D e Wangan. Obviamente vai precisar fazer algumas adaptações no HUD nas SP Battles

**Critérios de aceite:**
- [x] Barras de SP no topo: a do jogador laranja à esquerda com caixinha de rosto e nome, a do rival verde à direita com a dele; no centro, a distância entre os dois em 7 segmentos.
- [x] REMAIN DISTANCE embaixo à esquerda; na RACE BATTLE as barras viram um cabo de guerra da vantagem.
- [x] Somem o relógio TIME, o cartão de missão, o checkpoint, a faixa de stage e o SCORE; seta sobre o carro do rival e ponto dele no mapa.
- [x] Caixinhas de rosto com silhueta e nome no HUD, no RIVAL SELECT, no corte do desafio, na tela VS e no resultado; a foto entra sozinha quando o arquivo existir em assets/faces/.

**Como ficou:** HUD do duelo (`src/ui/battleHud.ts`, `src/styles/battle.css`): barras no topo, laranja à esquerda e verde à direita, com caixinha de rosto e nome; no centro, a distância em 7 segmentos com ▲/▼ (vira 3-2-1 na contagem); REMAIN DISTANCE embaixo à esquerda. Na RACE BATTLE fica um cabo de guerra, e quem lidera puxa a corda para o seu lado. Somem TIME, missão, checkpoint, faixa de stage e SCORE. Seta R sobre o rival, seta na borda quando ele sai da tela, e ponto no minimapa. Os rostos (`src/battle/faces.ts`) são silhuetas que trocam sozinhas pela foto de `assets/faces/` (índice em `faces/index.json`). (R213: a caixa grande do rival, com expressões e humor, fica abaixo da barra de SP.) (R216: os avisos do duelo saem no sistema dos gritos de drift.) (R219/R225: sem rostinhos nas barras; caixa do rival abaixo da barra; R227: GO! no verde.)

## R213 · 2026-12-04 20:00 · ✅ Feito

> Na pasta source-assets/rivals tem vários sprites de rivais. Quero que você recorte cada expressão e crie uma subpasta para cada um deles (já deixei o nome deles como sugestão). E assim como em Initial D Stage 6, a caixa dos rivais fica à direita, embaixo da barra de SP. A caixa com o rosto do rival fica mudando de expressão conforme o que ele faz: largada boa ou ruim, tentando me alcançar, bem perto, quando me ultrapassa, quando bate, quando derrapa, quando está tirando onda, quando está muito na frente, quando faz drift. A cor de fundo também muda de acordo com a situação e o risco (perto de perder etc.). Todos têm um humor: perto do fim da corrida, muito para trás ou muito na frente, ou com o SP acabando, muda a cor e as expressões. Recorte os sprite sheets e crie o mecanismo de expressões e gatilhos para todos; devem ser bem expressivos e mudar bastante durante a corrida

**Critérios de aceite:**
- [x] Cada sprite sheet de source-assets/rivals recortado em uma imagem por expressão (fundo magenta removido), numa subpasta por rival com o nome sugerido no arquivo; as imagens vão para o jogo pelo pipeline de assets.
- [x] Os rivais do jogo usam esses personagens e rostos (nomes dos arquivos como sugestão).
- [x] No duelo, a caixa do rival fica à direita, embaixo da barra de SP (como no Initial D Stage 6), com o rosto grande, o nome e o carro; a caixa do jogador acompanha.
- [x] O rosto do rival muda de expressão por gatilhos: largada boa ou ruim, tentando alcançar, colado, ultrapassagem (dar e levar), batida, derrapada/drift, tirando onda, muito na frente, muito atrás, SP baixo, fim da corrida, vitória e derrota.
- [x] A cor de fundo da caixa muda com a situação e o risco (calma, pressão, perigo, vantagem), e cada rival tem um humor próprio que muda as reações; muito expressivo, trocando bastante durante a corrida.

**Como ficou:** As 26 folhas de sprites de `source-assets/rivals` são recortadas por `scripts/crop-rival-sheets.py`. Cada rival ganha uma subpasta com uma imagem por expressão: em `source-assets/rivals/<Nome>/NN-expressão.png` e em `dist/assets/faces/<id>/<expressão>.webp`, de 256 px, com o fundo magenta removido. São 342 retratos, e `index.json` traz os "sets". Os nomes sugeridos nas folhas viraram os pilotos. Elenco novo (`src/battle/rivals.ts`): 23 rivais em C5/B6/A6/S6; depois deles, dois mascarados (NO NAME e UNKNOWN GIRL); depois dos dois, o chefe NAMELESS LEADER. Os ids antigos migram, e os WIN continuam valendo. Cada rival tem temperamento (convencido, pavio curto, nervoso, frio, brincalhão). A caixa do rival, como no ID6, fica à direita logo abaixo da barra de SP (`.bh-rbox` em `src/ui/battleHud.ts`), com rosto de 128 px, apelido, nome, carro e humor. O rosto muda de expressão com fade, e a cor de fundo muda pelo risco: 平常 azul, 優勢 verde, 余裕 dourado, 接戦 laranja, 劣勢 vermelho pulsando, 崖っぷち carmim pulsando, 勝利/敗北. O humor sai do gap em segundos de estrada, do SP dos dois e do fim do duelo ou do SP. Motor puro e com semente: `src/battle/mood.ts`. Gatilhos: largada boa, perfeita, lenta ou patinando (a dele e a sua); ultrapassar e ser ultrapassado (susto e depois raiva); batida no rail e no trânsito; contato com culpa; você batendo; SP baixo; drift e exibição no drift longo; duas rodas; vácuo; caçada; colado na traseira; lado a lado; muito na frente (tirando onda com lámen, café, óculos ou cigarro, quando a folha tem); muito atrás; erros dele; reta final; e resultado. Entre gatilhos, troca a cada 2–3 s dentro do humor. As expressões que faltam numa folha caem na mais próxima (`EXPRESSION_FALLBACK`). Os rostos também mudam no RIVAL SELECT, na licença, na tela VS e no resultado. O letreiro de loja da folha do MAFUNI foi apagado. Testes: `tests/mood.test.ts` e o elenco em `tests/battle.test.ts`. Conferido no navegador, headless e mudo. (R218: o elenco passou a D4/C4/B5/A5/S5.) (R221/R222/R224/R226: humor por contato com FURIOUS/TAUNTING/SHAKEN, troca em corte, movimentos do retrato e efeitos de anime.) (R229–R231/R233: falas próprias de cada rival, corte de deboche na batida e mensagens no celular.) (R234/R235: efeitos e ambiente na caixa do rival e mais situações de expressão.)

## R216 · 2026-12-04 21:00 · ✅ Feito

> Rival na frente, SP baixo, rival com SP baixo etc. devem aparecer no mesmo sistema de textos dos textos "NO LIFT", "FULL SLIDE".

**Critérios de aceite:**
- [x] Todos os avisos do duelo (rival na frente / você na frente, SP baixo, rival com SP baixo, reta final, largada do rival, resultado e outros momentos do duelo) aparecem no mesmo sistema de textos dos gritos de drift ("NO LIFT!", "FULL SLIDE!"): a letra pesada inclinada em cromado com contorno preto, a tarja com a linha em japonês, a mesma entrada e saída animadas.
- [x] Os avisos não se atropelam: um de cada vez, com prioridade e intervalo, e não brigam com os gritos de drift na tela.
- [x] Some o texto antigo do centro (bh-callout).

**Como ficou:** Os momentos do duelo passaram a sair no mesmo sistema de textos dos gritos de drift (NO LIFT!, FULL SLIDE!): a palavra grande em latim, cromada e inclinada, com a linha em japonês embaixo, entrando de lado (`createDriftCallView(hud, 'duel')`, no alto da tela, entre as barras e o carro). Motor puro e com semente: `src/battle/calls.ts`. Momentos: TAKE THE LEAD! / OVERTAKE! / YOU'RE AHEAD! (você na frente), RIVAL AHEAD! / OVERTAKEN! / GET IT BACK! (rival na frente), SP LOW! / DANGER! SP LOW! (seu SP baixo), RIVAL SP LOW! / FINISH IT! (SP do rival baixo), FINAL STRETCH!, RIVAL PERFECT START! / RIVAL BOGGED DOWN! (largada do rival), RIVAL CRASHED! / RIVAL SPUN OUT!, CONTACT! / BUMP!, SIDE BY SIDE! / NECK AND NECK!, RIVAL CLOSING IN! / WATCH YOUR MIRROR!, PULLING AWAY! / KEEP THE GAP! (150 m na frente), CATCH UP! / DON'T GIVE UP! (150 m atrás) e o resultado YOU WIN! / YOU LOSE, grandes. Todos com a linha em japonês. Cores novas na vista dos gritos (`data-tone`): dourado para notícia boa, entrando pela esquerda; vermelho para ruim, entrando pela direita (do lado do rival); azul para o que é dos dois, no centro. Os gritos de drift do CHALLENGE mantêm as cores de antes. Um grito por vez, por prioridade (o resultado fura a fila), com intervalo, descarte dos que esperaram demais, recarga por momento e sem repetir a mesma frase em sequência. A antiga linha de aviso centralizada (`bh-callout`) foi removida. Testes: `tests/calls.test.ts`. Conferido no navegador, headless e mudo. (R256: os gritos do duelo passaram para as laterais, inclinados para o centro e com letras decrescentes, como os de drift.)

## R219 · 2026-12-03 23:00 · ✅ Feito

> Tem duas imagens de rival ali: tire aquela menor de cima da barra. A do meu jogador não precisa ter.

**Critérios de aceite:**
- [x] O rostinho pequeno do rival na ponta da barra de SP sai: o rival aparece só na caixa grande.
- [x] O rostinho do jogador na ponta da barra laranja também sai.
- [x] As barras ocupam o espaço que sobrou, com o nome em cima.

**Como ficou:** Os rostinhos pequenos saíram das barras de SP, o do rival e o do jogador (`src/ui/battleHud.ts`): o rosto do rival aparece só na caixa grande, logo abaixo da barra verde. As barras ficam com o nome e ocupam o espaço. Testado em `tests/mood-contact.test.ts` (nenhum `face-box` no topo) e no navegador headless e mudo.

## R221 · 2026-12-03 23:00 · ✅ Feito

> Bater ou encostar no carro dos rivais também gera mudanças de humor neles.

**Critérios de aceite:**
- [x] Qualquer contato com o rival, da encostada leve à batida forte, muda a expressão e o humor dele.
- [x] Batidas repetidas deixam o rival cada vez mais irritado; o humor volta ao normal com o tempo.
- [x] Quando é ele quem bate em você, o humor também muda (provocação).

**Como ficou:** Bater ou encostar no rival muda o humor dele. Cada contato carro-carro vira um evento `contact` com a culpa e a severidade (`src/battle/mood.ts`).
- **Culpa do jogador:** a raiva acumula. Dois toques em pouco tempo dão `got-hit-again`, e com raiva ≥ 1,4 ele fica no humor novo 激怒 FURIOUS na hora; a raiva esfria com o tempo.
- **Culpa dele:** `rammed`, deboche e o humor 挑発 TAUNTING.
- **Toque leve:** `bump`.
- **Porta com porta:** raspar lado a lado deixa ele cada vez mais irritado (`rubbing`).
- **Batida dele no rail ou no trânsito:** o humor 動揺 SHAKEN por um momento.
- **Rival convencido:** debocha (TAUNTING) quando o jogador bate.
Testes em `tests/mood-contact.test.ts`. No navegador: FURIOUS, raiva 1,4, TAUNTING e SHAKEN.

## R222 · 2026-12-03 23:00 · ✅ Feito

> As faces de humor dele devem mudar com o mesmo efeito de transição dos jogos Initial D.

**Critérios de aceite:**
- [x] A troca de expressão na caixa do rival usa uma transição de corte rápido no estilo dos fliperamas de racha (gênero, sem copiar arte): o rosto novo entra com um flash e um deslize curto, o antigo sai.
- [x] A transição é fluida, sem piscar a caixa vazia.

**Como ficou:** A troca de rosto na caixa do rival virou um corte de arcade (`setFaceExpression(..., 'cut')`, `src/battle/faces.ts`): o rosto novo entra de lado com um brilho que varre o retrato, e o antigo sai empurrado e clareando em 0,22 s, sem a caixa piscar vazia. Arte e CSS originais. Quadros a 90 e 200 ms conferidos no navegador.

## R224 · 2026-12-03 23:00 · ✅ Feito

> Dependendo da situação, o sprite do rival tem algum efeito além da troca de expressão: tremida quando eu bato nele, susto (cresce e diminui) quando ele bate, e outras situações pensadas; transições fluidas como nos fliperamas.

**Critérios de aceite:**
- [x] Quando o jogador bate no rival: o retrato dá uma leve tremida.
- [x] Quando o rival bate (rail, trânsito): animação de susto, crescendo e voltando.
- [x] Outras situações com animação própria: ultrapassagem sofrida, ultrapassagem feita, exibição/rindo, raiva, SP baixo, largada, vitória e derrota.
- [x] As animações são suaves e não cortam a troca de rosto.

**Como ficou:** O retrato do rival tem movimentos próprios por situação (`CUE_FX`, camada `.bh-rbox-fx`, um id novo a cada vez para reiniciar o mesmo movimento):
- **Você bate nele:** treme (`shake`, `shake-hard` na segunda).
- **Ele bate:** susto, crescendo e voltando (`scare`), e calafrio se foi feio.
- **Ultrapassagem:** tranco quando ultrapassado (`jolt`), gingado ao ultrapassar ou debochar (`swagger`).
- **Largada perfeita:** soco de zoom (`punch`).
- **Muito na frente ou você batendo:** pulinhos (`bounce`).
- **SP baixo ou muito atrás:** tremedeira (`shiver`).
- **Furioso:** chacoalhões de raiva (`rage`).
- **Drift, caçada ou lado a lado:** zoom de concentração (`focus`).
- **Fim:** vitória com triunfo (`triumph`); derrota com susto e depois murcha (`slump`).
Os movimentos rodam numa camada separada e não cortam a troca de rosto. Testes em `tests/mood-contact.test.ts`; no navegador, tremida, susto e triunfo congelados.

## R225 · 2026-12-03 23:00 · ✅ Feito

> Baixe um pouco mais a caixa de próxima curva e deixe a caixa do rival sem sobrepor a barra de SP dele.

**Critérios de aceite:**
- [x] A caixa do rival fica inteira abaixo da barra de SP verde, sem cobrir a barra nem o nome.
- [x] A caixa de próxima curva desce para não encostar na caixa do rival.

**Como ficou:** A caixa do rival desceu para 86 px (74 px em telas pequenas) e fica inteira abaixo da barra de SP verde, que termina em 75 px. No duelo, a caixa de próxima curva desceu para 248 px, embaixo dela, e o stylish rank para 306 px. Medido no navegador e testado.

## R227 · 2026-12-03 23:00 · ✅ Feito

> Quando o farol ficar verde deve aparecer o efeito "GO!" como na imagem de referência, com um som de "GO" de fliperama de corrida.

**Critérios de aceite:**
- [x] Na luz verde do semáforo de largada aparece um "GO!" enorme, amarelo/dourado, inclinado, com contorno escuro e brilho, entrando com impacto e sumindo.
- [x] Toca um som de "GO!" de fliperama de corrida (voz de locutor) junto.
- [x] Arte e som originais ou de licença livre.

**Como ficou:** No verde do semáforo (duelo e CHALLENGE, o mesmo semáforo), um GO! enorme bate no meio da tela e sai em 1,3 s (`START_LIGHTS.goTime`). A palavra é dourada, itálica, com contorno escuro, raios e estouro de luz, desenhada em SVG com gradiente, opaca e nítida. Junto toca a voz de locutor "GO!" (Kenney Voiceover Pack, Male/go.ogg, CC0, `voice-go`, creditada em CREDITS.txt, docs/credits.md e audio-assets.md), com eco curto, por cima do acorde de metais e do prato. Os gritos do duelo esperam o GO! sair (`BattleCaller.hold`). Testes em `tests/versus-go.test.ts`; quadros congelados conferidos no navegador.

## R229 · 2026-12-04 00:30 · ✅ Feito

> Quando eu bato o carro aparece o rosto do rival grande, falando uma provocação debochando de mim. Cada um tem pelo menos 6 frases de deboche.

**Critérios de aceite:**
- [x] Quando o jogador bate (rail ou trânsito) num duelo, entra um corte com o rosto grande do rival e uma frase de deboche numa caixa de diálogo.
- [x] Cada rival tem pelo menos 6 frases de deboche para a batida do jogador, sorteadas sem repetir em seguida.
- [x] Não aparece em toda batida: tem intervalo e não cobre o meio da pista.

**Como ficou:** Quando o jogador bate no rail ou no trânsito (severidade ≥ 0,45), entra à esquerda um corte com o rosto grande do rival (rindo; os frios só debocham) e uma frase de deboche na caixa de diálogo (`createTauntCutIn`), com som próprio de entrada. Cada rival tem 6 deboches. O corte entra 0,6 s depois da batida e nunca durante a câmera de batida, com pelo menos 15 s entre um e outro e no máximo 4 por duelo (`TALK.crash`, `stepTalk` em `src/battle/talk.ts`). Fica fora do meio da pista. Testado em `tests/rival-talk.test.ts`; no navegador saiu sozinho depois de uma batida real, e uma segunda batida dentro dos 15 s não gerou outro corte.

## R230 · 2026-12-04 00:30 · ✅ Feito

> Mensagens pelo celular: aparece um iconezinho de celular tocando e balõezinhos de fala embaixo da caixa do rival, como num app de mensagens, com o indicador de digitando. A caixa da próxima curva fica oculta enquanto isso. Alguns rivais mandam mais de uma mensagem. Só os balões, sem a interface toda.

**Critérios de aceite:**
- [x] Um ícone de celular vibrando/tocando aparece embaixo da caixa do rival.
- [x] Depois aparece um balão de "digitando…" e então o balão com a mensagem, como num app de mensagens (estilo genérico, sem marca).
- [x] Alguns rivais mandam duas ou três mensagens em sequência, cada uma com o seu "digitando…".
- [x] Enquanto os balões estão na tela, a caixa da próxima curva fica oculta; volta quando eles saem.

**Como ficou:** Mensagens no celular (`createRivalPhone`): embaixo da caixa do rival aparece um celular desenhado (SVG original, "MENSAGEM") vibrando e tocando (dois zumbidos e um sininho sintetizados). Depois vem um balão de "digitando…" com três pontinhos e então o balão com a mensagem e o horário, com som de chegada. É um estilo genérico de app de mensagens, sem marca nem interface, só os balões. Os rivais falantes mandam dois ou três balões seguidos, cada um com o seu "digitando…" (`phoneTimeline`). Na dupla TROUBLE & DOUBLE, "KAI:" e "JIN:" saem com cores próprias. Enquanto o celular está na tela, o HUD ganha `data-phone` e a caixa da próxima curva some (opacidade 0); ela volta quando os balões saem. Medido no navegador. (R241: "digitando…" antes de cada balão, com pausa de leitura, som de mensagem chegando e no máximo três balões na tela.)

## R231 · 2026-12-04 00:30 · ✅ Feito

> Os rivais mandam mensagens quando estão muito dominantes na frente (provocação ou deboche, pelo menos uma por rival), quando dão um boost de largada, e aleatoriamente no meio da corrida, debochando ou falando alguma coisa.

**Critérios de aceite:**
- [x] Rival muito na frente: manda uma mensagem de provocação/deboche; cada rival tem um leque próprio.
- [x] Largada perfeita do rival: uma mensagem curta.
- [x] No meio do duelo, de vez em quando, uma mensagem aleatória (deboche, provocação ou conversa), conforme a situação (na frente/atrás).
- [x] Com intervalo e limite por corrida, para não virar spam.

**Como ficou:** Quando o rival manda mensagem (`stepTalk`):
- **Largada perfeita dele:** mensagem curta 1,9 s depois do verde (2 por rival).
- **Muito na frente:** depois de 2,2 s dominando, uma vez por fase, e de novo só depois de 5 s fora dela (2 por rival). Conta como domínio o humor DOMINANT ou estar a 150 m ou mais na frente: no teste, o humor TAUNTING depois de batidas do jogador escondia o domínio.
- **De vez em quando:** conversa aleatória a cada 30–55 s (3 por rival, sem dizer quem está na frente); se ele está 25 m ou mais atrás, saem as falas de quem está correndo atrás (2 por rival).
Uma mensagem de cada vez, com 16 s entre elas, no máximo 5 por duelo e nenhuma nos primeiros 10 s, exceto a da largada; o celular espera o corte de batida sair. Nada antes da largada nem depois do resultado. No navegador saíram sozinhas a de largada, a de domínio e uma conversa. (R240: 12 gatilhos com repertório grande por rival, até 12 mensagens por duelo.)

## R233 · 2026-12-04 00:30 · ✅ Feito

> Dar mais vida aos rivais com um sistema de personalidade: cada um tem a sua personalidade nas falas da entrada, das batidas, das mensagens e do resultado.

**Critérios de aceite:**
- [x] Todo rival tem um perfil de falas próprio, coerente com o temperamento e a personagem (convencido, pavio curto, nervoso, frio, brincalhão, misterioso).
- [x] As falas são sorteadas com semente, sem repetir a última de cada tipo.
- [x] Um teste garante os mínimos de cada rival (6 de entrada, 6 de deboche de batida, mensagens de domínio, largada, conversa e falas de resultado).

**Como ficou:** Cada rival tem um perfil de falas próprio (`src/battle/lines.ts`, `src/battle/lines/rookies.ts`, `middle.ts` e `top.ts`), todo em português e original. Alguns exemplos:
- o vendedor de lámen fala de caldo e a garota de praia, de selfie;
- a dupla fala junta ("KAI:", "JIN:");
- o gamer usa gíria de jogo e a sonolenta boceja;
- o caminhoneiro chama de "parceiro", a carioca fala gíria e a elegante diz "querido" e cita números;
- o apostador fala de fichas, a gótica fala de anjos e o palhaço, de circo;
- o lutador de terno fala de boxe e o agente fala por rádio ("Câmbio");
- o teórico fala de física, a gata mascarada mia e o chefe fala da "última luz".
O sorteio tem semente e não repete a última de cada tipo, nem na revanche. Em `tests/rival-talk.test.ts`, seis testes conferem:
- os mínimos de cada rival (6 de entrada, 6 de deboche, 2 de domínio, 2 de largada, 3 de conversa, 2 de quem está atrás e 3 de cada resultado);
- nenhuma repetição e nenhum nome dos jogos de referência;
- os tamanhos que cabem nas caixas;
- a temporização.

## R234 · 2026-12-04 03:10 · ✅ Feito

> A caixinha do rival durante a corrida já tem animações (brilho, zoom, essas coisas de anime de racha); criar mais efeitos de animação na caixinha para deixar mais viva.

**Critérios de aceite:**
- [x] Efeitos novos e originais na caixa do rival, além dos que já existem: por exemplo linhas de concentração, onda de impacto, rachadura, estática, aura, faíscas e brilhos, raios, imagem fantasma, pulsação de coração.
- [x] Cada efeito tem um gatilho claro, roda numa camada própria e não corta a troca de rosto nem os movimentos que já existem.
- [x] Leve, em CSS/SVG, respeitando prefers-reduced-motion.

**Como ficou:** Cada reação do rival desenha um efeito sobre o retrato, numa camada própria (`.bh-rbox-vfx`) que não corta a troca de rosto nem os movimentos (`CUE_VFX` em `src/battle/mood.ts`, `showVfx` em `src/ui/battleHud.ts`, CSS e SVG originais em `src/styles/battle.css`). São dez efeitos:
- impacto (onda de choque e estrelas): batida dele, você batendo nele;
- rachadura: batida forte dele, segunda batida sua;
- falha de sinal (faixas RGB): tontura depois de batida feia, respawn;
- raio: você passando ou largando perfeito, a derrota dele;
- brilho: ele ultrapassando, tirando onda, rindo da sua batida forte;
- fantasma (duas cópias do rosto): largada perfeita dele, retomada da ponta, estilingue do vácuo;
- linhas de velocidade: caçada, lado a lado, reta final, você encostando rápido;
- retícula de mangá: sustos e deboches menores, a sua batida, o seu drift;
- vento: drift, duas rodas, vácuo;
- sombra: SP baixo, muito atrás, a derrota.
Há também um ambiente (`.bh-rbox-amb`) que fica enquanto o humor durar: aura dourada girando no DOMINANT, roxa ao provocar, vermelha com chamas no FURIOUS, batimento no ON THE BRINK, linhas leves no CLOSE FIGHT e faíscas subindo enquanto ele se exibe. As reações de evento (largada, batida, contato, SP baixo) sempre mostram o efeito; as menores esperam 0,6 s depois do último. Com prefers-reduced-motion, tudo fica parado. Cada efeito foi congelado no meio da animação e conferido no navegador headless e mudo.

## R235 · 2026-12-04 03:10 · ✅ Feito

> Criar mais situações específicas em que os rivais mudam de expressão, por exemplo quando eles batem, e coisas do tipo.

**Critérios de aceite:**
- [x] Situações novas com expressão e movimento próprios: por exemplo, a batida dele no rail e no trânsito (separadas e pela força), passar raspando no trânsito, respawn, vácuo atrás do jogador, o jogador no vácuo dele, drift grande dele, duas rodas, o jogador colado atrás, a perda grande de SP, ser ultrapassado de novo, o fim chegando na frente e atrás.
- [x] Cada situação escolhe uma expressão coerente com o temperamento do rival, com tempo mínimo para não trocar o tempo todo.
- [x] Testado no motor de humor.

**Como ficou:** Situações novas no motor de humor, cada uma com expressão pelo temperamento, movimento do retrato e efeito (`src/battle/mood.ts`):
- batidas dele separadas: raspada no rail (estremece), rail (recua), trânsito (susto) e batida forte (tremor forte e rachadura, depois tontura com estrelas girando e falha de sinal);
- respawn (tonto) e o seu respawn (pulinhos);
- quase bater no trânsito (sobressalto);
- o seu drift longo (aceno) e as suas duas rodas (tranco);
- você encostando rápido quando ele está na frente (calafrio);
- ultrapassado de novo logo depois de passar (tremor forte e raio) e retomando a ponta (arrancada e fantasma);
- estilingue saindo do vácuo, chegada apertada nos últimos 7% do duelo e o passeio com você muito atrás (inclina a cabeça);
- a exibição dele e o fim dela quando você o alcança;
- sua batida forte (ri com brilho).
Cada uma tem recarga própria. Testado em `tests/rival-show.test.ts`, `tests/mood.test.ts` e `tests/mood-contact.test.ts`.

## R240 · 2026-12-04 03:40 · ✅ Feito

> As mensagens que aparecem nos balõezinhos à direita, como mensagens de celular: todos os personagens devem ter um leque bem grande de mensagens possíveis em gatilhos diferentes (vencendo e debochando, perdendo, passando, sofrendo um acidente, mensagens aleatórias…), no geral sempre numa vibe provocativa, se gabando ou reclamando, em momentos diferentes, para o rival ficar bem vivo.

**Critérios de aceite:**
- [x] Gatilhos novos de mensagem no celular, além da largada, do domínio, de quem está atrás e da conversa aleatória: quando ele passa o jogador, quando é passado, quando bate (rail ou trânsito), quando o jogador bate nele, quando ele bate no jogador, colado ou lado a lado, na reta final na frente e quando começa a se exibir.
- [x] Cada um dos 26 rivais tem um repertório grande e próprio em cada gatilho, na voz dele, provocando, se gabando ou reclamando conforme o momento.
- [x] Mais mensagens por duelo que antes, para o rival parecer vivo, mas sempre espaçadas e sem atrapalhar.
- [x] Testado: mínimos de cada rival por gatilho, sem repetição, sem nomes dos jogos de referência, tamanhos que cabem no balão.

**Como ficou:** O celular ganhou 12 gatilhos (`PHONE_KINDS` em `src/battle/lines.ts`; quando cada um dispara em `stepTalk`, `src/battle/talk.ts`):
- largada perfeita dele;
- muito na frente;
- atrás (também na reta final quando está atrás);
- conversa de vez em quando;
- ele passa o jogador e o jogador passa ele;
- a batida dele no rail ou no trânsito;
- o jogador bate nele e ele bate no jogador, pela culpa do contato;
- lado a lado ou colado por 3 s;
- reta final na frente;
- o começo da exibição.
Cada um dos 26 rivais tem um repertório próprio, na voz dele, em `src/battle/lines/phone-{d,c,b,a,s,x}.ts`, somado às falas antigas: de 84 a 95 mensagens por rival, 2.329 no total, provocando, se gabando ou reclamando conforme o momento. Os mínimos por rival são 5 de largada, 9 de domínio, 8 atrás, 13 de conversa, 6 de cada ultrapassagem, 6 de batida, 5 de "você bateu em mim", 4 de "bati em você", 5 de colado, 4 de reta final e 4 de exibição (os dois que nunca se exibem estão dispensados).
Cada gatilho espera um tempo de reação (de 0,6 a 1,9 s), vira notícia velha depois de 7 s com o celular ocupado e tem recarga própria. Um gatilho mais forte passa na frente de um mais fraco. São até 12 mensagens por duelo, com 6 s de folga depois de cada uma (antes eram 5, com 16 s). No navegador, um duelo natural de 150 s teve oito mensagens de seis gatilhos diferentes.
Testado em `tests/rival-phone-lines.test.ts`: mínimos, sem repetição, tamanhos, tokens válidos e nenhum nome dos jogos, apps ou marcas.

## R241 · 2026-12-04 03:40 · ✅ Feito

> Quando chega a mensagem no celular da direita, deve tocar um barulhinho de mensagem chegando (tipo app de mensagens), e a próxima nunca deve ser escrita imediatamente: quando há mais de uma, deve aparecer "escrevendo", simulando uma conversa ativa acontecendo naquele momento.

**Critérios de aceite:**
- [x] Cada balão que chega toca um som curto e claro de mensagem chegando, no estilo dos apps de mensagens, mas sintetizado e original (não copia o som de nenhum app).
- [x] Entre um balão e outro há uma pausa de leitura e depois "digitando…" por um tempo que acompanha o tamanho da frase, com variação natural; o próximo nunca aparece de imediato.
- [x] Os balões anteriores sobem quando chega um novo, como numa conversa.

**Como ficou:** Cada balão que chega toca um "pop-pop" curto de mensagem chegando: duas notas rápidas que caem de tom como uma gota, com um clique e um brilho, sintetizadas (`case 'message'` em `src/audio/arcade.ts`). É original e não copia o som de nenhum app.
O próximo balão nunca vem de imediato (`phoneTimeline`, `pauseSeconds` e `typingSeconds`):
- depois de cada balão, uma pausa de leitura de 0,35 a 1,8 s, conforme o tamanho e com variação;
- depois, "digitando…" por 0,8 a 3 s, conforme o tamanho da frase e com variação natural.
Cabem três balões no celular: no quarto, o mais antigo sobe e some, e os outros deslizam para cima (`PHONE_VISIBLE`, FLIP com `glide` em `src/ui/rivalTalk.ts`). Na entrada, os anteriores sobem a cada mensagem nova (R243).
No navegador, uma mensagem de três balões teve pausas de cerca de 1,1 s e "digitando…" antes de cada balão. Com quatro balões, ficaram três na tela.

## R242 · 2026-12-04 03:40 · ✅ Feito

> Aumentar ainda mais a variedade de mensagens possíveis pelo telefone dos rivais; eles não precisam usar todas em toda corrida, e as acionadas por gatilho podem ter variações.

**Critérios de aceite:**
- [x] As mensagens podem ter variações preenchidas na hora (por exemplo o nome do piloto, a distância entre os dois, quanto falta) e continuações diferentes.
- [x] O sorteio evita repetir as mensagens usadas recentemente por aquele rival, no duelo e nas revanches.
- [x] Num duelo, só uma parte do repertório aparece.

**Como ficou:** As variações (`Bubble` e `fillTokens` em `src/battle/lines.ts`):
- um balão pode ter várias versões, uma sorteada na hora (todo rival tem 9 ou mais mensagens assim);
- os balões podem levar o nome do piloto da licença (`{player}`), a distância entre os dois (`{gap}`, "230 m") e quanto falta (`{left}`, "2,4 km"), preenchidos no envio e só nos gatilhos em que fazem sentido.
O sorteio guarda as últimas 12 escolhas de cada rival por gatilho e evita até metade do repertório delas, também na revanche (`pickLine`, `TalkMemory`). Num duelo saem no máximo 12 mensagens de um repertório de 84 a 95. Testado em `tests/rival-phone.test.ts`: versões variando, tokens preenchidos e nenhuma repetição dentro da janela.

## R248 · 2026-12-04 09:00 · ✅ Feito

> A seta que hoje aponta para o carro do rival deve ser uma seta no estilo da imagem de referência (Wangan Midnight PS2): uma letra R grande sobre uma seta em V.

**Critérios de aceite:**
- [x] O marcador sobre o carro do rival vira um "R" grande e grosso, em magenta/rosa com contorno, sobre uma seta dourada em V dupla (chevron com losango), apontando para baixo, como na referência, em arte própria desenhada pelo jogo.
- [x] Mantém o comportamento atual: acompanha o rival, escala com a distância e, fora da tela, fica preso na borda indicando a direção e a distância.
- [x] Testado no navegador em segundo plano e sem som.

**Como ficou:** O marcador sobre o rival virou um **R grande magenta** (gradiente rosa, contorno vinho) sobre uma **seta dourada em V** com um losango no encaixe, apontando para baixo. É desenho próprio em SVG (`src/ui/battleHud.ts`, `.bhm-r`, `.bhm-v` e `.bhm-d` em `src/styles/battle.css`), no estilo da referência do Wangan PS2.
O comportamento é o mesmo: acompanha o rival, encolhe com a distância (de 100% a 40%) e, fora da tela, vira a seta de borda com a distância. Sob o marcador já não aparece a distância, como na referência; o contador do topo mostra o gap. Testado em `tests/hud-txr.test.ts` e no navegador headless e sem som.

## R249 · 2026-12-04 09:00 · ✅ Feito

> As SP Battles hoje terminam muito rápido: aumentar as distâncias mínimas que dão a vitória, com base nos jogos Tokyo Xtreme Racer.

**Critérios de aceite:**
- [x] Rever o dreno de SP por distância com base em como os Tokyo Xtreme Racer funcionam (o SP de quem está atrás cai mais devagar com gap pequeno e mais rápido com gap grande; uma vantagem grande é preciso para vencer de vez).
- [x] O dreno só começa depois de uma distância mínima maior que a atual e a curva cresce mais devagar, para que um duelo normal dure bem mais (da ordem de um a três minutos) e uma escapada curta não decida a batalha.
- [x] Regras puras testadas (gap pequeno não drena, duelo equilibrado dura mais que antes, gap muito grande ainda decide); documentado no README.

**Como ficou:** O dreno de SP segue o ritmo dos Tokyo Xtreme Racer. Os guias e reviews só o descrevem qualitativamente: quem está atrás perde SP, mais rápido quanto maior a distância, e bater também tira; não há números publicados. Mudanças:
- **Zona morta:** passou de 5 m para **20 m**; colado no para-choque não perde nada.
- **Curva:** `0,4 + 9,6·((gap − 20)/480)^1,6` SP/s, com teto em 500 m. 100 SP duram cerca de 3,5 min a 40 m, 1 min 45 s a 100 m, 40 s a 200 m e 10 a 14 s a 400–500 m. Antes eram 43 s a 50 m, 23 s a 100 m e 8 s a 250 m.
- **Distâncias:** as opções passaram de 3/6 km para **5/9 km** (ATÉ O FIM continua). Os rótulos do setup e da tela VS vêm de `DISTANCE_METERS`.
Os custos de batida não mudaram. Testado em `tests/battle.test.ts`: zona morta, crescimento, a duração em cada gap, pelo menos 2,5× mais lento que antes e um duelo inteiro de 5 km a 60 m em que quem está atrás termina com SP. `tests/duel.test.ts` passou a usar 5 km e `tests/hud-txr.test.ts` confere as distâncias. README atualizado.

## R250 · 2026-12-04 09:00 · ✅ Feito

> Trocar a barra de SP do topo e refazê-la como na imagem de referência (Tokyo Xtreme Racer recente): só a barra; a caixa com a foto do rival e as emoções dele não muda.

**Critérios de aceite:**
- [x] As duas barras viram barras finas e longas no topo, a do jogador da esquerda até o centro e a do rival do centro até a direita, preenchimento claro sobre trilho escuro, com "SP" no meio entre elas.
- [x] O nome do jogador fica embaixo da barra da esquerda e o do rival embaixo da barra da direita, alinhado à direita; a contagem/distância do centro fica acima do "SP", no lugar do cronômetro da referência.
- [x] A caixa do rival (foto, emoções, efeitos, celular) não muda de lugar nem de visual.
- [x] Testado no navegador em segundo plano e sem som em 1280×720 e 1920×1080.

**Como ficou:** A barra de SP do topo foi refeita como na referência do Tokyo Xtreme Racer recente: duas barras finas (9 px) e compridas, com contorno claro e preenchimento branco sobre trilho escuro. A do jogador vai da esquerda até o **SP** no meio e a do rival vai dali até a direita, e cada uma esvazia do centro para fora; abaixo de 25% fica vermelha e pisca.
Os nomes ficam embaixo das barras, o do rival alinhado à direita. O contador de distância em 7 segmentos (branco) fica acima do SP. Na RACE BATTLE o cabo de guerra ocupa a mesma linha, fino. A caixa do rival (foto, emoções, efeitos) não mudou de lugar nem de visual.
Markup em `src/ui/battleHud.ts` e grid em `.bh-top` (`src/styles/battle.css`). Testado em `tests/hud-txr.test.ts` e no navegador headless e sem som em 1280×720 e 1920×1080. (R255: o contador passou para o vão entre as barras e as barras ganharam degradê azul/preto e preto/vermelho.)

## R251 · 2026-12-04 09:00 · ✅ Feito

> Durante a corrida, o ícone do celular não deve ter o círculo em volta: só o ícone, alinhado à direita embaixo da caixa de emoções do rival.

**Critérios de aceite:**
- [x] O ícone do telefone que aparece quando o rival manda mensagem fica sem o círculo/fundo em volta, só o desenho do ícone.
- [x] Ele fica embaixo da caixa do rival, alinhado à direita dela.
- [x] Testado no navegador em segundo plano e sem som.

**Como ficou:** Na corrida, o ícone do telefone é só o aparelho, sem o círculo e sem as ondas de anel em volta (`<div class="rp-phone">` em `src/ui/rivalTalk.ts`), com sombra para ler sobre o cenário. Fica embaixo da caixa do rival, alinhado à direita dela, e os balões descem dele também à direita, com a ponta no canto de cima à direita.
O telefone da entrada, sobre a licença, continua com o círculo, porque o pedido era "durante a corrida". Testado em `tests/hud-txr.test.ts` e `tests/rival-show.test.ts` e no navegador headless e sem som (ícone a 11 px da caixa, mesma borda direita).

## R255 · 2026-12-04 11:00 · ✅ Feito

> A barra de SP deve ficar no topo e o contador entre as barras, num vão entre elas; e as barras com degradê: do azul claro ao preto para o jogador e do preto ao vermelho claro para o rival.

**Critérios de aceite:**
- [x] As duas barras de SP ficam na linha do topo da tela, e o contador da distância fica entre elas, num vão no meio (no lugar do "SP" de agora ou junto dele), não acima.
- [x] Preenchimento com degradê: a barra do jogador vai do azul claro ao preto e a do rival do preto ao vermelho claro.
- [x] O resto do HUD do duelo (nomes, caixa do rival, celular) continua como está.
- [x] Testado no navegador em segundo plano e sem som; README e specs atualizados.

**Como ficou:** As barras de SP ficam na linha do topo, com um vão no meio onde está o contador da distância (7 segmentos e a seta), e um "SP" pequeno embaixo dele. A grade passou a ser `pbar mid rbar` / `pname . rname`, e já não há linha de contador acima das barras.
O preenchimento tem degradê: o do jogador vai do azul claro (#8fd8ff), na ponta de fora, ao preto, junto ao vão; o do rival vai do preto, junto ao vão, ao vermelho claro (#ff9a90), na ponta de fora. Continua esvaziando do centro para fora e pisca abaixo de 25%.
Nomes, caixa do rival e celular não mudaram. Na RACE BATTLE, o cabo de guerra fica na linha do topo e o contador logo abaixo. Testado em `tests/hud-txr.test.ts` e no navegador headless e sem som (SP BATTLE e RACE BATTLE).

## R256 · 2026-12-04 13:00 · ✅ Feito

> As frases do duelo (RIVAL CLOSING e as outras) devem aparecer do mesmo jeito e na mesma posição em que aparecem as do drift (LIFT, FULL SLIDE): levemente inclinadas, nas laterais, como se o centro fosse o ponto de fuga, e com as letras em tamanhos decrescentes.

**Critérios de aceite:**
- [x] As chamadas do duelo (RIVAL CLOSING, TAKE THE LEAD, OVERTAKE, SIDE BY SIDE e as demais) usam o mesmo visual e a mesma entrada das chamadas de drift (LIFT, FULL SLIDE…), no lugar da faixa central de hoje.
- [x] Ficam nas laterais da tela, levemente inclinadas, em perspectiva, como se o centro da tela fosse o ponto de fuga (a do lado esquerdo inclina para um lado e a do direito para o outro).
- [x] As letras vêm em tamanhos decrescentes ao longo da palavra, crescendo ou diminuindo em direção ao ponto de fuga, como nas de drift.
- [x] O texto em japonês pequeno junto continua, se couber no estilo; nada cobre a barra de SP, a caixa do rival nem o celular.
- [x] Testado (testes puros e navegador em segundo plano e sem som); README e specs atualizados.

**Como ficou:** Os gritos do duelo usam o mesmo lugar e o mesmo jeito dos gritos de drift: nas laterais, a 52% da altura, levemente inclinados em perspectiva (`perspective` + `rotateY` virando pela ponta de fora), como se o centro da tela fosse o ponto de fuga.
As letras diminuem de tamanho em direção ao centro, até 64% (`letterScales`, uma caixa por letra, com espaço rígido entre as palavras). Isso vale também para os gritos de drift. O jogador fica à esquerda, o rival à direita, e os gritos dos dois alternam os lados; só o resultado fica no centro.
Para não cobrir o celular, o grito da direita vai para a esquerda enquanto o celular está na tela. Se um grito de drift já ocupa um lado, o do duelo vai para o outro, e se os dois lados estão ocupados ele fica acima do de drift (`placeDuelCall`). Barras de SP e caixa do rival ficam acima de tudo isso. Testado em `tests/duel-call-place.test.ts` e no navegador headless e sem som (sozinho, com grito de drift e com o celular aberto).

## R257 · 2026-12-04 13:00 · ✅ Feito

> Quando eu perco por SP zerado (por batida ou outra coisa), o jogo está dando a vitória para mim, quando deveria ser do rival: revisar isso.

**Critérios de aceite:**
- [x] Se o SP do jogador chega a zero (pela distância, por batida no rail, no trânsito, no rival ou por respawn), o resultado é derrota do jogador: YOU LOSE, motivo SP ZERO, vitória do rival.
- [x] Se o SP do rival zera, a vitória é do jogador; se os dois zeram no mesmo instante, vence quem tinha mais SP antes.
- [x] A tela de resultado, o carimbo WIN, a capa e as falas do rival seguem o vencedor certo.
- [x] Coberto por testes com batidas zerando o SP do jogador e do rival; testado no navegador em segundo plano e sem som; specs atualizadas.

**Como ficou:** Não reproduzi a vitória errada: batida no rail, traseira no trânsito, dreno e SP do rival zerado deram o resultado certo no navegador. Mesmo assim, ficaram três proteções:
- **Conferência pelas barras:** antes do resultado, `settleOutcome` (`src/battle/rules.ts`) confere o vencedor. Num fim por SP zero, vence quem ainda tem SP.
- **Motivo explícito:** o resultado diz YOUR SP ZERO ou RIVAL SP ZERO (`reasonText` em `src/ui/battleResult.ts`).
- **Rótulo da caixa:** o rótulo de vitória do rival virou RIVAL WINS em vez de WINNER, que podia ser lido como a vitória do jogador.
Testado em `tests/sp-zero.test.ts`, com rail, trânsito, respawn e contato com culpa, à frente, emparelhado e atrás. No navegador headless e sem som, rail e traseira deram DERROTA · YOUR SP ZERO.

## R259 · 2026-12-04 13:30 · ✅ Feito

> Ultrapassar o rival correndo (na velocidade), fazendo drift ou em duas rodas deve ativar gatilhos diferentes no sistema de mensagens, com falas que mencionem como foi, pelo menos 4 variações para cada gatilho; e o mesmo quando o rival me ultrapassa na velocidade, em drift ou em duas rodas.

**Critérios de aceite:**
- [x] Seis gatilhos separados no celular do rival: o jogador ultrapassa na velocidade (no grip), em drift ou em duas rodas; o rival ultrapassa o jogador na velocidade, em drift ou em duas rodas.
- [x] O jeito da ultrapassagem é lido de quem passou no instante da troca de posição (duas rodas, drift ou só velocidade).
- [x] Cada rival (todos os 26) tem pelo menos 4 mensagens próprias, no seu jeito de falar, para cada um dos seis gatilhos, e cada mensagem menciona como a ultrapassagem aconteceu.
- [x] As falas genéricas de ultrapassagem ficam como reserva; o resto do celular (toque, digitação, balões) continua igual.
- [x] Testado (mínimos e menções por rival, escolha do gatilho, navegador em segundo plano e sem som); README e specs atualizados.

**Como ficou:** Ultrapassar e ser ultrapassado viraram seis gatilhos do celular: ele passa e você passa, cada um na velocidade, em drift ou em duas rodas. O estilo vem do carro que passou, no instante da troca de posição (`passStyle`, com duas rodas antes de drift). Os seis dividem a recarga de cada família (`passKind` e `family` em `src/battle/talk.ts`).
Os 26 rivais têm 5 mensagens por gatilho, 780 no todo, em `src/battle/lines/pass-dc.ts`, `pass-ba.ts` e `pass-sx.ts`, no jeito de falar de cada um. Toda frase diz como a ultrapassagem aconteceu, qualquer que seja a versão de balão sorteada. Se faltar frase de um estilo, vale a geral. Testado em `tests/pass-lines.test.ts`: mínimos, menção do estilo em toda combinação, escolha do gatilho, cada rival recebendo a mensagem do gatilho certo. `tests/rival-phone-lines.test.ts` confere limites, tokens e repetições.

## R260 · 2026-12-04 13:00 · ✅ Feito

> É um leque randômico de 4 opções de fala para cada tipo de gatilho: se eu ultrapassar ele por velocidade, por drift ou em duas rodas, e se ele me ultrapassar por velocidade, em duas rodas ou por drift, cada um tem o seu leque de 4 falas possíveis. Isso para todos os rivais.

**Critérios de aceite:**
- [x] Cada um dos seis gatilhos de ultrapassagem (você passa na velocidade, em drift, em duas rodas; ele passa na velocidade, em drift, em duas rodas) tem um leque de pelo menos 4 falas próprias para cada rival, para os 26 rivais.
- [x] A fala de cada disparo é sorteada ao acaso dentro do leque daquele gatilho, sem repetir a anterior enquanto houver outra.
- [x] Toda fala diz como a ultrapassagem aconteceu, no jeito de falar do rival.
- [x] Testado (mínimo de 4 por gatilho e por rival, sorteio dentro do leque certo); README e specs atualizados.

**Como ficou:** Cada um dos seis gatilhos de ultrapassagem tem um leque próprio de frases para cada um dos 26 rivais. Hoje todos têm 5 por gatilho, acima do mínimo de 4 pedido. Os gatilhos são: ele passa você na velocidade, em drift ou em duas rodas; você passa ele na velocidade, em drift ou em duas rodas. A frase é sorteada na hora, com semente, e evita as usadas há pouco, então nunca sai a mesma duas vezes seguidas.
Ao todo são 3.123 mensagens de celular (118 a 127 por rival), 780 delas de ultrapassagem. Testado em `tests/rival-voices.test.ts`: com 40 sementes, a frase sempre saiu do leque do gatilho, apareceram 4 ou mais frases diferentes e nenhuma repetiu em seguida.

## R261 · 2026-12-04 13:00 · ✅ Feito

> Personalidade de cada rival em todas as falas: AGENT NITRO tsundere; ROYAL CLOWN o bobo da corte que virou rei; NASH COLEMAN pai de família que ama a filhinha e quer contar tudo pra ela; MIKE 777 mentor; ANGEL REVENGE gótica cronicamente online; MISS BRAH carioca forte com gírias bem brasileiras; NANA F. médica cientista de experimentos malucos; RYAN MARTINEZ vibe mexicana; TROUBLE & DOUBLE expulsos da escola por bullying, com os comentários mais pesados de bullying contra o player para irritar mesmo; ROSE RIVALZ patricinha da elite, filhinha de papai; AGENT NITRO II é a mesma personagem da AGENT NITRO (mesmo nome, só muda o carro), mais madura com uma leve essência tsundere escondida; PATRICIA SWAN atriz de Hollywood que corre por esporte e adrenalina; RACER V ex-piloto profissional que perdeu tudo e luta para voltar ao topo; AGENT WHEEL calcula e mede a precisão de tudo, milimetricamente certinho, passa a vibe de que nunca erra.

**Critérios de aceite:**
- [x] Todas as falas desses 14 rivais são reescritas na personalidade pedida: entrada, provocações de batida, resultado (vitória e derrota), todo o repertório do celular e as falas de ultrapassagem, além da frase do RIVAL SELECT.
- [x] AGENT NITRO e AGENT NITRO II são a mesma personagem (mesmo nome), com carros diferentes; a II fala de forma mais madura, com o tsundere escondido nas frases.
- [x] TROUBLE & DOUBLE: deboche e humilhação pesados no estilo de bullying de escola, para irritar o jogador, sem palavrões pesados, sem ofensas a grupos (raça, gênero, orientação, religião, deficiência) e sem ameaças reais.
- [x] Texto original em português; personagens e obras citadas como referência (ex.: o pai coruja de anime) só inspiram o tom, sem nomes, falas ou marcas de outras obras.
- [x] As regras das falas continuam valendo (tamanho dos balões, tokens, mínimos por tipo, sem repetição, menção do estilo nas ultrapassagens); README e specs atualizados.

**Como ficou:** Catorze rivais tiveram todas as falas reescritas, cada um numa folha própria em `src/battle/lines/persona/<id>.ts`. A folha cobre entrada, deboches de batida, resultado e os 18 momentos do celular, e o `QUOTE` dela é a frase da ficha no RIVAL SELECT:
- **AGENT NITRO:** tsundere.
- **ROYAL CLOWN:** o bobo da corte que virou rei.
- **NASH RASH:** pai babão da filha Mel e marido da Lúcia; o arquétipo foi pedido, mas não há nome nem personagem da obra de referência.
- **MIKE 777:** mentor; você é o aluno.
- **ANGEL REVENGE:** gótica cronicamente online.
- **MISS BRAH:** carioca de gíria forte.
- **NANA F.:** médica cientista; você é a cobaia.
- **RYAN MARTINEZ:** vibe mexicana.
- **TROUBLE & DOUBLE:** expulsos da escola por bullying, com os deboches mais pesados do jogo, sem palavrões nem ataques a grupos.
- **ROSE RIVALZ:** patricinha filhinha de papai.
- **AGENT NITRO II:** a mesma Naomi Kirishima, com o mesmo nome e outro carro, mais madura e com o tsundere escondido. A irmã saiu.
- **PATY SWAN:** atriz de Hollywood que corre pela adrenalina.
- **RACER V:** ex-piloto que perdeu tudo e luta para voltar.
- **AGENT WHEEL:** calcula tudo ao milímetro e nunca erra.
Os blocos antigos saíram das folhas compartilhadas, e `RIVAL_LINES` usa a folha própria. Os testes conferem:
- palavras de cada voz e QUOTE igual à ficha (`tests/rival-voices.test.ts`);
- limites, tokens, repetições e nomes proibidos (`tests/rival-phone-lines.test.ts`);
- nada de palavrões nem de insultos a grupos na dupla.

## R262 · 2026-12-04 13:00 · ✅ Feito

> O GAMER GT123 deve se comportar como um grande fã do jogador, nerdola, que tenta ser seu amigo, puxa o saco e está sempre emocionado ao correr com você; deve fazer referências a jogos de corrida e a termos nerds de jogos de corrida, como homenagem e quebra da quarta parede.

**Critérios de aceite:**
- [x] Todas as falas do GAMER GT123 (entrada, batidas, resultado, celular e ultrapassagens, e a frase do RIVAL SELECT) são de um fã emocionado e puxa-saco que quer ser amigo do jogador.
- [x] Ele usa termos e referências de jogos de corrida (ghost, save, checkpoint, continue, tela de seleção, rubber band, nitro, replay, speedrun, high score, cheat, físicas, pad, volante, etc.) e quebra a quarta parede, sem citar nomes de jogos ou marcas registradas.
- [x] As regras das falas continuam valendo; README e specs atualizados.

**Como ficou:** O GAMER GT123 virou o seu maior fã: nerdola, emocionado, puxa-saco e querendo ser seu amigo. Fala em termos de jogo de corrida (replay, checkpoint, save, continue, tela de seleção, conquista) e quebra a quarta parede como homenagem ao gênero, sem citar nenhum jogo, console ou empresa real; um teste bloqueia esses nomes. A folha fica em `src/battle/lines/persona/gamer-gt123.ts`.

## R278 · 2026-12-04 19:00 · ✅ Feito

> Os rivais podem usar emojis em algumas mensagens, assim como é no WhatsApp.

**Critérios de aceite:**
- [x] Algumas mensagens do celular dos rivais trazem emojis no texto, como no WhatsApp, de acordo com a personalidade de cada rival e o momento (provocação, susto, raiva, vitória).
- [x] Nem toda mensagem tem emoji; a escolha é determinística e os emojis aparecem bem nos balões.
- [x] Testado e conferido no navegador headless e sem som; README e specs atualizados.

**Como ficou:** Emojis nas mensagens dos rivais, como no app de mensagens (`src/battle/emoji.ts`, aplicado em `src/battle/talk.ts`). Cada um dos 26 rivais tem o seu registro e a sua frequência: a agente tsundere bufa (😤🙄💢), o pai taxista manda joinha (👍🚕), o sonolento boceja (🥱💤), os frios quase não usam e os mascarados quase nunca. Quem já escrevia com emojis (a garota das rosas, a gata) fica igual. O emoji combina com o momento: deboche ao ultrapassar, raiva ao ser ultrapassado ou batido, careta depois da própria batida, aceno na entrada. Na maioria das vezes vai no fim do último balão, às vezes depois do primeiro ou em dobro, e de vez em quando vem sozinho num balão, desenhado maior no celular e no SMS. A escolha sai do texto original, então a mesma mensagem sai sempre igual. Testado em `tests/rival-emoji.test.ts` (5 testes) e no navegador headless e sem som (emojis coloridos nos balões, emoji sozinho maior). README atualizado.

## R300 · 2026-12-05 20:29 · ✅ Feito

> Nas corridas point to point não deve ter as barras de sp, deve ter posição no canto superior esquerdo, como na imagem de referência

**Critérios de aceite:**
- [x] no POINT-TO-POINT nenhuma barra no topo (nem as de SP, nem o cabo de guerra que ocupava o lugar delas); o SP BATTLE fica como está
- [x] no canto superior esquerdo, a posição do jogador no duelo (1/2 ou 2/2) em numerais grandes e inclinados, no espírito da referência (máquinas de rodovia), com desenho próprio; ao lado, a distância que falta em km numa barra, e embaixo o tempo total da prova
- [x] a posição segue a ordem real dos dois carros (com tolerância para não piscar quando estão lado a lado) e a distância que falta aparece só uma vez na tela
- [x] a vantagem em metros para o rival continua visível (antes estava no contador do meio do topo)
- [x] cabe sem cortar e sem cobrir outros elementos em 1280×720, 1920×1080 e 1024×768; capturas antes e depois
- [x] testes, tsc, build e headless sem som passam; entrada em docs/verification.md

**Como ficou:** O POINT-TO-POINT não tem mais barras no topo e mostra a posição no canto superior esquerdo, como na referência, com desenho próprio (docs/verification.md, R300).

**O que mudou para o jogador:**
- **Topo:** fica vazio no POINT-TO-POINT, sem barras de SP, sem o cabo de guerra (que saiu do código) e sem os nomes. O SP BATTLE fica igual.
- **Canto superior esquerdo:**
  - 1/2 ou 2/2 em numerais grandes e inclinados, com o 1 dourado na liderança;
  - ao lado, uma barra inclinada com listras vermelhas, que esvazia rumo à chegada, com a sua distância até ela em km;
  - embaixo, TOTAL TIME (0'31"35).
- **Posição:** segue a liderança das regras, que só troca quando a diferença passa de 0,5 m. Com os carros lado a lado, ela não pisca.
- **Distância:** aparece uma vez só (o REMAIN DISTANCE de baixo sai no POINT-TO-POINT).
- **ADVANTAGE:** fica no canto superior direito, acima da caixa do rival, em metros: ▲ ciano na frente, ▼ vermelho atrás. Antes ficava no contador do meio do topo.
- **Caixa do rival** (nos dois duelos): o nome do carro quebra em até duas linhas em vez de sair cortado, sem quebrar no hífen (RX-7, GT-R). Antes, `MAZDA RX-7 TYPE R (FD3S)` passava 20 px da caixa em 1280×720.

**Medido** (duel-screens, rival 25 m à frente e 25 m atrás):
- **Antes:** 1 barra no topo, sem posição, e 1 texto cortado.
- **Depois**, em 1280×720, 1920×1080 e 1024×768:
  - 2/2 com 5.0 km e 1/2 com 4.9 km;
  - 0 barras no topo, 0 textos cortados e 0 erros de console.
- **SP BATTLE:** sem mudança (2 barras, nenhuma posição, 0 cortes).

As capturas foram vistas: nada cobre o corte de batida do rival nem a caixa dele.

**Arquivos:**
- código: src/ui/battleHud.ts e src/styles/battle.css;
- ferramenta: development/headless/scenarios/duel-screens.mjs (o HUD com o rival à frente e atrás);
- documentação: README (HUD do POINT-TO-POINT), .docs/technical/hud-compositor-layers.md, skills rosso-ui-text-fit e rosso-headless-test, memória do modo.

**Testes:** tests/hud-p2p.test.ts (novo; inclui uma corrida de teste mostrando a tolerância de 0,5 m) e tests/hud-txr.test.ts. npm test 451/451, tsc ok, build ok. Headless sem som: duel-screens e smoke.

## R349 · 2026-12-06 17:59 · ✅ Feito

> No resultado quero o total de pontos Drift também , somando apenas os pontos de Drifts efetivados

**Critérios de aceite:**
- [x] O resultado mostra o total de pontos de drift, somando só os drifts efetivados (DRIFT CONFIRMADO): um drift perdido numa batida não entra
- [x] O total aparece no resultado do TIME ATTACK e na ficha do duelo, cabendo em 1280×720, 1920×1080 e 1024×768
- [x] A pontuação do jogo não muda: é só a exibição de um número novo guardado na corrida
- [x] Teste de unidade (drift confirmado soma, drift perdido não) e headless com o resultado

**Como ficou:** **Feito.** O resultado mostra o total de pontos de drift, somando só os drifts confirmados.

- **Como conta:** `driftPoints` (`src/game.ts`) soma em `bankDrift` os pontos de cada drift que terminou em DRIFT CONFIRMADO (25 pontos ou mais). O drift perdido numa batida (`clearDrift`) não entra.
- **No resultado do TIME ATTACK:** a primeira placa, atravessando as duas colunas, diz DRIFT POINTS · PONTOS DE DRIFT · SÓ OS CONFIRMADOS, com o número de drifts. O número sobe junto com o placar total.
- **Na ficha do duelo:** a linha PONTOS DE DRIFT, antes de MELHOR DRIFT.
- **Headless `menu-music` em 1280×720:**
  - dois drifts confirmados: 947 e 970, total 1.917;
  - um terceiro drift (combo de 323 a 383) não foi confirmado antes do GOAL: o rail não o derrubou, mas os pontos dele também não entraram;
  - o resultado mostrou "1.917 PTS · 2 DRIFTS", igual ao `debug('driftTotals')`.

  Em 1024×768 e 1920×1080 os drifts por teclado não chegaram a confirmar (0 = 0). O caso da batida fica coberto pelo teste de unidade. Nada cortado nas três resoluções.
- **Arquivos:** `src/game.ts`, `src/ui/resultScreen.ts`, `src/ui/battleResult.ts`, `src/main.ts` e `src/styles/cabinet.css` (`.rs-wide`).
- **Testes:** `tests/r349-drift-points.test.ts` (2 testes): dois drifts confirmados somam, o terceiro numa batida contra a parede não; a placa e a linha do duelo.

## R354 · 2026-12-06 20:44 · ✅ Feito

> O you are the drift king não é nessas cool frases ai, é naquelas que aparecem enquanto se faz drift , embaixo da caixa de combo de drift
>
> Para não desperdiçar essa que você criou aí na lateral troque ela por " lets' go"
>
> E implemente a do drift king naquelas caixas de combo de drift (a mesma que aparece "i feel the Need, the Need for speed")

**Critérios de aceite:**
- [x] Nas frases laterais do drift (os gritos do R202/R353), YOU ARE THE DRIFT KING! sai e LET'S GO! (レッツゴー!) entra no lugar dela: é a primeira frase do nível de ×5 de cada corrida, com o mesmo cromado, tempo na tela e regras do R353
- [x] YOU ARE THE DRIFT KING! passa a ser uma frase da caixa de combo de drift (a linha embaixo da caixa da corrente, a mesma das frases como I FEEL THE NEED... FOR SPEED!), com o mesmo estilo dessas frases
- [x] Garantida no drift épico: o primeiro drift de cada corrida que chega a 10 s (×5) mostra YOU ARE THE DRIFT KING! na caixa de combo, sem esperar o intervalo das outras frases; depois ela também entra no sorteio das frases dos ranks altos (S a SSS)
- [x] A frase cabe na caixa de combo em 1280×720, 1920×1080 e 1024×768; testes de unidade e checagem headless com captura

**Como ficou:** **Feito.**

- **Lateral:** LET'S GO! (レッツゴー!) entrou no lugar de YOU ARE THE DRIFT KING! como primeira frase do nível do rei de cada corrida (`LETS_GO`). O cromado, os 2 s na tela e as regras do R353 continuam.
- **Caixa de combo:** YOU ARE THE DRIFT KING! virou uma frase da linha embaixo da caixa da corrente (`HYPE_KING`, no nível S a SSS das `HYPE_LINES`, a mesma linha de I FEEL THE NEED... FOR SPEED!).
  - É garantida no primeiro drift de cada corrida que chega a 10 s (×5, `HYPE.kingAt`): sai na hora, sem esperar o intervalo de 7 s, no estilo maior (`hype-2`), e na frente de qualquer outra frase daquele passo.
  - Depois ela também entra no sorteio do nível mais alto.
- **Defeito achado e corrigido:** num drift real, a frase do marco de skills (que vem com o MARATHON DRIFT aos 10 s) saía antes, e a fila do HUD atrasava o drift king para 12,29 s. Agora a coroa vem antes das skills do passo. Um teste novo cobre o caso e falha com a ordem antiga.
- **Fonte:** os glifos de レッツゴー! já estavam no subconjunto, então a fonte não mudou.

**Verificação**
- Cenário novo `drift-king`: drifts reais de mais de 10 s dirigidos por script na via subterrânea, com som.
  - Nas três resoluções, aos 10,01 s, aparecem YOU ARE THE DRIFT KING! na caixa (embaixo da caixa da corrente, sem encostar) e LET'S GO! ao lado (no cromado do rei, dentro da sua metade).
  - Com dois drifts (1280×720), o segundo deu MIDNIGHT LEGEND! na lateral e nenhum drift king repetido na caixa.
  - 0 problemas e 0 erros de console. A folha de contato foi vista.
  - Isso cobre também o que ficou sem verificar no R353 (um drift real disparando a frase do rei).
- Smoke: 0 erros.
- `npm test` 572/572, `tsc` limpo, build ok.

**Arquivos**
- `src/skills.ts`: `HYPE_KING`, `HYPE.kingAt`, `hype.crowned`, `crown`;
- `src/ui/driftCall.ts`: `LETS_GO`;
- `src/styles/hud.css` (comentário);
- `tests/skills.test.ts` (+4) e `tests/driftCall.test.ts`;
- `development/headless/scenarios/drift-king.mjs`;
- README, `development/README.md`, `docs/verification.md`.

## R376 · 2026-12-12 18:15 · ✅ Feito

> quero que naquele momento que os carros estão automaticamente vindo no inicio, volte o sistema inicial de celular e mensagens iniciais com efeito 3D estilo whatsapp sendo exibidas, como eram antes

**Critérios de aceite:**
- [x] Mostrar o toque e as mensagens de apresentação do rival nos balões 3D originais enquanto os dois carros percorrem a aproximação automática do Point-to-Point.
- [x] Permitir ler a sequência e passar à contagem com os carros em movimento.

**Como ficou:** O celular toca enquanto os dois carros se aproximam no Point-to-Point. A conversa usa as falas originais de cada rival, os balões em perspectiva, os pontos de digitação e o som de cada mensagem. A última fica na tela para leitura antes do 3–2–1. É possível pular a conversa com o botão de confirmar. Nas conversas longas, os carros ajustam a velocidade da aproximação para chegar à contagem a 120 km/h. Pausa, retomada e reinício foram conferidos no C1 Inner com três mensagens da Nana F.

## R383 · 2026-12-12 22:34 · ✅ Feito

> no point to point, aquela barra vermelha deve ser substituida por uma linha branca de trajeto, em baixo uma seta com P1 apontando aonde ta o jogador e na parte de cima uma representando o rival, (tipo o que tem nesse jogo: https://i.ytimg.com/vi/fj5SEE26RPw/maxresdefault.jpg)

**Critérios de aceite:**
- [x] Exibir uma linha branca da largada à chegada no HUD do Point-to-Point. A seta P1 aponta por baixo e a do rival por cima, cada uma acompanhando a distância do seu carro.

**Como ficou:** O Point-to-Point mostra a distância percorrida em uma linha branca com chegada quadriculada. A seta azul P1 aponta por baixo e a seta rosa R por cima. Cada posição usa a distância do respectivo carro desde a largada. Verificado na C1 Inner com o jogador atrás e na liderança, inclusive a opção de exibição no menu de HUD.

## R394 · 2026-12-13 02:59 · ✅ Feito

> DEIXE O ICONE DO RIVAL MAIOR, COMO ERA ANTES, ALEM DISSO ELE TA SUMINDO AS VEZES, NÃO QUERO ISSO;
> QUANDO BATO E APARECER A MENSAGEM DE GUARDRAIL APARECE UM EFEITO LAMINADO ATRAS DA MENSAGEM E ATÉ SAI PRA FORA, MELHORE ISSO TIRANDO ESSE EFEITO EXTRA DESNECESSÁRIO;

**Critérios de aceite:**
- [x] O R fica grande e acompanha o rival também quando ele sai da câmera.
- [x] O aviso de guardrail aparece sem o brilho laminado.

**Como ficou:** O marcador acompanha o teto do rival e passa para a borda com direção e distância quando ele sai da câmera. A animação de brilho foi limitada às mensagens positivas. A corrida de teste conferiu seis distâncias entre −830 e 720 m e o estilo exibido no aviso.

## R400 · 2026-12-27 10:34 · ✅ Feito

> estude quadro a quadro como é esse velocimetro https://www.youtube.com/watch?v=GsYTnsVQ3WU&pp=ygUNYXV0b21vZGVsaXN0YQ%3D%3D
> veja as aniamça~]oes, tamanho que ocupa em tela e etc, e implemente no nosso

**Critérios de aceite:**
- [x] Estudo quadro a quadro do velocímetro do vídeo: posição, tamanho na tela, elementos e animações, com medidas
- [x] O velocímetro do jogo segue a mesma disposição, proporção na tela e animações, com desenho próprio
- [x] Nenhum texto cortado ou sobreposto nas resoluções testadas, sem perda de FPS

**Como ficou:** Velocímetro refeito a partir do estudo quadro a quadro do vídeo: mesma disposição, proporção na tela e tempos de animação, com desenho próprio. Conta-giros grande no canto inferior direito, arco de marchas com placa que desliza, velocidade em sete segmentos, setas de curva e luz REV.

Tamanho no jogo: 32,9% da altura da tela em 1024 × 768 e em 1920 × 1080 (igual ao vídeo) e 30,2% em 1100 × 900. Nenhum texto cortado nas três.

Troca de marcha medida no jogo: a placa vazia desliza entre 50 e 84 ms, o número novo está aceso em 234 ms, o ponteiro cai em 0,1 s na subida e mergulha a 72% na redução.

Arquivos: `src/ui/raceGauges.ts`, `src/styles/hud.css`. Testes: `tests/gearbox.test.ts`; `npm test` 525/525.
