# Anthracite • Silencerz

Abra `dist/anthracite.html` no navegador. O visualizador funciona offline e inclui as três versões. Para começar, arraste o carro, pressione **S** para comparar as pinturas e **X** para levantar a cúpula, a tampa do motor e as duas aletas traseiras. A câmera **6** aproxima o motor. Segure **A** para ouvir a subida de giro e observar as oito borboletas de admissão.

As proporções foram desenhadas por observação de fotos da miniatura, incluindo o [catálogo de 2005 dos Silencerz](https://catalog.hwcollectorsnews.com/SeriesDefinitions/Details/1422). Use a entrada Anthracite G8125 para comparar os cinco ângulos. A escala, o interior, a abertura das peças, o motor e a iluminação são interpretações para esta coleção. Este é um estudo independente. As variantes Veil e Solar são autorais.

## Versões

| Versão | Pintura | Detalhes específicos |
| --- | --- | --- |
| Normal | Prata polar, violeta e cromo | Laterais com trilhas de circuito, rodas CM6 de seis raios e cubos vermelhos |
| Veil | Grafite acetinado e turquesa | Discos com 20 aberturas, guias de luz, soleiras e aletas auxiliares |
| Solar | Laranja e marfim | Rodas forjadas com raios em Y, pneus lisos, splitter, defletores e placas nas aletas |

É possível usar o kit Solar com as rodas da Normal. Pressione **Y** e **W** para montar essa combinação, depois **G** para salvá-la. O botão de acessórios aparece nas versões Veil e Solar. As seis amostras de tinta usam a decoração Normal. Ao escolher outra versão, o visualizador restaura as rodas e o kit correspondentes.

## Navegação

No computador, arraste para girar. Use a roda do mouse para o zoom e arraste com Shift ou com o botão direito para deslocar a câmera. No celular, arraste com um dedo ou use dois para ampliar e deslocar. Se o navegador não conseguir iniciar o WebGL 2, o HTML oferece seis imagens de cada versão para consulta.

| Tecla | Ação |
| --- | --- |
| S, C, Y | Alternar versões, voltar à Normal ou escolher Solar |
| 1, 2, 3, 4 | Frente em três quartos, perfil, traseira e vista superior |
| 5, 6 | Examinar cabine e motor com as respectivas tampas abertas |
| T, 0, 8 | Posição do piloto, instrumentos e banco com cinto de quatro pontos |
| 9, 7, J | Frente, escapes e aletas |
| X | Modo exposição |
| D, O, Z | Abrir cúpula, abrir motor e levantar as aletas separadamente |
| V | Alternar a visibilidade dos vidros móveis |
| W, I | Trocar rodas e alternar o kit da variante |
| A, K, N | Segurar para acelerar, alternar boost e tocar o sinal eletrônico |
| L, H, U, B | Faróis, luz alta, lanternas e luz de freio enquanto segura B |
| G, P | Exportar a configuração atual em GLB ou a vista sem a interface em PNG |
| M, Esc, F | Esconder controles, exibi-los e alternar tela cheia |
| Setas, +, − | Girar, ampliar e reduzir |
| Espaço, R | Voltar à primeira câmera ou também fechar os painéis e apagar as luzes |

O acelerador atua sobre o som, o painel, a admissão e os efeitos dos escapes. O carro permanece no estúdio. O boost controla a iluminação e a resposta visual do motor. A escala do conta-giros vai de 950 a 8.600 rpm simulados. Cada variante tem uma curva própria de aceleração e alívio sintetizada com a Web Audio API. Em `audio/` há amostras estéreo de cinco segundos a 48 kHz. O mapa do painel é ilustrativo.

## Projeto

Com Node.js 22 ou mais recente, execute na raiz do projeto.

```sh
npm ci
npm run check
npm run build
npm test
```

A instalação requer acesso ao registro npm ou dependências já armazenadas em cache. O build usa esbuild e incorpora a biblioteca, as texturas geradas por código e as vistas WebP de `posters/` em um único arquivo. Somente o HTML é necessário para abrir o carro no navegador. Para rodar a suíte adicional de geometria, extraia o pacote de modelos na raiz, preservando a pasta `dist/` com os seis GLBs.

### Onde editar

| Arquivo em src | Responsabilidade |
| --- | --- |
| profile.ts | Estações da carroceria, dimensões dos arcos, largura e altura da cúpula |
| chassis.ts, flanks.ts | Monocoque, para-lamas, entradas laterais, superfícies móveis e articulações |
| nose.ts, tail.ts | Ópticas, defletores, escapes e difusor |
| graphics.ts | Emblema, circuitos e grafismos de cada lado |
| core.ts, engine.ts, rev.ts | Interior, motor, instrumentos dinâmicos e síntese sonora |
| wheels.ts | Três conjuntos de rodas, pneus, discos e pinças |
| car.ts, geometry.ts, surfaces.ts | Montagem, materiais, curvas paramétricas e agrupamento de peças |
| occlusion.ts, light.ts, road.ts | Oclusão nos vértices, reflexos e cenários |
| main.ts, index.html, style.css | Câmeras, comandos e exportação |

### Integração

Use `buildAnthracite()` de `src/car.ts` em uma aplicação Three.js com DOM. A propriedade `car` contém a hierarquia. Os métodos `setPaint`, `setWheels` e `setKit` são independentes. Um exemplo mínimo para uma cena já configurada é

```ts
import { buildAnthracite } from './src/car'

const model = buildAnthracite()
model.setPaint(0x1d242b, 0.647, 'veil')
model.setWheels('veil')
model.setKit(true)
scene.add(model.car)
```

Os GLBs são poses estáticas com materiais e texturas incorporados. O eixo Y aponta para cima, a frente aponta para −X e o solo fica em Y igual a zero. No Three.js, use GLTFLoader e iluminação de ambiente para os reflexos. As funções do visualizador e o áudio ficam no HTML. Cada GLB preserva os grupos Canopy, EngineHatch e Wing. O sufixo `-exposicao` identifica as poses abertas.

### Imagens de estúdio

Com o pacote de modelos extraído, execute no diretório do projeto usando Blender com Cycles.

```sh
blender -b -P render/studio.py -- normal 1440 26
blender -b -P render/studio.py -- veil 1440 26
blender -b -P render/studio.py -- solar 1440 26
```

Os números definem a largura em pixels e a quantidade de amostras. Adicione `front` ou `rear` no final para escolher a câmera. O script grava as imagens em `render/`. O estúdio do Blender possui iluminação própria e trata a transparência da cúpula em uma única superfície. As prévias finais receberam redução de ruído. A galeria separada reúne uma imagem de estúdio em 1440 × 810 e 18 vistas WebGL em 1920 × 1080 por versão.
