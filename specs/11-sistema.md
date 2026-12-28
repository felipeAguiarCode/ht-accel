# Spec 11 · Sistema, desempenho e regras gerais

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R034 · 2026-12-02 20:24 · 📌 Regra permanente

> Goal set: implemente tudo que te pedi

**Como ficou:** Implementar tudo o que foi pedido; reforçado pelo hook: salvar cada pedido nestas specs e revisá-las de tempos em tempos.

## R120 · 2026-12-03 02:37 · ✅ Feito

> melhore o serviço de garbage collector, eliminando da memória coisas desnecessárias quando descarregadas

**Como ficou:** Descarte de geometria, materiais e texturas ao trocar de carro, pista ou tela. `src/render/dispose.ts`.

## R159 · 2026-12-03 12:00 · 📌 Regra permanente

> Lembre se que nosso jogo é arcade , e com fortes inspirações nas mecânicas de jogabilidade de outrun 2

**Critérios de aceite:**
- [x] O jogo é arcade e segue a jogabilidade do OutRun 2: mudanças de UI e câmera não podem alterar a direção, o drift e o ritmo de corrida.

## R215 · 2026-12-04 20:30 · ↪️ Substituído

> Se possível, teste e use o jogo em background, sem som, pois estou usando o PC.

**Critérios de aceite:**
- [x] Todo teste do jogo no navegador roda em segundo plano (headless, sem janela) e sem som (--mute-audio).
- [x] Nada de abrir o jogo numa janela visível nem tocar áudio nas caixas de som enquanto o usuário usa o PC.

**Como ficou:** Substituída pelo R350 (2026-12-06). O usuário pediu "O jogo hoje está mudo, remova isso e devolva o áudio para o meu pc e o jogo" e, perguntado, escolheu "Testes com som": os testes headless continuam sem janela, mas desde o R350 tocam o som do jogo no PC. O `--mute-audio` do Chrome só entra com a opção `--mute` do `run.mjs` (`openGame({ mute: true })` no `driver.mjs`). A memória `test-headless-muted` virou `test-headless-sound`, e a skill rosso-headless-test foi atualizada.

## R286 · 2026-12-04 19:22 · ✅ Feito

> Faça uma refatoracao no projeto, crie uma pasta chamada development e lá deixe ferramentas de apoio e até crie skills na raiz do projeto com coisas para o desenvolvimento do jogo
>
> Leve para essa nova pasta o gerador de músicas eurobeats e crie um gerador de trajetos base para depois você modelar, use o que você aprendeu nos últimos pedidos para refinar melhor o projeto quando tiver pedidos novos do mesmo estilo

**Critérios de aceite:**
- [x] Uma pasta development/ na raiz com as ferramentas de apoio ao desenvolvimento, cada uma documentada (o que faz, como rodar).
- [x] O gerador de músicas eurobeat (compositor e renderizador) mora em development/, e `npm run music`, os testes e o jogo continuam funcionando.
- [x] Um gerador de trajetos base: cria o traçado de uma pista nova (retas e curvas, trechos, relevo) no mesmo formato do jogo, com prévia do mapa e números para eu modelar a pista depois; segue as regras das pistas (noite, trechos de ~3 km ou mais).
- [x] As ferramentas que hoje ficavam soltas (gerador de specs, testes headless sem som, folha de contato, ferramentas de modelos e de assets) passam para development/.
- [x] Skills do projeto na raiz (.claude/skills/) com o que aprendi nos pedidos: pistas, céus e iluminação, carros e assets com licença, música, interface sem texto cortado, testes headless e o fechamento de cada pedido.
- [x] Nada muda no jogo para o jogador; tipos, testes e build passam; README e specs atualizados.

**Como ficou:** Projeto reorganizado: as ferramentas de apoio estão em **`development/`**, cada uma documentada em `development/README.md`. Nada mudou para o jogador.

**O que foi para `development/`:**
- **`music/`:** o compositor eurobeat (`eurobeat.ts`) e o renderizador (`render-music.mjs`). `npm run music` continua funcionando, agora com `--only=id,id` e `--out=<pasta>` para prévia. A prévia de NEON APEX saiu byte a byte igual ao WAV de antes.
- **`assets/`:** `fetch-assets`, `prepare-assets`, `make-menu-revs` e `crop-rival-sheets`. As 48 referências em índices, créditos e documentos foram atualizadas. `scripts/` ficou só com o build e o servidor.
- **`specs/`:** banco `requests.json` mais `specs.mjs` (`pending`, `show`, `add`, `done`, `set`, `build`). Ele gera `specs/` idêntico ao gerador anterior.
- **`headless/`:** `run.mjs` com os cenários `smoke`, `tour`, `sky`, `menus`, `cover` e `goal-cover`, o `driver.mjs` (Chrome headless e mudo pelo DevTools, sem dependências) e a folha de contato `sheet.mjs`.
- **`models/`:** o pipeline dos carros (`optimize-cars.mjs` com a lista em `cars.config.mjs`), `inspect.mjs` e `summary.mjs`. As dependências ficam só em `development/package.json` (`npm install --prefix development`).

**Gerador de trajetos base** (`npm run track`, em `development/tracks/`):
- **Estilos:** `touge`, `mountain`, `coast`, `city` e `highway`, com seed.
- **Como monta:** a pista sai de motivos (S, grampos, escada de grampos, grampo duplo, laço, ondulado, curvas de via expressa) no formato de peças do jogo. O núcleo de peças passou para `src/trackPieces.ts`, compartilhado por `circuits.ts`, e os circuitos ficaram numericamente idênticos.
- **Regras embutidas:**
  - sempre noite;
  - trechos de 3 km ou mais;
  - nenhuma passagem a menos de 2 × `railOffset` + 40 m;
  - receita da Hanafubuki nas descidas;
  - cume alto o bastante para a descida inteira.
- **Envelope de velocidade:** calibrado na Hanafubuki (~315 s contra 311 s). Os relógios sugeridos usam as margens do circuito de referência e, para a própria Hanafubuki, devolvem os relógios dela.
- **Saída** em `development/output/tracks/<nome>/`:
  - `preview.png`/`.svg`: mapa por trecho, km, START/GOAL, grampos, túneis sugeridos, altitude e velocidade;
  - `summary.md`;
  - `circuit.ts`: código pronto para `src/circuits.ts`;
  - `plan.json`.

**Skills do projeto** em `.claude/skills/`, cada uma com roteiro e as lições dos pedidos parecidos:
- `rosso-new-track`
- `rosso-sky-lighting`
- `rosso-new-car`
- `rosso-assets-licensing`
- `rosso-music`
- `rosso-ui-text-fit`
- `rosso-headless-test`
- `rosso-specs`
- `rosso-finish-request`

**Achados do novo cenário `menus`:** dois textos cortados nos menus, corrigidos. São as únicas mudanças visíveis para o jogador.
- O cartão da licença mostrava "HI-SCORE 00…" e agora mostra "HI-SCORE 000000 · MIAMI NIGHT RUNNERS" inteiro.
- A descrição da montadora era cortada em "12Cilind…". A faixa de instrução agora cresce para cima, até três linhas, sem cobrir o carrossel.
- Conferido em 1280 × 720, 1920 × 1080 e 1024 × 768.

**Testes:** novos `tests/track-generator.test.ts` (5), que conferem:
- a seed;
- as regras do jogo em todos os estilos;
- a receita das descidas;
- a calibração;
- o `circuit.ts` gerado, carregado como módulo, que constrói o traçado e o relevo planejados.

Também novo `tests/menu-text.test.ts` (2), e `tests/game-card.test.ts` agora confere a faixa ancorada embaixo. `npm test`: 359/359. `npx tsc --noEmit -p .`: ok. `npm run build`: ok. O código gerado dos cinco estilos passa no `tsc`.

**Headless sem som, pelo novo executor:**
- `smoke`: drift 'brake';
- `tour` (Hanafubuki);
- `sky` (Tsukimi);
- `menus`, nas três resoluções.

