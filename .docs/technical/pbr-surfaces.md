# PBR na pista e no cenário

> **Área:** GPU do quadro · **Pedido:** R416 · **Código:** `src/render/pbr.ts`, `src/procedural/orangeTrack/surface.ts`, `src/procedural/kingdoms/rock.ts`, `src/render/subsurface.ts`

## O problema

- Os carros já eram PBR, mas a pista e o cenário passavam pelo cel-shading, que joga fora a rugosidade, o metal e o reflexo do céu. O plástico, a rocha e o aço respondiam à luz do mesmo jeito, em três tons.
- Trocar o material por um PBR comum não basta: a luz da cena foi acertada para o cel-shading, e o sol também está dentro do panorama HDRI. O brilho dele contava duas vezes e queimava trechos da pista.

## A técnica

`applySurfaces` clona o material de origem (`MeshStandardMaterial`) com a rugosidade e o metal com que ele foi criado, e a luz passa a ser a de Cook-Torrance do three.js:

| Parte | O que faz |
| --- | --- |
| Lâmpadas (`SURFACE_LIGHT.x`) | Ganho do sol e das luminárias, só nessas superfícies. Os carros usam as mesmas lâmpadas e não leem o valor |
| Céu (`y`, `z`, `w`) | Peso da luz do céu, da luz difusa do HDRI e do reflexo dele |
| Brilho (`SURFACE_GLOSS`) | Só parte do brilho de cada lâmpada entra, com teto suave, porque o HDRI já tem o sol |

- **Relevo calculado, não medido.** Rocha e pista devolvem a inclinação da própria altura (`stoneSlope`, `deckSlope`), derivada na conta do ruído. A primeira versão media a altura entre pixels com `dFdx` e deixava linhas pontilhadas nas trincas e na dobra da parede.
- **Uma escala só para o ruído.** Uma escala que muda com a inclinação da face, multiplicada por coordenadas de milhares de metros, vira listra fina longe da origem.
- **Rugosidade própria.** No plástico, a faixa por onde os carros passam é mais fosca que o resto (`PLASTIC`). Na rocha, alguns veios brilham mais que o resto.

## Como está no jogo

- **`stonework(material)`** dá a mesma pedra a uma rocha que não tem luz de lava: ilhas da Forja Solar e o vulcão. Sem trincas, que em rocha redonda pareciam linhas desenhadas.
- **O que ficou de fora:** as copas das árvores e as nuvens são figuras pintadas, sem luz da cena. Um carro que viesse de arquivo GLB ainda usaria o cel-shading (`toon.ts`); hoje nenhum vem.
- **O contorno de tinta** continua.
- **Sombras sem serrilha.** O three.js r182 aposentou o tipo `PCFSoftShadowMap` e, com ele, cria o mapa de sombra sem filtro. Com `PCFShadowMap` a borda voltou a ser macia.

## Números

Tempo de GPU por quadro numa RTX 3060, com PBR e luz volumétrica juntos. Cada valor é o décimo mais rápido de 100 a 140 quadros, porque outro programa usava a placa durante as medições:

| Trecho (2400 × 1350 desenhados) | Antes | Depois |
| --- | --- | --- |
| Forja Solar, 12% da pista | 3,7 ms | 5,0 ms |
| Forja Solar, 50% | 3,0 ms | 4,9 ms |
| Reino da Selva, 50% | 4,4 ms | 6,0 a 6,1 ms |
| Reino do Gelo, 50% | 5,7 a 5,9 ms | 5,7 a 7,1 ms |

- Do acréscimo, 0,9 ms é da [luz volumétrica](volumetric-light.md). O resto é dos materiais e do filtro da sombra.
- O tempo de CPU ficou igual, dentro do ruído.
- **No Reino do Gelo a mediana engana:** o cronômetro da placa foi de 6,1 para 12 a 14 ms. O quadro inteiro, desenhado e lido de volta, ficou em 16,6 e 16,9 ms. O cronômetro conta também o tempo em que a placa atende outros programas.

## Como conferir

- `tests/r416-pbr-volumetric.test.ts`.
- `node development/headless/run.mjs light-shots --serve --mute --circuits=forja-solar` fotografa sempre as mesmas vistas. Com `--set="surface.x=1.4"` experimenta valores sem refazer o build.
