# development/: ferramentas de apoio ao desenvolvimento

Nada aqui vai para o jogo publicado. O jogo (`src/` → `dist/`) não importa estes arquivos.

As ferramentas servem para:
- compor a música;
- desenhar pistas;
- testar no navegador em segundo plano;
- otimizar carros;
- baixar e preparar assets;
- registrar os pedidos.

Para cada tipo de pedido há uma skill em `.claude/skills/` que diz qual ferramenta usar e o que já se aprendeu em pedidos parecidos.

| Pasta | Ferramenta | Skill |
| --- | --- | --- |
| [studio/](studio/README.md) | Midnight Studio, os oito editores internos e a corrida de teste (`npm run studio`) | `rosso-validate-track` para pistas finalizadas |
| `tracks/` | Gerador de trajetos base (`npm run track`) | `rosso-new-track` |
| `audio-studio/eurobeat/` | Compositor, gerador em lote e renderizador do eurobeat (`npm run music`) | `rosso-music` |
| `audio-studio/noir-jazz/` | Gerador de jazz neo noir calmo, para os menus no futuro (`npm run noir`) | `rosso-noir-jazz` |
| `audio-studio/engines/` | Preparo de gravações de motor do catálogo (`npm run engines`) | |
| `headless/` | Jogo no Chrome headless e mudo: cenários, capturas, FPS, texto cortado, folha de contato | `rosso-headless-test`, `rosso-ui-text-fit` |
| `models/` | Pipeline dos carros 3D (gltf-transform, Draco, LOD, rodas) e dos modelos de cenário baixados (`optimize-props.mjs`, R357) | `rosso-new-car`, `rosso-assets-licensing` |
| `perf/` | Medições de desempenho no Node, sem navegador: o pool de trânsito (R295) com o Rapier de verdade | `rosso-finish-request` |
| `assets/` | Download e preparo de áudio e fontes, aceleradas dos menus, retratos dos rivais | `rosso-assets-licensing` |
| `rivals/` | `check-voice.ts`: confere a folha de falas de um rival antes de registrá-la (R340) | `rosso-finish-request` |
| `specs/` | Banco dos pedidos e gerador de `specs/` | `rosso-specs` |
| `output/` | Saída das ferramentas (ignorada pelo git) | |

A skill `rosso-sky-lighting` cobre o céu e as luzes, que são código do jogo (`src/render/atmosphere.ts`, `hdri/`, `looks.ts` e afins). A skill `rosso-finish-request` é o roteiro para fechar qualquer pedido.

## Instalação

As ferramentas de Node sem dependência rodam direto: specs, headless (Node 22+, Chrome instalado), gerador de pistas e os dois geradores de música (esses três via `tsx`, do projeto; as músicas precisam do ffmpeg no PATH).

`models/` e as capturas em PNG usam pacotes próprios, instalados uma vez nesta pasta. Assim o `package.json` do jogo continua só com o que o jogo usa:

```bash
npm install --prefix development     # @gltf-transform/*, draco3dgltf, meshoptimizer, sharp
```

Música, menus e preparo de áudio precisam do **ffmpeg** no PATH. O subset de fontes precisa de um Python com fontTools e brotli (`ROSSO_FONT_PYTHON`). Os retratos dos rivais precisam de Pillow e numpy.

## tracks/: gerador de trajetos base

```bash
npm run track -- --list
npm run track -- --style=mountain --seed=1 --batch=8          # 8 opções para escolher
npm run track -- --style=touge --seed=4 --name=nova-serra --names="A,B,C,D"
npm run track -- --style=bridge --seed=10 --name=shiosai     # a Shiosai Skyway (R287)
npm run track -- --style=underground --seed=2 --name=underground   # a Infinita Underground Expressway (R305)
npm run track -- --style=elevated --seed=1 --name=ghostline     # a Ghost Line (R357)
node --import tsx development/tracks/clock.ts underground highway [--traffic]   # relógios contra uma volta da IA
node --import tsx development/tracks/clock.ts reino-gelo --walls   # onde a IA bate e onde o carro salta (R410)
node --import tsx development/tracks/clock.ts reino-gelo --pack   # quatro rivais da largada ao fim: tempos, drift, saltos, giros, batidas (R410, R421)
node --import tsx development/perf/handling.ts --circuit=forja-solar --at=3600 --kmh=250 [--wheel=line|full|tap] [--trace]   # drift e grip medidos em passo fixo (R410)
node --import tsx development/tracks/bends.ts --circuit=underground [--min=0.004 --len=60 --top=12]   # as curvas de um circuito (R341)
node --import tsx development/tracks/map.ts reino-selva   # mapa, perfil de altura e cruzamentos de um circuito do jogo (R403)
```

**Opções:**

| Opção | Efeito |
| --- | --- |
| `--style` | `touge`, `mountain`, `coast`, `city`, `highway`, `bridge` (pontes sobre o mar, R287), `underground` (túnel sem fim, R305) ou `elevated` (avenida sob a linha de trem elevada, R357) |
| `--seed` | Mesma seed, mesma pista |
| `--name` | Id e pasta |
| `--stages` | Número de trechos |
| `--stage-length` | Comprimento de cada trecho, em m |
| `--names` | Nomes dos trechos |
| `--batch` | Várias seeds |
| `--out` | Pasta de saída |

**Saída** em `development/output/tracks/<nome>/`:

