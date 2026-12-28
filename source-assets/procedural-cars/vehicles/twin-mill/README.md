# Twin Mill • Estúdio 3D

Abra **dist/twin-mill.html** em um navegador com WebGL 2. O arquivo funciona sem servidor e sem internet. Arraste para girar, use a roda do mouse para aproximar e pressione **S** para alternar as três versões com o mesmo enquadramento. Em telas sensíveis ao toque, gire com um dedo e use dois para ampliar e deslocar a câmera. Na ausência de WebGL 2, o arquivo oferece seis vistas pré-renderizadas de cada versão.

## Versões

| Pintura | Detalhes |
| --- | --- |
| Normal | Vermelho Candy, cromados, dois V8 expostos, rodas de cinco raios com aro polido e pneus de faixa vermelha |
| Teku | Branco pérola, faixas azuis e laranja, vidros azulados, rodas de turbina, difusor e aletas laterais |
| Metal Maniacs | Grafite metálico, chamas, caveira com pistões, acabamento bronze, pneus slick, arcos rebitados e asa adicional |

A versão normal é uma interpretação artística do Twin Mill clássico. A referência para os motores lado a lado foi o [Twin Mill em tamanho real da Mattel](https://creations.mattel.com/pages/garage-of-legends). A cabine, os instrumentos, o acabamento, a aerodinâmica e o som são escolhas desta versão digital. As pinturas Teku e Metal Maniacs são criações de fã inspiradas nas equipes de AcceleRacers. O estudo é independente e não foi licenciado pela Mattel.

## Explore o carro

Comece em **6** para ver os dois V8. Use **O** para inspecionar as borboletas de admissão abertas. Volte com **R**, pressione **T** para assumir a visão do piloto e segure **A** para ouvir o motor e ver os dois conta-giros. Em **7**, ligue o boost com **K** para examinar as oito saídas de escape.

| Controle | Função |
| --- | --- |
| Arraste ou setas | Girar a câmera |
| Botão direito ou Shift + arraste | Mover o enquadramento |
| Roda do mouse, + e − | Ajustar o zoom |
| 1 a 4 | Vista geral, perfil, traseira e topo |
| 5 a 9 | Cabine, motores, escape, bancos e frente centralizada |
| T, 0 e J | Visão ao volante, instrumentos e traseira em detalhe |
| C, S e Y | Voltar à normal, alternar versões e escolher Metal Maniacs |
| W e I | Alternar jogos de rodas e mostrar ou retirar o kit da variante |
| D e V | Elevar a cobertura da cabine e retirar os vidros |
| O e Z | Abrir as borboletas de admissão e elevar o defletor traseiro |
| X | Alternar o modo de exposição |
| A e B | Manter pressionado para acelerar ou acender a luz de freio |
| K e N | Alternar o boost e tocar a buzina |
| L, H e U | Faróis, farol alto e lanternas |
| M e F | Ocultar os controles ou entrar em tela cheia |
| P e G | Salvar a foto atual em PNG ou exportar o modelo em GLB |
| Espaço e R | Voltar à câmera inicial ou redefinir também os mecanismos e as luzes |

Escolha **Serra** para um ambiente noturno ou **Estúdio** para iluminação neutra. Os seis seletores de cor personalizam a pintura normal. O carro permanece parado durante a inspeção.

## Arquivos e integração

O pacote de modelos contém três GLBs com cabine fechada e três com o sufixo **-exposicao**. A segunda pose exibe a cobertura levantada, o defletor elevado e as duas admissões abertas. As duas poses preservam as texturas e os grupos articulados. A iluminação dinâmica, os botões e o áudio pertencem ao HTML.

| Grupo no GLB | Função |
| --- | --- |
| Canopy | Cobertura basculante com pivô traseiro |
| Spoiler | Defletor central retrátil |
| Throttle_L, Throttle_R | Três borboletas por motor |
| Hub_FL, Hub_FR, Hub_RL, Hub_RR | Cubos dianteiros e traseiros |
| Wheel_FL, Wheel_FR, Wheel_RL, Wheel_RR | Roda e pneu em cada canto |

Uma unidade equivale aproximadamente a um metro. O eixo Y aponta para cima, o nariz para −X e o lado do motorista para +Z. Para importar os GLBs em outro projeto, use GLTFLoader e uma iluminação de ambiente com reflexos. O detalhamento prioriza inspeção próxima. Para exibir muitos carros ao mesmo tempo, gere níveis de detalhe mais leves.

Com uma cena Three.js já configurada e o DOM disponível, o construtor em TypeScript permite instanciar um carro sem carregar arquivos externos.

```ts
import { buildTwinMill } from './src/car'

const model = buildTwinMill()
model.setPaint(0xf3f4fb, 0.31, 'teku')
model.setWheels('teku')
model.setKit(true)
model.setCanopy(1)
model.setIntakeClosed(false)
model.raiseSpoiler(1)
scene.add(model.car)
```

Os identificadores são **plain**, **teku** e **metal**. A pintura plain aceita a cor e a metalicidade fornecidas. As duas versões temáticas têm paletas próprias. No visualizador, a troca de versão também seleciona o jogo de rodas, o kit e o timbre.

## Construção e testes

Com Node.js 22 ou mais recente, execute na pasta do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação usa o registro do npm ou o cache da máquina. O esbuild incorpora o código, o CSS e as 18 vistas de contingência em um HTML. Os testes de geometria usam os modelos do pacote **twin-mill-modelos.zip**. Extraia o ZIP na raiz do projeto preservando **dist/** para incluí-los no teste.

| Arquivo em src | Responsabilidade |
| --- | --- |
| profile.ts, chassis.ts | Superfícies paramétricas, para-lamas, caixas de roda e escapes |
| nose.ts, tail.ts | Entradas de ar, luzes, aerodinâmica e defletor retrátil |
| engine.ts | Dois blocos V8, compressores, polias, dutos e conjuntos de admissão |
| canopy.ts, core.ts | Cobertura, interior, bancos, mostradores e agulhas |
| wheels.ts | Rodas, pneus, suspensão e freios |
| livery.ts | Grafismos vetoriais nos para-lamas, no nariz e nas laterais |
| geometry.ts, surfaces.ts, car.ts | Construção das malhas e materiais, montagem e articulações |
| rev.ts | Síntese de dois V8 com Web Audio, acionamento e desaceleração |
| occlusion.ts, light.ts, road.ts | Oclusão nos vértices, reflexos de estúdio e ambiente |
| main.ts, index.html, style.css | Controles, câmeras, acessibilidade e exportação |

## Áudio e estúdio

O áudio é sintetizado em tempo real. A pasta **audio/** contém três amostras estéreo de cinco segundos a 48 kHz. Para recriá-las, instale o Playwright para Python e o Chromium e rode **python audio/render.py** na raiz do projeto.

Com o Blender e os GLBs instalados, os comandos a seguir reproduzem a iluminação das imagens de estúdio. Os números indicam largura em pixels e amostras do Cycles.

```sh
blender -b -P render/studio.py -- normal 1440 42
blender -b -P render/studio.py -- teku 1440 42
blender -b -P render/studio.py -- metal 1440 42
```

Para uma vista traseira, adicione **rear** ao fim do comando. O script ativa a redução de ruído do Blender quando disponível. Para reproduzir o acabamento usado nesta coleção em ambientes sem OpenImageDenoise, use o filtro C++17 com ImageMagick. Exemplo para Linux em arquitetura x86-64.

```sh
g++ -std=c++17 -O3 render/denoise.cpp -o render/denoise
convert render/twin-mill-normal-1440.png -depth 16 -endian LSB rgb:- | render/denoise 1440 810 | convert -size 1440x810 -depth 16 -endian LSB rgb:- -depth 8 -strip render/normal.png
```
