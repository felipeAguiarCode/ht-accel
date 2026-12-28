# RD-02 • Racing Drones

Abra `dist/rd-02.html` em um navegador com JavaScript e WebGL 2. O HTML funciona offline. Para conhecer o modelo, comece por **X** para abrir a carroceria. Use **5** para observar a central eletrônica e **0** para aproximar os instrumentos. Segure **A** para subir o giro. Depois pressione **7** e ligue o **boost** com **K** para ver a reação dos bocais traseiros.

O RD-02 foi construído em TypeScript e Three.js a partir de referências visuais do carro de AcceleRacers. A escala, o sistema de abertura e a mecânica interna são interpretações para esta coleção. As edições Ion e Ember são propostas autorais. Os números da turbina servem à simulação visual e sonora. O mapa do painel é ilustrativo.

## As três configurações

| Versão | Pintura | Rodas e carroceria | Resposta da turbina |
| --- | --- | --- | --- |
| Normal | Grafite e verde-limão | Cubos vermelhos, seis raios, pneus com flancos verdes e grafismos dos Racing Drones | 1,89 s até o limite |
| Ion | Branco polar, azul e ciano | Rodas com 15 pás, aletas dianteiras móveis, saídas de refrigeração e estabilizadores traseiros | 1,59 s até o limite |
| Ember | Vermelho rubi, âmbar e carbono | Raios duplos de bronze, splitter frontal, difusor e extensões nas lâminas traseiras | 1,32 s até o limite |

Os tempos são parâmetros do sintetizador. A faixa simulada vai de 4.800 a 36.000 rpm. A tecla **K** fixa a iluminação e a configuração aerodinâmica de boost, enquanto **A** controla a rotação e o áudio. Os sons só começam depois de uma ação do usuário.

## Como inspecionar e exportar

Arraste para girar e use a roda do mouse para aproximar. Para deslocar, arraste com Shift ou com o botão direito. No celular, use um dedo para girar e dois para deslocar e ampliar. Se o navegador não conseguir iniciar o WebGL, há 18 vistas estáticas incorporadas, seis por versão.

| Atalho | Função |
| --- | --- |
| S · C · Y | Alternar entre as versões, voltar à Normal ou escolher Ember |
| 1 · 2 · 3 · 4 | Frente em três quartos, perfil, traseira e topo |
| 5 · 6 · 7 · 8 | Central eletrônica, turbina aberta, escapes e par de sensores |
| 9 · 0 · T · J | Frontal, telemetria, núcleo eletrônico e lâminas traseiras |
| X | Exposição com cúpulas elevadas, tampa aberta e lâminas inclinadas |
| D · O · Z · V | Abrir as cúpulas, abrir a tampa, mover as lâminas ou ocultar o vidro |
| W · I | Alternar rodas ou remover e recolocar o kit de uma variante |
| A · K · N | Segurar para acelerar, alternar o boost ou emitir um sinal eletrônico |
| L · H · U · B | Farol baixo, alto, posição e freio enquanto se mantém B pressionada |
| P · G | Salvar a vista sem interface em PNG ou o veículo na configuração atual em GLB |
| M · Esc · F | Ocultar controles, voltar a exibi-los ou alternar a tela cheia |
| Setas · + · − | Girar, ampliar e reduzir |
| Espaço · R | Voltar à vista inicial ou também fechar os painéis e desligar luzes e boost |

As amostras de tinta usam a decoração da versão Normal. Selecionar uma variante recupera as rodas e acessórios próprios dela. É possível combinar, por exemplo, as rodas CM6 com o kit da Ember e exportar a escolha com **G**.

O arquivo GLB guarda a geometria, os materiais, as texturas e a pose escolhida. O cenário, as interações e o áudio são recursos do HTML. Para visualizar glTF em outra cena, importe o modelo com GLTFLoader e use um mapa de ambiente para os reflexos. O eixo Y aponta para cima, a frente aponta para −X e o solo está em Y igual a zero.

## Desenvolvimento

Com Node.js 22 ou mais recente, execute a partir da raiz deste projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

O primeiro comando requer as dependências em cache ou uma conexão com o registro npm. O build usa esbuild e grava o HTML autônomo em `dist/`. A pasta `posters/` contém as vistas WebP incorporadas pelo build. Para verificar os modelos junto com a interface e os sons, extraia `rd-02-modelos.zip` na raiz do projeto, mantendo os seis GLBs sob `dist/`. Os arquivos com sufixo `-exposicao` contêm a pose aberta. Sem os GLBs, o teste dos modelos é marcado como ignorado.

### Onde editar

- `src/car.ts` monta as peças, seleciona rodas e acabamentos e expõe os controles do modelo.
- `src/chassis.ts` define a célula central, as cúpulas e os suportes telescópicos.
- `src/aero.ts` gera os perfis das aletas, os painéis laterais e a cauda dividida. `src/marks.ts` desenha os adesivos com Canvas 2D.
- `src/nose.ts` contém o emblema, os projetores e a grade. `src/tail.ts` gera os compressores, a tampa e os bocais.
- `src/core.ts` constrói as ópticas, a eletrônica e a telemetria. `src/wheels.ts` contém as rodas, os freios e os braços de suspensão.
- `src/geometry.ts` e `src/surfaces.ts` reúnem as ferramentas para criar superfícies e materiais. `src/occlusion.ts` calcula o sombreamento de contato nos vértices.
- `src/light.ts` e `src/road.ts` definem os ambientes. `src/main.ts`, `src/index.html` e `src/style.css` controlam as câmeras, os atalhos e a interface.
- `src/rev.ts` sintetiza o som em tempo real com Web Audio. As três gravações em `audio/` são exemplos estéreo de cinco segundos, em PCM de 16 bits a 48 kHz, com 2,72 segundos de aceleração seguidos de alívio.

### Integrar o gerador a uma cena existente

O trecho a seguir pressupõe um navegador com Canvas 2D e uma instância de THREE.Scene chamada `scene`. A cor passada a `setPaint` controla a carroceria Normal. As alternativas usam paletas próprias.

```ts
import { buildRD02 } from './src/car'

const drone = buildRD02()
drone.setPaint(0x12161a, 0.57, 'ion')
drone.setWheels('ion')
drone.setKit(true)
drone.openDoors(1) // 0 fecha as duas cúpulas e 1 eleva e abre
drone.setHood(false) // false abre a tampa da turbina
drone.raiseSpoiler(1)
drone.setRPM(24000, 0.62)
drone.setBoost(1)
scene.add(drone.car)
```

### Renderização de estúdio

Com os modelos em `dist/` e o Blender 4.3 disponível no terminal, execute um destes comandos na raiz do projeto.

```sh
blender -b -P render/studio.py -- normal 1440 26
blender -b -P render/studio.py -- ion 1440 26
blender -b -P render/studio.py -- ember 1440 26
```

Os parâmetros numéricos são a largura e o número de amostras. Acrescente `front` ou `rear` depois deles para escolher o ângulo. A pasta `render/` recebe a imagem. O Cycles usa iluminação de estúdio própria e o resultado varia em relação à prévia WebGL. As três imagens finais receberam redução de ruído. A galeria separada reúne uma imagem de estúdio de 1440 × 810 e 18 vistas de 1920 × 1080 por configuração.