| Arquivo | Conteúdo |
| --- | --- |
| `preview.png`, `preview.svg` | Mapa colorido por trecho, km, START/GOAL, checkpoints, grampos, laços (◎), túneis sugeridos, perfis de altitude e de velocidade estimada, e o painel com os números |
| `summary.md` | Comprimento, grampos e laços por trecho, raio mínimo, rampa máxima, descida ou altura do tabuleiro, passagem mais próxima, tempos estimados por trecho, relógios sugeridos por percurso, túneis, área |
| `circuit.ts` | O código no formato de `src/circuits.ts` (trechos, perfil, faixas, peças comentadas por trecho, relevo, cursos com relógio e a entrada de `CIRCUITS` comentada) |
| `plan.json` | O plano inteiro, para modelar em cima |

**Como funciona** (`generator.ts`, puro e com seed):
- A pista é feita de **motivos**: reta, curva longa, S, sequência de S, grampo, escada de grampos, grampo duplo, laço, chicane, ondulado e curva de via expressa.
- Cada motivo vira peças do jogo (`[reta, raio, graus]`, `src/trackPieces.ts`), as mesmas que `circuits.ts` usa. A linha central conferida é a que o jogo constrói (`pieceHeading` + `createTrack`).
- A cada motivo, uma grade espacial confere a folga para as passagens anteriores. Um motivo que não cabe é trocado; se nada couber, o gerador volta atrás. Uma seed que não fecha passa para a próxima, registrada em `skipped`.
- As regras do projeto entram no traçado:
  - sempre noite;
  - trechos de 3 km ou mais;
  - nenhuma passagem a menos de 2 × `railOffset` + 40 m de outra (`tests/circuits.test.ts`);
  - nas descidas, a receita da Hanafubuki por trecho;
  - uma seed cujo traçado **construído** (com as transições suaves do jogo) passa perto demais de si mesmo é pulada e vai para `skipped`.
- **Estilo `bridge` (R287):** pontes altas sobre o mar, com quatro faixas e sem trânsito.
  - **Motivos próprios:**
    - `loop`: um laço circular em forma de buraco de fechadura. A pista abre para o lado de fora, contorna um círculo de raio constante (56 a 66 m) por 200 a 250 graus e volta para dentro, com virada líquida de 150 a 170 graus. Um círculo inteiro cruzaria a própria pista, e o jogo não tem viaduto sobre viaduto; com a abertura e a volta, a entrada e a saída passam a 60 m ou mais uma da outra;
    - `span`: a reta longa (400 a 560 m) de um grande vão;
    - `snake`: três ou quatro curvas fechadas alternadas;
    - `island`: uma curva calma e longa, onde cabe um túnel.
  - **Receita:** cada trecho tem um vão e laços. Os trechos 2 e 4 têm uma ilha, porque com tantas curvas fechadas não sobra trecho calmo para um túnel.
  - **Relevo (`kind: 'bridge'`):** o tabuleiro fica a 30 m do mar, com uma lombada de 14 a 22 m sobre cada vão. Sobre cada túnel sugerido há uma descida de 13 a 17 m até a ilha. Os túneis nunca ficam a menos de 650 m de um vão.
  - **Contagem:** os laços aparecem na prévia e não contam como grampos. A rampa máxima entra no resumo, e `spanRanges(plan)` dá os trechos de cada vão para o cenário.
- **Estilo `underground` (R305):** uma via expressa num túnel só, três faixas de mão única, poucas curvas.
  - **Motivos próprios:**
    - `tube`: uma reta longa (0,9 a 1,5 km) que termina numa curva quase reta (raio de 1,8 a 2,6 km, 3 a 7 graus);
    - `kink`: o S curto e acidentado, com duas curvas de raio 170 a 240 m e 38 a 58 graus, em sentidos opostos.
  - **Receita:** em cada trecho, reta, S e reta; no último, reta e S, e o que falta até a chegada.
  - **Relevo (`kind: 'underground'`):**
    - a pista desce da rua até 14 m de profundidade nos primeiros 500 m e sobe de volta nos últimos 450 m (`UNDERGROUND_RAMP`);
    - cada S ganha três trancos: afunda, sobe e afunda de novo, até 3,6 m;
    - cada trecho do meio mergulha 8 a 12 m no meio da sua reta mais longa, a pelo menos 350 m das linhas de trecho (o rio e o canal).
  - **O túnel sugerido** é um só: vai de onde o teto passa sob a rua até onde volta à rua (a pista na metade da profundidade).
  - **Os relógios** usam as margens da Neon Highway.
- **Estilo `elevated` (R357):** a avenida de cidade americana sob o elevado da Ghost Line. Quatro faixas, quase plana, com poucas curvas.
  - **Receita:** em cada trecho, uma reta longa (`tube`, 0,9 a 1,5 km), uma curva longa e suave para o drift (raio de 290 a 490 m) e outra reta; nada fechado.
  - **Relevo (`kind: 'flat'`, sem lombadas):** só uma ondulação de 0,3 m. A ponte do porto da Neon Highway (uma lombada de 20 m) só entra nos estilos com lombadas (`bumpsPerKm > 0`).
  - **Os relógios** usam as margens da Costa Rossa.
