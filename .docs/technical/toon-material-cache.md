# Cache de materiais convertidos e a sua limpeza

> **Área:** memória · GPU · **Pedido:** R120 · **Código:** `src/render/toon.ts` (`toToon`, `toonify`, `getToonRamp`), `src/render/dispose.ts` (`forgetToon`), `src/renderer.ts` (`toonCache`)

> **Desde o R416** a pista e o cenário viram materiais PBR (`toSurface` e `applySurfaces`, em `src/render/pbr.ts`), não mais cel-shading. O cache, as chaves e a limpeza são os mesmos, e onde se lê `toonify(…)` abaixo o código chama `applySurfaces(…)`. `toToon` ficou só para carros de arquivo GLB.

## O problema

- O visual cel-shaded troca cada `MeshStandardMaterial` por um `MeshToonMaterial`.
- Sem cache, cada malha que divide um material ganharia uma cópia toon própria: mais materiais e mais trocas de estado na GPU. Uma segunda passada converteria de novo o que já foi convertido.
- Com um cache que vive a sessão inteira, o problema inverte: o cache segura os materiais antigos e, por eles, as texturas e as imagens decodificadas. Um circuito trocado ou um carro que saiu continuariam na memória.

## A técnica

- **Memorizar por material de origem:** o que era compartilhado continua compartilhado.
- **Invalidar junto com o dono:** todo lugar que tira objetos de cena também tira as entradas deles do cache.
- **Cache local para o que tem dono único:** o carro do jogador e o rival do duelo usam um cache próprio e descartável.

## Como está no jogo

**Conversão** (`src/render/toon.ts`):

- `toToon(source, cache, options)`:
  - se já está no cache, devolve o convertido;
  - se não é `MeshStandardMaterial`, guarda `source → source` e devolve o próprio;
  - senão, cria um `MeshToonMaterial` com a cor, os mapas, o emissivo, a transparência, o lado, o `alphaTest`, o `polygonOffset` e a neblina da origem, `gradientMap: getToonRamp()` e `userData.toonSource`. O realce de pintura, vidro ou cromo (`HIGHLIGHTS`) entra por `onBeforeCompile`, com `customProgramCacheKey`;
  - guarda `source → toon` e `toon → toon`: uma segunda passada sobre uma malha já convertida devolve o mesmo material.
- `toonify(root, cache, options)` percorre as malhas e troca os materiais.
- `getToonRamp()`: uma única `DataTexture` de 4×1 (tons 92, 168, 236 e 255, filtro `NearestFilter`), dividida por todos os materiais toon. `disposeResources` nunca a descarta.

**O cache da cena:** `toonCache = new Map<THREE.Material, THREE.Material>()` em `createRaceRenderer` (`src/renderer.ts`). O tamanho aparece em `getStats().memory.toonMaterials`.

**Quem entra e quem limpa:**

| Quem | Cache | Limpeza |
| --- | --- | --- |
| Cenário, objetos e trânsito (no `ready`, `toonify(scene, toonCache)`) | `toonCache` | troca de circuito |
| Circuito novo (`setCircuit`): `toonify(built.root, toonCache)` na hora e de novo quando os GLB chegam | `toonCache` | troca de circuito seguinte |
| Rival do menu e do RIVAL SELECT (`ensureRival`), com materiais clonados por `setModelMaterials` | `toonCache` | `clearRivalBody()`: `forgetToon(toonCache, collectResources(rivalBody).materials)` |
| Miniaturas (`renderThumbnails`): um clone do LOD por carro | `toonCache` | `forgetToon` logo depois de cada foto |
| Modelo detalhado liberado (`releaseHiRes`) | — | `forgetToon(toonCache, resources.materials)`, caso uma passada da cena inteira tenha registrado o carro |
| Carro do jogador (`prepareCar`) | `new Map()` por modelo | nunca entra no `toonCache`; o modelo pronto é reaproveitado (`preparedCars`) |
| Rival do duelo (`buildDuelRival`) | `new Map()` | nunca entra no `toonCache` |

**`forgetToon(cache, materials)`** (`src/render/dispose.ts`): apaga as entradas cuja origem ou cujo convertido está no conjunto e devolve todos os materiais que elas seguravam, para quem chamou poder descartá-los.

**Troca de circuito** (`setCircuit`), nesta ordem:

1. `forgetToon(toonCache, collectResources(world.root).materials)`;
2. `world.dispose()`: geometrias, `InstancedMesh`, materiais (os toon das malhas e os de base do circuito) e texturas, com `closeImages`;
3. `renderer.renderLists.dispose()`: as listas de renderização soltam os objetos antigos;
4. `createWorld(scene)` e o cel-shading do circuito novo.

## Números

- Nenhuma medição registra `toonMaterials` isoladamente.
- A medição do R120 (`docs/verification.md`) cobre o efeito conjunto da limpeza: percorrendo a garagem, geometrias e texturas na GPU estabilizaram em cerca de 730–810 e 220–315, em vez de crescer a cada carro.

## Como verificar

- `window.__rossoCoast.getState().renderer.memory.toonMaterials`:
  - troque de circuito (com `?debug`, `__rossoDebug.race({ circuit: 'touge' })`) e volte: o número de cada circuito deve se repetir;
  - abra a seleção de carro (miniaturas) e o RIVAL SELECT, saia, e confira que o número volta.
- `node development/headless/run.mjs memory --serve` (cenário do R294) lê o tamanho do cache a cada corrida, numa sessão longa com trocas de circuito.
- Não há teste unitário de `forgetToon`. `tests/memory.test.ts` cobre `disposeResources` (o que `keep` lista fica; cada `InstancedMesh` é descartada).

## Limites

- **A limpeza é explícita.** Código novo que converte para o `toonCache` precisa chamar `forgetToon` quando tirar o objeto de cena. Senão, o cache segura os materiais até o fim da sessão.
- **`forgetToon` não descarta.** Ele só devolve os materiais. Quem descarta é o dono: `world.dispose()` descarta os da cena, e `releaseHiRes` deixa os materiais para o coletor de lixo.
- **Materiais que não são `MeshStandardMaterial`** (básicos, shaders próprios) também ocupam entradas (`source → source`) e saem pelas mesmas chamadas.
