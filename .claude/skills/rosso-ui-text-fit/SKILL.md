---
name: rosso-ui-text-fit
description: Garantir que textos de tela, HUD, menus, cartões e capa de revista do Rosso Coast cabem inteiros (sem cortar, sem quebrar números) em qualquer resolução e com os nomes mais longos. Use quando o usuário disser que algo "aparece cortado", "não cabe", "quebra a linha", ou ao criar uma tela ou cartão novo com texto.
---

# Texto que cabe

## Como o projeto dimensiona

- **Unidades da caixa:** telas e capa usam unidades de container query (`cqh`/`cqw`) para escalar com a caixa. Uma fonte em `cqh` cresce com a **altura**: numa caixa estreita, um título largo passa da borda.
- **CSS:** fica em `src/styles/` (um arquivo por tela). A capa e as onomatopeias estão em `src/styles/cover-sfx.css`.
- **Fontes de exibição:** Dela Gothic One, Saira, Barlow Condensed, DSEG7 e outras. Elas carregam depois do primeiro layout, e a largura muda quando a fonte chega.

## Padrão (o que resolveu o R285, "STREET ANGLE" cortado)

1. **Uma linha onde a quebra estraga.** Títulos, números com unidade ("4.210 m"), pontuação e o nome do carro levam `white-space: nowrap`.
2. **Tamanho base que cabe no pior caso medido.** Exemplo: 11,2cqh em vez de 15cqh no título da STREET ANGLE.
3. **Ajuste em JS como rede de segurança:**
   - meça o título ao abrir e **de novo quando as fontes carregam** (`document.fonts.ready`);
   - se `offsetWidth` passar do `clientWidth` do pai, reduza a fonte proporcionalmente (`fitMastheads` em `src/ui/coverShot.ts`, com `data-fit` guardando o tamanho base).
4. **Elementos decorativos encolhem, o texto não.** O código de barras usa `flex: 0 1 auto; min-width; overflow: hidden`, e as barras internas, `flex: none`.
5. **Alinhamento:** em linhas flex, `align-self: flex-start` evita que um item estique e empurre o vizinho para fora.
6. **Informação primeiro:** numa linha que pode ganhar reticências, o dado vem antes do rótulo. Assim o corte cai no rótulo: `HI-SCORE 000000 · MIAMI NIGHT RUNNERS`, e não `… · HI-SCORE 00…` (R286).
7. **Faixa que cresce para o lado livre:** uma faixa de texto sobre outro elemento é ancorada pela borda que encosta nele (`bottom` em vez de `top` + `height`), com `min-height`. Um texto longo pede mais linhas (`line-clamp`) e a faixa cresce para cima, sem cobrir o carrossel (faixa de instrução dos menus, R286).

## Casos de teste obrigatórios

Os textos mais longos que o jogo aceita:

| Campo | Exemplos |
| --- | --- |
| Piloto | `WWWWWWWW` e `MMMMMMMM` (8 letras largas) |
| Carro | `Lamborghini Countach 25th Anniversary`, `Nissan Skyline GT-R V-spec II (R34)` |
| Circuito | `HANAFUBUKI TOUGE` |
| Números | 9.999.999 pontos, drift 99.999 |
| Manchetes | As do OUTRUN (`NAMELESS LEADER GOES DOWN`, `エージェント・ホイール撃破`, `TROUBLE & DOUBLE DOWN`; o AGENT NITRO II saiu do jogo no R339) |

Teste em **1280 × 720, 1920 × 1080 e 1024 × 768**. Telas de celular recebem o aviso de compatibilidade e não têm layout próprio.

## Verificar

- **Headless** (skill `rosso-headless-test`):
  - `node development/headless/run.mjs cover` monta a capa com os casos longos nas duas revistas e lista cada texto que passa da borda;
  - `--cases=<json>` testa outros textos;
  - `menus` faz o mesmo nas telas do título ao setup. Ele ignora o que fica de fora de propósito: a marca d'água vazada e os cartões laterais dos carrosséis. Passe `ignore` ao `clippedText` para casos assim.
- **Na API:** `clippedText(game, raiz, {boxSelector, untilt})` mede os textos de qualquer caixa. O `untilt` desfaz a rotação da capa antes de medir.
- **Teste de unidade:** `tests/cover.test.ts` cobre o ajuste da capa. Para uma tela nova, um teste que confira `nowrap` e o tamanho base no CSS evita regressão.
- **Olhe as capturas:** medir não basta, porque um texto pode caber e ainda cobrir outro elemento.

## Lições

- **R285:** o título da STREET ANGLE em 15cqh media 580 px num cabeçalho de 451 px. A capa mostrava "STREET ANG".
- **R286:** a primeira rodada do cenário `menus` achou mais dois cortes, que nunca tinham sido reclamados:
  - o recorde do cartão da licença ("HI-SCORE 00…");
  - a descrição da Ferrari na tela de montadora, cortada em 1280 × 720 e mais ainda em 1024 × 768.
