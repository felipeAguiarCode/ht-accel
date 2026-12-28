# Chicane • Hot Wheels AcceleRacers

Abra **`dist/chicane.html`** em um navegador com WebGL 2. O visualizador funciona offline, sem instalação ou servidor. Arraste para girar o carro, use a roda do mouse para aproximar e pressione **S** para comparar as três versões no mesmo enquadramento. Em uma tela sensível ao toque, gire com um dedo e use dois para ajustar o zoom e a posição.

Para uma primeira visita, pressione **X** para abrir as portas e a tampa traseira e elevar a asa. Use **6** para examinar o V8 atrás da cabine. Em seguida, pressione **T** para sentar ao volante e segure **A** para ouvir o motor. A tecla **0** aproxima o painel para acompanhar o conta-giros e os LEDs de troca de marcha.

Sem WebGL 2, o HTML oferece **18 imagens WebP** incorporadas. Escolha uma versão e use as teclas **1 a 6** para mudar de vista. A rotação livre, os controles mecânicos e a exportação exigem o modo 3D.

## As três versões

| Versão | Carroceria e vidros | Rodas e equipamento |
| --- | --- | --- |
| **Normal · Teku 2005** | Azul metálico, teto escuro e vidros âmbar | Rodas CM6 de seis raios em cromo escuro, centros vermelhos e pneus de rua com flancos azuis |
| **Team · Team Colors 2006** | Laranja com grafismos em azul e branco e vidros azuis | Seis pares de raios prateados, aro azul e pneus de chuva em azul-claro. Aletas duplas na frente e detalhes em ciano na asa |
| **Sakura** | Violeta profundo com flores de cerejeira, detalhes em rosa e ciano e vidros fumê | Rodas em ouro rosé com cinco pares de raios em forma de pétala, pneus slick, divisor dianteiro de competição e asa alta |

