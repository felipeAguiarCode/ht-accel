# Memória dos carros: corpo guardado, placa livre, telas soltas

> **Área:** memória · GPU · **Pedido:** R413 · **Código:** `source-assets/procedural-cars/adapters/drawnTexture.ts` e `packedField.ts`, `scripts/procedural-cars.mjs`, `src/render/proceduralCar.ts` (`renew`), `src/renderer.ts` (`borrowBody`, `returnBody`, `sleepCar`, `trimCar`)

## O problema

Cada um dos 12 carros é montado por código: de 0,38 a 0,72 s de script com a página parada, e dezenas de texturas desenhadas em canvas. Medido no R413:

- **Telas esquecidas.** Depois de enviada à placa, a textura não precisa mais do canvas, mas o navegador guardava todos: 345 canvases, 641 MB no processo de vídeo, com os 12 carros prontos. O medidor da GPU (`?meter`) não enxerga isso, porque só conta o que passa pelo WebGL.
- **Um campo de 9 MB por carro.** O sombreamento das frestas usa um volume de densidade, que ficava preso no módulo para o caso de o carro trocar de rodas: 108 MB na página, da abertura ao fim da sessão, corrida incluída.
- **Montar duas vezes o mesmo carro.** Ao largar, a garagem inteira ia para o lixo e os rivais, que são carros da mesma garagem, eram montados do zero. Na volta aos menus, a garagem era montada de novo: trocas de carro com até 2 s de espera.

## A técnica

- **Guardar o que é caro de fazer, soltar o que é caro de manter.** O corpo do carro (vértices e materiais) custa meio segundo de script e 16 MB de memória comum; as texturas e os buffers dele custam dezenas de MB da placa e voltam em centésimos de segundo. Na corrida, o primeiro fica e o segundo sai.
- **Emprestar em vez de copiar.** Um corpo tem um dono por vez: a garagem ou um rival.
- **Redesenhar sob demanda.** Um canvas solto pode ser refeito pela mesma função que o desenhou. Quase nunca é preciso.
- **Compactar o que quase sempre é vazio.** O campo de densidade é ar na maior parte: contar o vazio em vez de guardá-lo não perde nada.

## Como está no jogo

Os arquivos em `source-assets/procedural-cars/vehicles/` seguem byte a byte como vieram. As trocas acontecem no build (`scripts/procedural-cars.mjs`), que para com erro se um deles mudar e o trecho esperado não estiver lá exatamente uma vez.

**Texturas (`drawnTexture`)**, no `tex()` de cada carro:

- `source.data` vira uma propriedade com getter. Quando o three.js termina o envio (`onUpdate`), o canvas é trocado por uma referência fraca, e o coletor de lixo o leva.
- Quem pedir a imagem depois recebe o mesmo canvas, se o carro ainda o segura, ou um novo, desenhado pela mesma função. O three.js pede quando a textura foi descartada e volta a ser usada, ou quando a placa de vídeo foi perdida e voltou.
- Uma textura redesenhada pelo carro (painel, conta-giros, número da pintura) tem `version` acima de 1 e fica com o canvas.
- As pinturas que o carro não está usando são desenhadas na montagem e nunca chegam à placa: são soltas depois de `RELEASE_AFTER` = 5 s.
- `repaintedTexture`: o Celero GT e o 917-RS AI repintam a carroceria inteira a cada pintura, em três canvases de 3072 pixels (36 MB por carro). Também são soltos, e repintados se alguém pedir.
- Texturas com menos de 128 × 128 pixels não valem o trabalho.

**Campo das rodas (`packField`, `openField`):** trechos vazios contados, trechos cheios copiados. É aberto só quando uma roda nova precisa ser sombreada, e fechado de novo.

**Corrida (`src/renderer.ts`):**

1. `leaveGarage(rivais)`: a garagem é dispensada, menos os rivais sorteados.
2. `sleepCar`: cada carro dispensado devolve buffers e texturas à placa e guarda o corpo. Os materiais ficam, e com eles os programas compilados. O carro acorda como novo (`renew`): portas fechadas, luzes de fábrica, rodas retas.
3. `borrowBody`: o rival recebe o corpo da garagem, já com as texturas na placa. O carro do jogador nunca é emprestado. Dois rivais com o mesmo carro (não acontece hoje) fariam o segundo ser montado.
4. `trimCar`: antes de aquecer a corrida, saem da placa as texturas das pinturas que os carros da pista não estão usando.
5. `returnBody`: no fim, o corpo volta para a garagem.
6. `prepareGarage` acorda os outros nos menus: só envio de texturas, uma por quadro, sem montagem.

