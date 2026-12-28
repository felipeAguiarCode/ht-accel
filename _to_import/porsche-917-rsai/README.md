# Porsche 917-RS AI • Protótipo autônomo em 3D

Abra **`dist/porsche-917-rsai.html`** no navegador. Se você baixou o HTML avulso, abra o próprio arquivo. Ele funciona offline. Arraste o carro para girar a vista e use a roda do mouse ou dois dedos para aproximar.

**Para começar, pressione D e depois 5.** A cápsula amarelo-limão se abre e a câmera aproxima a central de processamento. Procure a inscrição *AUTONOMOUS / TEST UNIT*, os conectores e os tubos de cobre. Use **R** para voltar à posição inicial. Pressione **X** para ver a cápsula e os dutos de refrigeração abertos, com a asa elevada.

## Conceito e referências

Este projeto independente de fã interpreta a miniatura Hot Wheels da imagem fornecida e o estudo [Porsche 917-RS Autonomous Race Car, de Gaetano De Cicco](https://www.behance.net/gallery/224410667/-PORSCHE-917-RS-AUTONOMOUS-RACE-CAR). A versão Test segue a silhueta baixa, as rodas expostas, a cápsula central, a inscrição **TEST** e o nome Porsche deslocado para um lado da carroceria.

A partir dessas referências, o projeto imagina o que há sob a cápsula e como funcionariam os dutos móveis, o conjunto híbrido V12 e a refrigeração. As duas pinturas de corrida, as variações aerodinâmicas e a sonorização também são criações para este visualizador. A cena permite inspecionar o carro parado. A central e os sensores são modelos visuais, sem funções reais de condução autônoma.

## Três versões

Pressione **2** para observar o perfil e **S** para alternar as versões no mesmo enquadramento. Compare a altura da asa, o desenho das rodas e o número de defletores em cada lateral.

| Versão | Pintura | Rodas e aerodinâmica |
| --- | --- | --- |
| **Normal · Test** | Antracite, cápsula amarelo-limão e inscrição Porsche em branco | Cinco raios usinados na dianteira, discos de carbono com setor amarelo na traseira, asa baixa e um defletor por lado |
| **Gulf nº 20** | Azul-claro, faixa laranja com bordas azul-escuras e cápsula laranja | Cinco raios escuros com acabamento de magnésio, asa de endurance com placas laterais e dois defletores por lado |
| **Hippie nº 03** | Violeta, motivos psicodélicos em verde-limão com contorno branco | Rodas douradas com 18 aletas, asa alta de maior envergadura e três defletores por lado |

O seletor de pintura personaliza o carro Normal. Escolher uma cor na Gulf ou na Hippie também seleciona a Normal. Para trocar apenas as rodas, use **W**. A tecla **I** mostra ou oculta as marcações de corrida e os defletores opcionais. As faixas e os desenhos de fundo das pinturas alternativas permanecem visíveis.

## Uma volta pelo modelo

1. Selecione **Frente** de novo para alinhar a câmera como na imagem da embalagem. O mesmo gesto em **Traseira** centraliza a vista de trás. Use **4** para ver o conjunto por cima. Alterne **D** para abrir a cápsula e **O** para levantar os dois dutos traseiros. O motor permanece exposto nas duas posições.
2. Com a cápsula fechada, pressione **T** para olhar para a frente por cima do capô, da posição do sensor. Pressione **9** e alterne **V** para localizar os sensores na entrada de ar dianteira. Use **Q** para repetir a comparação nas câmeras traseiras.
3. Pressione **8** para examinar a roda dianteira. Use **[** e **]** para mudar o ângulo de esterçamento e `\` para centralizar.
4. Pressione **6** para observar as duas fileiras de seis cornetas de admissão e a ventoinha de 11 pás. Segure **A** para acelerar. Em **7**, alterne **K** para observar o brilho dentro das ponteiras de titânio.
5. Selecione **J** e alterne **Z** para acompanhar a elevação da asa. Use **Q** para conferir a simetria da traseira. Pressione **P** para salvar a vista atual ou **G** para baixar a configuração em GLB.

Escolha **Estúdio** para observar os reflexos da pintura ou **Serra** para testar os faróis à noite. Se o navegador não oferecer WebGL 2, o HTML exibe 18 imagens WebP incorporadas. Nesse modo, escolha uma das três versões e use **1 a 6** para mudar a vista. A rotação livre, as peças móveis e a exportação dependem do modo 3D.

## Controles

| Comando | Ação |
| --- | --- |
| Arrastar ou usar as setas | Girar a câmera em torno do carro ou do detalhe selecionado |
| Arrastar com o botão direito ou com Shift | Deslocar o enquadramento |
| Roda do mouse, **+** ou **−** | Aproximar ou afastar |
| **1**, **2**, **3**, **4** | Frente em três quartos, perfil, traseira em três quartos e topo |
| **5**, **6**, **7**, **8** | Central de IA, motor, escape e roda dianteira |
| **9**, **Q** | Frente e traseira alinhadas ao centro |
| **0**, **T**, **J** | Detalhe do farol, vista a partir do sensor e detalhe da asa |
| **C**, **S**, **Y** | Selecionar Normal, alternar versões e selecionar Hippie |
| **W**, **I** | Trocar as rodas e alternar inscrições e defletores |
| **D**, **V** | Abrir ou fechar a cápsula central e alternar a visibilidade dos sensores |
| **O**, **Z** | Abrir ou fechar os dutos traseiros e elevar ou baixar a asa |
| **X** | Alternar a posição de exposição da cápsula, dos dutos e da asa |
| `[`, `]`, `\` | Virar as rodas para cada lado, em etapas, e centralizá-las |
| Segurar **A** ou **B** | Acelerar ou acender as luzes de freio |
| **K**, **N** | Alternar o efeito de escape quente e tocar a buzina |
| **L**, **H**, **U** | Faróis baixos, faróis altos e luzes de posição |
| **M**, **Esc**, **F** | Alternar a interface, mostrar os controles e alternar a tela cheia |
| **P**, **G** | Salvar a vista em PNG e exportar o modelo em GLB |
| **Espaço** ou clique duplo | Recuperar a câmera inicial |
| **R** | Restaurar a câmera e os sensores, centralizar as rodas, fechar a cápsula e os dutos, baixar a asa e desligar as luzes e o efeito de calor |

## Modelos GLB

O pacote `porsche-917-rsai-modelos.zip` contém seis arquivos com materiais e texturas incorporados. Cada GLB registra uma pose estática. Na pose de exposição, a cápsula e os dois dutos ficam abertos e a asa fica elevada. O HTML oferece os controles interativos e o áudio.

| Versão | Posição normal | Em exposição |
| --- | --- | --- |
| Test | `porsche-917-rsai.glb` | `porsche-917-rsai-exposicao.glb` |
| Gulf | `porsche-917-rsai-gulf.glb` | `porsche-917-rsai-gulf-exposicao.glb` |
| Hippie | `porsche-917-rsai-hippie.glb` | `porsche-917-rsai-hippie-exposicao.glb` |

Para rearticular as peças em outro editor, use os pivôs `Canopy` para a cápsula, `Intake_L` e `Intake_R` para os dutos e `Wing` para a asa. A ventoinha `Cooling_fan` gira em torno do eixo Y local. Cada cubo `Hub_FL`, `Hub_FR`, `Hub_RL` ou `Hub_RR` inclui um grupo `Wheel_` com o mesmo sufixo. Gire esse grupo para mover a roda mantendo a pinça de freio fixa.

Uma unidade da cena equivale a aproximadamente um metro. O eixo Y aponta para cima e a frente do carro aponta para −X. Para importar um GLB no Three.js, use `GLTFLoader` e uma iluminação de ambiente que produza reflexos na pintura e nos metais.

## Código e integração

O Three.js gera o carro a partir de superfícies paramétricas e texturas desenhadas em Canvas. O HTML funciona independentemente dos GLBs. Em uma página com DOM e uma cena Three.js já criada, este exemplo exibe a Hippie em posição de exposição.

```ts
import { build917RSAI } from './src/car'

const model = build917RSAI()
model.setPaint(0x55168d, 0.315, 'hippie')
model.setWheels('hippie')
model.setKit(true)
model.openCell(1)
model.setHood(false)
model.raiseSpoiler(1)
scene.add(model.car)
```

| Método | Uso |
| --- | --- |
| `setPaint(rgb, metal, style)` | A versão `plain` usa a cor e a metalicidade recebidas. As opções `gulf` e `hippie` têm paletas próprias. |
| `setWheels(style)` | Troca o jogo de rodas independentemente da pintura. |
| `setKit(on)` | Controla inscrições e defletores opcionais. |
| `setScreen(on)` | Mostra ou oculta o conjunto de sensores. |
| `openCell(t)` | Abre a cápsula de 0 a 1, correspondente a um giro de até 60°. |
| `setHood(shut)` | Abre os dutos traseiros com `false` e fecha com `true`. |
| `raiseSpoiler(t)` | Controla a altura e a inclinação da asa, de 0 a 1. |
| `steer(position)` | Esterça as rodas dianteiras de −1 a 1. O valor 0 centraliza a direção. |
| `setRPM(rpm, load)` | Atualiza a rotação e a carga do motor. A carga varia de 0 a 1. |
| `setBoost(amount)` | Ajusta a intensidade mínima do brilho do escape de 0 a 1. Em 0, o aquecimento acompanha a carga. |
| `lights(low, brake, high, park)` | Controla farol baixo, luzes de freio, farol alto e luzes de posição. |

| Arquivos em `src/` | O que editar |
| --- | --- |
| `body.ts`, `optics.ts` | Carroceria, suspensão, dutos, asa, defletores, iluminação e sensores |
| `cell.ts` | Cápsula articulada, processador, placas e componentes ópticos |
| `livery.ts`, `art.ts` | Grafismos e pinturas das três versões |
| `engine.ts`, `rev.ts` | Motor, escape, ventoinha e síntese sonora |
| `wheels.ts` | Rodas, pneus e freios |
| `geometry.ts`, `surfaces.ts`, `car.ts` | Malhas, materiais, articulações e montagem |
| `occlusion.ts`, `light.ts`, `road.ts` | Sombreamento, reflexos e ambientes |
| `main.ts`, `index.html`, `style.css` | Câmeras, atalhos, interface e exportação |

## Construção e testes

Na raiz do projeto, use Node.js 22 ou mais recente e execute os comandos abaixo.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação usa o registro do npm ou o cache local. O esbuild reúne o código, os estilos e as prévias de `posters/` em `dist/porsche-917-rsai.html`. Os testes verificam o HTML offline, os atalhos, as imagens incorporadas, as curvas de aceleração e os arquivos de áudio.

Para incluir a verificação de geometria, extraia `porsche-917-rsai-modelos.zip` na raiz do projeto preservando a subpasta `dist/` e execute `npm test` novamente. Sem os GLBs, o teste de modelos aparece como ignorado. Um conjunto incompleto gera erro.

## Áudio do V12

A Web Audio API sintetiza as duas bancadas de seis cilindros em estéreo. O áudio combina pulsos do escape, admissão, engrenagens e ventoinha. Solte **A** para ouvir a queda de rotação e os estalos do escape.

Na simulação, a marcha lenta é de **1.200 rpm** e o corte ocorre a **8.400 rpm**. Com aceleração contínua, a Normal chega ao limite em **1,52 s**, a Gulf em **1,31 s** e a Hippie em **1,16 s**. A Gulf enfatiza os graves do escape e a Hippie destaca os harmônicos agudos.

Os arquivos `audio/normal.wav`, `audio/gulf.wav` e `audio/hippie.wav` têm cinco segundos cada, em estéreo PCM de 16 bits a 48 kHz. O script usa o mesmo sintetizador do visualizador em um `OfflineAudioContext`. Depois de instalar as dependências do Node.js, use os comandos abaixo para recriar as amostras.

```sh
python -m pip install playwright
python -m playwright install chromium
python audio/render.py
```

Para aproveitar uma instalação existente do Chromium, defina a variável de ambiente `CHROMIUM` com o caminho do executável e pule a instalação do navegador.

## Galeria e renderização

O pacote `porsche-917-rsai-imagens.zip` reúne **57 imagens**. Cada versão tem uma foto de estúdio e 18 vistas do visualizador WebGL. O nome de cada vista combina o identificador da versão com o sufixo correspondente. Por exemplo, `porsche-917-rsai-gulf-central-ia.png` mostra a central eletrônica da Gulf.

| Grupo | Vistas e sufixos dos PNGs |
| --- | --- |
| `views` | Frente sem sufixo, `-perfil`, `-traseira`, `-topo`, `-central-ia`, `-motor` |
| `details` | `-frente`, `-sensor`, `-roda`, `-escape`, `-farol`, `-asa` |
| `extras` | `-exposicao`, `-aberto`, `-dutos`, `-capsula`, `-farois`, `-serra` |

Para exportar os seis modelos e as 54 vistas do HTML em lote, instale o Playwright e o Chromium como na seção de áudio. O exemplo a seguir salva os arquivos na pasta `exportados/`. Omita `--out exportados` para gravar em `dist/` e substituir os arquivos de mesmo nome.

```sh
python render/export.py all --out exportados
```

Substitua `all` por `models`, `views`, `details` ou `extras` para processar apenas um grupo. Se o Chromium estiver sem aceleração por hardware, use `--software` para renderizar com SwiftShader.

Para recriar o estúdio, coloque os GLBs em `dist/` e execute o Blender com Cycles na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 42
blender -b -P render/studio.py -- gulf 1440 42
blender -b -P render/studio.py -- hippie 1440 42
```

O primeiro número define a largura em pixels e o segundo define o limite de amostras. O script grava PNGs de 16 bits na pasta `render/` em formato 16∶9. Acrescente `front` ou `rear` ao fim do comando para escolher a vista. Nesses casos o nome do arquivo inclui `-front` ou `-rear` antes da largura.

O script usa OpenImageDenoise quando disponível. Em instalações sem esse recurso, o filtro opcional em C++17 reduz pontos brilhantes, preserva as bordas e ajusta o contraste. O exemplo abaixo usa ImageMagick em Linux x86-64 para processar uma imagem de 1440 × 810 pixels.

```sh
g++ -std=c++17 -O3 render/denoise.cpp -o render/denoise
convert render/porsche-917-rsai-1440.png -depth 16 -endian LSB rgb:- | \
  render/denoise 1440 810 | \
  convert -size 1440x810 -depth 16 -endian LSB rgb:- -depth 8 -strip render/normal.png
```