- **`clock.ts` (R305):** a volta inteira da IA no Node, com a física do jogo, para cada circuito pedido. Mostra o tempo por trecho e a razão relógio ÷ tempo da IA de cada percurso. Com `--traffic`, faz uma volta por percurso, com o trânsito dele. Compare a razão com a de um circuito parecido (lição do R287).
- **`handling.ts` em `development/perf` (R410):** o laboratório da dirigibilidade. Faz a mesma curva em grip e em drift, em passo fixo, e imprime tempo até 15°, 25° e 35°, pico, ângulo segurado, velocidade perdida e retomada, tempo de saída e batidas. `--wheel=full` segura a tecla o drift inteiro e `--wheel=tap` alterna toque e soltura, como no teclado.
- **`map.ts` (R403):** desenha o circuito como o jogo o constrói (`map.svg` e `map.png` em `development/output/tracks/<id>-map/`) e imprime extensão, alturas, rampas, raio mínimo e inclinação. Nos circuitos em níveis, lista cada cruzamento com a distância em planta e a altura livre entre os dois níveis.
- O **envelope de velocidade** (ponto material com orçamento de curva, freio e motor, gravidade na rampa) está calibrado na Hanafubuki: ~315 s, contra os 311 s usados no R276.
- Os **relógios sugeridos** usam as margens do circuito de referência do estilo, lidas dos cursos do jogo.

`render.ts` desenha a prévia e escreve o código. `tests/track-generator.test.ts` confere:
- a seed;
- as regras em todos os estilos;
- a receita das descidas;
- a receita das pontes (laços e vão em todo trecho, ilhas nos túneis, pista sempre sobre o mar);
- a calibração (os relógios sugeridos para a própria Hanafubuki voltam os relógios dela);
- que o `circuit.ts` gerado, carregado como módulo, constrói exatamente o traçado e o relevo planejados.

## audio-studio/: geradores de áudio

Os geradores de música e de sons de motor ficam juntos no [estúdio de áudio](audio-studio/README.md).

| Subpasta | Gerador | Comando | Saída |
| --- | --- | --- | --- |
| `audio-studio/eurobeat/` | Eurobeat no estilo Initial D (R288) e as músicas da rádio do jogo (R289) | `npm run music` | o jogo (`dist/assets/audio/music/`) e os lotes em `development/output/music/` |
| `audio-studio/noir-jazz/` | Jazz neo noir calmo para os menus no futuro (R290) | `npm run noir` | só `development/output/noir-jazz/` |
| [`audio-studio/engines/`](audio-studio/engines/README.md) | Bancos de gravações de motor | `npm run engines` | `dist/assets/audio/engine/recorded/` |

O noir importa do eurobeat os filtros, os osciladores e o medidor de loudness (`../eurobeat/eurobeat.ts` e `../eurobeat/synth.ts`). Os dois arquivos não podem mudar o som: o `--legacy` do eurobeat reproduz as quatro músicas antigas byte a byte.

### audio-studio/eurobeat/

A documentação completa está em [audio-studio/eurobeat/README.md](audio-studio/eurobeat/README.md): linha de comando, estilos, forma, composição, síntese, mix, títulos, seeds, como trocar as músicas do jogo e como criar um estilo.

```bash
npm run music                                   # as músicas do jogo (playlist.ts), com ffmpeg
npm run music -- --generate=12                  # lote novo em development/output/music/batch-<seed>/
npm run music -- --generate=8 --style=hyper     # um estilo só (--list-styles)
npm run music -- --legacy --out=<pasta>         # as quatro músicas de antes do R289, idênticas
node development/audio-studio/eurobeat/chunk-music.mjs --verify   # só os blocos de streaming (R294), conferidos
```

**Blocos de streaming (R294).** A rádio do jogo toca cada música em blocos de 12 s, sobrepostos 0,5 s de cada lado (`dist/assets/audio/music/chunks/<id>-NN.mp3`, com `chunks` no `eurobeat.json`). `chunk-music.mjs` corta os blocos do master WAV na amostra exata e codifica como a música inteira (LAME 192 kbps, com o cabeçalho gapless). `npm run music` já roda o corte depois de renderizar. Rodado sozinho, refaz só os blocos (`--only=id,id`, `--length=`, `--overlap=`, `--fade=`, `--out=`). `--verify` decodifica tudo com o ffmpeg e confere o comprimento de cada bloco e o SNR da música remontada, contra o master e contra o MP3 inteiro, nas fronteiras e fora delas.

### audio-studio/noir-jazz/

Jazz lento de madrugada, com chuva e cidade ao fundo. Nada entra no jogo por enquanto. A documentação completa está em [audio-studio/noir-jazz/README.md](audio-studio/noir-jazz/README.md): climas, forma AABA, harmonia, composição, instrumentos, mix, títulos, seeds e linha de comando.

```bash
npm run noir                                    # a vitrine: uma música de cada clima (smoke, rain, neon, velvet)
npm run noir -- --generate=8                    # lote novo em development/output/noir-jazz/batch-<seed>/
npm run noir -- --generate=6 --mood=rain        # um clima só (--list-moods); --form=short = 36 compassos
npm run noir -- --generate=40 --dry             # só o catálogo
```

## headless/: o jogo em segundo plano, sem som

```bash
npm run build
node development/headless/run.mjs <cenário> --serve [--out= --url= --w= --h= --keep-profile --chave=valor]
node development/headless/sheet.mjs <saida.jpg> <colunas> <largura> <imagens…>
```

**Cenários** (em `scenarios/`, cada um documenta as opções):

