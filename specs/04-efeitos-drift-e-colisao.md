# Spec 04 · Efeitos de drift, fumaça, faíscas, fogo e colisões

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R010 · 2026-12-02 18:36 · ✅ Feito

> deixe mais efeitos ao fazer drift de fumaçã

**Como ficou:** Mais fumaça no drift. `src/render/effects.ts`.

## R011 · 2026-12-02 18:36 · ✅ Feito

> deixe mais efeitos ao fazer drift de fumaça e até faíscas estilo automodelistas ou outrun 2

**Como ficou:** Fumaça e faíscas estilo Auto Modellista / OutRun 2.

## R017 · 2026-12-02 19:25 · ✅ Feito

> dependendo do multiplicador de drift deixe efeitos tipo faísca igual no crazy taxi saindo das rodas, ou se for muito alto até pegando fogo como no need for speed nitro

**Como ficou:** Faíscas (Crazy Taxi) e fogo (NFS Nitro) pelo multiplicador; depois progressivo (R123).

## R018 · 2026-12-02 19:30 · ✅ Feito

> deixe efeitos de fumaça nas rodas na hora do drift igual de jogos arcades tradicionais

**Como ficou:** Fumaça arcade saindo das rodas.

## R025 · 2026-12-02 19:53 · ✅ Feito

> lembre-se de todos efeitos visuais que te pedi na hora do drift, quero deixar bem épico e com cara de arcade

**Como ficou:** Todos os efeitos visuais de drift reunidos.

## R033 · 2026-12-02 20:24 · ✅ Feito

> deve sair fumaça dos pneus ao realizar drift igual no outrun 2

**Como ficou:** Fumaça dos pneus como no OutRun 2.

## R036 · 2026-12-02 20:30 · ✅ Feito

> quero efeito de fumaça ao fazer o drift

**Como ficou:** Fumaça no drift.

## R043 · 2026-12-02 20:40 · ✅ Feito

> melhore os efeitos de fumaça,se precisar baixe assets, deixe mais variada e mais épica

**Como ficou:** Fumaça variada (atlas próprio). `src/render/smokeAtlas.ts`.

## R047 · 2026-12-02 20:49 · ✅ Feito

> dependendo do ranking, alem da fumaça, deve sair faíscas das rodas, ou até fogo, estilo crazy taxi ou need for speed nitro

**Como ficou:** Faíscas e fogo pelo rank; progressivo em R123.

## R122 · 2026-12-03 02:43 · ✅ Feito

> quando os carros baterem nos guardrails deve soltar faíscas e efeitos estilo de burnout 3, baixe assets ou use efeitos de iluminação se precisar

**Como ficou:** Faíscas e flash estilo Burnout 3 nas batidas e raspadas. `src/render/impact.ts`.

## R123 · 2026-12-03 02:47 · ✅ Feito

> Quero melhorar os efeitos do Drift, a fumaça deve ser parcial de ir aumentando de acordo com o tempo do Drift, as marcas no chão deixadas pelo pneu deixe como nos jogos de initial D, os efeitos de fogo devem ser crescente, quanto mais tempo mais incendiando ele vai, desde iniciar em faíscas . Para depois virar leves labaredas para depois virar fogo como é hoje, deixe as transições bem fluidas e que levem tempo para acontecer de maneira bem progressiva

**Como ficou:** Fumaça crescendo com o tempo de drift, marcas estilo Initial D, faíscas → labaredas → fogo.

## R135 · 2026-12-03 06:57 · ✅ Feito

> Vamos melhorar os efeitos de fumaça deixando o efeito mais refinado e saindo a partir dos pneus mesmo como nas imagens de referência

**Critérios de aceite:**
- [x] Fumaça mais refinada, nascendo no contato dos pneus traseiros com o asfalto (não do centro do carro), como nas duas referências (jato baixo que se abre em nuvem atrás de cada roda).
- [x] Jato denso e branco logo atrás de cada pneu, que se expande e esmaece com suavidade, sem quadrados nem cortes duros.
- [x] Sem perder desempenho: a contagem continua escalada pela qualidade.

**Como ficou:** Fumaça nasce no contato de cada pneu traseiro: jatos densos e brancos (puffs pequenos espalhados ao longo do caminho do quadro, sem buracos) que crescem e se abrem em nuvem atrás da roda; tons suaves (sem degraus duros), borda de nanquim leve, base cortada no asfalto (nunca afunda no chão); a fumaça da roda dianteira só em ângulos muito grandes, para não lavar a carroceria (`src/render/effects.ts`).

