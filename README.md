# Hot Wheels AcceleRacers

**Jogue no navegador:** https://felipeaguiarcode.github.io/ht-accel/ (computador, com WebGL2 e aceleração gráfica).

Jogo de corrida arcade em TypeScript, Three.js e Rapier. A **Forja Solar** tem 14,44 km de curvas peraltadas sobre a baía. O **Reino do Vulcão** tem 10,32 km de descida, com 1.412 m de desnível entre paredões de basalto, lava e brasas geradas proceduralmente. O **Reino da Selva**, o **Reino das Nuvens** e o **Reino do Gelo** completam os reinos (R403).

A garagem reúne doze carros Hot Wheels: **Anthracite, Bassline, Bone Shaker, Celero GT, Chicane, Deora II, Hollowback, Porsche 917-RS AI, Power Rage, RD-02, Rivited e Twin Mill**. Escolha um modelo e configure suas variantes, skins e pintura. Bone Shaker e Twin Mill têm versões Normal, Teku e Metal Maniacs, com rodas, kits e som próprios.

Todas as provas têm pista livre de tráfego. O Arcade sorteia os rivais e suas skins quando uma prova nova começa. A revanche e o reinício mantêm o mesmo grupo.

| Modo | Rivais | Largada |
| --- | ---: | --- |
| Time Attack | 0 | Parada, com bônus de tempo nos checkpoints |
| Point-to-Point | 1 | Lançada |
| Point-to-Point 4 | 3 | Lançada |
| Race | 1 | Parada |

## Os reinos (R403)

Três circuitos ponto a ponto, cada um com traçado, cenário, céu e hora próprios. Tudo é gerado por código, sem imagem nem modelo de terceiros.

| Circuito | Extensão | Relevo | Cenário |
| --- | --- | --- | --- |
| **REINO DA SELVA** · 密林の谷 | 12,48 km, 4 trechos | De 27 a 139 m de altura, com uma espiral em volta da torre das cataratas | Mata densa, paredões de basalto com musgo, cachoeiras e uma lagoa. Dia claro que termina em luz dourada |
| **REINO DAS NUVENS** · クラウドキングダム | 11,92 km, 4 trechos | Pista suspensa entre 96 e 214 m, com subida em espiral e um oito em dois níveis | Mar de nuvens, arcos brancos com holofotes, treliças, torre, esferas rosa e brancas, loopings e um pico nevado. Dia que termina em luz de fim de tarde |
| **REINO DO GELO** · 雪と火の谷 | 10,56 km, 4 trechos | Descida de 1.146 m, com rampas de até 28% | Cânion à noite, com cascatas congeladas, pontes de gelo e um rio de lava no fundo. A pista alterna dois tons |

- **Trechos:** Copa da Floresta, Garganta das Samambaias, Espiral das Cataratas e Lagoa Esmeralda; Portal Branco, Espiral do Zênite, Arena das Nuvens e Passarela do Sol; Coroa Glacial, Ponte de Gelo, Garganta de Brasa e Fenda Rubra.
- **Na selva e nas nuvens a pista passa sobre ela mesma.** O nível de cima fica a pelo menos 16 m do de baixo.
- **As pistas em fita e os loopings em volta são cenário.** Os carros não andam neles.
- **Código:** traçados em `src/tracks/reino*.ts`, temas em `src/world/reino*.ts` e peças em `src/procedural/kingdoms/` (terreno, rocha, cachoeiras, mar de nuvens, gelo, lava, treliças e fitas de pista).

## Céu, luz e cor (R404 a R408, R416)

Valem em todos os circuitos.

- **Céu HDRI:** um panorama de 360° com valores acima do branco, pintado por shader para o lugar e a hora de cada pista. O mesmo panorama ilumina os carros e aparece nos reflexos. Não há foto nem arquivo baixado. [Nota técnica](.docs/technical/procedural-hdri-sky.md)
- **Materiais PBR:** pista, rocha, aço, gelo e neve têm rugosidade, metal e relevo próprios e refletem o céu de cada circuito, como os carros já faziam. As árvores e as nuvens continuam pintadas. [Nota técnica](.docs/technical/pbr-surfaces.md)
- **Luz volumétrica:** a neblina recebe a luz do sol, e rochas, pontes e árvores recortam feixes nela. À noite, a lava e as cascatas de gelo iluminam o ar em volta; o facho dos faróis é discreto. A qualidade leve não tem esse efeito. [Nota técnica](.docs/technical/volumetric-light.md)
- **Luz por dentro dos materiais:** contra o sol, as paredes da pista acendem na cor da peça, a borda da sombra fica quente e as luzes embutidas vazam para o plástico. Gelo, neve e folhas usam o mesmo princípio. [Nota técnica](.docs/technical/subsurface-toon.md)
- **Verniz na pintura (R420):** a pintura dos doze carros tem uma camada polida, com reflexos nítidos que correm pelo capô e pelo teto. Vidro, pneu, plástico e metal cru não mudam. [Nota técnica](.docs/technical/paint-clear-coat.md)
- **Cor de filme:** cada circuito tem a sua correção, que muda ao longo da pista, e uma gradação com sombras frias e luzes quentes. HUD e menus mantêm as cores próprias.
- **Bloom:** halo largo e suave em volta do sol, da lava, da água e das lâmpadas, que nunca passa do branco. A qualidade leve não tem bloom. [Nota técnica](.docs/technical/film-look-bloom.md)

## Pista, guard-rails e checkpoints (R402)

Os oito circuitos usam a mesma pista de brinquedo, gerada por código em `src/procedural/orangeTrack/`, sem imagem nem modelo de terceiros:

- **Peças coloridas:** a pista é montada em peças de cerca de 76 m. Cada circuito tem a sua cor, que abre e fecha a prova e volta entre as outras: laranja na Forja Solar, no Reino do Vulcão e no Anel do Âmbar, cobalto no Pico Cobalto e carmim na Volta da Caldera. O Reino da Selva e o Reino das Nuvens têm peças com desenho de favo, e o Reino do Gelo tem peças de dois tons. As cores ficam em `livery.ts` e são as mesmas em toda corrida.
- **Superfície:** plástico acetinado com riscos finos, a emenda entre as peças e três discos azuis de encaixe. Um só shader desenha tudo (`surface.ts`).
- **Guard-rails:** a parede nasce do próprio chão, sobe em curva e termina num lábio arredondado a 1,18 m. Traços de luz marcam a altura do meio, e as curvas mais fechadas ganham faixa amarela e preta. A linha em que o carro encosta é a mesma de antes.
- **Placas de curva:** setas verdes sobre a parede de fora, que acendem e apagam juntas a cada 0,6 s.
- **Checkpoints:** uma torre treliçada de um lado só segura a placa sobre metade da pista. A largada e a chegada são pórticos de lado a lado, com chamas nas pontas e quadriculado no chão.

## Jogar localmente

Requisitos: **Node.js 22 ou superior** e um navegador com WebGL2 e aceleração gráfica habilitada. O ZIP já inclui a versão compilada e todos os assets necessários. No Windows, extraia tudo e abra **INICIAR-JOGO.bat**. O navegador abre automaticamente, sem conta ou login.

Também é possível iniciar pelo terminal, sem instalar dependências para jogar:

```bash
node scripts/serve.mjs
```

Abra **http://localhost:8080**. Mantenha o terminal aberto durante a partida e use Ctrl+C para encerrar o servidor local.

Para alterar o código e compilar novamente:

```bash
npm ci
npm run build
npm start
```

**Só para computador (R279):** o jogo não é compatível com celular. Numa tela do tamanho de um celular (o lado menor até 540 px e o maior até 1024 px, ou um aparelho de toque com a tela pequena), aparece um aviso de compatibilidade, FEITO PARA COMPUTADOR, com um desenho em linhas (celular riscado → monitor com controle) e o botão **CONTINUAR MESMO ASSIM**, que vale até fechar a aba. Tablets e janelas de computador estreitas, mas não do tamanho de um celular, não mostram o aviso. Ele some se a janela for alargada (`src/ui/mobileWarning.ts`).

Também é possível servir a pasta `dist/` com qualquer servidor de arquivos estáticos. O jogo não precisa de um servidor de aplicação. Bibliotecas, física (WASM embutido), decodificador Draco, modelos, sons e fontes são servidos localmente; nada é baixado de terceiros durante uma partida.

## Controles

**Volantes USB:** abra **CONTROLS › CALIBRATE WHEEL** com o volante e os pedais em modo PC. O navegador pode pedir que você aperte um botão para reconhecer cada dispositivo. Registre a posição neutra e o curso completo da direção, do acelerador e do freio. Depois, você pode registrar borboletas, pausa e navegação. A configuração aceita pedais separados e pedais que dividem um eixo. O teclado continua disponível durante a corrida.

Controles **XInput** (Xbox) e **DualSense** (PS5) funcionam pelo Gamepad API do navegador, no **layout do OutRun 2 de Xbox**: gatilhos para acelerar e frear (um toque no freio faz o drift) e, por padrão, **só os botões X (sobe) e B (reduz)** para o câmbio (▢ e ○ no DualSense). Ao conectar o controle (nos menus ou na corrida), um **aviso desliza embaixo, no centro**, com o **símbolo do controle desenhado em linhas**, CONTROLE CONECTADO, o modelo (Xbox/XInput ou PlayStation) e os botões principais com os de marcha escolhidos; some sozinho em uns 4 s. Ao desconectar, o mesmo aviso aparece em vermelho (CONTROLE DESCONECTADO · TECLADO ATIVO). As dicas de botão dos menus passam a mostrar os glifos dele. O controle do Xbox por Bluetooth ("Xbox Wireless Controller") é reconhecido como Xbox, não como PlayStation (`src/ui/padToast.ts`). Todas as colunas funcionam ao mesmo tempo. O preset de teclado e cada tecla podem ser redefinidos no menu de pausa, em **OPTIONS › CONTROLLER**; ali também ficam **CONTROLE · SUBIR MARCHA** e **CONTROLE · REDUZIR MARCHA** (Enter ou A e depois o novo botão: B, X, Y, LB ou RB; START ou Esc cancela), que também aparecem em **OPTIONS › CONTROLLER** no menu principal (← → escolhem o botão). Escolher para uma marcha o botão da outra troca os dois de lugar. A escolha fica salva (`rosso-pad-bindings`) e RESTAURAR PADRÃO volta a X e B.

| Ação | Teclado (arcade) | Teclado (WASD) | Xbox (XInput) | PS5 (DualSense) |
| --- | --- | --- | --- | --- |
| Esterçar | ← → | A D | Analógico esquerdo ou D-pad | Analógico esquerdo ou D-pad |
| Acelerar | ↑ ou X | W | RT (analógico) ou A | R2 (analógico) ou ✕ |
| Frear (toque = drift) | ↓ ou Z | S | LT (analógico) | L2 (analógico) |
| Subir marcha (MT) | E ou Shift direito | E | X (padrão; trocável) | ▢ (padrão; trocável) |
| Reduzir marcha (MT) | Q ou Ctrl direito | Q | B (padrão; trocável) | ○ (padrão; trocável) |
| Câmera | C | C | Y ou View | △ ou Create |
| Pausa | Esc ou P | Esc | Menu | Options |
| Toque de drift (atalho opcional) | Espaço | Espaço | — | — |
| Duas rodas (segurar; veja abaixo) | Shift esquerdo + ← ou → | Shift esquerdo + A ou D | Analógico direito para o lado (ou R3 + direção) | Analógico direito para o lado (ou R3 + direção) |
| Ligar/desligar os faróis | H | H | — | — |
| Recomeçar | R, com o jogo pausado (grátis), no resultado ou no CONTINUE? (gasta 1 crédito) | | | |

**Vibração:** no controle, cada ação tem a sua: batidas fortes e curtas pela severidade, pulso curto na troca de marcha (mais forte na troca perfeita), entrada de drift, near miss, vibração contínua raspando no guard rail, leve no drift pelo ângulo, um zumbido fino acima de 250 km/h e o equilíbrio, o raspado, o pouso e a queda no duas rodas (`src/rumble.ts`). A intensidade fica em **VIBRAÇÃO** (Desligada, Fraca, Média, Forte), em **OPTIONS › CONTROLLER**, no menu principal e na pausa; controles sem vibração funcionam normalmente.

### CONTROLS (R336)

No menu principal, **CONTROLS** (操作設定) ocupa o lugar do antigo HOW TO PLAY. A tela tem duas abas, **TECLADO** e **JOYSTICK** (LB/RB, Q/E ou o mouse trocam), com o selo **EM USO** na aba do aparelho escolhido. Embaixo das abas, uma linha diz se há joystick conectado e de que tipo (Xbox, PlayStation ou genérico); os nomes dos botões seguem o tipo (A/B/X/Y ou ✕/○/▢/△).

- **Mapear:** escolha a ação e aperte a nova tecla ou o novo botão. Cada ação do teclado tem até 3 teclas; cada uma do joystick, até 2 botões. No teclado, Esc cancela a espera; no joystick, START. As teclas de sistema (F1–F12, Tab, Alt, Windows, menu de contexto, Print Screen) são recusadas, e o **1** também (fileira de cima ou teclado numérico), que é a tecla da ficha (R346).
- **Troca:** uma tecla que já é de outra ação troca de lugar com a dela, então nenhuma ação fica sem tecla. Se a troca deixaria uma ação obrigatória vazia, a tela recusa e diz por quê.
- **Limpar:** Del ou o botão direito do mouse esvaziam um espaço, menos a única tecla de uma ação obrigatória.
- **Teclado:** esquerda, direita, acelerar, frear, toque de drift, subir e reduzir marcha, câmera, duas rodas (segurar + direção) e pausa.
- **Joystick:** acelerar, frear, toque de drift (opcional), duas rodas (opcional; o analógico direito também inclina), subir e reduzir marcha e câmera aceitam A, B, X, Y, LB, RB, LT, RT, SELECT, L3 e R3. Gatilhos mapeados continuam analógicos. O volante (analógico esquerdo e D-pad), a pausa (START) e A/B nos menus são fixos.
- **SALVAR** grava as teclas (`rosso-bindings`), os botões (`rosso-pad-bindings`) e o aparelho (`rosso-input-device`). **PADRÃO** volta ao de fábrica (sem salvar até SALVAR). **TÉCNICAS** abre o guia antigo de técnicas, com as teclas e os botões atuais. **VOLTAR** com mudanças não salvas pergunta: SALVAR E SAIR, DESCARTAR ou CONTINUAR AQUI.
- O aparelho escolhido decide quais nomes as dicas mostram ao abrir o jogo; teclado e joystick continuam funcionando juntos na corrida.
- Funciona com teclado, mouse e joystick. A troca de marcha do OPTIONS › CONTROLLER continua lá e mostra o botão escolhido aqui, mesmo fora dos cinco de antes.

Nos menus: setas, WASD, analógico ou D-pad movem; Enter, A ou ✕ confirmam; Esc, Backspace, B ou ○ voltam; **Q/E, PageUp/PageDown, LB/RB ou L1/R1** trocam a aba de montadora. O mouse também funciona.

## Fluxo da máquina

**START → Arcade → tipo de prova → carro e personalização → circuito → câmbio → corrida → resultado. No modo Race, escolha um dos três circuitos fechados e dispute três voltas com largada em movimento.

### Tela de carregamento

A tela **CARREGANDO** mostra um close de corrida no circuito escolhido, o nome da prova, o carro e uma dica. O indicador apresenta a etapa de preparação e a porcentagem de carregamento.

O painel **Controles** abre o guia do dispositivo em uso. Teclado e controle mostram os atalhos configurados. O volante mostra também eixos, pedais e botões calibrados. A tela dura pelo menos 5,5 s e libera a largada depois que circuito, carros, gráficos e áudio estão prontos.

### Tela de título

O logotipo flutua no centro acima de Deora II e RD-02, que derrapam lado a lado na Forja Solar e no Reino do Vulcão. O vídeo pré-renderizado do jogo roda em loop, com seis segundos a 960 × 540 e 24 quadros por segundo. Os arquivos ficam em `dist/assets/ui/` e usam AV1 e H.264. O pôster WebP aparece durante a abertura do vídeo ou com movimento reduzido.

Para refazer o vídeo e as fotos dos menus, rode `node development/headless/run.mjs title-video --serve --frames=72` com o jogo compilado e o FFmpeg disponível.

Pressione Enter ou Start para entrar no menu principal. O resultado permite repetir a prova, trocar de circuito ou voltar ao menu.

**Visual dos menus (R309):** desde o R309 os menus principais (todas as telas menos o título) seguem a linguagem das telas de seleção das **máquinas japonesas de corrida de rodovia**: só o estilo do gênero, com componentes, layout e textos próprios, sem copiar arte, logotipo ou texto de nenhum jogo. A paleta é **prata e branco** (o fundo claro com riscos de velocidade sobre a cena 3D velada), **carvão brilhante** nos painéis, **cromado** nos anéis, **vermelho** no que está escolhido e no relógio, **amarelo-laranja** nas divisas e nos selos e detalhes **verde-água**. Os títulos e rótulos em japonês usam a gótica pesada **M PLUS 1p ExtraBold** (SIL OFL, subconjunto com os caracteres usados); nomes e números seguem na Saira itálica. Desde o R314 a **pausa** usa a mesma paleta e, desde o R331, o layout de pausa de console descrito abaixo; o resultado mantém o visual quente de antes, e a tela de título mantém o azul (`src/styles/wangan.css`, carregado depois de `cabinet.css`).

Cada tela tem a mesma estrutura:
- **Barra de título:** uma barra escura e brilhante no alto com a chamada em japonês do que escolher (サーキットを選んでください…), o nome da tela em letras prateadas pequenas e uma linha verde-água, encaixada no **relógio TIME** redondo do canto (disco preto, anel cromado, TIME e os números em vermelho itálico com contorno branco). Desde o R317 o relógio tem os efeitos dos relógios das máquinas de rodovia (desenho próprio): ele entra girando quando a tela abre; um **arco vermelho** no anel esvazia com o tempo que resta e uma **luz corre o anel** a cada segundo; a cada segundo o número novo **entra num soco** (grande, claro e borrado, passa do tamanho e assenta) enquanto o anterior **sai voando como rastro**. Nos **últimos 10 s** o soco é maior, o anel pisca e toca um bipe por segundo; nos últimos 5 s tudo fica vermelho; nos **últimos 3 s** o relógio treme e o bipe é mais agudo e duplo; no zero ele pisca branco e a máquina decide a escolha atual. Embaixo, a trilha das etapas (MODE → GAME → CIRCUIT → COURSE → MAKER → CAR → SETUP) em pílulas.
- **No alto, à esquerda:** o **cartão do piloto** (o **capacete branco com faixas rosa** desenhado pelo autor do jogo, R280; nome, equipe e recorde, e a classe em letra grande), em vidro carvão, nas telas que precisam dele. Desde o R316 ele fica **sozinho** no canto: o cartão do carro e as barras CIRCUIT e COURSE saíram.
- **Cartões:** retângulos escuros arredondados com o título em cima, a imagem e o rodapé. O escolhido fica **maior, com brilho vermelho**, e o selo dele (SEASIDE, FREE RUN, 14 CARS, LV D…) aparece em **amarelo com contorno vermelho** em cima; as **divisas ≪ ≫** pulsam dos dois lados dele. Os modos são medalhões redondos de anel cromado.
- **Rodapé:** uma **pílula escura** com as teclas e as chamadas (SELECIONAR, DECIDIR, VOLTAR), separadas por traços verde-água, e **CREDIT 01** em letra de máquina no canto (sem créditos, INSERT COIN pisca), um pouco maior desde o R319 (2,1u, era 1,7u), ainda longe da pílula.
Cada tela usa esse quadro do seu jeito:
- **Modos:** medalhões com um ícone de linha de cada modo; o ARCADE também tem ícone (um volante), sem o desenho do carro. O medalhão escolhido é **bem maior** (R315: 1,6 vez o tamanho base, contra 1,26 antes) e os outros se afastam para dar lugar, o de fora ainda dentro de uma tela 4:3. Desde o R318 a tela tem o **volante e os pedais** da ARCADE MODE: ← → giram o volante (segurar vira até o fim e as luzes de troca acendem), o mouse arrasta o volante ou clica nas setas, o acelerador decide e o freio volta; os medalhões subiram para dar lugar ao volante embaixo. **Sem chacoalhar (R321, R333):** nas três telas com volante (ARCADE MODE, MODE SELECT e MAKER SELECT) passar entre as opções não sacode nada: o volante não dá mais o tranco de 85% do giro, gira só enquanto a direção está apertada e volta ao centro sem passar dele (mola criticamente amortecida, `src/ui/steeringWheel.ts`); os medalhões e os cartões não inclinam com o volante; as divisas ≪ ≫ só acendem, sem pulo; o cartão novo desliza e para, sem passar do lugar; o volante entra parado no centro.
- **Circuitos (R310):** no alto, a fileira de cartões dos circuitos, cada um com o nome em japonês em cima, uma **print do trecho principal** do circuito (captura diurna do próprio jogo) e a distância embaixo; o escolhido fica maior, no centro, com o selo amarelo e as divisas ≪ ≫. Embaixo, o quadro do circuito: nome, lugar, o texto do circuito, os dados (distância, trechos, pista, desnível, horário) e o **mapa** numa placa cinza inclinada, com o traçado em vermelho, os trechos marcados em amarelo, START e GOAL e o perfil de altitude. As prints ficam em `dist/assets/ui/circuits/<id>.webp` (480 × 270) e são refeitas com `node development/headless/run.mjs circuit-shots --serve` (o cenário escolhe o ponto de cada circuito; `--try=0.2,0.5` mostra outros pontos sem gravar). Desde o R322 a print é uma **caixa reta** (antes as placas inclinadas deixavam a print em losango).
- **Percursos:** o mesmo carrossel, com a letra do percurso; embaixo, o texto do percurso, o diagrama das faixas, os dados e o traçado do circuito numa placa cinza. A caixa com o ramo do percurso também é reta (R323).
- **Montadoras:** a placa com o logotipo e três carros, em loop. Ao fundo, a **garagem com o piso giratório vazio** (R311). Desde o R324 as placas ficam **no meio da tela** e, embaixo delas, o **volante e os pedais** da ARCADE MODE (← → giram o volante e trocam de montadora, o acelerador decide e o freio volta). Desde o R325 não há mais a faixa com a contagem (5/10…) e o texto da montadora.
- **Carro (R311):** uma **garagem giratória**: o carro escolhido gira devagar (uma volta a cada ~21 s) sobre um piso redondo iluminado, num estúdio fechado (piso de concreto polido com a poça de luz, parede redonda de painéis escuros com faixas de luz e uma faixa vermelha, um anel de luz no teto, o piso com borda de LED verde-água e um anel vermelho no chão). A ficha técnica fica num **quadro escuro à esquerda** (montadora, nome, frase, nota e as barras), as divisas **≪ ≫ amarelas** dos lados do carro trocam de carro, as abas de montadora ficam no alto, as cores à direita e a **fileira de miniaturas** embaixo. Em cima de cada miniatura fica o **nome curto do modelo**, só o modelo (F40, F1 LM, AE86, GT-R R32…), em letras soltas sem fundo, a do escolhido em vermelho (R313; as miniaturas ficaram um pouco mais largas para os nomes caberem; o nome curto de cada carro é o campo `short` em `src/game.ts`). Desde o R320 a fileira vai **de ponta a ponta** da tela, como as fileiras de miniaturas dos jogos de corrida de console, numa **barra carvão** que atravessa a tela: sem margens, os cartões das pontas cortados pelas bordas, o escolhido no meio. Ela é um **loop**: antes do primeiro carro vêm os últimos (as viaturas antes da F40), e o cartão que dá a volta surge no outro lado sem cruzar a tela. As setas ≪ ≫ nas pontas da barra (clique, teclado, controle e roda do mouse) vão e voltam. O passo entre os cartões (14,8u em 16:9) se ajusta para caber um número inteiro de cartões em cada metade da tela, então as bordas sempre cortam um cartão ao meio, em 16:9 e em 4:3 (13,3u) (`src/ui/stripLayout.ts`). As luzes do estúdio ficam paradas enquanto o carro gira, e o cenário, o céu e as pétalas do circuito somem enquanto o estúdio está na tela (`src/render/turntableStudio.ts`). O estúdio é mais leve que a reta de antes (99 contra 154 chamadas de desenho). **Sempre em alta resolução (R326):** a seleção de carro nunca mostra o modelo leve; enquanto o modelo de alta resolução não chega, o piso fica vazio e um **círculo de carregamento** como o dos players de vídeo gira onde o carro vai ficar.
- Na tela de **setup** a pista do showroom não tem guard rails, postes nem refletores, para nada ficar entre a câmera e o carro (`RaceWorld.setGuardrails`).
- **Transmission Select.** Dois botões grandes escolhem AT ou MT. O volante acompanha o esterço e as setas verticais alternam entre a transmissão e **START**. Nos duelos, dificuldade e distância são escolhidas antes, em **Duel Settings**.
- **Opções:** as placas ficam na janela.
- **Licença:** o cartão prateado com a grade de letras.

Os efeitos de troca de tela são estes:
- Ao abrir, uma luz desce pela tela.
- Mover dá um clarão no item novo.
- Confirmar faz o item **piscar em branco duas vezes**, a moldura **explode num anel de luz** e a tela pisca.
- Depois, **persianas de carvão** com retícula e bordas laranja e dourada (vermelha ao voltar) fecham e abrem, com a emenda branca e uma linha de flare.

A tela de título tem o visual próprio do R341, com as faixas recortadas (R345), o vídeo âmbar e a indicação da série (`src/styles/cabinet.css`, `buildTitle` em `src/ui/arcadeMenu.ts`). As outras telas usam o visual R309 (`src/styles/wangan.css`, `src/styles/cabinet.css`, `src/ui/arcadeMenu.ts`, `src/ui/credits.ts`).

Nos menus principais, mover a seleção dá uma **acelerada curta e leve de motor**, e confirmar dá uma acelerada um pouco mais cheia. São cinco cortes de menos de um segundo tirados das gravações CC0 de motor do jogo (V8 da AMG, Lamborghini, Ferrari 360, superesportivo), sorteados para não repetir o mesmo, um de cada vez (`development/assets/make-menu-revs.mjs` gera `dist/assets/audio/ui/ui-rev-*.mp3`). A pausa não usa esses sons.

A **pausa** (R331) segue a pausa dos jogos de corrida de console (só o tipo de layout; desenho e textos próprios): a corrida fica **congelada** atrás de uma **película preta**, sem o HUD, com PAUSE 一時停止 numa pílula vermelha, o **nome do circuito** grande, o nome em japonês, o percurso e o jogo embaixo, e **quatro botões grandes lado a lado** no meio (RESUME RACE, RESTART RACE, OPTIONS, QUIT RACE, cada um com o ícone, o nome e a legenda em japonês; o escolhido em vermelho). Embaixo, uma linha de ajuda e os **dados da corrida até agora**: CARRO, TEMPO DE PROVA, PERCURSO (km feitos / total), RIVAL e DIFERENÇA num duelo ou TEMPO RESTANTE e PONTOS no TIME ATTACK, e MELHOR DRIFT. **OPTIONS** é uma tela de configurações de console: os cinco grupos viram **abas** no alto (Q/E, LB/RB ou clique, com a legenda japonesa da aba embaixo) e cada grupo é uma **grade de cartões escuros** (4 colunas em 16:9, 3 em 4:3) com o ícone, o título, a legenda em japonês, uma descrição curta e o valor atual numa pílula amarela. ENTER abre o cartão: as escolhas aparecem num cartão por cima (as setas mudam ao vivo, a barra de volume tem dez células; ENTER ou ESC fecha); um cartão de tecla ou de botão espera a nova tecla ali mesmo (PRESSIONE UMA TECLA…); RESTAURAR PADRÃO age na hora. ESC fecha o cartão, depois volta das abas para os botões e, nos botões, volta à corrida. Teclado, controle e mouse em tudo (inclusive as teclas da pílula de rodapé). Uma aba longa num 4:3 rola com o cursor e esmaece embaixo. O **resultado** mantém a paleta quente (laranja, carvão e dourado), com o painel de mangá esmaecido atrás das placas de carvão. (`src/ui/pauseMenu.ts`, `src/styles/wangan.css`, `.pz-`; os dados vêm de `pauseInfo()` em `src/main.ts`.)

**Pausa e OPTIONS (R301):** os dois seguem a organização dos jogos de corrida clássicos de PS2 (só a organização; desenho e textos são próprios). A pausa é curta: **RESUME RACE**, **RESTART RACE**, **OPTIONS** e **QUIT RACE**. OPTIONS abre seis grupos (DEVELOPER desde o R344), cada um com a legenda em japonês (no menu principal, em placas que terminam em VOLTAR; na pausa, desde o R331, em abas com grade de cartões):