| Cenário | O que faz |
| --- | --- |
| `smoke` | Título, corrida e drift |
| `tour` | Capturas ao longo de um circuito (`--circuit= --at= --fps`; `--kmh=300 --gear=6` mostra os efeitos de velocidade, R305) |
| `sky` | Céu noturno em várias direções |
| `menus` | Todas as telas, com texto cortado |
| `cover` | Capa de revista com os nomes mais longos |
| `goal-cover` | Corrida real até a capa |
| `battle` | Race num circuito, com o rival posto à frente antes de uma curva ou laço e visto do alto, mais o estado do duelo (`--circuit=shiosai --rival=agent-nitro --at=6720,12220`) |
| `music` | A rádio eurobeat numa corrida, sem som: a música tocando, o NOW PLAYING depois do NOW LOADING e a próxima música a cada RECOMEÇAR, com o estado da rádio (`--races=4 --listen=10`) |
| `draft` | O vácuo em velocidade (R292), com a carga presa por `__rossoDebug.draft`: sem vácuo, meia carga, carga cheia, o contador DRAFTING subindo, o depósito, e o FPS com e sem vácuo (`--at=1500 --kmh=230 --hold=3000`) |
| `draft-duel` | O vácuo de verdade num duelo: o rival posto logo à frente na sua faixa, depois logo atrás (`--rival=agent-nitro --gap=11`) |
| `bench` | O benchmark de FPS (R293, `npm run bench`): dez cenas fixas em todos os circuitos, com média, 1% low, pior quadro, passo do governador e GPU usada por outros programas; falha abaixo de 30 FPS (`--scenes= --governor=off --step=N --quality=low --retries=1`) |
| `traffic` | O pool de trânsito no jogo de verdade (R295): percurso expert, cruzeiro, pé no fundo, parado e drift, com o pool ligado e desligado; a cada segundo, carros lógicos, corpos presos, livres, crescimentos, zonas e tempos; captura o painel com a faixa da bolha; falha com erro de console ou com um carro a menos de 30 m sem corpo (`--circuit=coast --course=expert --seconds=6`) |
| `memory` | A memória numa sessão longa (R294): cada circuito `--laps` vezes, cada um com um carro, guiando `--drive` s a cada corrida. Depois de dois GCs, lê o heap do V8 e os ArrayBuffers, os recursos do renderizador e os bytes estimados de cada tipo (`?debug&meter`), o áudio decodificado, o DOM e a memória dos processos do Chrome (`processMemory.mjs`). Também roda o censo de geometrias esquecidas na GPU. A primeira volta vem antes da primeira visita aos outros circuitos e carros, então o que só é criado uma vez cresce entre a volta 1 e a 2 e sai à parte ("first visit"). O cenário julga da volta `--from` (padrão 2, com 3 voltas ou mais) até a última e falha se um circuito crescer além de `--tolerance` = 8 MB (heap + buffers) ou ganhar mais de 8 geometrias e texturas. Com `--snapshots=true` (desligado por padrão), um snapshot do heap depois de cada corrida diz, por construtor, o que o heap ganhou em cada circuito. Grava `memory.md` e `memory.json` (`--circuits= --cars=cycle\|<id> --meter=false --label=`). |
| `heap` | **Quem** segura o que cresce no heap (R294): dá `--rounds=4` voltas pelos circuitos, tira um snapshot do heap depois da volta `--from=2` e outro no fim, e compara os dois por construtor e por caminho de retenção (os arrays e os ArrayBuffers somados pelo caminho que os alcança a partir das raízes, até `--depth=5` passos). Um cache ou histórico que cresce aparece pelo nome. Roda só com `?debug`, sem o medidor. Grava `heap.md` e `heap.json` (`--circuits= --drive=8 --course=expert --top=25`). |
| `alloc` | O lixo que uma corrida produz (R294): o perfilador de alocação do V8, com os objetos já coletados, durante um cruzeiro, um drift ou um duelo. Dá MB/s, KB por quadro e as funções que mais alocam (`--circuit= --scene=cruise\|drift\|duel --seconds=10 --top=20`). |
| `radio` | A rádio em streaming no motor de áudio do próprio Chrome (R294): renderiza a saída real num OfflineAudioContext e compara amostra a amostra com os mesmos blocos somados com os ganhos exatos do crossfade. Falha abaixo de `--min=60` dB de SNR, no geral ou perto das fronteiras (`--seconds=200`). |
| `profile` | Perfil de CPU de um quadro de corrida: as funções com mais tempo próprio e o custo de cada parte do quadro. Para ver nomes legíveis, compile antes com `node scripts/build.mjs --profile` e depois compile normal de novo (`--circuit= --at= --kmh= --scene=cruise\|drift\|duel\|draft --step=N`) |
| `loading` | O NOW LOADING de verdade, do START até sair, sem pular (R299): a cada `--every` ms, uma captura e o que está desenhado por cima da tela. Enquanto as sobreposições do aquecimento estão na página, tira o mesmo quadro sem elas e conta os pixels que mudam (cabeçalho e barra de fora, porque animam). Desde o R412 o ensaio da largada fica por cima da tela a 0,2% de opacidade, e o cenário falha se algum pixel mudar mais de 1 nível. `--ghost=top` põe o aquecimento onde ficava antes do R299, para comparar no mesmo build (`--game=challenge\|grid\|race --every=500 --count=12`) |
| `warm` | Se o aquecimento das sobreposições (R293) ainda vale (R299): depois de um NOW LOADING de verdade, mostra pela primeira vez o título de batida e, no duelo, o corte do rival e o celular, e mede o quadro mais longo em 1,5 s antes e depois de cada um. `--warm=none` tira o aquecimento, `--warm=top` usa a posição de antes do R299 (`--game=race --warm=built\|none\|top`) |
| `start-debuts` | O que estreia depois que o NOW LOADING sai (R412): cada efeito da interface e cada programa 3D desenhado pela primeira vez já com a contagem andando, que é o que congelava a largada. O certo é `effectsLate: 0`. Mostra também os quadros acima de 60 ms e quanto a tela de carregamento durou. Desde o R413 traz as partes do carregamento (`parts`) e o que congelou por mais de 1 s sob a tela (`loadingFrozenMs`); o cenário pula o título, então o som, que o jogador aquece no primeiro toque, conta inteiro aqui. A quantidade não depende de a máquina estar ocupada (`--game=race\|race4\|grid\|challenge --circuit= --after=9 --all=true`) |
| `start-stalls` | Os quadros longos da largada, da saída do NOW LOADING aos primeiros segundos de corrida, com o que segurou cada um: script, envio de textura ou espera pela placa (R412). `--fresh=true` torna cada shader inédito para o driver, como numa primeira visita (`--game=race,race4,grid,challenge`) |
| `menu-debuts` | O mesmo que `start-debuts` para os menus (R411): tela por tela, do MODE à transmissão, os efeitos e programas que estreiam e os congelamentos, com as fases do carregamento inicial (`--changes=4 --hold=1500 --settle=0`) |
| `garage-wait` | Quanto o jogador espera por um carro (R411): do ENTER no título ao primeiro carro na seleção, e depois em cada troca, com o pior quadro. `--race=true` faz uma corrida e mede de novo na volta aos menus; `--fresh=true` como acima (`--cars=12 --pause=700 --shots=true --rounds=2`) |
| `memory-phases` | O que cada fase segura na memória (R413): título, seleção de carro, corrida, menus logo depois e menus de novo prontos, em `--races` corridas seguidas. Em cada parada: JavaScript, vértices, WebGL, som, carros montados e na placa, e a memória dos processos do Chrome, que mostra o que o medidor não vê. Traz também as partes do NOW LOADING, a fluidez com as pausas do coletor de lixo e a espera em cada troca de carro depois da corrida (`--races=3 --modes=race,race4 --circuits=forja-solar,reino-gelo --meter=false --largest=true`) |
| `body-reuse` | Se o corpo que um rival devolve é igual a um montado na hora (R413): cada carro em cada pintura, depois de rodar com outra, à noite, freando e esterçando. Compara posição, visibilidade, materiais, vértices, texturas e a tabela dos lotes (R422: o que vai para a tela de cada peça visível), e falha se houver diferença (`--cars=anthracite,rivited`) |
| `glyphs` | Quais caracteres de um texto faltam nas fontes do jogo, que são subconjuntos, e cairiam numa fonte do sistema (R298). Cada caractere é desenhado com a fonte e dois substitutos diferentes; um caractere de controle confere que o teste sabe falhar (`--text= --fonts="Dela Gothic One" --missing=鬱`) |
| `duel-screens` | As telas do duelo com o nome do jogo (R298): NOW LOADING, VS e resultado, com captura e texto cortado em cada uma (com `--win=1`, desde o R337, o CONTINUE? no lugar do resultado; desde o R340, o apelido no quadro do rival medido ao subpixel). Desde o R300 também o HUD do duelo com o rival 25 m na frente e 25 m atrás: a posição do POINT-TO-POINT e quantas barras aparecem no topo (`--rule=race\|grid --rival= --win=0\|1`) |
| `wheel` | A tela ARCADE MODE, a seleção de volante (R303, R304): parado, um toque em →, ← segurado, arraste do mouse, clique na seta, freio (volta) e acelerador (decide). Lê o ângulo do volante, os LEDs acesos, o jogo escolhido e a tela depois de cada passo, o texto cortado e o FPS na MODE SELECT e na tela do volante (`--gameType=`) |
| `pause` | O menu de pausa e a tela OPTIONS do menu principal, nível por nível (R301): entra em cada submenu com ENTER e volta com ESC, conferindo que voltou ao mesmo nível. Em cada página tira captura, lista as placas com ou sem ícone e o texto cortado (`--where=pause,options --circuit=`) |
| `controls` | A tela CONTROLS (R336): troca, recusa, Del, botão direito, ESC, PADRÃO e mouse no teclado; JOYSTICK com um controle falso (Xbox e DualSense) remapeado pelos próprios botões; a pergunta das mudanças não salvas, SALVAR, o guia TÉCNICAS, recarga, DESCARTAR e a tecla nova acelerando na corrida (`--race=false` pula a corrida) |
| `race-entry` | Percorre o menu do Arcade até o Reino do Vulcão, confere a quantidade de rivais e as skins efetivamente montadas e verifica que os quatro modos rodam sem tráfego. |
| `crash-ab` | A mesma batida medida em dois builds (R338), para o FPS antes e depois: só `teleport` e `rearEnd` (que existem desde o R199), FPS e JS por quadro no cruzeiro, nos 2,5 s depois de cada batida confirmada pela queda de velocidade e nos 2,5 s seguintes (`--url=` do build, `--kmh=240 --hits=2`) |
| `crash` | As batidas no estilo Burnout 3 (R338): na costa com trânsito, `__rossoDebug.rearEnd` põe o carro 14 m atrás do próximo da sua mão a `--kmh=240` e depois de raspão a `--slow=150` com `--offset=1.3` m. As capturas seguem o carro atingido (decolando, no ar, capotando, no chão, deslizando) com o estado dos destroços e do renderizador em cada uma; FPS e JS por quadro no cruzeiro, com destroços e depois |
| `title-shot` | O fundo da tela de título (R341): um duelo Race contra um rival drifter numa curva, com o rival começando atrás para entrar de lado ao lado do jogador. O jogador faz o drift de freada, a câmera fica à frente na direção da pista (`view({ road: true })`) e as sobreposições somem (`visibility` e `opacity`). Uma rajada de JPEG 95 é tirada, e o quadro com os dois carros mais de lado e mais juntos vai para `dist/assets/ui/title-drift.webp` com sharp. Opções: `--write=false`, `--use=<arquivo>`, `--circuit`, `--bend`, `--gap`, `--ahead`, `--look` |
| `arcade-photos` | Captura as fotos dos menus e as três prévias do modo Race com o renderizador do jogo. |
| `loading-photos` | Refaz as quatro fotos da tela CARREGANDO de cada circuito, com dois carros (`--circuit=id,id`, `--write=false` grava só na pasta de saída). |
| `title-video` | Captura o drift do Deora II e do RD-02 na Forja Solar e no Reino do Vulcão. Renderiza os quadros a 24 FPS no motor do jogo e codifica AV1 e H.264 via FFmpeg. Gera as capturas cinematográficas dos menus. Use `--frames=72` para seis segundos em dois planos, `--write=false` para gravar apenas na saída de desenvolvimento ou `--preview=true` para capturar somente as fotos. |
| `developer` | OPTIONS › DEVELOPER (R344): desligado por padrão, o grupo no menu principal e a aba na pausa, os três níveis e os quatro cantos do medidor sobre o menu, salvo e de volta depois de recarregar, a corrida com o completo, texto cortado; `--fps=2500` faz o A/B de FPS sem e com o medidor e mede o custo de cada atualização |
| `menu-music` | A música dos menus, o LET'S RACE, o DRIFT POINTS e o GRAPHICS do título (R347, R348, R349, R351), em sequência: o GRAPHICS (ALTA sem nada salvo, ← → com a volta, o clique, de volta depois de recarregar); a música tocando depois da primeira tecla e na MODE SELECT (a mesma, `starts` 1); `debug('menuStart')` como o START, e o corte (`cuts` 1, o rádio desligado); a corrida sem a música dos menus, dois drifts confirmados e um no rail (`debug('driftTotals')`); o DRIFT POINTS do resultado igual aos confirmados; `debug('menus')` e a música de novo do começo (`starts` 2). Texto cortado no título e no resultado |
| `drift-calls` | As frases de drift (R353), numa corrida por nível (um nível gasta quase todo o relógio): cada frase dos níveis normal, forte e do rei pelo `__rossoDebug.driftCall(nível, lado, índice)`, nos dois lados, medida no meio do movimento: na tela, dentro do seu lado (até 56% da largura), o tamanho do CSS ou encolhido para caber, o cromado do rei e `document.fonts.check` da linha em japonês na Dela Gothic One. Capturas da frase mais longa de cada nível e da primeira do rei (`--pool=normal,strong,king --shots=true`) |
| `drift-king` | Drifts reais de mais de 10 s (R354), sem `debug` para as frases. O controlador do jogador roda na página a cada `requestAnimationFrame` (`__rossoDebug.drive`): faixa, entrada arcade (volante para dentro e um toque de freio) e a linha de 0,45 com a oscilação de 2,5 s. É a via subterrânea no curso livre, sem trânsito. Cada frase lateral e da caixa da corrente é anotada quando aparece, com o tempo de drift. A caixa da frase lateral é medida 0,5 s depois, quando o soco de entrada acaba (no primeiro quadro ela ainda está fora do lugar). O cenário confere: YOU ARE THE DRIFT KING! no estilo `hype-2`, no ×5 do primeiro drift, embaixo da `.rh-chain` e sem encostar na frase lateral; LET'S GO! e レッツゴー! no cromado do rei, dentro da tela e do seu lado; com `--drifts=2`, nada de drift king de novo aos 10 s (`--circuit --at --entry --speed --lane --hold --rest`) |
| `tyre-smoke` | A fumaça dos pneus quadro a quadro (R401), num drift de verdade segurado por script. `--mode=film` troca o relógio da página: cada passo vale 1/60 s de jogo, e a entrada, o drift e a saída saem em folhas de contato com o número de jatos vivos em cada quadro. `--mode=line` filma o carro na faixa, sem drift: um salto, uma curva em grip ou uma reta (R410). `--mode=launch` filma a largada patinando. `--mode=fps` mede o mesmo drift em tempo real (média, 1% low, JS por quadro), para comparar dois builds com `--url=`. Opções: `--circuit --at --speed --side --car --quality --frames --every --cols --crop`. |
| `light-shots` | As mesmas vistas da corrida em qualquer build, para comparar materiais e luz lado a lado (R416). A câmera e a pose são fixas, e a corrida não anda entre os quadros. `--drive=140` percorre um trecho quadro a quadro e mede GPU, CPU e o quadro inteiro (com a máquina ocupada, compare `gpu10` e `frame10`). `--set="volumetric.sun=2"` experimenta valores de `__rossoDebug.light()` sem refazer o build. Para comparar com outra versão, sirva-a em outra porta e use `--against=http://localhost:<porta>/?debug`: o mesmo navegador passa pelas duas, na ordem esta, outra, outra, esta. Falha se a placa recusar algum desenho (`--circuits= --shares=0.12,0.5,0.8 --quality= --view=`) |
| `track-audit --at=jumps` | A vistoria da pista com sondagem fina em cada relevo e ponte, mais fotos da aproximação, do lado e de baixo (R418). |
| `stunt-film` | Drift, saída, drift de ré ou salto, filmados quadro a quadro (R417 a R421). O relógio da página anda à mão, 1/60 s por quadro, então dois builds recebem o mesmo comando nos mesmos instantes, e a máquina ocupada não muda nada. `--circuit=forja-solar --shots=jump@2100,drift@5650,exit@5650,spin@5650` (o quê e em que metro), `--every=0.25` entre fotos, `--against=<outro build>` para o par. Cada folha traz tempo, velocidade, ângulo, altura e giro em cada foto. |
| `paint-shots` | Os doze carros na mesa giratória, sempre no mesmo ângulo, para comparar a pintura entre dois builds (R420): `--cars=bassline,rd-02 --angle=48 --against=<outro build>`. `--list` escreve o verniz de cada material. |
| `site-check` | O site publicado, como quem joga o encontra (R423, R424): menus, os doze carros da garagem e uma largada em cada circuito, anotando cada arquivo pedido que não veio. Serve para qualquer endereço, inclusive o público (`--url=https://…/?debug`). `--circuits=`, `--cars=false`. Falha se faltar algum arquivo ou se o carro não andar. |
| `late-programs` | Programas 3D que estreiam com a corrida andando (R422), que é o que congela a tela numa placa sem cache. Leva o carro pela pista inteira e falha se algum aparecer depois da largada. `--circuits=forja-solar,reino-gelo`, `--step=60` (metros entre paradas), `--game=challenge`. |
| `draw-calls` | Quantas chamadas de desenho cada quadro faz e a quem pertencem: pista, cenário, carro, sombra (R422). `--by=mesh` separa por peça. `--same` redesenha o mesmo quadro com os carros peça por peça e mede a diferença entre as imagens. `--live=anel-ambar` conta a largada com todos os carros. `--garage` inclui a mesa giratória. `--against=<outro build>` repete tudo no outro. |
| `title-screen` | A tela de título (R341, R342, R345): texto cortado, as partes sem se encostar (R345: sem selo, a série no degrau baixo da faixa clara, o crédito centrado na aba alta), a print carregada e o vídeo (tocando, mudo, em loop, a print de poster, 12 s acompanhados para ver o loop dar a volta). Depois a ficha (CREDIT 01 desde o R352, PRESS … TO START, moeda), o clique no PRESS e a tela seguinte (MODE SELECT; com `--name=` vazio, a licença). `--fps=2`: A/B/C de FPS e ritmo do vídeo; `--reduced=true`: movimento reduzido, sem vídeo |

