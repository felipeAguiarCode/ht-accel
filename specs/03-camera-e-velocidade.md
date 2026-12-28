# Spec 03 · Câmera e sensação de velocidade

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R005 · 2026-12-02 18:21 · ✅ Feito

> deoxe a camera posicionadas tais como outrun 2 e automodelista de ps2, além tambem de usar efeitos de velocidade tipo automodelista, e efeitos de drift estilo ele tambem

**Como ficou:** Presets OUTRUN e MODELLISTA, linhas de velocidade e efeitos de drift. `src/render/camera.ts`, `src/render/speedLines.ts`.

## R006 · 2026-12-02 18:23 · ✅ Feito

> as cameras hoje estão muito distantes, deixe mais perto

**Como ficou:** Câmeras bem mais próximas do carro.

## R013 · 2026-12-02 18:58 · ✅ Feito

> em need for speed nitro, ao decorrer de um drift, a camera da um leve efeito de zoom na traseira do carro pegando um angulo bem dinamico, deixe esse efeito de camera cinematografica nos drifts: https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcStu4lFzTidQWz2Eyc983ZuOmkWOsEEBhSdTJmkfyNPCRiaR1owDbiYRqo&s=10

**Como ficou:** Câmera cinematográfica de drift (DRIFT_CINEMATIC) estilo NFS Nitro.

## R014 · 2026-12-02 19:00 · ✅ Feito

> mais algumas referencias pro drift cinematografico aonde a camera da um zoom in perto da traseira do carro https://i.ytimg.com/vi/pFkh6YWFwYI/hqdefault.jpg?sqp=-oaymwEmCOADEOgC8quKqQMa8AEB-AH-BIAC6AKKAgwIABABGGUgYShJMA8=&rs=AOn4CLAxlKzRw5g2w8TbYNTFeUCK0TSkvw , https://i.ytimg.com/vi/I5qW1xsYtpk/hq720.jpg?sqp=-oaymwE7CK4FEIIDSFryq4qpAy0IARUAAAAAGAElAADIQj0AgKJD8AEB-AH-CYAC0AWKAgwIABABGF8gZSguMA8=&rs=AOn4CLB0kW5axzYgn51JUx6gVpQbKZ7qxw , https://i.ytimg.com/vi/qxsXqjLLIRU/maxresdefault.jpg

**Como ficou:** Referências aplicadas no zoom perto da traseira.

## R028 · 2026-12-02 19:59 · ✅ Feito

> quero linhas brancas sutis para efeito de velocidade iguai jogos arcade e jogos estilo automodelista

**Como ficou:** Linhas brancas sutis de velocidade.

## R030 · 2026-12-02 20:21 · ✅ Feito

> melhore o efeito de linhas mais ao estilo automodelista

**Como ficou:** Linhas no estilo Auto Modellista.

## R031 · 2026-12-02 20:21 · ✅ Feito

> o jogo não esta passando efeito de velocidade, melhore isso, algo mais outrun, o jogo parece meio lento hoje

**Como ficou:** Sensação OutRun: FOV amplo, objetos laterais, linhas.

## R032 · 2026-12-02 20:22 · ✅ Feito

> a camera default é a alta, em alta velocidade, tipo os need for speed undeground da um leve efeito (leve mesmo) de aproximar, aumenta as linhas e um leve efeito de shake

**Como ficou:** Leve aproximação, mais linhas e shake leve em alta velocidade.

## R037 · 2026-12-02 20:30 · ✅ Feito

> melhore ainda mais as linhas brancas e efeito de velocidade, iguais em need for speed undeground quanto maior a velocidade um leve efeito de shake, leve mesmo

**Como ficou:** Linhas mais fortes e shake leve proporcional à velocidade.

## R042 · 2026-12-02 20:38 · ✅ Feito

> os efeitos de linha em movimento devem ser brancas e com leve efeito de transparencia, ao estilo automodelista

**Como ficou:** Linhas brancas com transparência.

## R073 · 2026-12-02 22:25 · ✅ Feito

> Assim como em Need for speed underground, em uma certa velocidade da um leve efeito de shake para dar ainda mais sensação de velocidade

