# Spec 05 · Iluminação, sol e horário das fases

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R016 · 2026-12-02 19:21 · ✅ Feito

> quero que o jogo ganhe aquele aspecto de sol batendo, e reflexos de luz, use libs de iluminação e particulas se precisar, quero algo bem arcade

**Como ficou:** Sol batendo, flare, bloom e brilhos especulares. `src/render/sunFlare.ts`, `src/render/post.ts`.

## R050 · 2026-12-02 20:53 · ↪️ Substituído

> quero que tenha a fase de dia e a fase a noite

**Como ficou:** Substituído por R53 e R111: todas as fases são noturnas.

## R053 · 2026-12-02 21:01 · ✅ Feito

> por default todas as fases do jogo serão a noite

**Como ficou:** Noite por padrão.

## R056 · 2026-12-02 21:09 · ✅ Feito

> os efeitos de iluminação estão muito estourados, melhore isso

**Como ficou:** Bloom e exposição ajustados.

## R058 · 2026-12-02 21:13 · ✅ Feito

> os efeitos dos farois dianteiros não estão naturais, deixe natural e mais fraco e com um botão para desligar

**Como ficou:** Faróis naturais e mais fracos, com botão para desligar.

## R062 · 2026-12-02 21:42 · ↪️ Substituído

> nas fases de dia deixe um efeito de sol rebatendo, use a lib de luzes

**Como ficou:** Sem fases de dia desde R111; o flare do sol continua no visual.

## R253 · 2026-12-04 11:00 · ✅ Feito

> Hoje o farol dianteiro de todos os carros está bugado: fazer uma configuração para cada carro de onde fica o ponto luminoso e criar o efeito de feixe de luz dianteiro, iluminando o trecho da pista à frente.

**Critérios de aceite:**
- [x] Cada carro tem a sua configuração de faróis (posição dos dois pontos luminosos dianteiros em relação ao modelo: altura, largura, avanço), medida no modelo de cada um, para o brilho nascer exatamente nos faróis e não flutuar fora do carro nem ficar dentro da carroceria.
- [x] Os carros com faróis escamoteáveis (AE86, RX-7, MX-5, NSX, 300ZX, F40, Countach, Diablo, Testarossa, 512 TR…) têm o ponto no lugar onde o farol fica.
- [x] Feixe de luz dianteiro visível: cones/fachos claros saindo dos faróis e uma mancha de luz iluminando o asfalto à frente do carro, mais forte à noite, acompanhando a direção e a inclinação do carro, também no rival.
- [x] Funciona com farol ligado/desligado e com a opção de faróis do setup; sem custo de desempenho perceptível.
- [x] Testado no navegador em segundo plano e sem som com vários carros; README e specs atualizados.

**Como ficou:** Cada um dos 49 carros tem o ponto do farol medido no próprio modelo (`CAR_HEADLAMPS` em `src/carLights.ts`). A medição foi feita numa folha de vistas de frente e de lado com grade de 5 cm, no mesmo espaço em que o renderer põe o modelo. Os escamoteáveis usam o farol que o modelo mostra: o AE86 e o 180SX com os faróis levantados, e o NSX com o ponto na tampa.
O brilho, a luz de spot e os fachos nascem na lente, para o jogador e para o rival (`headLamp`). À noite, os faróis mostram:
- **fachos** que sempre ficam de frente para a câmera, com perfil gaussiano, saindo das lentes;
- uma **mancha de luz no asfalto** à frente, que acompanha a altura da pista, só no asfalto e no acostamento (`src/render/headBeams.ts`).
Tudo é feito com malhas aditivas, sem luz nova, então não recompila material. Testado em `tests/car-lights.test.ts` e no navegador headless e sem som com vários carros, de frente, de cima e o rival por trás.

## R272 · 2026-12-04 19:00 · ↪️ Substituído

> Todas as pistas são sempre à noite.