O `driver.mjs` fala com o Chrome pelo protocolo DevTools, sem dependências, sempre `--headless=new` (sem janela). Desde o R350 ele toca o som do jogo no PC; `--mute` (`openGame({ mute: true })`) passa `--mute-audio` e silencia a rodada. Ele expõe:
- `evaluate`, `getState`, `debug` (`window.__rossoDebug`);
- teclado, capturas, FPS e erros;
- `logs()`, com todas as linhas do console, inclusive as do compilador de shader que `errors()` filtra;
- `startRace`, `withStorage` e `clippedText`.

**Quadros longos e estreias.** `stallWatch.mjs` (R411, R412) grava na página cada quadro com o tempo de script, os envios à placa e a primeira vez que cada programa WebGL é desenhado (`watchStalls`, `printStalls`). `traceEffects` lista, pelo trace do próprio Chrome (`gpu.dawn`), os programas de GPU que a interface HTML pede. `start-debuts`, `menu-debuts` e `start-stalls` usam esse módulo.

**Snapshots do heap.** `heapSummary.mjs` tira um snapshot do V8 pelo protocolo do DevTools (`takeSnapshot`), resume por construtor (`summarize`), soma os arrays e ArrayBuffers por caminho de retenção (`byRetainer`, uma busca em largura pelas arestas fortes) e compara dois resumos (`diffSummaries`). O `memory` e o `heap` usam esse módulo.

