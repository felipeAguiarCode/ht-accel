# Correção de cor e gradação dentro do tone mapping, e bloom que não estoura

> **Área:** GPU do quadro · **Pedidos:** R406, R407, R408 · **Código:** `src/render/colorGrade.ts`, `looks.ts`, `bloom.ts`, `post.ts`

## O problema

- Correção e gradação de cor costumam ser um passe de tela inteira a mais. Na qualidade leve o jogo desenha direto na tela, sem passes, e ficaria sem elas.
- O bloom padrão do three.js soma o brilho à imagem: em volta do sol e das luzes sobrava uma mancha branca.

## A técnica

**Cor.** O three.js entrega um valor a todo shader com tone mapping: a exposição. Aqui esse valor virou uma matriz 4 × 4 com o visual inteiro (balanço de branco, exposição, contraste, vibração, cor das sombras e das luzes, nível do preto). A função de tone mapping faz, nesta ordem:

1. correção do lugar e da hora: exposição e balanço de branco;
2. curva neutra, que dobra as altas luzes sem mudar o matiz;
3. contraste em S em volta de um pivô;
4. vibração, que reforça as cores apagadas e quase não toca nas vivas;
5. sombras e luzes com temperaturas diferentes, e o preto um pouco levantado.

**Bloom.** Três limites:

- a luz entra no brilho por um joelho suave abaixo do limiar, em vez de um corte;
- cada pixel doa no máximo um valor fixo de luz;
- o brilho entra por mistura *screen* (`imagem · (1 − brilho) + brilho`), que não passa do branco.

Os cinco anéis do bloom têm pesos parecidos, então o halo é largo e se mistura ao ar.

## Como está no jogo

- **`looks.ts`** guarda um visual por circuito, com pontos ao longo da pista. `lookAt` mistura entre eles sem degrau. Garagem, menus e retratos usam `STUDIO_LOOK`, quase neutro.
- **`colorGrade.ts`** troca o trecho de tone mapping do three.js antes do primeiro shader ser compilado. `gradeColor` faz a mesma conta em TypeScript, para os testes.
- **O último passe** também escurece os cantos (18%) e quebra os degraus do céu em 8 bits com um ruído de menos de um nível.
- **HUD e menus** são HTML e não passam por nada disso.

## Números

O custo foi medido junto com o do céu: de 0 a 1,3 ms por quadro no total. A tabela está em [Céu HDRI pintado por shader](procedural-hdri-sky.md#números).

Parcela da tela em branco puro contra o sol, antes → depois: Forja Solar 5,69% → 1,88%, Reino do Vulcão 2,95% → 0,47%, Anel do Âmbar 3,45% → 0,75%. O preto puro ficou em no máximo 0,03% nos circuitos antigos e 0,10% nos três reinos novos.

## Como verificar

- `tests/color-look.test.ts`: o visual muda sem degrau, a curva mantém a ordem dos tons, pretos têm detalhe, brancos não estouram, as cores do jogo continuam reconhecíveis e o brilho nunca chega ao branco.

## Limites

- Um material com `toneMapped: false` fica fora da gradação.
- Na qualidade leve não há bloom nem cantos escuros, porque ela não tem passes de imagem.
- O three.js procura o uniform pelo nome. Numa atualização da biblioteca, confira `installGrade`: ele depende do texto de `tonemapping_pars_fragment`.
