# Liberar o que sai de uso (descarte por evento)

> **Área:** memória · GPU · **Pedidos:** R120, R294, R413 · **Código:** `src/render/dispose.ts`, usado em `src/renderer.ts` e `src/world.ts`

## O problema

O three.js guarda na GPU os buffers de uma geometria, os programas de um material e o upload de uma textura até alguém chamar `dispose()`. Os objetos JS, com os arrays de vértices e as imagens decodificadas, vivem enquanto alguma coisa ainda aponta para eles. Um circuito trocado, um carro que saiu da garagem ou um rival substituído continuam ocupando memória se não forem soltos dos dois lados.

O R294 mediu uma sessão longa, todos os circuitos três vezes, e achou dois vazamentos que sobraram depois do R120:

- **InstancedMesh:** os objetos do cenário (postes, pedras, placas, guard rails) são `InstancedMesh`. Uma `InstancedMesh` tem buffers próprios na GPU, as matrizes e as cores de cada instância, que só o `dispose()` dela libera; descartar a geometria e o material não basta. Cada troca de circuito deixava esses buffers na GPU, de cerca de 450 (highway) a 3.100 (costa) por circuito.
- **Sombra do rival:** `setRival(null)` (fim do duelo, volta ao menu) esvaziava o corpo do rival sem liberar a sombra em proxy (R293), que é só dele. Ficava uma sombra do rival do menu para trás a cada corrida.

## A técnica

Os jogos de corrida de console carregam **por evento**: o Burnout 3 monta cada evento e descarta o anterior inteiro, e nada de uma pista fica na memória durante a seguinte. Aqui vale o mesmo para o que sai de cena: o circuito antigo, os modelos detalhados que não vão ser vistos, o rival substituído, as miniaturas. Tudo é recolhido e descartado de uma vez, na troca, e nunca no meio da corrida.

## Como está no jogo

**`src/render/dispose.ts`:**

- `collectResources(root, into?)` percorre um objeto e junta as geometrias, os materiais, as texturas dos materiais e, desde o R294, as `InstancedMesh` (`Resources.instanced`).
- `disposeResources(resources, { keep, closeImages })` descarta tudo, menos o que `keep` lista e a rampa de cel-shading compartilhada:
  - `geometry.dispose()`;
  - `mesh.dispose()` de cada `InstancedMesh` (R294), que apaga os buffers de instância;
  - `material.dispose()`;
  - `texture.dispose()` e, com `closeImages`, `ImageBitmap.close()`, que solta a imagem decodificada na hora em vez de esperar o coletor de lixo.
- `forgetToon(cache, materials)` tira do cache de cel-shading os materiais que vão embora (veja `toon-material-cache.md`).

**Onde é usado:**

- **Troca de circuito:** `world.dispose()` descarta o cenário inteiro, com as `InstancedMesh` dos objetos.
- **Modelos detalhados dos carros:** `releaseHiRes` em `src/renderer.ts` (veja `hires-on-demand.md`).
- **Rival:** desde o R294, `clearRivalBody()` em `src/renderer.ts` é o único lugar que esvazia o corpo do rival. Ele tira os materiais próprios do cache de cel-shading, libera a sombra em proxy (`disposeShadowProxy`) e é chamado pelo rival do menu (`ensureRival`), pelo do duelo (`buildDuelRival`) e por `setRival(null)`, que também esquece `rivalTemplate`. Desde o R413 o corpo de um rival procedural não é descartado: volta para a garagem (`returnBody`, veja [Memória dos carros](car-memory.md)).
- **Miniaturas:** cada modelo fotografado sai do cache de cel-shading logo depois da foto.

## Números

Sessão longa (cenário `memory`, `?debug&meter`, cada circuito com o seu carro, 8 s guiando em cada corrida):

| depois de 18 corridas | antes (R293) | depois (R294) |
| --- | --- | --- |
| buffers WebGL | 31.541 (87,0 MB) | 8.271 (40,9 MB) |
| processo da GPU do Chrome | 2.035 MB, subindo cerca de 250 MB a cada seis corridas | 1.271 MB; de 1.243 a 1.333 MB da 2ª à 4ª volta (numa segunda sessão, de 1.149 a 1.256 MB) |
| geometrias esquecidas na GPU (censo) | +1 por corrida | 2, fixas: o triângulo de tela cheia do pós-processamento e as linhas de velocidade, que têm cena própria (`src/render/speedLines.ts`); nenhuma das duas é vazamento |
| geometrias vivas na costa, de uma volta para a seguinte | +6 | 0 (4.180 na 2ª, 3ª e 4ª voltas) |

- **Buffers:** da 3ª para a 4ª volta, os seis circuitos dão exatamente o mesmo número de buffers e os mesmos MB na GPU: 10.484, 9.166, 10.543, 9.131, 8.855 e 8.271.
- **R293:** registrava "5 geometrias a mais na GPU por volta"; era a sombra do rival.

Os números completos estão em `docs/verification.md`, R294.

## Como verificar

- `tests/memory.test.ts`: o descarte alcança cada `InstancedMesh` (cada uma recebe o seu `dispose`, e a geometria compartilhada uma vez), e o que `keep` lista fica.
- `node development/headless/run.mjs memory --serve --laps=4`: a sessão longa com o medidor e o censo (veja `long-session-soak.md`).
- Com `?debug&meter`, `__rossoDebug.leaks()` lista as geometrias ainda enviadas à GPU que nada usa (veja `gpu-meter-leak-census.md`), e `getState().renderer.memory` dá as geometrias, as texturas e os bytes por tipo.

## Limites

- **Imagens decodificadas das texturas vivas:** ficam na memória da página (de 30 a 82 MB, conforme o circuito e o carro) além da cópia na GPU. Soltar a imagem depois do upload economizaria isso, mas o three.js precisa dela para refazer a textura se o contexto WebGL for perdido e restaurado. Por isso ficou como está.
- **Dar nome ao que se cria:** o censo só diz de quem é uma geometria esquecida se ela tiver `geometry.name`. As sombras em proxy agora levam `shadow-proxy <modelo>`.