**Memória dos processos.** `processMemory.mjs` (Windows, via WMI) soma a memória privada e o working set da árvore de processos do Chrome da rodada, separando o processo da página (renderer) do processo da GPU. O `memory` usa esses números junto com os da própria página.

**Benchmark e o resto da máquina.** O Chrome headless divide a GPU com todos os outros programas (um vídeo, outro navegador, outra rodada headless ao mesmo tempo), e alguns segundos disso derrubam o FPS sem culpa do jogo. Por isso, no Windows, o `bench` amostra o uso do motor 3D da GPU por processo (`gpuLoad.mjs`, via WMI, porque os nomes dos contadores mudam com o idioma do sistema) e informa em cada cena quanto os outros programas usaram. A cena que falha é medida mais uma vez, e as duas medições ficam no relatório. Não rode dois benchmarks ao mesmo tempo, nem um benchmark junto com outros cenários.

Cada rodada cria um perfil do Chrome em `<saída>/profile`, com 30 a 50 MB, e o apaga ao terminar (R292: 319 perfis guardados tinham enchido o disco). Use `--keep-profile` para mantê-lo.

## models/: carros 3D

```bash
node development/models/inspect.mjs <arquivo.glb>
node development/models/summary.mjs <arquivo.glb> [--all]
node development/models/optimize-cars.mjs <pastaDownloads> <pastaSaida> [id,…]
```

