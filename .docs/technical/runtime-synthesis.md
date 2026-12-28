# Sons e músicas sintetizados numa thread própria

> **Área:** áudio · carregamento · **Pedido:** R425 · **Código:** `src/audio/synth/`, `src/audio/assets.ts`, `src/audio/music.ts`

## O problema

Uma corrida baixava 26 sons de terceiros (pneus, vento, batidas, aceleradas, interface, voz do GO! e vinhetas), mais um arquivo a cada 12 s de música. O pedido foi ter tudo gerado por código durante a corrida, sem peso na thread que desenha o jogo.

## A técnica

Cada som é um programa curto que preenche um `Float32Array`: osciladores, ruído com seed, ressonadores e filtros. Cada música é uma lista de notas por instrumento. Uma thread transforma as duas coisas em amostras, e o Web Audio as toca como se tivessem vindo de um arquivo.

## Como está no jogo

- **Efeitos** (`effects.ts`): 19 sons, no volume e na faixa de frequência das gravações que substituem. Os três sons contínuos fecham o ciclo sem degrau.
- **Instrumentos** (`instruments.ts`): bumbo, caixa, pratos, tons, guitarra por corda pulsada (Karplus-Strong) com distorção e caixa acústica, baixo, solo, pads e impactos.
- **Músicas** (`songs.ts`): partes escritas por compasso e uma ordem. Iron Boost e Redline Riot nas corridas, Night Garage nos menus.
- **Mesa** (`mixdown.ts`): cada nota é gerada uma vez e reaproveitada. `mix(partitura, de, até)` soma as notas que tocam no intervalo, com todo o estado contado desde o começo da música. Por isso dois blocos feitos em separado têm as mesmas amostras onde se encontram.
- **Threads** (`client.ts`, `worker.ts`): uma para efeitos e outra para blocos de música, para um som nunca esperar uma música. A de efeitos fecha depois de 8 s parada e a de música, depois de 45 s. Sem `Worker`, o mesmo código roda na thread principal.
- **Rádio** (`music.ts`): a mesma do R294. Um bloco tem 10 s, mais 0,18 s de cada lado, e a rádio mantém o que toca e os dois seguintes.

## Números

Medidos no Chrome headless e em Node, em 28/12/2026:

| Medida | Antes | Agora |
| --- | ---: | ---: |
| Arquivos de som pedidos numa corrida, fora os motores | 26, mais um a cada 12 s | 0 |
| Som decodificado na memória, na corrida | 42,2 MB | 33,7 MB |
| Som decodificado na memória, nos menus depois da corrida | 66 a 74 MB | 44 a 47 MB |
| FPS médio, seis corridas alternadas de 30 s em duas pistas | 57,3 | 57,2 |

- **Custo na thread:** os 19 efeitos juntos levam cerca de 0,6 s; um bloco de 10 s de música, de 5 a 430 ms.
- **Na thread do jogo:** receber um bloco e copiá-lo leva menos de 1 ms.
- **Emendas:** relação sinal-ruído de 145 dB contra a soma ideal, e 137 dB nas 15 emendas.
- **Volume:** Iron Boost −11,4 LUFS, Redline Riot −11,3 e Night Garage −12,4.

## Como verificar

- `tests/r425-procedural.test.ts`: todo som pedido tem um gerador; amostras iguais a cada vez, sem corte nem degrau; blocos iguais onde se encontram; nenhum arquivo de som, modelo ou textura no site além dos motores.
- `node development/headless/run.mjs radio --serve --mute`: compara a saída da rádio com a soma ideal dos blocos.
- `node development/headless/run.mjs site-check --serve --mute`: menus, garagem e as oito pistas, com cada arquivo pedido.

## Limites

- Os motores são trechos em Ogg, feitos fora do jogo pelo programa de som de cada carro (`npm run engines`).
- A voz do GO! é uma vogal sintetizada, menos humana que a gravação anterior.
- As músicas foram conferidas por medição de volume, tom e espectro.
