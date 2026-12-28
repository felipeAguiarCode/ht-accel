# Deora II

Abra **dist/deora-ii.html** no navegador para explorar o carro em 3D. O modelo é montado em tempo de execução por código TypeScript e Three.js. O HTML já contém o programa, os materiais, os grafismos e os ambientes. Funciona offline, sem instalação ou servidor. Navegadores sem WebGL 2 podem exibir uma galeria de seis ângulos por versão.

## Comece pelo perfil

Pressione **2** para ver a lateral e **S** para alternar as versões no mesmo enquadramento. Com **W**, troque apenas as rodas. Escolha **7** para ver as duas pranchas e **K** para retirá-las do suporte. A tecla **X** abre a frente da cabine e ergue a cobertura da caçamba para exposição.

| Versão | Carroceria e acabamento | Rodas e pranchas |
| --- | --- | --- |
| Normal · Azul Pacífico | Azul metálico com ondas em tons de ciano. Seis cores de base no rodapé | Oito raios cromados e pranchas com chamas, emblema Highway 35 e duas quilhas |
| Teku | Branco, teto azul, faixas laranja e defletor dianteiro | Raios duplos brancos com borda laranja e pranchas gráficas com três quilhas |
| Sunset | Laranja metálico, teto marfim, frisos cromados e caçamba com acabamento em teca | Rodas de cinco aberturas com filete claro nos pneus e pranchas de madeira com quilha turquesa |

A carroceria é uma interpretação do Deora II em tamanho real. A Teku reinterpreta a pintura de corrida e a Sunset foi criada para este projeto. As soluções de abertura, a montagem do V8 e as proporções internas são ilustrativas. O motor e a buzina são sintetizados no navegador.

## Controles

Arraste para girar, use a roda do mouse ou a pinça com dois dedos para aproximar e arraste com o botão direito para deslocar o enquadramento. Selecione **Estúdio** ou **Serra** para comparar os materiais em dois ambientes.

| Comando | Ação |
| --- | --- |
| S · C · Y | Alternar as versões, voltar à Normal ou selecionar Sunset |
| 1 · 2 · 3 · 4 | Três quartos dianteiro, perfil, traseira e topo |
| 5 · 8 | Cabine aberta e detalhe dos bancos |
| T · 0 | Posição do piloto e detalhe do painel |
| 6 · 7 | Vista superior do V8 e das pranchas |
| 9 · J | Frente centralizada e detalhe do arco traseiro |
| X | Abrir e fechar o carro para exposição |
| D · O | Levantar a frente da cabine e a cobertura da caçamba |
| K · Z | Retirar ou recolocar as pranchas e levantar ou recolher o arco traseiro |
| I | Alternar o defletor dianteiro da Teku ou os cromados da Sunset |
| W · V | Trocar as rodas e alternar a visibilidade dos vidros |
| Q · E | Virar a direção à esquerda ou à direita. Repita para centralizar |
| A · N | Manter A pressionado para acelerar o V8 e pressionar N para buzinar |
| U · L · H · B | Luzes de posição, faróis baixos, altos e luzes de freio enquanto pressiona B |
| Setas · + · − | Mover a câmera e controlar o zoom |
| M · F · R | Ocultar os controles, alternar a tela cheia e restaurar a pose inicial |
| P · G | Baixar uma foto PNG e exportar a montagem atual em GLB |

O carro permanece parado enquanto o conta-giros e o som acompanham o acelerador. Na vista **6**, a câmera oculta temporariamente a cobertura e o arco para dar uma visão desimpedida do V8. Essas peças continuam na exportação. Para remover as pranchas de um GLB, pressione **K** antes de usar **G**.

## Compilar e testar

Execute na raiz do projeto com Node.js e npm instalados.

```sh
npm ci
npm run check
npm run build
npm test
```

O build reúne o código, os estilos, o Three.js e as 18 prévias de `posters/` no HTML de `dist/`. Para testar também os seis GLBs, extraia **deora-ii-modelos.zip** na raiz do projeto, mantendo a pasta `dist/`, e repita `npm test`. Os testes de modelos conferem os materiais, as texturas, os pneus, as dobradiças e os suportes das pranchas.

## Usar em outra cena Three.js

O exemplo pressupõe que a cena do navegador tenha iluminação e mapa de ambiente. As inscrições, as texturas e as faces dos instrumentos usam Canvas 2D.

```ts
import type { Scene } from 'three'
import { buildDeora, type Style } from './src/car'

export function addDeora(scene: Scene, edition: Style = 'plain') {
  const model = buildDeora()
  model.setPaint(0x243eae, 0.68, edition)
  model.setWheels(edition)
  model.setBoards(true)
  scene.add(model.car)
  return model
}
```

Escolha `'plain'`, `'teku'` ou `'sunset'`. A versão normal aceita a cor e a metalicidade fornecidas a `setPaint`. As duas variantes têm acabamentos próprios. `setWheels` permite misturar as rodas das três versões.

As coordenadas são expressas em metros. A frente aponta para −X e o piso está em Y = 0. `steer` recebe um valor de −1 a 1. Os métodos `openCockpit`, `raiseSpoiler` e `openEngine` recebem valores de 0 a 1. Para a pose de exposição, levante o arco com `raiseSpoiler(1)` antes de levantar a caçamba com `openEngine(1)`.

### Organização dos módulos

- `src/car.ts` monta o carro e combina as malhas fixas por material. `src/main.ts` implementa as câmeras, os gestos e as exportações.
- `src/geometry.ts`, `src/surfaces.ts` e `src/profile.ts` definem as curvas, superfícies e dobradiças. `src/body.ts` modela a cabine, os vidros, os para-lamas, as laterais e o arco.
- `src/front.ts` e `src/tail.ts` detalham a iluminação, as grades, os acabamentos e os quatro escapes. `src/graphics.ts` desenha as pinturas laterais.
- `src/deck.ts` monta a cobertura da caçamba, a admissão cromada e as três duplas de pranchas. `src/wheels.ts` separa rodas, pneus, freios e cubos direcionais.
- `src/cabin.ts` e `src/display.ts` constroem o interior e atualizam os instrumentos. `src/power.ts` monta o V8 e `src/rev.ts` sintetiza o áudio.
- `src/light.ts`, `src/road.ts` e `src/occlusion.ts` tratam da iluminação, dos ambientes e da oclusão calculada nos vértices.

## Modelos e estúdio

Cada GLB é uma pose estática com texturas incorporadas. O sufixo `-exposicao` indica a configuração aberta. Os nós `Canopy`, `Tonneau`, `Hoop` e `Surfboards` preservam a hierarquia para edição. A interatividade e a síntese de áudio pertencem ao HTML.

Para renderizar no Blender 4.3 com Cycles, deixe os GLBs em `dist/` e execute os comandos abaixo. Os parâmetros após `--` selecionam versão, largura e amostras por pixel.

```sh
blender -b -P render/studio.py -- normal 1440 24
blender -b -P render/studio.py -- teku 1440 24
blender -b -P render/studio.py -- sunset 1440 24
```

As imagens ficam em `render/`. As três fotos de estúdio entregues receberam também redução de ruído com Open Image Denoise. A iluminação e os reflexos do Blender diferem dos ambientes em tempo real do navegador.
