# Música em streaming por blocos

> **Área:** memória · áudio · **Pedido:** R294 · **Código:** `src/audio/music.ts`, `development/audio-studio/eurobeat/chunk-music.mjs`

> **Desde o R425** os blocos não são arquivos: o jogo os sintetiza, com 10 s cada ([nota](runtime-synthesis.md)). A janela, o relógio e a fusão descritos aqui continuam iguais. Os números são os medidos no R294.

## O problema

A rádio eurobeat decodificava a música inteira. O Web Audio guarda o áudio decodificado em float de 32 bits, estéreo, na taxa do dispositivo (48 kHz). Uma música de três minutos vira cerca de 70 MB na memória da página.

- **Medido** (`__rossoCoast.audio().music.bytes`): 61 a 66 MB enquanto uma música tocava.
- **Na troca:** nos últimos 45 s, a próxima música também ficava decodificada, perto de 130 MB.

Era a maior coisa que a página guardava, maior que todas as gravações de motor juntas (22–24 MB).

## A técnica

Os jogos de corrida da era do PS2 tocavam a trilha **em streaming**: a música vinha do disco aos pedaços, por um buffer pequeno, e só o trecho perto do que tocava ficava na memória. A Crash FM do Burnout 3 e o EA Trax do Need for Speed funcionavam assim. Aqui, o "disco" são arquivos pequenos baixados e decodificados um pouco antes de tocar.

O cuidado é a emenda: dois pedaços colados direto estalam, porque o MP3 e o reamostrador erram nas bordas. Por isso os blocos se sobrepõem, e a rádio funde dois blocos no meio da sobreposição, onde os dois têm o mesmo áudio.

## Como está no jogo

**Os blocos** (`chunk-music.mjs`, rodado por `npm run music` depois de renderizar):

- **Corte:** cada música é cortada do master WAV em blocos de `--length` = 12 s, com `--overlap` = 0,5 s de sobreposição de cada lado. O bloco k vai de k·12 − 0,5 s a (k+1)·12 + 0,5 s, e o corte é na amostra exata (ffmpeg `atrim=start_sample:end_sample`).
- **Codificação:** como a música inteira, em LAME 192 kbps com o cabeçalho gapless. Assim, cada bloco decodifica no comprimento exato.
- **Saída:** 16 ou 17 blocos por música, `dist/assets/audio/music/chunks/<id>-NN.mp3`, 20 MB no total. O manifesto `eurobeat.json` ganha `chunks` por música: `length`, `overlap`, `fade`, `step`, `pad`, `count`, `pattern` e `bytes`.

**A rádio** (`src/audio/music.ts`):

- **Janela de decodificação:** o bloco que toca e os `AHEAD` = 2 seguintes. Os anteriores são soltos (`prune`).
- **Entrega:** cada bloco é entregue ao relógio de áudio `LOOKAHEAD` = 2 s antes de tocar, na amostra certa.
- **Crossfade:** linear, de `fade` = 0,1 s, centrado na fronteira entre dois blocos (no meio da sobreposição de 1 s). Duas rampas lineares sobre o mesmo áudio somam exatamente 1.
- **Bloco atrasado:** se um bloco chega tarde, começa já, com o deslocamento ajustado, sem buraco no tempo da música.
- **Fim da música:** perto do fim, a rádio busca os primeiros blocos da próxima música, ou os do riff, para o loop. Se o bloco 0 da próxima não estiver pronto, a atual repete do riff (o fallback que já existia).
- **Compatibilidade:** uma música sem `chunks` no manifesto toca inteira, como antes, e a próxima é buscada nos últimos `PREFETCH` = 45 s.

## Números

- **Memória da música no jogo** (cenário `music`): de 13,6 a 18,3 MB, contra 61 a 66 MB da música inteira. Perto de uma troca de música, o pico foi de 5 blocos e 20,9 MB (cenário `radio`).
- **Sessão longa** (cenário `memory`, 24 corridas): a música fica em 17,3 MB em todas as medições.
- **Fidelidade dos blocos** (`chunk-music.mjs --verify`, decodificado com o ffmpeg):
  - todos os blocos têm o comprimento exato, sem nenhuma amostra a mais ou a menos;
  - remontada dos blocos, cada música fica tão perto do master quanto o MP3 inteiro: SNR de 20,3–20,6 dB nos dois. O valor baixo é o corte de agudos do LAME a 192 kbps;
  - nas fronteiras (±0,1 s), os blocos dão 20,1–21,4 dB, contra 19,9–21,0 dB do MP3 inteiro.
- **A rádio de verdade** (cenário `radio`, renderizada pelo motor de áudio do Chrome):
  - SNR de 146,5 dB contra o ideal em 195 s com 16 fronteiras, e 145,7 dB a até 0,2 s delas;
  - erro máximo de 1,3·10⁻⁷, a precisão do float: nenhum buraco, clique ou amostra fora do lugar.
- **Disco:** os blocos somam 20 MB, além dos 19 MB dos MP3 inteiros, que continuam em `dist`.

## Como verificar

- `tests/music-radio.test.ts`: o momento de cada crossfade, a volta ao riff, o pico de blocos decodificados (≤ 5, menos de 1/3 da música inteira), pausa e retomada.
- `tests/memory.test.ts`: o plano dos blocos (toda amostra coberta, sobreposição dos dois lados, o último bloco termina com a música).
- `node development/audio-studio/eurobeat/chunk-music.mjs --verify`: comprimento e SNR de cada música contra o master e contra o MP3 inteiro.
- `node development/headless/run.mjs radio --serve`: `__rossoDebug.radioRender(segundos)` renderiza a rádio num OfflineAudioContext a 48 kHz, guiada a cada 50 ms com `suspend()`, e a compara amostra a amostra com os mesmos blocos somados com os ganhos exatos do crossfade. Falha abaixo de 60 dB.
- `node development/headless/run.mjs music --serve`: a música tocando no jogo, sem som.
- No jogo, `__rossoCoast.audio().music` mostra `pieces`, `bytes`, `pending` e `streaming`.

## Limites

- **Regerar os blocos:** os blocos saem do WAV. Se só o MP3 inteiro mudar, a rádio continua tocando os blocos antigos; `npm run music` refaz os dois.
- **Rede lenta:** cada bloco é um pedido HTTP. Os arquivos são locais (`dist`), e a rádio pede cada bloco cerca de 26 s antes de ele tocar (dois blocos à frente, mais os 2 s de entrega). Os primeiros blocos da próxima música são pedidos quando faltam 28 s (`2·step + 4`) para o fim da atual. Um bloco atrasado começa no ponto certo do tempo, mas o trecho perdido não toca.
- **Web Audio:** `stop()` só pode ser chamado depois de `start()`; o Chrome lança "cannot call stop without calling start first". O mock dos testes não pega isso; o cenário `radio` pegou.