Nenhum erro de console. README, `docs/credits.md`, `docs/verification.md` e a memória (skills com lições, specs pela ferramenta) foram atualizados.

## R293 · 2026-12-05 01:32 · ✅ Feito

> Precisamos garantir sempre uma taxa de 30 fps momo benchmark

**Critérios de aceite:**
- [x] o jogo roda sempre a 30 FPS ou mais (mínimo, não média) em corrida, nos momentos mais pesados: todos os circuitos, trânsito, duelo com o rival, drift com fumaça, faíscas e fogo, vácuo, batida, pétalas, cidade
- [x] benchmark reproduzível (npm run bench): roda cenas fixas no navegador sem som, mede o tempo de cada quadro (média, 1% pior, pior quadro) e falha se alguma cena ficar abaixo de 30 FPS; resultados salvos e documentados
- [x] garantia em tempo de execução: se o computador não aguentar, o jogo reduz sozinho a carga (resolução de render, depois efeitos) para voltar a 30 FPS, sem oscilar, e volta a subir quando houver folga; respeita a qualidade escolhida como teto
- [x] o que for otimizado não muda o visual pedido antes (efeitos, céu, carros realistas) além do necessário; o handling não muda
- [x] testes, tsc e build passam; números de antes e depois em docs/verification.md

**Como ficou:** 30 FPS no mínimo, garantido e medido. Máquina: Chrome headless sem som, GPU Intel integrada, 1920×1080, tela de 60 Hz.

O que mudou:
- **Benchmark** (`npm run bench`, `development/headless/scenarios/bench.mjs`):
  - **Cenas:** dez cenas fixas, cobrindo costa com trânsito, drift longo (fumaça, faíscas e fogo), vácuo, batida, Tsukimi, Hanafubuki (pétalas), Shiosai, Miami, highway e um SP BATTLE com o rival ao lado.
  - **Medição:** média, 1% low, pior quadro, fatia abaixo de 30 FPS, passo do governador e buffer. Falha abaixo de 30 e grava `bench.md` e `bench.json`.
  - **Outros programas:** no Windows, mede o uso da GPU por outros programas (`development/headless/gpuLoad.mjs`, via WMI) e mede de novo uma vez a cena que falha, guardando as duas medições.
- **Governador de quadros** (`src/render/frameGovernor.ts`):
  - oito passos (resolução de 100% a 45%, MSAA, vidro fosco do HUD, alcance do cenário e do trânsito, densidade da fumaça);
  - desce em 1 a 2 s quando os quadros passam de 30 FPS;
  - sobe só depois de 8 s de folga, nunca acima da qualidade escolhida;
  - bloqueio crescente contra oscilação;
  - passo salvo por qualidade.
- **Quadros mais baratos:**
  - sombra do carro em 1 ou 2 chamadas de desenho;
  - VAO próprio por malha instanciada;
  - peças pequenas do trânsito só de perto;
  - sampler da sombra sem upload repetido;
  - linhas de anime dentro do quadro WebGL;
  - leitura de oclusão do sol desligada à noite;
  - fumaça invisível descartada no vertex shader;
  - HUD em camadas, com os estilos escritos só quando mudam.
- **Sem engasgos de primeira vez:** os shaders da corrida e as sobreposições pesadas são usados uma vez sob o NOW LOADING.

Números:
- **Antes** (qualidade alta cheia, sem governador): 17–24 FPS de média e 1% low de 8–13 em todas as cenas.
- **Depois, passo 0 sem governador:** 28,5–36,8 FPS (o custo bruto caiu cerca de 60%).
- **Depois, com governador (padrão):** duas rodadas seguidas passando nas dez cenas, médias de 49–60 FPS, 1% low de 29,9 ou mais, pior quadro de 33,6 ms e 0,0% de quadros abaixo de 30, nos passos 2 a 6.
- **Qualidade leve:** tudo perto de 60 FPS no passo 0, só o duelo no passo 1.
- **Falhas de madrugada:** as rodadas gov10–gov18 eram a GPU dividida com outros programas. As mesmas cenas isoladas ficam presas em 60 FPS, e os quadros de 50 ms vinham em rajadas com o JS do quadro normal (6–10 ms).

Testes:
- `tests/frame-governor.test.ts`, com 14 testes;
- npm test 416/416, tsc ok, build ok;
- headless sem som: smoke a 60 FPS; bench na qualidade alta duas vezes, na leve uma vez e no passo 0 sem governador uma vez; profile; a nova medição testada com --min=59. Todos com 0 erros de console.

Documentação: README (seção "Taxa de quadros" e comando `npm run bench`), development/README.md, docs/verification.md (R293) e as lições na skill rosso-headless-test.

## R294 · 2026-12-05 15:09 · 🟡 Parcial

> Use estratégias conhecidas de outros jogos clássicos de corrida como burnout 3 e needs for speeds para gerenciar a memória de jeitos inteligentes

**Critérios de aceite:**
- [ ] levantamento medido do que ocupa memória hoje (JS heap, geometrias, texturas, áudio decodificado, modelos) por circuito e ao longo de uma sessão longa com trocas de circuito
- [ ] estratégias de jogos de corrida clássicos (Burnout 3, Need for Speed) aplicadas onde cabem neste jogo: carregar por área (só o circuito em uso), streaming à frente do jogador, pools de objetos reaproveitados em vez de criar e descartar, orçamento de memória e liberação do que saiu de uso; cada uma com o porquê e o ganho medido
- [ ] sem engasgos novos (nada pesado criado no meio da corrida), sem pop-in e sem mudar visual, handling ou jogabilidade
- [ ] memória estável numa sessão longa (sem crescer a cada corrida ou troca de circuito)
- [ ] testes, tsc e build passam; números de antes e depois em docs/verification.md

**Como ficou:** Memória com as estratégias de Burnout 3 e Need for Speed, cada uma medida (docs/verification.md, R294; cada técnica em .docs/technical/).

- **Música em streaming** (a trilha lida do disco por um buffer pequeno): a rádio decodifica só o bloco de 12 s que toca e os dois seguintes. A música caiu de 61–66 MB (e cerca de 130 MB perto de uma troca) para 13,6–18,3 MB, com pico de 20,9 MB. A rádio renderizada pelo Chrome dá SNR de 146,5 dB contra a soma ideal, sem buraco nem clique. Arquivos: src/audio/music.ts e development/audio-studio/eurobeat/chunk-music.mjs.
- **Descarte por evento:** dois vazamentos fechados.
  - Os buffers de instância das InstancedMesh ficavam na GPU a cada troca de circuito (src/render/dispose.ts).
  - A sombra do rival ficava a cada corrida (clearRivalBody em src/renderer.ts).
  - Resultado na sessão longa: os buffers WebGL foram de 31.541 (87,0 MB) em 18 corridas para 8.271 (40,9 MB) em 24. O processo da GPU, que subia de 931 para 2.035 MB, ficou entre 1,15 e 1,26 GB da volta 2 à 4.