**Como ficou:** Shake leve acima de uma velocidade.

## R129 · 2026-12-03 03:03 · ✅ Feito

> Com velocidades muito altas mesmo
> Eu quero um leve efeito de Tail Light Trails
> Rastros vermelhos deixados pelas lanternas traseiras durante acelerações intensas.
>
> Optical Flow
> Faixas de asfalto, postes, guardrails, iluminação de túneis e objetos próximos passam rapidamente pelo jogador, reforçando a percepção de deslocamento.

**Critérios de aceite:**
- [x] Tail light trails: em velocidades muito altas (a partir de ~250 km/h) e acelerando forte, as lanternas traseiras deixam rastros vermelhos curtos que somem rápido.
- [x] Leves: intensidade cresce com a velocidade; somem ao frear forte, ao parar de acelerar ou abaixo do limite.
- [x] Optical flow: mais referências próximas passando rápido (refletores nos guardrails, marcações e luminárias de túnel), reforçando o deslocamento.

**Como ficou:** Rastros vermelhos curtos (2,6 m) das lanternas acima de ~250 km/h com o acelerador no fundo, que somem ao frear ou aliviar (`src/render/lightTrails.ts`). Optical flow: dois túneis por circuito com luzes de sódio a cada 4 m (`src/world/tunnels.ts`) e refletores nos postes do guardrail a cada 10 m.

## R130 · 2026-12-03 03:04 · ✅ Feito

> Quero um efeito de Gear Shift Kick Pequeno tranco visual a cada troca de marcha.
> Como em Need for speeds mais arcades

**Critérios de aceite:**
- [x] Gear shift kick: a cada troca de marcha (subida ou redução), um pequeno tranco visual na câmera (arfagem curta + leve punch de FOV).
- [x] Mais forte na troca perfeita, mais fraco nas reduções; nunca na largada (contagem).

**Como ficou:** Tranco de arfagem curto em cada troca (para cima ao subir, para baixo ao reduzir) com punch de FOV; maior na troca perfeita, menor nas reduções; nunca na contagem (`SHIFT_KICK` em `src/render/camera.ts`).

## R131 · 2026-12-03 03:04 · ✅ Feito

> Leve efeito de Dynamic Fisheye Distorção óptica que aumenta progressivamente com a velocidade.

**Critérios de aceite:**
- [x] Dynamic fisheye: distorção de lente em barril que cresce de forma progressiva com a velocidade (zero em baixa, sutil no máximo).
- [x] Sem cortar o HUD (só a cena 3D) e sem bordas pretas; desligável junto com os efeitos de velocidade na qualidade leve.

**Como ficou:** Distorção em barril de 120 a 340 km/h (máximo 0,11) no pós-processamento, com os cantos presos (sem bordas pretas), sem tocar o HUD, mais fraca na câmera de para-choque e desligada na qualidade leve (`POST.fisheye`).

## R138 · 2026-12-03 06:57 · ✅ Feito

> Quero implementar mais algumas coisas para melhorarmos a sensação de velocidade 
>
> Com velocidades muito altas mesmo
> Eu quero um leve efeito de Tail Light Trails
> Rastros vermelhos deixados pelas lanternas traseiras durante acelerações intensas.
>
> Optical Flow
> Faixas de asfalto, postes, guardrails, iluminação de túneis e objetos próximos passam rapidamente pelo jogador, reforçando a percepção de deslocamento.
>
> Quero um efeito de Gear Shift Kick Pequeno tranco visual a cada troca de marcha.
> Como em Need for speeds mais arcades
>
> Leve efeito de Dynamic Fisheye Distorção óptica que aumenta progressivamente com a velocidade.

**Critérios de aceite:**
- [x] Reenvio dos pedidos R129–R131 (tail light trails, optical flow, gear shift kick, dynamic fisheye): conferir que continuam ativos e visíveis em velocidades muito altas.

**Como ficou:** Conferido em 2026-12-03: rastros das lanternas (`src/render/lightTrails.ts`), optical flow dos túneis com luzes de sódio e dos refletores dos postes, tranco de câmera em cada troca (`SHIFT_KICK`) e fisheye dinâmico (`POST.fisheye`) continuam ligados; as linhas novas do R147 não mexem neles.