Cada carro tem a sua entrada em `cars.config.mjs`: arquivo, rotação, material da pintura e do pneu, textura e ajustes de LOD.

A saída é `<id>.glb` (piloto e showroom) e `<id>-lod.glb` (trânsito e miniaturas):
- frente em +Z;
- rodas `rc_wheel_FL/FR/RL/RR` com pivô no cubo;
- pintura `rc_paint`.

`stats.json` resume triângulos, tamanho e rodas.

### Modelos de cenário (R357)

```bash
node development/models/optimize-props.mjs <pastaDownloads> development/output/props [id,…]
```

Para modelos de cenário baixados que não são carros (os vagões da Ghost Line). Cada modelo tem a sua entrada em `props.config.mjs`:
- `src`: o arquivo dentro da pasta de downloads; `yaw`: graus para o comprimento ficar em +Z;
- `length` (escala uniforme pelo comprimento real) ou `width` + `length` (escala pela largura e estica até o comprimento);
- `dropMats`: materiais tirados (o interior e os cartazes do metrô); `sloppy`: materiais simplificados com mais erro (rodas e chassi);
- `blur`: por material, retângulos do mapa de cor borrados, em frações da textura (marcas e nomes reais);
- `hiTarget`, `lodTarget`: triângulos das duas versões; `texSize`: os mapas de cor da versão completa (a leve usa 256 px, sem mapa normal).