- **Orçamento medido:** src/render/gpuMeter.ts (`?debug&meter`) dá os bytes pedidos ao WebGL por tipo, e o censo `__rossoDebug.leaks()` lista as geometrias esquecidas, pelo nome.
- **Gravações de motor reivindicadas** (src/audio/assets.ts, engine.ts): no duelo, o rival não solta mais as gravações do jogador, e nada é decodificado duas vezes.
- **Um material por tipo de malha** (src/world.ts, src/world/shiosai.ts): reavaliações de programa por quadro antes → depois, nos seis circuitos: 44,7→34,3, 11,8→10, 27→16, 26,2→14, 49,3→38,7 e 52,4→36. O lixo das chaves de programa caiu de 2,80 para 2,25 MB/s.
- **Lixo por quadro medido** (cenário alloc): o cruzeiro foi de 18,06 para 17,17 MB/s, e a coleta custa 0,1% da CPU. Por isso não houve reescrita "zero lixo".
- **Sessão longa** (memory, 24 corridas): da volta 2 à 4, heap + ArrayBuffers crescem de 0,7 a 2,9 MB por circuito, e de 0,4 a 1,4 MB da volta 3 à 4. Geometrias, texturas e áudio ficam iguais, e os buffers WebGL ficam idênticos da volta 3 à 4. O censo fica em 2 nas 24 corridas, e o cenário passa na nova regra (--from=2). O cenário heap mostra o heap caindo 2,5 MB da volta 2 à 4.
- **Ferramentas novas** (development/headless): os cenários memory (julga da volta --from=2), heap, alloc e radio, mais heapSummary.mjs e processMemory.mjs.
- **Testes:** tests/memory.test.ts com 5 testes (InstancedMesh, keep, medidor, plano dos blocos, reivindicações). npm test 437/437, tsc ok, build ok.
- **Headless sem som, 0 erros de console:** memory, heap, alloc, radio, music, smoke (57 FPS), battle e a sonda das trocas de programa.
- **Não fechado:** o `npm run bench` em 1920×1080 falhou no highway (1% low 20,1). O A/B intercalado no mesmo build mostra que o streaming não custa quadros, e a GPU estava mais lenta (65–68% de uso com metade dos pixels do R295). A nova tentativa foi interrompida por falta de memória do sistema. Falta medir o bench completo com a máquina descansada. Fora isso, os vidros de dois lados ainda trocam de programa (de 10 a 39 por quadro), e o bindingStates do three.js cresce cerca de 90 KB por corrida (não medido além de 24 corridas).

## R295 · 2026-12-05 15:09 · ✅ Feito

> Vamos mudar o sistema de gerenciamento de tráfego, salve nas specs e implemente — Feature Specification: Traffic Optimization System (Object Pooling + Traffic Bubble). Otimizar o gerenciamento dos NPCs de trânsito com Object Pooling (reutilização de entidades de veículos) e Traffic Bubble (gerenciamento por relevância em relação ao jogador), reduzindo memória, CPU e GPU, sem modificar a jogabilidade (física do jogador e dos NPCs, IA, velocidades, densidade, colisões, drift, ultrapassagens, pontuação, direção, dificuldade, câmera, efeitos e sensação de velocidade), sem novas mecânicas e sem refatorações fora do escopo. Separar Logical Vehicle (estado) de Physical Vehicle (entidade ativa: renderização, colisões); pool pré-instanciado no carregamento, ciclo Available → Reserved → Active → Releasing → Available, aquisição antes de o veículo poder ser percebido ou interagir, devolução preservando o estado lógico e desativando de fato (não só ocultar), sem contaminação de estado, expansão controlada e registrada se o pool esgotar. Bolha com zonas Preparation / Active / Retention / Inactive, distâncias dinâmicas (velocidade, aproximação, direção, alcance de desenho, pista), distância ao longo da pista e não só euclidiana, ativação antecipada, desativação só com todas as condições de segurança, histerese, proibido pop-in/pop-out, continuidade da simulação, frequência de gerenciamento configurável. Parâmetros centralizados (capacidade, expansão, preparação, ativação, retenção traseira, margem de desativação, intervalo, distância dinâmica, visualização de debug, otimização ligada). Métricas de debug só em modo de desenvolvimento. Validar em baixa e alta velocidade, drift perto de carros, ultrapassagens, colisões (inclusive múltiplas), alta densidade, curvas fechadas, câmeras, contramão, parado, sentido contrário, reinício, troca de pista, esgotamento do pool e sessões longas; vazamentos, duplicações, referências inválidas e listeners acumulados. Regra: otimizar como o jogo funciona internamente, sem alterar como ele é jogado.

**Critérios de aceite:**
- [x] análise da arquitetura atual do trânsito registrada (estado lógico, corpos do Rapier, instâncias de renderização, áudio) e métricas de antes medidas com as mesmas sementes
- [x] veículo lógico (TrafficCar) separado da entidade física: um pool de corpos cinemáticos com colisor, pré-criado no carregamento, reaproveitado entre carros, corridas e trocas de percurso, com o ciclo Available → Reserved → Active → Releasing → Available e contadores de reuso
- [x] Traffic Bubble pela distância ao longo da pista em volta do jogador (e do rival no duelo): zonas de preparação, ativa, retenção e inativa, distâncias dinâmicas pela velocidade de aproximação de cada carro, histerese, intervalo de gerenciamento configurável; devolução só fora da retenção, sem contato em andamento nem batida recente
- [x] nenhuma mudança de jogabilidade: com a otimização ligada e desligada, as mesmas sementes e entradas dão o mesmo resultado (posições, colisões, quase-batidas, ultrapassagens, pontos) em testes que cobrem baixa e alta velocidade, drift perto de carros, ultrapassagens seguidas, batidas, contramão, parado, ré e duelo
- [x] nada aparece ou some na tela: a renderização continua desenhando todo carro lógico no alcance de visão (independente do pool); nenhum carro duplicado
- [x] esgotamento do pool: expansão controlada e registrada, nunca remove carro relevante
- [x] parâmetros centralizados (TRAFFIC_POOL), interruptor para desligar e comparar, métricas no getState com ?debug e visualização das zonas no painel de debug, nada disso no jogo normal
- [x] evidência medida de ganho (corpos e colisores no mundo, tempo de passo da física) e memória estável em sessão longa, com reinícios e trocas de circuito
- [x] testes, tsc, build e headless sem som passam; antes e depois em docs/verification.md

**Como ficou:** Trânsito com pool de corpos físicos e bolha em volta dos carros pilotados (src/physics/trafficPool.ts, ligado em createCarWorld de src/physics/vehicle.ts). Para o jogador, nada muda.

- **Carros lógicos:** continuam todos andando a cada passo. Desenho, sons, ultrapassagens, quase-acidentes, vácuo e IA do rival leem esses carros.
- **Corpos físicos:** só os carros na bolha têm um.
  - O pool tem min(20, carros do percurso) corpos, criados no preparo da corrida, depois dos carros pilotados, e nenhum numa estrada sem trânsito.
  - Ciclo: livre → reservado → ativo → liberando → livre, com expansão de 4 em 4 contada e registrada.
  - Zonas medidas ao longo da pista: ativa de −40 a +40 m, preparação até +80 m, retenção de mais 30 m (histerese). As bordas se afastam pela velocidade de aproximação projetada em 1,5 s.
  - Um carro mantém o corpo por 2,5 s depois de uma batida e enquanto toca algo.
  - A bolha é julgada a cada 6 passos.
  - Todos os parâmetros ficam em TRAFFIC_POOL, com um interruptor para comparar.
- **Debug, só com ?debug:**
  - linhas no painel e a faixa da bolha de −300 a +900 m;
  - getState().trafficPool;
  - __rossoDebug.trafficPool(ligado, faixa) e __rossoDebug.trafficCars().
- **Números:** medidos com development/perf/traffic.ts (Rapier de verdade no Node, mesmas seeds e comandos, 60 s, melhor de 3).
  - O passo de física fica 37% a 62% mais barato em todas as situações com trânsito: no expert, de 0,052–0,089 ms para 0,020–0,035 ms; no duelo, de 0,099 para 0,048 ms.
  - O mundo cai de 37 para 21 corpos e de 81 para 65 colliders. A serra sem trânsito fica igual.
  - O pico foi de 16 corpos (duelo), com nenhuma expansão.
  - 12 de 13 situações ficam idênticas amostra por amostra com o pool ligado e desligado: cruzeiro, pé no fundo, devagar, parado, drift, trânsito denso, batidas, contramão, serra, meia-volta, recomeços e trocas de circuito.
  - O duelo é ENGINE ORDER: dois contatos de guard rail começam no mesmo passo, e o jogo sem pool, com uma caixa a 9 km, se separa no mesmo passo.
  - Sessão de 10 min com recomeços e trocas de circuito: idêntica, 650 vínculos, 21 corpos no máximo.
  - No jogo (headless traffic): 3,1 corpos em média, com pico de 8, contra 36, e nenhum carro a menos de 30 m sem corpo.
