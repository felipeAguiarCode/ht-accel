# Hollowback • Hot Wheels AcceleRacers

Abra **`dist/hollowback.html`** em um navegador com WebGL 2. O visualizador funciona offline, sem instalação ou servidor. Arraste para girar o carro, use a roda do mouse para aproximar e pressione **S** para comparar as três versões no mesmo enquadramento. Em uma tela sensível ao toque, gire com um dedo e use dois para ajustar o zoom e a posição.

## Como explorar o carro

1. Pressione **6** para levantar o capô dianteiro com a barra central e ver o V8. Gire a câmera para a frente do carro e segure **A** para ver as duas borboletas da admissão se abrirem.
2. Pressione **7** e ative **K** para ver o brilho nas quatro saídas de escape de cada lado. Pressione **K** novamente para desligar o efeito.
3. Pressione **T** para assumir a visão do piloto. Use **0** para aproximar o painel e segure **A** para acompanhar a rotação do motor e os LEDs de troca de marcha.
4. Use **X** para abrir as portas e o capô e elevar a asa traseira. A tecla **J** mostra a asa sobre o rebaixo traseiro, onde fica o conjunto circular de Nitrox. Pressione **R** para fechar o carro e recuperar a vista inicial.

Sem WebGL 2, o HTML oferece **18 imagens WebP** incorporadas. Escolha uma versão e use as teclas **1 a 6** para mudar de vista. A rotação livre, os controles mecânicos e a exportação exigem o modo 3D.

## As três versões

| Versão | Pintura e vidros | Rodas e equipamento do modelo 3D |
| --- | --- | --- |
| **Normal · Metal Maniacs 2005** | Vermelho com grafismos tribais em preto e prata e vidros fumê | Rodas de cinco raios inspiradas nas CM5, com bordas polidas, centros vermelhos e pneus de rua |
| **Acceleron · 2006** | Laranja metálico, grafismos com detalhes em rosa e vidros roxos | Rodas de seis raios inspiradas nas CM6, com aro roxo, pneus de chuva, aletas dianteiras e asa elevada |
| **Rally · Road Rally 2014** | Preto com faixas vermelhas e brancas e número **776** | Rodas brancas de oito raios, pneus para cascalho, faróis auxiliares, para-barros e asa mais alta |

O seletor oferece seis cores para a versão Normal. Escolher uma cor em Acceleron ou Rally também seleciona Normal. Cada edição começa com as próprias rodas, acessórios e som. Use **W** para combinar qualquer jogo de rodas com a pintura atual e **I** para comparar as versões alternativas com e sem os acessórios.

## Referências e escolhas de modelagem

