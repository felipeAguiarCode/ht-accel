# Créditos e origem dos recursos

Esta página registra a origem, as licenças e as alterações dos recursos distribuídos com o jogo.

## Garagem procedural

Os carros jogáveis e dos rivais vêm da garagem procedural e dos lotes fornecidos pelo mantenedor do projeto. As fábricas e os recursos usados ficam em `source-assets/procedural-cars`, com geometria, materiais, rodas e animações originais. O Rosso acrescenta o carregamento sob demanda, os efeitos e o acerto de corrida. [Garagem de origem](https://github.com/felipeAguiarCode/asset-cars/tree/e4f4315abe49704adc812d2bc8615c2c211c5a74) · [Créditos por carro](../dist/assets/vehicle-credits.json)

## Logotipos das fabricantes

Os cartões da seleção de carros mostram o logotipo de cada fabricante, desenhado a partir destes arquivos do Wikimedia Commons:

- [Ferrari wordmark](https://commons.wikimedia.org/wiki/File:Ferrari_wordmark.svg).
- [Lamborghini, logotipo em texto](https://commons.wikimedia.org/wiki/File:Lamborghini_-_logo_wordmark_(italy,_1963-).svg).
- [McLaren Speedmark](https://commons.wikimedia.org/wiki/File:McLaren_Speedmark.svg) e [McLaren Automotive, logotipo em texto](https://commons.wikimedia.org/wiki/File:McLaren_Automotive_logo.svg).

As fontes dos demais emblemas e do mapa aparecem na seção Seleção de montadoras.

O Commons marca os quatro como **domínio público** (texto e formas simples, abaixo do limite de originalidade) e como **marcas registradas**. O domínio público vale para o direito autoral; o uso como marca continua sujeito às regras de marcas. Os escudos com o cavalo e com o touro não estão no Commons por serem obras protegidas, por isso não foram usados.

Os arquivos SVG foram copiados sem alteração para `dist/assets/logos/` (originais em `source-assets/logos/`). O jogo os usa como máscara, para pintar cada logotipo na cor da placa da marca. Para distribuição comercial, confirme a autorização com os titulares das marcas.

As atribuições, hashes SHA-256, dimensões, contagens de triângulos e caminhos estão em [vehicle-credits.json](../dist/assets/vehicle-credits.json) e [assets.md](assets.md).

## Cenário 3D

### Kurotake Downhill

| Recurso | Autor e origem | Licença | Adaptação |
|---|---|---|---|
| `kurotake_mossy_rock.webp` | Rob Tuytel, [Mossy Rock](https://polyhaven.com/a/mossy_rock) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Mapa de cor 1K convertido para WebP e tonalizado no jogo |
| `kurotake_forest_leaves_02.webp` | Rob Tuytel, [Forest Leaves 02](https://polyhaven.com/a/forest_leaves_02) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Mapa de cor 1K convertido para WebP e tonalizado no jogo |

Os mapas de cor originais e as informações de licença ficam em `source-assets/environment/kurotake/`. A imagem do cartão do circuito é uma captura do jogo.

### Modelos de cenário em uso

Casas, fachadas, prédios, árvores, folhagem e rochas são gerados pelo jogo. Os IDs antigos continuam disponíveis para posicionamento no Studio. [Geradores e uso nos circuitos](environment-assets.md)

| Arquivo | Autor e origem | Licença |
| --- | --- | --- |
| `touge_dock.glb` | “Dock Long”, por **Quaternius** ([Poly Pizza](https://poly.pizza/m/bN9Oz3niNm)) | CC0 1.0 |
| `touge_boat.glb` | “Boat”, por **Quaternius** ([Poly Pizza](https://poly.pizza/m/5UEl54KsuC)) | CC0 1.0 |
| `touge_pole.glb` | “Telephone pole”, por **Poly by Google** ([Poly Pizza](https://poly.pizza/m/4Lp7FdQqR6i)) | CC BY 3.0 |
| `touge_lantern.glb` | “Japanese Stone Lamp”, por **Flopsi** ([Poly Pizza](https://poly.pizza/m/5gZfOZIW92k)) | CC BY 3.0 |
| `touge_vending.glb` | “Low poly vending machine”, por **Anastasiia Ku** ([Poly Pizza](https://poly.pizza/m/aZcNr5-opYI)) | CC BY 3.0 |
| `sakura_lantern.glb` | “red lantern”, por **Sophie Kim** ([Poly Pizza](https://poly.pizza/m/7PZhxLFiGc2)) | CC BY 3.0 |
| `road_barrier.glb` | “Concrete Barrier”, por **J-Toastie** ([Poly Pizza](https://poly.pizza/m/5Cg2oW7EFn)) | CC BY 3.0 |
| `gp_flag.glb` | Kenney, [Racing Kit 1.2](https://opengameart.org/content/racing-kit) | CC0 1.0 |
| `aonami_cargo.glb`, `aonami_tug.glb`, `aonami_buoy.glb` | Kenney, [Watercraft Kit](https://kenney.nl/assets/watercraft-kit) | CC0 1.0 |

O papel das lanternas da Hanafubuki tem emissão à noite. As barreiras dos mirantes usam concreto mais claro. As fontes e as notas de licença ficam em `source-assets/environment/` e `dist/assets/licenses/`. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

### Céu

O jogo gera nuvens, névoa e luz solar por código em todas as pistas.

### Ghost Line (R357)

Três vagões do Sketchfab, baixados pelo **Objaverse 1.0** (Allen AI, conjunto `allenai/objaverse` no Hugging Face), duas texturas de tijolo e, desde o R358, a brita e a madeira do leito da ferrovia, do **ambientCG**. Os downloads ficam sem mudança em `source-assets/environment/` (`ghost_subway_car.glb`, `ghost_boxcar.glb`, `ghost_tank_car.glb`, `ghost_bricks_a.jpg`, `ghost_bricks_b.jpg`, `ghost_ballast.jpg`, `ghost_ballast_ao.jpg`, `ghost_ties.jpg`), com a nota `ghostline.license.txt` (autor, página, licença, sha256 e alterações). O jogo usa as versões otimizadas de `dist/assets/environment/` (`development/models/optimize-props.mjs`, ajustes em `development/models/props.config.mjs`), cada uma com uma versão leve `-lod`.

| Arquivo | Origem | Licença |
| --- | --- | --- |
| `ghost_subway_car.glb`, `ghost_subway_car-lod.glb` | “Subway Car (R62A)”, por **Subin** ([página](https://sketchfab.com/3d-models/subway-car-r62a-eeccd33aab144e76937c1ebdbc1faa74), [Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-056/eeccd33aab144e76937c1ebdbc1faa74.glb)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `ghost_boxcar.glb`, `ghost_boxcar-lod.glb` | “Railroad Car”, por **Alana G** ([página](https://sketchfab.com/3d-models/railroad-car-ad43e7cb927c4c2ab9951bae44f5d1f4), [Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-012/ad43e7cb927c4c2ab9951bae44f5d1f4.glb)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `ghost_tank_car.glb`, `ghost_tank_car-lod.glb` | “Graffiti Railway Tank”, por **Yaroslav Dubovikov** ([página](https://sketchfab.com/3d-models/graffiti-railway-tank-dda4e35b3d0444ce837f6db3819bd2a0), [Objaverse](https://huggingface.co/datasets/allenai/objaverse/resolve/main/glbs/000-154/dda4e35b3d0444ce837f6db3819bd2a0.glb)) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| `ghost_bricks_a.webp` | [Bricks101](https://ambientcg.com/view?id=Bricks101), mapa de cor 1K, por **ambientCG** | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ghost_bricks_b.webp` | [Bricks097](https://ambientcg.com/view?id=Bricks097), mapa de cor 1K, por **ambientCG** | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ghost_railbed.webp` (brita) | [Rocks006](https://ambientcg.com/view?id=Rocks006), mapas de cor e de oclusão 1K, por **ambientCG** | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| `ghost_railbed.webp` (dormentes) | [Wood035](https://ambientcg.com/view?id=Wood035), mapa de cor 1K, por **ambientCG** | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

Alterações:
- **Vagão do metrô:** interior removido, rodas e chassi simplificados mais que a caixa, cerca de 18 mil triângulos (8 mil na versão leve), texturas de 512 px.
- **Vagão de carga:** cerca de 10 mil triângulos (2 mil na leve), 3,2 m de largura e esticado para 10,5 m de comprimento (o original é curto para a largura).
- **Vagão-tanque:** quatro letreiros de empresa da textura borrados; cerca de 14 mil triângulos (6 mil na leve).
- **Todos:** virados para +Z, escala no comprimento real (15,5, 10,5 e 12,05 m), apoiados em y = 0, texturas WebP, mapas normais tirados da versão leve, compressão Draco.
- **Tijolos:** só o mapa de cor, em WebP de 1024 px, tingido por prédio no shader.
- **Leito da ferrovia (R358):** `development/assets/make-railbed.mjs` monta `ghost_railbed.webp` (2048 × 1024 px, duas faixas de 4,1 m por 4,1 m de comprimento):
  - a brita da Rocks006, com a oclusão, numa escala de 2 m por foto;
  - dormentes recortados da madeira Wood035, escurecidos como creosoto, com sombra e brita por cima das pontas;
  - placas de apoio, pregos e o pé dos trilhos desenhados por cima, e manchas de óleo e ferrugem.
  Os trilhos em si são desenhados em 3D pelo jogo.

O elevado, os trens montados com o vagão do metrô, a estação abandonada, os prédios com janelas e lojas, as escadas de incêndio, as caixas d'água, o pátio de cargas, os trilhos, os letreiros, os anúncios e as pichações são desenhados pelo jogo (`src/world/ghostline.ts`). Brickport, Vesper Street e todos os nomes e anúncios são inventados.

## Áudio

Os sons do jogo são gravações reais baixadas por `development/assets/fetch-assets.mjs` a partir do manifesto `assets.manifest.json` e preparadas por `development/assets/prepare-assets.mjs` (corte, normalização e conversão com ffmpeg). Quase todas são **CC0 1.0** (Freesound, OpenGameArt e os packs de interface da Kenney).

O único item que exige atribuição é o loop de pneu:

- **“Car tire squeal skid loop”**, por **audible-edge (Tom Haigh)**, edição de loop enviada por **qubodup**.
- [Página original](https://opengameart.org/content/car-tire-squeal-skid-loop).
- Licença: [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/).
- Alterações: corte, normalização e conversão para WAV mono de 16 bits; no jogo, o pitch e o volume seguem o ângulo de deslizamento e a velocidade.

A lista completa (arquivo, autor, título, página, licença e duração de cada som) está em [audio-assets.md](audio-assets.md) e no bloco gerado de `dist/assets/CREDITS.txt`. A música da corrida, uma rádio de eurobeat com 30 faixas, é **original**: composta e sintetizada pelo gerador do projeto a partir de sementes (`development/audio-studio/eurobeat`, documentado em `development/audio-studio/eurobeat/README.md`), sem samples, sem letras e sem melodias de terceiros, e renderizada uma vez (`npm run music`) em `dist/assets/audio/music/*.mp3`, com o manifesto `eurobeat.json`; o jogo só toca esses arquivos. Os nomes foram inventados para o jogo e conferidos contra uma lista de títulos conhecidos. A música dos menus (R347), **RISING DREAM AGAIN**, também é original: do mesmo gerador, no estilo `select` (o clima de uma tela de seleção de personagens como eurobeat, sem melodia, letra, título ou som de outro jogo), renderizada por `npm run music -- --menu` em `dist/assets/audio/music/rising-dream-again.mp3`, com o manifesto `menu.json`. Até o R289 a rádio tocava NEON APEX, COUNTER STEER, COASTLINE RUSH e MIDNIGHT REDLINE, também compostas pelo projeto (`development/audio-studio/eurobeat/eurobeat.ts`). O rugido dos motores mistura as gravações com uma camada sintetizada. [Catálogo da rádio eurobeat](../development/audio-studio/eurobeat/README.md#as-músicas-do-jogo)

As cinco **aceleradas curtas dos menus** (`dist/assets/audio/ui/ui-rev-a…e.mp3`) são cortes de menos de um segundo das gravações CC0 de motor já creditadas (marcelweiss, cheesepuff, PritzProductions e richwise), feitos por `development/assets/make-menu-revs.mjs`, que também escreve o bloco delas em `dist/assets/CREDITS.txt` e em [audio-assets.md](audio-assets.md).

O **som de ficha caindo** da tela de título (`dist/assets/audio/ui/coin-drop.mp3`) é a gravação **“vending_machine_coin_insert.wav”**, de **Krokulator** ([Freesound #696745](https://freesound.org/people/Krokulator/sounds/696745/), **CC0 1.0**): uma moeda entrando numa máquina e caindo até o fundo. Foi cortada (1,55 s) e normalizada por `development/assets/prepare-assets.mjs`; no jogo toca um pouco mais aguda, seguida de dois bipes sintetizados de crédito.

A **voz do GO!** no verde do semáforo (`dist/assets/audio/sfx/voice-go.mp3`) é o arquivo `Male/go.ogg` do **Voiceover Pack**, de **Kenney** ([kenney.nl/assets/voiceover-pack](https://kenney.nl/assets/voiceover-pack), **CC0 1.0**). Foi normalizada e convertida por `development/assets/prepare-assets.mjs`; no jogo toca junto com o acorde sintetizado do semáforo e um eco curto feito no Web Audio. Os **efeitos de anime** das expressões dos rivais e o traço da tela VS são sintetizados pelo próprio jogo, sem gravações.

## Bibliotecas e decodificador

| Componente distribuído | Criador / projeto | Licença | Texto incluído |
| --- | --- | --- | --- |
| Three.js 0.182.0 | [Three.js authors](https://github.com/mrdoob/three.js) | MIT | [three-LICENSE.txt](../dist/assets/licenses/three-LICENSE.txt) |
| Rapier 0.21.0 (`@dimforge/rapier3d-compat`, WASM embutido) | [Dimforge](https://github.com/dimforge/rapier.js) | Apache 2.0 | [rapier-LICENSE.txt](../dist/assets/licenses/rapier-LICENSE.txt) |
| Draco decoder | [Google Draco](https://github.com/google/draco) | Apache 2.0, conforme arquivo original | [Draco-LICENSE.txt](../dist/assets/licenses/Draco-LICENSE.txt) |

A licença do Three.js foi copiada diretamente da dependência instalada. O arquivo de licença do Draco foi obtido do [upstream oficial](https://raw.githubusercontent.com/google/draco/main/LICENSE). Os comentários legais exigidos pelo bundle são preservados pelo build com esbuild.

TypeScript, esbuild e tsx são ferramentas de desenvolvimento instaladas via npm; suas licenças acompanham as dependências correspondentes. A distribuição estática contém apenas o que é necessário para executar o jogo.

## Tipografia

**Barlow e Barlow Condensed**, copyright 2017 **The Barlow Project Authors**.

- [Projeto original](https://github.com/jpt/barlow).
- Fontes de distribuição: [Barlow no Google Fonts](https://github.com/google/fonts/tree/main/ofl/barlow) e [Barlow Condensed no Google Fonts](https://github.com/google/fonts/tree/main/ofl/barlowcondensed).
- Licença: **SIL Open Font License 1.1**.
- Textos oficiais copiados para [Barlow-OFL.txt](../dist/assets/licenses/Barlow-OFL.txt) e [BarlowCondensed-OFL.txt](../dist/assets/licenses/BarlowCondensed-OFL.txt).

São 12 arquivos TTF locais, referenciados por `dist/assets/fonts/fonts.css`: cinco pesos de Barlow, cinco pesos regulares de Barlow Condensed e dois pesos em itálico de Barlow Condensed. Os arquivos tipográficos não foram modificados.

Os menus e o HUD no estilo arcade usam mais seis famílias, todas sob **SIL Open Font License 1.1**:

- **Saira Italic** (The Saira Project Authors / Omnibus-Type): títulos e números grandes; subconjunto latino em WOFF2.
- **Dela Gothic One** (artakana): legendas em japonês; subconjunto apenas com os caracteres usados no jogo, gerado com fontTools (pyftsubset).
- **DSEG7 Classic** (keshikan): mostradores de 7 segmentos do HUD e do resultado.
- **Yuji Syuku** (Kinuta Font Factory): letreiros de pincel dos menus e o selo do logotipo; subconjunto com os caracteres usados. [Fonte](https://github.com/google/fonts/tree/main/ofl/yujisyuku).
- **Shippori Mincho B1** ExtraBold (FONTDASU): títulos dos menus em mincho; subconjunto com os caracteres usados. [Fonte](https://github.com/google/fonts/tree/main/ofl/shipporiminchob1).
- **M PLUS 1p** ExtraBold (The M+ Project Authors): a gótica japonesa pesada dos menus no estilo de rodovia (R309), nos cabeçalhos, rótulos e cartões; subconjunto com os caracteres usados. [Fonte](https://github.com/google/fonts/tree/main/ofl/mplus1p).

Os textos da OFL estão em `dist/assets/licenses/` (Saira-OFL.txt, DelaGothicOne-OFL.txt, DSEG-OFL.txt, YujiSyuku-OFL.txt, ShipporiMinchoB1-OFL.txt e MPLUS1p-OFL.txt). O subconjunto é uma modificação permitida pela OFL e mantém o nome original da fonte apenas como referência de origem.

## Identidade e autoria do jogo

As mecânicas, a integração, os circuitos, a interface e o logotipo desta versão foram criados para MIDNIGHT MIAMI DRIFT (antes ROSSO COAST). O logotipo (selo 深夜, letras cromadas e a faixa DRIFT) e a cena da tela de título são originais. Os nomes e os logotipos identificam as fabricantes e os modelos representados; Ferrari, Lamborghini, McLaren, Toyota e Nissan são marcas de seus titulares. All trademarks and copyrights associated with the manufacturers, cars, models, trade names, brands and visual images depicted in this game are the property of their respective owners. Não há vínculo ou endosso dos fabricantes, dos artistas dos assets ou das empresas dos jogos de arcade citados como referência de estilo (Sega, Namco, Capcom). Os componentes de terceiros não são cobertos automaticamente por uma licença do código próprio; consulte [LICENSES.md](../LICENSES.md).

## Retratos dos rivais

Os rostos e as expressões dos rivais dos duelos (`dist/assets/faces/<id>/*.webp`) vêm das folhas de sprites fornecidas pelo dono do projeto (`source-assets/rivals`). O script `development/assets/crop-rival-sheets.py` recorta um retrato por expressão: tira o fundo, enquadra e redimensiona. Numa das folhas, o letreiro de uma loja foi apagado da porta do carro e do boné do piloto. O segundo lote (R340) trouxe mais 22 folhas do dono; na do SLOW BURN, o nome de uma preparadora real e o de uma montadora (em katakana) foram apagados do boné.

## Logotipo do jogo

O logotipo **MIDNIGHT MIAMI DRIFT** (ミッドナイト) da tela de título é arte própria do projeto, enviada pelo autor do jogo (`source-assets/ui/midnight-miami-drift-logo.png`, convertido para `dist/assets/ui/midnight-miami-drift-logo.webp`). O capacete branco com faixas rosa do retrato no cartão da licença também é arte própria do projeto, enviada pelo autor do jogo (`source-assets/ui/license-helmet.png`; o fundo solto foi limpo, recortado e convertido para `dist/assets/ui/license-helmet.webp`, 320×320, R280). Os demais menus de gabinete (`src/styles/cabinet.css`) são desenhados em CSS e SVG, sem imagens de terceiros; o estilo segue o gênero das máquinas japonesas de corrida, sem arte, logotipos, textos ou sons de nenhum jogo.

As imagens dos cartões da CIRCUIT SELECT (`dist/assets/ui/circuits/<id>.webp`, R310) são **capturas do próprio jogo**, no trecho principal de cada circuito, à noite e sem HUD, feitas pelo cenário `development/headless/scenarios/circuit-shots.mjs`. O fundo da tela de título (`dist/assets/ui/title-drift.webp`, 1920 × 1080, R341) também é uma **captura do próprio jogo**: dois carros fazendo drift numa curva do túnel da Infinita Underground Expressway, à noite, vistos de frente e sem HUD, feita pelo cenário `development/headless/scenarios/title-shot.mjs`. Desde o R342 o fundo é um **vídeo do próprio jogo** (`dist/assets/ui/title-drift.mp4` em H.264 e `title-drift.webm` em AV1, 10 s em loop): os mesmos dois carros segurando um drift lado a lado pelo túnel, vistos de frente e sem HUD, capturados com relógio virtual pelo cenário `development/headless/scenarios/title-video.mjs`. A print passou a ser o primeiro quadro do loop. O selo ROSSO COAST e a marca SERIES #1 da faixa de baixo são desenhados em CSS; a composição da tela segue o gênero, sem logotipo, nome ou marca de outro jogo ou fabricante. O estúdio da garagem giratória da seleção de carro (R311) é desenhado pelo jogo (`src/render/turntableStudio.ts`), sem imagens de terceiros.


## Frota de trânsito

| Veículo | Modelo e autor | Licença | Ajustes |
| --- | --- | --- | --- |
| Compacto de trânsito | [Low Poly Small car — scailman](https://sketchfab.com/3d-models/low-poly-small-car-ebe7c5e98a7448b5abb2eaf0cb22b766) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Pintura variável e proporções ajustadas. |
| Sedã de trânsito | [Low-Poly Sedan car — scailman](https://sketchfab.com/3d-models/low-poly-sedan-car-aeb2699532b4402e8b75ec8888b800b9) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Pintura variável e proporções ajustadas. |
| Furgão de trânsito | [Van Low Poly — AFCM](https://sketchfab.com/3d-models/van-low-poly-26fbad1f08ce454ba02ec6b0e7587303) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Piso de apresentação removido. Cor da carroceria e dos vidros adaptada. |
| Caminhão-baú de trânsito | [LCT 3000 '07 — Daniel Zhabotinsky](https://sketchfab.com/3d-models/lct-3000-07-low-poly-model-3be03b6a43aa41898c9ca806b8787052) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Orientado para a pista e preparado para pintura variável. |
| Ambulância de trânsito | [2007 Baird C-Series Ambulance — Andrew Duong](https://sketchfab.com/3d-models/2007-baird-c-series-ambulance-fcc1aed5629849e6bc6d01bd1ca3c7e6) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | Pintura original e acabamento fosco da carroceria. |
| Caminhão madeireiro de trânsito | [LCT 3000 '07 e Nature Kit — Daniel Zhabotinsky e Kenney](https://sketchfab.com/3d-models/lct-3000-07-low-poly-model-3be03b6a43aa41898c9ca806b8787052) · [Toras de Kenney](https://kenney.nl/assets/nature-kit) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) | Caminhão adaptado para plataforma aberta, com toras do Nature Kit 2.1 de Kenney (CC0 1.0), recoloridas e fixadas com fueiros metálicos. |

Os modelos do Sketchfab foram baixados pelo Objaverse 1.0. As cópias de origem e os hashes estão em `source-assets/models`.

Os seis modelos receberam pneus circulares, novos materiais e placas originais. O furgão ganhou frisos e ferragens nas portas de carga. O baú recebeu pintura independente da cabine. Os caminhões ganharam marcações refletivas e as toras receberam cintas e texturas de casca e anéis.
## Wangan West, Yokohane Down e Hanshin Osaka

Os três percursos seguem as pistas reais da Bayshore Route, da Yokohane e da Hanshin Loop Line. Os rumos horizontais foram derivados dos dados do OpenStreetMap pelo roteador Valhalla. A base adaptada é distribuída sob ODbL 1.0. As elevações, o cenário, a sinalização e as fotos são do jogo. [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) · [Base adaptada](../dist/assets/maps/wangan-alignments.json) · [Importador](../development/tracks/import-expressways.py)

As referências de direção e caráter de cada percurso são as apresentações oficiais de Maximum Tune 6RR. [Wangan Line Westbound](https://wanganmaxi-official.com/wanganmaxi6rr/en/system/course/wangan2.html) · [Yokohane Line Downward](https://wanganmaxi-official.com/wanganmaxi6rr/en/system/course/yokohane2.html) · [Hanshin Expressway Loop Line](https://wanganmaxi-official.com/wanganmaxi6rr/en/system/course/osaka.html)

## Seleção de montadoras

O mapa branco usa a camada de terras emersas 1:110m do Natural Earth, rasterizada com desfoque. [Dados originais](https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_110m_land.geojson), [domínio público](https://www.naturalearthdata.com/about/terms-of-use/).

Os emblemas abaixo são marcas de seus titulares. O Wikimedia Commons identifica os desenhos como domínio público. O jogo os apresenta em máscaras monocromáticas.

| Marca | Fonte do desenho |
| --- | --- |
| Toyota | [Toyota logo (Red).svg](https://commons.wikimedia.org/wiki/File:Toyota_logo_(Red).svg) |
| Mazda | [Mazda logo 2024 (vertical).svg](https://commons.wikimedia.org/wiki/File:Mazda_logo_2024_(vertical).svg) |
| Nissan | [Nissan 2020 logo.svg](https://commons.wikimedia.org/wiki/File:Nissan_2020_logo.svg) |
| Honda | [Honda auto logo.svg](https://commons.wikimedia.org/wiki/File:Honda_auto_logo.svg) |
| Mitsubishi | [Mitsubishi logo.svg](https://commons.wikimedia.org/wiki/File:Mitsubishi_logo.svg) |
| BMW | [BMW logo (white).svg](https://commons.wikimedia.org/wiki/File:BMW_logo_(white).svg) |
| Porsche | [Porsche Wordmark Logo Black.svg](https://commons.wikimedia.org/wiki/File:Porsche_Wordmark_Logo_Black.svg) |
| Fiat | [FIAT logo (2020).svg](https://commons.wikimedia.org/wiki/File:FIAT_logo_(2020).svg) |
| Chrysler | [Chrysler logo alt.svg](https://commons.wikimedia.org/wiki/File:Chrysler_logo_alt.svg) |
| Dodge | [Dodge Logo 2010.svg](https://commons.wikimedia.org/wiki/File:Dodge_Logo_2010.svg) |
| Volkswagen | [Volkswagen logo 2019.svg](https://commons.wikimedia.org/wiki/File:Volkswagen_logo_2019.svg) |
| Subaru | [Subaru Logo 2024.svg](https://commons.wikimedia.org/wiki/File:Subaru_Logo_2024.svg) |