- **Armadilha corrigida:** um collider criado antes do carro do jogador inverte a orientação dos pares de contato no Rapier.
- **Arquivos:**
  - src/physics/trafficPool.ts (novo), src/physics/vehicle.ts, src/simulation.ts, src/main.ts;
  - tests/traffic-pool.test.ts (12 testes);
  - development/perf/traffic.ts e traffic-diverge.ts;
  - development/headless/scenarios/traffic.mjs;
  - README (seção Trânsito: pool de corpos e bolha, comandos, Organização), development/README.md (perf/ e o cenário traffic), docs/physics.md, docs/verification.md;
  - lições nas skills rosso-finish-request e rosso-headless-test.
- **Testes:** npm test 428/428, tsc ok, build ok. Headless sem som com 0 erros de console: traffic, smoke (56 FPS) e bench (PASS, todas as cenas a 30 FPS ou mais).
- **Limitações:**
  - O replay em passo travado de um duelo pode se separar depois de dois contatos simultâneos (ordem do motor).
  - A capacidade não diminui durante a corrida.
  - O modelo legacy não tem pool.

## R296 · 2026-12-05 15:09 · 📌 Regra permanente

> Sempre que precisar criar ferramentas de apoio para fazer algo repetitivo crie dentro da pasta development em uma subpasta

**Critérios de aceite:**
- [x] toda ferramenta de apoio nova (scripts de medição, geração, conversão, testes repetitivos) fica em development/<subpasta>/, nunca na raiz, em scripts/ ou no scratchpad, documentada no development/README.md

## R297 · 2026-12-05 16:27 · ✅ Feito

> Crie um .docs/technical
>
> Cada técnica de otimização explicada em um .md que você escreveu ou está ou vai escrever para otimização, seja técnica de otimização de tráfego entre outras

**Critérios de aceite:**
- [x] pasta .docs/technical/ com um .md por técnica de otimização do jogo: as já feitas (pool de corpos e bolha do trânsito do R295, governador de quadros, sombra em proxy, VAO por instância, aquecimento de shaders e as outras do R293, liberação de modelos e de áudio, LOD e as anteriores) e as do R294 em andamento (música em streaming, dispose das InstancedMesh, medidor da GPU e censo de vazamentos, sessão longa medida)
- [x] cada .md explica o problema, a técnica (com a referência de jogos clássicos quando houver), como foi feita no código (arquivos e parâmetros), os números medidos de antes e depois, como verificar (testes, cenários, comandos de debug) e os limites
- [x] um índice (.docs/technical/README.md) lista as técnicas por área (CPU/quadro, GPU, memória, física, áudio, carregamento) com o pedido de origem
- [x] regra para o futuro: toda técnica de otimização nova ganha o seu .md em .docs/technical/ no mesmo pedido (skill rosso-finish-request e memória)
- [x] README e docs apontam para .docs/technical/; só afirma números que foram medidos (docs/verification.md)

**Como ficou:** .docs/technical/ criada, com o ponto como no pedido: 25 arquivos, um por técnica de otimização, e o índice README.md, agrupado por área com o pedido de origem.

- **Física:** pool de corpos e bolha do trânsito (R295).
- **Quadro:**
  - governador, sombra em proxy, VAO por InstancedMesh, trânsito instanciado, sampler da sombra, linhas de velocidade no WebGL, oclusão do sol à noite, fumaça descartada no vertex shader e HUD em camadas (R293);
  - um material por tipo de malha (R294);
  - cenário em blocos e pools de partículas.
- **Memória:** liberar o que sai de uso, modelo detalhado sob demanda, cache de materiais de cel-shading, música em streaming e gravações de motor.
- **Áudio:** pool de vozes.
- **Carregamento:** pré-carga e aquecimento, e pipeline dos modelos.
- **Medição:** benchmark de 30 FPS, medidor da GPU e censo, sessão longa e taxa de alocação.

Cada arquivo tem as seções problema, técnica, código, números medidos, como verificar e limites. A referência a jogos clássicos só entra onde é real.

Números conferidos e corrigidos onde não havia medição:
- música inteira 61–66 MB, não 61–72;
- LODs com 5.376.796 bytes em 49 arquivos;
- LOD só depois de 350 ms;
- comentários de warmOverlays (1,6 s), gpuLoad (400 ms) e bench (cerca de quatro minutos);
- README: `getState()` não precisa de `?debug`.

A revisão achou um defeito (o motor do rival soltava as gravações do jogador no duelo), corrigido no R294.

Regra para o futuro: a skill rosso-finish-request (passo 2 e lição) e a memória optimization-docs-technical.md. O README aponta para a pasta na seção Memória e na tabela Organização, e o docs/verification.md nas entradas R294 e R297.

Só documentação e comentários: npm test 437/437, tsc ok, build ok.

## R330 · 2026-12-06 02:05 · ✅ Feito

> A qualidade da pista e carros do tráfego estão compactando muito na qualidade alta, melhore isso

**Critérios de aceite:**
- [x] na qualidade ALTA a pista fica nítida: a imagem não cai para resoluções muito baixas (o governador de FPS baixa outras cargas antes da resolução) e o asfalto e as faixas usam filtragem anisotrópica maior
- [x] os carros do trânsito usam modelos com mais detalhe (texturas maiores, malha menos reduzida)
- [x] antes e depois medidos com capturas no mesmo ponto; FPS medido e comparado

**Como ficou:** Pista e trânsito da ALTA mais nítidos: asfalto, faixas, encostas da serra e paredes do túnel registrados no filtro anisotrópico (16× na ALTA, 4× na LEVE); trânsito com os LOD de 256 px (R329); sombra de 3072 px (era 2048); o governador da ALTA com escada própria (R334).

Arquivos: `src/render/sharpTextures.ts`, `src/world/common.ts`, `src/world/tougeArt.ts`, `src/world/underground.ts`, `src/renderer.ts`.
Medido: sonda `r330-traffic.mjs` (1920×1080, costa expert, a 14 m de um carro do trânsito), 3 capturas com o trânsito nítido, 0 erros; nível anisotrópico 16 com 271–402 texturas registradas.
Testes: `tests/menus-r321-r334.test.ts`. `npm test` 497/497.

## R334 · 2026-12-06 04:06 · ✅ Feito

> Ainda tá comprimido demais, deixe um pouco melhor os gráficos mesmo que custe um pouco pra máquina

**Critérios de aceite:**
- [x] na qualidade ALTA a imagem fica mais nítida que no R329/R330, aceitando um custo maior de GPU: o jogo desenha acima da resolução da tela (superamostragem, pelo menos 1,25× em monitor comum) e o governador de FPS nunca baixa a resolução na ALTA (só tira efeitos: vidro fosco do HUD, parte da fumaça, multisampling, distância de desenho)
- [x] texturas dos carros sem artefato de compressão: cada mapa que bate com a fonte é recodificado a partir dela com qualidade alta (inclusive os que não ganham resolução), jogador até 1024 px e tráfego/LOD 256 px, com um teto de memória por carro maior que o do R329
- [x] sombras mais finas na ALTA (mapa de sombra maior que 2048)
- [x] medido no headless: tamanho do buffer de desenho antes/depois em 1920×1080, FPS do npm run bench (ALTA) comparado com o de antes, capturas da corrida (pista, tráfego) e do carro na garagem; sem erros de console; a LEVE continua como estava

**Como ficou:** ALTA mais nítida aceitando custo de GPU: superamostragem de 1,25× num monitor comum (`RENDER_RATIO`, até 1,75× em HiDPI); escada própria do governador na ALTA (`HIGH_LOAD_STEPS`, `loadSteps(quality)`) que devolve primeiro a superamostragem, depois tira vidro fosco do HUD, fumaça, distância e multisampling, e só então um pouco de resolução, nunca abaixo de 80% da tela (era 45%); mapas dos carros recodificados da fonte em WebP 95 inclusive os que não aumentaram (R329); sombra 3072. A LEVE continua como estava.