## R136 · 2026-12-03 06:57 · ✅ Feito

> Mandando outra referência de fumaças para deixar mais refinado no nosso game também

**Critérios de aceite:**
- [x] Referência em pixel art: duas plumas brancas separadas, uma por roda traseira, com puffs arredondados e contorno limpo que sobem e se espalham para trás.
- [x] A fumaça do jogo deve ler como duas colunas distintas (uma por pneu) no começo e se juntar atrás do carro.

**Como ficou:** Duas plumas distintas, uma por roda traseira, de puffs redondos que sobem e se espalham para trás e se juntam atrás do carro; à noite a fumaça ficou clara (#c3c8e2) como na referência.

## R137 · 2026-12-03 06:57 · ✅ Feito

> Deixe as marcas de pneus mais parecidos com essa referência

**Critérios de aceite:**
- [x] Marcas de pneu como na referência (Asphalt 3D): faixas escuras e nítidas, uma por pneu traseiro, contínuas nas curvas, com bordas definidas e leve variação de opacidade.
- [x] Também nas dianteiras em drift forte, mais fracas; ficam no asfalto como no Initial D e somem com a distância (névoa).

**Como ficou:** Marcas escuras e nítidas (#050506, opacidade 0,93) com borda definida, ombro e sulco discretos e leve variação de opacidade ao longo da faixa; brilho só em ângulo rasante, para não sumir no asfalto à noite; faixas mais largas nas traseiras e mais fracas nas dianteiras em drift forte (`src/render/skidMarks.ts`).

## R143 · 2026-12-03 06:57 · ✅ Feito

> Se precisar baixar alguma lib para desenhar melhor as fumaças baixe

**Critérios de aceite:**
- [x] Se ajudar, usar uma lib (licença permissiva) para desenhar melhor a fumaça; caso contrário, refinar o shader próprio. Registrar a decisão.

**Como ficou:** Decisão: sem lib nova. three.quarks e three-nebula aumentariam o bundle e perderiam o visual cel-shaded/nanquim; o shader instanciado próprio foi refinado (densidade suave, corte no asfalto, jatos por roda) e já faz o que as referências pedem.

## R176 · 2026-12-04 00:30 · ✅ Feito

> Melhore os efeitos de Tail Light Trails. Rastros vermelhos deixados pelas lanternas traseiras durante acelerações e utilização de nitro. Deixe bem ao estilo de Need for speed most wanted

**Critérios de aceite:**
- [x] As lanternas traseiras deixam rastros vermelhos de luz (com bloom) ao acelerar forte e, mais longos e intensos, com o nitro, no estilo NFS Most Wanted: fitas que saem das duas lanternas, afinam e somem atrás do carro, seguindo a trajetória (também nas curvas e no drift).
- [x] Os rastros aparecem pela aceleração e pelo nitro, não só pela velocidade, e somem com suavidade ao aliviar.

**Como ficou:** O rastro das lanternas foi refeito no estilo NFS Most Wanted (`src/render/lightTrails.ts`). Duas fitas por lanterna: um núcleo quente quase branco e um brilho vermelho largo, em HDR aditivo com bloom. As fitas aparecem nas acelerações (acelerador fundo e aceleração de 1,2 a 5 m/s², a partir de uns 60 km/h) e em velocidade muito alta (210 a 300 km/h), com até 5 m. Com o nitro (`shiftBoost`, ou seja, a troca perfeita ou a largada perfeita) passam a ter até 10 m e ficam mais largas e fortes. Cada fita segue o caminho real da lanterna, cortado pelo comprimento ao longo da trajetória, por isso se curva nas curvas e no drift. Afinam e apagam na ponta, entram e saem com suavidade e esmaecem perto da lente. O renderer passa a aceleração e o nitro. Há teste novo em `tests/speed-effects.test.ts` (aceleração, nitro mais longo, curva, fade suave). No navegador, aparecem a 185 km/h acelerando e ficam mais longas com nitro a 230 km/h.

## R190 · 2026-12-04 02:00 · ✅ Feito

> O efeito de rastro de luz traseira está muito artificial e pouco natural, refine e deixe mais natural; além disso ele para no drift, deixe ele lá com uma intensidade menor

**Critérios de aceite:**
- [x] O rastro das lanternas fica mais natural, como uma foto de longa exposição: fitas finas com borda suave (sem faixa chapada), brilho que se espalha suave, comprimento que cresce com a velocidade e some de forma gradual.
- [x] No drift o rastro continua, com intensidade menor, seguindo a curva do carro.

**Como ficou:** O rastro das lanternas ficou mais natural (`src/render/lightTrails.ts`). Antes eram faixas largas e chapadas; agora são riscos finos de longa exposição, com núcleo e halo de perfil gaussiano num ShaderMaterial (sem borda) e mais finos (0,05/0,17 m). Afinam até 30% e apagam aos poucos até a ponta, com o comprimento pela velocidade (0,11 s de exposição, até 5 m; nitro até 10 m) e cores menos rosadas. No drift o rastro continua, com 45% da intensidade (`driftShare`; `drifting` vem do renderer), a partir de uns 60 a 110 km/h. Teste novo em `tests/speed-effects.test.ts`. No navegador o drift a 190 a 210 km/h mostra o risco mais fraco.

## R199 · 2026-12-04 05:00 · ✅ Feito

> Batida acima de 200 km/h: câmera lenta igual ao Burnout 3 de PS2, mostrando os dois carros se chocando de um ângulo de câmera aleatório, em câmera lenta, antes de voltar ao jogo

**Critérios de aceite:**
- [x] Uma batida no trânsito acima de 200 km/h dispara um replay de crash: câmera lenta e uma câmera de cinema num ângulo sorteado mostrando os dois carros no choque.
- [x] Durante o crash o jogo fica em câmera lenta, com efeitos de batida (faíscas, pedaços, flash), e depois volta para a câmera normal e o controle do jogador.
- [x] Batidas mais lentas seguem como antes; o crash não se repete em sequência.

**Como ficou:** Batida no trânsito acima de 200 km/h vira um crash no estilo do Burnout 3 (`CRASH_CAM` e `crashShotFor` em `src/render/camera.ts`). O jogo roda a 20% por 2,2 s e a câmera de cinema filma de um ângulo sorteado em volta dos dois carros, fora do cone de trás: na frente, dos lados ou em três-quartos, baixo ou alto, com órbita lenta, zoom e inclinação (`updateCrashCamera` em `src/renderer.ts`). Entram faixas pretas, flash e o título CRASH! com a velocidade (`src/ui/crashCam.ts`, `src/styles/controls.css`). Faíscas e pedaços voam em câmera lenta, o carro atingido é jogado de lado, o som fica abafado (`setSlowMotion` no mixer) e o HUD some. No fim, a câmera de perseguição e o controle voltam. Durante o crash o volante fica reto, e não há outro crash por 6 s. O evento de colisão leva a velocidade de antes da batida e o carro atingido (`speed`/`other`). Testes em `tests/camera.test.ts`. No navegador, uma batida real a 240 km/h disparou o crash com os dois carros em quadro; a 165 km/h, só a colisão normal.

## R202 · 2026-12-04 11:00 · ✅ Feito

> Como nos fliperamas clássicos: quando a pessoa fica muito tempo fazendo um drift, aparecem textos tipo GO!, numa fonte estilo Wangan; não aparecer toda hora, ser aleatório, de vez em quando, e só quando o drift for bem longo

**Critérios de aceite:**
- [x] Num drift longo (alguns segundos), às vezes aparece uma palavra grande de incentivo tipo GO!, GO! GO!, KEEP IT!, com variação.
- [x] O texto usa o estilo das máquinas Wangan: itálico pesado, cromado com contorno, com a linha em japonês, sem cobrir o carro, os medidores nem a corrente de skills.
- [x] Aleatório e ocasional: nunca em drifts curtos, nem em todo drift longo, no máximo duas vezes por drift, com um bom intervalo entre um e outro, sem repetir a mesma palavra seguida.
- [x] Em drifts muito longos, frases mais fortes.

**Como ficou:** Quando um drift dura muito, de vez em quando aparece uma palavra grande de incentivo, como nos fliperamas clássicos (`src/ui/driftCall.ts`, estilo `.rh-call` em `src/styles/hud.css`). No drift longo: GO!, GO! GO!, KEEP IT!, HOLD IT!, NO LIFT!, STAY SIDEWAYS!, PUSH!, MORE!. A partir de 7 s, frases mais fortes: GO! GO! GO!, DON'T STOP!, FULL SLIDE!, ALL THE WAY!, UNSTOPPABLE!, KEEP GOING!. Cada uma tem a sua linha em japonês. Fonte no estilo Wangan: itálico pesado e largo, cromado dourado com contorno preto e faixa de luz (as fortes no cromado azul), com a linha japonesa numa aba âmbar. A palavra entra com um soco e sai num risco, do lado de dentro do drift, sem cobrir o carro, os medidores, o cartão da missão nem a corrente de skills. Aleatório e raro (`DRIFT_CALL`): só depois de 4 s no mesmo drift, em momentos sorteados com 45% de chance, no máximo duas por drift, 11 s de silêncio depois de cada uma e sem repetir a palavra seguida. Num drift de 6 s aparece em cerca de um terço das vezes, num de 9 s em mais ou menos metade. Os subconjuntos das fontes japonesas foram regerados para os novos kanji e kana. Testes em `tests/driftCall.test.ts`. No navegador: as duas aparências; num drift real de 8,2 s uma palavra e num de 55 s exatamente duas; a frase mais larga cabe na tela dos dois lados.

## R207 · 2026-12-04 15:00 · ✅ Feito

> O rival também vai fazer muito drift e ter os mesmos efeitos que eu: fumaça nos pneus, faíscas, o efeito do farol

**Critérios de aceite:**
- [x] O rival usa a mesma física e as mesmas regras de drift do jogador.
- [x] Tem a fumaça, as faíscas e o fogo pelo multiplicador, as marcas de pneu, o rastro das lanternas, o farol aceso, a rolagem e a arfagem da carroceria e as duas rodas.
- [x] Motor próprio, com volume pela distância, panorâmica e Doppler leve.

**Como ficou:** O rival usa a mesma física (`createDuelModel`) e as mesmas regras de drift do jogador. No renderer tem fumaça, faíscas e fogo pelo multiplicador (`createDriftEffects`), marcas de pneu, rastro das lanternas, farol aceso, rolagem e arfagem, duas rodas e pisca-alerta. Tem motor próprio (`src/audio.ts`, `rivalMix`): volume pela distância, panorâmica, filtro e Doppler leve. No navegador, no touge à noite, o rival fez drift em quase todo o trecho, com multiplicador até ×5, fumaça, faíscas, fogo e mais de 2.000 marcas de pneu. (R212: corrigido um erro que limpava as partículas do rival a cada quadro; agora a fumaça, as faíscas e o fogo dele duram como os do jogador.)

## R254 · 2026-12-04 11:00 · ✅ Feito

> Melhorar o efeito de rastro do vácuo e ter um efeito sonoro quando estou no vácuo.

**Critérios de aceite:**
- [x] O efeito visual do vácuo (SLIPSTREAM) fica mais bonito e legível: linhas de vento/ar que se curvam ao redor do carro e do carro da frente, mais densas e rápidas com a força do vácuo, sem cobrir a pista.
- [x] Um som próprio de vácuo (ar oco/sopro de túnel que cresce com a força do vácuo), entrando suave ao pegar o vácuo e saindo ao perder, além de um aviso sonoro curto quando o vácuo carrega.
- [x] Funciona no CHALLENGE e no duelo.
- [x] Testado (testes puros e navegador em segundo plano e sem som); README e specs atualizados.

**Como ficou:** O vácuo ganhou um **rastro próprio**: 12 filetes finos de ar saem da traseira do carro da frente e passam em volta do carro, pelo teto e pelas laterais, até se apagar 3 m atrás dele. Ficam mais densos, claros e rápidos com a carga e somem perto da câmera. É uma malha aditiva com as faixas viradas para a câmera no shader (`src/render/draftWake.ts`), no jogador e no rival. As linhas de velocidade crescem e ficam azuladas com a carga (`draft` e `lineTint` em `src/render/speedLines.ts`).
O **som do vácuo** é um sopro oco de túnel: duas faixas ressonantes de ruído com um leve tremor, que crescem com a carga e sobem com a velocidade, enquanto o vento aberto abaixa. Quando o vácuo carrega, toca um aviso curto (whoosh subindo e duplo ping), uma vez por carga e no máximo a cada 2,5 s (`slipstreamSound` e `slipCueFires` em `src/audio/sfx.ts`).
Funciona no CHALLENGE e no duelo, porque o vácuo é o mesmo nos dois (trânsito e o outro carro). Testado em `tests/slipstream-fx.test.ts` e no navegador headless e sem som, com a carga em 0, 0,5 e 1 (`__rossoDebug.draft`).

## R292 · 2026-12-05 00:52 · ✅ Feito

> Refaça os efeitos de de vácuo, quero algo mais Need for speed underground 2

**Critérios de aceite:**
- [x] o visual de vácuo do R254 (correntes de ar contornando o carro e linhas de velocidade azuladas) é substituído por um visual no espírito do NFS Underground 2, com arte e textos originais
- [x] contador DRAFTING no HUD, como os style points do NFSU2: aparece ao entrar no vácuo, os pontos sobem enquanto o carro fica no vácuo (quanto mais tempo e mais carga, mais pontos) e, ao sair, os pontos são depositados com um +N; os pontos são de verdade (entram na skill chain e na pontuação)
- [x] túnel de vento na tela: borrão radial forte nas bordas, com o centro limpo, vinheta e tom frio, crescendo com a carga do vácuo (pós-processamento na qualidade alta, vinheta também na leve)
- [x] riscos de vento 3D passando pelo carro e pela câmera, saindo da traseira do carro da frente, mais rápidos e longos com a velocidade; também no rival quando ele está no vácuo
- [x] câmera: leve aumento do FOV e trepidação de ar com a carga
- [x] som: entrada no vácuo com um swoosh, depósito dos pontos com um som próprio; o túnel de ar continua
- [x] o aviso SLIPSTREAM do duelo dá lugar ao contador DRAFTING; vale no CHALLENGE e nos duelos
- [x] testes atualizados, npm test, tsc e build passam; conferido no navegador sem som, com capturas

**Como ficou:** Vácuo refeito no espírito do NFS Underground 2, com arte e textos originais. O visual do R254 (filetes de ar contornando o carro, linhas azuladas e duplo ping) saiu.

O que mudou:
- **Contador DRAFTING** (src/draftRun.ts, src/ui/draftMeter.ts), embaixo, no centro:
  - etiqueta cromada entre chevrons que acendem com a carga;
  - os pontos sobem enquanto o carro fica no vácuo: 140/s com carga cheia, até 60% a mais perto de 300 km/h, no máximo 3.000, de 10 em 10;
  - 0,7 s de tolerância fora do vácuo;
  - ao sair, o número vira um +N dourado e os pontos entram na skill chain como a skill DRAFTING (antes SLIPSTREAM, 300 a cada 1,5 s);
  - menos de 1,2 s ou uma batida não pagam nada.
  Vale no CHALLENGE e no duelo; o aviso SLIPSTREAM do duelo saiu.
- **Túnel de vento** (POST.draftBlur): desfoque radial de 0,045 nas bordas (o de velocidade é 0,028), a partir de 0,12 do centro, com bordas frias e escuras, mais uma vinheta fria em CSS (mais forte na qualidade leve).
- **Riscos de vento 3D** (src/render/draftStreaks.ts, no lugar de draftWake.ts):
  - 84 riscos que saem estreitos da traseira do carro da frente, abrem num cone e passam pelo carro e pela câmera;
  - mais rápidos e longos com a velocidade (3,9 m a 250 km/h);
  - também no rival.
- **Câmera:** FOV até +4° e uma trepidação de ar leve.
- **Linhas de anime:** brancas, com só 12% a mais no vácuo.
- **Som:** o sopro de túnel continua; agora há o carro sugado ao começar e o depósito (metais e sinos).

Números no navegador:
- em cerca de 4 s de carga cheia, o contador chegou a 520–550 e depositou +590 e +660;
- atrás do rival de verdade num SP BATTLE, a carga chegou a 0,55 e o contador apareceu, sem bater no HUD do duelo;
- FPS na mesma rodada headless: 28,2 com vácuo e 25,2 sem.

Correções feitas a partir das capturas:
- NaN no shader dos riscos apagava o quadro inteiro pelo bloom;
- o rótulo saía cinza;
- o +N ficava apagado;
- riscos colados na lente viravam barras;
- a vinheta era repintada a cada quadro (agora tem will-change).

Harness: o disco encheu com 319 perfis do Chrome guardados (cerca de 14 GB), que foram apagados com autorização do usuário. O driver agora apaga o perfil ao terminar (--keep-profile mantém) e tem game.logs(). Cenários novos: draft e draft-duel.

Testes: tests/slipstream-fx.test.ts reescrito (12 testes) e tests/slipstream.test.ts atualizado. npm test 402/402, tsc ok, build ok, headless sem som (smoke, draft, draft-duel) com 0 erros de console. Documentação: README, development/README.md, docs/verification.md, skill rosso-headless-test (lições) e memória de efeitos.

## R338 · 2026-12-06 09:12 · ✅ Feito

> Refine as batidas, hoje o meu carro e o carro quase não tem efeito e reação de colisão, melhore isso aí estilo burnout 3

**Critérios de aceite:**
- [x] O carro do trânsito atingido reage de verdade em qualquer velocidade de batida: é empurrado no sentido do impacto, gira, e acima de um limite de velocidade relativa decola, capota/rola, quica no chão e escorrega até parar (em pé ou de teto), depois volta ao fluxo pela reciclagem normal
- [x] Reação em cadeia: um destroço rápido acerta outros carros do trânsito (com limite de profundidade) e os carros do trânsito desviam de faixa de um destroço parado à frente
- [x] O carro do jogador reage: chute de guinada e rebote lateral conforme o ponto do impacto, solavanco da carroceria (rolagem/arfagem) e tremida de câmera proporcional à força, com o controle voltando rápido (arcade)
- [x] Efeitos: faíscas, cacos de vidro e lascas de tinta nas cores dos dois carros, poeira/detritos ao pousar, faíscas raspando de teto ou de lado, fumaça do capô por alguns segundos nas batidas fortes; sons de pouso e raspagem
- [x] A câmera de crash do R199 (acima de 200 km/h) continua e mostra o destroço real em vez do tranco só visual; contato com o rival no duelo também dá o solavanco
- [x] Tudo determinístico (sem Math.random na simulação), igual com o pool de corpos ligado e desligado e no modelo legacy
- [x] Testes de unidade novos, cenário headless com capturas nas três resoluções (1280×720, 1920×1080, 1024×768), FPS comparado antes/depois e 0 erros de console

**Como ficou:** **Feito: batidas com peso, no estilo Burnout 3.**

**O que mudou para o jogador**
- **Carro do trânsito atingido:** reage pela simulação (`src/wreck.ts`, determinística, sem sorteio).
  - Com até 4,5 m/s de diferença, um toque só o empurra, e ele volta para a faixa.
  - Uma batida de verdade o empurra e o gira. A partir de 11 m/s ele sai do chão, rodando e capotando, quica, bate no guard-rail e desliza até parar sobre as rodas ou de teto.
  - Ele leva junto quem estiver no caminho (cadeia curta), e os carros de trás desviam de faixa ou freiam.
  - Depois volta ao fluxo pela reciclagem normal.
- **Seu carro:**
  - leva um tranco de giro (batida fora do centro) e um empurrão de lado (`HIT_REACTION`), que somem em menos de meio segundo;
  - a carroceria sacode nas molas (`JOLT`), também no contato com o rival do duelo;
  - a câmera treme conforme a força.
- **Efeitos** (`src/render/wreckFx.ts`, nas pools de partículas que já existiam, sem chamada de desenho a mais):
  - faíscas, clarão, vidro e lascas das duas pinturas;
  - faíscas raspando, fumaça dos pneus e do motor;
  - poeira e pedaços na queda, chuva de faíscas no guard-rail;
  - fumaça do capô por alguns segundos depois de uma batida forte;
  - sons de queda, raspada, guard-rail e carro levado junto.
- **Câmera de crash do R199** (acima de 200 km/h): continua, mostra o destroço de verdade e sobe com ele até a metade.

**Medido no headless** (cenário novo `crash`: batida por trás a 240 km/h e de raspão a 150 km/h)
- **1920×1080:**
  - batida aos ~281 ms, de 243 para 76 km/h;
  - a 3,05 m de altura aos 0,76 s;
  - leva junto um segundo carro aos 1,49 s;
  - de teto aos 2,42 s, depois de 2 quiques, raspando;
  - de raspão, sai do chão (0,34 m), e a fumaça do capô dura 3,7 s.
- **1024×768:** batida aos 255 ms; de teto aos 2,37 s.
- **1280×720:** sobe 2,54 m, capota, quica 2 vezes e termina de teto.
- **Console:** 0 erros nas três resoluções.

**FPS antes e depois**

O commit do git é de 3/12, antigo demais para servir de "antes". Por isso o código anterior ao R338 foi reconstruído numa pasta separada:
- desfeitas as 71 substituições dos scripts de edição do R338 e o `sed` em `circuits.ts`;
- apagados `wreck.ts` e `wreckFx.ts`;
- o resultado passou no `tsc` e foi compilado com os mesmos assets.

O cenário novo `crash-ab` mede a mesma batida a 240 km/h nos dois builds, com as rodadas intercaladas.

| Resolução | Build | Cruzeiro | Batida | Depois | JS na batida |
| --- | --- | --- | --- | --- | --- |
| 1280×720 (4 rodadas de cada lado, batida confirmada) | Antes | 38,1 | 37,5 | 34,9 | 9,72 ms |
| 1280×720 | Depois | 38,6 | 39,2 | 35,0 | 10,07 ms |
| 1920×1080 (3 rodadas de cada lado) | Antes | 26,3 | 29,4 | 30,9 | 12,48 ms |
| 1920×1080 | Depois | 28,2 | 31,9 | 32,2 | 12,23 ms |

Não há perda de FPS mensurável: a variação entre rodadas do mesmo build é maior que a diferença entre os builds. Os destroços custam cerca de +0,35 ms de JS na batida, e os efeitos usam as pools que já existiam.

**`npm run bench`** (1920×1080, governador no passo 7, `development/output/bench-2026-12-06-11-41-30`):
- passam coast 37,7, draft 40,7, crash 48,3, touge 42,1 e shiosai 41,6, além de sakura, miami e duel na 2ª medição;
- **falham** drift (26,3 / 30,2 FPS, com 1% low de 15 e 19,7) e highway (36,8 / 35,1, com 1% low de 20).

Todas as cenas estão mais rápidas que no bench do R334, quando nove falhavam por causa do custo aceito da nitidez da ALTA (R329–R335). A cena da batida passa com folga. 0 erros.

**Arquivos:** `src/wreck.ts`, `src/render/wreckFx.ts`, `src/traffic.ts`, `src/physics/vehicle.ts`, `src/renderer.ts`, `src/render/effects.ts`, `src/render/impact.ts`, `src/audio/sfx.ts`, `src/game.ts`, `src/slipstream.ts`, `src/main.ts` (debug `rearEnd`, `wrecks`), `development/headless/scenarios/crash.mjs`, `development/headless/scenarios/crash-ab.mjs`, README (Reação das batidas), `docs/verification.md`, `.docs/technical/particle-pools.md`.

**Testes:** `tests/r338-crashes.test.ts`, com 12 testes. `npm test` 529/529, `tsc` limpo, `npm run build` ok, `smoke` a 41,5 FPS com 0 erros.

## R353 · 2026-12-06 20:11 · ✅ Feito

> Mas cool frases que aparecem durante o Drift aparece, deve ter frases como "you are the Drift King"

**Critérios de aceite:**
- [x] O repertório de gritos de drift cresce bastante: mais frases nos dois níveis de hoje (normal a partir de 4 s, forte a partir de 7 s), todas em inglês com a linha em japonês, nomes e frases originais
- [x] Um nível novo, de rei, para o drift épico: ao chegar no multiplicador máximo (×5, 10 s de drift) aparece uma frase como YOU ARE THE DRIFT KING!, uma vez por drift, sem depender do sorteio; a primeira de cada corrida é YOU ARE THE DRIFT KING!
- [x] O nível de rei tem visual próprio (cromado de rei) e fica um pouco mais na tela; nunca se sobrepõe a outro grito; as regras de raridade dos outros níveis (R202) continuam
- [x] Frases longas cabem na tela: o tamanho se ajusta para a frase caber no lado dela em 1280×720, 1920×1080 e 1024×768, sem cortar
- [x] A fonte japonesa (subconjunto) ganha os caracteres novos; testes de unidade e checagem headless com capturas

**Como ficou:** **Feito.**

- **Repertório:** os gritos de drift passaram de 8 + 6 para 16 frases no nível normal (a partir de 4 s) e 14 no forte (a partir de 7 s), todas em inglês com a linha em japonês.
- **Nível do rei:** no ×5 (10 s de drift) sai sempre uma frase de rei, uma por drift, sem sorteio, num repertório de 10 frases.
  - A primeira de cada corrida é YOU ARE THE DRIFT KING! (お前がドリフトキングだ!). As seguintes variam sem repetir a anterior.
  - Uma corrida nova (`reset`) volta a coroar com DRIFT KING.
- **Visual do rei:** cromado próprio (branco, ouro e magenta com contorno violeta, faixa violeta e ouro, aba roxa e dourada), fonte maior, 2 s na tela contra 1,3 s das outras.
- **Sem sobrepor:** a frase do rei espera a anterior sair e mais 0,2 s, e o sorteio normal fica quieto logo antes dos 10 s. Os níveis normal e forte seguem as regras do R202 (45%, 2 por drift, 11 s de silêncio).
- **Frases longas cabem:** `callFontScale` encolhe a fonte até a frase caber em 48% da tela no lado dela.
  - Em 1024×768, YOU ARE THE DRIFT KING! fica em 40,5 px, na caixa 18–428 px; NOBODY DRIFTS LIKE YOU!, em 39,3 px.
  - Em 1280×720, 50,7 px; em 1920×1080, 76 px.
- **Fonte:** o subconjunto japonês da Dela Gothic One foi regenerado e cobre os 426 caracteres japoneses do `src/` (alguns de pedidos antigos também faltavam). Tamanho: de 69.160 para 72.736 bytes.

**Arquivos:**
- `src/ui/driftCall.ts`: `DRIFT_KING`, o nível `king`, `kingAt`/`kingLife`/`kingGap`, `CALL_FIT`, `callFontScale` e `fitCall`;
- `src/styles/hud.css`: `.rh-call.king`, `data-tone='king'`;
- `src/main.ts`: `debug driftCall('king')` e `driftCallWords`;
- `tests/driftCall.test.ts`;
- `development/headless/scenarios/drift-calls.mjs`, cenário novo;
- `dist/assets/fonts/DelaGothicOne-subset.woff2`;
- README, `development/README.md`, `docs/verification.md`.

**Verificação:**
- `drift-calls`, com som, nas três resoluções: 80 medidas cada, 0 problemas, 0 erros de console. Todos os glifos estão presentes, e o cromado do rei aparece em todas as frases de rei. A folha de contato foi vista.
- smoke: 40,3 FPS, 0 erros.
- `npm test` 568/568, `tsc` limpo, build ok.

**Não verificado no jogo:** um drift real de 10 s disparando a frase do rei. Está coberto pelos testes de unidade. No headless, as frases foram mostradas pelo hook de debug.

## R401 · 2026-12-27 10:59 · ✅ Feito

> Análise quadro a quadro do vídeo que te mandei pra você ver como a fumaça funciona e importe no nosso

**Critérios de aceite:**
- [x] Estudo quadro a quadro da fumaça dos pneus do vídeo: quando nasce, forma, cor, crescimento, duração e dissolução, com medidas
- [x] A fumaça dos pneus do jogo segue o mesmo comportamento e estilo, com arte própria
- [x] Sem perda de FPS num drift com fumaça, comparado no mesmo ponto antes e depois

**Como ficou:** Fumaça dos pneus refeita a partir do estudo quadro a quadro do vídeo: leque branco afiado no pneu de fora, colunas de riscos verticais no drift forte, riscos finos no lento, nuvenzinhas na largada. Nasce em 0,1 s e some em até meio segundo. Arte própria, desenhada por código.

Corrigidos no caminho: o lado de fora da curva estava invertido na emissão; em curva peraltada a fumaça nascia enterrada ou no ar; o traço de tinta do carro aparecia por cima da fumaça.

Custo do quadro no drift (Ultra, 1920 × 1080, alternado): mediana de 7,30 para 7,65 ms, dentro dos 16,7 ms de 60 FPS. Desenhos vivos: de 164 para 29.

Arquivos: `src/effects.ts`, `src/procedural/smokeAtlas.ts`, `src/renderer.ts` (`wheelContacts`), `src/render/post.ts`; cenário `tyre-smoke`. Testes: `tests/drift-effects.test.ts`; `npm test` 525/525.

## R417 · 2026-12-28 12:40 · ✅ Feito

> Melhore os efeitos de Drift, câmera, [...] deixe o carro fazendo efeitos e tenha dirigibilidade ao estilo:
>
> https://vt.tiktok.com/ZSt29oa3v/
>
> https://vt.tiktok.com/ZSt2xjJSv/

**Critérios de aceite:**
- [x] Os dois vídeos de referência foram vistos, e o que cada um mostra (efeitos, câmera, jeito de dirigir) está descrito na nota
- [x] Os efeitos do drift mudam de forma visível em capturas de antes e depois, no estilo dos vídeos
- [x] A câmera no drift e no salto acompanha o carro no estilo dos vídeos, sem perder a pista de vista
- [x] A dirigibilidade (entrada, ângulo, controle e saída do drift) segue o estilo dos vídeos, medida antes e depois
- [x] 0 erros de console, FPS sem queda perceptível e nenhuma estreia na contagem da largada

**Como ficou:** - **O que os vídeos mostram**, quadro a quadro: o nariz abre de 35° a 45°, o carro vai para o canto de fora em meio segundo, o horizonte fica quase reto, a câmera anda baixa e perto, a fumaça é fina e baixa e as marcas de pneu são contínuas.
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

Checagens: `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.
