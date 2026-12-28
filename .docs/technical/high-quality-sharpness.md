# Nitidez da qualidade ALTA: texturas da fonte, filtro anisotrópico, superamostragem e piso de resolução

> **Área:** GPU, carregamento · **Pedidos:** R329, R330, R334 · **Código:** `development/models/upgrade-textures.mjs`, `development/models/refresh-credits.mjs`, `src/render/sharpTextures.ts`, `RENDER_RATIO` e `SHADOW_MAP_SIZE` em `src/renderer.ts`, `HIGH_LOAD_STEPS` e `loadSteps` em `src/render/frameGovernor.ts`

Esta técnica é o contrário das outras desta pasta: em vez de economizar, ela gasta GPU onde a imagem mais perdia. Ela está aqui porque mexe em duas otimizações anteriores, o pipeline dos carros  e o governador (`frame-governor.md`), e diz o quanto custa.

> **Desde o R425** os carros são todos procedurais, sem arquivo de textura. A parte das texturas refeitas da fonte vale só como registro; o filtro, a superamostragem e o piso de resolução continuam.

## O problema

- Os pedidos:
  - R329: "Na qualidade alta, os modelos dos carros estão compactando demais";
  - R330: "A qualidade da pista e carros do tráfego estão compactando muito na qualidade alta";
  - R334: "Ainda tá comprimido demais, deixe um pouco melhor os gráficos mesmo que custe um pouco pra máquina".
- Três coisas borravam a imagem:
  1. **Texturas dos carros encolhidas e recomprimidas.** O empacotamento levava os mapas a 512 px (128 px no LOD do trânsito) em WebP com qualidade 80–82, que deixa blocos visíveis.
  2. **Filtro anisotrópico 4×.** O asfalto que foge da câmera, as paredes do túnel e a lateral dos carros vistos da câmera de perseguição são amostrados de lado. Com 4× o mipmap borra cedo.
  3. **O governador baixando a resolução até 45%.** Na máquina do benchmark, a ALTA passava a maior parte da corrida nos passos de 3 a 7 (de 70% a 45% da tela), e a ampliação borrava pista, cenário e trânsito. Esse era o efeito mais visível.

## A técnica

- **Texturas a partir da fonte, achadas pela imagem.** Cada mapa do arquivo do jogo é comparado com as imagens do download original. Se bate, é refeito a partir da fonte: maior quando a fonte é maior, e sempre recodificado em qualidade alta. O mapa que foi editado para o jogo (logotipo coberto, pintura própria, placa apagada) não bate e fica como está, então nada que foi removido de propósito volta.
- **Teto de memória por carro.** Os mapas de normais descem primeiro quando um carro passa do teto.
- **Filtro anisotrópico máximo da GPU na ALTA**, com um registro das texturas que importam, para trocar o nível sem recarregar nada.
- **Superamostragem:** a ALTA desenha acima da resolução da tela, e o anti-aliasing do downscale limpa as bordas finas (grades, fios, frisos dos carros).
- **Escada de qualidade com piso de resolução:** na ALTA, o governador devolve primeiro a superamostragem, depois corta efeitos e só então um pouco de resolução, nunca abaixo de 80% da tela.

## Como está no jogo

**Texturas** (`development/models/upgrade-textures.mjs`):

```bash
node development/models/upgrade-textures.mjs <modelsDir> <sourceDir> <outDir> [--hi=1024] [--lod=256] [--budget=64] [--quality=95] [--only=id,id] [--survey]
node development/models/refresh-credits.mjs --report=<outDir>/textures.json
```