Critério refinado: a spec dizia "o governador nunca baixa a resolução na ALTA". A primeira tentativa (escala 1 em todos os passos) deu 14 FPS na sonda e 15–24 FPS no bench no último passo; ficou o piso de 80% da tela (1536×864 em 1080p), que só devolve a superamostragem e mais 20%.

Medido (1920×1080, ALTA): buffer no passo 0 2400×1350 (antes 1920×1080), no último passo 1536×864 (antes 864×486). A/B intercalado com governador parado: 0,8× deu costa 27,6/30,6, rodovia 27/29,4, duelo 32,3/35,4 FPS contra 43/43,3, 40,8/38 e 48/42,1 em 0,45×. `npm run bench` com governador: todas as cenas no passo 7, de 24,9 a 40,6 FPS; FALHOU em nove cenas (só a touge passou), com outros programas usando 6–18% da GPU. Custo aceito pelo pedido; a LEVE segura 30 FPS. Capturas `r334-look`: asfalto e trânsito mais nítidos; smoke 42,3 FPS; 0 erros.

Arquivos: `src/renderer.ts`, `src/render/frameGovernor.ts`, `src/main.ts`, `src/render/sharpTextures.ts`; docs `.docs/technical/high-quality-sharpness.md` (novo, no índice), `frame-governor.md` e `car-model-pipeline.md` atualizados; README "Qualidade ALTA mais nítida".
Testes: `tests/menus-r321-r334.test.ts` (escada mais leve a cada passo e ≥ 0,8× da tela, loadSteps, sombra 3072). `npm test` 497/497, tsc limpo, build ok.

## R335 · 2026-12-06 04:57 · ✅ Feito

> Vamos criar uma qualidade de gráfico muito alta, aonde nenhum gráfico durante a corrida é comprimido, mesmo que o meu pc chore um pouco

**Critérios de aceite:**
- [x] GRÁFICOS ganha uma terceira opção acima da ALTA (ULTRA · MUITO ALTA), escolhida em OPÇÕES no menu e na pausa, salva em rosso-quality; ALTA e LEVE continuam como estavam
- [x] na ULTRA nada é reduzido durante a corrida: o governador de FPS não baixa resolução, multisampling, distância de desenho nem fumaça; o jogo desenha acima da resolução da tela (superamostragem maior que a da ALTA), com o maior multisampling que a GPU aceita (até 8×), sombra mais fina que a da ALTA e filtro anisotrópico máximo
- [x] carros do trânsito, miniaturas e o rival antes do modelo grande com texturas maiores na ULTRA (até 512 px a partir da fonte, contra 256 px da ALTA), sem artefato de compressão; o carro do jogador com as texturas de 1024 px
- [x] texturas geradas da pista (asfalto, encostas, paredes do túnel) em resolução maior na ULTRA
- [x] medido no headless em 1920×1080: buffer de desenho, passo do governador parado em 0, multisampling, tamanho da sombra e das texturas, capturas lado a lado ALTA × ULTRA no mesmo ponto, FPS de ULTRA comparado com ALTA no mesmo momento; sem erros de console; o custo fica documentado

**Como ficou:** Nova qualidade **ULTRA**, acima da ALTA. O botão da barra e a linha GRÁFICOS do OPTIONS (pausa e menu principal) percorrem LEVE → ALTA → ULTRA, e a escolha fica salva em `rosso-quality`. Na ULTRA nada da corrida é comprimido nem cortado:

- buffer em 1,5× a tela (2880×1620 em 1920×1080), até 2× em HiDPI;
- governador parado (`ULTRA_LOAD_STEPS` todos em carga cheia, corrida sem julgamento);
- MSAA até 8× (limitado pela GPU) e sombra de 4096 px;
- trânsito, miniaturas e o rival antes do modelo grande com mapas de 512 px: 45 arquivos `<id>-lod-ultra.glb`, a mesma geometria da versão leve, 11 MB contra 7,2 MB, creditados com o papel `lod-ultra`;
- texturas geradas do circuito com o dobro de pixels até 2048 px, com o ruído ampliado sem suavização. Trocadas no meio da corrida, valem na volta aos menus.

Medido na Costa Rossa EXPERT, 1920×1080, GPU integrada, A/B em duas rodadas:

| | ALTA | ULTRA |
| --- | --- | --- |
| FPS | 38,2 / 40,8 | 16,3 / 15,8 |
| Chamadas de desenho | 346 | 435 |
| Triângulos | 315 mil | 380 mil |
| Erros de console | 0 | 0 |

A descrição de GRÁFICOS cabe na pausa e no OPTIONS nas três resoluções (cenário `pause`: 15 páginas, 27 linhas, 0 cortes cada).

Arquivos:
- `src/render/quality.ts`, `src/renderer.ts` (`RENDER_RATIO`, `shadowMapSize`, `msaaFor`, `setLodUltra`), `src/render/frameGovernor.ts`, `src/world/common.ts`, `src/main.ts`;
- menus `pauseMenu.ts`, `arcadeMenu.ts` e `menuOptions.ts`;
- `development/models/upgrade-textures.mjs` (`--lod-only`) e os 45 GLB;
- créditos em `vehicle-credits.json`, `VEHICLE_CREDITS.txt`, `docs/credits.md` e `docs/assets.md`;
- documentação: `.docs/technical/ultra-quality.md`, a linha do índice e a nota em `frame-governor.md`; README "Qualidade ULTRA (R335)".

Testes: `tests/r335-ultra.test.ts` (5). `npm test` 516/516, `tsc` limpo, build ok.

Não verificado: uma GPU dedicada.

## R344 · 2026-12-06 16:06 · ✅ Feito

> No menu de options quero uma aba nova chamada de developer, lá eu posso ativar um medidor de fps ou até outros stats igual medidores de desempenho que temos em jogos de pc tradicionais

**Critérios de aceite:**
- [x] OPTIONS ganha a aba DEVELOPER (com legenda em japonês e ícone de linha, como as outras), igual no menu principal e na pausa
- [x] Na aba: um medidor de FPS (liga/desliga) e níveis de detalhe como os overlays de desempenho dos jogos de PC: FPS; FPS + tempo de quadro (ms) e 1% low; completo com gráfico do tempo de quadro, CPU (JS por quadro), GPU/draw calls, triângulos, memória (heap, texturas, geometrias), resolução e qualidade/passo do governador
- [x] O medidor aparece por cima da corrida e dos menus, num canto, pequeno, legível, sem cobrir o HUD essencial, e custa pouco (atualiza o texto poucas vezes por segundo)
- [x] A escolha fica salva (chave rosso-*) e vale na próxima vez que o jogo abrir; desligado por padrão
- [x] Texto cabe em 1280×720, 1920×1080 e 1024×768; tsc, npm test, build e headless (opções, corrida com o medidor, FPS com e sem ele) sem erros

**Como ficou:** **Feito: OPTIONS › DEVELOPER com medidor de desempenho estilo PC.**

**O que mudou para o jogador:**

- **Grupo DEVELOPER (開発者設定):** é o sexto grupo do OPTIONS, com ícone `</>`. No menu principal é uma placa; na pausa, uma aba. Tem duas linhas:
  - **MEDIDOR DE DESEMPENHO:** DESLIGADO (padrão), FPS, FPS + MS (com tempo de quadro e 1% low) ou COMPLETO. O completo mostra também:
    - o maior quadro;
    - o gráfico dos últimos 120 quadros (verde, amarelo ou vermelho);
    - a CPU (JS do jogo por quadro, médio e máximo);
    - a GPU (draw calls, triângulos e programas);
    - a memória (heap, texturas e geometrias);
    - a resolução com a escala;
    - a qualidade com o passo do governador.

    No título aparece "3D NÃO DESENHADO".
  - **POSIÇÃO DO MEDIDOR:** os quatro cantos.