## R142 · 2026-12-03 06:57 · ✅ Feito

> Quero adicionar um efeito de Camera Roll Inclinação lateral de leve da câmera durante curvas.

**Critérios de aceite:**
- [x] Camera roll: leve inclinação lateral da câmera para dentro da curva, proporcional à curvatura/esterço e à velocidade, suave (mola), limitada a poucos graus.
- [x] Desligável/ajustável sem afetar o HUD.

**Como ficou:** Camera roll suave para dentro da curva pela aceleração lateral (v²κ) e um pouco de esterço, limitado a poucos graus; HUD não inclina; opção INCLINAÇÃO NAS CURVAS (Desligada/Leve/Forte) nas Opções e na pausa (`CORNER_ROLL` em `src/render/camera.ts`).

## R144 · 2026-12-03 06:57 · ✅ Feito

> Quero duas novas câmeras, cada uma inspirada nas imagens em anexo 
>
> Chame elas de chase  w e chase fov y

**Critérios de aceite:**
- [x] Duas câmeras novas no ciclo da tecla C/Y: "CHASE W" (inspirada na primeira imagem: um pouco mais alta e afastada, horizonte alto, carro pequeno no centro-baixo, vista ampla da pista) e "CHASE FOV Y" (inspirada na segunda: baixa e próxima, FOV vertical largo, carro grande no terço inferior).
- [x] Nomes aparecem no aviso de câmera e nas opções de câmera.

**Como ficou:** Duas câmeras novas no ciclo C/Y, antes da de capô: CHASE W (mais alta e afastada, pista aberta, carro pequeno) e CHASE FOV Y (baixa e próxima, FOV de 74° a 96°, carro grande no terço inferior); nomes no aviso de câmera e nas opções.

## R147 · 2026-12-03 06:57 · ✅ Feito

> Use as linhas de efeito em anexo como referência para as linhas de efeito de alta velocidade

**Critérios de aceite:**
- [x] Linhas de velocidade como na referência (anime): traços brancos longos e finos, afinando nas pontas, saindo das bordas em direção ao ponto de fuga, mais densos nas laterais e no céu, deixando o centro livre.

**Como ficou:** Linhas de velocidade no estilo anime: agulhas brancas longas e finas que entram pelas bordas e afinam até o ponto de fuga, mais densas nas laterais e no céu, raras sobre a pista, centro e carro livres; muitas vêm em feixes de duas ou três; cintilam saindo para as bordas, mais e mais longas com a velocidade, no drift e um pouco no duas rodas (`src/render/speedLines.ts`, `tests/speedLines.test.ts`).

## R151 · 2026-12-03 12:00 · ✅ Feito

> Crie uma câmera chamada wangan e posicione ela igual a câmera principal de wangan 6

**Critérios de aceite:**
- [x] Nova câmera WANGAN no ciclo C/Y e nas opções, como a câmera de perseguição principal das máquinas de Wangan: atrás e um pouco acima do carro, presa a ele (pouco atraso lateral), carro inteiro no terço inferior central, horizonte perto do meio da tela, FOV moderado que abre um pouco com a velocidade.

**Como ficou:** Câmera WANGAN (2ª do ciclo C/Y): 6,6 m atrás e 2,25 m acima, mira 16 m à frente, FOV estreito 52°–64°, rígida (frequência 12, sem overshoot), quase sem rolagem; carro centrado e inteiro no terço de baixo, horizonte alto. Salva por id (`rosso-camera-id`), teste em `tests/camera.test.ts` (`src/render/camera.ts`).

## R178 · 2026-12-04 00:30 · ✅ Feito

> Outra coisa também é que a câmera padrão deve ser a câmera wangan. Essa deve ser a câmera padrão

**Critérios de aceite:**
- [x] A câmera padrão do jogo passa a ser a WANGAN, inclusive para quem já tinha a padrão anterior salva (migração única); o jogador ainda pode trocar depois, e a escolha fica salva.

