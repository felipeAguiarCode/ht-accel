---
name: rosso-music
description: Compor, gerar em lote, ajustar ou renderizar as músicas eurobeat originais do Rosso Coast (development/audio-studio/eurobeat) e mexer na rádio e no mix de música do jogo. Use para pedidos de música nova, gerar mais músicas, estilo Initial D, BPM, refrão, trocar as músicas do jogo, volume da música, NOW PLAYING ou rádio.
---

# Música eurobeat

> **As músicas do jogo não saem deste gerador (R425).** Elas são escritas em notas em `src/audio/synth/songs.ts` e viram som durante a corrida, numa thread própria: Iron Boost e Redline Riot nas corridas, Night Garage nos menus. Para mudar ou criar uma música do jogo, edite `songs.ts` (partes, ordem, BPM), `instruments.ts` (timbres) e `RACE_SONGS`/`MENU_SONGS`. Confira o volume de cada bloco (cerca de −11 LUFS nas corridas, −14 nos menus) e rode `tests/r425-procedural.test.ts` e o cenário `radio`. [Nota técnica](../../../.docs/technical/runtime-synthesis.md). O resto desta página trata do gerador de eurobeat em lote, que grava em `development/output/music/`.

> **Jazz neo noir** (as músicas calmas para os menus futuros, R290) é outro gerador, em `development/audio-studio/noir-jazz`, com a skill `rosso-noir-jazz`. Ele importa os filtros e o medidor de loudness daqui, mas não muda nada no eurobeat.

Todas as músicas são compostas e sintetizadas pelo próprio projeto, sem samples, sem melodias, letras ou títulos de terceiros. São pré-renderizadas em arquivo: **nada é gerado durante o jogo**.

A documentação completa da ferramenta está em **`development/audio-studio/eurobeat/README.md`**. Leia antes de mexer, e atualize junto com o código.