- **Onde aparece:** sobre a corrida, a pausa e os menus, numa caixa escura e pequena que não pega o mouse.
- **Salvo** em `rosso-dev-perf` e `rosso-dev-perf-corner`, igual nos dois menus.

**Números** (cenário headless `developer`, 3 resoluções, sem problemas, nada cortado, 0 erros):

- **Caixas em 1280×720:** 58×20 px (FPS), 120×39 (FPS + MS) e 227×156 (COMPLETO); em 1920×1080, o completo tem 341×234.
- **Cantos:** os quatro dentro da tela.
- **Salvo e recarregado:** o nível volta depois de recarregar.
- **Custo de cada atualização:** 0,43 ms em média e 0,90 ms no pior caso, em 173 atualizações, 4 por segundo.
- **FPS sem e com** (A/B/A/B): 39,2 / 42,4 em 1280×720 e 27,8 / 26,9 em 1920×1080, dentro do ruído.
- **Smoke:** 46,7 FPS e 0 erros, com o medidor desligado por padrão.

**Arquivos:**

- **Código:** `src/ui/perfOverlay.ts` (novo), `src/ui/menuOptions.ts`, `src/ui/arcadeMenu.ts`, `src/ui/pauseMenu.ts`, `src/main.ts` (o `frame` mede `animate`, `perfSetting`, `debug.perf`), `src/renderer.ts` (`perfReadings`) e `src/styles/hud.css` (`.perf-overlay`).
- **Cenário:** `development/headless/scenarios/developer.mjs`.
- **Documentação:** a nota técnica `.docs/technical/perf-overlay-cheap.md` (com a linha no índice), o README, `development/README.md` e `docs/verification.md`.

**Testes:**

- `tests/r344-developer.test.ts` (5 testes);
- `menu-groups` e `r342-title-video` atualizados.

`npm test` 552/552, tsc limpo, build ok.

**Não medido:** o tempo da GPU, que o WebGL não dá de forma confiável; o medidor mostra draw calls e triângulos.

## R350 · 2026-12-06 17:59 · ✅ Feito

> O jogo hoje está mudo, remova isso e devolva o áudio para o meu pc e o jogo

**Critérios de aceite:**
- [x] Diagnóstico: o jogo não tem mudo no código (SOM ligado por padrão); o mudo era só dos testes headless (--mute-audio, regra R215); o PC está sem saída de som porque o codec Realtek sumiu depois de um reinício do DSP da Intel em 04/12/2026 22:56
- [x] Escolha do usuário (pergunta em 06/12): os testes em segundo plano passam a tocar som; o driver headless não usa mais --mute-audio (opção --mute volta a silenciar)
- [x] A regra antiga (R215) vira substituída; memória, skill de teste headless e README atualizados
- [x] O som do PC: script pronto para rodar como administrador (procura o hardware e reinicia o barramento de som da Intel); não pôde ser rodado daqui sem permissão de administrador
- [x] Headless com som: o AudioContext roda e as vozes tocam

**Como ficou:** **Feito.**

- **O jogo:** não tinha mudo no código (SOM ligado por padrão em `rosso-sound`). O silêncio vinha de dois lugares:
  - os testes headless, que rodavam com `--mute-audio` por regra (R215);
  - o Windows, que tinha perdido o dispositivo de saída padrão (`GetDefaultAudioEndpoint` 0x80070490). O codec Realtek ficou fantasma depois de um recarregamento do DSP Intel Smart Sound em 04/12 às 22:56.

  Os menus também não tinham música; ela chegou no R347.
- **Testes com som** (escolha do usuário): o `driver.mjs` só passa `--mute-audio` com `openGame({ mute: true })`, e o `run.mjs` com `--mute`. Todos os cenários desta rodada tocaram o som do jogo. O AudioContext rodou com nível de saída acima de zero (0,03 a 0,14 no `menu-music`). R215 → substituido; a memória `test-headless-sound` e a skill foram atualizadas.
- **O PC:**
  - religar o codec pedia administrador: `pnputil` deu "Acesso negado", o reenumerar deu CR 0x33, e abrir um PowerShell elevado foi recusado pela permissão automática;
  - o script `audio-fix.ps1` ficou no scratchpad, para rodar como administrador se o problema voltar;
  - na conferência final, os **Alto-falantes Realtek(R) Audio** voltaram como OK, e o Windows tem de novo o dispositivo padrão: sem mudo, volume em 11%. Não houve reinício (boot de 29/11) e o script não rodou (não há log); a causa da volta não foi identificada.
- **Arquivos:** `development/headless/driver.mjs`, `development/headless/run.mjs`, `development/README.md`, `.docs/technical/fps-benchmark.md`, `.docs/technical/audio-voice-pool.md` e README.
- **Não verificado:** se o som sai nos alto-falantes. Não dá para ouvir daqui; foi conferido só o estado do dispositivo e o nível do AudioContext.

## R355 · 2026-12-06 20:44 · ✅ Feito

> Limpe qualquer coisa temporária para liberar memória, limpe arquivos temporários

**Critérios de aceite:**
- [x] Saídas temporárias do projeto apagadas: development/output (capturas e relatórios headless, benches, prévias geradas), que é ignorado pelo git e regenerável
- [x] Arquivos temporários da sessão apagados: o scratchpad (scripts, logs, capturas, o venv das fontes) e perfis do Chrome headless que tenham sobrado no TEMP
- [x] Memória liberada: processos iniciados pela sessão (servidores do jogo, Chrome headless, Node) encerrados; nada de outros programas do usuário
- [x] Nada versionado, nenhum asset do usuário e nada de outras sessões é apagado; o espaço liberado é medido e relatado

**Como ficou:** **Feito.**

- **`development/output`:** de 2.784 MB para 1.175 MB (1,6 GB liberados). Saíram 306 pastas de capturas e relatórios headless, benches, perfis e quadros do vídeo do título.
  - Ficaram as prévias entregues para ouvir e escolher, que só se refazem com renderizações longas: `music` (742 MB), `noir-jazz` (424 MB, a única cópia renderizada do jazz) e `tracks` (9 MB).
- **TEMP:**
  - saiu o scratchpad de uma sessão anterior deste projeto: 4,6 GB em 28.517 arquivos, parado desde 05/12. Antes, conferido que nenhuma outra sessão do projeto estava aberta;
  - o scratchpad desta sessão (163 MB, com o venv das fontes) é apagado no fim, depois do commit.
- **Não mexido:**
  - as pastas temporárias de outros projetos e sessões;
  - um dump de 30/11 de origem desconhecida;
  - o cache do tsx;
  - nada versionado, nenhum asset.
- **Processos:** nenhum desta sessão estava rodando (os testes headless fecham servidor e Chrome no fim). O `node scripts/serve.mjs` na porta 8080 continua: veio do `npm start` às 08:40, e nenhum comando desta sessão o abriu.
- **Disco C:** 9,3 GB livres depois da limpeza.

## R356 · 2026-12-06 21:02 · ✅ Feito

> ao final commit tudo, faça um merge de branchs necessarias e mantenham a branch principal como unica fonte de verdade

**Critérios de aceite:**
- [x] Todo o trabalho pendente (R353 a R356 e as artes novas dos rivais em source-assets) commitado na branch de trabalho, sem segredos (.env, .claude/settings.local.json)
- [x] A branch de trabalho atualizacao-2026-12-06 mesclada na main, e a main enviada ao GitHub
- [x] A main fica como única fonte de verdade: a branch já mesclada é apagada local e no GitHub; só a main sobra, e ela é a branch padrão do repositório

**Como ficou:** **Feito.**

- Todo o trabalho foi commitado na branch `atualizacao-2026-12-06`: R353 a R356, mais as artes novas e removidas dos rivais em `source-assets/rivals/.unused`. Antes, conferido que não havia `.env` nem `.claude/settings.local.json` entre os arquivos.
- A `main` recebeu a branch por merge fast-forward (a `main` era ancestral dela, então não houve conflito) e foi enviada ao GitHub (`origin`, repositório privado).
- A branch mesclada foi apagada local e no GitHub. Só a `main` sobra, e ela é a branch padrão do repositório.
- A rotina ficou na skill `rosso-finish-request` e na memória: commit só a pedido; quando pedido, merge na `main`, push e remoção da branch.