A saída é `<id>.glb` e `<id>-lod.glb`, de pé em y = 0 e centrados, com texturas WebP e Draco, e `props-stats.json` com triângulos e tamanhos. Copie os GLB para `dist/assets/environment/` e carregue-os com `sceneryLoader()` (`src/world/sceneryLoader.ts`, o decodificador Draco). Os downloads ficam numa pasta nova e vazia, fora do projeto; o script só lê os arquivos.

## perf/: medições no Node

```bash
node --import tsx development/perf/traffic.ts [--runs=all|nome,nome] [--seconds=60] [--repeat=3] [--pool=both|on|off] [--label=]
node --import tsx development/perf/traffic-diverge.ts [--run=nome] [--duel] [--control] [--circuit=] [--period=]
```

- **`traffic.ts`** roda o modelo Rapier do jogo, os circuitos e os percursos de verdade, com roteiros que encontram o trânsito de todos os jeitos que o jogo encontra: cruzeiro, pé no fundo, devagar, parado, drift entre os carros, zigue-zague no trânsito denso, batidas, contramão, serra sem trânsito, meia-volta (de frente para o trânsito), duelo, recomeços e trocas de circuito. Para cada situação, com o pool ligado e desligado, ele mede:
  - o tempo do passo de física (média e p99, a melhor de `--repeat`);
  - os corpos e colliders no mundo;
  - os contadores do pool;
  - uma assinatura de tudo o que o jogador sente, amostrada a cada meio segundo (posição, velocidade, batidas, quase-acidentes, ultrapassagens, pontos e o próprio trânsito).

  As assinaturas têm de ser iguais. Se diferirem, ele roda um **controle**: o jogo sem o pool, mas com uma caixa a 9 km de qualquer estrada. Se o controle se separa do original no mesmo passo ou antes, a diferença é a ordem em que o Rapier resolve dois contatos que começam no mesmo passo, e essa ordem segue a árvore de todos os colliders do mundo (veredito `ENGINE ORDER`). Caso contrário, a situação falha. O relatório vai para `output/perf-traffic/<data>.json`.
- **`traffic-diverge.ts`** roda as duas versões em passo travado e mostra o primeiro passo diferente e os contatos de cada uma, com o slot de cada collider decodificado. Foi assim que se achou a única armadilha do pool: um collider criado antes do carro do jogador inverte a orientação dos pares de contato. Por isso o pool é criado depois dos carros pilotados.

## assets/: áudio, fontes e retratos

```bash
node development/assets/fetch-assets.mjs [--only=…] [--recheck-licenses] [--update]
node development/assets/prepare-assets.mjs [--force] [--only=…]
node development/assets/make-menu-revs.mjs
python development/assets/crop-rival-sheets.py [--only=<rival>] [--montage=<arquivo.jpg>]
```

- `fetch-assets.mjs` baixa o que está em `assets.manifest.json` e confere sha256 e licença. **Ele roda ao ser importado:** para checar a sintaxe, use `node --check`.
- `prepare-assets.mjs` gera os arquivos de execução e regenera índice, `fonts.css`, `CREDITS.txt` e `docs/audio-assets.md`.
- `crop-rival-sheets.py` corta as folhas de expressões dos rivais (arte do dono do projeto) em retratos webp de 256 px, `dist/assets/faces/index.json` e PNGs numerados em `source-assets/rivals/<Nome>/`. Cada folha tem uma entrada em `SHEET_SPECS` (grade e expressões). Desde o R340, duas opções por folha: `scrub_cap` (uma área onde manchas claras e sem cor, presas no tecido escuro, são preenchidas pelo entorno) e `wisps` (o magenta fraco ligado ao fundo vira translúcido em vez de opaco, para fumaça e fiapos).

## rivals/: falas dos rivais

```bash
node --import tsx development/rivals/check-voice.ts <rival-id> [<rival-id> …]
```

Confere as falas de apresentação e de resultado em `src/battle/lines/persona/<id>.ts` antes do registro em `PERSONAS`. Verifica a frase da ficha, a quantidade de falas, o tamanho dos balões, o uso de `{player}`, as repetições e o registro de emojis. Sai com código 1 e lista os problemas encontrados.

## specs/: pedidos do usuário

```bash
node development/specs/specs.mjs pending | show <id> | add <pedido.json> | done <id> <nota.md> | set <id> <status> [nota.md] | build
```

`requests.json` é o banco. `specs/` (índice e um arquivo por tema) é gerado dele e não se edita à mão.