1. Lê o GLB (blocos JSON e BIN) e lista os mapas desenhados: `baseColorTexture`, `emissiveTexture` e `normalTexture` (`DRAWN`).
2. Compara cada imagem com as da fonte do carro: miniaturas de 32×32 primeiro, depois a diferença média e a do pior bloco de 16 px no tamanho do jogo. Limites em `MATCH = { thumb: 10, mean: 4.5, block: 14 }`, numa escala de 0 a 255.
3. Mapa que bate: refeito da fonte no tamanho da fonte, até `HI` = 1024 px no modelo do jogador ou `LOD` = 256 px no LOD, em WebP `QUALITY` = 95. Se a fonte não é maior, só recodifica no mesmo tamanho (`plan.recode`).
4. Teto: `limit = max(BUDGET, antes)`, com `BUDGET` = 64 MB por carro. Conta `largura × altura × 4 × 4/3` bytes por mapa (RGBA com mipmaps). Passou do teto, os mapas de normais descem um degrau de cada vez, e os mapas só recodificados ficam fora dessa descida.
5. Regrava o bloco BIN com as imagens novas, com todas as vistas realinhadas em 4 bytes. As vistas de geometria (Draco) ficam byte a byte iguais: conferido nos 98 arquivos.
6. `textures.json` registra, por arquivo, os mapas aumentados, recodificados, sem par e não desenhados, a memória de GPU antes e depois, os KB e o pior bloco.
7. `refresh-credits.mjs` atualiza os bytes e o sha256 de cada arquivo em `dist/assets/vehicle-credits.json` e acrescenta uma frase às `modifications` de cada carro alterado, mantendo a grafia dos números do arquivo.

**Filtro anisotrópico** (`src/render/sharpTextures.ts`):

```ts
export const SHARPNESS = { low: 4, high: 16 };
export function sharpTexture<T extends THREE.Texture>(texture: T): T   // registra; sai sozinha no dispose
export function sharpenModel(root: THREE.Object3D): void              // map, emissiveMap, normalMap, alphaMap
export function setTextureSharpness(quality, maxAnisotropy): number    // reenvia as registradas uma vez
```

- O asfalto e as faixas (`src/world/common.ts`), as encostas da serra (`src/world/tougeArt.ts`) e as paredes do túnel (`src/world/underground.ts`) passam por `sharpTexture`.
- Os modelos do jogador e os LOD passam por `sharpenModel` ao carregar (`loadHiRes` e o carregador dos LOD em `src/renderer.ts`).
- `setTextureSharpness(quality, renderer.capabilities.getMaxAnisotropy())` roda na criação do renderer e em `setQuality`.

**Resolução** (`src/renderer.ts`):

```ts
export const RENDER_RATIO = { highMin: 1.25, highMax: 1.75, low: 1 };
const pixelRatio = () => (quality === 'high'
  ? Math.min(RENDER_RATIO.highMax, Math.max(window.devicePixelRatio || 1, RENDER_RATIO.highMin))
  : Math.min(window.devicePixelRatio || 1, RENDER_RATIO.low)) * load.scale;
```

**Escada da ALTA** (`HIGH_LOAD_STEPS`; a LEVE continua em `LOAD_STEPS`, como no R293; `loadSteps(quality)` escolhe a escada):

| passo | `scale` | resolução × tela (monitor comum) | `msaa` | `reach` | `hudBlur` | `smoke` |
| --- | --- | --- | --- | --- | --- | --- |
| 0 | 1 | 1,25× | 4 | 1 | sim | 1 |
| 1 | 0,9 | 1,125× | 4 | 1 | sim | 1 |
| 2 | 0,8 | 1× | 4 | 1 | não | 0,85 |
| 3 | 0,8 | 1× | 4 | 0,9 | não | 0,75 |
| 4 | 0,72 | 0,9× | 2 | 0,85 | não | 0,7 |
| 5 | 0,68 | 0,85× | 2 | 0,78 | não | 0,62 |
| 6 | 0,64 | 0,8× | 0 | 0,7 | não | 0,55 |
| 7 | 0,64 | 0,8× | 0 | 0,6 | não | 0,5 |

A escada da ALTA tem o mesmo número de passos da LEVE, então o passo salvo (`rosso-load-high`) e os bloqueios contra oscilação continuam valendo.

