# Power Rage • AcceleRacers

Abra **dist/power-rage.html** em um navegador com WebGL 2. O arquivo funciona offline, sem servidor e sem instalação. Arraste para girar, pressione **S** para comparar as três versões e **X** para abrir as portas e o capô. Use **6** para examinar o turbo e **T** para sentar ao volante. Segure **A** para ouvir o motor e ver a resposta do conta-giros.

## Versões

| Versão | Acabamento | Equipamento |
| --- | --- | --- |
| Normal • Teku 7 | Branco pérola com capô preto, vidros azuis e grafismos em azul e laranja | Rodas prateadas de seis raios, cubos vermelhos, pneus com flancos azuis e asa preta |
| Pulse | Roxo metálico, ciano, rosa e vidros violeta | Rodas brancas de sete raios, pneus de chuva e aletas luminosas |
| Carbon | Amarelo, teto grafite, faixas vermelhas e vidros fumê | Rodas pretas com aros amarelos, slicks, divisor dianteiro com tirantes e segunda lâmina na asa |

A versão normal é uma interpretação em escala real da miniatura branca da série Teku de 2005, identificada como G8087. As referências de pintura estão no [catálogo da série](https://catalog.hwcollectorsnews.com/SeriesDefinitions/Details/1420) e na [ficha do modelo](https://hwcollectorsnews.com/power-rage-67mm-2005/). As proporções, o interior, a mecânica e a iluminação foram interpretados para esta cena. As versões Pulse e Carbon são criações independentes para a coleção. Este projeto não é oficial.

O cupê tem duas portas com vidros sem moldura, dois bancos com cintos, três instrumentos ativos, câmbio manual de seis marchas e alto-falantes traseiros. Sob o capô há uma interpretação do motor 2.8 turbo de quatro cilindros. O áudio é sintetizado com a Web Audio API e varia entre as versões. A pasta `audio/` contém amostras estéreo de cinco segundos a 48 kHz.

## Comandos

| Controle | Ação |
| --- | --- |
| Arrastar ou usar as setas | Girar em torno do carro ou de um detalhe |
| Botão direito ou Shift + arrastar | Deslocar o enquadramento |
| Roda do mouse, + ou − | Controlar o zoom |
| Um dedo ou dois dedos | Girar ou ajustar o zoom e a posição |
| 1 a 4 | Vista geral, perfil, traseira e topo |
| 5 a 9 | Cabine, motor, escape, bancos e frente centralizada |
| T, 0, J | Visão do piloto, instrumentos e asa traseira |
| C, S, Y | Selecionar Normal, alternar versões e selecionar Carbon |
| W, I | Trocar as rodas e alternar os acessórios de Pulse ou Carbon |
| D, V | Abrir as duas portas e baixar os vidros laterais |
| O, Z | Abrir o capô e elevar a asa |
| X | Alternar a posição de exposição |
| A, B | Manter pressionado para acelerar ou acender as luzes de freio |
| K, N | Alternar o boost e tocar a buzina |
| L, H, U | Faróis, faróis altos e lanternas |
| M, F | Ocultar os controles ou entrar em tela cheia |
| P, G | Baixar a foto atual em PNG ou o modelo atual em GLB |
| Espaço, R | Voltar à câmera inicial ou redefinir também as peças móveis e as luzes |

Use **Serra** e **Estúdio** para alternar os ambientes. Clique duas vezes na cena para recuperar a vista principal e o menu. As seis amostras de cor personalizam a versão Normal. As rodas combinam com todas as pinturas. O veículo fica parado durante a inspeção. A aceleração altera o som, as luzes do painel, o turbo e o coletor. Sem WebGL 2, o HTML oferece seis vistas pré-renderizadas por versão.

## Código e testes

Com Node.js 22 ou mais recente, execute os comandos na pasta do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação de dependências usa o registro npm ou um cache local. O esbuild incorpora a biblioteca, o CSS e as prévias de contingência em um único HTML. O Three.js constrói as superfícies, os detalhes e as texturas a partir do código TypeScript quando o arquivo abre. Para rodar também os testes de geometria, extraia **power-rage-modelos.zip** na raiz do projeto e preserve a subpasta `dist/`.

| Código em src | Responsabilidade |
| --- | --- |
| profile.ts, chassis.ts | Perfis, para-lamas, painéis, portas e pontos de articulação |
| canopy.ts, bonnet.ts, wing.ts | Cobertura, vidros, capô e aerofólio |
| nose.ts, tail.ts | Faróis, lanternas, entradas de ar, escape e difusor |
| livery.ts | Grafismos de capô, portas e laterais gerados com Canvas |
| core.ts, engine.ts, rev.ts | Habitáculo, instrumentos, motor e síntese sonora |
| wheels.ts | Rodas, pneus, suspensão e freios |
| geometry.ts, surfaces.ts, car.ts | Parametrização, materiais, montagem e agrupamento de malhas |
| occlusion.ts, light.ts, road.ts | Oclusão nos vértices, luzes e ambientes |
| main.ts, index.html, style.css | Interface, câmeras, atalhos e exportação |

### Integração com Three.js

Em uma aplicação com DOM e uma cena já configurada, este exemplo constrói a versão Pulse e abre as duas portas.

```ts
import { buildPowerRage } from './src/car'

const model = buildPowerRage()
model.setPaint(0x3c176c, 0.532, 'pulse')
model.setWheels('pulse')
model.setKit(true)
model.openDoors(1)
scene.add(model.car)
```

A opção `plain` de `setPaint` aceita a cor e a metalicidade indicadas. As opções `pulse` e `carbon` carregam suas próprias paletas. `setHood(false)` abre o capô. `raiseSpoiler(1)` eleva a asa. Uma unidade da cena representa aproximadamente um metro. Y aponta para cima, a frente do carro aponta para −X e o motorista fica em +Z.

Os seis GLBs contêm poses estáticas com materiais e texturas incorporados. Os arquivos com o sufixo `-exposicao` incluem ambas as portas e o capô abertos e a asa elevada. Os grupos `Door_L`, `Door_R`, `Bonnet` e `Wing` preservam seus pivôs. Os controles, as luzes interativas e os sons estão no HTML. Ao importar pelo GLTFLoader, configure uma luz de ambiente que produza reflexos. A malha foi detalhada para inspeção próxima. Para exibir muitos carros ao mesmo tempo, convém gerar versões com menos polígonos.

### Estúdio

Com os modelos em dist e o Blender com Cycles instalado, execute na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 46
blender -b -P render/studio.py -- pulse 1440 46
blender -b -P render/studio.py -- carbon 1440 46
```

Os números definem a largura em pixels e a quantidade de amostras. Acrescente `front` ou `rear` para escolher outro ângulo. A pasta `render/` recebe os arquivos gerados com luzes próprias do estúdio. As imagens finais receberam redução de ruído. O pacote **power-rage-imagens.zip** reúne uma imagem de estúdio em 1440 × 810 e 18 vistas WebGL em 1920 × 1080 para cada uma das três versões.
