# Bassline • Shirako Takamoto

Abra `dist/bassline.html` no navegador. Use **7** para olhar a caçamba e **K** para ouvir a faixa. Com a música ligada, tecle **S** para comparar as três versões. A tecla **3** mostra a traseira e **T** leva ao banco do piloto.

O HTML traz o carro, a interface, os ambientes e os sintetizadores. Funciona offline com WebGL 2 e Web Audio. Se o navegador bloquear WebGL 2, o visualizador mostra seis fotografias por versão. No celular, abra o arquivo em um navegador com suporte a JavaScript e use o botão **Som**.

## As três versões

| Seleção | Carroceria e rodas | Som original deste projeto |
| --- | --- | --- |
| Normal • Teku | Branco pérola, grafismos azuis e laranja, CM6 de seis raios, flancos azuis e asa branca | `audio/teku.wav` • 126 BPM |
| Pulse | Violeta, ciano e magenta, rodas de cinco raios, dois tweeters adicionais e barras luminosas na grade e na traseira | `audio/pulse.wav` • 114 BPM |
| Apex | Laranja e azul-marinho, número 09, rodas de dez raios, splitter dianteiro, difusor e grades tubulares nos dois alto-falantes maiores | `audio/apex.wav` • 156 BPM |

A Teku é uma interpretação do carro do Shirako em escala de automóvel. As proporções e os detalhes de engenharia foram estimados. Pulse e Apex são criações para esta coleção. Os emblemas e as faixas foram redesenhados com curvas em código. O motor e a música são sintetizados. O equalizador do painel segue a intensidade programada da batida. A distribuição das frequências é ilustrativa.

## Comandos

Arraste o carro para girar a câmera. Use a roda do mouse para aproximar. Segure Shift ao arrastar ou use o botão direito para deslocar a câmera. No celular, mova dois dedos para deslocar e faça uma pinça para ajustar a distância.

| Tecla | Ação |
| --- | --- |
| S · C · Y | Alternar as versões, escolher Teku ou escolher Apex |
| 1 · 2 · 3 · 4 | Frente em três quartos, perfil, traseira e topo |
| 5 · 6 · 7 · 8 | Cabine, motor, som da caçamba e bancos |
| 9 · 0 · T · J | Frente de perto, instrumentos, visão do piloto e asa |
| K | Ligar ou desligar a música. Começa desligada |
| A · N | Segurar para acelerar o V10 ou tocar a buzina com N |
| X | Modo exposição com portas e capô abertos e asa inclinada |
| D · O · Z · V | Portas, capô, inclinação da asa e visibilidade dos vidros |
| W · I | Trocar rodas ou alternar os acessórios das versões Pulse e Apex |
| Q · E | Virar as rodas dianteiras. Repita para centralizar |
| L · H · U · B | Farol baixo, alto, lanternas de posição e freio enquanto segura B |
| P · G | Salvar PNG sem interface ou baixar um GLB da configuração atual |
| Setas · + · − | Orbitar, aproximar ou afastar |
| Espaço · R | Voltar à vista inicial ou também fechar a carroceria e centralizar a direção |
| M · Esc · F | Esconder a interface, recuperá-la ou alternar a tela cheia |

Selecione **Serra** para fotografar com os faróis acesos ao anoitecer. **Estúdio** recupera o fundo neutro. As amostras de cor usam os grafismos da Teku. Ao trocar de versão, o visualizador restaura o jogo de rodas e o kit próprios dela.

## Projeto TypeScript

Use Node.js 22 ou superior com npm. A instalação das dependências requer a internet ou um cache local.

```sh
npm ci
npm run check
npm run build
npm run audio
npm test
```

A compilação atualiza `dist/bassline.html`. O comando de áudio recria os três WAVs PCM de 16 bits a 32 kHz. Cada loop estéreo tem oito compassos de quatro tempos. O navegador gera o mesmo áudio a partir de `src/beats.ts` sem ler arquivos externos. Para ajustar o arranjo, edite `scores`, execute novamente os comandos de áudio e compilação e atualize as referências de BPM na interface e nos testes.

### Onde editar

- `src/car.ts` monta o carro, os pivôs e os materiais de cada versão.
- `src/profile.ts`, `src/body.ts`, `src/canopy.ts`, `src/nose.ts` e `src/tail.ts` definem a silhueta, a cabine e os dois para-choques.
- `src/hood.ts`, `src/power.ts` e `src/wheels.ts` controlam o capô, o V10, as rodas, a suspensão e os freios.
- `src/graphics.ts` desenha os adesivos das portas, do capô e do teto.
- `src/soundstage.ts`, `src/cabin.ts` e `src/display.ts` definem a caixa acústica, o interior e os mostradores.
- `src/beats.ts` gera a música e os pulsos que movimentam os cones. `src/rev.ts` sintetiza o motor e a buzina.
- `src/main.ts` controla a câmera, as interações, o ambiente e as exportações. A estrutura da interface fica em `src/index.html` e `src/style.css`.

### Uso em outra cena Three.js

O modelo usa o eixo Y para cima, a frente aponta para −X e a lateral do piloto fica em +Z. O gerador usa Canvas 2D para criar as texturas e precisa de um navegador. Use luz ambiente e um mapa de reflexos para os materiais metálicos.

```ts
import { buildBassline } from './src/car'

const car = buildBassline()
car.setPaint(0xf6f8ff, 0.32, 'pulse')
car.setWheels('pulse')
car.setKit(true)
car.setHood(true) // true mantém o capô fechado
car.openDoors(0)
car.raiseSpoiler(0)
car.setBass(0.75) // valor entre 0 e 1
scene.add(car.car)
```

### GLB, testes e fotos

Para trabalhar com modelos prontos, extraia `bassline-modelos.zip` na raiz do projeto, mantendo os seis GLBs em `dist/`. Há dois arquivos por versão, um fechado e outro com o sufixo `-exposicao`. Cada GLB armazena uma pose estática, com materiais e texturas incorporados. O ambiente, os comandos e o som pertencem ao visualizador. Use `GLTFLoader` para importar os modelos diretamente.

Os testes verificam o HTML e os WAVs. Quando os seis modelos estão presentes, também conferem os materiais, os pneus, os cinco alto-falantes, as peças de cada variante e os ângulos de portas, asa e capô.

Para renderizar uma foto no Blender 4.3 com Cycles, execute a partir da raiz do projeto, com os GLBs instalados.

```sh
blender -b -P render/studio.py -- normal 1440 28
blender -b -P render/studio.py -- pulse 1440 28
blender -b -P render/studio.py -- apex 1440 28
```

Os números controlam a largura e as amostras. Por padrão, a foto da Apex destaca a traseira. Acrescente `front` ou `rear` após a contagem de amostras para selecionar o ângulo em qualquer versão. A saída fica em `render/`. A iluminação e os reflexos do Cycles diferem do WebGL. As fotos de estúdio distribuídas passaram por redução de ruído. O álbum separado reúne 18 capturas WebGL em Full HD e uma imagem de estúdio de 1440 × 810 por versão.