As cores de Normal e Team se inspiram nas miniaturas registradas no [catálogo do Hot Wheels Newsletter](https://hwcollectorsnews.com/chicane-70mm-2005/). Sakura é uma criação própria para esta coleção. O Chicane 3D é um projeto independente de fã. As proporções em tamanho real, o interior, a mecânica, o som e os kits aerodinâmicos são interpretações artísticas.

O seletor de cores oferece seis acabamentos para a versão Normal. Escolher uma cor em Team ou Sakura também seleciona Normal. Cada edição começa com as próprias rodas, acessórios e som. Use **W** para combinar qualquer jogo de rodas com a pintura atual e **I** para comparar as versões alternativas com e sem os acessórios.

## Controles

| Comando | Ação |
| --- | --- |
| Arrastar ou usar as setas | Girar a câmera em torno do carro ou do detalhe selecionado |
| Arrastar com o botão direito ou com Shift | Mover o enquadramento |
| Roda do mouse, **+** ou **−** | Aproximar ou afastar a câmera |
| **1**, **2**, **3**, **4** | Vista geral, perfil, traseira e topo |
| **5**, **6**, **7**, **8**, **9** | Cabine, motor, escape, bancos e frente centralizada |
| **T**, **0**, **J** | Visão do piloto, painel de instrumentos e detalhe da asa traseira |
| **C**, **S**, **Y** | Voltar à Normal, alternar as três versões ou selecionar Sakura |
| **W**, **I** | Trocar as rodas ou alternar os acessórios de Team e Sakura |
| **D**, **V** | Abrir ou fechar as portas e baixar ou subir os vidros laterais |
| **O**, **Z** | Abrir ou fechar a tampa do motor e elevar ou baixar a asa |
| **X** | Alternar entre a posição fechada e a de exposição |
| Segurar **A** ou **B** | Acelerar ou acender as luzes de freio |
| **K**, **N** | Alternar o efeito de boost ou tocar a buzina |
| **L**, **H**, **U** | Faróis baixos, faróis altos e luzes de posição |
| **M**, **F** | Ocultar ou exibir a interface e alternar a tela cheia |
| **P**, **G** | Salvar a vista em PNG ou exportar o carro atual em GLB |
| **Espaço** | Recuperar a câmera inicial |
| **R** | Recuperar a câmera inicial, fechar as peças móveis e desligar as luzes e o boost |

Escolha **Estúdio** para observar a pintura sob luz neutra ou **Serra** para ver as luzes à noite. Um clique duplo na cena recupera a vista inicial e os controles. O carro permanece parado durante a inspeção. Para observar o efeito do boost nas saídas de escape, pressione **7** e depois **K**.

## Arquivos 3D

O pacote `chicane-modelos.zip` contém seis arquivos GLB com materiais e texturas incorporados. Cada pose é estática. Os arquivos de exposição mantêm as duas portas e a tampa do motor abertas, com a asa elevada. O som e os controles interativos pertencem ao HTML.

| Versão | Fechada | Em exposição |
| --- | --- | --- |
| Normal | `chicane.glb` | `chicane-exposicao.glb` |
| Team | `chicane-team.glb` | `chicane-team-exposicao.glb` |
| Sakura | `chicane-sakura.glb` | `chicane-sakura-exposicao.glb` |

Os pivôs de `Door_L`, `Door_R`, `Bonnet` e `Wing` permitem reposicionar as portas, a tampa traseira e a asa em outro editor. Cada conjunto `Hub_FL`, `Hub_FR`, `Hub_RL` ou `Hub_RR` inclui um grupo `Wheel_` com o mesmo sufixo. Gire esse grupo para mover a roda sem arrastar a pinça de freio.

Uma unidade da cena equivale a aproximadamente um metro. O eixo Y aponta para cima, a frente do carro aponta para −X e o lado do motorista para +Z. Para importar um GLB no Three.js, use `GLTFLoader` e iluminação de ambiente que produza reflexos na pintura e nos metais.

## Código e integração

O Three.js gera o Chicane a partir de superfícies paramétricas e texturas desenhadas em Canvas. O HTML monta o carro ao abrir e funciona independentemente dos GLBs. Em uma aplicação com DOM e uma cena Three.js já configurada, este exemplo cria a versão Sakura em exposição.

```ts
import { buildChicane } from './src/car'

const model = buildChicane()
model.setPaint(0x311742, 0.52, 'sakura')
model.setWheels('sakura')
model.setKit(true)
model.openDoors(1)
model.setHood(false)
model.raiseSpoiler(1)
scene.add(model.car)
```

Os identificadores de versão são `plain`, `team` e `sakura`. A opção `plain` usa a cor e a metalicidade fornecidas a `setPaint`. As outras duas usam paletas próprias. Em `setHood`, o argumento indica se a tampa está fechada. Em `openDoors` e `raiseSpoiler`, a posição varia de 0 a 1.

| Arquivos em `src/` | O que editar |
| --- | --- |
| `profile.ts`, `chassis.ts`, `canopy.ts` | Perfis da carroceria, para-lamas, portas e vidros |
| `bonnet.ts`, `wing.ts` | Tampa do motor e aerofólio articulados |
| `nose.ts`, `tail.ts` | Dutos, faróis, lanternas, escape, difusor e acessórios |
| `livery.ts`, `editions.ts` | Grafismos e pinturas das três versões |
| `core.ts`, `engine.ts`, `rev.ts` | Cabine, instrumentos, V8 e síntese sonora |
| `wheels.ts` | Rodas, pneus, suspensão e freios |
| `geometry.ts`, `surfaces.ts`, `car.ts` | Malhas, materiais e montagem do carro |
| `occlusion.ts`, `light.ts`, `road.ts` | Oclusão nos vértices, reflexos e ambientes |
| `main.ts`, `index.html`, `style.css` | Câmeras, atalhos, interface e exportação |

## Construção e testes

Com Node.js 22 ou mais recente, execute na raiz do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação usa o registro do npm ou o cache local. O esbuild reúne o código, os estilos e as prévias de `posters/` em `dist/chicane.html`. Os testes verificam o HTML offline, os atalhos, as imagens incorporadas, as curvas de aceleração e os arquivos de áudio.

Para incluir os testes de geometria, extraia `chicane-modelos.zip` na raiz do projeto preservando a subpasta `dist/` e execute `npm test` novamente. Se nenhum GLB estiver presente, o teste de modelos aparece como ignorado. Um conjunto incompleto gera erro. As verificações incluem materiais, texturas, eixos, pneus, rotores e curso das peças móveis nas duas poses.

## Áudio do V8

A Web Audio API sintetiza um V8 central com duas bancadas e dois rotores de sobrealimentação. Na simulação, o giro vai de **850 a 8.000 rpm**. A versão Normal leva 1,73 s para chegar ao corte. Team chega em 1,51 s com um assobio mais agudo. Sakura leva 1,29 s e combina um escape mais grave com estalos ao soltar o acelerador.

Os arquivos `audio/normal.wav`, `audio/team.wav` e `audio/sakura.wav` têm cinco segundos cada, em estéreo PCM de 16 bits a 48 kHz. O script usa o mesmo sintetizador do visualizador em um `OfflineAudioContext`. Depois de instalar as dependências do Node.js, use os comandos abaixo para recriar as amostras.

```sh
python -m pip install playwright
python -m playwright install chromium
python audio/render.py
```

Para aproveitar uma instalação existente do Chromium, defina a variável de ambiente `CHROMIUM` com o caminho do executável e pule a instalação do navegador.

## Galeria e renderização

A galeria reúne **57 imagens**. Cada versão tem uma imagem de estúdio e 18 vistas do visualizador WebGL. Para gerar suas próprias fotos com as cores, as rodas e a câmera atuais, pressione **P** no HTML.

Para exportar os seis modelos e as 54 vistas do HTML em lote, instale o Playwright e o Chromium como na seção de áudio. O comando grava os arquivos em `dist/` e substitui os nomes correspondentes. O parâmetro opcional `--out` direciona os arquivos para outra pasta.

```sh
python render/export.py all --out exportados
```

Substitua `all` por `models`, `views`, `details` ou `extras` para processar somente um grupo. Se o Chromium não tiver aceleração por hardware, use a opção `--software` para renderizar com SwiftShader.

Para recriar o estúdio, coloque os GLBs em `dist/` e execute o Blender com Cycles na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 48
blender -b -P render/studio.py -- team 1440 48
blender -b -P render/studio.py -- sakura 1440 48
```

O primeiro número define a largura em pixels e o segundo define o limite de amostras. O script grava PNGs de 16 bits na pasta `render/` em formato 16∶9. Acrescente `rear` ao fim do comando para obter a vista traseira. Salve a vista anterior com outro nome antes de mudar o ângulo, pois a saída usa apenas a versão e a largura no nome do arquivo.

O script usa OpenImageDenoise quando disponível. Em instalações sem esse recurso, o filtro opcional em C++17 reduz pontos brilhantes e preserva as bordas. O exemplo abaixo usa ImageMagick em Linux x86-64 para processar uma imagem de 1440 × 810 pixels.

```sh
g++ -std=c++17 -O3 render/denoise.cpp -o render/denoise
convert render/chicane-normal-1440.png -depth 16 -endian LSB rgb:- | \
  render/denoise 1440 810 | \
  convert -size 1440x810 -depth 16 -endian LSB rgb:- -depth 8 -strip render/normal.png
```
