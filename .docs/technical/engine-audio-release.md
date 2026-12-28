# Gravações de motor decodificadas só para o carro atual

> **Área:** memória · áudio · **Pedidos:** R120, R294 (reivindicações) · **Código:** `src/audio/assets.ts` (`createAudioLibrary`: `load`, `release`, `pin`, `claim`, `stats`), `src/audio/engine.ts` (`setCar`, `ENGINE_SAMPLE_IDS`), `src/audio.ts` (`build`, `prepareCar`)

> **Desde o R425** os perfis são só os trechos sintetizados dos doze carros, e as gravações citadas aqui saíram do projeto. A soltura e as reivindicações continuam iguais.

## O problema

- O motor toca gravações reais em grãos. Para isso, cada gravação precisa estar decodificada: PCM em float32 na memória da página, 4 bytes por amostra e canal.
- São 8 gravações de motor, de 5,33 s a 17,5 s. Cada perfil de motor usa de 2 a 4.
- Guardar todas decodificadas a sessão inteira é memória sem uso: um carro só precisa das suas.

## A técnica

- **Biblioteca com cache por id:** cada som é baixado e decodificado uma vez, quando alguém pede.
- **Despejo por carro:** ao trocar de carro, a biblioteca esquece as gravações de motor que o novo carro não usa. Elas voltam a ser carregadas se outro carro pedir.
- **Fixos:** os clipes curtos que precisam tocar na hora (interface, efeitos, aceleradas da seleção de carro) ficam sempre carregados.
- **Reivindicações (R294):** cada voz de motor declara as gravações de que está tocando, e o despejo nunca solta uma gravação que outra voz ainda usa.

## Como está no jogo

**Biblioteca** (`createAudioLibrary`, `src/audio/assets.ts`):

- Lê `assets/audio/audio-index.json`. Guarda `buffers: Map<string, AudioBuffer | null>`, `pending` (downloads em curso) e `pinned`.
- `load(id)`: devolve o buffer pronto ou a promessa em curso. Senão, `fetch` e `decodeAudioData`. Uma falha vira `null`, e quem chamou usa síntese.
- `peek(id)`: devolve o buffer se já estiver pronto; senão, começa a carregar e devolve `null`.
- `release(ids)`: apaga de `buffers` cada id que não esteja em `pinned` nem reivindicado. A memória volta quando nada mais toca aquele buffer.
- `pin(ids)`: esses ids nunca são soltos.
- `claim(dono, ids)` (R294): os ids que uma voz usa, no lugar da reivindicação anterior dela. Uma lista vazia desfaz a reivindicação.
- `stats()`: `{ loaded, failed, bytes }`, com `bytes` = soma de `length × numberOfChannels × 4`.

**No início** (`build()`, `src/audio.ts`): fixa os ids de `REV_CLIPS` (as aceleradas da seleção de carro) e pré-carrega `ARCADE_SAMPLE_IDS`, `SFX_IDS` e esses ids.

**Troca de carro** (`setCar(id)` do motor, `src/audio/engine.ts`):

1. O mesmo carro devolve a promessa atual, sem fazer nada.
2. Escolhe o perfil `ENGINE_PROFILES[engineSoundOf(id)]` (reserva: `'458'`), zera o banco de grãos e incrementa `bankToken`.
3. `library.load` de cada `source` do perfil.
4. Monta o banco (`buildBank`). Se outro carro foi escolhido no meio, o token não bate e o resultado é ignorado.
5. `library.claim(claimToken, [...wanted])` e depois `library.release(ENGINE_SAMPLE_IDS.filter(id => !wanted.has(id)))`: solta as outras gravações de motor, menos as que outra voz reivindicou. O `dispose()` do motor desfaz a reivindicação.

Enquanto o banco não fica pronto, não há grãos, mas as camadas sintetizadas do motor continuam soando.

**Quem chama `setCar`:**

- `prepareCar(carId)`, durante o NOW LOADING (`src/main.ts`: `audio.prepareCar(selectedCar).then(() => loading.stepDone('sound'))`). A decodificação acontece antes da largada.
- `update`, a cada quadro de corrida (`g.engine.setCar(state.car.id)`, que não faz nada se o carro é o mesmo).
- O motor do rival no duelo (`prepareRival` → `ensureRivalVoice` → `rivalVoice.engine.setCar`).

## Números

Medidos em `dist/assets/audio/audio-index.json` e com `ls -l` em `dist/assets/audio/engine/`:

| Gravação | Duração (s) | Bytes em disco | Fixa? |
| --- | ---: | ---: | --- |
| `engine-ferrari-360-spider` | 15 | 1.323.078 | sim (`REV_CLIPS`) |
| `engine-ferrari-idle` | 8 | 705.678 | não |
| `engine-acceleration-1` | 12 | 1.058.478 | não |
| `engine-amg-s63-v8-revs` | 6,2 | 546.918 | sim (`REV_CLIPS`) |
| `engine-import-dyno-turbo` | 17,5 | 1.543.578 | não |
| `engine-lambo-idle-rev` | 14,92 | 1.316.022 | não |
| `engine-lambo-rev` | 5,33 | 470.188 | sim (`REV_CLIPS`) |
| `engine-supercar-rev` | 13,944 | 1.229.968 | não |

- As 8 somam 8.193.908 bytes em WAV. As 5 que podem ser soltas somam 5.853.724.
- Os perfis `i4t`, `rotary`, `i6`, `v6` e `v8us` usam 2 gravações; `v10` e `aventador`, 4.
- A memória decodificada economizada não foi medida isoladamente.

## Como verificar

- `window.__rossoCoast.audio()` traz `loaded`, `failed` e `bytes` da biblioteca. Troque de carro entre corridas e compare.
- `tests/cars.test.ts` garante que todo carro tem um perfil de motor (`ENGINE_PROFILES[engineSoundOf(car.id)]`).
- `tests/memory.test.ts`: num duelo, a gravação do jogador continua contada depois de o motor do rival soltar as que não usa, e pedi-la de novo não decodifica uma segunda cópia. Desfeita a reivindicação, ela sai.
- `node development/headless/run.mjs memory --serve` (cenário do R294) troca de carro a cada corrida e lê os clipes decodificados e os bytes do áudio.

## Limites

- **Três gravações nunca saem.** As aceleradas da seleção de carro são trechos de gravações inteiras de motor: `engine-amg-s63-v8-revs`, `engine-ferrari-360-spider` e `engine-lambo-rev` ficam decodificadas a sessão toda.
- **`release` só esquece a referência.** A memória volta quando o banco de grãos que a usava é trocado e o coletor de lixo passa.
- **Biblioteca compartilhada com o rival (corrigido no R294).** Até o R294, o `setCar` do motor do rival soltava as gravações que o perfil dele não usava, inclusive as do jogador. O banco do jogador continuava segurando as suas, mas a biblioteca deixava de contá-las em `stats()`, e um novo pedido de uma delas a decodificava outra vez, com a cópia antiga ainda viva: várias MB em dobro. Agora cada voz reivindica as suas gravações (`claim`).
- **Voltar a um carro** baixa (talvez do cache HTTP) e decodifica de novo. Antes de uma corrida, o NOW LOADING esconde essa espera.
- **Duelo:** num duelo ficam as gravações do carro do jogador e as do rival.
