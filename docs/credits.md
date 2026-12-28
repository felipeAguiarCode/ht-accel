# Créditos e origem dos recursos

O jogo gera por código o que aparece e o que toca numa corrida. De terceiros, leva só bibliotecas e fontes de letra. Licenças: [LICENSES.md](../LICENSES.md).

## Carros

Os doze carros vêm da garagem procedural e dos pacotes fornecidos pelo mantenedor do projeto: geradores Three.js com geometria, materiais, rodas, animações e som próprios. As fábricas ficam em `source-assets/procedural-cars`. O jogo acrescenta o carregamento sob demanda, os efeitos e o acerto de corrida. [Origem e revisão](../source-assets/procedural-cars/SOURCE.md)

## Pistas, cenários e céu

Pista, relevo, rochas, árvores, água, lava, gelo, prédios, placas e céu são gerados pelo jogo (`src/procedural/`, `src/world/`, `src/render/`). Não há modelo, textura nem foto de terceiros.

## Som e música

- **Motores:** sintetizados pelos programas de som que vieram com cada carro e guardados em trechos curtos (`dist/assets/audio/engine/procedural/`, feitos por `npm run engines`).
- **Efeitos, menus, voz do GO! e vinhetas do resultado:** sintetizados durante o jogo (`src/audio/synth/effects.ts` e `songs.ts`).
- **Músicas:** Iron Boost e Redline Riot nas corridas e Night Garage nos menus. São originais, escritas em notas (`src/audio/synth/songs.ts`) e tocadas por instrumentos sintetizados. [Como funciona](../.docs/technical/runtime-synthesis.md)

## Imagens

- **Menus e carregamento:** capturas do próprio jogo, feitas pelos cenários `circuit-shots`, `loading-photos`, `mode-shots`, `arcade-photos` e `title-video` de `development/headless/scenarios/`.
- **Logotipo:** enviado pelo autor do jogo (`source-assets/ui/acceleracers-logo.png`).
- **Marcas:** Hot Wheels e AcceleRacers são marcas da Mattel. As marcas e os nomes dos carros pertencem aos respectivos titulares. Este é um projeto independente de fãs.

## Bibliotecas

| Componente | Criador | Licença | Texto incluído |
| --- | --- | --- | --- |
| Three.js 0.182.0 | [Three.js authors](https://github.com/mrdoob/three.js) | MIT | [three-LICENSE.txt](../dist/assets/licenses/three-LICENSE.txt) |
| Rapier 0.21.0 (`@dimforge/rapier3d-compat`, WASM embutido) | [Dimforge](https://github.com/dimforge/rapier.js) | Apache 2.0 | [rapier-LICENSE.txt](../dist/assets/licenses/rapier-LICENSE.txt) |

TypeScript, esbuild e tsx são ferramentas de desenvolvimento instaladas por npm e não acompanham o jogo.

## Tipografia

Todas sob **SIL Open Font License 1.1**, com os textos em `dist/assets/licenses/`.

- **Barlow** e **Barlow Condensed** (The Barlow Project Authors): 12 arquivos TTF sem alterações. [Projeto](https://github.com/jpt/barlow)
- **Saira Italic** (The Saira Project Authors / Omnibus-Type): títulos e números; subconjunto latino em WOFF2.
- **Dela Gothic One** (artakana): legendas em japonês; subconjunto com os caracteres usados.
- **M PLUS 1p** ExtraBold (The M+ Project Authors): a gótica japonesa dos menus; subconjunto com os caracteres usados.
- **Yuji Syuku** (Kinuta Font Factory): letras de pincel dos efeitos de tela; subconjunto com os caracteres usados.
- **DSEG7 Classic** (keshikan): mostradores de sete segmentos.

Os subconjuntos são feitos por `development/assets/prepare-fonts.mjs`.