A rádio toca 30 faixas, listadas em `development/audio-studio/eurobeat/playlist.ts`. Estas quatro faixas estrearam no R289. [Catálogo da rádio](../../../development/audio-studio/eurobeat/README.md#as-músicas-do-jogo)

| Música | Estilo | BPM | Seed |
| --- | --- | --- | --- |
| MIDNIGHT DRAGON | classic | 151 | 1710082760 |
| BLAZING CORNER | millennium | 158 | 1919018296 |
| ROLLING VOLTAGE | hyper | 164 | 2326631550 |
| TWILIGHT CITY | uplift | 154 | 2734244804 |

**Desde o R423 nenhuma destas músicas vai no jogo:** menus e corridas tocam `rock-menu.json` e `rock.json` (Lost Souls e Gazapo). Os arquivos renderizados saíram do repositório; `npm run music` os refaz, iguais, a partir das seeds.

**Música dos menus (R347):** `MENU_SONG` em `playlist.ts`, **RISING DREAM AGAIN** (estilo `select`, 156 BPM, seed 927876829), renderizada à parte por `npm run music -- --menu` (manifesto `menu.json`) e tocada por `src/audio/menuMusic.ts`, um segundo rádio só dos menus que o LET'S RACE corta (R348).

As quatro de antes (NEON APEX, COUNTER STEER, COASTLINE RUSH e MIDNIGHT REDLINE) continuam em `eurobeat.ts`. `npm run music -- --legacy --out=<pasta>` as renderiza byte a byte iguais.

## Arquivos

| Arquivo | Papel |
| --- | --- |
| `development/audio-studio/eurobeat/README.md` | A documentação própria da ferramenta (R289) |
| `development/audio-studio/eurobeat/eurobeat.ts` | As quatro faixas de antes do R289 (`EUROBEAT_TRACKS`), 48 compassos, e o renderizador delas (`renderSong`). Não mexa no áudio: `--legacy` precisa reproduzi-las byte a byte. Só exporta helpers (`mulberry32`, `Svf`, `blep`, `midiHz`, `noiseSource`, `degreeSemitones`, `chordSemitones`) |
| `development/audio-studio/eurobeat/styles.ts` | Estilos do gerador: BPM, peso no lote, tom (menor ou o relativo maior), progressões por parte, sons do riff, baixo, arpejo, densidade, sincopa, chance das cores opcionais e modulação |
| `development/audio-studio/eurobeat/titles.ts` | Dicionário com katakana, padrões de título, `KNOWN_TITLES` (Initial D, Super Eurobeat e as quatro do jogo) e `AVOID` (marcas, carros e lugares) |
| `development/audio-studio/eurobeat/compose.ts` | `planSong(request, usados)`, `composeSong(plan)`, `generateSong`, `batchSeed` |
| `development/audio-studio/eurobeat/synth.ts` | Instrumentos, `MIX` (ganho, pump, eco e reverb por parte), master, `loudness()` (BS.1770) e `renderGenerated`/`renderGeneratedSong` (opções `master`, `parts`, `seconds`) |
| `development/audio-studio/eurobeat/playlist.ts` | `GAME_PLAYLIST`, as músicas do jogo. Vazio = as quatro antigas |
| `development/audio-studio/eurobeat/render-music.mjs` | Linha de comando: músicas do jogo e lotes (processos filhos, catálogo, prévias do refrão) |
| `src/audio/music.ts` | O jogo só baixa e toca os MP3s: rádio, NOW PLAYING, pausa que retoma do mesmo ponto. `passes` no manifesto define quantas vezes cada música toca (padrão 2; as geradas, completas, tocam 1). Desde o R294 toca em streaming: decodifica o bloco de 12 s que toca e os dois seguintes (`AHEAD`), entregues ao relógio de áudio 2 s antes (`LOOKAHEAD`) e fundidos com rampas lineares de `fade` s no meio da sobreposição. Uma música sem `chunks` no manifesto toca inteira, como antes (a próxima entra nos últimos `PREFETCH`, 45 s) |
| `development/audio-studio/eurobeat/chunk-music.mjs` | Os blocos de streaming (R294): corta cada música do master WAV em blocos de 12 s com 0,5 s de sobreposição de cada lado, na amostra exata, e grava `chunks` no manifesto. `npm run music` já roda o corte. `--verify` confere comprimento e SNR contra o master e contra o MP3 inteiro |
| `src/audio/mixer.ts` | Volumes. `migrateVolumes` mantém a proporção de quem já mexeu |
| `tests/eurobeat.test.ts` | As quatro antigas: composição, determinismo e que saíram do jogo |
| `tests/music-radio.test.ts` | Ordem da rádio (`passes`), busca da próxima música só no fim da atual e, desde o R294, os blocos: o momento de cada crossfade, a volta ao riff, o pico de blocos decodificados, pausa e retomada |
| `development/headless/scenarios/radio.mjs` | A rádio em streaming renderizada pelo motor de áudio do Chrome (`__rossoDebug.radioRender`) e comparada amostra a amostra com o ideal; falha abaixo de 60 dB |
| `development/headless/scenarios/music.mjs` | No navegador, sem som: música tocando, NOW PLAYING depois do NOW LOADING, próxima música a cada corrida |
| `tests/eurobeat-generator.test.ts` | Confere o gerador (BPMs, títulos, forma, bateria, baixo, tom, voz, arranjo, loudness, catálogo) e as músicas do jogo contra a playlist |

## Comandos

```bash
npm run music                                   # as músicas do jogo, de playlist.ts (precisa do ffmpeg no PATH)
npm run music -- --legacy --out=<pasta>         # as quatro antigas, idênticas
npm run music -- --only=neon-apex               # só estas; o manifesto mantém as outras entradas
npm run music -- --out=development/output/music # prévia: nada do jogo é tocado

npm run music -- --generate=12                  # lote novo em development/output/music/batch-<seed>/
npm run music -- --generate=12 --seed=2026      # refaz o lote 2026 igual
npm run music -- --seeds=2834619701             # músicas específicas
npm run music -- --generate=6 --style=hyper     # um estilo (--list-styles); --form=radio = corte de 2 min
npm run music -- --generate=40 --dry            # só o catálogo, sem áudio (segundos)
```

A renderização é **determinística**: a mesma seed dá o mesmo áudio.

## Estilos (R288)

| Estilo | BPM | Peso | Caráter |
| --- | --- | --- | --- |
| `classic` | 146–154 | 2 | anos 90: riff de metais e pulso ou quadrado, harpa, orchestra hit, piano house |
| `millennium` | 154–160 | 4 | a era de Initial D: supersaw, arpejos densos, VI–VII–i |
| `hyper` | 160–168 | 2 | baixo galopando, melodias em semicolcheias |
| `uplift` | 152–160 | 2 | tom maior (casa no III do menor relativo), royal road `[5, 6, 4, 0]` |

Acordes são graus do menor natural: 0 i, 2 III, 3 iv, 4 v, 5 VI, 6 VII, 7 = V maior. Num lote, cerca de 84% das músicas ficam entre 150 e 165 BPM.

## Forma e arranjo

- **Forma `full`, 124 compassos, cerca de 3 minutos:**
  - intro 4, riff 8, A-melo 16, B-melo 8, refrão 16;
  - riff 8, A-melo 8, B-melo 8, refrão 16;
  - ponte 8 (breakdown ou solo);
  - refrão 16 e outro 8, os dois +1 ou +2 semitons.
- **Loop** no compasso 4 (o riff). O compasso seguinte ao último é o do loop: use `following` no compositor.
- **Voz:** a casa da melodia fica entre D4 e G4; a nota mais alta do último refrão chega no máximo a B5. Nos tons em que passaria disso, a voz desce uma oitava e fica num registro grave, masculino.
  - Notas em tempo forte, longas ou finais de frase caem em nota do acorde.
  - O hook se repete nas frases 1 e 3 de cada refrão.
  - Uma frase que termina com "push" antecipa a próxima, que pula seus dois primeiros 16 avos.
- **Bateria:**
  - bumbo em todo tempo, menos nos dois primeiros compassos da intro, no último tempo da intro, nos dois últimos tempos de cada B-melo e nos quatro compassos do breakdown;
  - rulo de fusas e prato invertido antes de cada refrão; crash (e orchestra hit, se a música tiver) no começo dele.

## Ao compor, gerar ou mudar

1. Gere em `--out` ou num lote e confira:
   - o catálogo;
   - o espectrograma (`ffmpeg -i x.wav -lavfi showspectrumpic=s=1600x500 x.png`);
   - o loudness (`ffmpeg -i x.wav -af ebur128=peak=true -f null -`).
   O usuário está no PC: as prévias são arquivos para ele. Não toque som sem ele pedir.
2. **As quatro antigas não podem mudar.** Depois de qualquer mudança em `eurobeat.ts`, `synth.ts` ou `render-music.mjs`, rode `npm run music -- --legacy --out=<pasta>` e confira com `cmp` contra uma cópia de antes. No R288 e no R289, os nove arquivos saíram idênticos.
3. **Trocar as músicas do jogo**, só por ordem do usuário (feito no R289):
   - copie as linhas do `catalog.md` para `playlist.ts`, com seed, título fixado e o estilo ou a forma, se o lote forçou;
   - rode `npm run music`, `npm test` e `npm run build`;
   - rode o cenário headless `music --races=4`;
   - apague os WAV e MP3 das músicas que saíram;
   - atualize os nomes:
     - na tabela de `development/audio-studio/eurobeat/README.md`;
     - no README, em "Velocidade, luz e som";
     - em `dist/assets/CREDITS.txt` e `docs/credits.md`;
     - nos créditos do jogo, em `showCredits` no `src/main.ts`.
   `tests/eurobeat-generator.test.ts` confere manifesto e arquivos contra a playlist.
4. Faixa nova à mão na lista antiga: não. Use o gerador.

## Regras de mix

- **Música um pouco acima dos carros** por padrão: cerca de 1 dB acima de motor e pneus somados, numa corrida em alta, sem subir o volume total.
- As geradas saem em **−11 LUFS no WAV**, ou seja, −11,3 LUFS no MP3, o mesmo nível das quatro antigas no jogo. O pico de amostra fica em 0,89 (−1 dBFS), com o limitador vigiando os picos entre amostras. Assim a troca não mudou o equilíbrio do jogo.
- O menu PAUSA → SONS tem **SOM, MÚSICA, CARROS e EFEITOS**.
- Mudou o mix do jogo? Meça os níveis numa corrida headless e registre os dB na nota da spec.

## Lições

- **Equilíbrio das partes (R288):** renderize cada grupo sozinho com `renderGeneratedSong(song, 22050, { master: false, parts })` e meça `loudness()` contra a mistura inteira. Estes valores ficaram bons, em LU abaixo da mistura:

  | Grupo | LU abaixo da mistura |
  | --- | --- |
  | bumbo | cerca de −4 |
  | palmas e caixa | cerca de −8 |
  | baixo | cerca de −7 |
  | riff | −6 a −7 |
  | voz | −6 a −9 |
  | acordes | cerca de −13 |
  | chimbais | cerca de −14 |
  | cores | cerca de −18 |

  Na primeira mistura, a voz estava 15 LU abaixo e sumia; o bumbo, a −2,4, dominava.
- **Volume dos sons do riff:** os três sons do riff têm volumes muito diferentes. O supersaw, espalhado, fica cerca de 5 dB abaixo do quadrado. `RIFF_LEVEL` em `synth.ts` iguala os três.
- **Sorteios que não mudam a música:**
  - escolhas forçadas (estilo, BPM) sorteiam o número do mesmo jeito, então forçar o que a seed já escolheria não muda nada;
  - o título tem sorteio próprio (`seed ^ 0x7f4a7c15`), então título repetido num lote ou título fixado não muda a música. Sem isso, a música dependeria da posição no lote.
- **Notas fora do tom:** a nota de aproximação do baixo era cromática, um semitom do próximo acorde. Agora é o vizinho na escala (`scaleNeighbour`). Na virada de tom, ela pode já estar no tom novo, e o teste aceita isso.
- **Afinação da harpa:** a Karplus-Strong precisa de um allpass para a fração do período. Sem ele, as notas agudas desafinavam até 30 cents. Confira a afinação de um instrumento renderizando uma nota sozinha e medindo a autocorrelação.
- **Medidor de loudness:** `loudness()` bate com o `ebur128` do ffmpeg (−11,3 contra −11,3). O limitador roda até três passadas para cair a menos de 0,15 LU do alvo.
- **Loudness no arquivo que o jogo toca (R289):** o MP3 perde cerca de 0,3 LU na codificação, e as antigas tinham sido medidas no MP3. Com o alvo de −11,3 no WAV, as novas ficariam em −11,7 no jogo. Meça sempre o MP3 de `dist` com o `ebur128`.
- **Escolher entre músicas de um lote sem ouvir:** compare a melodia do refrão:
  - notas diferentes (7 ou mais é bom);
  - porcentagem de notas repetidas (abaixo de 40%);
  - extensão.
  A seed `3758227549` (ENGINE PARADISE) tinha 55% de notas repetidas e só 5 notas diferentes, e ficou de fora. Também vale variar tom, BPM, som do riff, ponte e cores entre as escolhidas.
- **Memória da rádio:** uma música de 3 minutos decodificada ocupa cerca de 70 MB. A rádio pegava a próxima assim que a atual começava, o que dava cerca de 150 MB. Agora busca só nos últimos 45 s. Se a próxima não estiver pronta a tempo, a atual repete do riff (o fallback que já existia).
- **Streaming da rádio (R294):** guardar a música inteira decodificada custava de 61 a 72 MB. Os blocos de 12 s baixam isso para 14 a 21 MB. Cuidados:
  - **Regere os blocos com a música:** `chunk-music.mjs` corta do WAV, e `npm run music` já o roda. Se só o MP3 inteiro mudar, a rádio continua tocando os blocos antigos.
  - **Corte e codificação:** corte com `atrim=start_sample:end_sample` e codifique com o LAME, que grava o cabeçalho gapless. Assim cada bloco decodifica no comprimento exato (`--verify` conta as amostras).
  - **Crossfade:** o crossfade fica no meio da sobreposição, longe das bordas do bloco, onde o codificador e o reamostrador erram. Rampas lineares de 0,1 s somam exatamente 1 com o mesmo áudio dos dois lados.
  - **Web Audio:** chame `stop()` só depois de `start()`, senão o Chrome lança "cannot call stop without calling start first". No mock dos testes isso passa sem erro; só o cenário `radio` pegou.
  - **Fidelidade:** o `radio` renderiza a rádio num OfflineAudioContext, guiada a cada 50 ms com `suspend()`, e compara com os blocos somados com os ganhos exatos. O R294 deu 146 dB, a precisão do float. Qualquer buraco, clique ou amostra fora do lugar derruba esse número.
- **NOW PLAYING escondido:** a música começa no modo `countdown`, ainda embaixo da tela NOW LOADING. O aviso de 5 s sumia antes de a tela sair. Agora `unannouncedTrack` guarda a música e a anuncia quando o loading sai.
- **Cenário headless da rádio:** `__rossoCoast.audio().music` dá a música, a posição, as músicas decodificadas e as pendentes. `__rossoDebug.restart()` passa para a próxima música. Não há como manter uma corrida viva por 3 minutos (o relógio acaba), então a troca no fim da música fica com o teste de unidade da rádio.
- **Mover o gerador de pasta (R291):** os dois geradores foram para `development/audio-studio/` (`eurobeat/` e `noir-jazz/`; sem acento, embora o pedido dissesse `áudio-studio`, porque acento quebra scripts e caminhos). O que muda numa mudança de pasta:
  - a raiz no `render-*.mjs`, que sobe uma pasta a mais (`'..', '..', '..'`);
  - os scripts do `package.json`, os imports dos testes e o `../eurobeat/` dos imports do noir;
  - o texto `generated` do manifesto.
  Antes de mover, guarde cópias dos MP3 de `dist/assets/audio/music/`, dos WAV de `source-assets/audio/music/`, de um `--legacy --out=` e da vitrine do noir. Depois, renderize tudo de novo e compare com `cmp`. No R291, os 34 arquivos saíram iguais byte a byte; no `eurobeat.json`, só a linha `generated` mudou. As saídas (`development/output/music`, `development/output/noir-jazz`) não mudaram de lugar.
- **R337, música curta e reativa:** a contagem do CONTINUE? não passa pelo gerador de eurobeat: é sintetizada ao vivo em `src/audio/continueMusic.ts` (`playTone`/`playNoise`/`playFm`/`playBrass` de `src/audio/core.ts`), com um agendador de 25 ms que agenda 0,12 s à frente (poucas vozes pendentes no pool de 56) e um barramento próprio por contagem, que corta as notas já agendadas ao parar. Quando o usuário cita uma música conhecida ("tipo o do sonic na água"), ela é só o clima: notas e ritmo próprios, e um teste que prova que a figura não é a da referência (no R337, nada de escala cromática subindo).
- **R347, estilo novo sem mudar as músicas da rádio:** o `select` (sétimas, baixo `funk`, piano que marca contratempos em todas as partes) entrou por campos opcionais do estilo (`sevenths`, `comp`) e por um padrão de baixo novo, sem nenhum sorteio a mais. Assim as quatro da rádio saíram iguais byte a byte (`npm run music -- --out=<pasta>` e `cmp` dos 4 WAV e 4 MP3) e a NEON APEX do `--legacy` também. Um estilo de peso 0 só sai forçado (`STYLE_IDS` filtra; `ALL_STYLE_IDS` vale para `--style`).
- **R347, escolher sem renderizar:** `--generate=40 --style=select --dry` planeja 40 músicas em segundos. Um script com `composeSong(planSong(request))` mede o refrão de cada uma (notas diferentes, repetidas, extensão) e mostra baixo, riff e cores; só a escolhida é renderizada. Importe os módulos do gerador por URL `file:///C:/...`: um caminho `C:/` cru dá ERR_UNSUPPORTED_ESM_URL_SCHEME.
- **R347, não mexa no gerador durante um lote:** os processos filhos importam os módulos ao nascer. Editar `render-music.mjs` (ou `playlist.ts`) no meio de um lote quebrou os filhos que nasceram depois ("does not provide an export named").
- **R347, finais de linha:** `styles.ts`, `compose.ts`, `playlist.ts` e `synth.ts` são CRLF. Edite com um script que preserva o final de linha; o `sed -i` do Git Bash troca CRLF por LF no arquivo inteiro.
- **R347, a nota de aproximação do baixo no último compasso** mira o compasso do loop (o riff, de volta ao tom de casa), não o próprio último compasso. Um teste de "nota no tom" precisa usar `bar + 1 < bars ? bar + 1 : song.loopBar`.
- **R347, referência citada pelo usuário:** "ao estilo da tela de seleção de Marvel vs Capcom 2" virou só o clima (jazz-funk alegre, metais, piano, gancho de refrão). O teste prova que o título é livre (`titleIsFree`) e que toda nota está no tom; nada da música de referência entra.