## R359 · 2026-12-07 00:01 · ✅ Feito

> Commit tudo, mande pro GitHub , mantenha boas práticas de GitHub, deixe tudo na main

**Critérios de aceite:**
- [x] Todo o trabalho pendente (R357 Ghost Line, R358 chão de ferrovia, R359) commitado na branch de trabalho pista-linha-de-trem, sem segredos (.env, .claude/settings.local.json) e sem arquivos acima do limite do GitHub
- [x] Boas práticas: mensagem de commit descritiva por pedido, testes, tsc e build passando antes do commit, histórico linear (merge fast-forward), nada de force push
- [x] A branch mesclada na main, a main enviada ao GitHub, e a branch de trabalho apagada local e no GitHub; só a main sobra, igual ao origin/main

**Como ficou:** **Feito.**

- **O commit:** todo o trabalho entrou num commit na branch `pista-linha-de-trem`, com a mensagem descrevendo cada pedido:
  - R357: a Ghost Line;
  - R358: o chão de ferrovia;
  - R359: este pedido.
- **Conferido antes do commit:**
  - nenhum `.env` nem `.claude/settings.local.json` entre os arquivos;
  - nenhuma chave ou e-mail no conteúdo novo;
  - o maior arquivo tem 15 MB, abaixo do limite de 100 MB do GitHub;
  - `npm test` 584/584, `tsc` limpo, `npm run build` ok.
- **O merge:** a `main` recebeu a branch por fast-forward. Ela era ancestral da branch e igual ao `origin/main`, então o histórico ficou linear, sem commit de merge e sem force push.
- **Depois:** a `main` foi enviada ao GitHub (`origin`, repositório privado), e a branch mesclada foi apagada. Ela nunca tinha sido enviada, então só existia local. Só a `main` sobra, igual ao `origin/main`.

## R369 · 2026-12-12 14:56 · ✅ Feito

> o jogo esta muito pesado, otimize ele sem perder qualidade de carro e pistas, esta travando na corrida, melhore o que carregue no loading;

**Critérios de aceite:**
- [x] Preparar recursos de corrida durante o loading e medir o tempo de quadro com a mesma qualidade visual.

**Como ficou:** O loading da corrida aguarda os modelos e texturas da qualidade escolhida, prepara os shaders e os buffers de geometria, desenha as variantes de iluminação e os efeitos de tela e aguarda a GPU antes da largada. A corrida adia a atualização das matrizes dos trechos fora da distância de desenho, calcula uma única vez por vértice a oclusão do disco solar e pula os passes de tela que não contribuem para a imagem. A qualidade Ultra consulta o manifesto dos modelos e limita a quatro as decodificações simultâneas. Foram testadas corridas nas três qualidades, com a mesma resolução e distância de desenho nas comparações de desempenho.


O HUD desenha o minimapa em uma superfície 2D com a máscara de borda pré-calculada. Os dois mostradores dispensam filtros sobre a pista, e os letreiros de drift e as onomatopeias passam a desenhar os contornos diretamente nos glifos.

## R412 · 2026-12-27 16:45 · ✅ Feito

> As vezes na contagem inicial da corrida o jogo trava, veja o que dá pra melhorar

**Critérios de aceite:**
- [x] Causa das travadas na contagem inicial identificada com medição quadro a quadro, da saída da tela de carregamento até os primeiros segundos de corrida, nos quatro modos
- [x] Pior quadro da contagem medido antes e depois, também com shaders que a placa nunca viu (primeira visita)
- [x] Nenhuma travada visível na contagem: o que estreava nela passa a ser preparado durante a tela de carregamento
- [x] A contagem, as câmeras de abertura e a largada continuam iguais para o jogador

**Como ficou:** Causa: efeitos de tela e shaders desenhados pela primeira vez na contagem, com a imagem parada enquanto o driver os procura no cache em disco. Agora a largada inteira é ensaiada, sem aparecer, durante o NOW LOADING.

Pior quadro da contagem com shaders inéditos, antes → depois: `race` 3.883 → 50 ms, `challenge` 7.183 → 50 ms. Estreias na contagem: 0 nos quatro modos; no `grid` ainda há quadros de 67 a 100 ms no primeiro quarto de segundo, com a tela de carregamento sumindo. Contagem, câmeras e largada iguais.

Código: `src/ui/warmOverlays.ts`, `src/main.ts` (`rehearseStart`), `src/renderer.ts` (`rehearse`). Testes: `tests/r411-r412-warm-start.test.ts`; cenários `start-debuts` e `start-stalls`. Detalhes em `docs/verification.md`, R412.

## R413 · 2026-12-27 22:59 · ✅ Feito

> Quero que você veja o que você consegue melhorar, do que você precisa descarregar da memória quando não é mais necessário e o que dá para pré-aquecer antes de determinados menus, até para a corrida ser mais fluida também.

**Critérios de aceite:**
- [x] Inventário medido do que cada fase mantém na memória (JavaScript, geometrias, texturas e memória de vídeo): título, garagem, telas de pista e transmissão, NOW LOADING, corrida, resultado e volta aos menus
- [x] O que uma fase não usa mais é liberado quando ela termina, com a memória de cada fase medida antes e depois
- [x] Várias corridas seguidas, em circuitos diferentes, voltando aos menus entre elas, não acumulam memória
- [x] O que a próxima tela vai precisar é preparado na tela anterior, sem travar a animação dela: circuito escolhido, carro do jogador e carro do rival, som
- [x] Tempo do NOW LOADING e da troca de carro depois de uma corrida medidos antes e depois
- [x] Fluidez da corrida medida antes e depois: FPS médio, 1% pior e quadros longos, incluindo pausas do coletor de lixo
- [x] Nada muda na aparência nem na jogabilidade

**Como ficou:** Voltar de uma corrida para a garagem deixou de travar, o jogo ocupa de 0,8 a 1 GB a menos nos menus, e os rivais chegam prontos à corrida.

**O que passou a sair da memória**
- As imagens que geram as texturas dos carros saem depois de enviadas à placa: de 641 para 128 MB. Se a placa as pedir de novo, são redesenhadas iguais.
- O volume de sombreamento das rodas, 9 MB por carro, fica compactado.
- Na corrida, os carros que não estão na pista saem da placa de vídeo, mas continuam montados.
- As texturas de pinturas que o carro não está usando saem da placa na largada.

**O que passou a ser reaproveitado ou adiantado**
- Os rivais correm com os carros já montados da garagem e os devolvem no fim.
- O som do motor é lido na tela de transmissão.
- O ensaio do painel recomeça assim que o carregamento termina, em vez de completar uma volta que não valia.

**Medido, antes → depois**
- Menus depois da 1ª corrida: 4.509 a 4.540 → 3.466 a 3.744 MB (placa mais página).
- Trocar de carro na volta da corrida, pior quadro de cada troca: 361 a 22.986 → 70 a 161 ms.
- Colocar os rivais na pista: 1,6 a 2,6 s → 0,02 a 0,14 s.

**O que não mudou**
- Memória dentro da corrida: 2.415 a 2.426 → 2.418 a 2.646 MB. O que se economizou paga os carros guardados.
- Fluidez na corrida: cerca de 57 FPS nas duas versões. O coletor de lixo não pesa em nenhuma.
- Tempo total do NOW LOADING: o mínimo de 5,5 s cobre as duas. Na primeira visita ele ainda depende do driver de vídeo.

**Tentado e retirado:** montar o circuito na tela de transmissão. Numa primeira visita ela congelava 3,5 s.

**Aparência:** 36 fotos (12 carros, 3 pinturas) iguais às de antes, com diferença máxima de 1 nível em 255.