**Como ficou:** A câmera padrão agora é a WANGAN (`DEFAULT_CAMERA` em `src/render/camera.ts`). Os saves antigos passam para ela uma vez, pela migração `rosso-camera-default` em `src/main.ts`; depois, a escolha do jogador fica valendo. Num perfil novo, `cameraMode` = 1 (wangan) e as OPÇÕES mostram CÂMERA WANGAN.

## R181 · 2026-12-04 00:30 · ✅ Feito

> Quando fico acelerando antes da largada, a carroceria faz um leve shake e a câmera um leve zoom, ao estilo Need for Speed Pro Street

**Critérios de aceite:**
- [x] Acelerando parado no semáforo, a carroceria treme de leve e balança com o giro (torque do motor), e a câmera faz um zoom leve (aproxima/fecha o campo de visão) que cresce com o giro, no estilo da largada do NFS ProStreet; ao soltar o acelerador tudo volta.

**Como ficou:** Acelerando na largada, a carroceria treme de leve: agacha na traseira, balança com o torque e tem um tremor fino (pitch, roll e altura) que cresce com o giro. A câmera chega mais perto, desce um pouco e fecha o FOV, com um tremor fino da vista (`LAUNCH_CAM` em `src/render/camera.ts`; `launchRev` no renderer). Tudo cresce com o giro e volta ao soltar o pedal ou ao largar. Conferido nos screenshots: o carro fica maior no quadro com o pé no fundo.

## R365 · 2026-12-11 17:47 · ✅ Feito

> a 300 por um pouco antes va adicionar gradualmente um efeito blur e fisheye na tela para melhorar a sensação de ultra velocidade

**Critérios de aceite:**
- [x] Antes dos 300 km/h, o desfoque periférico e a distorção em barril começam suavemente e aumentam com a velocidade.
- [x] O efeito diminui ao desacelerar e mantém legíveis o ponto de fuga da pista e o HUD.

**Como ficou:** O fisheye e o desfoque radial periférico crescem suavemente de 270 a 340 km/h e recuam na desaceleração. A câmera de para-choque usa intensidade menor. A curva foi verificada em corrida nas qualidades alta e leve, entre 250 e 350 km/h. Os 660 testes passaram.

## R377 · 2026-12-12 18:31 · ✅ Feito

> commit tudo antes de continuar; quero que essa intro pré corrida mostre a fotinha do personagem o icone do telefone tocando e depois aparecendo as mensagens do lado dele, como era antes; além disso, quero que você controle a minha instancia do 'Super3DX+' aonde tem wangan maximum tune 3, dependendo da velocidade a carroceria da umas mexidas, filme algumas partes da instancia do 'Super3DX+' e veja como esse shake se comporta, e quero que implemente isso no nosso jogo, não quero que você altere a nossa jogabilidade estilo outrun 2, quero apenas mais movimentos para não deixar o carro muito duro; o carro rosa da 'rose' esta com um bug na textura dos vidros laterais, arrume isso; deixe mais efeitos de linhas de movimento e em altas velocidades >3000 um efeito de blur maior e fisheye e a carroceria mexendo mais;

**Critérios de aceite:**
- [x] Exibir o retrato do rival junto ao telefone e às mensagens na abertura.
- [x] Filmar a referência e aplicar movimentos visuais à carroceria preservando a física.
- [x] Corrigir os vidros laterais da Dino GTS da Rose.
- [x] Intensificar as linhas de movimento e os efeitos de velocidade acima do limite confirmado de 300 km/h.

**Como ficou:** O retrato acompanha o telefone, a digitação e as mensagens em 3D na largada lançada. As gravações de Hakone e da Wangan Line orientaram a oscilação visual da carroceria. Acima de 300 km/h, o movimento, as linhas, o desfoque periférico e o fisheye aumentam gradualmente até 345 km/h. Os dois vidros das portas da Ferrari Dino 246 GTS da Rose usam o material do vidro da cabine, nos três modelos de corrida e tráfego.

## R378 · 2026-12-12 20:10 · ✅ Feito

> o comportamento de shake esta muito fake e repetitivo, deixe mais natural e deve ter um efeito variado por carro; e mais ocasinal do que repetitivo, deixe mais fluido e natural e cada carro deve ter o seu de acordo com um fator de peso;

