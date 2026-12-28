# Luz por dentro do plástico, do gelo e da neve

> **Área:** GPU do quadro · **Pedido:** R405 · **Código:** `src/render/subsurface.ts`, `src/render/pbr.ts`, `src/procedural/orangeTrack/surface.ts`, `src/procedural/vegetation.ts`

## O problema

- A luz para na superfície: a parede da pista vista contra o sol ficava escura, e a borda da sombra passava direto de laranja para cinza.
- O espalhamento de verdade (subsurface scattering) borra a luz numa textura à parte ou usa um passe por material. Aqui o quadro já tem o contorno de tinta, o brilho e o bloom, e a pista cobre metade da tela.

## A técnica

O shader do three.js calcula a luz de cada lâmpada numa função (`RE_Direct`). O espalhamento embrulha essa função e soma quatro termos, sem textura nem passe novo:

| Termo | O que se vê |
| --- | --- |
| Através | A parede acende na própria cor quando o sol está atrás dela |
| Em volta | A luz passa um pouco da linha entre o lado claro e o escuro |
| Borda da sombra | Uma faixa quente e saturada onde a sombra do sol é parcial |
| Vazamento | Um resto de luz dentro da sombra do sol, perto dela |

- **A cor vem do material.** A luz que atravessa mantém o canal mais forte: laranja vira laranja profundo, azul continua azul.
- **Segue as lâmpadas da cena.** A luz já chega descontada da sombra. Numa sombra fechada sobra só o vazamento, que é proporcional ao sol.
- **A borda da sombra** aproveita o filtro da sombra que já existe: onde a luz está entre 0 e 1, é borda.

## Como está no jogo

| Acabamento | Onde |
| --- | --- |
| `plastic` | Pista, paredes e peças de todos os circuitos |
| `ice` | Cascatas e pontes de gelo do Reino do Gelo |
| `snow` | Chão e paredões do Reino do Gelo e o pico nevado do Reino das Nuvens |

- `translucent(material, 'plastic')` marca o material. `applySubsurface` junta o efeito ao material PBR que o desenha (R416; antes, à versão toon).
- **Na pista**, os traços de luz da parede vazam para o plástico em volta, e a parede é mais fina que o chão (`subsurfaceThin` em `surface.ts`).
- **Nas folhas** o efeito fica em `vegetation.ts`, porque elas não recebem a luz da cena: contra o sol a copa acende em verde-amarelo, mais perto do topo.

## Números

O custo foi medido junto com o do céu, da cor e do bloom: de 0 a 1,3 ms por quadro no total. A tabela está em [Céu HDRI pintado por shader](procedural-hdri-sky.md#números).

## Como verificar

- Pista contra o sol: `node development/headless/run.mjs circuit-shots --serve --circuits=forja-solar --try=0.05,0.24 --write=false`.
- Em OPTIONS o efeito não tem chave: ele faz parte do material em todas as qualidades.

## Limites

- A espessura é uma estimativa por material, não uma medida da peça.
- A borda da sombra só existe para o sol. As outras lâmpadas não têm sombra suave.