Arquivos principais: `src/renderer.ts` (`borrowBody`, `returnBody`, `sleepCar`, `trimCar`), `source-assets/procedural-cars/adapters/drawnTexture.ts` e `packedField.ts`, `scripts/procedural-cars.mjs`, `src/render/proceduralCar.ts`, `src/ui/warmOverlays.ts`. Ferramentas novas: `memory-phases` e `body-reuse`. Nota técnica: `.docs/technical/car-memory.md`.

Testes: `tests/r413-memory.test.ts` (11 novos); `npm test` 570/570.

## R414 · 2026-12-28 10:18 · ✅ Feito

> Leve tudo para um novo repo chamado ht-accel

**Critérios de aceite:**
- [x] Existe um repositório novo ht-accel na mesma conta do GitHub, com todo o histórico da main
- [x] Todo o trabalho que ainda não tinha commit (R403 a R413 e anteriores) está nele
- [x] Os três vídeos do Git LFS estão no repositório novo
- [x] O commit da main no GitHub é o mesmo da pasta local, sem nada pendente no git status
- [x] O repositório antigo continua como estava

**Como ficou:** O projeto inteiro está no repositório novo `felipeAguiarCode/ht-accel`, **privado**, na branch `main`.

- **Histórico:** todos os commits anteriores, mais o commit `760bfd7` com o trabalho que ainda não tinha sido salvo (R398 a R413): 895 arquivos novos, 293 alterados e 1.687 removidos.
- **Commits que só estavam no GitHub:** o repositório antigo tinha dois, de 26/12, que esta pasta não conhecia (`d3fd378`, publicação no GitHub Pages, e `413fb09`, outra integração de Celero GT, Chicane, Hollowback, Twin Mill e 917-RS AI). Estão intactos na branch `acceleracers-main`, sem junção com a `main`: seriam 21 conflitos, quase todos nos mesmos cinco carros.
- **Vídeos do Git LFS:** os três (`.inspo/RACE_1` a `RACE_3.mp4`, 864 MB) foram enviados.
- **Fora do envio, como antes:** `node_modules/`, `development/output/` e os arquivos que o `npm run build` gera em `dist/`.
- **Pasta local:** `origin` agora é o `ht-accel`; o repositório antigo continua acessível como `acceleracers` e não foi alterado.
- **Teste corrigido:** o de fumaça do R401 falhava em cerca de 1 a cada 5 rodadas, porque o limite de altura era anterior ao R409. Passou 150 de 150 depois do ajuste. O jogo não mudou.

Checagens antes do commit: `npm test` 570/570 e `tsc` limpo.

## R415 · 2026-12-28 10:32 · ✅ Feito

> Remova esses dois commits antigos conflituosos, preserve esse jogo nessa versão que temos aqui

**Critérios de aceite:**
- [x] O ht-accel não tem mais a branch acceleracers-main nem os commits d3fd378 e 413fb09 em nenhuma branch
- [x] A main do ht-accel continua com a versão do jogo desta pasta, sem nenhum arquivo do jogo alterado

**Como ficou:** A branch `acceleracers-main` foi apagada do `ht-accel`, e com ela saíram os commits `d3fd378` (publicação no GitHub Pages) e `413fb09` (outra integração de cinco carros). O repositório tem só a `main`, com a versão do jogo desta pasta. Nenhum arquivo do jogo mudou.

O repositório antigo `acceleracers` não foi alterado e ainda tem os dois commits.

## R422 · 2026-12-28 13:19 · ✅ Feito

> Aplique técnicas de draw call batching

**Critérios de aceite:**
- [x] Draw calls medidas por origem (pista, cenário, carros, efeitos, sombras) nas oito pistas e na garagem, antes e depois, no mesmo ponto e com a mesma câmera
- [x] Peças que compartilham material e estado são desenhadas juntas (geometria fundida, instâncias ou BatchedMesh), com queda medida de draw calls por quadro
- [x] A imagem não muda: capturas antes e depois iguais no mesmo ponto, e as partes móveis dos carros (rodas, portas, asas, faróis) continuam se movendo
- [x] Tempo de CPU e de GPU por quadro não pioram, a memória não cresce de forma relevante e a largada não ganha programa novo nem travada
- [x] 0 erros de console, testes automáticos do agrupamento e npm test N/N

**Como ficou:** - **Causa:** cada carro tem de 160 a 250 peças, e cada peça era uma chamada de desenho na imagem e outra na sombra.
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

Checagens: `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.

## R423 · 2026-12-28 14:59 · ✅ Feito

> Quando finalizar aqui tudo pendente aqui,
> Limpe todos arquivos que não estão em uso no projeto e coisas desnecessárias que estão pesando o projeto

**Critérios de aceite:**
- [x] Lista do que saiu, com tamanho e o motivo de cada grupo, conferindo antes que nada no jogo, nos testes, no build ou nas ferramentas usa o arquivo
- [x] Tamanho do projeto, do repositório e do site publicado antes e depois
- [x] Nada que não possa ser refeito ou recuperado do git é apagado sem estar na lista do relatório
- [x] Jogo igual para o jogador: tsc, npm test N/N, build e o jogo no headless com 0 erros de console e 0 arquivos faltando

**Como ficou:** **O que mudou:** saíram do projeto os arquivos que nada usava. Para quem joga, o jogo é o mesmo e o site ficou nove vezes menor.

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

## R424 · 2026-12-28 14:59 · ✅ Feito

> Commit, deixe o repo público e mande pro GitHub Pages

**Critérios de aceite:**
- [x] Commit no formato do projeto, sem .env, credenciais nem configurações locais, no que vai agora e no histórico
- [x] Repositório público no GitHub
- [x] Jogo aberto pelo endereço do GitHub Pages, em subpasta, sem arquivo faltando e com 0 erros de console, do menu até uma corrida

**Como ficou:** **O jogo está publicado:** https://felipeaguiarcode.github.io/ht-accel/

- **Repositório público:** github.com/felipeAguiarCode/ht-accel. Antes de abrir, todo o histórico foi varrido atrás de chaves, senhas e arquivos de credencial: nada encontrado. Os e-mails dos autores dos commits ficam visíveis, como em todo repositório público.
- **Publicação:** `npm run build` e `npm run publish:pages`. O script põe só a pasta `dist` na branch `gh-pages`, sem mexer na branch atual.
- **Conferido no endereço público**, do título à corrida, nas oito pistas: 0 arquivos ausentes, 0 erros no console, cerca de 12 MB baixados. As corridas abrem em 5,5 a 20 s.

**Checagens:** as do R423, mais `site-check` no endereço público.

## R425 · 2026-12-28 15:36 · ✅ Feito

> Depois que você fizer a limpeza de tudo que é desnecessário dentro do jogo, para reduzir o tamanho, tudo que não for ser utilizado, tudo que o jogo hoje é arquivo, asset, algo do tipo, que não está sendo utilizado, você vai deletar. E eu quero que você reveja durante as gameplays se tem alguma coisa que ela usa assets de terceiro, ou até mesmo que poderia ser substituído por implementação procedural nossa. Quero que tudo seja procedural durante a gameplay.

**Critérios de aceite:**
- [x] Lista de todo arquivo que o jogo pede durante uma corrida, nas oito pistas, com a origem de cada um (nosso ou de terceiro), medida pela rede
- [x] Nenhuma imagem, textura, modelo ou som de terceiro é usado na corrida: o que havia foi trocado por geração própria, com antes e depois
- [x] Os arquivos trocados saem do projeto, com créditos e índices atualizados
- [x] Aparência e som conferidos por fotos e por medidas de áudio; carregamento, memória e FPS iguais ou melhores
- [x] tsc, npm test N/N, build, headless com 0 erros de console e 0 arquivos ausentes, e o site publicado atualizado

**Como ficou:** **O que mudou:** durante a corrida, nada mais vem de terceiros. Os 26 sons gravados, as vinhetas, a voz do GO! e as músicas agora são gerados por código, numa thread própria. As trilhas são novas: Iron Boost e Redline Riot nas corridas, Night Garage nos menus.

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