| Grupo | O que tem |
| --- | --- |
| **GAME SETTINGS** (ゲーム設定) | FARÓIS, STYLISH RANK NA TELA, MEDIDOR |
| **CAMERA** (カメラ設定) | **CAR CAMERA** (só na pausa: vale para a corrida em andamento), CÂMERA DE DRIFT, INCLINAÇÃO NAS CURVAS |
| **CONTROLLER** (操作設定) | Na pausa: preset de teclado, as nove teclas, os botões de marcha do controle, VIBRAÇÃO e RESTAURAR PADRÃO. No menu principal: os botões de marcha e VIBRAÇÃO |
| **SOUND** (サウンド設定) | SOM, RÁDIO EUROBEAT, MÚSICA, CARROS, EFEITOS |
| **DISPLAY** (画面設定) | GRÁFICOS (também no título, como GRAPHICS, desde o R351), TELA CHEIA |
| **DEVELOPER** (開発者設定) | MEDIDOR DE DESEMPENHO, POSIÇÃO DO MEDIDOR (R344, veja abaixo) |

- **DEVELOPER (R344):** o **medidor de desempenho**, como os overlays dos jogos de PC.
  - **MEDIDOR DE DESEMPENHO:** DESLIGADO (o padrão), **FPS** (só a taxa de quadros), **FPS + MS** (com o tempo de quadro e o 1% low) ou **COMPLETO**. O completo mostra também:
    - o gráfico dos últimos 120 quadros (verde até 60 FPS, amarelo entre 30 e 60, vermelho abaixo de 30, com as linhas de 16,7 e 33,3 ms);
    - a CPU (o JS do jogo por quadro, médio e máximo);
    - a GPU (draw calls, triângulos e programas);
    - a memória (heap do JS, texturas e geometrias);
    - a resolução do drawing buffer com a escala;
    - a qualidade com o passo do governador.

    No título, onde o 3D não é desenhado (R342), a linha da GPU diz isso.
  - **POSIÇÃO DO MEDIDOR:** um dos quatro cantos (o padrão é o de cima à esquerda, onde na corrida ele cobre só o nome do trecho).
  - **Onde aparece:** por cima da corrida, da pausa e dos menus, numa caixa escura em fonte monoespaçada, com o FPS grande na cor de como ele se segura. Ele não pega o mouse.
  - **Custo:** a cada quadro o medidor só guarda o intervalo e o JS do quadro. O texto e o gráfico mudam 4 vezes por segundo, a 0,43 ms cada (nota `.docs/technical/perf-overlay-cheap.md`).
  - **Salvo** em `rosso-dev-perf` e `rosso-dev-perf-corner`, igual no menu principal e na pausa.
- **Ícones:** cada placa, VOLTAR incluído, tem um **ícone de traço próprio à esquerda** do texto, o mesmo nos dois menus (âmbar, e escuro na placa selecionada).
- **Navegação:** no menu principal, ENTER (ou clique) abre um nível e ESC, B ou VOLTAR volta um, com o cursor na placa de onde saiu; ESC nas OPTIONS do menu principal volta à MODE SELECT. Na pausa (R331): ←/→ nos botões, as setas na grade, Q/E ou LB/RB nas abas, ENTER abre, ESC volta (cartão → abas → botões → corrida).
- **Onde você está:** no menu principal, o título no alto mostra o nível (OPTIONS, CAMERA…) com a legenda em japonês. Na pausa, a aba acesa e a legenda dela mostram o grupo.
- **Pausa:** desde o R331 os valores mudam no cartão aberto, com um tique por mudança; a descrição de cada opção fica no próprio cartão (três linhas; o texto inteiro no cartão aberto), e escolher uma ação pisca o botão ou o cartão antes de agir.
- **Sons:** **SOM** liga ou desliga tudo; **MÚSICA**, **CARROS** (motor, pneus, batidas e vento juntos) e **EFEITOS** (o que aparece na tela: chamadas de drift, GO!, fanfarras, vozes, bipes e mensagens do rival) têm cada um uma barra de dez passos (■■■■■■■■□□). Subir a música religa a rádio se ela estava desligada. Tudo fica salvo em `rosso-volumes`.
- **Nada sumiu e nenhum valor salvo mudou:** as chaves `rosso-*` são as mesmas. A pausa ganhou RÁDIO EUROBEAT e o menu principal ganhou CÂMERA DE DRIFT, que antes ficavam só num dos dois. Nomes, legendas, ícones e a ordem ficam em `src/ui/menuOptions.ts`.

O **resultado** abre com a faixa **GOAL!** (ou TIME UP) batendo na tela; depois entram o placar total em dourado (NEW RECORD piscando quando é o caso), as estatísticas uma a uma (a primeira, de largura inteira, é **DRIFT POINTS** desde o R349, explicada abaixo), o **selo do rank** carimbado num hexágono na cor do rank, o stylish rank e a classe da licença; por fim a barra **CONTINUE?** com 20 s no cronômetro dourado: CONTINUE (mesmo percurso, 1 crédito), COURSE SELECT e MENU.

**DRIFT POINTS (R349):** a primeira placa do resultado, atravessando as duas colunas, soma **só os drifts confirmados**: os pontos de cada drift que terminou em DRIFT CONFIRMADO (25 pontos ou mais). O drift perdido numa batida, cujo combo some, não entra. Ao lado vem quantos foram (por exemplo, 1.917 PTS · 2 DRIFTS). O número sobe junto com o placar total. A ficha do duelo traz a mesma soma, na linha **PONTOS DE DRIFT**, antes de MELHOR DRIFT (`driftPoints` em `src/game.ts`, contado em `bankDrift`; `src/ui/resultScreen.ts`, `src/ui/battleResult.ts`).

As telas de sele??o t?m um cron?metro. Quando ele zera, a escolha atual ? confirmada. Confirmar o carro abre a personaliza??o.

Na tela de **montadora**, cada placa mostra o logotipo (ou o nome em letreiro), o país e as miniaturas dos carros. A **seleção de carro** é uma garagem: abas de montadora no alto (**Q/E** ou **LB/RB**), ficha do carro à esquerda (nota geral, barras de velocidade, aceleração, controle e drift, velocidade final, giro de troca e comprimento), o carro **girando no piso da garagem** ao centro, com as divisas ≪ ≫ dos lados, a cor à direita e, embaixo, a fileira de cartões de todos os carros. **← →** trocam o carro (passando de uma montadora para a seguinte) e **↑ ↓** trocam a **cor** (cor de fábrica e doze cores; os carros com pintura na textura, como o 911 e o táxi, mantêm a original). A cor é uma **barra empilhada na vertical**: chips inclinados um embaixo do outro, com BODY COLOR · カラー escrito de lado. O chip escolhido fica maior, saltado e contornado. Cabem sete de cada vez; a pilha rola acompanhando a escolha, e as setas **▲ / ▼** aparecem (e funcionam com o mouse) quando há mais cores para cima ou para baixo. A cor escolhida fica salva para cada carro. O modelo detalhado só é baixado quando o carro é escolhido; até lá aparece a versão leve. Em todos os carros as rodas giram pela distância percorrida e as dianteiras esterçam com o volante, também nos rivais e no trânsito.

### Brilho laminado na seleção

Nos menus principais, o item selecionado recebe um **brilho rápido e laminado**, como nos menus das máquinas japonesas de corrida: uma lâmina de luz atravessa o item em cerca de 0,4 s, com um núcleo branco, uma borda levemente iridescente e um segundo filete atrás, e depois descansa. O efeito volta a cada 2,4 s e recomeça toda vez que outro item é selecionado. Vale para:
- os cartões dos carrosséis (modo, circuito, percurso, montadora e a faixa de carros);
- as linhas de opções e do setup;
- as placas;
- o botão START;
- as abas.

Ele usa mistura *screen*, então o texto continua legível (`cab-laminate` em `src/styles/cabinet.css`).

### Capa de revista e onomatopeias

Ao cruzar a chegada, o jogo **congela o quadro exato** em que você deixou o carro (ângulo do drift, fumaça, lanternas e faróis, sem pose encenada) e o fotografa de um **ângulo sorteado** a cada corrida (de frente, de lado, de três quartos, rente ao chão ou do alto, nunca bem de trás), com o obturador soando. Com a foto, monta uma **capa de revista** antes do resultado: a japonesa **峠王 TOUGE-OH** ou a americana **STREET ANGLE**, ambas inventadas para o jogo. O nome da revista aparece sempre inteiro, numa linha só: se a fonte carregar tarde ou for substituída por uma mais larga, o título diminui até caber na capa. A manchete é sorteada de acordo com a classe do resultado (S a D), e a capa traz pontos, metros em drift, combo e stylish rank. Enter, A ou ✕ (ou 8 segundos) levam ao resultado. Se o tempo acaba antes da chegada, o jogo vai direto ao resultado.

As letras de **VRUMM**, **SKRRR** e outros sons de carro nascem no pneu traseiro, crescem em um arco e tremem. As cores e as palavras mudam conforme a entrada de drift, a troca de lado, a marcha, a batida ou a raspada.

## Percursos

> **Histórico.** Esta parte descreve percursos e pistas da época do Rosso Coast, fora do jogo atual. O código e os arquivos delas saíram do repositório no R423; o último commit que os tem é `3078b79`.

Todo percurso atravessa o circuito inteiro. O que muda é o **trânsito**: quantos carros, em que sentido e a que velocidade. Muda também o relógio. Os tempos abaixo são os da costa; a serra e Miami ajustam o relógio ao tamanho dos trechos. A **serra é uma rota só de drift: não tem trânsito em nenhum percurso**, e os desafios de trânsito não aparecem nela.

| | Percurso | Nível | Trânsito | Sentido | Tempo inicial · por checkpoint |
| --- | --- | --- | --- | --- | --- |
| F | STRADA LIBERA | Treino livre · 練習 | **Nenhum** | — | 120 s · +90 s |
| A | DOMENICA | Iniciante · 初級 | Leve (12 carros) | Mão única | 100 s · +75 s |
| B | ORA DI PUNTA | Intermediário · 中級 | Pesado (26) | Mão única | 98 s · +72 s |
| C | DOPPIO SENSO | Avançado · 上級 | Médio (28) | **Mão dupla** | 98 s · +72 s |
| D | CONTROMANO | Expert · 超級 | Intenso (36), contramão mais rápida | **Mão dupla** | 96 s · +70 s |

No **STRADA LIBERA** a pista fica vazia: serve para treinar o traçado e os drifts, e os desafios de trânsito não aparecem. Nos percursos de **mão dupla**, as faixas da esquerda vêm de frente (faixa central amarela dupla na pista, faróis acesos à noite). Passar raspando num carro que vem de frente vale **HEAD-ON DODGE**, e andar na contramão acima de 150 km/h rende **WRONG WAY** a cada 3 segundos. Uma batida de frente custa caro.

## Circuitos