**Critérios de aceite:**
- [x] Toda pista, atual ou futura, roda sempre à noite; não há opção de dia.
- [x] O cenário de cada pista nova é pensado e conferido à noite: luzes, brilho e contraste.

**Como ficou:** O pedido R360 substituiu a regra de horário fixo pela escolha de dia ou noite em qualquer pista.

## R360 · 2026-12-11 13:41 · ✅ Feito

> eu quero que todas as fases tenham a possibilidade de escolher se vai ser dia ou de noite, capriche na iluminação noturna e quando de dia capriche nos efeitos de brilho de sol rebatendo

**Critérios de aceite:**
- [x] Escolher dia ou noite na seleção de qualquer pista.
- [x] Ver reflexos do sol nas superfícies durante o dia e a pista iluminada pela lua, pelos postes e pelos faróis à noite.

**Como ficou:** O seletor Horário aparece em todas as modalidades na tela de circuitos. Ele compartilha a preferência salva com o menu de pausa. O sol e a lua orientam sombras e reflexos. Asfalto, metal e água respondem de formas diferentes à luz, e os faróis acendem também nos túneis durante o dia.

## R361 · 2026-12-11 13:59 · ✅ Feito

> depois de selecionar a pista deve ter um menu de horario, por default é a noite

**Critérios de aceite:**
- [x] Abrir uma tela de horário entre a confirmação da pista e a próxima etapa de cada modalidade.
- [x] Destacar Noite a cada nova seleção de pista e aplicar o horário confirmado à corrida.

**Como ficou:** Após confirmar a pista, o jogador vê o menu Horário da corrida com Noite selecionada. As setas mostram a iluminação no próprio circuito e Enter ou um clique confirma a escolha. Voltar da etapa seguinte preserva a escolha confirmada.

## R404 · 2026-12-27 13:41 · ✅ Feito

> Quero céu HDRI em todas pistas

**Critérios de aceite:**
- [x] Todas as pistas jogáveis (as cinco atuais e as três novas do R403) usam um céu HDRI: um panorama 360° em alta faixa dinâmica, com valores de luz acima de 1 (sol, bordas de nuvem, lava, luar)
- [x] O mesmo panorama ilumina a cena e aparece nos reflexos da pintura, dos vidros e das rodas, não é só o fundo
- [x] Cada pista tem o seu panorama, reconhecível e coerente com o lugar e com a hora do dia dela
- [x] Panorama gerado por código, como o resto do cenário (regra do usuário: tudo procedural), sem foto nem arquivo de terceiros
- [x] Sem emenda visível, sem faixas de cor, sem pixel estourado na tela inteira, com o sol do panorama na direção da luz e das sombras
- [x] Tempo de carregamento e FPS medidos antes e depois

**Como ficou:** Céu HDRI nos oito circuitos: panorama de 360° em valores acima de 1, com nuvens volumétricas, sol ou lua e estrelas, que também ilumina os carros e aparece nos reflexos. É pintado por código (`src/render/hdri/`); nenhuma foto HDRI foi baixada.

O quadro ficou de 0 a 1,3 ms mais caro, já com R405 a R408 juntos. Nota técnica: `.docs/technical/procedural-hdri-sky.md`. Testes: `tests/skies.test.ts`. Detalhes em `docs/verification.md`, R404.

## R405 · 2026-12-27 13:43 · ✅ Feito

> Vamos melhorar as iluminações das pistas com Subfarce scaterring

**Critérios de aceite:**
- [x] O plástico da pista (tabuleiro e paredes) passa a espalhar a luz por dentro: contra o sol a parede acende na cor da peça, a borda da sombra fica quente e saturada em vez de cinza, e as luzes embutidas vazam para o plástico em volta
- [x] Vale para todas as pistas jogáveis, as cinco atuais e as três novas do R403
- [x] Os materiais translúcidos do cenário novo usam o mesmo efeito: gelo, neve e folhagem
- [x] A luz que atravessa segue as luzes da cena (sol ou luar, faróis), sem brilhar dentro de sombra fechada
- [x] Capturas antes e depois no mesmo ponto; FPS medido antes e depois

