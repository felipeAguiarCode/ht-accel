# Créditos e origem dos recursos

Esta página registra a origem, as licenças e as alterações dos recursos distribuídos com o jogo.

## Garagem procedural

Os carros jogáveis e dos rivais vêm da garagem procedural e dos lotes fornecidos pelo mantenedor do projeto. As fábricas e os recursos usados ficam em `source-assets/procedural-cars`, com geometria, materiais, rodas e animações originais. O Rosso acrescenta o carregamento sob demanda, os efeitos e o acerto de corrida. [Garagem de origem](https://github.com/felipeAguiarCode/asset-cars/tree/e4f4315abe49704adc812d2bc8615c2c211c5a74) · [Créditos por carro](../dist/assets/vehicle-credits.json)

## Cenário 3D

### Modelos de cenário em uso

Casas, fachadas, prédios, árvores, folhagem e rochas são gerados pelo jogo. Os IDs antigos continuam disponíveis para posicionamento no Studio. [Geradores e uso nos circuitos](environment-assets.md)

| Arquivo | Autor e origem | Licença |
| --- | --- | --- |
| `touge_dock.glb` | “Dock Long”, por **Quaternius** ([Poly Pizza](https://poly.pizza/m/bN9Oz3niNm)) | CC0 1.0 |
| `touge_boat.glb` | “Boat”, por **Quaternius** ([Poly Pizza](https://poly.pizza/m/5UEl54KsuC)) | CC0 1.0 |
| `touge_pole.glb` | “Telephone pole”, por **Poly by Google** ([Poly Pizza](https://poly.pizza/m/4Lp7FdQqR6i)) | CC BY 3.0 |
| `touge_lantern.glb` | “Japanese Stone Lamp”, por **Flopsi** ([Poly Pizza](https://poly.pizza/m/5gZfOZIW92k)) | CC BY 3.0 |
| `touge_vending.glb` | “Low poly vending machine”, por **Anastasiia Ku** ([Poly Pizza](https://poly.pizza/m/aZcNr5-opYI)) | CC BY 3.0 |

As fontes e as notas de licença ficam em `source-assets/environment/` e `dist/assets/licenses/`. [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) · [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)

### Céu

O jogo gera nuvens, névoa e luz solar por código em todas as pistas.

## Áudio

Os sons do jogo são gravações reais baixadas por `development/assets/fetch-assets.mjs` a partir do manifesto `assets.manifest.json` e preparadas por `development/assets/prepare-assets.mjs` (corte, normalização e conversão com ffmpeg). Quase todas são **CC0 1.0** (Freesound, OpenGameArt e os packs de interface da Kenney).

O único item que exige atribuição é o loop de pneu:

- **“Car tire squeal skid loop”**, por **audible-edge (Tom Haigh)**, edição de loop enviada por **qubodup**.
- [Página original](https://opengameart.org/content/car-tire-squeal-skid-loop).
- Licença: [Creative Commons Attribution 3.0](https://creativecommons.org/licenses/by/3.0/).
- Alterações: corte, normalização e conversão para WAV mono de 16 bits; no jogo, o pitch e o volume seguem o ângulo de deslizamento e a velocidade.

A lista completa (arquivo, autor, título, página, licença e duração de cada som) está em [audio-assets.md](audio-assets.md) e no bloco gerado de `dist/assets/CREDITS.txt`. As músicas dos menus e das corridas são **Lost Souls**, de Portrayal ([página](https://commons.wikimedia.org/wiki/File:Portrayal_-_01_-_Lost_Souls.ogg), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)), e **Gazapo**, de Belafonte Sensacional ([página](https://commons.wikimedia.org/wiki/File:Gazapo_-_Belafonte_Sensacional_(song).ogg), [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/)). O gerador de eurobeat do projeto continua em `development/audio-studio/eurobeat`, mas nenhuma música dele vai no jogo desde o R423. O rugido dos motores mistura as gravações com uma camada sintetizada.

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

O logotipo da tela de título foi enviado pelo autor do jogo (`source-assets/ui/acceleracers-logo.png`, convertido para `dist/assets/ui/acceleracers-logo.webp`). Hot Wheels e AcceleRacers são marcas da Mattel. O capacete branco com faixas rosa do retrato no cartão da licença também é arte própria do projeto, enviada pelo autor do jogo (`source-assets/ui/license-helmet.png`; o fundo solto foi limpo, recortado e convertido para `dist/assets/ui/license-helmet.webp`, 320×320, R280). Os demais menus de gabinete (`src/styles/cabinet.css`) são desenhados em CSS e SVG, sem imagens de terceiros; o estilo segue o gênero das máquinas japonesas de corrida, sem arte, logotipos, textos ou sons de nenhum jogo.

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