| Circuito | Extensão | Pista | Cenário |
| --- | --- | --- | --- |
| **C1 INNER** · 都心環状線・内回り | 13,64 km, 5 setores | Point-to-Point, 2 faixas de sentido único | Anel interno de Tóquio, com largada e chegada em Shiba-kōen, viadutos sobre o Nihonbashi e túneis sob Chiyoda. [Traçado e fontes](docs/c1-inner.md) |
| **KASUMI EXPRESSWAY** · 霞線 | 11,64 km, 4 setores | Time Attack, OutRun e Point-to-Point, 3 faixas de sentido único | Expressa fictícia de Tóquio, com torres no bairro comercial, túneis, cruzamentos em desnível e pátio de cargas. [Cenário e assets](docs/environment-assets.md#kasumi-expressway) |
| **AONAMI CROSSWAY** · 青波連絡線 | 16,54 km, 5 setores | Point-to-Point, 3 faixas de sentido único | Via portuária fictícia que passa do cais a túneis abaixo do nível do mar e cruza por cima do próprio traçado. Barreiras digitais sinalizam as curvas, rampas e junções. [Cenário e assets](docs/environment-assets.md#aonami-crossway) |
| **WANGAN WEST** · 湾岸線・西行き | 22,94 km, 5 setores | Point-to-Point, 3 faixas de sentido único | De Oi a Daikoku pela baía de Tóquio, passando pelos túneis de Haneda e pela ponte estaiada Tsurumi Tsubasa. |
| **YOKOHANE DOWN** · 横羽線・下り | 16,03 km, 5 setores | Point-to-Point, 2 faixas de sentido único | De Heiwajima a Namamugi, pelo túnel de Haneda, o pedágio de Daishi e as zonas industriais de Kawasaki. |
| **HANSHIN OSAKA** · 阪神高速・環状線 | 7,37 km, 5 setores | Point-to-Point, 2 faixas de sentido único | Trecho aberto do anel de Osaka, de Utsubo a Minatomachi pelas curvas de Nakanoshima e o elevado de Honmachi. |
| **COSTA ROSSA** · コスタ・ロッサ | 17,5 km, 5 trechos | 4 faixas, 16 m | Costa italiana: mar, ilhas, palmeiras e falésias. Ciprestes, vilas mediterrâneas, vilarejos de sobrados coloridos com janelas acesas, muro de pedra seca, barcos ancorados nas baías e mirantes. |
| **TSUKIMI TOUGE** · 月見峠ダウンヒル | 8 km, 4 trechos, 324 m de descida | 2 faixas, 11 m, faixa dupla amarela | Serra japonesa, um visual por trecho: concreto projetado e susuki no cume, grade de concreto (crib) nos cortes altos dos grampos, floresta de bétulas brancas com tela contra pedras, muro de pedra baixo e taboas no lago. Espelhos de curva, refletores, postes de neve, holofotes nos grampos, marcas de pneu, placas de velocidade e de animais, santuários com bordos, estacionamento e marco do passo no cume, cedros no alto, samambaias nas bordas, píer com barcos, vila de janelas acesas e uma pequena estação de trem no lago antes da chegada. Sequência de cinco grampos numerados no trecho 2. |
| **HANAFUBUKI TOUGE** · 花吹雪峠ダウンヒル | 12,9 km, 4 trechos longos (3 a 3,4 km), 616 m de descida | 4 faixas (2 por sentido), 14,4 m, faixa dupla amarela, **muito acidentada** | Descida de montanha entre cerejeiras em flor, com **pétalas caindo das copas** e espalhadas no asfalto, que **voam com a passagem dos carros**. Cumeeira com cerejeiras e linha de lanternas de papel vermelhas, cinco grampos em ziguezague entre paredões de rocha, o túnel de cerejeiras iluminadas do Yozakura e o vale com o pagode, a vila e o rio. |
| **KUROTAKE DOWNHILL** · 黒竹峠ダウンヒル | 19 km, 5 trechos de 3,8 km, 840 m de descida | 2 faixas, 13,2 m de asfalto, faixa dupla amarela, sem trânsito | Descida entre cedros, samambaias e cortes de rocha com musgo. Curvas em S de raio médio permitem ligar drifts entre as duas sequências de grampos. A ravina tem neblina mais densa, drenagem à beira da estrada e um dos dois túneis. Disponível nos modos regulares, fora do Taxi Rush. |
| **PASSO VALBRUME** · ヴァルブリュム峠 | 12 km, 4 trechos de 3 km | 3 faixas, 12,4 m de pista coberta por neve compactada, sem trânsito | Passagem alpina procedural com aurora boreal à noite. A estrada passa pela represa, por quatro grampos entre coníferas, pela crista com galeria e túnel e pela vila de chalés. Time Attack, Outrun e Point-to-Point, inclusive com quatro carros. |
| **SHIOSAI SKYWAY** · 潮騒スカイウェイ | 13 km, 4 trechos longos (3,1 a 3,4 km), **11 laços circulares** | 4 faixas, 14,4 m, **pontes a 25–50 m sobre o mar** | Pontes japonesas altas sobre o mar (R287). Viadutos sobre pilares, dois vãos pênseis e dois estaiados com torres iluminadas, laços circulares e grampos para drift, duas ilhas atravessadas por túneis e, ao redor, barcos de pesca acesos, ilhotas, as luzes da costa e uma ponte ao longe no horizonte. |
| **MIDNIGHT MIAMI** · ミッドナイト・マイアミ | 15 km, 5 trechos | 4 faixas, 16 m | Ocean Drive com hotéis art déco e néon, a ponte MacArthur, os arranha-céus de Brickell, a ponte Rickenbacker e Key Biscayne. |
| **NEON HIGHWAY** · ネオン・ハイウェイ | 11 km, 5 trechos, **só reta** | 6 faixas, 24 m | Arrancada numa highway de seis faixas na cidade de Akari: arranha-céus acesos, outdoors, passarelas, a ponte estaiada do porto, o elevado de neon e a passagem subterrânea. |
| **INFINITA UNDERGROUND EXPRESSWAY** · 無限地下高速 | 13,8 km, 4 trechos longos (3,4 a 3,5 km), **um túnel de 13,4 km** | 3 faixas de mão única, 12 m | Via expressa subterrânea sob Akari City (R305): retas longas sob as luzes de sódio, um S curto e acidentado por trecho, mergulhos sob o rio e o canal, quatro níveis de trânsito. |
| **GHOST LINE** · ゴースト・ライン | 13,1 km, 4 trechos longos (3,2 a 3,3 km), **quase reta e plana** | 4 faixas, 16,4 m, **o chão é ferrovia** (uma via por faixa, R358) e **vagões parados na pista** | Avenida de uma cidade americana inventada (Brickport) sob uma **linha de trem elevada estilo Nova York** (R357): prédios de tijolo com escadas de incêndio, lojas e caixas d'água, trens passando no elevado, o pátio de cargas com vagões e passagens de nível e a **estação abandonada** da Vesper Street, com vagões no caminho. |

Trechos da serra: Tsukimi Summit, Hairpin Alley, Shirakaba Forest e Mizuumi Finish. A serra não tem trânsito em nenhum percurso, então os cinco percursos são **descidas próprias**, cada uma com seu relógio: **MOONLIGHT PRACTICE** (月夜の練習走行, treino com tempo folgado), **FIRST DESCENT** (はじめての下り, iniciante), **TOUGE ATTACK** (峠アタック, intermediário), **NIGHT DOWNHILL** (夜のダウンヒル, avançado) e **GENKAI DOWNHILL** (限界ダウンヒル, no limite). O tempo inicial cai de 98 s para 69 s e o bônus por checkpoint de 86 s para 58 s. No menu, a linha SENTIDO mostra DESCIDA e o trânsito, ZERO.

Na serra:
- **Tsukimi Summit:** paredes de concreto projetado com drenos, susuki na beira, placa de 40 km/h, estacionamento com vagas, máquina de bebidas e o marco de madeira 月見峠 (altitude 1.032 m).
- **Hairpin Alley:** cortes altos com grade de concreto e musgo, placa azul ヘアピン numerada de 1/5 a 5/5 antes de cada grampo, espelho de curva convexo e holofote em cada curva fechada, e marcas de pneu de quem já desceu de lado.
- **Shirakaba Forest:** bétulas brancas (com a casca clareada na carga), tela contra queda de pedras sobre a rocha e placas de veado.
- **Mizuumi Finish:** muro de pedra baixo, bordos de outono, vila na encosta com janelas acesas, uma pequena estação de trem com as placas verdes acesas na beira do lago (depois do túnel Kohan), taboas e capim na margem, e um píer com barcos no lago antes da chegada.
- **Refinamento (R281):**
  - cedros altos entre os pinheiros no cume e nos grampos;
  - samambaias nas bordas e no alto dos cortes dos trechos de baixo;
  - nada reage à passagem dos carros: as pétalas no ar, as pétalas levantadas do asfalto e as cerejeiras continuam exclusivas da Hanafubuki.
- **Ao longo da descida:** postes de neve com seta no lado do vale, sarjeta, placas de pedras e santuários com torii, lanternas e bordos.

### Hanafubuki Touge (descida das cerejeiras)

Uma pista nova e completa (R268): uma descida de montanha **do cume ao vale**, 12,9 km em quatro trechos longos (3,0, 3,3, 3,2 e 3,4 km, para encadear drifts, R276) com checkpoint entre eles, em `src/circuits.ts` (traçado e relevo) e `src/world/sakura.ts` (cenário). As curvas seguem o **ritmo** de um mapa de descida de serra dado como referência, mas o traçado, os nomes e os lugares são **originais**: nenhum nome, lugar ou loja de outras obras.

- **Pista larga (R275):** quatro faixas, duas em cada sentido (14,4 m de asfalto), com espaço para **dois carros lado a lado** em qualquer sentido e já pronta para uma versão com trânsito.
- **Relevo acidentado:** 616 m de descida, rampas de até 14%, 27 lombadas e quedas, 18 cristas cegas e trechos em que a estrada **volta a subir** um pouco. As ondulações curtas do asfalto se somam à inclinação média de cada trecho (suave na cumeeira, forte nos grampos, média no laço, forte na última encosta).
- **Kasumi Ridge** (霞の尾根): curvas em S pela cumeeira, barrancos com cerejeiras e uma **linha de lanternas de papel vermelhas** desde a largada, com torii e lanternas de pedra no terraço da largada e um santuário na beira; termina num grampo (raio de 54 m) que vira a travessia da encosta.
- **Tsuzura Switchbacks** (つづら折り): **cinco grampos em ziguezague** (raio de 46 a 50 m) descendo a encosta, entre paredões de rocha escura e irregular com pedras soltas no pé. Em cada grampo há placa de aviso, a placa azul numerada de 1/5 a 5/5, holofote e marcas de pneu de quem desceu de lado. Depois vêm curvas de alta e o **Kasumi Tunnel**.
- **Yozakura Sweep** (夜桜スイープ): o laço longo, a sequência ondulada e o **grampo duplo**. As cerejeiras se fecham dos dois lados, com as copas sobre a pista, cada uma **iluminada de baixo**, e lanternas nos dois lados. Há pétalas espalhadas por todo o asfalto.
- **Hanami Valley** (花見谷ゴール): a última encosta, o laço no pé da montanha e o **Sakurazaka Tunnel**. O **pagode** fica num terraço próprio no vale, cercado de lanternas, e há a vila na encosta, o rio com juncos e as luzes da cidade ao longe. Chega-se à GOAL.
- **Árvores variadas (R273):** seis formatos de cerejeira misturados nas fileiras, **cerejeiras-choronas** (shidarezakura, com fios de flor pendentes quase até o chão) no terraço da largada, dos dois lados de cada santuário, em volta do pagode e de vez em quando na cumeeira e no vale, **bordos japoneses vermelhos** entre as cerejeiras e os pinheiros, e **cedros altos** com os pinheiros nos grampos e no alto da encosta.
- **Pétalas no ar:** uma nuvem de pétalas em volta da câmera cai devagar com a brisa, balançando e girando (`src/render/petals.ts`). Elas ficam no mundo, então o carro passa por elas e, em velocidade, elas passam rápido. À noite brilham mais onde **o farol pega**. A nuvem fica mais rala onde há poucas cerejeiras (nos grampos, entre os pinheiros). Somem dentro dos túneis e aparecem também no menu (seleção de carro, RIVAL SELECT) quando este circuito está escolhido.
- **Pétalas caindo das copas (R273):** cada cerejeira perto da câmera solta algumas pétalas por segundo de algum ponto da copa, mais nas rajadas de vento. Elas descem esvoaçando com a brisa e ficam um instante onde caem, no asfalto ou ao pé da árvore (`src/render/petalShed.ts`).
- **Pétalas no chão que reagem aos carros (R274):** em alguns trechos o asfalto fica coberto de pétalas: o Yozakura inteiro, faixas de 60 a 150 m na cumeeira e no vale, algumas ralas nos grampos e nenhuma nos túneis. Quando um carro passa por cima, ele as **levanta conforme a velocidade**: quanto mais rápido, mais alto, mais longe e mais para os lados elas voam, e mais ainda no drift. Elas seguem o vácuo do carro por um instante, giram, descem esvoaçando e voltam a pousar, prontas para o próximo carro. Vale para o seu carro e para o rival (`src/render/petalCarpet.ts`). Na beira da pista e no acostamento continuam as faixas de pétalas caídas, mais finas nos grampos.
- **Montanha:** a mesma técnica da Tsukimi (um cone de montanha sob cada ponto da estrada), com **bosques de cerejeira em manchas cor-de-rosa** nas encostas, pinheiros escuros, rocha nua e um lago no vale.
- **Percursos** (sem trânsito, como na outra serra): **PETAL PRACTICE** (花びらの練習走行), **FIRST BLOSSOM** (はじめての桜), **SAKURA ATTACK** (桜アタック), **YOZAKURA DOWNHILL** (夜桜ダウンヒル) e **HANAFUBUKI LIMIT** (花吹雪リミット). O tempo inicial cai de 143 s para 100 s e o bônus de 131 s para 88 s. Os relógios foram calibrados por uma volta de envelope de velocidade (cerca de 311 s; trechos de 77, 90, 74 e 71 s), com folgas de 1,7× no mais fácil a 1,17× no mais difícil.
- **Assets baixados** (R269/R273): quatro variações da “Twisted Tree” e duas da “Tree” de Quaternius (CC0), convertidas em cerejeiras; o “Willow” (CC0), refeito como cerejeira-chorona (miolo rosa e fios de flor desenhados para o jogo); dois dos “Maple Trees” (CC0), em bordos vermelhos; o “Pine” (CC0), como cedro; a lanterna de papel “red lantern” de Sophie Kim e o “Pagoda” de Poly by Google (CC BY 3.0). A conversão está em [docs/credits.md](docs/credits.md). Cerejeiras inclinadas ficam presas pelo **tronco** (`modelAnchors` do tema), não pelo meio da copa.

### Shiosai Skyway (pontes sobre o mar)

Pista nova gerada pelo gerador de traçados (R287), com o estilo novo **bridge**: `npm run track -- --style=bridge --seed=10 --name=shiosai`. O traçado está em `src/circuits.ts` (peças, relevo e relógios exatamente como o gerador escreveu) e o cenário em `src/world/shiosai.ts`. Os nomes e lugares são **originais**.

- **Tamanho:** 13 km em quatro trechos longos, com checkpoint entre eles: Shiokaze Viaduct (潮風高架橋, 3,3 km), Kamome Loops (かもめループ, 3,1 km), Tsukinami Ohashi (月波大橋, 3,2 km) e Isaribi Bay (漁火湾, 3,4 km). É mais ou menos o tamanho da Hanafubuki (12,9 km).
- **Feita para drift:**
  - **onze laços circulares**: a pista abre para o outro lado e então contorna um círculo de raio constante (57 a 65 m) por 200 a 230 graus, antes de voltar. É como uma rotatória que obriga a segurar o drift do começo ao fim;
  - seis grampos e curvas em S fechadas entre eles. Mais de um terço da pista é curva com raio menor que 120 m;
  - nos laços, a faixa de LED da lateral da ponte fica verde-água, e antes de cada laço há uma placa amarela ループ LOOP e uma de 40 km/h.
- **Pontes altas:**
  - o tabuleiro fica a cerca de 30 m do mar, sobre pilares de coluna única a cada 40 m, com mureta de concreto, corrimão e guard-rail. Assim o mar fica sempre à vista;
  - quatro **grandes vãos**: o SHIOSAI OHASHI (潮騒大橋, pênsil, torres de 62 m), o KAMOME OHASHI (かもめ大橋, estaiado), o TSUKINAMI OHASHI (月波大橋, pênsil, 68 m) e o ISARIBI OHASHI (漁火大橋, estaiado);
  - nos vãos, a pista sobe até 50 m. As torres ficam acesas, com cabos iluminados, luzes peroladas e luzes vermelhas de aviação piscando. Cada ponte tem a placa com o nome antes de entrar;
  - há três pórticos verdes de sinalização de via expressa;
  - a pista desce para as **duas ilhas**, Hotaru-jima e Uomi, atravessadas pelo HOTARU-JIMA TUNNEL (蛍島トンネル) e pelo UOMI TUNNEL (魚見トンネル). Nas ilhas há pinheiros, rochas, uma vila de pescadores de janelas acesas com píer e barcos, um torii na água rasa e um farol com dois fachos girando.
- **A vista:**
  - luzes de navegação verdes piscando no meio de cada laço;
  - barcos de pesca com lâmpadas fortes (isaribi) e o brilho delas na água;
  - ilhotas de pedra e a costa à direita, com montanhas escuras, as luzes das cidades e um porto;
  - uma ponte pênsil iluminada no horizonte, ao norte.
- **Sem trânsito e sem pétalas:** os cinco percursos são **SEA BREEZE PRACTICE** (潮風の練習走行), **FIRST CROSSING** (はじめての渡橋), **LOOP ATTACK** (ループアタック), **MIDNIGHT SPANS** (真夜中の大橋) e **GENKAI SKYWAY** (限界スカイウェイ). O tempo inicial cai de 177 s para 124 s e o bônus de 158 s para 106 s. São os relógios sugeridos pelo gerador, com as margens da Hanafubuki. Pétalas e cerejeiras continuam exclusivas da Hanafubuki.
- **Rivais:** no OUTRUN e no POINT-TO-POINT os rivais entram de lado nos laços. Numa volta completa da IA, os dois rivais de teste levaram 327 s e passaram 64% do tempo em drift, sem bater na mureta.

Trechos de Miami: Ocean Drive, MacArthur Causeway, Brickell Skyline, Rickenbacker Bridge e Key Biscayne. Na descida, a gravidade acelera o carro; freie antes dos grampos e contorne de lado.

Cada circuito tem **dois túneis** (`src/world/tunnels.ts`), menos a Infinita Underground, que é **um túnel só** do começo ao fim, e a Ghost Line, cuja única parte coberta é o galpão da estação abandonada da Vesper Street (desenhado pelo tema `src/world/ghostline.ts`): na costa, a Galleria San Rocco (trecho 2) e a Galleria del Capo (trecho 4); na serra, o Shirakaba Tunnel e o Kohan Tunnel; na descida das cerejeiras, o Kasumi Tunnel e o Sakurazaka Tunnel; na Shiosai, os túneis das ilhas Hotaru-jima e Uomi; em Miami, o Bayfront Tunnel e o Brickell Underpass; na Neon Highway, o Canyon Cover (entre as torres de vidro) e o Akari Underpass; na Infinita Underground, o INFINITA TUNNEL (無限トンネル, 13,4 km, desenhado pelo tema `src/world/underground.ts`).

**Nada de árvore ou objeto na pista:** o cenário é posicionado com a distância exata até o eixo de toda a estrada (`src/world/clearance.ts`). Na serra, os pinheiros respeitam a largura da pista mais a copa e uma folga, e nenhum fica sobre outro trecho da estrada (nas curvas fechadas e nos grampos) nem perto das bocas e do interior dos túneis; em todos os circuitos, os modelos de cenário cuja base alcançaria o asfalto de qualquer trecho são descartados. Era o caso do trecho da Shirakaba Forest perto do Shirakaba Tunnel, onde uma árvore ficava no caminho e escondia a entrada.

### Neon Highway (arrancada)

Um circuito **puramente em linha reta**, focado em aceleração e câmbio: 11 km em 5 trechos (Akari Gate, Glass Canyon, Harbor Span, Neon Elevated e Final Mile), sem uma curva. A largada é na praça de pedágio (a cobertura AKARI GATE), e a pista corre entre torres com janelas acesas, faixas de LED e outdoors inventados (AKARI MOTORS, NIGHT LINE FM, TURBO SODA, NEON CUP), sob passarelas iluminadas e pórticos de placas verdes, sobe a ponte estaiada do porto (pilares em H iluminados, cabos e o mar escuro com as luzes da cidade), segue no elevado entre paredes de neon e letreiros, mergulha no Akari Underpass e termina na reta final com torres de luz até a chegada. Os desafios são de velocidade e câmbio (velocidade máxima, troca perfeita, corrida limpa, ultrapassagens e near miss), sem desafios de drift.

Os cinco percursos são variações do trânsito:

| | Percurso | Trânsito | Sentido | Tempo inicial · por checkpoint |
| --- | --- | --- | --- | --- |
| F | OPEN ROAD | **Zero** | — | 60 s · +42 s |
| A | LATE NIGHT | Pouco | Mão única | 50 s · +36 s |
| B | WRONG WAY | Pouco | **Contramão**: todos os carros vêm de frente | 52 s · +37 s |
| C | RUSH HOUR | Muito | Mão única | 54 s · +38 s |
| D | WRONG WAY RUSH | Muito | **Contramão**: todos os carros vêm de frente | 56 s · +39 s |

**Luz da cidade:** a Neon Highway é mais iluminada que os outros circuitos à noite. A luz de milhares de janelas e letreiros enche a cena, não só as poças sob os postes:
- um preenchimento de luz urbana lilás no céu e no chão (hemisfério);
- fachadas mais claras e uma névoa de cidade mais acesa;
- **reflexos coloridos dos prédios e letreiros no asfalto**, nas bordas da pista e mais fracos nas faixas do meio, na cor dos neons de cada trecho (branco-azulado e âmbar das janelas no Glass Canyon);
- poças dos postes mais fortes.

As **janelas, letreiros, outdoors e faixas de LED** brilham sem estourar: as janelas variam de intensidade (algumas mais fortes, outras mais fracas) e os neons ficaram abaixo do ponto em que o bloom os transformava em manchas brancas. Os ajustes ficam em `HIGHWAY_LIGHT` (`src/world/highway.ts`), e a luz da cidade é aplicada pelo `cityLight` do tema; os outros circuitos não mudaram.

Em **Midnight Miami**, as janelas dos prédios de Brickell e dos hotéis art déco receberam o mesmo cuidado: brilham abaixo do limiar do bloom, cada uma com sua intensidade, e os letreiros de néon ficaram um pouco mais suaves. Antes, a parede de janelas de Brickell estourava em branco e chegava a apagar o painel de missão. Os valores ficam em `MIAMI_LIGHT` (`src/world/miami.ts`).

Na contramão, as seis faixas vêm na sua direção (sem faixa amarela no meio), passar raspando vale HEAD-ON DODGE e a skill WRONG WAY conta o tempo todo acima de 150 km/h; o desafio de ultrapassagem não aparece. A boca tem moldura de concreto e placa com o nome e a extensão; nas estradas de montanha, um morro cobre o túnel. Lá dentro: paredes de azulejo com uma faixa na cor do circuito, abóbada escura, **duas fileiras de luz de sódio a cada 4 m** que passam em sequência sobre o carro, poças de luz laranja na pista e nas paredes, olhos-de-gato âmbar, a luz da lua cortada e **reverberação** no motor e nos efeitos.

### Infinita Underground Expressway (túnel sem fim)

Pista nova (R305), gerada com o estilo novo **underground** do gerador de traçados: `npm run track -- --style=underground --seed=2 --name=underground`. O traçado e os percursos estão em `src/circuits.ts` e o cenário em `src/world/underground.ts`, todo desenhado em código (nenhum asset baixado). O foco é um **túnel que não acaba** e a sensação de velocidade, no clima de uma foto de túnel rodoviário de luz de sódio dada como referência. Os nomes e lugares são **originais**.

- **Tamanho:** 13,8 km em quatro trechos longos, com checkpoint entre eles: Sodium Portal (ナトリウム坑口, 3,5 km), Kawazoko Dive (川底ダイブ, 3,4 km), Unga Crossing (運河横断, 3,5 km) e Last Light (出口の光, 3,4 km). Três faixas de 3,6 m, todas no mesmo sentido.
- **Um túnel só:** o INFINITA TUNNEL vai de 200 m depois da largada até 180 m antes da chegada (13,42 km). A largada e a chegada ficam em **trincheiras abertas** entre muros de arrimo, com postes e as torres de Akari City por cima da borda, e a boca do túnel tem testa de concreto com a placa do nome e da extensão.
- **Retas longas, poucas curvas:**
  - cinco retas de 1,27 a 2,87 km no talo, e mais de 75% da pista quase reta;
  - em cada trecho, **um S curto e acidentado** (raios de 172 a 239 m, cerca de meio quilômetro) que afunda, dá um tranco para cima e afunda de novo, 2 a 2,5 m cada vez;
  - no meio do trecho 2 a pista **mergulha sob o rio** (9 m, no km 5,4) e no meio do trecho 3 **sob o canal** (8 m, no km 8,6). No ponto mais fundo, fica 23 m abaixo da rua, e a ficha do circuito mostra PROFUNDIDADE · ATÉ 23 M SOB A RUA.
- **Dentro do túnel:**
  - **as paredes:** painéis creme em faixas horizontais sobre um rodapé escuro, uma faixa luminosa ao longo de cada parede e uma passarela elevada atrás do meio-fio;
  - **o teto:** escuro, com cantos chanfrados e **duas fileiras de luminárias de sódio a cada 3 m**, que viram linhas em velocidade; há poças de luz na pista e reflexo nas paredes;
  - **os equipamentos:** pares de jato-ventiladores no teto a cada 200 m, saídas de emergência verdes a cada 150 m, nichos SOS vermelhos a cada 100 m e olhos-de-gato âmbar a cada 8 m.
- **A luz de cada trecho:**
  - **Sodium Portal:** o laranja clássico do sódio;
  - **Kawazoko Dive:** um laranja mais fundo e painéis mais escuros, no túnel antigo sob o rio;
  - **Unga Crossing:** luz branco-âmbar e painéis claros, no túnel novo sob o canal;
  - **Last Light:** sódio com a faixa vermelha, rumo à saída.
- **A névoa do túnel:** tem a cor de cada trecho, começa a 30 m e fecha tudo a 560 m. A luz do céu fica âmbar, e o túnel desenha só até onde a névoa deixa ver.
- **Velocidade:** dentro do túnel o blur radial ganha 30% (`TUNNEL_RUSH`) e as speed lines, 25% (`tunnelRush` do circuito). Isso se soma às luzes e paredes passando a 8,6 m do eixo.
- **Sem guard-rail:** o meio-fio da passarela é a parede que o carro raspa (7,6 m, a mesma da física), e a batida na lateral aparece como NA PAREDE. Os portões dos checkpoints ficam **pendurados no teto**, com a placa a 3,6 m do chão.
- **Céu próprio:** visto das trincheiras, o brilho âmbar da cidade sob nuvens baixas e uma lua baixa, um pouco diferente em cada trecho.

Os quatro percursos são os **níveis de trânsito**. Não há quinto percurso: uma escolha D salva vira C.

| | Percurso | Trânsito | Tempo inicial · por checkpoint |
| --- | --- | --- | --- |
| F | EMPTY TUBE (無人のチューブ) | **Zero** | 94 s · +80 s |
| A | LAST TRAIN GONE (終電のあと) | Pouco (10 carros), mão única | 80 s · +70 s |
| B | NIGHT FREIGHT (夜間物流) | Intermediário (20), mão única | 82 s · +71 s |
| C | GRIDLOCK RUSH (渋滞ラッシュ) | Muito (34), as três faixas cheias | 84 s · +72 s |

Os relógios foram conferidos com uma volta inteira da IA no Node (`development/tracks/clock.ts`):
- **Sem trânsito:** 204,5 s (58, 50, 48,5 e 48 s por trecho), sem bater na parede.
- **Com o trânsito de cada percurso:** 275, 314 e 313 s.
- **Os relógios dão:** 1,63, 1,42, 1,44 e 1,47 vezes a volta vazia. Na Neon Highway, com seis faixas, a mesma conta dá 1,49 a 1,34.

### Ghost Line (linha de trem elevada)

Pista nova (R357), gerada com o estilo novo **elevated** do gerador de traçados: `npm run track -- --style=elevated --seed=1 --name=ghostline`. O traçado, os percursos, os trilhos e os vagões estão em `src/circuits.ts`, os vagões como obstáculos em `src/obstacles.ts` e o cenário em `src/world/ghostline.ts`. É uma avenida de uma cidade americana à noite sob um elevado de aço, no espírito das linhas elevadas de Nova York e das retas de cidade de corrida de rua. Brickport, Vesper Street, as lojas e os anúncios são **inventados**.

- **Tamanho:** 13,1 km em quatro trechos longos, com checkpoint entre eles: Rivet Avenue (リベット・アベニュー, 3,3 km), Boxcar Yard (貨車ヤード, 3,3 km), Vesper St. Station (ヴェスパー駅跡, 3,2 km) e Last Stop (終点, 3,3 km). Quatro faixas de 4,1 m.
- **Reta e plana:** 87,9% da pista quase reta, cinco retas de 1,36 a 3,27 km, uma curva longa e suave por trecho para o drift (a mais fechada com raio de 323 m) e só 0,6 m de desnível do começo ao fim.
- **O elevado:**
  - viga de aço sobre pórticos a cada 15 m, com contraventamento em X, ao lado da avenida a 14,5 m do eixo;
  - cruza por cima da pista duas vezes (km 1,0–1,3 e km 10,5–10,8), com pórticos que passam por cima das faixas, e dá a volta por fora do galpão da estação;
  - **nove trens** de 4 a 6 vagões correm nos dois sentidos, com as janelas acesas, faróis na frente e lanternas atrás;
  - a última estação do elevado, LAST STOP, fica perto da chegada.
- **A cidade:**
  - prédios de tijolo de 3 a 7 andares (textura do ambientCG, tingida por prédio) com janelas de guilhotina, verga e peitoril de pedra, cornija e, no térreo, lojas acesas (luz quente, fria ou fluorescente) ou fechadas com porta de enrolar;
  - escadas de incêndio com plataformas, gradis e escadas entre os andares; caixas d'água nos telhados mais altos;
  - letreiros de néon (DELI, PIZZA, DINER, PAWN, HOTEL, BAR, LAUNDRY, BODEGA) e outdoors inventados nos telhados;
  - postes de sódio dos dois lados, a luz das lojas derramada no asfalto, gradil verde na calçada (o guard-rail da avenida) e os arranha-céus do centro no fim da avenida.
- **O pátio de cargas** (trecho 2, à esquerda): sete linhas sobre brita, filas de vagões de carga, tanques e metrô, torres de holofote, armazéns de tijolo e **três passagens de nível** que cruzam a avenida na diagonal, com a cruz RAILROAD CROSSING e as luzes vermelhas piscando alternadas.
- **A estação abandonada** (km 7,35 a 8,05): um galpão de tijolo que a pista atravessa, com:
  - plataformas dos dois lados, com a faixa amarela na borda (a face da plataforma é a parede que o carro raspa);
  - colunas de ferro, treliças em arco e o telhado com claraboia;
  - janelas em arco com vidros quebrados, placas VESPER ST., pichações, bancos e entulho;
  - lâmpadas fluorescentes que **piscam fora de compasso**, algumas apagadas, e uma névoa verde-acinzentada;
  - pórticos de sinal mortos na entrada e na saída, com uma luz vermelha ainda acesa.
- **Vagões na pista:** 24 vagões em 16 composições (`GHOSTLINE_WAGONS`): dois de carga na avenida (km 2,7), quatro no trilho de rua do pátio, quinze na entrada e dentro da estação e três no último trecho.
  - Cada composição ocupa **uma faixa**, nunca duas ao mesmo tempo (três sempre livres), com pelo menos 100 m entre uma e outra.
  - **São sólidos:** cada composição é uma caixa fixa na física (Rapier). A batida custa velocidade como a parede, aparece como NO VAGÃO e, no TIME ATTACK, tira 1 s (VAGÃO · −1s). Na ponta, de frente, o carro ainda gira e é empurrado para o lado.
  - **Os rivais desviam:** o planejador da IA vê os vagões como obstáculos parados.
  - **O trânsito desvia:** troca de faixa ou para antes do vagão, e nunca aparece dentro de um.
  - O respawn não devolve o carro numa faixa com vagão logo à frente.
- **O chão é ferrovia, não asfalto (R358):** a pista inteira, do começo ao fim e nas quatro faixas, é um leito de trem.
  - **Uma via por faixa:** dormentes de madeira escura sobre brita, com placas de apoio, pregos, manchas de óleo entre os trilhos e ferrugem junto deles. Faixas vizinhas têm dormentes diferentes.
  - **Os trilhos em 3D:** a alma enferrujada e o boleto de aço polido, 5,5 cm acima do chão. Os vagões parados ficam sobre eles, e os trilhos da passagem de nível cruzam as vias.
  - **Sem pintura:** nenhum tracejado, linha de borda ou linha amarela; são as vias que marcam as faixas.
  - **A física não muda:** o carro anda no mesmo chão plano de antes (a direção, a aderência e os relógios são os mesmos).
  - **A textura:** `dist/assets/environment/ghost_railbed.webp`, montada por `development/assets/make-railbed.mjs` a partir de duas fotos CC0 do ambientCG (a brita Rocks006 e a madeira Wood035), 4 mm por pixel.
- **Céu próprio:** nuvens baixas acesas de laranja pelo sódio e lua baixa à frente; no pátio, mais limpo e estrelado; na estação, a névoa verde das lâmpadas de mercúrio; no Last Stop, o teto mais claro e relâmpagos ao longe.
- **Assets:** três vagões do Sketchfab sob CC BY 4.0 (“Subway Car (R62A)”, de Subin; “Railroad Car”, de Alana G; “Graffiti Railway Tank”, de Yaroslav Dubovikov), baixados pelo Objaverse e otimizados por `development/models/optimize-props.mjs`, dois tijolos do ambientCG (CC0) e, no leito da ferrovia (R358), a brita Rocks006 e a madeira Wood035, também do ambientCG (CC0). Créditos e alterações em [docs/credits.md](docs/credits.md).

| | Percurso | Trânsito | Tempo inicial · por checkpoint |
| --- | --- | --- | --- |
| F | EMPTY LINE (無人の線路) | **Zero**, só os vagões | 115 s · +75 s |
| A | SUNDAY SERVICE (日曜ダイヤ) | Pouco (12 carros), mão única | 98 s · +63 s |
| B | RUSH HOUR LOCAL (ラッシュの各停) | Intermediário (26), mão única | 96 s · +62 s |
| C | CROSSTOWN (クロスタウン) | Muito (28), mão dupla | 96 s · +62 s |
| D | LAST TRAIN EXPRESS (終電急行) | Expert (36), mão dupla | 94 s · +60 s |

Os relógios foram conferidos com uma volta inteira da IA no Node (`development/tracks/clock.ts`):
- **Sem trânsito:** 183,4 s (50,1, 45,8, 43,5 e 44 s por trecho), sem encostar em nenhum vagão.
- **Os relógios dão:** 1,85, 1,57, 1,54, 1,54 e 1,49 vezes a volta vazia (na costa, 1,92 a 1,50).
- **Com o trânsito de cada percurso:** 198,8, 201,2, 257,7 e 330,9 s, que os relógios cobrem 1,44, 1,40, 1,09 e 0,83 vezes (na costa, 1,44, 1,44, 1,18 e 0,82).

### Costa Rossa

| Trecho | Distância | Paisagem |
| --- | --- | --- |
| 1 · Riviera Azzurra | 0–3,5 km | Costa de palmeiras |
| 2 · Passo del Sole | 3,5–7 km | Serra com pinheiros, até 60 m de altitude |
| 3 · Costa Dorata | 7–10,5 km | Costa dourada |
| 4 · Scogliera del Vento | 10,5–14 km | Estrada nas falésias, curvas mais fechadas |
| 5 · Capo Rosso | 14–17,5 km | Curvas longas e rápidas até a chegada no cabo |

**Cenário refinado (R281)**, só com modelos que já tinham sido baixados (créditos em [docs/credits.md](docs/credits.md)). O traçado, as faixas, os relógios, o trânsito e a dirigibilidade não mudaram.
- **Árvores:** ciprestes italianos em fila na beira, em pares nas vilas e em grupos nas colinas; palmeiras-rainha na orla.
- **Construções:** vilas mediterrâneas de telhado de terracota pelas colinas. Vilarejos (*borghi*) de sobrados coloridos sobem a encosta em terraços, de frente para a estrada. A cidade do Capo Rosso tem casas dos dois lados e uma fileira junto ao mar. À noite, a maioria das janelas acende.
- **Beira da estrada:** muro de pedra seca com falhas, arbustos e buganvílias no lado da terra, agaves na areia do lado do mar, e marcos de quilômetro brancos com topo vermelho.
- **Mar:** barcos de pesca ancorados em três baías, visíveis da estrada. Dois mirantes têm recuo asfaltado e uma fileira de barreiras de concreto na beira da falésia, e as falésias têm pedras pequenas que não tapam a vista.
- **Nada reativo:** nada reage à passagem dos carros. As pétalas e as cerejeiras são só da Hanafubuki.

**Condições de corrida.** As pistas são sempre secas. O Reino do Gelo corre à noite e os outros circuitos, de dia. A escolha do circuito leva à seleção do câmbio.

Cada desafio concluído vale **4 segundos** e pontos. Bater no trânsito desconta **2 segundos**, e no guard rail, **1 segundo**. Uma batida no guard rail solta, no estilo de *Burnout*, uma chuva de faíscas ao longo do trilho, pedaços da carroceria (na cor do carro), do plástico e do vidro quicando na pista, poeira, um clarão em estrela e um pulso de luz que ilumina o trilho e o carro, com tremor de câmera, um clarão na tela do lado da batida e, nas batidas fortes, um instante em câmera lenta. Raspar no trilho mantém um jato de faíscas e uma luz piscando no ponto de contato.

**Som do guard rail:** cada batida faz o trilho de aço ressoar (parciais metálicos inarmônicos, mais fortes quanto mais forte a batida), com um estalo e um baque grave, do lado do trilho atingido. Raspando, o rangido metálico vem do lado do trilho, junto com o chiado das faíscas e uma pancada a cada poste (de 5 em 5 m), cada vez mais rápida com a velocidade; um toque leve já soa como uma batidinha no aço.

### Velocidade, luz e som

- **Rastro das lanternas** (*tail light trails*, no espírito do NFS Most Wanted): as lanternas traseiras deixam riscos de luz vermelha **nas acelerações** (acelerador fundo e o carro ganhando velocidade, a partir de uns 60 km/h) e em velocidade muito alta (de 210 a 300 km/h). O visual é o de uma **foto de longa exposição**: em vez de faixas chapadas, cada lanterna deixa um risco fino com um núcleo quente vermelho-alaranjado e um halo suave, os dois com perfil gaussiano (claros no centro, sem borda), que afinam e se apagam aos poucos até a ponta, com bloom. O comprimento acompanha a velocidade (o caminho da lanterna em cerca de 0,11 s, até 5 m); com o **nitro** (a troca perfeita ou a largada perfeita) o risco fica mais longo (até 10 m) e mais forte. **No drift o rastro continua**, com cerca de 45% da intensidade, desenhando o arco da traseira (antes ele sumia, porque o drift não acelera). Segue o caminho real da lanterna, some suave ao tirar o pé, frear ou bater, e esmaece perto da lente para não cobrir a tela (`src/render/lightTrails.ts`).
- **Faróis de cada carro:** cada um dos 49 carros tem a posição dos seus faróis medida no próprio modelo (altura, largura e avanço), então o brilho nasce na lente e não flutua na frente do carro nem afunda na carroceria. Nos escamoteáveis vale o farol que o modelo mostra (o AE86 e o 180SX com os faróis levantados). À noite, os faróis acesos mostram **fachos de luz** saindo das lentes e uma **mancha de luz no asfalto** à frente, que acompanham a direção e a inclinação do carro; o rival tem os mesmos fachos (`src/carLights.ts`, `src/render/headBeams.ts`).
- **Sirenes das viaturas:** as sete viaturas acendem a barra de luz do teto, medida em cada modelo, em **vermelho e azul alternando**: giroflex girando nas barras dos anos 80 e sequência de flashes com estrobos brancos nas barras de cúpulas dos anos 90 e 2010. A Phoenix, que não tem barra, pisca os faróis de coluna. À noite cada luz ganha um halo, e o asfalto em volta do carro fica tingido da cor do momento. São só sprites, sem luzes novas, então não pesam (`CAR_SIRENS` em `src/carLights.ts`, `src/render/sirenLights.ts`).
- **Optical flow:** zebras e faixas curtas, refletores olho-de-gato a cada 10 m nos postes do guard rail (âmbar à esquerda, branco à direita, acesos à noite), postes de luz e as luzes dos túneis passando rente ao carro.
- **Tranco na troca de marcha** (*gear shift kick*), como nos Need for Speed mais arcade: a câmera dá um pequeno tranco a cada troca, para trás e para cima ao subir a marcha (maior na troca perfeita), para a frente ao reduzir, e assenta em menos de meio segundo.
- **Riscos no asfalto (R409):** o próprio chão ganha riscos ao comprido que crescem com a velocidade e são o efeito principal; o desfoque de tela e as linhas nas bordas ficaram mais leves, para não esconder a pista nem o HUD (`DECK_RUSH` em `src/procedural/orangeTrack/surface.ts`).
- **Lente de alta velocidade.** A partir de 270 km/h, a distorção em barril e o desfoque radial nas bordas aumentam juntos. O efeito já aparece a 300 km/h, chega ao máximo aos 340 km/h e diminui ao desacelerar. O centro da pista continua nítido, e a câmera de para-choque usa uma intensidade menor.
- **Linhas de velocidade no estilo anime:** agulhas brancas longas e finas entram pelas bordas da tela e afinam em direção ao ponto de fuga. Começam a 90 km/h e ficam cheias a 300 km/h; são mais densas nas laterais e no céu, raras sobre a pista, e deixam o centro e o carro livres. Muitas vêm em feixes de duas ou três, cintilam saindo para as bordas e aumentam no drift e um pouco no duas rodas (`src/render/speedLines.ts`).
- **Inclinação da câmera nas curvas** (*camera roll*): a câmera inclina alguns graus para dentro da curva, pela aceleração lateral e um pouco pelo volante; o HUD não inclina. A opção **INCLINAÇÃO NAS CURVAS** (Desligada, Leve, Forte) fica no grupo **CAMERA** das OPTIONS, no menu principal e na pausa.
- **Câmeras** (C ou Y): toda corrida, em qualquer modo, começa na **ALTA** (R399). A troca vale até o fim da prova; reiniciar volta à ALTA. Desde o R409 a ALTA segue o enquadramento medido na referência: carro com cerca de um terço da largura, na parte de baixo, horizonte um pouco acima do meio. No drift a câmera segue o caminho do carro, não o nariz, e inclina para dentro até uns 12°. O enquadramento antigo continua como **ALTA AFASTADA**. As outras: OUTRUN, **WANGAN** (a câmera principal das máquinas de rodovia: atrás e um pouco acima do carro, que fica centrado e inteiro no terço de baixo, FOV estreito de 52° a 64°, rígida, quase sem rolagem, com o horizonte alto e a pista à frente bem visível), MODELLISTA, ALTA, **CHASE W** (mais alta e afastada, pista aberta e carro pequeno), **CHASE FOV Y** (baixa e próxima, FOV de 74° a 96° com a velocidade, carro grande no terço inferior) e CAPÔ.
- **Efeitos sonoros:** vento proporcional à velocidade (gravação mais um sopro sintetizado com rajadas), **Doppler** ao passar pelos carros do trânsito (o ronco e o rolar dos pneus deles descem de tom na passagem), **assobio progressivo do turbo** (enche com atraso e esvazia ao aliviar), **turbo flutter** (o "tu-tu-tu" da descarga de pressão ao soltar o acelerador com pressão alta), **whine da transmissão** em giro alto, **reverberação nos túneis**, **grave** acima de cerca de 270 km/h e **whoosh** com chiado de ar no impulso da troca perfeita.
- **Músicas (R423):** os menus e as corridas tocam **Lost Souls**, de Portrayal, e **Gazapo**, de Belafonte Sensacional. As 30 faixas de eurobeat descritas abaixo não tocam mais no jogo e saíram do repositório; o gerador delas continua em `development/audio-studio/eurobeat/`.
- **Música eurobeat** — A rádio da corrida toca 30 faixas originais entre 149 e 167 BPM. A seleção alterna eurobeat de metais dos anos 90, faixas melódicas com supersaw, hyper eurobeat e refrões em tom maior. [Catálogo completo da rádio](development/audio-studio/eurobeat/README.md#as-músicas-do-jogo)

  - **Origem:** compostas e sintetizadas pelo próprio projeto, sem samples, sem letras e sem músicas de terceiros. As faixas já vêm **prontas em arquivo**: nada é gerado durante o jogo.
  - **Forma:** cada uma tem cerca de 3 minutos, com intro, riff, A-melo, B-melo, refrão, segunda volta, ponte e o último refrão um tom acima. Uma voz sintetizada canta a melodia em vogais.
  - **Rádio:**
    - a música toca inteira e passa para a próxima no compasso;
    - cada corrida começa na música seguinte, e a pausa retoma do mesmo ponto;
    - ao começar uma música aparece **NOW PLAYING** com o nome e o katakana. Se ela começou embaixo da tela NOW LOADING, o aviso aparece quando a tela sai;
    - a música chega **em streaming** (R294), como as trilhas que Burnout 3 e Need for Speed liam do disco. Cada música está também em blocos de 12 s que se sobrepõem 0,5 s de cada lado (`dist/assets/audio/music/chunks/`). A rádio mantém decodificados só o bloco que toca e os dois seguintes, entrega cada um ao relógio de áudio na amostra certa e funde dois blocos em 0,1 s no meio da sobreposição, onde os dois têm a mesma música. Perto do fim, ela busca também os blocos do loop ou da próxima música. Assim, a rádio ocupa de 14 a 21 MB, contra 61–66 MB de uma música inteira decodificada (e o dobro nos últimos 45 s, quando a próxima já era carregada).
  - **Volume:** a rádio vem ligada (RÁDIO EUROBEAT nas Opções) e usa o volume de **MÚSICA** (nas Opções e em PAUSA → SONS). Por padrão a música fica **um pouco acima dos carros** (cerca de 1 dB acima do motor e dos pneus somados, medido numa corrida em alta), sem deixar o jogo mais alto no total; antes ela ficava uns 8 dB abaixo e quase sumia. As músicas novas saem no mesmo loudness das anteriores (−11,3 LUFS no MP3). Quem já tinha mexido nos volumes mantém a proporção da escolha (`migrateVolumes` em `src/audio/mixer.ts`).
  - **Histórico:** até o R289 a rádio tocava NEON APEX, COUNTER STEER, COASTLINE RUSH e MIDNIGHT REDLINE, que continuam reproduzíveis com `npm run music -- --legacy --out=<pasta>`.
  - **Onde fica:** a ferramenta e a documentação própria estão em [`development/audio-studio/eurobeat/`](development/audio-studio/eurobeat/README.md), no estúdio de áudio (R291). `npm run music` renderiza as músicas de `development/audio-studio/eurobeat/playlist.ts` em `dist/assets/audio/music/*.mp3`, com o manifesto `eurobeat.json` (duração, ponto de loop e quantas vezes cada uma toca); `src/audio/music.ts` baixa e toca esses arquivos. O MP3 tem cabeçalho gapless, então o loop cai exato no compasso.
- **Música dos menus (R347):** do título ao setup toca **RISING DREAM AGAIN** (ライジング・ドリーム・アゲイン), um eurobeat novo, original, do gerador do projeto, num estilo próprio, **`select`**: o clima animado de uma tela de seleção de personagens dos jogos de luta de fliperama, como eurobeat. A referência pedida, a tela de seleção de Marvel vs. Capcom 2, é só o clima: nenhuma melodia, letra, título ou som dela.
  - **A música:** 156 BPM, dó maior (o último refrão sobe um semitom), riff de metais, **baixo funk** em semicolcheias, **acordes com sétima**, **piano de jazz-funk** marcando contratempos do riff ao refrão (na rádio, o piano só aparece nas estrofes), orchestra hits, sinos, pandeiro e um breakdown na ponte. Tem 3:11, com o loop no riff. O refrão tem 10 notas diferentes e 18% de notas repetidas. Saiu em −11,4 LUFS no MP3, o nível das músicas da rádio.
  - **Como toca:** um segundo rádio, só dela, faz o streaming dos blocos de 12 s, como a rádio da corrida, no barramento de música (SOM e o volume de MÚSICA valem; a chave RÁDIO EUROBEAT é só da corrida). Começa no primeiro toque do título, quando o navegador libera o áudio, segue pelos menus sem recomeçar e, fora dos menus, é desligada: a corrida não guarda os blocos dela. O início do carregamento a corta, e de volta aos menus ela recomeça do começo.
  - **Onde fica:** `MENU_SONG` em `development/audio-studio/eurobeat/playlist.ts`; `npm run music -- --menu` renderiza a música em `dist/assets/audio/music/rising-dream-again.mp3`, com os blocos e o manifesto próprio `menu.json`, e o WAV master em `source-assets/audio/music/`. O jogo toca com `src/audio/menuMusic.ts`. O manifesto da música dos menus é independente da rádio da corrida.
- **Gerador de eurobeat (R288):** a mesma ferramenta gera quantas músicas novas se pedir, no estilo dos Super Eurobeat de Initial D, cada uma a partir de uma seed (`npm run music -- --generate=12`). Cada música sai com:
  - **nome original** em inglês e em katakana, conferido contra uma lista de títulos conhecidos de Initial D e Super Eurobeat, sem marcas de carro nem lugares do anime;
  - **estilo, BPM e tom próprios**:

    | Estilo | BPM | Som |
    | --- | --- | --- |
    | `classic` | 146–154 | anos 90: metais e pulso no riff, harpa, orchestra hit, piano house |
    | `millennium` | 154–160 | a era de Initial D, metade das músicas: supersaw, arpejos densos, VI–VII–i |
    | `hyper` | 160–168 | baixo galopando, melodias em semicolcheias |
    | `uplift` | 152–160 | tom maior (J-Euro), royal road IV–V–iii–vi no refrão |

    Num lote, cerca de 84% das músicas ficam entre 150 e 165 BPM, com pico em 154–160 BPM.
  - **forma completa**, com cerca de 3 minutos: intro com o riff abrindo o filtro, riff, A-melo, B-melo subindo com virada de caixa e parada, refrão de 16 compassos, riff, segunda volta, ponte (breakdown ou solo de sintetizador "guitarra"), **último refrão um ou dois semitons acima** e outro. O loop volta ao primeiro compasso do riff, e o fim tem virada e prato invertido para a volta soar como uma seção nova.
  - **arranjo do gênero:**
    - bumbo em todos os tempos, palmas no 2 e no 4, chimbal aberto no contratempo, caixa em rulo de fusas antes do refrão, viradas de tom, pandeiro, crash, orchestra hit e prato invertido;
    - baixo em oitavas (também empurrado, galopando ou no contratempo);
    - stabs e pads de supersaw, cordas, piano house, harpa (Karplus-Strong), sinos FM e arpejo;
    - riff de semicolcheias em grupos 3-3-2;
    - metais respondendo nas respirações do refrão.
  - **voz sintetizada** por formantes cantando a melodia em vogais (a, o, e, i, u), com portamento, vibrato e voz dobrada. Não há letra nem sample; as notas fortes caem sempre em notas do acorde.
  - **mixagem e master:** sidechain do bumbo, eco ping-pong de colcheia pontuada, reverb (Freeverb), compressor, ganho até **−11 LUFS** no WAV (medido pelo próprio gerador segundo a BS.1770 e conferido com o `ebur128` do ffmpeg) e limitador em −1 dBFS que também vigia os picos entre amostras. O MP3 perde cerca de 0,3 LU e fica em −11,3 LUFS, o nível das músicas anteriores.

  O lote sai em `development/output/music/batch-<seed>/`: WAV e MP3 de cada música, um MP3 de 30 s do primeiro refrão e o catálogo (`catalog.md`/`catalog.json`) com título, estilo, BPM, tom, duração, loop e seed. Para trocar as músicas do jogo, copie as linhas escolhidas do catálogo para `development/audio-studio/eurobeat/playlist.ts` e rode `npm run music` (R289). Tudo está explicado em [`development/audio-studio/eurobeat/README.md`](development/audio-studio/eurobeat/README.md).
- **Gerador de jazz neo noir (R290):** um segundo gerador, separado do eurobeat, em [`development/audio-studio/noir-jazz/`](development/audio-studio/noir-jazz/README.md). Faz músicas calmas de jazz de madrugada para outros menus, **no futuro**: por enquanto nada entra no jogo, e tudo sai em `development/output/noir-jazz/`. Cada música nasce de uma seed (`npm run noir -- --generate=8`; sem opções, `npm run noir` faz a vitrine com uma de cada clima) e sai com:
  - **um de quatro climas:**

    | Clima | BPM | Som |
    | --- | --- | --- |
    | `smoke` | 50–62 | doom jazz: sax tenor sobre Rhodes, baixo longo, vassourinha arrastada |
    | `rain` | 62–76 | balada noir com swing: trompete com surdina, piano, baixo em dois, cordas, chuva e trovão |
    | `neon` | 68–86 | neo noir sintético: pad anos 80, sax ou sintetizador com eco de fita, bateria eletrônica macia em meio tempo |
    | `velvet` | 78–92 | lounge da madrugada: vibrafone, piano, walking bass, ride em swing e estalos de dedo |
  - **harmonia noir:**
    - sempre em tom menor, com m9, m11, o acorde menor com sétima maior, m6/9, meio-diminuto, dominantes alterados e maj7♯11;
    - progressões como o clichê de linha, o ii–V–i menor, o balanço frígio e a descida andaluza;
    - voicings sem fundamental, com as vozes se movendo pouco;
  - **forma AABA** de standard: intro, tema três vezes com ponte, solo de 16 compassos, tema e tag. O tema é o mesmo em todo A, e as notas fortes e longas caem em notas do acorde;
  - **instrumentos todos sintetizados:**
    - sax tenor com ar;
    - trompete com surdina Harmon;
    - vibrafone com motor;
    - Rhodes FM e piano aditivo;
    - contrabaixo pizzicato ou com arco, ou baixo sintético;
    - vassourinhas, ride e estalos;
    - pad e cordas;
  - **cidade ao fundo:** chuva, chiado de vinil, trânsito e, às vezes, uma sirene distante, um trovão ou um carro no asfalto molhado;
  - **master de fita:** saturação, wow e flutter, sala longa e escura, **−16 LUFS** (bem abaixo dos −11 do eurobeat) e loop sem emenda no primeiro tema;
  - **título noir original** em inglês e katakana, conferido contra uma lista de standards de jazz e de temas e filmes noir.

### Céus noturnos (R283)

Registro dos circuitos antigos. Os circuitos atuais usam o [céu HDRI](#céu-luz-e-cor-r404-a-r408) (R404).


| Circuito | Caráter | Por trecho |
| --- | --- | --- |
| **COSTA ROSSA** | Noite limpa do Mediterrâneo: Lua prateada sobre o mar (com o reflexo nas ondas), o brilho magenta de sempre no horizonte, Via Láctea suave e nuvens esparsas. | Passo del Sole: mais estrelas e horizonte mais escuro. Costa Dorata: brilho e nuvens dourados. Scogliera del Vento: mais nuvens, passando rápido. Capo Rosso: a cidade do cabo avermelha a névoa. |
| **TSUKIMI TOUGE** | Passo de ver a lua (tsukimi): Lua cheia grande e dourada, ar limpo de montanha, muitas estrelas e a Via Láctea mais forte do jogo. | Tsukimi Summit: o céu mais limpo. Shirakaba Forest: névoa de vale no horizonte. Mizuumi Finish: o brilho fraco da vila do lago e um halo maior na Lua. |
| **HANAFUBUKI TOUGE** | Noite de primavera enevoada (oborozuki): Lua velada com coroa rosada, névoa lilás no horizonte e poucas estrelas. | Kasumi Ridge: a névoa mais grossa. Tsuzura Switchbacks: no alto, a névoa afina. Yozakura Sweep: as lanternas aquecem a névoa e as nuvens por baixo. Hanami Valley: a coroa mais larga. |
| **SHIOSAI SKYWAY** | Noite de vento do mar sobre as pontes: céu azul fundo e limpo, brilho verde-água no horizonte, Lua prateada baixa quase sempre à frente e nuvens rápidas. | Shiokaze Viaduct: o trecho mais limpo. Kamome Loops: o vento aperta e as nuvens correm sobre os laços. Tsukinami Ohashi: a Lua mais clara, com halo largo sobre a água. Isaribi Bay: as lâmpadas dos barcos de pesca acendem a névoa de verde-claro por baixo. |
| **MIDNIGHT MIAMI** | Noite úmida de cidade: céu claro de poluição luminosa rosa e laranja, nuvens baixas acesas por baixo e relâmpagos de calor bem ao longe, sem Via Láctea. | Brickell: o céu mais claro, quase sem estrelas. Rickenbacker: o mar aberto e mais relâmpagos. Key Biscayne: o céu mais escuro da cidade, com um traço da Via Láctea. |
| **NEON HIGHWAY** | Megacidade sob névoa: teto de nuvens acesas de laranja e magenta, quase sem estrelas e a Lua velada pela fumaça. | Glass Canyon: o teto mais baixo e claro. Harbor Span: a brisa do porto abre o céu, com um tom ciano. Neon Elevated: magenta sob as nuvens. Final Mile: as nuvens se abrem. |

A Lua fica entre 10° e 17° acima do horizonte, abaixo da faixa do topo do HUD, numa direção em que aparece com frequência à frente na estrada. O brilho do disco fica abaixo do limiar do bloom, para que os mares e as crateras apareçam; o halo dá o brilho em volta. Nada no céu reage aos carros, e o céu não usa pétalas. As antigas nuvens em sprite saíram.

## Largada: farol e arrancada

No lugar da contagem 3-2-1, um **farol** acende no alto da tela: **vermelho, amarelo e verde** (com um bip em cada luz). Enquanto o farol não fica verde o carro não sai do lugar, mas o **acelerador já funciona**: o motor gira solto (o conta-giros, o som do motor e o medidor **LAUNCH** sob o farol acompanham), sobe com o pedal, cai quando você solta e bate no limitador no fundo. No controle, o gatilho deixa segurar o giro em qualquer ponto; no teclado, dá para dosar em toques curtos.

Como no NFS ProStreet, **o giro no instante do verde decide a largada**. O medidor mostra as faixas de cada carro (frações da faixa vermelha dele):
- **PERFEITO** (só de 63% a 68%, um **trechinho estreito bem no meio** do medidor): **PERFECT START**. O carro sai acelerando forte, com uma **leve levantada da frente** (as rodas dianteiras sobem uns 4°, com a carroceria girando sobre o eixo traseiro, e assentam em pouco mais de 1 s), **fumaça saindo das rodas traseiras** e um **impulso inicial** pela traseira: a arrancada mais forte e o **nitro** por 1,4 s (o mesmo impulso da troca perfeita, com o assobio e o rastro das lanternas mais longo).
- **BOM** (de 45% a 63% e de 68% a 86%): **GOOD START**, arrancada um pouco melhor.
- **GIRO BAIXO** (abaixo de 45%): **SLOW START**, o motor afoga e o carro sai lento.
- **PATINANDO** (de 86% para cima, e o limitador): **WHEELSPIN**, as rodas patinam numa nuvem de fumaça e a saída é fraca.

No teclado, acertar o PERFEITO pede toques curtos e precisos no acelerador; no gatilho do controle, segure o giro no meio da escala.

Segurando o acelerador na largada, a **carroceria treme de leve** (agacha um pouco na traseira e balança com o torque do motor) e a **câmera chega mais perto, com um zoom** que cresce com o giro; tudo volta ao soltar ou ao sair. O farol e o resultado da largada somem 1,5 s depois do verde. A pausa funciona durante o farol (`src/ui/startLights.ts`; regras em `LAUNCH`, `revInPlace` e `applyLaunch` de `src/game.ts`).

## Histórico dos primeiros modos de duelo

Esta seção documenta versões anteriores. Para o fluxo e os modos atuais, veja [Fluxo da máquina](#fluxo-da-máquina).

No **ARCADE**, a tela ARCADE MODE (R303, R304, R306, R307) é a seleção de volante de uma máquina de corrida de fliperama. Há um **cartão por jogo** (R307): o escolhido fica no centro, no alto, e os outros dois esperam **atrás dele, um de cada lado, menores e quase apagados**; ao trocar, a fileira desliza como nas seleções dos jogos de corrida de fliperama (o cartão novo vem para a frente com um pequeno passo além e assenta; o que dá a volta de uma ponta à outra surge no lugar em vez de cruzar a tela), com as divisas ≪ ≫ vermelhas piscando do lado do giro. No cartão da frente: à esquerda, um medalhão de anel cromado com o ícone do jogo, a etiqueta, o nome do modo e o nome em japonês; à direita, a descrição, a posição (1 / 3) e a chamada ハンドルで選んでください. Embaixo, no centro, aparece a metade de cima de um volante esportivo desenhado no projeto (aro de couro com costura vermelha, faixa dourada no topo, LEDs, três raios e um emblema de divisas no cubo, sem texto), com um pedal de cada lado. **O volante escolhe:** ele gira a cada movimento (← → no teclado, direcional, analógico, clique nas setas curvas, arrastando com o mouse ou com a rodinha sobre os cartões) e volta ao centro com uma mola. Um clique no cartão da frente decide; num cartão de trás, a fileira gira até ele. Segurar a direção o mantém virado, os LEDs acendem para o lado do giro e uma luz corre pelo aro. A **fileira de cartões inclina junto com o volante** (R312), girando em volta do cubo dele como o arco de placas do R303 fazia: até 4° no volante todo virado, e volta ao centro com a mesma mola. **O acelerador decide** (↑ · W · X, RT ou R2), **o freio volta** (↓ · S · Z, LT ou L2); ENTER/A e ESC/B continuam valendo. O pedal afunda e acende quando é pisado.

A tela tem três jogos: **TIME ATTACK** (o jogo contra o relógio, chamado CHALLENGE até o R308; as regras não mudaram e a escolha salva continua valendo), **OUTRUN** (chamado SP BATTLE até o R302) e **POINT-TO-POINT** (chamado RACE BATTLE até o R298). Os dois últimos são duelos 1x1 contra um rival no trânsito do percurso, no estilo dos SP Battles das máquinas de rodovia (só como referência de gênero: o elenco, a arte e as telas são originais). Precisam da física Rapier; sem ela, o card mostra INDISPONÍVEL. O cartão (R282) explica o jogo: nome, etiqueta, uma frase do que é, três regras principais e como se vence (VITÓRIA); as etiquetas de baixo (1 CRÉDITO, RIVAL…) saíram no R307. O ícone do OUTRUN mostra **duas dianteiras de carro lado a lado**, disputando. Ele muda junto com a seleção, no teclado ou no controle, e avisa quando os duelos estão indisponíveis.

**Fluxo do duelo.** ARCADE → circuito → percurso → montadora → carro → **RIVAL SELECT** → **DUEL SETTINGS** (dificuldade e distância) → **TRANSMISSION SELECT** → NOW LOADING → chegada do rival → tela VS → semáforo → corrida → resultado. Um duelo gasta 1 crédito.

**Regras**
- **OUTRUN:** como em outros jogos, você desafia um rival e precisa abrir uma certa distância dele no trajeto até vencer. Aqui a distância conta pelo SP: cada um tem uma barra de SP (o jogador 100; o rival de 70 a 150, conforme a dificuldade dele). Quem está **atrás** perde SP, mais rápido quanto maior a distância, no ritmo dos Tokyo Xtreme Racer: colado até 20 m não perde nada; 100 SP duram uns 3,5 min a 40 m, 1 min 45 s a 100 m, 40 s a 200 m e só uns 10 a 14 s a 400–500 m. Batidas também tiram: guard rail, raspada, trânsito, respawn e contato com o outro carro, que só cobra de quem causou. Não há regeneração. Perde quem zerar o SP. No fim da distância vence quem tem mais SP.
- **POINT-TO-POINT:** vence quem cruzar a chegada primeiro. Não há barras de SP: a posição no duelo fica no canto superior esquerdo (veja o HUD abaixo). Abrir 1 km de vantagem também encerra (LEFT BEHIND).
- **Distância:** 5 km, 9 km ou **Full Course**. No Point-to-Point, cada nova seleção começa em Full Course.
- **Dificuldade:**
  - **FÁCIL:** carro do rival ajustado ao seu e ajuda leve para os dois.
  - **NORMAL:** carro ajustado e ajuda só para o rival.
  - **DIFÍCIL:** carros reais e ajuda só para o rival.
  - O ajuste de desempenho considera a diferença de tempo e quanto ela está abrindo ou fechando. O efeito é pequeno nas disputas lado a lado e diminui progressivamente nos últimos 20% da distância.

**Largada lado a lado:** os dois partem parados da mesma linha, em faixas vizinhas do mesmo sentido. Você fica na da direita e o rival à sua esquerda, à vista na câmera de perseguição.

**Chegada do rival:** logo depois do NOW LOADING, uma cena curta mostra o rival chegando.
- Ele vem por trás a toda velocidade, filmado da beira da pista.
- Freia de lado numa derrapada cheia de fumaça, com o chiado dos pneus, numa câmera que corre ao lado dele.
- Para ao seu lado na linha, pisca o farol e acelera parado duas vezes.
- Enquanto isso entra a **licença do rival**, um cartão original com rosto, nome, apelido em latim e katakana, classe, modelo do carro com a velocidade máxima, a frase dele e se você já o venceu.
- Junto com a licença toca o tema curto do rival. Logo acima da licença, centralizado, aparece um **ícone minimalista de telefone** que vibra e toca; depois chega a **provocação pré-corrida** numa caixa de SMS flutuante em 3D (inclinada, com espessura, sombra e um brilho que passa), com o nome dele e a hora. Muitos mandam dois ou três balões: aparece "digitando…" embaixo, a mensagem anterior sobe e recua um pouco, e a nova entra no lugar, com o som de mensagem chegando. A cena espera todas serem lidas (veja **Falas dos rivais**).
- Dá para pular com ENTER / A / ✕ depois de um instante.

**Tela VS:** a câmera fica logo atrás da linha, um pouco acima dos tetos, com a estrada à frente, e avança devagar.
- Os **dois carros chegam juntos** por trás, lado a lado, com as luzes de freio acesas, e param nas mesmas posições da largada em pouco mais de 2 s (frenagem constante, sem salto). Depois o rival dá duas aceleradas parado.
- No alto, uma placa escura mostra o circuito, o percurso, a regra e o horário escolhido, com a distância e a dificuldade na segunda linha.
- No centro, o V e o S cromados entram de lados opostos. Um reflexo percorre apenas o metal das letras quando elas se encontram.
- A placa de cada piloto fica sob o próprio carro. A sua mostra uma silhueta preta e a do rival mostra o rosto dele, que muda de expressão durante a apresentação.
- Dura uns 5 segundos e dá para pular depois de 1,5 s. Em seguida vem o semáforo.

**Semáforo e largada:** em seguida acende o mesmo semáforo do TIME ATTACK, com o medidor LAUNCH no estilo ProStreet. Segure o giro na faixa **PERFECT** até a luz verde: a largada perfeita levanta a frente e dá o empurrão. O rival também faz a largada dele.
- Acelera em pulsos no vermelho e, a partir do amarelo, segura o giro que escolheu.
- A dificuldade define a precisão: um novato D quase nunca acerta a faixa perfeita, um C mais ou menos uma vez em cada cinco, um S uma em cada duas. Os rivais de estilo **LARGADOR** acertam bem mais que a dificuldade deles sugere.
- A largada dele é anunciada pelos gritos do duelo: RIVAL PERFECT START! ou RIVAL BOGGED DOWN!
- **GO!:** no verde, um GO! grande, itálico e dourado bate no meio da tela, com raios e um estouro de luz, e sai em pouco mais de um segundo. Vem com a voz de um locutor gritando “GO!” (Kenney Voiceover Pack, CC0), com um eco curto, por cima do acorde de metais do semáforo. Os gritos do duelo esperam o GO! sair. Vale também no CHALLENGE, que usa o mesmo semáforo.

A tecla H liga e desliga os faróis em todos os modos.

**HUD do OUTRUN:** na linha do topo da tela, duas **barras de SP finas e compridas** no estilo dos Tokyo Xtreme Racer recentes, com um **vão no meio**: a sua vai da esquerda até o vão e a do rival vai dele até a direita. No vão fica a **distância entre os dois** em 7 segmentos (▲ você na frente, ▼ atrás), com um **SP** pequeno embaixo. Cada barra tem **degradê**: a sua vai do **azul claro**, na ponta de fora, até o **preto**, junto ao vão; a do rival vai do **preto**, junto ao vão, até o **vermelho claro**, na ponta de fora. O preenchimento esvazia do centro para fora, mantendo o degradê inteiro, e pisca abaixo de 25%. Os nomes ficam embaixo das barras (o do rival alinhado à direita), sem rostinho: o rosto do rival fica só na caixa dele, logo abaixo, que não mudou, assim como o celular. Embaixo à esquerda fica REMAIN DISTANCE. Sobre o carro do rival aparece um **R grande magenta sobre uma seta dourada em V**, com um losango no encaixe, no espírito do marcador das máquinas de rodovia, em desenho próprio. Na borda da tela aparece uma seta com a distância quando ele sai do quadro, e há o ponto dele no minimapa. Saem o TIME, as missões, o checkpoint e o SCORE.

**HUD do POINT-TO-POINT (R300):** não há barras de SP nem nada na linha do topo. A disposição segue a das máquinas de rodovia, com desenho próprio:
- **Canto superior esquerdo:** a **posição no duelo**, **1/2** ou **2/2**, em numerais grandes e inclinados (o 1 fica dourado na liderança).
- **Ao lado da posição:** uma **barra inclinada com listras vermelhas** que esvazia rumo à chegada, com a **sua** distância até ela em km (7 segmentos). Com o rival na frente, é a dele mais a diferença.
- **Embaixo:** **TOTAL TIME** no formato 0'31"35.
- **Mudança de posição:** segue a liderança das regras, que só troca quando a diferença passa de 0,5 m, então não pisca com os carros lado a lado.
- **Canto superior direito,** acima da caixa do rival: **ADVANTAGE**, a diferença em metros (▲ ciano na frente, ▼ vermelho atrás), que antes ficava no contador do meio do topo.
- **Embaixo à esquerda:** o REMAIN DISTANCE não aparece, para a distância ficar só uma vez na tela. O resto (caixa e celular do rival, marcador R, seta da borda) é igual ao do OUTRUN.
- **Caixa do rival:** o nome do carro agora quebra em até duas linhas, sem cortar no hífen (RX-7, GT-R), nos dois duelos. Antes, TOYOTA SPRINTER TRUENO GT-APEX ou MAZDA RX-7 TYPE R (FD3S) saíam cortados com reticências.

**Gritos do duelo:** os momentos da disputa aparecem do **mesmo jeito e no mesmo lugar** que os gritos de drift (NO LIFT!, FULL SLIDE!): a palavra grande em latim, cromada, com a linha em japonês embaixo, entrando de lado e saindo em seguida, **nas laterais da tela, na altura do meio**. A palavra fica **levemente inclinada em perspectiva, como se o centro da tela fosse o ponto de fuga**, e as **letras diminuem de tamanho** em direção ao centro (a maior na ponta de fora). Notícia boa vem em **dourado**, do seu lado (esquerda); notícia ruim vem em **vermelho**, do lado do rival (direita); o que é dos dois vem em **azul**, alternando os lados. Só o resultado (YOU WIN! / YOU LOSE) fica no centro, de frente. Os gritos **nunca cobrem a barra de SP, a caixa do rival nem o celular**: enquanto o celular está na tela, o grito do lado direito passa para a esquerda; se um grito de drift já ocupa um lado, o do duelo vai para o outro, e com os dois lados ocupados ele sobe e fica acima do grito de drift (`placeDuelCall` e `letterScales` em `src/ui/driftCall.ts`).

| Momento | Gritos | Cor |
| --- | --- | --- |
| Você assume a ponta | TAKE THE LEAD! トップ奪取! · OVERTAKE! 抜いた! · YOU'RE AHEAD! 先行! | dourado |
| O rival passa à frente | RIVAL AHEAD! ライバル先行! · OVERTAKEN! 抜かれた! · GET IT BACK! 抜き返せ! | vermelho |
| Seu SP baixo | SP LOW! SPピンチ! · DANGER! SP LOW! 危険! SPピンチ! | vermelho |
| SP do rival baixo | RIVAL SP LOW! ライバルSPピンチ! · FINISH IT! とどめだ! | dourado |
| Reta final | FINAL STRETCH! ラストスパート! | azul |
| Largada do rival | RIVAL PERFECT START! ライバル好スタート! · RIVAL BOGGED DOWN! ライバル出遅れ! | vermelho · dourado |
| O rival bate | RIVAL CRASHED! · RIVAL SPUN OUT! | dourado |
| Contato entre os dois | CONTACT! 接触! · BUMP! ドン! | azul |
| Lado a lado | SIDE BY SIDE! 横並び! · NECK AND NECK! 大接戦! | azul |
| O rival encostando | RIVAL CLOSING IN! ライバル接近! · WATCH YOUR MIRROR! 後ろに注意! | vermelho |
| Você abre 150 m | PULLING AWAY! 引き離した! · KEEP THE GAP! 差をキープ! | dourado |
| Você fica 150 m atrás | CATCH UP! 追いつけ! · DON'T GIVE UP! 諦めるな! | vermelho |
| Resultado | YOU WIN! 勝利! · YOU LOSE 敗北 (grandes) | dourado · vermelho |

- Sai um grito por vez, por prioridade: o resultado fura a fila e o SP baixo vem antes de uma troca de posição. Há um intervalo entre um e outro, e o que esperou demais é descartado.
- Cada momento tem seu tempo de recarga, então o mesmo grito não se repete em sequência. Quando há mais de uma frase, ela não sai igual duas vezes seguidas.
- O motor é puro e com semente (`src/battle/calls.ts`), e a vista é a mesma dos gritos de drift (`src/ui/driftCall.ts`, variante `duel`). Substitui a linha de aviso centralizada antiga.

**Caixa do rival:** à direita, logo abaixo da barra de SP (sem cobri-la), fica o rosto grande do rival, com o apelido, o nome, o carro e o humor do momento. No duelo, a caixa da próxima curva desce para ficar embaixo dela. O rosto muda de expressão o tempo todo, e a cor de fundo acompanha o risco:

| Humor | Cor | Quando |
| --- | --- | --- |
| 平常 CALM | azul | duelo parado, nada decidido |
| 優勢 AHEAD | verde | ele está na frente |
| 余裕 DOMINANT | dourado | muito na frente, ou na frente perto do fim |
| 接戦 CLOSE FIGHT | laranja | lado a lado, colados |
| 劣勢 BEHIND | vermelho, pulsando | ele está atrás |
| 崖っぷち ON THE BRINK | carmim, pulsando | muito atrás, atrás perto do fim ou com o SP acabando |
| 激怒 FURIOUS | laranja-fogo, pulsando | você bateu nele, logo, ou várias vezes seguidas |
| 挑発 TAUNTING | roxo | ele bateu em você, ou é convencido e você bateu no rail ou no trânsito |
| 動揺 SHAKEN | azul-petróleo | logo depois de ele bater no rail ou no trânsito |
| 勝利 RIVAL WINS / 敗北 DEFEATED | ouro / cinza | resultado |

- **Gatilhos de expressão:** a largada (boa, perfeita, lenta ou patinando, a dele e a sua); ultrapassar e ser ultrapassado (um susto e depois a raiva ou a preocupação); bater no rail ou no trânsito; o contato entre os dois (cara de deboche se foi culpa dele, raiva se foi sua); você batendo (ele ri); o SP baixo; o drift dele (concentrado na entrada, se exibindo no drift longo); duas rodas; o vácuo, pegando ou sofrendo; a caçada quando está atrás e se aproximando; colado na sua traseira ou você colado na dele; lado a lado; muito na frente (tirando onda: lámen, café, óculos escuros ou cigarro, quando a folha tem); muito atrás; os erros dele; a reta final; e o resultado.
- Entre um gatilho e outro, o rosto troca a cada dois ou três segundos dentro do humor.
- **Temperamento:** cada rival tem o seu (convencido, pavio curto, nervoso, frio, brincalhão), que pesa na escolha das expressões. Um frio segura a cara por mais tempo; um nervoso entra em pânico antes.
- **Bater ou encostar mexe com ele:** cada contato é pesado pela culpa. Se a culpa foi sua, ele leva um susto, fecha a cara e a raiva acumula: dois toques em pouco tempo e ele fica FURIOUS na hora, e uma sequência o deixa furioso por vários segundos, até a raiva esfriar. Se a culpa foi dele, ri, debocha e fica TAUNTING. Um toque leve dos dois lados também conta, e andar porta com porta, raspando, deixa ele cada vez mais irritado.
- **Troca de rosto em corte:** como nos arcades de racha, o rosto não funde: o novo entra de lado num corte rápido, com um brilho que varre o retrato, e o antigo sai empurrado para o outro lado (`src/battle/faces.ts`).
- **O retrato se mexe conforme a situação**, além de trocar a expressão:
  - você bate nele: o retrato **treme** (mais forte se for a segunda batida);
  - ele bate: **susto**, uma crescida rápida e voltando, e depois um calafrio se foi feio;
  - ultrapassado: um **tranco** para cima; ultrapassando ou debochando: um **gingado** inclinado;
  - largada perfeita: um **soco** de zoom; muito na frente ou você batendo: **pulinhos**;
  - SP baixo ou muito atrás: **tremedeira** de nervoso; furioso: **chacoalhões** de raiva de vez em quando;
  - drift, caçada, lado a lado: um **zoom curto** de concentração;
  - vitória: **triunfo** com brilho; derrota: um susto e depois **murcha**, mais baixa e sem cor.
- **Efeitos na caixa (R234):** além do retrato se mexer, cada reação desenha um efeito por cima dele, no estilo dos arcades de racha:

  | Efeito | Quando |
  | --- | --- |
  | Impacto (onda de choque e estrelas) | ele bate, ou você bate nele |
  | Rachadura (o vidro do retrato trinca) | batida forte dele, segunda batida sua |
  | Falha de sinal (faixas RGB tremendo) | ele fica tonto depois de uma batida feia ou depois do respawn |
  | Raio (relâmpagos dos lados) | você passa ou larga perfeito, ele perde |
  | Brilho (estrelinhas) | ele ultrapassa, tira onda, ri da sua batida forte |
  | Fantasma (duas cópias do rosto em rastro) | largada perfeita dele, retomada da ponta, estilingue do vácuo |
  | Linhas de velocidade | caçada, lado a lado, reta final, você encostando rápido |
  | Retícula de mangá | sustos e deboches menores, a sua batida, o seu drift |
  | Vento | drift, duas rodas, vácuo |
  | Sombra (escurece com riscos) | SP baixo, muito atrás, a derrota |

  - Há também um **ambiente** que fica enquanto o humor durar: aura dourada girando no DOMINANT, roxa ao provocar, vermelha com chamas no FURIOUS, batimento cardíaco no ON THE BRINK, linhas leves no CLOSE FIGHT e faíscas subindo enquanto ele se exibe.
  - As reações de evento (largada, batida, contato, SP baixo) sempre mostram o efeito delas; as menores esperam meio segundo depois do último. Com o sistema pedindo menos movimento, os efeitos ficam parados.
- **Mais situações (R235):** ele reage também a
  - batida no trânsito (susto) e batida forte (tremor e rachadura, depois tontura com estrelas girando);
  - raspada no rail (estremece) e respawn (tonto);
  - quase bater em alguém (um sobressalto);
  - o seu drift (aceno de respeito ou desdém) e as suas duas rodas;
  - você encostando rápido quando ele está na frente (calafrio);
  - você retomando a ponta logo depois de perder (tremor forte) e ele retomando (arrancada);
  - estilingue do vácuo, chegada apertada nos últimos metros e o passeio quando você ficou bem para trás (inclina a cabeça, entediado);
  - a exibição dele e o fim dela, quando você o alcança (um tranco).
- **Efeitos sonoros de anime:** algumas expressões tocam um efeito curto, como nos jogos de cartas de anime, com a marca de mangá desenhada no canto do retrato: surpresa (“!!” com linhas), choque, raiva (a veia), gota de suor, pânico (gotas tremendo), brilho de convencido, risada (notinhas) e desânimo (linhas de tristeza). Só nessas expressões, nunca em troca de rosto parada, com pelo menos 1,4 s entre um e outro e sem repetir o mesmo efeito em menos de 3,5 s. Os sons são sintetizados no próprio jogo.
- O motor é puro e com semente (`src/battle/mood.ts`).

**Falas dos rivais:** cada rival tem uma personalidade própria em todas as falas (`src/battle/lines.ts`): o vendedor de lámen fala de caldo e a gata mascarada mia. Trinta e três deles têm uma **folha própria** em `src/battle/lines/persona/<id>.ts`, com todas as falas (entrada, deboches de batida, resultado e celular) e a frase da ficha no RIVAL SELECT reescritas na voz da personagem:

| Rival | Voz |
| --- | --- |
| AGENT NITRO (Naomi Kirishima) | tsundere: elogia e se arrepende na hora ("N-não que eu…", "hmpf", "idiota") |
| NASH RASH (Nash Coleman) | pai babão: trinta anos de táxi, mostra a foto da filha Mel e quer contar tudo para ela e para a esposa Lúcia |
| MIKE 777 | mentor: cada duelo é uma lição, você é o aluno |
| ANGEL REVENGE | gótica cronicamente online: NPC, lore, cringe, caixão e morcegos |
| MISS BRAH | carioca da gema: "coé", "mermão", "caraca", "sinistro", "brabo" |
| NANA F. | médica cientista de experimentos malucos: você é a cobaia, cada curva é uma hipótese |
| TROUBLE & DOUBLE | expulsos da escola por bullying: os deboches mais pesados do jogo contra você ("lanterninha", "café com leite", "bebê chorão"), sempre os dois falando juntos ("KAI:", "JIN:"), sem palavrões nem ataques a grupos |
| ROSE RIVALZ | patricinha da elite, filhinha de papai: "vou mandar o papai comprar essa pista", "plebeu" |
| PATY SWAN | atriz de Hollywood que corre pela adrenalina: set, ação, corta, dublê |
| RACER V | ex-piloto profissional que perdeu tudo (equipe, patrocínio) e sobe de volta degrau por degrau |
| AGENT WHEEL | calcula tudo ao milímetro: margens de 3 mm, ângulos e tempos medidos, nunca erra |
| MONSTER MOCHI (Daichi Mochizuki) | garoto tímido do lanche (R340): onigiri, melonpan, conversa com o gorro de monstrinho (o Bocão), pede desculpa e chama você de "senpai" |
| STRAIGHT A (Shun Kagami) | representante de turma certinho: notas, boletim, regulamento e hora de voltar para casa; você é o "colega" |
| GOLDEN HOUR (Kiara Miyashiro) | rainha do colégio: debochada e protetora, óculos na cabeça e brilho; você é o "novato" |
| KID SCRATCH (Tayo Ishikawa) | skatista elétrico e sempre ralado: curativos, tombos, "bora ralar" e o Sileighty que montou com dois carros mortos do ferro-velho |
| BANCHO BLAZE (Ryuji Kanzaki) | yankee das antigas: honra, orgulho, topete e a largada no sinal vermelho |
| BLUE CHIP (Reiji Saionji) | filho do presidente: ações, lucro e contratos, acha que tudo se compra; você é o "estagiário"; entra em pânico sob pressão |
| ALOHA TANK (Tetsuo Gonda) | grandalhão de camisa florida, motorista da família Kurogane: "o chefe mandou", karaokê, ameaça e pede desculpa na mesma frase |
| THUNDER LILY (Yuri Kudo) | líder de um bando de motoqueiras: ronco de escapamento, orgulho do bando, despreza riquinho |
| RIFF RAIDER (Joe Hayami) | roqueiro dos anos 90: a corrida é um show, com palco, solo, riff e bis |
| HUSH (Sora Kujo) | quase não fala: "…", "ok.", minúsculas, chuva e silêncio |
| SLOW BURN (Koji Arakawa) | preparador sem pressa: "calma, irmão", motor refrigerado a ar, filosofia de garagem |
| GUMSHOE (Danny Koga) | detetive noir: narra a noite como num romance, café frio, casos e suspeitos; você é o "garoto" |
| CHAMPAGNE (Kyoya Himuro) | número um dos hosts: galante e elegante, brindes, rosas e a próxima rodada por conta dele |
| REQUIEM (Elena Kurosawa) | vocalista de metal gótico: versos, refrão e velas; você é um "mortal" |
| REDLINE (Ryo Kazama) | ex-piloto de fábrica que hoje dá aulas de pilotagem: corrida limpa, a linha vermelha do conta-giros e o cuidado com os alunos (R343: no lugar do irmão, que saiu do jogo) |
| HORNET (Gigi Lange) | dublê de moto: zumbido no retrovisor, ferrão e adrenalina |
| LADY KNUCKLES (Lola Kurogane) | cobradora da família Kurogane: ameaça com doçura ("querido"), acerta contas e mostra o soco-inglês |
| TIN STAR (Cole Brannigan) | xerife de condado de folga: "forasteiro", multas, radar e jeitão de faroeste |
| BLACK LEDGER (Mirei Todoroki) | guarda-livros da família Kurogane: gelada e educada, anota tudo, juros e dívidas |
| GOLD FANG (Shin Kurogane) | herdeiro mimado: ouro, coroa, quer provar ao "velho" que merece a cidade |
| IVORY DON (Genzo Kurogane) | o patriarca: fala devagar e com autoridade, "no meu tempo", "meu filho", e faz propostas |

Os outros nove seguem com as vozes de antes, nas folhas compartilhadas (o vendedor de lámen, o caolho SILVER EYE, a gata mascarada e os demais). Todas as falas são originais e em português; as referências de personalidade são só de gênero, sem nomes ou personagens de outras obras.

| Momento | Onde aparece | Mínimo por rival |
| --- | --- | --- |
| Entrada | SMS flutuante em 3D acima da licença, depois do telefone tocar (às vezes em dois ou três balões) | 8 provocações |
| Você bate (rail ou trânsito) | corte com o rosto grande do rival rindo (o frio só debocha) e a frase, à esquerda | 6 deboches |
| Ficha do resultado | caixa de diálogo sob os rostos: deboche ou convite para a próxima quando ele vence, a fala de quem perdeu quando você vence | 3 de cada |

No **celular**, cada rival tem um repertório grande para cada momento do duelo, quase sempre provocando, se gabando ou reclamando:

| Momento | Tom | Mínimo por rival |
| --- | --- | --- |
| Ele larga perfeito | se gabando da largada | 5 |
| Muito na frente (DOMINANT ou 150 m ou mais) | deboche | 9 |
| Atrás (25 m ou mais), também na reta final quando está atrás | reclamando, ameaçando, dando desculpa | 8 |
| De vez em quando | conversa provocativa, a vida dele, reclamações, sem dizer quem está na frente | 13 |
| Ele passa você (sem estilo definido) | tchauzinho | 6 |
| Você passa ele (sem estilo definido) | incredulidade, desculpa, promessa de revanche | 6 |
| Ele passa você na velocidade (no grip, na reta, no vácuo, freando depois) | tchauzinho, contando como passou | 4 (todos têm 5) |
| Ele passa você de lado, em drift | se exibindo com a fumaça e o ângulo | 4 (todos têm 5) |
| Ele passa você em duas rodas | se gabando do equilíbrio | 4 (todos têm 5) |
| Você passa ele na velocidade | incredulidade, desculpa (o motor, o vácuo), promessa de revanche | 4 (todos têm 5) |
| Você passa ele de lado, em drift | espanto com a fumaça, deboche ou elogio forçado | 4 (todos têm 5) |
| Você passa ele em duas rodas | susto, "isso nem circo faz", raiva, sempre no jeito dele | 4 (todos têm 5) |
| Ele bate no rail ou no trânsito | culpando a pista, o trânsito ou o carro, fingindo que foi nada | 6 |
| Você bate nele | bravo, sarcástico | 5 |
| Ele bate em você | "foi mal" cínico, deboche | 4 |
| Lado a lado ou colado por alguns segundos | pressão | 5 |
| Reta final na frente | já comemorando | 4 |
| Começa a se exibir | "olha só isso" (menos AGENT WHEEL e NO NAME, que nunca se exibem) | 4 |

As ultrapassagens são **seis gatilhos diferentes**, conforme quem passou e como: na velocidade, em drift ou em duas rodas. O estilo é o do carro que passou, no instante da troca de posição; duas rodas vence o drift quando os dois acontecem juntos. Toda frase desses gatilhos diz como a ultrapassagem aconteceu, no jeito de falar de cada rival, e os seis dividem a recarga de cada lado (ele passando ou você passando). Se faltar frase de um estilo, valem as gerais de ultrapassagem.

Cada um dos seis gatilhos é um **leque próprio de frases** para cada rival (pelo menos 4; hoje todos têm 5), sorteado na hora: ser passado na velocidade, em drift ou em duas rodas, e passar na velocidade, em drift ou em duas rodas, cada um com o seu leque, sem repetir a mesma frase duas vezes seguidas.

São de 118 a 127 mensagens de celular por rival (4.899 no total nos 41 pilotos, 1.230 delas só de ultrapassagens, fora as versões de cada balão), e cada duelo usa só uma parte delas. As falas compartilhadas ficam em `src/battle/lines/phone-*.ts` e `src/battle/lines/pass-*.ts`; as dos onze rivais reescritos que ficaram e as dos vinte e um do segundo lote que ficaram (R340; BACKFIRE saiu no R343), em folhas próprias em `src/battle/lines/persona/` (32 folhas).

- **Celular:** embaixo da caixa do rival, alinhado à direita dela, aparece o ícone minimalista de telefone **sem o círculo em volta** (só o aparelho), vibrando e tocando um sininho, com ondas saindo dele. Os balões descem dele, também alinhados à direita. Depois vem o "digitando…" e a mensagem, como num app de mensagens, em estilo genérico e sem marca. Cada balão que chega toca um "pop-pop" curto de mensagem chegando, sintetizado pelo jogo.
- **Conversa ao vivo:** quando ele manda mais de um balão, o próximo nunca aparece de imediato. Ele "lê" o que mandou por um instante e volta a digitar, com o "digitando…" durando conforme o tamanho da frase e com uma variação natural. Cabem três balões na tela: no quarto, o mais antigo sobe e some, e os outros deslizam para cima. A caixa da próxima curva some enquanto os balões estão na tela e volta depois.
- **Variações:** um balão pode ter várias versões, sorteadas na hora, e pode trazer o seu nome da licença, a distância entre os dois ("já são 230 m") ou quanto falta ("faltam 2,4 km").
- **Quando:**
  - batida sua forte o bastante: o corte entra meio segundo depois, nunca durante a câmera de batida, com pelo menos 15 s entre um e outro e no máximo 4 por duelo;
  - cada gatilho espera um instante, o tempo de ele ver o que aconteceu e pegar o celular. Se o celular estiver ocupado e a notícia ficar velha, ela é descartada, e um gatilho mais forte (a reta final, uma batida) passa na frente de um mais fraco;
  - cada gatilho tem a sua recarga: passar ou ser passado de novo logo em seguida não repete a mensagem;
  - domínio: conta quando o humor está em DOMINANT ou quando ele está a 150 m ou mais na frente, mesmo que a cara do momento seja outra;
  - mensagens: uma de cada vez, com 6 s de folga depois que a anterior sai, no máximo 12 por duelo e nenhuma nos primeiros 8 s, exceto a da largada.
- O sorteio tem semente e evita as frases que aquele rival usou recentemente naquele momento, até metade do repertório, inclusive na revanche.
- **Emojis (R278):** como numa conversa de app de mensagens, parte das mensagens e das provocações de entrada traz emoji, no registro de cada rival e de acordo com o momento: cara de deboche quando ultrapassa, veia saltando quando é ultrapassado, careta depois da própria batida, um aceno na entrada. A agente tsundere bufa (😤🙄), o pai taxista manda joinha (👍🚕), o sonolento boceja (🥱💤). Os mais falantes usam muito, os frios quase nada e os mascarados quase nunca. A maioria vai no fim do último balão, alguns depois do primeiro, alguns em dobro, e de vez em quando um emoji vem **sozinho num balão**, desenhado maior. Quem já escrevia com emojis continua igual. A escolha sai do próprio texto, então a mesma mensagem sai sempre do mesmo jeito (`src/battle/emoji.ts`).
- O motor é puro (`src/battle/talk.ts`), e as caixas, o corte e o celular ficam em `src/ui/rivalTalk.ts`. Os sons (tema do rival, bipes de texto, toque e chegada de mensagem, entrada do corte) são sintetizados pelo próprio jogo.

**Vácuo (slipstream):** atrás do rival ou de um carro do trânsito no mesmo sentido, a até ~30 m e alinhado. Carrega em meio segundo e dá até +6% de velocidade máxima e mais aceleração. Vale para os dois carros e também no TIME ATTACK. Desde o R292, o visual segue o espírito do **NFS Underground 2**, com arte e textos originais:

- **Contador DRAFTING:** como os style points do NFSU2. Quando a carga passa de 60% acima de 150 km/h, aparece embaixo, no centro, uma etiqueta cromada **DRAFTING** entre chevrons que apontam para ela e acendem com a carga. Embaixo dela, os pontos sobem enquanto você fica no vácuo: 140 por segundo com carga cheia, até 60% a mais perto de 300 km/h, no máximo 3.000 por vácuo, contados de 10 em 10. Uma saída rápida (até 0,7 s, o carro da frente trocando de faixa) só pausa o contador. Ao sair do vácuo, o número vira um **+N dourado** e os pontos entram de verdade na skill chain como a skill DRAFTING (e na pontuação, quando a corrente confirma). Um vácuo de menos de 1,2 s ou uma batida não paga nada. Vale no TIME ATTACK e nos duelos, no lugar do antigo aviso SLIPSTREAM (`src/draftRun.ts`, `src/ui/draftMeter.ts`).
- **Túnel de vento:** um desfoque radial forte nas bordas, que entra mais na tela que o desfoque de velocidade e deixa o centro (onde está o carro da frente) nítido, com as bordas mais frias e escuras. Cresce com a carga (`POST.draftBlur` em `src/render/post.ts`). Por cima, uma vinheta fria em CSS fecha a tela; ela é mais forte na qualidade leve, que não tem pós-processamento.
- **Riscos de vento:** riscos curtos de ar saem estreitos da traseira do carro da frente, abrem num cone em volta do seu carro e passam por ele e pela câmera. Ficam mais rápidos e mais longos com a velocidade e mais claros com a carga, com a cabeça brilhante e a cauda apagando. Nunca descem para baixo do carro e somem antes de chegar colados na lente. O rival em vácuo ganha os mesmos riscos (`src/render/draftStreaks.ts`).
- **Câmera:** o campo de visão abre até 4° com a carga, como se o carro fosse puxado, e o ar dá uma trepidação leve, mais lenta e redonda que a tremida de velocidade (`DRAFT_CAM` em `src/render/camera.ts`).
- **Linhas de velocidade:** continuam brancas e crescem só um pouco no vácuo; quem faz o efeito agora é o túnel com os riscos.
- **Som do vácuo:** um sopro oco de túnel (duas faixas ressonantes de ar, com um leve tremor), que cresce com a força do vácuo e sobe um pouco com a velocidade, enquanto o vento aberto abaixa (o carro da frente tira o ar) (`slipstreamSound` em `src/audio/sfx.ts`). O contador tem sons próprios: ao começar, uma rajada de ar subindo com um baque grave, como se o carro fosse sugado; ao depositar, o ar soltando, um acorde de metais e dois sinos, mais cheio a partir de 1.500 pontos (`draft` em `src/audio/arcade.ts`). Eles substituem o duplo ping de carga cheia do R254.

**O rival:** a IA (`src/ai/`) tem linha de corrida, frenagem planejada e escolha de faixa pelo trânsito previsto. Troca de marcha sozinha mesmo nos carros de câmbio manual. Na frente, cobre uma tentativa de ultrapassagem enquanto há espaço para fechar a linha. Colado atrás, aproveita o vácuo ou escolhe o lado livre para passar. Quando perde contato, prioriza o ápice e abre a trajetória na saída da curva. Faz drift pelas mesmas regras que você (fumaça, faíscas e fogo pelo multiplicador, marcas de pneu e rastro das lanternas), passa de duas rodas em vãos estreitos e faz manobras de emergência. Erra raramente (frenagem atrasada, curva aberta, raspada, reação lenta e, às vezes, uma batida): bastante num novato D, quase nunca num S. A habilidade segue a dificuldade de 0 a 100 de cada rival, e o estilo dele a modifica (veja o elenco). Tem motor próprio, com volume pela distância, panorâmica e Doppler.

**Provocação ao volante (R236, R237):** quando abre muita vantagem, o rival começa a tirar onda com você.
- **Drifts ousados:** ele entra de lado em toda curva que der, mesmo pagando mais tempo por isso, e segura o drift por mais tempo.
- **Serpente de drift:** nas retas, desliza para um lado e vira para o outro, três a seis vezes seguidas, balançando de um lado da pista ao outro, com fumaça e marcas.
- **Duas rodas:** sobe em duas rodas por alguns segundos numa reta, só porque pode.
- Cada rival começa a provocar com a **sua vantagem** e tem o **seu número**:

  | Começa com | Rivais (número) |
  | --- | --- |
  | 60–75 m | BADDIE ANNIE (duas rodas), SILVER EYE (drift), TROUBLE & DOUBLE (os dois), KID SCRATCH (os dois), UNKNOWN GIRL (os dois), MISS BRAH (drift), THUNDER LILY (os dois), HORNET (duas rodas) |
  | 80–120 m | GOLDEN HOUR (drift), GOLD FANG (os dois), RIFF RAIDER (os dois), BANCHO BLAZE (duas rodas), ROSE RIVALZ (drift), CHAMPAGNE (drift), MIKE 777 (os dois), RACER V (os dois), BLUE CHIP (duas rodas), LADY KNUCKLES (os dois) |
  | 150–200 m | NASH RASH (duas rodas), ANGEL REVENGE (drift), ALOHA TANK (duas rodas), MERCANT MAN (duas rodas), REQUIEM (drift) |
  | 220–310 m | PATY SWAN (duas rodas), TIN STAR (drift), AGENT NITRO (drift), SLOW BURN (drift), MONSTER MOCHI (duas rodas), TAICHI SUZUKI (duas rodas), MAFUNI (drift), STRAIGHT A (duas rodas), GUMSHOE (duas rodas) |
  | 340–400 m | AKIRA AKIMOTO (duas rodas), NANA F. (drift), REDLINE (duas rodas), IVORY DON (drift), NAMELESS LEADER, o chefe (drift) |
  | nunca | AGENT WHEEL, NO NAME, HUSH e BLACK LEDGER, frios demais para isso |

- Os que fazem "os dois" alternam: serpente, duas rodas, serpente.
- **Limites:** só no duelo, acima de 100 km/h, nunca nos últimos 450 m, nunca logo depois de bater, errar ou desviar. Cada número espera espaço livre na faixa dele (sem trânsito por perto à frente nem logo atrás) e para quando o espaço acaba. Depois de cada número há uma pausa.
- A exibição custa tempo, porque o drift tira velocidade. Ela continua até a vantagem cair a 70% da que a começou, e nunca com você a menos de 45 m. Quem pressiona volta para a briga.
- Na caixa, o humor vira TAUNTING com aura roxa e faíscas, e ele faz cara de deboche; quando você o alcança, leva um tranco.
- O motor é puro (`src/ai/showOff.ts`), e a pilotagem fica em `src/ai/driver.ts`.

**Elenco:** os personagens das folhas de sprites do dono do projeto, todos em `src/battle/rivals.ts`.
- 38 rivais em cinco níveis, todos liberados desde o começo: **D** (novatos) 8, C 7, B 8, A 8 e S 7 (R339: seis saíram do jogo; R340: vinte e dois entraram, veja abaixo; R343: BACKFIRE saiu). Os cinco colegiais estão todos no D.
- Cada um tem uma **dificuldade de 0 a 100**, que sobe aos poucos pela ordem do RIVAL SELECT (no máximo 4 pontos de um para o outro), do MONSTER MOCHI (2) ao chefe (100). Ela define reação, precisão da linha, margem de curva e de frenagem, leitura do trânsito, frequência de erros, SP e precisão na largada.
- Cada um tem também um **estilo**, e cada nível mistura pelo menos seis (D, C, B e S têm os sete):

| Estilo | Como pilota |
| --- | --- |
| DRIFTER ドリフト | entra de lado nas curvas, linha um pouco mais solta |
| GRIP グリップ | quase não faz drift; linha limpa e curva um pouco mais rápida |
| FECHA A PORTA ブロック | defende a faixa, aceita passar mais perto de você e do trânsito |
| CAÇADOR DE VÁCUO スリップ | procura o vácuo de mais longe e puxa para ele com o dobro de força |
| LARGADOR ロケットスタート | largada muito mais precisa e reação mais rápida |
| IRREGULAR 暴走 | arrisca mais nas curvas e na frenagem, linha nervosa e quase o dobro de erros |
| CIRÚRGICO 精密 | linha precisa, um pouco de margem a mais e menos da metade dos erros |

- Cada rival tem um carro diferente, escolhido pela personagem:

| Nível | Rival | Dif. | Estilo | Carro |
| --- | --- | --- | --- | --- |
| D | MONSTER MOCHI | 2 | GRIP | MX-5 Miata verde-menta da mãe dele: a grade sorri como o gorro de monstrinho (colegial) |
| D | MERCANT MAN | 4 | GRIP | Ferrari 166 MM barchetta verde-escura, clássico de domingo de quem fecha a barraca de lámen |
| D | STRAIGHT A | 6 | CIRÚRGICO | 180SX azul-marinho, a cor do blazer do representante de turma (colegial) |
| D | ROSE RIVALZ | 8 | IRREGULAR | Dino 246 GTS rosa, presente do papai |
| D | GOLDEN HOUR | 10 | CAÇADOR DE VÁCUO | RX-7 FC dourado, das argolas da rainha do colégio (colegial) |
| D | TROUBLE & DOUBLE | 11 | FECHA A PORTA | Silvia S13 mostarda, a dupla expulsa da escola num drift car barato |
| D | KID SCRATCH | 13 | DRIFTER | Sileighty laranja, montado por ele com dois carros batidos (colegial) |
| D | BANCHO BLAZE | 14 | LARGADOR | Silvia S14 roxa, do líder yankee de topete (colegial) |
| C | BLUE CHIP | 16 | GRIP | Ferrari Roma azul-escura, comprada de manhã pelo filho do presidente |
| C | ALOHA TANK | 18 | FECHA A PORTA | Supra verde-escuro, do motorista da família Kurogane |
| C | THUNDER LILY | 20 | IRREGULAR | Fairlady Z (S30) roxo, da líder do bando de motoqueiras |
| C | RIFF RAIDER | 22 | LARGADOR | Testarossa preta, do roqueiro dos anos 90 |
| C | MAFUNI | 25 | DRIFTER | AE86 branco |
| C | HUSH | 29 | CIRÚRGICO | RX-7 Street grafite, do calado de cabelo nos olhos |
| C | SLOW BURN | 33 | DRIFTER | Porsche 911 Carrera RS branco, do preparador de motor refrigerado a ar |
| B | NASH RASH | 37 | FECHA A PORTA | o táxi MIAMI CAB 2001, do taxista veterano |
| B | GUMSHOE | 39 | GRIP | 300ZX cor de camelo, a do sobretudo do detetive |
| B | MISS BRAH | 41 | DRIFTER | Huracán amarelo |
| B | PATY SWAN | 45 | CIRÚRGICO | Ferrari 488 branca |
| B | CHAMPAGNE | 47 | LARGADOR | Ferrari 512 TR champanhe, do número um dos hosts |
| B | BADDIE ANNIE | 49 | CAÇADOR DE VÁCUO | Ferrari 812 |
| B | REQUIEM | 51 | DRIFTER | Countach 5000 QV roxo quase preto, da vocalista de metal gótico |
| B | MIKE 777 | 53 | IRREGULAR | Porsche 930 dourado, do mentor que dá lição a cada curva |
| A | ANGEL REVENGE | 57 | CAÇADOR DE VÁCUO | Temerario roxo |
| A | REDLINE | 59 | GRIP | Skyline GT-R R34 vermelho, do ex-piloto de fábrica que hoje dá aulas de pilotagem |
| A | HORNET | 61 | IRREGULAR | McLaren 570S âmbar, da dublê de moto |
| A | LADY KNUCKLES | 63 | FECHA A PORTA | Ferrari 288 GTO cor de latão, da cobradora da família Kurogane |
| A | NANA F. | 65 | CIRÚRGICO | NSX preto |
| A | TAICHI SUZUKI | 69 | GRIP | Sprinter Trueno AE86 cinza-chumbo, leve e só técnica (nunca no branco e preto) |
| A | TIN STAR | 71 | LARGADOR | Ferrari F430 vermelha de um leilão do condado, do xerife de folga (rival nunca dirige viatura) |
| A | SILVER EYE | 73 | FECHA A PORTA | Diablo amarelo |
| S | AGENT WHEEL | 77 | FECHA A PORTA | Aventador preto |
| S | BLACK LEDGER | 79 | CAÇADOR DE VÁCUO | Ferrari 458 sangue de boi, da guarda-livros da família Kurogane |
| S | AGENT NITRO | 81 | DRIFTER | RX-7 FD preto (Naomi Kirishima, tsundere) |
| S | RACER V | 84 | LARGADOR | SF90 vermelha, do ex-piloto voltando ao topo |
| S | GOLD FANG | 86 | IRREGULAR | Revuelto dourado, do herdeiro da família Kurogane |
| S | IVORY DON | 88 | GRIP | Ferrari 12Cilindri marfim, do patriarca da família Kurogane |
| S | AKIRA AKIMOTO | 90 | CIRÚRGICO | F40 |
| X | NO NAME | 93 | GRIP | Countach |
| X | UNKNOWN GIRL | 96 | DRIFTER | McLaren Elva |
| X | NAMELESS LEADER | 100 | CIRÚRGICO | McLaren F1 LM |

- **Fora do jogo (R339):** MERCANT MAN II, GAMER GT123, RYU DRAGON, RYAN MARTINEZ, ROYAL CLOWN e AGENT NITRO II saíram de vez: da galeria e do RIVAL SELECT, das falas (folhas próprias e compartilhadas), dos emojis, da exibição e de toda configuração (`REMOVED_RIVALS` em `src/battle/rivals.ts`). Os retratos, as folhas de sprites e os recortes deles estão em `source-assets/rivals/unused/` (os retratos do jogo em `unused/faces/<id>/`), fora do jogo publicado. Um save que escolheu um deles volta para o primeiro rival, e as vitórias contra eles são descartadas. Os rivais que ficaram mantêm a dificuldade e o estilo: a escada agora tem degraus maiores (11 → 24, 24 → 37 e 57 → 65), o nível C só tem o MAFUNI e o D mistura três estilos (o R340 fechou esses degraus).
- **Fora do jogo (R343):** BACKFIRE (Sho Kazama, Skyline GT-R R32) também saiu, do mesmo jeito: elenco, galeria, RIVAL SELECT, falas, emojis, exibição e configuração. O id foi para `REMOVED_RIVALS`, e um save com ele escolhido volta para o primeiro rival. Os retratos, a folha de sprites e os recortes estão em `source-assets/rivals/unused/`. REDLINE, o irmão dele nas falas, agora fala dos alunos da escola de pilotagem. Para a escada de dificuldade não abrir um degrau de 6 pontos, MAFUNI passou de 24 para 25 e HUSH de 27 para 29. O nível C ficou com seis dos sete estilos (sem caçador de vácuo).
- **Segundo lote (R340):** 22 rivais novos, das folhas de sprites que o dono do projeto deixou em `source-assets/rivals/_new` (renomeadas para `spritesheet - <Nome>.png`, recortadas em 12 expressões cada, com a subpasta numerada em `source-assets/rivals/<Nome>/` e os retratos em `dist/assets/faces/<id>/`). Cada um tem apelido (latino e japonês), nome verdadeiro, personalidade em todas as falas (folha própria em `src/battle/lines/persona/<id>.ts`), frase do cartão, emojis, exibição e o carro que combina com ele. Os cinco de uniforme escolar (MONSTER MOCHI, STRAIGHT A, GOLDEN HOUR, KID SCRATCH e BANCHO BLAZE, colegas do Colégio Hamakaze) estão todos no nível D. Os outros fecham os buracos da escada: duas turmas se cruzam nas falas, a família Kurogane (ALOHA TANK, LADY KNUCKLES, BLACK LEDGER, GOLD FANG e o patriarca IVORY DON, do C ao topo do S) e os irmãos Kazama (BACKFIRE no C, REDLINE no A). As 12 expressões do SLOW BURN usam a folha retocada, com o boné liso e sem cigarro ou fumaça.

- **Ficha no RIVAL SELECT:** rosto, nome, apelido, carro (com o ano), **DIFICULDADE** (um medidor em segmentos do verde ao vermelho, com o número), o SP e o **ESTILO**, em latim e japonês.
- **Ficha inteira no RIVAL SELECT** (R267): a ficha do rival é mais larga e avança um pouco sobre a área do carro. Os dados ficam numa coluna ao lado do rosto, com quebra de linha em vez de reticências. Nada fica cortado em 1280×720 nem em 1920×1080 (conferido nos 26 rivais).
- **Luzes do carro no RIVAL SELECT** (R270): na demonstração, o carro do rival acende os faróis (brilho na lente, os fachos e a mancha de luz no asfalto) e as lanternas traseiras (brilho vermelho e o facho de luz que fica para trás, mais fraco no drift), nos pontos medidos de cada carro. As luzes seguem o carro no grip, no drift e nas duas rodas e trocam junto com ele.
- **Rival estacionado (R332):** a demonstração com a câmera andando saiu. O RIVAL SELECT mostra o **carro do rival parado**, no modelo de alta resolução e na cor dele, num **estacionamento subterrâneo minimalista em 3D** (piso molhado escuro com as vagas, paredes e pilares escuros na névoa, a placa pontilhada **P B2** acesa na parede na cor do rival, ou vermelha para os rivais de cor neutra), em pose de foto: 3/4 de frente, nariz para a esquerda, câmera baixa, rodas da frente esterçadas, faróis acesos (`src/render/parkingStudio.ts`; o enquadramento em `src/renderer.ts`, `PARKING`). Se o modelo demora, o mesmo círculo de carregamento da seleção de carro gira onde o carro vai ficar. **R327:** a ficha do rival fica mais baixa (topo a 27u, era 13u), a faixa com a contagem "16/23 nome do rival" saiu e cada cartão do carrossel mostra o **modelo curto do carro** do rival (166 MM, F40, SILVIA S13…) no lugar do nome em japonês. (Antes do R332: atrás da ficha, a tela mostra **só o carro do rival escolhido**, no modelo de alta resolução, na cor dele e de perto, rodando na pista à noite. Ele alterna entre **dirigir** (costurando de leve entre as faixas), **fazer drift** (de um lado para o outro, com fumaça) e, **bem de vez em quando**, um trecho em **duas rodas** (nunca nos dois primeiros números e no máximo um a cada quatro). A câmera fica baixa, à frente e de lado, girando devagar da frente em 3/4 até o flanco; nas duas rodas ela recua e sobe um pouco para mostrar o carro inteiro. A lente fica um pouco abaixo da altura dos olhos, e o carro aparece **centralizado no espaço livre** entre o título e o carrossel (R271, conferido em 1280×720 e 1920×1080). Trocar de rival troca o carro na hora (`src/render/rivalDemo.ts`; o enquadramento fica em `src/renderer.ts`).)
- Quem você venceu ganha o carimbo **WIN**.
- Depois de vencer os 23, aparecem dois mascarados: **NO NAME** e **UNKNOWN GIRL**.
- Vencidos os dois, aparece o líder deles, o chefe **NAMELESS LEADER**.
- Os saves com os ids do primeiro elenco passam para quem ficou no lugar de cada um.

**Fim:** splash YOU WIN / YOU LOSE com o motivo (YOUR SP ZERO ou RIVAL SP ZERO, DISTANCE OVER, FIRST TO GOAL, LEFT BEHIND). Zerar o seu SP, por batida no rail, no trânsito, respawn ou contato por culpa sua, é sempre derrota: antes do resultado o placar é conferido pelas barras (quem ainda tem SP vence), e a caixa do rival mostra RIVAL WINS. Na vitória vem a capa de revista com manchete sobre o rival. Depois, a ficha do duelo com os dois rostos, a fala do rival sobre o resultado e as opções **REVANCHE**, **OUTRO RIVAL** e **MENU**.

**Rostos:** cada rival tem uma pasta `dist/assets/faces/<id>/` com um retrato por expressão, recortado da folha de sprites dele.
- As folhas ficam em `source-assets/rivals/spritesheet - <Nome>.png`. O recorte é feito por `python development/assets/crop-rival-sheets.py`, ou `--only=<id>,…` para só algumas.
- O script tira o fundo magenta, enquadra cada rosto e grava o `.webp` de 256 px. Também copia os recortes numerados para `source-assets/rivals/<Nome>/` e atualiza `index.json`.
- **Para pôr uma folha nova:** acrescente a grade e os nomes das expressões em `SHEET_SPECS`, no script, e o piloto em `rivals.ts`, com o mesmo id. Rode o script e o teste `tests/mood.test.ts`, que confere se todo rival tem as expressões.
- Se uma folha não tiver uma expressão, entra a mais próxima que ela tem (`EXPRESSION_FALLBACK`, em `src/battle/faces.ts`).
- Sua foto: `player.webp` (ou png ou jpg) em `dist/assets/faces/`, listado em `index.json` (`{"faces": ["player.webp"]}`). Sem foto, aparece a silhueta em linhas.

## Batidas e câmera de crash

Uma batida no trânsito **acima de 200 km/h** vira um **crash no estilo do Burnout 3**:
- o jogo entra em **câmera lenta** (20% da velocidade) por 2,2 s;
- uma **câmera de cinema** filma os dois carros no choque de um **ângulo sorteado** a cada batida: na frente, dos lados ou de trás em três-quartos, baixo ou do alto, numa lente mais longa, com uma órbita lenta, um leve zoom e um pouco de inclinação. Nunca usa a vista de perseguição de sempre;
- **faixas pretas de cinema** entram em cima e embaixo, com um **flash branco** e o título **CRASH!** com a velocidade da batida;
- faíscas, pedaços e o clarão do impacto voam em câmera lenta;
- o carro atingido voa de verdade (veja abaixo), e a câmera sobe com ele até a metade do caminho, para manter os dois carros no quadro;
- o som fica **abafado** e a música abaixa;
- o HUD sai da tela.

Depois o jogo volta para a câmera normal e para o controle do jogador. Durante o crash o volante fica reto, porque a câmera não está atrás do carro. O crash não se repete dentro de 6 s.

Os parâmetros ficam em `CRASH_CAM` e `crashShotFor` (`src/render/camera.ts`), o overlay em `src/ui/crashCam.ts`, e o tempo lento e o gatilho em `src/main.ts`.

### Reação das batidas (R338)

Em qualquer velocidade, a batida tem peso, no estilo do Burnout 3 (com efeitos próprios, procedurais):

- **Carro do trânsito:**
  - um toque leve (até 4,5 m/s de diferença) só o empurra de lado, e o motorista volta para a faixa endireitando o carro;
  - uma batida de verdade tira o carro de controle: ele é empurrado na direção do golpe e gira se a batida for fora do centro;
  - a partir de 11 m/s ele sai do chão, rodando e capotando, quica no asfalto (36% da velocidade de queda volta no quique) e desliza até parar sobre as rodas ou de teto, nunca de lado;
  - de lado rápido demais sobre as rodas (mais de 12 m/s), os pneus travam e ele capota;
  - bate no guard-rail e volta, e quem desliza por cima de outro carro o leva junto (reação em cadeia, curta);
  - os carros de trás desviam para uma faixa livre ou freiam atrás do acidente.
- **O seu carro:** a batida fora do centro dá um tranco de giro, e a batida de lado o empurra para o outro lado. Os dois somem em menos de meio segundo, e o controle volta na hora, além da perda de velocidade de sempre. A carroceria sacode nas molas, e a câmera treme conforme a força.
- **Efeitos:**
  - no choque, um leque de faíscas, clarão branco, cacos de vidro e lascas das duas pinturas;
  - faíscas enquanto o carro raspa de teto ou de lado, fumaça dos pneus enquanto derrapa e fumaça do motor amassado;
  - poeira e pedaços onde ele cai, e uma chuva de faíscas no guard-rail;
  - depois de uma batida forte, o capô do seu carro solta fumaça por alguns segundos;
  - sons próprios para a queda, a raspada, o guard-rail e o carro levado junto.
- **Determinístico:** tudo vem da batida e do passo fixo da física, sem sorteio. O resultado é o mesmo com o pool de corpos do trânsito ligado ou desligado, e no modelo antigo.

Os números ficam em `WRECK` (`src/wreck.ts`), a reação do seu carro em `HIT_REACTION` (`src/physics/vehicle.ts`) e os efeitos e o tranco da carroceria em `WRECK_FX` e `JOLT` (`src/render/wreckFx.ts`). O cenário headless `crash` (`development/headless/scenarios/crash.mjs`) bate a 240 km/h e de raspão a 150 km/h, filma o carro voando e mede o FPS e o JS por quadro.

## Como fazer drift

Como no OutRun 2: sem freio de mão, o drift sai da técnica. Entre na curva acima de **75 km/h**, esterçando, e:

1. **Toque no freio** com o acelerador pressionado (ou volte a acelerar em até 0,65 s). Segurar o freio por mais de 0,2 s é frenagem, não drift.
2. **Troca rápida (MT):** reduza e volte a subir a marcha, **Q → E, em até 0,45 s**. É a entrada mais forte, não perde velocidade e serve para trocar o drift de lado mantendo o combo.
3. **Redução e acelerador (MT):** reduza, esterce e acelere em até 0,75 s.
4. **Espaço:** atalho de toque (a tecla pode ser trocada em CONTROLES).

**Como o drift se comporta (R410)**, medido quadro a quadro num arcade de pista dos anos 90 e aplicado em `src/physics/director.ts` e `src/physics/handling.ts`:

- **Entra rápido:** a traseira abre até 35° em menos de meio segundo, passa um pouco do ponto e assenta. A entrada pelo freio custa cerca de 5% a 9% da velocidade; a troca rápida Q → E custa menos.
- **Fica baixo e perto (R417):** no drift a câmera desce, chega perto e põe o carro no canto de fora, com o horizonte quase reto. O nariz abre de 40° a 45° e a velocidade continua subindo.
- **Segura fluido:** com o acelerador no fundo o carro continua ganhando velocidade de lado. Mais volante para dentro abre o ângulo, menos volante fecha. Curva fechada e velocidade alta abrem mais o nariz. O drift faz curva mais fechada do que o grip.
- **Perdoa:** com a tecla presa até o fim, o carro encosta por dentro da curva e fica ali, sem bater. Perto da borda de fora, ganha um pouco mais de curva. Um freio leve fecha a linha sem encerrar o drift.
- **Gruda no grip:** a aderência cresce com a velocidade a partir de 160 km/h, até 22% a mais, como uma carga aerodinâmica de arcade. Curvas abertas são feitas no fundo sem escorregar; o drift é para as fechadas.
- **Sai limpo:** numa reta, solte o volante e o carro endireita em cerca de meio segundo, com um pequeno balanço para o outro lado. No meio de uma curva, soltar o volante mantém o drift (R417): para sair ali, vire para o lado contrário. Saia limpo para confirmar os pontos; uma batida perde o combo ainda não confirmado.

**Drift de ré (R419):** no meio de um drift, sem soltar o acelerador, **toque duas vezes no freio** (↓, Z ou S; LT ou L2; o pedal do volante) em até 0,75 s, ou segure. O carro gira até ficar de costas e continua ganhando velocidade.

- **Cada toque a mais** segura a ré por mais meio segundo. O limite depende da velocidade: de 0,35 s a 140 km/h até 2,2 s a 280 km/h. Depois o carro completa a volta e retoma o drift.
- **Abaixo de 140 km/h** não acontece: o freio é só freio. O toque de freio que inicia o drift também continua igual.
- Os rivais não fazem essa manobra.

**Saltos e giros (R418, R421):** as oito pistas têm relevos, e sete delas têm também pontes em rampa. São 58 saltos ao todo. Acima de 110 km/h o carro voa de 0,7 a 2,5 s, até 10 m acima da pista, e **gira sozinho em torno do próprio comprimento**: uma volta nos relevos, duas ou três nas pontes. Ele nivela antes de tocar e sempre pousa sobre as quatro rodas. Rivais fazem o mesmo.

- **No ar** o volante responde com menos força e escolhe o lado do giro. Rastros claros saem do carro, e a câmera olha para cima na subida e para baixo na queda.
- **No pouso** a suspensão comprime, saem poeira, faíscas e um clarão, e o controle vibra.
- **Não salta** quem passa devagar, em duas rodas ou numa curva muito forte. Num voo curto demais para uma volta inteira, o carro só salta.
- [Nota técnica](.docs/technical/track-frame-jumps.md)

**Carroceria e rodas (R410):** na curva em grip o nariz aponta para dentro e a carroceria rola para fora; na freada mergulha, na arrancada levanta. No drift as rodas da frente contraesterçam (`src/render/bodyMotion.ts`).

Os efeitos crescem com o tempo de drift, sem degraus:

- **Fumaça (R401):** jatos que o pneu joga e somem logo, sem nuvem parada na pista.
  - **Leques** brancos de pontas afiadas saem dos dois pneus traseiros, mais fortes no de fora da curva. Abrem em 0,3 s, chegam à altura do teto e se redesenham a cada 5 a 9 quadros, com riscos rentes ao asfalto embaixo.
  - **Colunas** de riscos verticais, de até 5,7 m, sobem do pneu de fora na entrada, nas trocas de lado e a cada 0,5 a 0,8 s num drift forte. Ficam paradas onde nasceram e somem em cerca de 0,36 s, de cima para baixo.
  - **Devagar** (até uns 60 km/h) só saem riscos finos. **Na largada patinando**, nuvenzinhas redondas ficam para trás. **Fora do asfalto**, poeira baixa na cor da areia.
  - **No drift segurado (R409, R410, R417)** a fumaça fica baixa e clara, rasgada para trás e para fora pelos dois pneus traseiros, sem esconder a pista. Ela acompanha o acelerador: aliviou o pé, ela diminui.
  - Os leques crescem mais um pouco nos primeiros 3,5 s de drift. Endireitou o carro, em meio segundo não sobra nada. Na curva peraltada tudo acompanha a inclinação da pista.
- **Calor dos pneus** (só o seu carro, na corrida): num drift longo os pneus esquentam aos poucos. Primeiro saem **faíscas**, depois **pequenas labaredas** e, no fim, o **fogo** completo, em cerca de 15 s a ×1 (mais rápido com multiplicador e stylish rank altos). Ao sair do drift o fogo continua queimando, cada vez menor, por uns 4 s.
- **Marcas de pneu** escuras e nítidas: cada faixa tem **três nervuras** ao comprido com uma hachura fina (R410), acompanha a inclinação da curva peraltada e escurece conforme o drift dura e **fica na pista**. Aparecem também em frenagens fortes e, mais leves, sob os pneus de fora numa curva forte em grip, e as rodas da frente deixam faixas mais finas e fracas em ângulos grandes. À noite a borracha só brilha em ângulo rasante, então não some no asfalto escuro. Dá para vê-las atrás dos carros no duelo do título, na foto da chegada, com a câmera ALTA e nas curvas.

A F40 é a mais arisca (passa do ângulo), a 458 Italia a mais equilibrada e a Aventador SVJ pesada e veloz. Os outros carros partem desses três temperamentos (`src/physics/handling.ts`):

- **Ariscos:** F430, F1 LM, Elva, 288 GTO, Dino 246 e Dino 246 GTS, 166 MM Barchetta, 911 Carrera RS, 911 Turbo (930), RX-7 FC3S, FD3S e FD de rua, MX-5 NA, Fairlady Z S30, Silvia S14, 180SX e Sileighty.
- **Equilibrados:** 488 Pista, SF90 XX, Roma, Testarossa, 512 TR, Huracán EVO, Temerario, 570S, 300ZX e NSX.
- **Pesados:** 812 Superfast, 12Cilindri, Revuelto, os dois Countach, Diablo SV, Skyline GT-R R32, Cab 2001 e as viaturas antigas.

A SF90 XX e a Revuelto aceleram mais forte; a F1 LM tem a maior velocidade final. O 911, leve e de motor traseiro, pendula nas curvas: entra de lado com um toque e pede correção cedo. O táxi é pesado e macio, escorrega muito e segura drifts longos.

## Duas rodas (Two-Wheel Driving)

Acima de **60 km/h**, segure o **Shift esquerdo** e aperte **← ou →** (no controle, empurre o **analógico direito** para o lado; o R3 também segura). O carro sobe nas duas rodas daquele lado em 250 ms, e a carroceria fica inclinada entre 35° e 45°, girando sobre as rodas que ficaram no chão. O lado fica travado: a direção pode ser solta, e as setas voltam a esterçar normalmente sem trocar de lado. **Soltar o Shift** (ou o analógico) desce o carro em 200 ms. Para inclinar para o outro lado, desça e suba de novo.

- **Para que serve:** o carro fica 30% mais estreito e passa por frestas no trânsito que não caberiam nas quatro rodas. Em troca, acelera 95% (a velocidade final não muda), freia 90%, esterça 85% e tem 85% da aderência lateral.
- **Equilíbrio:** sem barra e sem limite de tempo. Ziguezagues bruscos em velocidade muito alta e frenagens fortes desestabilizam o carro, que passa a balançar mais; dirigir com calma recupera. Abaixo de 40 km/h o carro desce sozinho.
- **Batidas:** um toque leve só balança, um moderado desestabiliza e uma batida forte derruba o carro em 400 ms. As regras de colisão são as de sempre, sem invulnerabilidade.
- **O drift tem prioridade:** um gatilho de drift desce o carro em 120 ms e o drift entra como antes. Para inclinar de novo, solte e segure o modificador outra vez. Reinício, troca de carro e respawn voltam às quatro rodas.
- **Efeitos:** faíscas e rastro do assoalho raspando do lado apoiado, fumaça só das rodas no chão, pouso com tranco e um puff de poeira, inclinação leve da câmera (1° a 4°, respeitando a opção INCLINAÇÃO NAS CURVAS), sons de transferência de peso, raspado e pouso, vibração própria no controle e o aviso **TWO-WHEEL DRIVING** no feed de manobras (sem pontos).

## Pontuação

Drifts, passagens raspando no trânsito, vácuo (a skill DRAFTING, que paga os pontos do contador ao sair do vácuo), velocidade máxima e checkpoints alimentam uma **corrente de skills** com multiplicador e um medidor de estilo de D a SSS. A corrente é confirmada quando você fica alguns segundos sem novas skills, e uma batida a perde. Além das entradas e trocas de lado, cada drift pode render **técnicas**: ANGLE KING (ângulo muito aberto por um tempo), STRAIGHT-LINE DRIFT (de lado numa reta), HAIRPIN HERO (num grampo), SWEEPER (numa curva longa), DOWNHILL DRIFT (em descida), APEX KISS (raspando a parte de dentro da curva), BULLET ENTRY (entrada acima de 230 km/h), FEINT (trocar de lado logo após a entrada), MANJI SWING (três trocas de lado em 4 s) e CLEAN EXIT (sair de um drift grande sem raspar). Os elogios na tela (SWEET!, MIDNIGHT MAGIC!, TOUGE LEGEND!, I FEEL THE NEED... FOR SPEED!…) aparecem na linha logo embaixo da caixa da corrente e são sorteados entre cerca de sessenta frases, em três níveis. Desde o R354, **YOU ARE THE DRIFT KING!** é uma delas: o primeiro drift de cada corrida que chega a 10 s (o ×5) a recebe com certeza, na hora e na frente de qualquer outra frase, no estilo das frases maiores. Depois ela também entra no sorteio do nível mais alto (S a SSS). A regra fica em `HYPE.kingAt` e `HYPE_KING` (`src/skills.ts`).

No HUD, o canto inferior direito tem um **mostrador só** (R400, `src/ui/raceGauges.ts`), com quase um terço da altura da tela. Ele é o **conta-giros**, de 0 (embaixo) até o fim da escala (às 3 h), com a potência e o número de marchas do carro. Em volta, à esquerda, corre o **arco das marchas**. Na troca, o número some, a **placa preta desliza vazia** até a marcha nova e o número volta, tudo em menos de um quarto de segundo. O ponteiro deixa um rastro de quatro posições e, na redução, mergulha e volta. Embaixo fica a **velocidade em sete segmentos**, sempre com três dígitos (`084`), e ao lado as **setas verdes**, que piscam para o lado da próxima curva, ou as duas juntas quando há perigo. A luz **REV** acende no corte de giro. No alto à esquerda, a **barra do trecho** mostra só os **km percorridos** e os **km que faltam** (sem o texto e a contagem até o checkpoint).

### Medidor de cada carro

Como nas máquinas japonesas de corrida em rodovia, **cada carro anda com o seu próprio medidor** (`src/ui/meters.ts`):
- **Estilo do painel do carro:** cor do mostrador, numerais, ponteiros, aro, luz de fundo e tipo de letra seguem a família e a época de cada carro. São desenhos originais, sem logotipos:
  - **CLÁSSICO ITALIANO** (F40 e Ferraris antigas): fundo preto, numerais creme, ponteiro laranja em lâmina e aro cromado.
  - **CONTA-GIROS AMARELO** (458, F430, 488, 812, SF90, 12Cilindri, Roma): conta-giros amarelo com ponteiro vermelho e velocímetro escuro.
  - **CUNHA DOS ANOS 80** (Countach e Diablo): luz verde, ponteiro fino laranja e números quadrados.
  - **PAINEL DIGITAL** (Aventador, Huracán, Revuelto, Temerario): tela escura com o arco aceso **na cor do carro**.
  - **MOSTRADOR PRATA** (McLaren F1 LM) e **TFT LARANJA** (570S, Elva).
  - **ESPORTIVO JAPONÊS 90** (Supra, RX-7 FD e FD de rua, Skylines R32 e R34, 300ZX, NSX): fundo preto, luz laranja e faixa âmbar antes do vermelho.
  - **MOSTRADOR BRANCO** (Silvia S13 e S14, 180SX, Sileighty, MX-5 NA) e **JAPONÊS CLÁSSICO** (AE86, 240Z, RX-7 FC).
  - **CINCO RELÓGIOS** (Porsche 911 e 930) e **V8 AMERICANO** (táxi e viaturas).
- **Até onde vai o velocímetro:** a última marca da escala é a **velocidade final do carro**, arredondada para baixo de 20 em 20 km/h. Assim, na velocidade final o ponteiro **chega na outra ponta** e para no **pino de batente**, logo depois da última marca, como nos carros japoneses com velocímetro até 180. A última marca sempre tem número: de 20 em 20 km/h até 240, de 40 em 40 acima disso, contando a partir do fim (20, 60, 100… quando o fim não é múltiplo de 40, como em muitos painéis de verdade). Exemplos:
  - a 166 MM vai até 260;
  - a Silvia S13 e a Crown Vic vão até 280;
  - a F40 e a 458 vão até 320;
  - o Aventador, a 812 e a F1 LM vão até 340.

  A velocidade exata aparece sempre no número digital.
- **Conta-giros do carro:** a escala vai cerca de 1.000 r/min além do giro máximo (a F40, os dois RX-7 FD, a 12Cilindri e o Revuelto até 10). A faixa vermelha começa 400 r/min antes do corte, e nos painéis que têm, uma faixa âmbar vem 1.000 r/min antes dela. As viaturas V8 vão até 7, e o Temerario até 11.

**Dinâmica dos ponteiros:** os ponteiros são mecânicos, cada um numa mola amortecida.
- O conta-giros responde rápido e passa um pouco do alvo antes de assentar: mais solto nos painéis digitais e no de corrida, mais pesado nos antigos.
- O velocímetro é mais lento e firme.
- Na troca de marcha, o conta-giros **despenca** e quica de leve no novo giro.
- No **limitador**, ele **tremula** com o corte de combustível, cerca de 11 vezes por segundo, até 320 r/min abaixo do corte.
- Os dois param nos batentes: não descem abaixo do zero nem passam do pino do fim da escala.
- **O velocímetro mostra a velocidade de verdade, marcha a marcha,** como num carro real e nos jogos de referência. Em cada marcha, quando o conta-giros chega no corte, a velocidade para de subir: o ponteiro do velocímetro **fica parado** no limite daquela marcha enquanto o conta-giros tremula, até você trocar. Ele só chega no fim da escala **na velocidade final, na última marcha**. Na F40, por exemplo, a 2ª vai até 132 km/h e a 5ª até 324.
- **Quando o farol de largada acende, o painel acorda:** os dois ponteiros varrem até o fim da escala e voltam (0,5 s subindo, um instante lá em cima, 0,55 s descendo), com os numerais acendendo, como o autoteste de um painel de verdade.

**MEDIDOR** em **OPTIONS › GAME SETTINGS**, no menu principal e na pausa:
- **DO CARRO** (padrão): o medidor de cada carro.
- **CORRIDA:** o medidor de competição, igual para todos, com fundo branco, numerais pretos, faixas âmbar e vermelha, arco e ponteiro vermelhos e ponteiros mais rápidos.

A escolha fica salva em `rosso-meter`. Nos dois casos, as escalas continuam as do carro.

O **ranking de estilo (stylish rank, D a SSS)** fica **oculto por padrão** durante a corrida, para a tela não ficar poluída. Nada foi apagado: a corrente de skills, os pontos e o rank no resultado continuam iguais. Para voltar a mostrá-lo na corrida, use **STYLISH RANK NA TELA → VISÍVEL** em **OPTIONS › GAME SETTINGS**, no menu principal ou na pausa. A escolha fica salva em `rosso-hud-style-rank`. A chave antiga `rosso-hud-style` é ignorada, então perfis que tinham o rank ligado voltam a vê-lo oculto.

O **TIME** fica no alto ao centro numa placa escura inclinada, como nas máquinas de rodovia: aba âmbar TIME, números grandes em itálico amarelo e centésimos menores; abaixo de 10 s a placa e os números ficam vermelhos e pulsam. O **SCORE** usa a fonte de sete segmentos. O aviso de **CHECKPOINT** e os segundos ganhos aparecem num cartão pequeno à direita, abaixo do ranking, no lugar da seta da próxima curva, e somem em poucos segundos.

### Gritos no drift longo

Como nos fliperamas clássicos, quando um drift dura muito, de vez em quando aparece uma **frase grande de incentivo**, com a linha em japonês embaixo. Desde o R353 o repertório é bem maior, e há um terceiro nível, o do rei:
- **No drift longo** (16 frases): GO!, GO! GO!, KEEP IT!, HOLD IT!, NO LIFT!, STAY SIDEWAYS!, PUSH!, MORE!, NICE ANGLE!, SMOOTH!, SIDEWAYS!, STYLISH!, CLEAN LINE!, BURN RUBBER!, SMOKE IT UP! e LOOKING GOOD!.
- **Num drift muito longo** (7 s ou mais, 14 frases): GO! GO! GO!, DON'T STOP!, FULL SLIDE!, ALL THE WAY!, UNSTOPPABLE!, KEEP GOING!, SMOKE SHOW!, PURE STYLE!, INSANE ANGLE!, ON FIRE!, SIDEWAYS MASTER!, TIRE SLAYER!, CROWD GOES WILD! e THAT'S HOW IT'S DONE!.
- **O drift épico, o do rei** (R353): quando o drift chega ao multiplicador máximo (**×5, 10 s**), sai **sempre** uma frase de rei, uma por drift, sem sorteio. A primeira de cada corrida é **LET'S GO!** (レッツゴー!). As seguintes são sorteadas, sem repetir a anterior, entre KING OF THE NIGHT!, LEGENDARY!, MIDNIGHT LEGEND!, NOBODY DRIFTS LIKE YOU!, DRIFT GOD!, BOW TO THE KING!, THE ROAD IS YOURS!, ABSOLUTE KING! e HALL OF FAME!. No R353 a primeira era YOU ARE THE DRIFT KING!; desde o R354 essa frase fica na caixa da corrente de skills (veja acima), no mesmo momento em que LET'S GO! aparece ao lado.

O texto segue o tipo das máquinas Wangan: itálico pesado e largo, cromado dourado com contorno preto e uma faixa de luz atrás, e a linha em japonês numa aba âmbar. As frases mais fortes vêm no cromado azul. A frase do rei é maior e tem cromado próprio: branco, ouro e magenta com contorno violeta e brilho rosa, a faixa de luz em violeta e ouro e a linha em japonês numa aba roxa com letras douradas; fica 2 s na tela, contra 1,3 s das outras. A frase entra com um soco, fica um instante e sai num risco. Ela aparece do lado de dentro do drift, na altura do meio da tela, longe do carro, dos medidores e da corrente de skills. Uma frase longa encolhe até caber no lado dela (48% da largura da tela; no meio, 90%), então NOBODY DRIFTS LIKE YOU! cabe inteira até em 1024 × 768.

**É raro e aleatório, de propósito:**
- só depois de **4 s no mesmo drift** (drifts curtos nunca mostram nada);
- a partir daí, em momentos sorteados, cada chance tem **45%** de mostrar uma palavra;
- no máximo **duas por drift**;
- pelo menos **11 s de silêncio** depois de cada uma, mesmo entre drifts diferentes;
- a mesma palavra nunca sai duas vezes seguidas.

Num drift de 6 s, a palavra aparece em cerca de um terço das vezes; num de 9 s, em mais ou menos metade. A frase do rei não entra nessas contas: ela não espera o silêncio de 11 s nem conta nas duas por drift, mas nunca cobre outra frase (espera a anterior sair e mais 0,2 s, e o sorteio normal fica quieto logo antes dos 10 s para deixar a tela livre). As regras ficam em `DRIFT_CALL` (`src/ui/driftCall.ts`), e o estilo em `.rh-call` (`src/styles/hud.css`).

A corrente de skills fica no alto, fora do carro. O nome da manobra aparece logo abaixo da leitura do ângulo, sem encostar nela. A única barra da caixa é a de ângulo (com o filete fino do tempo da corrente acima dela), e não há barra sob o nome. As animações seguem o estilo do *Forza Horizon*: cada skill entra deslizando com um soco, o nome abre com um risco de luz e a anterior sobe um pouco, encolhendo e esmaecendo. A mesma skill repetida empilha na linha (DRIFT ×3) com os pontos somando, e os pontos sobem rolando. O total da corrente e o multiplicador dão um soco a cada skill.

No canto inferior esquerdo fica o **câmbio em H** com as marchas do carro (4 a 7; o jogo não tem ré), ímpares em cima e pares embaixo, com a marcha engatada em vermelho. A caixa tem sempre o mesmo tamanho: com 6 a 8 marchas as bolinhas e os números ficam menores em vez de a caixa crescer. A cada troca, a bolinha passa pelo neutro, atravessa para a coluna nova e assenta com um tranco; AT ou MT aparece embaixo. Ao lado fica o **mapa** numa caixa quadrada fixa (150 × 150), de vidro escuro com grade fina, borda branca e a aba **GPS**, com o traçado numa linha clara e fina.

A tela de resultado mostra o **melhor stylish rank** alcançado na corrida, com a letra e o nome na cor do rank (por exemplo, SSS · SUPREME SIDEWAYS STYLE!!!).

### Classificação do resultado

| Classe | Requisitos (rota completa) |
| --- | --- |
| S | Chegar com 30.000 pontos, 3.300 m em drift, 10 desafios e no máximo 5 colisões. |
| A | Chegar com 15.000 pontos, 2.000 m em drift e 7 desafios. |
| B | Chegar com 6.000 pontos, 850 m em drift e 3 desafios. |
| C | Chegar sem cumprir os requisitos acima. |
| D | Tempo esgotado antes da chegada. |

A **classe da licença** sobe com o seu recorde: B a partir de 25.000 pontos, A a partir de 60.000 e S a partir de 100.000.

### CONTINUE? (R337)

Perdeu um duelo (OUTRUN ou POINT-TO-POINT) ou acabou o tempo no TIME ATTACK: a corrida congela atrás de um filme escuro e vem a contagem de fliperama.

1. **A derrota bate na tela** (1,4 s): YOU LOSE com o motivo e o rival (YOUR SP ZERO · VS …), ou TIME UP com o circuito e a distância percorrida.
2. **GAME OVER, CONTINUE? e um número enorme de 9 a 0**, um por segundo, com um anel que esvazia em volta. Do 3 para baixo o número e o anel ficam vermelhos e a borda da tela pisca. Embaixo: os créditos e PRESS ENTER TO CONTINUE (ou TO INSERT A COIN); no duelo, o rival zombando com o rosto dele; no TIME ATTACK, os pontos e o recorde.
3. **Com crédito**, Enter, A, ✕, R ou um clique gastam um crédito e começam a mesma corrida de novo (no duelo, o mesmo rival e o mesmo setup), com a acelerada do carro ao abrir o carregamento.
4. **Sem crédito**, o primeiro Enter põe uma ficha (1 crédito desde o R352) e o segundo continua. A contagem não para enquanto isso.
5. **Esc, B ou ○ adiantam** a contagem um número, como os botões do fliperama.
6. **Ninguém responde:** no fim do 0, um GAME OVER grande com o som final e, 3,2 s depois, o MODE SELECT.

A música da contagem é original e sintetizada na hora (`src/audio/continueMusic.ts`): uma figura curta em lá menor, com o pedal na oitava e a voz de cima descendo até o trítono (nunca uma escala cromática subindo). A cada número ela fica mais rápida (4, 6, 8 e por fim 12 notas por segundo), sobe um semitom e ganha camadas: arpejo quadrado do 7, chimbal e bumbo do 6, acordes diminutos de metais do 4, um alarme de dois sinos do 3 e um ruído subindo no 1. Uma vitória continua indo para a folha do duelo, e um GOAL para a capa e o resultado.

## Carros e trocas de marcha

Os valores abaixo são os **alvos implementados no jogo**, em km/h. As velocidades de troca e a resposta dos carros foram ajustadas para a mecânica arcade; não são recomendações para dirigir os veículos reais.

| Carro | Marchas | Limite no jogo | 1ª → 2ª | 2ª → 3ª | 3ª → 4ª | 4ª → 5ª | 5ª → 6ª | 6ª → 7ª | 7ª → 8ª |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Ferrari F40 | 5 | 324 | 78 | 126 | 179 | 239 | — | — | — |
| Ferrari Testarossa | 5 | 302 | 84 | 134 | 188 | 246 | — | — | — |
| Ferrari 512 TR | 5 | 308 | 86 | 138 | 192 | 250 | — | — | — |
| Ferrari 288 GTO | 5 | 306 | 80 | 128 | 182 | 242 | — | — | — |
| Ferrari Dino 246 | 5 | 290 | 82 | 130 | 182 | 236 | — | — | — |
| Ferrari Dino 246 GTS | 5 | 287 | 82 | 129 | 180 | 234 | — | — | — |
| Ferrari 166 MM Barchetta | 5 | 270 | 70 | 112 | 160 | 214 | — | — | — |
| Ferrari 458 Italia | 7 | 325 | 74 | 108 | 145 | 189 | 236 | 286 | — |
| Ferrari F430 | 6 | 315 | 78 | 119 | 166 | 220 | 277 | — | — |
| Ferrari 488 Pista | 7 | 335 | 76 | 111 | 149 | 195 | 243 | 295 | — |
| Ferrari 812 Superfast | 7 | 340 | 78 | 113 | 152 | 198 | 247 | 299 | — |
| Ferrari SF90 XX | 8 | 330 | 70 | 100 | 131 | 166 | 206 | 247 | 290 |
| Ferrari 12Cilindri | 8 | 340 | 72 | 103 | 135 | 171 | 212 | 254 | 299 |
| Ferrari Roma | 8 | 320 | 68 | 97 | 127 | 161 | 199 | 239 | 282 |
| Lamborghini Aventador SVJ | 7 | 350 | 80 | 124 | 171 | 218 | 269 | 312 | — |
| Lamborghini Countach 25th Anniversary | 5 | 304 | 84 | 134 | 188 | 246 | — | — | — |
| Lamborghini Countach 5000 QV | 5 | 300 | 84 | 134 | 188 | 246 | — | — | — |
| Lamborghini Diablo SV | 5 | 318 | 88 | 142 | 198 | 258 | — | — | — |
| Lamborghini Huracán EVO | 7 | 325 | 74 | 108 | 145 | 189 | 236 | 286 | — |
| Lamborghini Revuelto | 8 | 350 | 74 | 106 | 139 | 176 | 218 | 262 | 308 |
| Lamborghini Temerario | 8 | 343 | 73 | 104 | 136 | 173 | 214 | 257 | 302 |
| McLaren F1 LM | 6 | 355 | 88 | 134 | 187 | 248 | 312 | — | — |
| McLaren 570S | 7 | 328 | 75 | 109 | 146 | 191 | 238 | 289 | — |
| McLaren Elva | 7 | 326 | 74 | 108 | 145 | 190 | 237 | 287 | — |
| Toyota Sprinter Trueno GT-APEX (AE86) | 5 | 292 | 72 | 116 | 165 | 222 | — | — | — |
| Toyota Supra RZ | 6 | 318 | 80 | 126 | 176 | 232 | 284 | — | — |
| Mazda Savanna RX-7 (FC3S) | 5 | 296 | 74 | 120 | 170 | 226 | — | — | — |
| Mazda RX-7 Type R (FD3S) | 5 | 306 | 78 | 124 | 174 | 232 | — | — | — |
| Mazda RX-7 Street (FD3S) | 5 | 310 | 80 | 127 | 178 | 236 | — | — | — |
| Mazda MX-5 Miata (NA) | 5 | 282 | 70 | 112 | 160 | 214 | — | — | — |
| Nissan Fairlady Z (S30) | 5 | 286 | 72 | 116 | 164 | 220 | — | — | — |
| Nissan Skyline GT-R (R32) | 5 | 308 | 80 | 126 | 176 | 234 | — | — | — |
| Nissan Skyline GT-R (R34) | 6 | 312 | 78 | 122 | 170 | 224 | 276 | — | — |
| Nissan Silvia K's (S13) | 5 | 298 | 74 | 120 | 170 | 228 | — | — | — |
| Nissan Silvia K's (S14) | 5 | 300 | 76 | 122 | 172 | 230 | — | — | — |
| Nissan 180SX Type X | 5 | 296 | 74 | 120 | 170 | 226 | — | — | — |
| Nissan Sileighty | 5 | 298 | 74 | 120 | 170 | 228 | — | — | — |
| Nissan Fairlady Z 300ZX (Z32) | 5 | 310 | 80 | 128 | 180 | 238 | — | — | — |
| Honda NSX (NA1) | 5 | 310 | 80 | 128 | 180 | 238 | — | — | — |
| Porsche 911 Carrera RS | 5 | 300 | 76 | 122 | 172 | 232 | — | — | — |
| Porsche 911 Turbo (930) | 4 | 296 | 86 | 142 | 204 | — | — | — | — |
| Miami Cab 2001 (táxi) | 4 | 290 | 92 | 158 | 224 | — | — | — | — |
| Police Fairheaven LT '80 | 4 | 290 | 90 | 156 | 222 | — | — | — | — |
| Police Negotiator '80 | 4 | 292 | 92 | 158 | 224 | — | — | — | — |
| Police Phoenix 455 '71 | 4 | 300 | 96 | 160 | 228 | — | — | — | — |
| Police Crown Victoria '98 | 4 | 294 | 92 | 158 | 224 | — | — | — | — |
| Police Thunderbolt '96 | 4 | 298 | 94 | 160 | 226 | — | — | — | — |
| Police Urban '10 Enforcer | 5 | 302 | 82 | 130 | 184 | 244 | — | — | — |
| Police Saba V12 '95 | 6 | 305 | 76 | 122 | 170 | 222 | 270 | — | — |

Os clássicos, os japoneses, o 911, o táxi e as viaturas usam números de "arcade spec": rápidos o bastante para o relógio de todos os circuitos. O AE86 e o Silvia S13 são leves e soltam a traseira com facilidade; o Skyline, de tração integral, segura mais e pede mais força para sair de lado. Entre os clássicos, o 288 GTO (leve e turbo) e a pequena Dino 246 (V6, 1.080 kg) são os mais ariscos, a Testarossa e a 512 TR (largas, boxer de doze) são estáveis, e os dois Countach e o Diablo SV são pesados atrás. A Diablo SV tem a pintura amarela original com os grafismos SV, fixa na garagem. As viaturas são sedãs americanos longos e macios: escorregam muito e seguram drifts longos; a Urban '10 e a Saba V12, mais modernas, seguram mais.

Os japoneses dos anos 70 a 90 seguem o mesmo espírito: os três RX-7 têm motor rotativo (zumbido liso, giro alto, assobio de turbo e flutter), o Fairlady Z S30 é um seis em linha aspirado clássico, o MX-5 NA é um 1.6 de quatro cilindros aspirado, levíssimo e dócil, que pede velocidade carregada nas curvas, o Silvia S14, o 180SX e o Sileighty são turbo de quatro cilindros leves e fáceis de jogar de lado, o Skyline R32 tem tração integral e segura mais, o 300ZX é biturbo e estável, e o NSX (V6 aspirado, central) gira alto e é equilibrado. A 166 MM Barchetta, o spider de 1948, é a mais leve de todas (820 kg) e a mais lenta no fim da reta, e o 911 Turbo (930) tem só quatro marchas e entra de lado com facilidade.

### Polícia · パトカー

A oitava placa da seleção de montadora, **POLICE**, reúne sete viaturas numa categoria própria: Fairheaven LT '80, Negotiator '80, Phoenix 455 '71, Crown Victoria '98, Thunderbolt '96, Urban '10 Enforcer e Saba V12 '95. As pinturas são genéricas ("POLICE", números inventados, selos ilegíveis), sem nenhum órgão policial real; Fairheaven, Negotiator, Phoenix, Thunderbolt, Urban e Saba são marcas fictícias do autor dos modelos. A pintura é fixa (faz parte da textura), como no táxi e no 911. As barras de luz acendem e piscam em vermelho e azul durante a corrida (veja [Velocidade, luz e som](#velocidade-luz-e-som)). O táxi e as viaturas V8 usam um som de V8 americano de virabrequim cruzado, mais grave e irregular.

No **AT**, as trocas seguem o mapa de cada carro. No **MT**, a marcha limita a velocidade, trocas antecipadas reduzem a aceleração e a troca no ponto certo (o painel pisca) dá um pequeno impulso e pontos. As referências dos modelos reais e a origem dos modelos 3D estão em [docs/assets.md](docs/assets.md).

## Desenvolver e verificar

```bash
npm run typecheck
npm test
npm run build
```

| Comando | Finalidade |
| --- | --- |
| `npm ci` | Instala as versões registradas em `package-lock.json`. |
| `npm run typecheck` | Verifica os tipos com TypeScript. |
| `npm test` | Executa os testes com o runner nativo do Node e tsx (regras, pista, entrada, física com Rapier, trânsito, skills). |
| `npm run build` | Gera o JavaScript de produção e copia HTML, CSS e assets para `dist/`. |
| `npm start` | Serve a versão compilada em http://localhost:8080. |
| `npm run music` | Renderiza as 30 músicas eurobeat do projeto, que não vão mais no jogo (R423; a lista em `development/audio-studio/eurobeat/playlist.ts`) em `dist/assets/audio/music/*.mp3` e no manifesto `eurobeat.json`; o WAV fica em `source-assets/audio/music/`. `--only=id,id` renderiza só algumas faixas; `--out=<pasta>` faz uma prévia sem tocar nos arquivos do jogo; `--legacy --out=<pasta>` renderiza as quatro músicas de antes do R289. Precisa do ffmpeg. Só é preciso ao mudar a lista ou a composição: os arquivos já vêm prontos. Documentação em `development/audio-studio/eurobeat/README.md`. |
| `npm run music -- --menu` | Renderiza só a antiga música dos menus (R347, `MENU_SONG` em `playlist.ts`, estilo `select`) em `dist/assets/audio/music/` com os blocos e o manifesto `menu.json`, e o WAV em `source-assets/audio/music/`. Não mexe na rádio da corrida. |
| `npm run music -- --generate=N` | Gera N músicas eurobeat novas (R288) em `development/output/music/batch-<seed>/`, com catálogo e prévias do refrão. `--seed=` refaz um lote, `--seeds=a,b` escolhe músicas, `--style=` força um estilo (`--list-styles`), `--form=radio` faz cortes de 2 minutos, `--jobs=` define quantas renderizam ao mesmo tempo e `--dry` só planeja (títulos, BPMs, tons). Não mexe nos arquivos do jogo. |
| `npm run noir` | Gerador de jazz neo noir (R290), para os menus no futuro. Sem opções, renderiza a vitrine (uma música de cada clima) em `development/output/noir-jazz/showcase/`. `--generate=N` faz um lote novo, `--seed=`/`--seeds=` refazem músicas, `--mood=` força um clima (`--list-moods`), `--form=short` faz a forma de 36 compassos e `--dry` só gera o catálogo. Precisa do ffmpeg e não mexe nos arquivos do jogo. Documentação em `development/audio-studio/noir-jazz/README.md`. |
| `npm run track -- --style=mountain --seed=1` | Gera um **trajeto base** de pista para modelar depois (estilos `touge`, `mountain`, `coast`, `city`, `highway`, `bridge`, de pontes sobre o mar com laços circulares, `underground` e `elevated`, a avenida reta e plana sob um elevado da Ghost Line). Sai em `development/output/tracks/<nome>/`: mapa (`preview.png`/`.svg`) com trechos, km, grampos, túneis, altitude e velocidade estimada; `summary.md` com os números e os relógios sugeridos; `circuit.ts` com o código para `src/circuits.ts`. Segue as regras do projeto: sempre noite, trechos de 3 km ou mais, sem passagens perto demais. `--batch=8` gera várias opções; `--list` mostra os estilos. |
| `node development/models/optimize-props.mjs <pastaDownloads> development/output/props [id,...]` | Otimiza modelos de cenário baixados (R357, os vagões da Ghost Line), com os ajustes de `development/models/props.config.mjs`: gira para +Z, escala pelo comprimento real (ou pela largura, esticando até o comprimento), tira materiais (o interior do metrô), simplifica mais rodas e chassi, borra marcas em retângulos da textura, grava `<id>.glb` e uma versão leve `<id>-lod.glb` com texturas WebP e Draco, e `props-stats.json` com triângulos e tamanhos. Copie os GLB para `dist/assets/environment/`. |
| `node development/models/upgrade-textures.mjs dist/assets/models source-assets/models development/output/cars-hd` | Texturas dos carros mais nítidas a partir das fontes (R329/R334): acha cada textura pela imagem, sobe o jogador até 1024 px (`--hi`) e o LOD até 256 px (`--lod`), recodifica o resto da fonte em WebP 95 (`--quality`), respeita um teto de GPU por carro (`--budget=64` MB) e deixa como está o que foi editado antes. Não toca na geometria. `--survey` só mostra; `--only=id,id` limita. Copie os arquivos para `dist/assets/models` depois de olhar no jogo. |
| `node development/headless/run.mjs pause --serve --where=pause` | A pausa (R331): os quatro botões lado a lado sobre a corrida com os dados, as cinco abas com E, Q e clique, cada cartão com ícone, título, descrição e valor, um cartão aberto (valor mudado com as setas e devolvido), a tecla esperando o novo valor (ESC cancela), ESC de volta aos botões e o clique em RESUME. Falha com texto cortado pela tela ou pelo próprio cartão. Sem `--where`, também as OPTIONS do menu principal. |
| `node development/headless/run.mjs smoke --serve` | Roda o jogo no Chrome **headless** (sem janela), com capturas, FPS e erros de console. Desde o R350 o teste **toca o som do jogo** no PC; `--mute` o silencia. Cenários: `smoke`, `tour`, `sky`, `menus`, `cover`, `goal-cover` e `battle`. |
| `node --import tsx development/perf/traffic.ts` | Benchmark e equivalência do pool de trânsito (R295), no Node com o Rapier de verdade: 13 situações (cruzeiro, pé no fundo, devagar, parado, drift, zigue-zague no trânsito denso, batidas, contramão, serra, meia-volta, duelo, recomeços e trocas de circuito), com o pool ligado e desligado. Compara o tempo do passo, corpos e colliders e a assinatura de tudo o que o jogador sente; falha se a corrida mudar. `--seconds=60 --repeat=3 --runs=nome,nome --pool=on\|off --label=`. |
| `node development/headless/run.mjs memory --serve` | Sessão longa medida (R294): todos os circuitos `--laps` vezes, com heap, buffers, GPU por tipo (`?debug&meter`), censo de vazamentos, áudio e os processos do Chrome. Falha se a memória crescer da volta 2 em diante. `heap` diz quem segura o que cresce, `alloc` mede o lixo por quadro e `radio` confere a música em streaming. Opções em cada cenário. |
| `node development/headless/run.mjs loading --serve --game=race` | O NOW LOADING de verdade, sem pular (R299): capturas e os pixels que o aquecimento das sobreposições muda em cada quadro (deve dar 0). Com `warm --trace=true`, os programas de GPU que a primeira batida e o primeiro corte do rival ainda montam. |
| `node development/headless/run.mjs duel-screens --serve --rule=race` | NOW LOADING, VS e resultado do duelo com texto cortado em cada tela (R298); com `--win=1` o rival vence e a tela conferida é o CONTINUE? (R337). Mede também o apelido no quadro do rival ao subpixel (R340). `glyphs --text=…` confere se as fontes do jogo têm cada caractere japonês. |
| `node development/headless/run.mjs race-entry --serve` | Confere o fluxo do Arcade, a quantidade de rivais por modo, as skins sorteadas e a ausência de tráfego. |
| `node development/headless/run.mjs crash-ab --url=http://localhost:<porta>/?debug` | A mesma batida a 240 km/h medida em dois builds (R338): FPS e JS por quadro no cruzeiro, na batida e depois, só com o que os dois builds têm (`teleport` e `rearEnd`). Rode intercalado (antes, depois, antes, depois) para comparar um build anterior servido em outra porta. |
| `node development/headless/run.mjs crash --serve` | As batidas no estilo Burnout 3 (R338): batida por trás a 240 km/h e de raspão a 150 km/h, o carro voando, capotando e caindo, com o estado dos destroços a cada captura, FPS e JS por quadro no cruzeiro, com destroços e depois. |
| `node --import tsx development/rivals/check-voice.ts <id> …` | Confere a folha de falas de um rival (`src/battle/lines/persona/<id>.ts`) antes de registrá-la (R340): as mesmas regras dos testes (mínimos, tamanhos, tokens, versões, repetidas, como foi a ultrapassagem, emojis, palavrões, nomes proibidos). |
| `node development/headless/run.mjs circuit-shots --serve` | Refaz as prints dos cartões da CIRCUIT SELECT (R310): para cada circuito, uma corrida no trecho principal à noite, sem HUD, gravada em `dist/assets/ui/circuits/<id>.webp` (480 × 270). `--circuits=coast,miami` só alguns; `--try=0.2,0.45,0.6` captura vários pontos sem gravar, para escolher. |
| `node development/headless/run.mjs title-shot --serve --w=1920 --h=1080` | Refaz o fundo da tela de título (R341). O cenário monta um duelo OUTRUN contra AGENT NITRO no túnel da Infinita Underground Expressway: o rival começa atrás, o jogador entra na curva de 6.432 m com o drift de freada e a câmera fica à frente dos carros, na direção da pista, olhando para eles. Ele tira uma rajada sem HUD e grava o quadro com os dois carros mais de lado e mais juntos em `dist/assets/ui/title-drift.webp` (1920 × 1080). `--write=false` só tira as capturas; `--use=<arquivo>` grava outro quadro. |
| `node development/headless/run.mjs title-video --serve --frames=72` | Renderiza a intro do Deora II e do RD-02 e as fotos dos menus nas duas pistas. Grava o vídeo AV1 e H.264 e os WebP em `dist/assets/ui/`. |
| `node development/headless/run.mjs developer --serve` | Confere o OPTIONS › DEVELOPER (R344), em sequência. Desligado por padrão. No menu principal, seis grupos com DEVELOPER por último, e o medidor nos três níveis e nos quatro cantos sobre o menu. Salvo e de volta depois de recarregar (no título, "3D NÃO DESENHADO"). Na corrida, o completo com o gráfico; na pausa, as seis abas e os dois cartões. Procura texto cortado. `--fps=2500` (padrão) faz o A/B de FPS sem e com o medidor no mesmo ponto e mede o custo de cada atualização; `--fps=0` pula. |
| `node development/headless/run.mjs menu-music --serve` | Confere em sequência o R347, o R348, o R349 e o R351. No título, o GRAPHICS (ALTA sem nada salvo, ← → com a volta, o clique e a escolha de volta depois de recarregar). A música dos menus tocando depois da primeira tecla, com a posição andando, e ainda a mesma na MODE SELECT. O início do carregamento (`debug('menuStart')`): o corte e o rádio desligado. Na corrida, nenhuma música dos menus; dois drifts confirmados e um no rail. O DRIFT POINTS do resultado igual aos drifts confirmados e, de volta aos menus, a música recomeçando. Procura texto cortado no título e no resultado. |
| `node development/headless/run.mjs drift-calls --serve` | Todas as frases de drift na tela (R353), numa corrida por nível: cada frase dos três níveis (normal, forte e do rei) pelo `__rossoDebug.driftCall`, à esquerda e à direita. Mede a caixa (na tela, dentro do seu lado), o tamanho (o do CSS ou encolhido para caber), o cromado do rei e se a linha em japonês tem todos os caracteres na fonte do jogo; capturas da frase mais longa de cada nível e da primeira frase do rei. `--pool=normal,strong,king --shots=true` |
| `node development/headless/run.mjs drift-king --serve` | Drifts reais de mais de 10 s (R354), dirigidos por script na página (`__rossoDebug.drive` a cada quadro) na reta longa da via subterrânea, sem trânsito no curso livre. Registra cada frase lateral e cada frase da caixa da corrente quando aparece. Confere YOU ARE THE DRIFT KING! na caixa no ×5 do primeiro drift, embaixo da caixa e sem encostar na frase lateral, e LET'S GO! ao lado no cromado do rei, dentro da tela e do seu lado. Com `--drifts=2`, confere que o segundo drift de 10 s não repete o drift king na caixa. Tira capturas quando a frase assenta. `--at=3540 --entry=3660 --speed=144 --lane=-3.3 --hold=11.5` |
| `node development/headless/run.mjs title-screen --serve` | Confere a tela de título (R341, R342): texto cortado, as partes sem se encostar (as duas faixas, o logotipo e a linha em japonês, o PRESS; desde o R345, a série no degrau baixo da faixa clara, o crédito centrado na aba alta e nenhum selo), a print carregada em 1920 × 1080 e o vídeo. O vídeo precisa estar tocando, mudo, em loop, sem controles e com a print de poster; o cenário o acompanha por 12 s para ver o loop dar a volta e seguir, e mede o ritmo. Depois insere a ficha (CREDIT 03, PRESS … TO START, a moeda caindo) e clica no PRESS, que leva ao MODE SELECT. `--fps=2` faz o A/B/C (3D pulado, 3D desenhado embaixo do vídeo, só a print) e `--reduced=true` confere o movimento reduzido. Falha se algo der errado. |
| `node --import tsx development/tracks/bends.ts --circuit=underground` | Lista as curvas de um circuito, pela linha central do jogo: início e fim, lado, raio mínimo e quanto a curva vira (R341, para pôr uma cena numa curva). `--min=0.004 --len=60 --top=12` |
| `node development/headless/run.mjs garage --serve` | A garagem giratória da seleção de carro (R311): o carro girando, a troca de carro e de montadora, FPS, chamadas de desenho, texto cortado no quadro e rolagem lateral do menu; mede o nome curto em cima de cada um dos carros da fileira (R313: falha se passar da largura do cartão ou ganhar fundo). Antes, o loop da fileira (R320): os cartões chegam às duas bordas numa barra de largura total, o último carro fica à esquerda do primeiro, ← no primeiro vai ao último sem cartão cruzando a tela e ≫ volta; e o FPS com a fileira escondida e de novo à mostra. `--makers=3` (o padrão cabe nos 30 s do relógio). |
| `node development/headless/run.mjs timer --serve` | O relógio SELECT TIME (R317) na MODE SELECT até zerar (~50 s): o giro de entrada, o arco, o soco do número, o rastro, a luz, a pressa dos últimos 10 s, o vermelho e o tremor dos últimos, o piscar no zero e a escolha decidida; capturas de cada momento e o FPS na pressa. |
| `node development/headless/run.mjs wheel --serve` | O volante da MODE SELECT (R318), da ARCADE MODE (R303, R312) e da MAKER SELECT (R324): toque (R333: o ângulo quadro a quadro, sem tranco e sem passar do centro), segurar, cartões e medalhões parados (R321), arrastar, setas, roda do mouse e os pedais. |
| `node development/audio-studio/eurobeat/chunk-music.mjs --verify` | Refaz e confere os blocos de streaming da rádio (R294); `npm run music` já os gera. |
| `npm run bench` | Benchmark de FPS (R293) no Chrome headless e sem som, em 1920×1080: passa por todos os circuitos e pelos momentos mais pesados (trânsito, drift com fumaça, faíscas e fogo, vácuo, batida, pétalas, Miami, duelo) e falha se alguma cena ficar abaixo de 30 FPS (média ou 1% low). Grava `bench.md` e `bench.json` na pasta de saída. Rode depois de `npm run build`; leva uns quatro minutos. Opções em `development/headless/scenarios/bench.mjs` (`--scenes=`, `--governor=off --step=N`, `--quality=low`…). |
| `node development/specs/specs.mjs pending` | Lista os pedidos em aberto. `add`, `done`, `set`, `show` e `build` registram e fecham pedidos e regeneram `specs/`. |
| `npm install --prefix development` | Instala as dependências só das ferramentas (otimização de carros e PNG das prévias), sem mexer no `package.json` do jogo. |
| `node development/assets/make-menu-revs.mjs` | Recorta das gravações de motor as cinco aceleradas curtas dos menus (`dist/assets/audio/ui/ui-rev-*.mp3`) e registra no `audio-index.json`. Precisa do ffmpeg; rode de novo depois de `development/assets/prepare-assets.mjs`, que reescreve o índice. |

Com `?debug` na URL, um painel mostra a telemetria do drift (ângulo, alvo, fase, taxa de guinada) para afinar `src/physics/handling.ts` no navegador, e `window.__rossoDebug.teleport(distância, km/h)` leva o carro a qualquer ponto da pista (túneis, cenário). `?model=legacy` usa o modelo antigo, sem Rapier.

### Memória (R120, R294)

Burnout 3 e os Need for Speed da mesma época rodavam nos 32 MB de memória principal do PS2, com um orçamento fixo para cada coisa. O R294 trouxe as mesmas estratégias para cá, cada uma medida (`docs/verification.md`, R294; cada técnica explicada em [`.docs/technical/`](.docs/technical/README.md)):

- **Música em streaming** (a Crash FM do Burnout 3 e o EA Trax do NFS liam a trilha do disco por um buffer pequeno): a rádio decodifica só o bloco de 12 s que toca e os dois seguintes. A música ocupa de 14 a 21 MB, contra 61 a 66 MB da música inteira decodificada.
- **Descarte por evento** (o Burnout 3 monta cada evento e descarta o anterior inteiro): tudo o que sai de cena é liberado de uma vez, na GPU e na memória do navegador (`src/render/dispose.ts`):
  - **Troca de circuito:** o cenário antigo é descartado inteiro, com os buffers de instância dos objetos (R294; antes ficavam na GPU a cada troca), e o cache de materiais de cel-shading deixa de segurar seus objetos.
  - **Carros e menus.** Antes do título, uma tela de carregamento traz as imagens dos menus e prepara cinco carros, começando pelo salvo (R411). Os outros são preparados com o jogador nos menus, um por vez, e todos ficam prontos até a corrida começar. O jogo monta o cenário ao abrir a primeira vista 3D. Os cartões visíveis usam miniaturas WebP capturadas do jogo. Os modelos próprios do trânsito são preparados na primeira prévia ou corrida que exibe tráfego. O cenário headless `menu-load` verifica as requisições ao navegar pelo título, pela garagem e pela seleção de pistas.
  - **Rival e miniaturas:** os materiais próprios saem do cache quando não são mais usados, e a sombra do rival é liberada com ele (R294).
  - **Gravações de motor:** ficam decodificadas só as do carro atual e, no duelo, as do rival. Cada voz de motor reivindica as suas, e uma voz nunca solta as da outra (R294). Sons de interface, efeitos e as três gravações das aceleradas da seleção de carro ficam sempre carregados.
- **Orçamento medido** (os jogos de console mediam a memória de cada tipo contra um orçamento, nas versões de desenvolvimento): com `?debug&meter`, um medidor conta os bytes pedidos ao WebGL por tipo, e um censo lista as geometrias que ficaram na GPU sem uso, pelo nome. Foi assim que apareceram os dois vazamentos do R294.
- **Sessão longa medida:** o cenário `memory` dá várias voltas por todos os circuitos. Depois das correções, da segunda volta em diante, geometrias, texturas e áudio ficam iguais, os buffers ganham no máximo 4 e param, e o processo da GPU fica entre 1,15 e 1,33 GB (antes subia de 0,9 para 2,0 GB em 18 corridas).

`window.__rossoCoast.getState().renderer.memory` mostra geometrias e texturas vivas na GPU, quantos modelos detalhados estão carregados e o tamanho do cache de materiais; com `?debug&meter`, também os bytes por tipo (`bytes`). `__rossoCoast.audio()` dá as gravações decodificadas e os bytes de áudio e da música. Com `?debug&meter`, `__rossoDebug.leaks()` faz o censo.

### Taxa de quadros: 30 FPS no mínimo (R293)

O jogo garante 30 FPS em corrida de duas formas: deixando cada quadro mais barato e ajustando a carga sozinho quando o computador não aguenta.

- **Governador de quadros** (`src/render/frameGovernor.ts`): mede o tempo real entre os quadros das cenas de corrida. Se eles passam de 30 FPS, ele reduz a carga passo a passo:
  - primeiro a resolução de render, de 100% até 45% (na qualidade LEVE; na ALTA, desde o R330/R334, veja abaixo);
  - depois o multisampling da cena, o vidro fosco do HUD, a distância de desenho do cenário e do trânsito e a densidade da fumaça.
  
  Ele desce rápido: alguns quadros lentos em 2 s custam um passo, e abaixo de 20 FPS custam dois. Num drift ou com o rival ao lado, ele julga em 1 s. Ele sobe devagar: só depois de 8 s quase a 60 FPS e nunca acima da qualidade escolhida, que é o passo 0. Um passo abandonado logo depois de conquistado fica bloqueado por 12 s, 24 s, 48 s, até 2 minutos, para não oscilar. O passo encontrado fica salvo por qualidade, e a corrida seguinte já começa nele. A capa de revista é sempre fotografada na resolução cheia.
- **Quadros mais baratos.** O limite deste jogo é o número de chamadas WebGL que o processo da GPU traduz, não os pixels. Por isso:
  - a sombra de cada carro sai em uma ou duas chamadas, não em uma por peça (`src/render/shadowProxy.ts`);
  - malhas instanciadas que dividem uma geometria ganham cada uma o próprio VAO, sem reenviar o layout a cada quadro (`src/render/instanceGeometry.ts`);
  - as peças pequenas dos carros do trânsito só são desenhadas de perto (`TRAFFIC_DETAIL`);
  - as linhas de anime são desenhadas dentro do quadro WebGL, não num canvas por cima;
  - à noite, a leitura de oclusão do sol fica desligada;
  - as baforadas de fumaça invisíveis são descartadas no vertex shader.
- **Sem engasgos na primeira vez.** Todos os programas de shader da corrida, com a passada de sombra, são usados uma vez sob a tela de carregamento. A largada inteira é ensaiada durante o NOW LOADING: as câmeras da abertura e, no próprio painel da corrida, as luzes, os dígitos, o GO!, as placas e os letreiros de batida (R412). O ensaio fica por cima da tela com 0,2% de opacidade, o que não muda nenhum pixel dela, e o painel volta ao começo antes de a tela sair.
- **Carros montados uma vez só.** Na corrida, os 12 carros da garagem saem da placa de vídeo, mas continuam montados, e os rivais correm com eles. A volta aos menus só reenvia texturas. As imagens usadas para criar as texturas são descartadas depois do envio (R413, veja [Memória dos carros](.docs/technical/car-memory.md)).
- **HUD sem repintura a cada quadro.** Ponteiros, marcadores e contadores ficam em camadas próprias que o compositor move. Os estilos só são escritos quando o valor muda.

`npm run bench` mede tudo isso (veja `docs/verification.md`, R293). `__rossoCoast.getState().load` mostra o passo do governador e, com `?debug`, `__rossoDebug.load(passo, ligado)` o força.

### Qualidade ALTA mais nítida (R329, R330, R334)

Na qualidade ALTA a imagem parecia comprimida. Eram três causas: as texturas dos carros encolhidas no empacotamento, o filtro das texturas vistas de lado e o governador, que baixava a resolução até 45% e esticava a imagem. A ALTA agora troca algum custo de GPU por nitidez:

- **Texturas dos carros** (`development/models/upgrade-textures.mjs`): cada textura dos carros volta a uma resolução maior a partir da fonte do próprio carro (`source-assets/models/<id>.glb`), sem tocar na geometria, nas rodas nem nos materiais: só as imagens mudam, e a geometria Draco fica byte a byte igual. A textura é achada **pela imagem**, não pelo nome: cada imagem do jogo é comparada com as da fonte em miniatura e depois bloco a bloco (16 px). Uma textura editada antes do empacotamento (letreiro pintado por cima, pintura nova, cartaz apagado) difere em algum bloco e fica como está, então nada removido de propósito volta.
  - Carro do jogador e da garagem: até **1024 px** (eram 512), com um teto de 64 MB de textura na GPU por carro.
  - Trânsito, miniaturas e o rival enquanto o modelo grande não chega (LOD): **256 px** (eram 128).
  - Mapas sem fonte maior são recodificados da fonte no mesmo tamanho, em WebP qualidade 95 (o empacotamento usava 80–82, com blocos visíveis).
  - Ao todo, 323 mapas ganharam resolução e 350 foram recodificados em 91 dos 98 arquivos; 119 ficaram como estavam, por terem sido editados ou por não terem par na fonte. Os carros cuja fonte já é de 512 px (a primeira leva de Ferraris e Lamborghinis) só ganharam a recodificação. Os arquivos de antes ficam em `development/output/cars-r329-before/`, fora do build.
- **Filtro anisotrópico** (`src/render/sharpTextures.ts`): o asfalto, as encostas da serra, as paredes do túnel e todos os mapas dos carros usam o melhor filtro da GPU na ALTA (até 16×; era 4×). Na LEVE continua 4×.
- **Superamostragem:** a ALTA desenha acima da resolução da tela: **1,25×** num monitor comum (2400×1350 numa tela 1920×1080), a própria densidade numa tela HiDPI, até 1,75× (`RENDER_RATIO` em `src/renderer.ts`). A LEVE continua em 1×.
- **Governador na ALTA** (`HIGH_LOAD_STEPS` em `src/render/frameGovernor.ts`): devolve primeiro a superamostragem, depois tira o vidro fosco do HUD, parte da fumaça, distância de desenho e o multisampling, e só então um pouco de resolução, **nunca abaixo de 80% da tela** (antes ia a 45%). Na LEVE o governador continua como no R293.
- **Sombras:** mapa de sombra de 3072 px (era 2048).

**O custo, medido** (1920×1080, GPU integrada Intel do bench): num A/B intercalado com o governador parado, o piso novo (1536×864) deu 27–35 FPS nas cenas mais pesadas (costa, rodovia, duelo), contra 38–48 FPS no piso antigo (864×486). No `npm run bench` com o governador ligado e outros programas usando 6–18% da GPU, todas as cenas terminaram no último passo, entre 25 e 41 FPS; só a touge passou dos 30 FPS. A ALTA pode ficar abaixo de 30 FPS numa GPU modesta ou ocupada; para segurar 30 FPS, use a LEVE.

### Qualidade ULTRA (R335)

Uma terceira qualidade, acima da ALTA, em que nada da corrida é comprimido nem cortado, qualquer que seja o custo. O botão da barra e a linha QUALIDADE do OPTIONS (pausa e menu principal) percorrem LEVE → ALTA → ULTRA.

- **Resolução:** desenha em 1,5× a tela num monitor comum (2880×1620 numa tela 1920×1080), até 2× numa tela HiDPI.
- **Governador parado:** nenhum passo tira resolução, multisampling, distância de desenho, vidro fosco ou fumaça.
- **Multisampling** de até 8× (o que a GPU aceitar) e **sombra** em mapa de 4096 px.
- **Trânsito, miniaturas e o rival antes do modelo grande** com mapas de **512 px** (`<id>-lod-ultra.glb`, 45 carros, a mesma geometria da versão leve).
- **Texturas geradas do circuito** (asfalto, encostas, placas, paredes do túnel) com o dobro de pixels, até 2048 px; trocadas no meio de uma corrida, valem na volta aos menus.

**O custo, medido** (Costa Rossa EXPERT, 1920×1080, GPU integrada Intel da máquina de teste, A/B intercalado): ULTRA 16,3 e 15,8 FPS, contra 38,2 e 40,8 FPS da ALTA; 435 chamadas de desenho contra 346, e cerca de 380 mil triângulos contra 315 mil. A ULTRA não promete 30 FPS: é para GPUs mais fortes, ou para quem aceita o custo. Detalhes em `.docs/technical/ultra-quality.md`.

### Trânsito: pool de corpos e bolha (R295)

O trânsito tem dois lados. Os **carros lógicos** (`src/traffic.ts`) dizem quem é cada carro, onde está, a que velocidade e em que sentido. Eles andam todos, a cada passo, e são reciclados para a frente com seed. Os **corpos físicos** são o que o carro do jogador pode tocar no Rapier. Antes, cada carro lógico tinha um corpo a corrida inteira, mesmo a um quilômetro do jogador (no percurso expert, 36 corpos). Agora os corpos são um **pool** e uma **bolha** em volta dos carros pilotados (o jogador e, no duelo, o rival) diz quais carros precisam de um (`src/physics/trafficPool.ts`):

- **Pool:** os corpos são criados no preparo da corrida, sob a tela de carregamento. São no máximo 20, nunca mais que os carros do percurso, e nenhum numa estrada sem trânsito. Um corpo livre fica estacionado longe da pista e desligado do mundo. Ciclo: livre → reservado (preso a um carro e posto sobre ele, ainda sem contato) → ativo (contato ligado, um passo depois, já andando com o carro) → liberando (solto, desligado, estacionado, limpo) → livre. Se faltar corpo, o pool cresce de 4 em 4, e cada crescimento é contado e registrado. Nenhum carro que precisa de corpo fica sem.
- **Bolha:** a distância é medida **ao longo da pista**, não em linha reta, porque os laços da Shiosai passam perto de trechos que estão a quilômetros de distância. A zona **ativa** vai de 40 m atrás a 40 m à frente, e a **preparação** vai até 80 m. As duas bordas se afastam pela velocidade com que o carro e o jogador se aproximam, projetada em 1,5 s. A **retenção** dá 30 m a mais antes de soltar (histerese). Além disso, o carro fica só lógico. Um carro mantém o corpo por 2,5 s depois de uma batida e enquanto toca qualquer coisa. A bolha é julgada 20 vezes por segundo, e os corpos ativos seguem seus carros a cada passo.

Nada do que o jogador vê ou sente depende do pool. O desenho, os sons, as ultrapassagens, os quase-acidentes, o vácuo e a IA do rival leem os carros lógicos, e o renderizador já desenhava o trânsito com um pool de instâncias por quadro (R293). Com as mesmas seeds e os mesmos comandos, a corrida com o pool é **idêntica, passo a passo,** à corrida sem ele em 12 de 13 situações medidas. A exceção é o duelo, em que a diferença é a ordem de contato do Rapier e aparece igual quando se põe uma caixa a 9 km de distância no mundo sem pool (veja `docs/verification.md`, R295). O passo de física fica 35% a 60% mais barato com trânsito, e o mundo passa de 37 para 21 corpos.

Com `?debug`, o painel mostra os carros lógicos, os corpos presos (com o pico), os livres, os crescimentos e o tempo de cada parte, além de uma faixa da pista de −300 m a +900 m com a zona de cada carro (`A` ativa, `P` preparação, `R` retenção, `·` só lógico). `getState().trafficPool` traz os mesmos números, `__rossoDebug.trafficPool(ligado, faixa)` desliga o pool para comparar e `__rossoDebug.trafficCars()` lista os carros lógicos. Todos os parâmetros ficam em `TRAFFIC_POOL`.

### Organização

| Caminho | Conteúdo |
| --- | --- |
| `src/main.ts` | Laço principal, integração das telas, entrada, áudio e renderização. |
| `src/game.ts` | Regras: carros, câmbio, drift, desafios, checkpoints, cronômetro e classificação. |
| `src/circuits.ts` | Os oito circuitos: trechos, pista, faixas, relevo, túneis, relógio, escala de trânsito e os vagões na pista da Ghost Line. |
| `src/tracks/reino*.ts`, `src/world/reino*.ts` | Traçado e tema de cada reino (R403). As peças de cenário ficam em `src/procedural/kingdoms/`. |
| `src/render/hdri/` | O céu HDRI: o volume de nuvens, a receita de cada circuito e o shader que pinta o panorama (R404). |
| `src/obstacles.ts` | Os vagões parados na pista (R357): tamanhos, composições e as consultas que a física, a IA e o trânsito usam (sem DOM). |
| `src/stages.ts`, `src/courses.ts` | Trechos do circuito ativo e os cinco percursos (trânsito e relógio). |
| `src/paints.ts` | Paleta de cores da seleção de carro. |
| `src/track.ts` | Geometria da pista (curva, elevação, projeção mundo → pista), sem DOM. |
| `src/trackPieces.ts` | Peças do traçado (retas e arcos), rampa integrada e trechos por comprimento, usadas pelos circuitos e pelo gerador de trajetos. |
| `src/traffic.ts` | Trânsito com seed, nos dois sentidos, no passo fixo. |
| `src/physics/` | Rapier: corpo do carro, guard rails, diretor de drift, parâmetros por carro e o pool de corpos do trânsito com a bolha (`trafficPool.ts`, R295). |
| `src/skills.ts` | Corrente de skills e medidor de estilo. |
| `src/draftRun.ts` | O contador DRAFTING do vácuo (R292): pontos enquanto o carro fica no vácuo, pagos ao sair. |
| `src/twoWheel.ts` | Duas rodas: fases, equilíbrio, impactos, largura e penalidades de direção (sem DOM). |
| `src/input.ts`, `src/rumble.ts` | Teclado, controles e toque; vibração por ação no controle. |
| `src/world.ts`, `src/world/` | Estrada, portais, túneis (`tunnels.ts`) e um tema por circuito (costa, serra, cerejeiras, pontes da Shiosai, Miami, highway, o túnel da Infinita Underground, a avenida da Ghost Line): terreno, água e cenário. `sceneryLoader.ts` carrega os modelos de cenário com o decodificador Draco. |
| `src/renderer.ts`, `src/render/` | Carros, trânsito, câmeras (com o tranco de troca), materiais PBR (`pbr.ts`), luz volumétrica (`volumetric.ts`), pós-processamento (desfoque radial, túnel de vento do vácuo e fisheye), rastro das lanternas, riscos de vento do vácuo (`draftStreaks.ts`), linhas de velocidade estilo anime, pétalas de cerejeira no ar (`petals.ts`), efeitos, sol, atmosfera o céu HDRI de cada circuito (`hdri/`, `skyDome.ts`), a luz por dentro dos materiais (`subsurface.ts`), a cor (`looks.ts`, `colorGrade.ts`), o bloom (`bloom.ts`) e o estúdio da garagem giratória da seleção de carro (`turntableStudio.ts`, R311), o estacionamento do RIVAL SELECT (`parkingStudio.ts`, R332) e o filtro anisotrópico por qualidade (`sharpTextures.ts`, R329/R330) e as três qualidades com a ULTRA (`quality.ts`, R335). A memória e o desempenho do quadro também moram aqui: o descarte do que sai de cena (`dispose.ts`), a sombra em proxy (`shadowProxy.ts`), o governador de quadros (`frameGovernor.ts`, R293) e o medidor da GPU com `?debug&meter` (`gpuMeter.ts`, R294). |
| `src/audio.ts`, `src/audio/` | Motor híbrido (gravações + síntese, turbo, flutter, whine), efeitos (guard rail, Doppler, vento, grave, nitro), mixer com reverb de túnel, sons de menu (com as aceleradas curtas de motor), a música da contagem do CONTINUE? (`continueMusic.ts`, R337), a rádio eurobeat (músicas compostas no projeto e pré-renderizadas em MP3 por `npm run music`) e a música dos menus (`menuMusic.ts`, R347: um segundo rádio, só dela, desligado ao carregar a corrida). |
| `src/ui/` | Menus arcade, HUD, pausa (`pauseMenu.ts`, R331), o medidor de desempenho (`perfOverlay.ts`, R344), a tela CONTROLS (`controlsSetup.ts`, R336), resultado, capa de revista (`coverShot.ts`), onomatopeias (`onomatopoeia.ts`) e o contador DRAFTING com a vinheta do vácuo (`draftMeter.ts`). |
| `src/styles/` | CSS legível por tela. |
| `tests/` | Testes de comportamento. |
| `scripts/` | Build e servidor local. |
| `development/` | Ferramentas de apoio (não vão para o jogo): gerador de trajetos base (`tracks/`), estúdio de áudio com os dois geradores de música (`audio-studio/`: `eurobeat/` e `noir-jazz/`, para os menus futuros, cada um com o próprio README), testes headless sem som (`headless/`, com o benchmark de FPS, as medições de memória do R294 (`memory`, `heap`, `alloc` e `radio`), o NOW LOADING e o aquecimento do R299 (`loading` e `warm`) e as checagens de texto do R298 (`glyphs` e `duel-screens`), a entrada dos quatro modos do Arcade (`race-entry`) e as batidas do R338 (`crash`)), conferência das folhas de falas dos rivais (`rivals/check-voice.ts`, R340), pipeline de carros 3D (`models/`), medições de desempenho no Node (`perf/`), download e preparo de assets (`assets/`) e o banco de pedidos (`specs/`). Cada uma está documentada em `development/README.md`. |
| `.claude/skills/` | Skills do projeto, uma por tipo de pedido: pista nova, céu e luz, carro novo, assets e licenças, música, texto que cabe na tela, teste headless, specs e fechamento de pedido. Cada uma traz o roteiro e as lições dos pedidos parecidos. |
| `dist/assets/` | Assets de produção, créditos e textos de licença. |
| `docs/` | Física, origem dos assets, créditos e verificação. |
| `.docs/technical/` | Uma explicação por técnica de otimização (R297): o problema, a técnica, o código, os números medidos, como verificar e os limites. O índice (`README.md`) agrupa por área: física, quadro, memória, áudio, carregamento e medição. |

A pasta `dist/assets/` faz parte dos arquivos do projeto e o build preserva seu conteúdo. Para publicar em um host estático, envie **todo o conteúdo de `dist/`** após o build. O GitHub Pages usa a branch `gh-pages`, que só tem essa pasta: `npm run build` e depois `npm run publish:pages`.

## Créditos

Créditos completos: [docs/credits.md](docs/credits.md). Índice de licenças: [LICENSES.md](LICENSES.md). Uma cópia legível acompanha a distribuição em `dist/assets/CREDITS.txt`.

- Carros do jogador e dos rivais: fontes da [Garagem procedural](source-assets/procedural-cars/SOURCE.md). O trânsito usa os modelos próprios documentados nos [créditos](docs/credits.md).
- Cenário: Kenney e Quaternius, CC0 1.0. Poly Pizza, CC BY 3.0: “Telephone pole” (Poly by Google), “Japanese Stone Lamp” (Flopsi), “Torii Gate” (Hattie Stroud), “Low poly vending machine” (Anastasiia Ku), “Lifeguard Tower” (Daniel Doran) e “Cattail” (Poly by Google). Bétula, bordo de outono, píer, barco, capim alto e susuki da serra: Quaternius, CC0 1.0.
- Áudio: gravações CC0 (Freesound, OpenGameArt, Kenney). “Car tire squeal skid loop”, por audible-edge (Tom Haigh), loop de qubodup, CC BY 3.0.
- Three.js: autores do Three.js, MIT. Rapier: Dimforge, Apache 2.0. Draco: Google, Apache 2.0.
- Retratos dos rivais: folhas de sprites fornecidas pelo dono do projeto, recortadas por `development/assets/crop-rival-sheets.py`.
- Fontes: Barlow e Barlow Condensed (The Barlow Project Authors), Saira (The Saira Project Authors), Dela Gothic One (artakana), M PLUS 1p (The M+ Project Authors), Yuji Syuku (Kinuta Font Factory), Shippori Mincho B1 (FONTDASU) e DSEG7 (keshikan), todas SIL Open Font License 1.1.

All trademarks and copyrights associated with the manufacturers, cars, models, trade names, brands and visual images depicted in this game are the property of their respective owners. Ferrari, Lamborghini, McLaren, Toyota, Mazda, Nissan, Honda, Porsche, Ford, seus logotipos e os nomes dos veículos (Testarossa, Countach, Skyline, Silvia, RX-7, Fairlady Z, NSX, Crown Victoria e outros) pertencem aos respectivos titulares; não há vínculo com as fabricantes nem com os jogos de arcade usados como referência de estilo.