Este projeto independente de fã retrata o Hollowback de Tork Maddox, líder dos Metal Maniacs em *AcceleRacers*. As fotos das miniaturas e o catálogo do [Hot Wheels Newsletter](https://hwcollectorsnews.com/hollowback-70mm-2005/) orientaram a escolha das pinturas. A referência da Normal é a miniatura vermelha de 2005 com rodas CM5. A Acceleron segue a edição laranja de 2006. A Rally recupera a pintura da Road Rally de 2014, com o número 776 nas laterais.

A [ficha do Hollowback no Treasure Wheels](https://treasurewheels.com/TH/2018-hollowback/) descreve o V8 de 431 polegadas cúbicas (cerca de 7,1 litros), os oito tubos de escape horizontais e os para-lamas traseiros largos. A página ilustra esses detalhes com uma foto da edição Glow Wheels de 2018.

O modelo interpreta as proporções da miniatura em escala real. A barra longitudinal do capô passa entre as duas fileiras de dutos de admissão. Nas laterais, os tubos terminam em ponteiras com corte oblíquo. O compressor acionado por correia, o conjunto de Nitrox no rebaixo traseiro, a cabine, o som e os acessórios de competição são escolhas artísticas. A Rally, por exemplo, usa rodas de oito raios para combinar com os pneus de cascalho, enquanto a miniatura de 2014 usava rodas OS5.

## Controles

| Comando | Ação |
| --- | --- |
| Arrastar ou usar as setas | Girar a câmera em torno do carro ou do detalhe selecionado |
| Arrastar com o botão direito ou com Shift | Mover o enquadramento |
| Roda do mouse, **+** ou **−** | Aproximar ou afastar a câmera |
| **1**, **2**, **3**, **4** | Vista geral, perfil, traseira e topo |
| **5**, **6**, **7**, **8**, **9** | Cabine, motor, escape, bancos e frente centralizada |
| **T**, **0**, **J** | Visão do piloto, painel de instrumentos e detalhe da asa traseira |
| **C**, **S**, **Y** | Voltar à Normal, alternar as três versões ou selecionar Rally |
| **W**, **I** | Trocar as rodas ou alternar os acessórios de Acceleron e Rally |
| **D**, **V** | Abrir ou fechar as portas e baixar ou subir os vidros laterais |
| **O**, **Z** | Abrir ou fechar o capô dianteiro e elevar ou baixar a asa |
| **X** | Alternar entre a posição fechada e a de exposição |
| Segurar **A** ou **B** | Acelerar ou acender as luzes de freio |
| **K**, **N** | Alternar o efeito de boost ou tocar a buzina |
| **L**, **H**, **U** | Faróis baixos, faróis altos e luzes de posição |
| **M**, **Esc**, **F** | Alternar a interface, mostrar os controles ou alternar a tela cheia |
| **P**, **G** | Salvar a vista em PNG ou exportar o carro atual em GLB |
| **Espaço** | Recuperar a câmera inicial |
| **R** | Recuperar a câmera inicial, fechar as peças móveis e desligar as luzes e o boost |

Escolha **Estúdio** para observar a pintura sob luz neutra ou **Serra** para ver as luzes à noite. Um clique duplo na cena recupera a vista inicial e os controles. O carro permanece parado durante a inspeção. As vistas de cabine e bancos abrem as portas, e a vista do motor abre o capô.

## Arquivos 3D

O pacote `hollowback-modelos.zip` contém seis arquivos GLB com materiais e texturas incorporados. Cada pose é estática. Nos arquivos de exposição, as duas portas e o capô ficam abertos e a asa fica elevada. O som e os controles interativos pertencem ao HTML.

| Versão | Fechada | Em exposição |
| --- | --- | --- |
| Normal | `hollowback.glb` | `hollowback-exposicao.glb` |
| Acceleron | `hollowback-pulse.glb` | `hollowback-pulse-exposicao.glb` |
| Rally | `hollowback-rally.glb` | `hollowback-rally-exposicao.glb` |

Os pivôs de `Door_L`, `Door_R`, `Bonnet` e `Wing` permitem reposicionar as portas, o capô dianteiro e a asa em outro editor. Os grupos `Throttle_L` e `Throttle_R` preservam os pivôs das borboletas de admissão, que giram em torno do eixo Z local. Cada conjunto `Hub_FL`, `Hub_FR`, `Hub_RL` ou `Hub_RR` inclui um grupo `Wheel_` com o mesmo sufixo. Gire esse grupo para mover a roda sem arrastar a pinça de freio.

Uma unidade da cena equivale a aproximadamente um metro. O eixo Y aponta para cima, a frente do carro aponta para −X e o lado do motorista para +Z. Para importar um GLB no Three.js, use `GLTFLoader` e iluminação de ambiente que produza reflexos na pintura e nos metais.

## Código e integração

O Three.js gera o Hollowback a partir de superfícies paramétricas e texturas desenhadas em Canvas. O HTML monta o carro ao abrir e funciona independentemente dos GLBs. Em uma aplicação com DOM e uma cena Three.js já configurada, este exemplo cria a versão Rally em exposição.

```ts
import { buildHollowback } from './src/car'

const model = buildHollowback()
model.setPaint(0x17181c, 0.52, 'rally')
model.setWheels('rally')
model.setKit(true)
model.openDoors(1)
model.setHood(false)
model.raiseSpoiler(1)
scene.add(model.car)
```

Os identificadores de versão são `plain`, `pulse` e `rally`. A opção `plain` usa a cor e a metalicidade fornecidas a `setPaint`. As outras duas usam paletas próprias.

Use `setHood(false)` para abrir o capô e `setHood(true)` para fechá-lo. Em `openDoors` e `raiseSpoiler`, a posição varia de 0 a 1. Use `setBoost(1)` para abrir as borboletas e acender o efeito nos escapamentos. Com `setBoost(0)`, o efeito volta a acompanhar a carga enviada a `setRPM(rpm, carga)`, com carga de 0 a 1.

| Arquivos em `src/` | O que editar |
| --- | --- |
| `profile.ts`, `chassis.ts`, `canopy.ts` | Perfis da carroceria, para-lamas, portas e vidros |
| `bonnet.ts`, `wing.ts` | Capô com barra central e aerofólio articulados |
| `nose.ts`, `tail.ts`, `pipes.ts` | Dutos, faróis, lanternas, conjunto traseiro e escapamentos laterais |
| `livery.ts`, `editions.ts` | Grafismos e pinturas das três versões |
| `core.ts`, `engine.ts`, `rev.ts` | Cabine, instrumentos, V8 e síntese sonora |
| `wheels.ts` | Rodas, pneus, suspensão e freios |
| `geometry.ts`, `surfaces.ts`, `car.ts` | Malhas, materiais e montagem do carro |
| `occlusion.ts`, `light.ts`, `road.ts` | Oclusão nos vértices, reflexos e ambientes |
| `main.ts`, `index.html`, `style.css` | Câmeras, atalhos, interface e exportação |

## Construção e testes

Os comandos abaixo usam Node.js 22 ou mais recente e devem ser executados na raiz do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação usa o registro do npm ou o cache local. O esbuild reúne o código, os estilos e as prévias de `posters/` em `dist/hollowback.html`. Os testes verificam o HTML offline, os atalhos, as imagens incorporadas, as curvas de aceleração e os arquivos de áudio.

Para incluir os testes de geometria, extraia `hollowback-modelos.zip` na raiz do projeto preservando a subpasta `dist/` e execute `npm test` novamente. Se nenhum GLB estiver presente, o teste de modelos aparece como ignorado. Um conjunto incompleto gera erro. As verificações incluem materiais, texturas, eixos, pneus, rotores e curso das peças móveis nas duas poses.

## Áudio do V8

A Web Audio API sintetiza o som do V8 dianteiro em tempo real. Os pulsos das duas bancadas seguem a ordem de ignição 1–8–4–3–6–5–7–2, com uma saída de áudio para cada lado do carro. A frequência do assobio do compressor acompanha o giro. Solte **A** para ouvir a queda de rotação e os estalos do escape.

Na simulação, a marcha lenta é de **850 rpm** e o corte ocorre a **8.000 rpm**. Partindo da marcha lenta, a Normal leva **1,89 s** para chegar ao corte. A Acceleron chega em **1,61 s** com um assobio mais agudo. A Rally leva **1,37 s** e tem o escape mais grave e os estalos mais fortes.

Os arquivos `audio/normal.wav`, `audio/pulse.wav` e `audio/rally.wav` têm cinco segundos cada, em estéreo PCM de 16 bits a 48 kHz. O script usa o mesmo sintetizador do visualizador em um `OfflineAudioContext`. Depois de instalar as dependências do Node.js, use os comandos abaixo para recriar as amostras.

```sh
python -m pip install playwright
python -m playwright install chromium
python audio/render.py
```

Para aproveitar uma instalação existente do Chromium, defina a variável de ambiente `CHROMIUM` com o caminho do executável e pule a instalação do navegador.

## Galeria e renderização

A galeria reúne **57 imagens**. Cada versão tem uma imagem de estúdio e 18 vistas do visualizador WebGL. Para gerar suas próprias fotos com as cores, as rodas e a câmera atuais, pressione **P** no HTML.

Para exportar os seis modelos e as 54 vistas do HTML em lote, instale o Playwright e o Chromium como na seção de áudio. O exemplo a seguir salva os arquivos na pasta `exportados/`. Omita `--out exportados` para gravar em `dist/` e substituir os arquivos de mesmo nome.

```sh
python render/export.py all --out exportados
```

Substitua `all` por `models`, `views`, `details` ou `extras` para processar somente um grupo. Se o Chromium não tiver aceleração por hardware, use a opção `--software` para renderizar com SwiftShader.

Para recriar o estúdio, coloque os GLBs em `dist/` e execute o Blender com Cycles na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 42
blender -b -P render/studio.py -- pulse 1440 42
blender -b -P render/studio.py -- rally 1440 42
```

O primeiro número define a largura em pixels e o segundo define o limite de amostras. O script grava PNGs de 16 bits na pasta `render/` em formato 16∶9. Acrescente `rear` ao fim do comando para obter a vista traseira. As imagens da traseira recebem o sufixo `-rear` antes da largura.

O script usa OpenImageDenoise quando disponível. Em instalações sem esse recurso, o filtro opcional em C++17 reduz pontos brilhantes, preserva as bordas e ajusta o contraste. O exemplo abaixo usa ImageMagick em Linux x86-64 para processar uma imagem de 1440 × 810 pixels.

```sh
g++ -std=c++17 -O3 render/denoise.cpp -o render/denoise
convert render/hollowback-1440.png -depth 16 -endian LSB rgb:- | \
  render/denoise 1440 810 | \
  convert -size 1440x810 -depth 16 -endian LSB rgb:- -depth 8 -strip render/normal.png
```