`asleep` marca quem está fora da placa. **Tudo que põe um carro de volta precisa tirá-lo de lá** (`applyCar`, `prepareGarage`, `warmCar`, `borrowBody`), senão a próxima corrida não o esvazia.

## Números

Windows 11, i7-13700, RTX 3060, C: em HD mecânico, Chrome headless, 1920 × 1080. Memória: cenário `memory-phases`, com corridas seguidas (`race` na Forja Solar, `race4` no Reino do Gelo, `race` na Forja). Outra sessão usou a placa e o disco em parte das medições.

| Memória (placa + página, MB) | Antes | Depois |
|---|---|---|
| Título | 4.135 a 4.272 | 2.991 a 3.427 |
| Menus prontos, depois da 1ª corrida | 4.509 a 4.540 | 3.466 a 3.744 |
| Menus prontos, depois da 2ª corrida | 4.607 | 3.830 a 4.020 |
| Corrida `race` | 2.415 a 2.426 | 2.418 a 2.646 |
| Corrida `race4` | 2.992 a 3.082 | 3.004 a 3.167 |

Duas sessões da versão antiga e três da nova. "Placa" é o processo de vídeo do Chrome e "página" o do jogo. **Dentro da corrida a memória não caiu:** o que se ganhou com as imagens e o campo das rodas paga os corpos guardados. Uma segunda sessão "antes" mudou de qualidade no meio e ficou fora da linha da 2ª corrida.

| Voltar da corrida e trocar de carro seis vezes (3 sessões) | Antes | Depois |
|---|---|---|
| Pior quadro de cada troca | 361 a 22.986 ms | 70 a 161 ms |
| Carros montados de novo | todos os mostrados | nenhum |
| Programas novos pedidos ao driver | 5 | 0 |

| NOW LOADING | Antes | Depois |
|---|---|---|
| Colocar os rivais na pista (9 sessões cada) | 1.594 a 2.597 ms | 22 a 137 ms |
| Programas, do pedido à largada | 92 e 95 | 85 e 90 |
| Envios à placa, do pedido à largada | 7.057 e 8.783 | 1.912 e 2.288 |

- **Montar um rival parava a animação do NOW LOADING** por cerca de 2 s. Agora ele chega pronto.
- **O tempo total do NOW LOADING não muda para quem já abriu o jogo:** ele tem um mínimo de 5,5 s, e as duas versões cabem nele. Na primeira visita depende do driver de vídeo, que para de 2 a 26 s por conta própria nas duas versões; nenhum ganho é reivindicado ali.
- **Fluidez na corrida igual:** 54,8 a 57 FPS médios e p99 de 18 a 36 ms depois, contra 52,7 a 57,3 FPS e p99 de 18 a 53 ms antes. O coletor de lixo não pesa em nenhuma: pausas de até 0,8 ms, e uma única de 22,7 ms em cinco corridas da versão nova.
- **Acúmulo:** da primeira para a terceira corrida, +6,7 MB de JavaScript e +4,2 MB de vértices.
- **Imagem:** 36 fotos (12 carros, 3 pinturas) com diferença máxima de 1 nível em 255.

## Como verificar

- `node development/headless/run.mjs memory-phases --url=http://localhost:<porta>/?debug`: a memória em cada fase, as partes do NOW LOADING, a fluidez e as trocas de carro depois de cada corrida.
- `… body-reuse`: cada carro em cada pintura, comparado peça por peça, material por material e textura por textura com um montado na hora, depois de rodar à noite, freando e esterçando com outra pintura. 36 corpos e 797 texturas, nenhuma diferença.
- `__rossoDebug.garageCars()`: carros montados (`built`) e fora da placa (`asleep`).
- `tests/r413-memory.test.ts`.

## Limites

- **Os corpos dos 12 carros ficam na memória comum durante a corrida.** É o preço de a garagem estar pronta na volta. A compactação do campo das rodas paga por isso.
- **Redesenhar não é idêntico ao bit.** Das 289 texturas refeitas, 34 diferem por arredondamento da placa ao rasterizar: até 0,002% dos pontos de uma textura.
- **Os painéis e conta-giros** (cerca de 60 MB nos 12 carros) continuam com o canvas, porque o carro desenha neles a cada quadro.
- **Um carro novo** precisa do mesmo `tex()` e do mesmo `occlusion.ts` dos atuais; o build avisa se não tiver.