- Rode `menus` e `cover` nas três resoluções sempre que mexer em texto de tela. Em 4:3 a tela é mais estreita em unidades `--u`, então o que cabe em 16:9 pode não caber.
- **R298, nome trocado:** RACE BATTLE virou POINT-TO-POINT, e o nome japonês dobrou (レースバトル → ポイント・トゥ・ポイント). Três coisas apareceram:
  - a faixa japonesa do VS, com fonte fixa de 34px, quebrou em duas linhas em 1024 × 768. O `clippedText` não acusou, porque só mede esquerda e direita. Agora a faixa é `nowrap` com `fitBand` (`src/ui/versusScreen.ts`), e o cenário `duel-screens` confere linhas e topo;
  - as fontes do jogo são subconjuntos: um caractere japonês novo pode cair numa fonte do sistema. Confira com o cenário `glyphs --text=…`. O subconjunto junta os caracteres de `src/`, e `development/assets/prepare-fonts.mjs` o refaz;
  - sobreposição não é corte: o card da tela GAME ficava embaixo do cartão do carro em telas mais estreitas que 16:9 (só ficava livre a partir de 178u de largura), e o título aparecia como "-TO-POINT". Nenhuma medida pega isso; só a captura.
- **Folha de contato:** até o R298, `sheet.mjs` cortava as capturas 4:3 para 16:9, e o topo parecia cortado sem estar. Agora ela encaixa a imagem inteira.
- **R300, nome de carro na caixa do rival:** `MAZDA RX-7 TYPE R (FD3S)` passava 20 px da caixa (184 em 164) e saía com reticências; o mais longo do elenco, `TOYOTA SPRINTER TRUENO GT-APEX`, tem 30 letras. Três lições:
  - liste os textos mais longos que o jogo de fato gera (um `tsx` rápido sobre `RIVALS` e `carTitle`) em vez de chutar;
  - para quebrar em duas linhas, use `white-space: normal` com `line-clamp: 2`. O navegador quebra depois de um hífen ("RX-" / "7"): ponha um word joiner depois de cada hífen (`replace(/-/g, '-⁠')`). Ele não ocupa espaço e não precisa de glifo na fonte;
  - escreva caracteres invisíveis sempre como escape (`⁠`) no código. Um script de edição gravou o caractere de verdade, e o arquivo parecia igual.
