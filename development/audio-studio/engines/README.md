# Trechos de motor

Cada um dos doze carros veio com um programa de som próprio (`source-assets/procedural-cars/vehicles/<id>/src/rev.ts`). O `render-imported.mjs` roda esse programa no Chrome, sem tempo real, e grava três rotações em ciclo e uma acelerada por variante. Na pista, o jogo passa de um trecho ao vizinho com uma transição suave, e o acelerador modula volume e filtro.

```sh
npm run engines                        # todos
npm run engines -- --only=bassline     # um carro
```

Precisa do Chrome e do FFmpeg. A saída é `dist/assets/audio/engine/procedural/`, com o `index.json`. A compilação do jogo usa os arquivos já feitos.

`npm run engines:preview -- --car=bassline` gera uma prévia sintética de desenvolvimento em `development/output/engines/`.
