# Bone Shaker • Hot Wheels

Abra **dist/bone-shaker.html** no navegador. O visualizador é independente e funciona sem conexão ou servidor. Use **S** para trocar de versão, **Q** para examinar a caveira e **6** para ver o motor. Pressione **T** e segure **A** para ouvir o V8 e acompanhar o conta-giros.

## As três versões

| Versão | Acabamento | Peças específicas |
| --- | --- | --- |
| Normal | Vermelho Candy, caveira prateada e bancos caramelo | Rodas de cinco raios, pneus com faixa branca, tanque de alumínio sobre madeira |
| Metal Maniacs | Preto acetinado, caveira dourada e chamas nas portas | Rodas de bronze, pneus com filete vermelho, dois cilindros na caçamba, filtros de admissão e para-sol |
| Teku | Branco perolado com azul e laranja, vidros azuis | Rodas brancas de dez raios, slicks, estribos iluminados, aerofólio e cobertura de carbono |

O modelo base é uma interpretação do Bone Shaker vermelho em escala real, com referências da [Garage of Legends da Mattel](https://creations.mattel.com/es-es/pages/garage-of-legends) e do [ensaio Hot Wheels Life Size](https://www.behance.net/gallery/105609367/Hot-Wheels-Life-Size). O ano no painel corresponde ao lançamento da miniatura. As duas versões inspiradas nas equipes de AcceleRacers são criações de fã para esta coleção. O interior, os grafismos, as proporções e o conjunto mecânico foram interpretados para esta maquete digital.

## Controles

| Controle | Ação |
| --- | --- |
| Arrastar ou usar as setas | Girar em torno do carro ou de um detalhe |
| Botão direito ou Shift + arrastar | Deslocar a câmera |
| Roda do mouse, + ou − | Aproximar ou afastar |
| Um dedo ou dois dedos | Girar ou ajustar o zoom e a posição |
| 1 a 4 | Vista geral, perfil, traseira e topo |
| 5 a 9 | Cabine, motor, escapes, bancos e frente centralizada |
| Q e J | Examinar a caveira e a caçamba |
| T e 0 | Visão do piloto e instrumentos |
| C, S e Y | Selecionar Normal, alternar versões e selecionar Teku |
| W e I | Trocar rodas e alternar os acessórios das versões Maniacs e Teku |
| D e V | Abrir portas e baixar vidros laterais |
| O e Z | Instalar o teto e abrir a tampa da caçamba |
| X | Alternar a posição de exposição |
| A e B | Segurar para acelerar ou acender as luzes de freio |
| K e N | Alternar o boost e tocar a buzina |
| L, H e U | Faróis baixos, altos e lanternas |
| M e F | Ocultar controles e entrar em tela cheia |
| P e G | Salvar a foto em PNG e o modelo em GLB |
| Espaço e R | Voltar à vista inicial e redefinir peças móveis e luzes |

Selecione **Serra** ou **Estúdio** para mudar a iluminação. Clique duas vezes na cena para recuperar a vista principal e o menu. As seis amostras de cor personalizam a versão Normal. A escolha das rodas independe da pintura. Use **I** para comparar os equipamentos de cada variante com os originais.

O veículo fica parado durante a inspeção. A aceleração altera o som, os ponteiros dos instrumentos, a luz de troca de marcha e a posição das polias. O áudio do V8 com compressor mecânico é sintetizado com Web Audio, com marcha lenta a 850 rpm e limite de 7.200 rpm. A pasta `audio/` inclui uma amostra estéreo de cinco segundos por versão a 48 kHz.

Um navegador compatível com WebGL 2 permite a inspeção livre. Se o ambiente bloquear o WebGL 2, o HTML oferece seis ângulos pré-renderizados para cada versão.

## Código e testes

Para usar o código-fonte, execute os comandos abaixo na raiz do projeto com Node.js 22 ou superior.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação de dependências usa o registro npm ou um cache local. O esbuild incorpora o Three.js, o CSS e as prévias WebP em um único HTML. A geometria e as texturas são criadas em TypeScript quando o arquivo abre. Para ativar os testes de geometria, extraia também **bone-shaker-modelos.zip** na raiz do projeto, preservando a subpasta `dist/`.

| Módulo em src | Função |
| --- | --- |
| skull.ts | Campo de distância com simetria bilateral, recortes das cavidades e extração da superfície da caveira |
| nose.ts | Grade, maxilar, mãos, faróis e reflexos das lentes |
| chassis.ts, frame.ts | Cabine, articulações, teto, chassi, suspensão e transmissão |
| tail.ts | Caçamba, tampa, tanque, lanternas e acessórios das versões |
| livery.ts | Grafismos vetoriais das portas desenhados no Canvas |
| core.ts, engine.ts, rev.ts | Habitáculo, instrumentos, motor e síntese sonora |
| wheels.ts | Pneus, rodas e freios |
| geometry.ts, surfaces.ts, car.ts | Superfícies, materiais, montagem e agrupamento das peças |
| occlusion.ts, light.ts, road.ts | Oclusão nos vértices, iluminação e ambientes |
| main.ts, index.html, style.css | Interface, câmeras, atalhos e exportação |

### Exemplo de integração

Em uma aplicação com DOM e uma cena Three.js já configurada, o exemplo abaixo constrói a versão Metal Maniacs e abre a caçamba.

```ts
import { buildBoneShaker } from './src/car'

const model = buildBoneShaker()
model.setPaint(0x161519, 0.43, 'maniacs')
model.setWheels('maniacs')
model.setKit(true)
model.setTailgate(1)
scene.add(model.car)
```

A opção `plain` de `setPaint` aceita a cor e a metalicidade indicadas. As opções `maniacs` e `teku` carregam suas próprias paletas. Use `openDoors(1)` para abrir as portas, `setRoof(true)` para instalar o teto e `setScreen(false)` para baixar os vidros. A escala é de aproximadamente um metro por unidade. Y aponta para cima, a dianteira segue −X e o motorista fica em +Z.

Os seis GLBs contêm poses estáticas com materiais e texturas incorporados. Os arquivos com o sufixo `-exposicao` incluem as portas e a caçamba abertas e o teto instalado. Os grupos `Door_L`, `Door_R` e `Tailgate` preservam os pivôs. Os sons e as funções interativas pertencem ao visualizador. Ao importar pelo GLTFLoader, configure uma luz de ambiente para obter reflexos nos metais. A malha detalhada tem de 374 a 391 mil triângulos por carro, em números arredondados. Para uso em frotas, convém gerar versões simplificadas.

### Estúdio

Com os GLBs em dist e o Blender com Cycles instalado, execute na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 46
blender -b -P render/studio.py -- maniacs 1440 46
blender -b -P render/studio.py -- teku 1440 46
```

Os números indicam largura em pixels e amostras. Acrescente `front` ou `rear` para escolher o ângulo. A pasta `render/` recebe as imagens. As prévias de estúdio entregues passaram por redução de ruído. Cada uma das três pastas em **bone-shaker-imagens.zip** inclui um render do estúdio em 1440 × 810 e 18 vistas WebGL em 1920 × 1080.