**Sombras:** `SHADOW_MAP_SIZE` = 3072 (era 2048).

## Números

Medidos em 1920×1080, qualidade ALTA, na GPU integrada Intel do benchmark. Detalhes em `docs/verification.md`, R329, R330 e R334.

**Texturas** (49 carros; o relatório está em `development/output/cars-hd/textures.json`):

| Arquivos | Mapas aumentados | Só recodificados | Mantidos (editados ou sem par) | Download antes → depois | GPU antes → depois |
| --- | ---: | ---: | ---: | ---: | ---: |
| Jogador | 123 | 298 | 101 (+3 não desenhados) | 27.649 KB → 40.446 KB | 592 → 1.012 MB somando todos; um carro por vez, média de 20,7 MB, maior de 76 MB (Aventador, sem mudança) |
| LOD | 200 | 52 | 18 | 5.252 KB → 7.205 KB | 19 → 65,6 MB (os 50 LOD carregam no início) |

O pior bloco de 16 px que sobrou entre um mapa novo e o antigo ficou em 13,9 (jogador) e 13 (LOD), abaixo do limite de 14.

**Resolução:**

- Buffer de desenho no passo 0: 2400×1350 (antes 1920×1080).
- No último passo: 1536×864 (antes 864×486).
- Nível anisotrópico 16, com 271 a 402 texturas registradas, conforme a cena.

**Custo:**

- A/B intercalado com o governador parado, `msaa` 0 e `reach` 0,6:

  | Resolução | Costa (FPS) | Rodovia (FPS) | Duelo (FPS) |
  | --- | --- | --- | --- |
  | Piso novo, 1536×864 (0,8×) | 27,6 / 30,6 | 27 / 29,4 | 32,3 / 35,4 |
  | Piso antigo, 864×486 (0,45×) | 43 / 43,3 | 40,8 / 38 | 48 / 42,1 |

- `npm run bench` com o governador ligado: todas as cenas terminaram no passo 7 (1536×864), entre 25 e 41 FPS de média. Só a touge passou; as outras nove ficaram abaixo dos 30 FPS. Outros programas usavam de 6% a 18% da GPU nessa rodada.
- No R293, com o piso antigo, todas as cenas seguravam 30 FPS.

## Como verificar

- `tests/menus-r321-r334.test.ts`:
  - a escada da ALTA fica mais leve a cada passo e nunca abaixo de 0,8× da tela;
  - `loadSteps`;
  - a sombra de 3072;
  - o registro do filtro (nível por qualidade, limite da GPU, saída no dispose);
  - a largura dos mapas WebP dentro dos GLB: 1024 no jogador e 256 no LOD para o NSX, o Supra, o F1 LM e o Countach.
- `getState().renderer.buffer` traz o buffer. `getState().renderer.memory.sharpness` traz `{ level, textures }`.
- Com `?debug`: `__rossoDebug.load(passo, false)` força um passo da escada da qualidade atual.
- `npm run bench` (ALTA) e um A/B intercalado com `--governor=off --load=scale,msaa,reach --scenes=coast,highway,duel` (veja `fps-benchmark.md`).

## Limites

- **Custa quadros:** numa GPU integrada, a ALTA fica abaixo de 30 FPS nas cenas pesadas. A LEVE mantém a escada antiga e segura 30 FPS. O usuário aceitou esse custo no R334.
- **Fontes pequenas:** carros cuja fonte já tem 512 px (a primeira leva de Ferraris e Lamborghinis) só ganharam a recodificação no modelo do jogador. O LOD deles subiu de 128 para 256 px.
- **Geometria:** a geometria não foi refeita. A quantização Draco e a simplificação (cerca de 70 mil triângulos no jogador e 9 mil no LOD) continuam como estavam.
- **Download e memória:** a LEVE baixa os mesmos arquivos maiores. Os LOD ocupam 65,6 MB de GPU desde o início.
- **Mapas editados para o jogo** ficam no tamanho antigo, de propósito.
