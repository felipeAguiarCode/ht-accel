# Rivited • Taro Kitano

Abra **dist/rivited.html** em um navegador com WebGL 2. O arquivo contém as três versões, os controles, o gerador de som e os dois ambientes. Funciona offline sem servidor ou instalação. Quando WebGL 2 está indisponível, o visualizador oferece uma galeria com seis vistas por versão.

## Um passeio pelo Rivited

Use **2** para posicionar o carro de perfil e **S** para comparar as pinturas no mesmo ângulo. Na vista **3**, observe como mudam os suportes da asa e a traseira. A tecla **I** retira ou reinstala os acessórios de competição nas duas variantes. Escolha **0** e segure **A** para acompanhar o conta-giros, a carga do motor e as luzes de troca de marcha.

| Versão | Acabamento e componentes |
| --- | --- |
| Normal • Metal Maniacs | Releitura do carro de Taro Kitano. Dourado com chamas pretas, rodas CM6 de seis raios com cubos vermelhos e asa na cor da carroceria. Há seis cores de base à escolha. |
| Inferno • Arrancada | Versão autoral em vermelho metálico, chamas laranja, pneus lisos, rodas com aros aparafusados, defletor de carbono, asa alongada e paraquedas de frenagem recolhido. |
| Glacier • Rali | Versão autoral branca com montanhas em dois tons de azul, número 04, rodas de 15 raios, quatro faróis auxiliares, asa dupla, para-barros e gancho de reboque. |

A geometria foi construída por código para esta interpretação do Rivited. As dimensões, a configuração interna do V8 biturbo e os mecanismos são ilustrativos. O carro fica parado. O navegador sintetiza o áudio do motor e da buzina e atualiza os instrumentos em tempo real.

## Câmeras e controles

Arraste para girar, use a roda do mouse ou faça o gesto de pinça para aproximar. Com o botão direito, arraste para deslocar a câmera. Escolha **Estúdio** para examinar os acabamentos ou **Serra** para testar a iluminação.

| Atalho | Função |
| --- | --- |
| S | Alternar as três versões |
| C e Y | Voltar à Normal ou escolher a Glacier |
| 1 a 4 | Três quartos dianteiro, perfil, traseira e vista superior |
| 5 e 8 | Ver a cabine pela porta ou observar os bancos |
| T e 0 | Sentar ao volante ou aproximar o painel |
| 6 e 7 | Inspecionar o V8 ou os painéis do teto |
| 9 e J | Centralizar a frente ou aproximar o aerofólio |
| X | Entrar ou sair do modo de exposição |
| D e O | Abrir as portas ou retirar a parte central do capô |
| K e Z | Remover os dois painéis de vidro do teto ou inclinar a asa |
| W e I | Trocar as rodas ou alternar os acessórios da Inferno e da Glacier |
| V | Mostrar ou ocultar os vidros |
| Q e E | Virar as rodas para a esquerda ou a direita. Repita para centralizar |
| A e N | Segurar para acelerar ou pressionar para buzinar |
| U, L e H | Acender as luzes de posição, os faróis baixos e os altos |
| B | Manter as luzes de freio acesas enquanto a tecla estiver pressionada |
| Setas, + e − | Movimentar a câmera e ajustar o zoom |
| M, F e R | Ocultar os controles, alternar a tela cheia ou restaurar a pose |
| P e G | Salvar a imagem atual em PNG ou exportar um GLB com as peças visíveis |

A câmera **6** retira o capô para revelar o motor. A **7** reinstala o teto para a vista de cima. Para manter as peças removidas em um arquivo, escolha primeiro a câmera, configure as peças e pressione **G**.

## Modelos 3D

O pacote **rivited-modelos.zip** tem uma pasta `dist/` com três GLBs fechados e três em exposição. A pose de exposição abre as portas, remove o capô e os dois painéis do teto e inclina a asa. Cada arquivo é uma malha composta por peças hierárquicas com materiais e texturas incorporados. As poses são estáticas. Use o visualizador HTML para os controles interativos e o áudio.

