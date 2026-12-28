# Modelo detalhado sob demanda, LOD sempre carregado

> **Área:** memória · carregamento · **Pedido:** R120, R411, R413 · **Código:** `src/renderer.ts` (`lodTemplates`, `templates`, `loadHiRes`, `releaseHiRes`, `showCar`), `src/render/dispose.ts`

## O problema

- A garagem tem 49 carros. As versões detalhadas somam 28.312.440 bytes em disco, já comprimidas (Draco e WebP). Na GPU e com as imagens decodificadas, ocupam mais.
- Quem percorre a garagem passa por todos. Sem liberar nada, cada carro visto ficava na memória até o fim da sessão: geometrias e texturas cresciam a cada carro.
- O trânsito, as miniaturas da seleção e o rival do menu precisam de algum modelo de todos os carros a qualquer momento.

## A técnica

- **Duas camadas.** A versão leve (LOD) de todos os carros fica sempre residente: é pequena e cobre tudo o que é visto de longe ou em miniatura.
- **Janela de residência.** A versão detalhada só fica carregada enquanto pode aparecer em breve: o carro em exibição e os vizinhos na lista. O resto devolve a memória e volta a ser baixado se for pedido. É a mesma ideia do streaming de recursos: manter residente só o que está perto de ser usado.
- **Troca sem buraco.** Enquanto a versão detalhada não chega, o LOD ocupa o lugar.

## Como está no jogo

> **Desde o R411 a janela é a frota inteira enquanto o jogador está nos menus.** A garagem de hoje tem 12 carros procedurais, sem arquivo de modelo para baixar, e montar um deles custa de 0,38 a 0,72 s de script. `prepareGarage` deixa todos prontos uma vez (`garageFleet`), e nenhum sai da memória até a corrida começar. Desde o R413 a corrida só esvazia a placa de vídeo: os corpos montados ficam guardados, e os rivais correm com eles (veja [Memória dos carros](car-memory.md)). A janela de vizinhos abaixo continua valendo para um carro que ainda não foi preparado. Veja [Pré-carga e aquecimento](preload-and-warmup.md).

**Mapas** em `createRaceRenderer` (`src/renderer.ts`):

- `lodTemplates: Map<string, THREE.Group>`: um LOD por carro, carregado no `ready` e nunca liberado.
- `templates: Map<string, THREE.Group>`: as versões detalhadas carregadas agora.
- `hiRes: Map<string, Promise<void>>`: no máximo um download por carro. Um erro apaga a entrada (dá para tentar de novo) e só registra um aviso.

**Início (`ready`):** em paralelo, o cenário, a versão detalhada do carro escolhido (`loadHiRes(first)`) e os 49 LODs (`modelPath` com `-lod.glb`). Depois `showCar(currentCarId)`, o trânsito instanciado (com os LODs) e o cel-shading da cena.

**`showCar(id)`**, a cada troca de carro:

1. `browsing` é verdadeiro na garagem com a câmera de vitrine (`garageView.shot === 'showroom'`).
2. Mostra na hora (`applyCar`) se a versão detalhada já está pronta, se nada foi mostrado ainda ou se não está na vitrine (uma corrida nunca começa com o modelo do carro anterior).
3. Senão, espera `HI_RES_WAIT_MS` = 350 ms. Se a versão detalhada não chegou, mostra o LOD: uma troca só, em vez de duas.
4. Vizinhos: em `GARAGE_ORDER` (os carros agrupados por montadora), os de posição +1, −1, +2 e −2.
5. `releaseHiRes` mantém o carro e, na vitrine, os quatro vizinhos: cinco ao todo, mais o modelo que ainda estiver na tela durante a espera.
6. `loadHiRes(car)`: quando chega, entra no lugar do LOD. Ainda na vitrine, baixa os vizinhos e chama `warmCar`, que compila os shaders e envia as texturas aos poucos (`WARM_BUDGET_MS` = 3 ms por quadro).

`applyCar` usa `templates.get(id) ?? lodTemplates.get(id)`. O modelo pronto (clone, pintura e cel-shading) fica em `preparedCars`, por template.

**`releaseHiRes(keep)`**, para cada versão detalhada fora de `keep` que não seja `shownTemplate`, `rivalTemplate` nem o rival do duelo:

1. sai de `templates`, `hiRes` e `warmedCars`;
2. `collectResources` do template e do modelo preparado (que sai de `preparedCars`);
3. `forgetToon(toonCache, …)`: o cache de cel-shading solta os materiais (veja `toon-material-cache.md`);
4. `disposeResources` das geometrias e texturas com `closeImages: true`, que fecha as `ImageBitmap` decodificadas na hora.

Os materiais não recebem `dispose()`: os programas de shader compilados são os mesmos dos outros carros e continuam prontos. O coletor de lixo leva os objetos.

**Quem chama:**

- `showCar`, como acima.
- Entrada na contagem ou na corrida (`mode` `countdown` ou `race`): `releaseHiRes(new Set([currentCarId, ...(duelRival ? [duelRival.id] : [])]))`, e a fila de aquecimento é esvaziada.
- RIVAL SELECT (`ensureRival` com `garageView.shot === 'rival'`): baixa a versão detalhada do rival e mantém só ela e o carro do jogador.
- Duelo (`setRival`): `buildDuelRival` monta o rival com o que houver (o LOD, se a versão detalhada ainda não chegou), espera `loadHiRes` e monta de novo com a detalhada.
- Miniaturas (`renderThumbnails`): sempre o LOD.

## Números

- **Download no início:** os 49 LODs somam 5.376.796 bytes, mais uma versão detalhada. Baixar todas as detalhadas seria 28.312.440 bytes (`ls -l dist/assets/models/`).
- **Medido no R120** (`docs/verification.md`, Chrome headless, garagem de 21 carros na época):
  - percorrendo a garagem, no máximo 5 modelos detalhados carregados;
  - geometrias e texturas na GPU estáveis em cerca de 730–810 e 220–315, em vez de crescer a cada carro;
  - na largada, 1 modelo detalhado, 661 geometrias e 181 texturas.

## Como verificar

- `window.__rossoCoast.getState().renderer.memory`: `hiResCars` (o tamanho de `templates`), `geometries`, `textures` e `toonMaterials`. Com `?debug&meter`, também `bytes` por tipo.
- `__rossoDebug.selectCar(id)` (com `?debug`) troca de carro. Na garagem, `hiResCars` chega ao total de carros (R411; antes eram no máximo 5); comece uma corrida e confira 1 (2 num duelo).
- `node development/headless/run.mjs menus --serve` passa pela seleção de carro no Chrome headless, sem som.
- `tests/cars.test.ts` garante os dois arquivos (detalhado e LOD) de cada carro.

## Limites

- **Voltar a um carro baixa o modelo de novo.** O cache HTTP do navegador pode evitar a rede, mas a decodificação Draco e o envio à GPU se repetem.
- **Espera de 350 ms:** numa conexão lenta, o LOD aparece primeiro e o modelo detalhado entra depois. A troca é visível.
- **Duelo:** a versão detalhada do rival fica junto com a do jogador.
- **Materiais** de um carro liberado esperam o coletor de lixo. Os programas de shader compilados ficam de propósito.
