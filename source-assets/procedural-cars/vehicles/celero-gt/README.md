# Celero GT em Three.js

Abra **dist/celero-gt.html** em um navegador com WebGL 2. O arquivo contém o código, as texturas geradas em tempo de execução e as prévias. Pode ser copiado sozinho e aberto sem internet. Se o navegador bloquear a aceleração gráfica, ficam disponíveis seis fotografias de cada uma das três configurações.

O modelo é uma interpretação independente da miniatura Hot Wheels Celero GT. A equipe Teku de AcceleRacers inspirou a segunda pintura. O interior, a mecânica, as portas diédricas, o som e o mecanismo da asa são escolhas deste projeto. As medidas são aproximações em escala de automóvel.

## Versões

| Edição | Referência visual | Principais diferenças |
| --- | --- | --- |
| Normal | [HW Exotics 2023 em vermelho-cereja](https://warmwheels.com/hw/celero-gt/matte-cherry-red-2023-e10sp) | Acabamento acetinado, dez pares de raios, asa de grafite com rebaixo central, cintos vermelhos |
| Teku nº 01 | Pintura criada para esta coleção | Branco com faixas azuis e laranja, luzes nos aros, cinco raios duplos, defletores dianteiros e asa dupla |
| Apex nº 9 | [Celero GT Super Treasure Hunt de 2024](https://www.hwtreasure.com/2024-super/celero-gt/) | Violeta metálico, faixas brancas e rosa, turbinas dianteiras brancas, rodas traseiras pretas e asa magenta |

As faixas, os emblemas e os números são desenhados com Canvas 2D. Os dois lados têm orientações de leitura próprias. Cada edição tem cores internas e resposta de aceleração próprias.

## Controles

Arraste para girar. Use a roda do mouse ou a pinça para aproximar. Arraste com Shift ou com o botão direito para deslocar o foco. Clique duas vezes no carro para voltar ao enquadramento inicial.

| Tecla | Ação |
| --- | --- |
| 1, 2, 3, 4 | Frente em três quartos, perfil, traseira e topo |
| 5, 6 | Cabine e motor aberto |
| T, 0, 8 | Olhar do piloto, detalhes do painel e bancos |
| 7, J | Escapamento e asa traseira |
| 9, Q | Alinhar a frente ou a traseira com a câmera |
| S, C, Y | Alternar entre as edições, selecionar a normal ou selecionar a Apex |
| W, I | Trocar o conjunto de rodas ou alternar os grafismos e acessórios |
| D, O, V, Z | Abrir portas, levantar a tampa do motor, baixar vidros e elevar a asa |
| X | Alternar o modo de exposição |
| L, H, U, B | Faróis baixos, altos, luzes de posição e freio enquanto B estiver pressionado |
| A, N, K | Segurar para acelerar, buzinar ou simular o aquecimento das ponteiras |
| [ e ] | Virar as rodas e o volante. A tecla de barra invertida centraliza |
| Setas, + e - | Orbitar e aproximar ou afastar |
| R | Fechar o carro, alinhar a direção, apagar as luzes e voltar à vista inicial |
| P, G | Salvar a vista atual em PNG ou exportar a configuração atual em GLB |
| M, Esc, F | Ocultar ou restaurar a interface, exibir os controles e alternar a tela cheia |

Para ouvir o motor, abra o painel com **0** e segure **A**. O limitador fica a 8.400 rpm. O áudio é sintetizado com Web Audio a partir das ordens de ignição do V12. A pasta **audio/** também inclui uma amostra de cinco segundos de cada versão em WAV estéreo de 48 kHz.

## Integração

As unidades do modelo são metros. Y aponta para cima, a frente está em −X e o lado esquerdo do piloto em +Z. O ponto de origem fica no solo, entre os eixos. Os centros das rodas têm coordenadas X de −1,364 e +1,363. A distância entre eixos é de 2,727 m. A carroceria ocupa aproximadamente 4,60 × 2,05 × 1,10 m com os elementos fechados.

Os seis arquivos do pacote de modelos usam glTF 2.0 binário. Extraia o pacote na raiz deste projeto para colocar os arquivos em **dist/**. Cada pintura tem uma pose fechada e outra com o sufixo **-exposicao**, que mantém as portas e a tampa do motor abertas e a asa elevada. As rodas, os pivôs e os materiais estão presentes no GLB. O som, o piso refletivo, as câmeras e os controles pertencem ao visualizador. A imagem do painel no GLB registra a leitura no momento da exportação.

Para carregar somente o carro em outra cena, use o carregador do Three.js.

```ts
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
const { scene: celero } = await loader.loadAsync('/dist/celero-gt-teku.glb')
scene.add(celero)
```

Use uma cena com iluminação de ambiente para apreciar a pintura metálica. Para controlar as peças em tempo real em um projeto TypeScript com DOM, copie os arquivos de **src/** e importe o construtor.

```ts
import { buildCeleroGT } from './src/car'
import { COLORS } from './src/livery'

const model = buildCeleroGT()
scene.add(model.car)
model.setPaint(COLORS.teku, 0.136, 'teku')
model.setWheels('teku')
model.openCell(1)
model.setHood(false) // O argumento indica se a tampa está fechada.
model.raiseSpoiler(1)
model.lights(true)
model.setRPM(4800, 0.5)
```

### Organização do código

| Arquivo em src/ | Função |
| --- | --- |
| shape.ts | Seções longitudinais, arcos das rodas, para-lamas, largura dos vidros e altura do teto |
| geometry.ts e surfaces.ts | Malhas paramétricas, materiais, tubos, articulações e emblemas |
| body.ts, cell.ts, wing.ts e optics.ts | Carroceria, portas, vidros, asa, aerodinâmica e iluminação do carro |
| livery.ts | Paleta, grafismos vetoriais e projeção de coordenadas UV |
| cabin.ts, engine.ts e wheels.ts | Interior, telemetria, V12, escapamento, freios e rodas |
| car.ts e occlusion.ts | Montagem, agrupamento de peças rígidas e oclusão ambiente por vértice |
| light.ts e road.ts | Estúdio, reflexos, piso e ambiente noturno |
| rev.ts | Resposta do acelerador, som e buzina |
| main.ts, index.html e style.css | Câmeras, comandos, exportação, interface e galeria offline |

## Compilação e testes

Com Node.js e npm instalados, execute na raiz do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A primeira instalação baixa as dependências do arquivo de lock. O projeto inclui as prévias em **posters/**. O build incorpora o código, o CSS e as imagens no HTML. O conjunto completo de testes inclui os seis GLBs. Se nenhum estiver na pasta **dist/**, a suíte ignora apenas os testes associados aos modelos exportados.

### Exportação reproduzível

Para gerar os GLBs e as imagens do navegador, instale o Playwright para Python. O script abre o HTML local em modo offline, escolhe as edições pelo teclado e captura o próprio canvas em 1920 × 1080. A variável de ambiente CHROMIUM é opcional e permite indicar um navegador já instalado.

```sh
python -m pip install playwright
python -m playwright install chromium
python test/offline.py
python render/export.py models --software
python render/export.py views --software
python render/export.py details --software
python render/export.py extras --software
python audio/render.py
npm test
```

Remova **--software** se quiser usar a GPU disponível no sistema. Para atualizar a galeria após modificar o carro, gere o lote **views** e execute os comandos abaixo com ImageMagick e suporte a WebP.

```sh
python render/posters.py
npm run build
```

### Fotografias de estúdio

A cena do Blender importa o GLB de cada edição. A iluminação usa painéis, refletores, fundo curvo e uma camada transparente para os vidros. Os parâmetros são a edição, a largura em pixels e o número de amostras do Cycles. Acrescente **rear** ao final para ver a traseira.

```sh
blender -b -P render/studio.py -- normal 1440 42
blender -b -P render/studio.py -- teku 1440 42
blender -b -P render/studio.py -- apex 1440 42
```

Os PNGs de 16 bits são gerados em **render/**. Para aplicar o filtro de ruído em uma instalação sem o denoiser do Blender, use o exemplo abaixo em um terminal Bash com C++17 e ImageMagick.

```sh
g++ -std=c++17 -O3 render/denoise.cpp -o denoise
magick render/celero-gt-1440.png -depth 16 -endian LSB rgb:- | ./denoise 1440 810 | magick -size 1440x810 -depth 16 -endian LSB rgb:- -depth 8 -strip celero-gt-estudio.png
```

O equilíbrio de brilho entre o Blender e o navegador varia com a luz, os reflexos e o mapeamento de tons. A geometria provém do mesmo modelo nas duas renderizações.