- **R301, menus em níveis:** com submenus, cada página é uma tela nova para medir. O cenário `pause` entra em cada nível com ENTER, volta com ESC e mede o texto cortado em cada um. No 4:3, `.cab-steps` e `.cab-keys` ficam ocultos de propósito (regra `max-aspect-ratio: 4 / 3` em `cabinet.css`); o caminho da pausa é a exceção.
- **R302, nome trocado:** ao renomear um jogo, procure o nome antigo em todo o `src/` (rótulos, nome japonês da faixa do VS, resultado, card central) e prenda isso num teste que varre os arquivos. A troca para OUTRUN também achou um texto que tinha ficado para trás no R300 (o card do POINT-TO-POINT ainda falava do cabo de guerra): releia os cards dos jogos vizinhos. Confira a fonte japonesa nova com o cenário `glyphs` (アウトラン estava nos três subconjuntos).
- **R303, tela com orçamento vertical:** numa tela com várias faixas (card, faixa de instrução, arco de placas, volante, pedais), escreva o orçamento em `u` num comentário do CSS e prenda num teste que leia as variáveis (`--dial-pivot`, `--wheel-y`…) e confira que nenhuma faixa invade a outra, até o 4:3. O rodapé escuro (z-index 6) cobria o cubo do volante; nesta tela ele abre no meio (gradiente transparente) e mantém as pontas escuras para as teclas e os créditos.
- **R309, medir dentro do cartão:** o `menus` só olhava a borda da tela. Agora mede também o texto dentro do cartão do jogo, do quadro do circuito e do percurso e da ficha do carro (`clippedText(game, '.cab-spec')`). Os cartões de trás de um carrossel (`.cab-game-info:not(.front)`) entram no `ignore`, porque ficam fora da tela de propósito.
- **R309, fonte nova muda a largura:** trocar a fonte e a cor de um cartão deixou o recorde do piloto 2 px maior que a caixa (`scroll 176>174`). Depois de mudar a tipografia, rode o `menus` nas três resoluções antes de olhar o resto.
- **R311, `scrollIntoView` rola o que não deveria:** com `inline: 'center'`, o navegador rola todos os ancestrais roláveis. Quando a fileira de abas não consegue centralizar uma aba perto da ponta (4:3), ele rola o menu inteiro para o lado (~45 px, com a borda preta aparecendo). Role só a fileira: `row.scrollLeft += centroDaAba - centroDaFileira`. Em 4:3, a fileira que não cabe esmaece nas pontas (`mask-image`) em vez de parar em meia aba.
- **R313, etiqueta fora da caixa:** o `clippedText` pula o texto que está todo fora da caixa, então um nome posto em cima do cartão (`bottom: 100%`) nunca aparece como cortado. Meça à parte: a largura do nome contra a do próprio cartão, em todos os cartões e não só nos visíveis (o cenário `garage` faz isso com os 49 carros e falha se algum passar ou ganhar fundo). Para o nome caber, encurte o texto (campo `short`, até 11 letras) e alargue um pouco o cartão, sem baixar a fonte.
- **R315, carrossel com o escolhido maior:** aumentar só o `scale` do escolhido faz ele encostar nos vizinhos. Afaste os outros pela distância (`--slot` e `--dist` do `layoutRing`): `translateX(calc(var(--slot) / max(1, var(--dist)) * (primeiro + (var(--dist) - 1) * passo)))`, e confira na conta (num teste) que o de fora ainda cabe na metade de uma tela 4:3 (66,5u).
- **R320, fileira de ponta a ponta em 4:3:** um passo fixo em `--u` deixou 9 px de barra vazia em cada ponta em 1024×768, porque a metade da tela 4:3 tem 4,5 passos de 14,8u e a borda caía entre dois cartões (em 16:9 são 6,0). Quando um elemento precisa ser cortado pela borda em qualquer formato, calcule o passo pela largura (`src/ui/stripLayout.ts`: um número inteiro de passos em cada metade) e faça a largura do cartão seguir o passo. Confira as pontas (`left ≤ 0`, `right ≥ innerWidth`) no headless nas três resoluções.
- **R322/R323, filho inclinado ao contrário:** as placas (`.cab-plate`) inclinam a caixa e o `cabinet.css` inclina os filhos ao contrário (`.cab-plate > *`, skewX 12°). Um cartão reto que reusa `.cab-plate` vira losango por dentro; zere o `transform` dos filhos nesse cartão.
- **R332, papel por cima do 3D:** o papel prateado dos menus (`.cab-root::before`) lava a cena 3D atrás. Numa tela onde o 3D é o assunto (o estacionamento do rival), limite o papel à barra do título.
- **R331, colisão de nome de classe:** o cartão de escolha da pausa usava `pz-choice`, a mesma classe dos botões da lista de escolhas, e herdava o layout deitado deles. Prefixe as variantes (`pz-card-${kind}`) e procure o seletor no CSS inteiro antes de dar nome a uma classe nova.
- **R336, painel fora do centro:** a animação de entrada das telas (`cab-board-in`) anima `translate`, que substitui um `translate: -50%` próprio. Centre com `left: 0; right: 0; margin: 0 auto; width: …`.
- **R337, folha de estilo nova:** o `wangan.css` tem de ser o último `<link>` do `src/index.html` (teste do R309). Uma folha nova entra antes dele, com classes próprias (`.ct-…`) que não dependem da ordem.
- **R337, coluna centrada com muitos blocos:** além do corte, confira a sobreposição: o cenário `continue` mede as caixas visíveis dos blocos (`.ct-tag`, `.ct-ask`, `.ct-count`…) duas a duas e acusa as que se cruzam. Em 4:3 a altura em `--u` é a mesma do 16:9, então o que cabe em altura em 720p cabe em 768; a largura é que aperta (133u).
- **R340, reticências que a medida não vê:** o `scrollWidth` é arredondado. Um apelido de 164,4 px numa caixa de 164 px passa no `clippedText` e mesmo assim termina em "…" ("LADY KNUCK…" no quadro do rival). Meça a largura do texto com um `Range` (`range.selectNodeContents(el)` e `getBoundingClientRect().width`, dividindo pela escala do elemento) e deixe 1 px de folga.
- **R340, encolher em passos:** o `letter-spacing` em px não diminui com a fonte. Um corte proporcional único pode ficar um pixel acima: reduza em passos até caber (`fitNick` em `src/ui/battleHud.ts`, `fitLines` em `src/ui/versusScreen.ts`).
- **R340, caixa escondida ao abrir:** o HUD do duelo é montado ainda escondido, com `clientWidth` 0, e a medida não faz nada. Um `ResizeObserver` no texto mede de novo quando ele ganha tamanho. Meça também em `document.fonts.ready`.
- **R340, nomes novos:** a cada lote de rivais, rode `rival-select` (todos os rivais, nas três resoluções) e `duel-screens --rival=<o apelido mais longo>`. TROUBLE & DOUBLE, com 16 letras, é o pior caso do quadro do rival e da placa do VS.
- **R341, folha carregada depois:** o `wangan.css` vem depois do `cabinet.css` e dá a face do R319 (branco com contorno preto) a todo `.cab-root .cab-credit`, inclusive no título. Uma regra de mesma especificidade no `cabinet.css` perde. Para o crédito escuro na faixa clara do título, foi preciso uma classe a mais (`.cab-root .cab-title-credit .cab-credit`). Ao pôr um texto sobre um fundo novo, confira a cor calculada no headless.
- **R353, texto que entra animado:** as frases de drift entram com `transform: scale` e inclinação. Um transform não muda o `offsetWidth`, então a medida para o ajuste vale antes do reflow que reinicia a animação. `callFontScale(largura, tela, lado)` em `src/ui/driftCall.ts` é puro e testado: ele encolhe até 48% da tela no lado e até 90% no meio (`CALL_FIT`). Limpe o `style.fontSize` antes de medir, senão a frase seguinte herda o tamanho encolhido da anterior.