| Nó do GLB | Uso |
| --- | --- |
| Door_L e Door_R | Girar as portas em Y em torno das dobradiças |
| Bonnet e T-tops | Selecionar os painéis removíveis da configuração fechada |
| Wing | Ajustar a asa em Z |
| Hub_FL e Hub_FR | Virar as rodas dianteiras com pinças e discos |
| Wheel_FL, Wheel_FR, Wheel_RL e Wheel_RR | Girar os conjuntos de pneu e roda independentemente das pinças |

## Compilação

Na raiz do projeto, com Node.js e npm instalados, execute os comandos abaixo. A instalação das dependências exige acesso ao registro npm ou cache local.

```sh
npm ci
npm run check
npm run build
npm test
```

O build inclui os 18 arquivos de `posters/` no HTML. Para executar os testes dos seis GLBs, extraia **rivited-modelos.zip** na raiz do projeto, mantendo a pasta `dist/`, e rode `npm test` novamente. Esses testes verificam a estrutura binária, as texturas, as rodas, os materiais de cada versão, o contato dos pneus com o piso e as articulações.

## Integração em outra cena Three.js

A montagem usa o Canvas 2D do navegador para criar os grafismos, o padrão de fibra de carbono e os instrumentos. Use uma cena iluminada com mapa de ambiente para obter reflexos na pintura e no metal.

```ts
import type { Scene } from 'three'
import { buildRivited, type Style } from './src/car'

export function addRivited(scene: Scene, edition: Style = 'plain') {
  const model = buildRivited()
  model.setPaint(0xebaa21, 0.47, edition)
  model.setWheels(edition)
  model.setKit(true)
  scene.add(model.car)
  return model
}
```

Escolha `plain`, `inferno` ou `glacier`. A versão normal aceita uma cor hexadecimal e um valor de metalicidade. As outras duas têm pinturas definidas no código. Use `setWheels` para trocar apenas as rodas. A frente aponta para −X, o piso fica em Y = 0 e as unidades representam metros. A função `steer` recebe um valor entre −1 e 1. Os métodos `openDoors` e `raiseSpoiler` recebem valores entre 0 e 1. Use `setHood(false)` e `setRoof(false)` para remover os painéis.

## Organização do código

- `src/main.ts` configura o visualizador, os atalhos, as câmeras e as exportações. `src/car.ts` monta o carro e agrupa peças fixas por material.
- `src/profile.ts`, `src/geometry.ts` e `src/surfaces.ts` definem seções, curvas e superfícies. `src/body.ts`, `src/canopy.ts` e `src/hood.ts` formam a carroceria, os vidros, as portas e o capô.
- `src/graphics.ts` desenha os três grafismos sobre os painéis laterais. `src/nose.ts` e `src/tail.ts` montam a frente, a traseira, as luzes e os kits. `src/wheels.ts` gera as rodas, os pneus e os freios.
- `src/power.ts` cria o V8. `src/cabin.ts` e `src/display.ts` constroem o interior e os mostradores. `src/rev.ts` sintetiza o áudio.
- `src/light.ts`, `src/road.ts` e `src/occlusion.ts` cuidam dos ambientes, das luzes e da oclusão calculada nos vértices.

## Estúdio no Blender

Para renderizar os três carros no Cycles, extraia os GLBs em `dist/` e rode na raiz do projeto com Blender 4.3. Os argumentos após `--` selecionam a versão, a largura e o número de amostras por pixel.

```sh
blender -b -P render/studio.py -- normal 1440 28
blender -b -P render/studio.py -- inferno 1440 28
blender -b -P render/studio.py -- glacier 1440 28
```

As imagens ficam em `render/`. A iluminação do estúdio é independente da usada pelo Three.js. As três imagens de estúdio entregues passaram também por redução de ruído com Open Image Denoise.