**Critérios de aceite:**
- [x] Intercalar irregularidades breves e trechos de rodagem estáveis.
- [x] Variar a amplitude e a acomodação da carroceria conforme o peso de cada carro.

**Como ficou:** A carroceria do jogador e do rival responde às quatro rodas com amortecimento definido pela massa e pelo entre-eixos do carro. Cada circuito tem desníveis visuais esparsos em posições fixas. Inclinação, frenagem e mudança de direção carregam a suspensão, e a câmera acompanha parte do movimento vertical. Na Neon Highway a 230 km/h, o mesmo desnível deslocou a carroceria do AE86 cerca de 45 mm e a do M5 cerca de 25 mm. O movimento também foi verificado em duelo acima de 300 km/h e em pausa.

## R382 · 2026-12-12 22:12 · ✅ Feito

> no 'super3DX+' no modo '10 out run' os rivais chegam de modo bem cinematico, quero que a intro do point to point do nosso use animações como desse modo

**Critérios de aceite:**
- [x] Apresentar o rival com uma aproximação cinematográfica inspirada no 10 Outrun, em movimento até a contagem.

**Como ficou:** A entrada foi baseada em uma gravação do primeiro rival do 10 Outrun na C1 Inward do Super3DX+. A câmera inclinada fecha na dianteira durante a aproximação, acompanha o emparelhamento e corta para a traseira na última provocação. O piloto e o modelo aparecem na faixa superior. Os carros seguem em alta velocidade até o jogador assumir. Conferido na C1 Inner em 4:3 e na Wangan West em 16:9.

## R399 · 2026-12-27 10:29 · ✅ Feito

> a camera default desse jogo sempre ao iniciar qualquer tipo de corrida é a alta

**Critérios de aceite:**
- [x] Toda corrida, em qualquer modo, começa com a câmera Alta
- [x] O botão de câmera continua trocando durante a corrida

**Como ficou:** Toda corrida começa na câmera ALTA, em qualquer modo, e reiniciar volta a ela. C e Y continuam trocando durante a prova; a escolha não fica salva. A opção CAR CAMERA saiu do OPTIONS do menu principal, onde não teria efeito, e continua na pausa.

Conferido no jogo em CHECKPOINT RUSH, SPRINT DUEL, SPRINT GRID e CIRCUIT RACE: começa na ALTA, C troca, reiniciar volta à ALTA.

Arquivos: `src/render/camera.ts` (`DEFAULT_CAMERA`), `src/main.ts`. Testes: `tests/camera.test.ts`; `npm test` 525/525.

## R409 · 2026-12-27 15:05 · ✅ Feito

> Análise quadro a quadro as gifs em questão https://pin.it/MPTfAgcoJ Veja como é a câmera e efeito do drift e fator de efeito de velocidade e aplique no nosso jogo

**Critérios de aceite:**
- [x] Os GIFs do link são analisados quadro a quadro, com medidas registradas: posição e tamanho do carro na tela, horizonte, giro e atraso da câmera no drift, desfoque, linhas e fumaça
- [x] A câmera de corrida do jogo segue o que foi medido, em corrida normal e no drift, mantendo a câmera alta como padrão ao iniciar
- [x] O efeito visual do drift segue o que foi medido, gerado por código e com desenho próprio
- [x] O efeito de velocidade cresce com a velocidade como na referência e não esconde a pista nem o HUD
- [x] A dirigibilidade não muda
- [x] Capturas antes e depois nas mesmas situações, com FPS medido antes e depois

**Como ficou:** Câmera ALTA com o enquadramento medido no GIF (carro com cerca de 31% da largura, horizonte a 43–45%); a vista antiga virou ALTA AFASTADA. Nas curvas peraltadas a câmera inclina para dentro (antes, para fora). Velocidade em riscos no asfalto de 90 a 300 km/h, com desfoque de tela e linhas nas bordas mais leves. Fumaça mais baixa no drift e marcas de pneu que acompanham a pista inclinada.

Testes: `tests/arcade-handling.test.ts`, `tests/camera.test.ts`. Detalhes em `docs/verification.md`, R409.