**Como ficou:** Espalhamento de luz por dentro do material no plástico da pista, no gelo, na neve e nas folhas: contra o sol a parede acende na cor da peça, a borda da sombra fica quente e as luzes vazam para o plástico em volta. Sem passe nem textura nova. Nota técnica: `.docs/technical/subsurface-toon.md`. Detalhes em `docs/verification.md`, R405.

## R406 · 2026-12-27 13:43 · ✅ Feito

> Color grade, deixe um estilo de cor vibrante e mais cinematográfica

**Critérios de aceite:**
- [x] A imagem final da corrida ganha uma gradação de cor vibrante e cinematográfica: cores mais vivas sem estourar, sombras e altas luzes com temperaturas diferentes, contraste com curva suave
- [x] Pretos sem perder detalhe e brancos sem estourar; laranja da pista, pintura dos carros e verdes continuam reconhecíveis
- [x] Vale em todas as pistas e qualidades; HUD e menus (HTML) ficam com as cores próprias
- [x] Capturas antes e depois no mesmo ponto; FPS medido antes e depois

**Como ficou:** Gradação de cor vibrante: contraste em S, cores apagadas mais vivas, sombras frias, luzes quentes e cantos 18% mais escuros. Faz parte do tone mapping (`src/render/colorGrade.ts`), sem passe extra, e vale também na qualidade leve. HUD e menus mantêm as cores. Testes: `tests/color-look.test.ts`. Detalhes em `docs/verification.md`, R406 e R408.

## R407 · 2026-12-27 13:49 · ✅ Feito

> Quero efeito de bloom imersivo nos cenários sem ficar estourado

**Critérios de aceite:**
- [x] As fontes de luz do cenário (sol, bordas de nuvem, água, lava, gelo iluminado, luzes da pista e dos portais) ganham um halo largo e suave que se mistura ao ar
- [x] Sem estourar: as cores no centro do halo continuam legíveis, sem mancha branca, e áreas claras comuns (nuvem, neve, pista ao sol) não viram fonte de brilho
- [x] Funciona de dia e de noite, em todas as pistas
- [x] Parcela de pixels estourados (branco puro) medida antes e depois nos mesmos pontos
- [x] FPS medido antes e depois

**Como ficou:** Bloom largo em volta do sol, da lua, da lava, do gelo, da água e das lâmpadas, com transição suave, doação máxima por pixel e mistura que não passa do branco (`src/render/bloom.ts`). Branco puro contra o sol: 5,69% → 1,88% na Forja, 2,95% → 0,47% no Vulcão, 3,45% → 0,75% no Anel do Âmbar. A qualidade leve continua sem bloom. Nota técnica: `.docs/technical/film-look-bloom.md`.

## R408 · 2026-12-27 13:50 · ✅ Feito

> Quero correção de cor para deixar mais cinematográfico

**Critérios de aceite:**
- [x] Correção de cor por pista e por trecho, antes da gradação do R406: exposição, balanço de branco, ponto de preto e de branco, e separação de cor entre sombras e altas luzes próprias do lugar e da hora
- [x] O visual é de filme: contraste com profundidade, cor do ambiente coerente entre pista, carro, cenário e céu, sem parecer um filtro por cima
- [x] Laranja da pista, pintura dos carros e textos do cenário continuam reconhecíveis; HUD e menus não mudam
- [x] Pixels em preto puro e em branco puro medidos antes e depois nos mesmos pontos, sem aumentar de forma visível
- [x] Vale em todas as pistas e qualidades, sem passe extra; FPS antes e depois

**Como ficou:** Correção de cor por circuito (exposição e balanço de branco), com pontos ao longo da pista e passagem sem degrau (`src/render/looks.ts`), dentro do tone mapping. Nos três reinos novos, em 14 capturas: 0% de branco puro e no máximo 0,10% de preto puro. Detalhes em `docs/verification.md`, R406 e R408.

## R416 · 2026-12-28 10:35 · ✅ Feito

> Aplique PBR
> E técnicas de luzes volumétricas

**Critérios de aceite:**
- [x] Carros, pista e cenário das pistas usam materiais PBR (rugosidade, metal e reflexo do céu HDRI de cada pista), com diferença visível nas capturas de antes e depois
- [x] Luzes volumétricas visíveis na corrida (feixes de luz no ar, com névoa que recebe a luz), sem estourar nem esconder a pista
- [x] Todas as pistas conferidas em capturas, com 0 erros de console
- [x] FPS da corrida medido antes e depois, alternando as duas versões, sem queda perceptível
- [x] Nenhum efeito ou programa novo estreia na contagem da largada

**Como ficou:** Pista, rocha, aço, gelo e neve ganharam materiais PBR: rugosidade, metal e relevo próprios, com o céu HDRI de cada circuito no reflexo. Árvores e nuvens continuam pintadas, e o contorno de tinta continua.

A neblina recebe a luz do sol, e rochas, pontes, pórticos e árvores recortam feixes nela. À noite, a lava e as cascatas de gelo iluminam o ar. O facho dos faróis no ar é discreto. Substitui os raios de sol antigos, que eram um borrão de tela. A borda serrilhada das sombras sumiu.

Números (RTX 3060, 2400 × 1350): Forja Solar 3,7 → 5,0 ms de GPU por quadro a 12% da pista e 3,0 → 4,9 ms a 50%; Reino da Selva 4,4 → 6,0 a 6,1 ms; Reino do Gelo 5,7 a 5,9 → 5,7 a 7,1 ms. A luz volumétrica responde por 0,9 ms. Em 1920 × 1080 o jogo segue em 60 FPS, com uma de quatro medições em 50,4 FPS enquanto outra sessão usava a placa.

Arquivos: `src/render/pbr.ts`, `src/render/volumetric.ts`, `src/render/airLights.ts`. Cenário `light-shots`. Testes em `tests/r416-pbr-volumetric.test.ts`; `npm test` 578/578 no fim deste pedido.

Largada: 0 programas e 0 efeitos estreando em `challenge`, `race` e `race4`. No `grid`, uma de três rodadas mostrou um programa novo 9,35 s depois da tela de carregamento, sem congelar quadro; a causa não foi encontrada.

## R426 · 2026-12-28 16:40 · ✅ Feito

> Conceito de GPU Particles. Dependendo da pista, pode estar caindo neve, ou brasas, ou alguma outra coisa. Mas deixe tudo gerado proceduralmente.

**Critérios de aceite:**
- [x] Cada uma das oito pistas tem partículas próprias no ar, escolhidas pelo lugar (neve no gelo, brasas no vulcão e outras nas demais), vistas em fotos da corrida.
- [x] As partículas são simuladas na placa de vídeo: a posição sai do shader, sem atualizar vértices na CPU a cada quadro e em poucas chamadas de desenho por pista.
- [x] Formas, cores e movimento gerados por código, sem imagem nem arquivo.
- [x] Reagem à corrida: passam pelo carro com a velocidade e seguem o vento, sem cobrir a pista nem o HUD e sem atravessar o interior dos carros.
- [x] FPS médio na qualidade alta igual ao de antes, dentro da variação da medição; quantidade menor na qualidade leve; memória devolvida ao trocar de pista.
- [x] tsc, npm test N/N, build, headless nas oito pistas com 0 erros no console e site publicado atualizado.

**Como ficou:** **O que mudou:** cada pista tem algo próprio no ar, que passa pelo carro com a velocidade, contorna a carroceria e gira na esteira dela.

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
