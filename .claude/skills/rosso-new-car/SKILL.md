---
name: rosso-new-car
description: Integrar carros originais da Garagem procedural ao Rosso Coast com carregamento sob demanda, variantes, animações e acerto de corrida.
---

# Adicionar um carro

O Evo VI do Haruna é a referência. Em `C:/apps/coast/Haruna/src/evo.js`, confira a carroceria, a geometria reutilizada nas rodas e o controle independente de luzes. Em `src/scene.js`, veja como o jogo constrói somente os carros em uso e reaproveita o jogador e o rival nos reinícios.

## Fonte e cadastro

1. Identifique geração, chassi, acabamento e especificações na fonte. Use o projeto entregue em `_to_import` ou a fábrica correspondente em `C:/apps/coast/asset-cars/assets-cars/<id>`. Registre autoria e revisão, ou o SHA-256 da fábrica para um pacote local. Para material de terceiros, siga a skill `rosso-assets-licensing`.
2. Copie os módulos originais de `src`, `car.json` quando fornecido e as dependências compartilhadas em `source-assets/procedural-cars`. Preserve a geometria, as texturas, o acabamento, a hierarquia e os jogos de rodas autorais. Para um visualizador independente, ligue a fábrica e as funções das peças ao adaptador em `source-assets/procedural-cars/adapters` e registre a entrada em `scripts/procedural-cars.mjs`.
3. Cadastre a ficha em `src/content/proceduralGarage.ts`. Use o ID da fonte, as dimensões e marchas do carro e um som do mesmo tipo de motor. Atualize `dist/assets/vehicle-credits.json`, `dist/assets/VEHICLE_CREDITS.txt` e a procedência em `source-assets/procedural-cars/SOURCE.md`.

## Integração

- Carregue o módulo sob demanda. Dê a cada carro ativo seu próprio estado de pintura e movimento, reaproveite instâncias nos reinícios e libere recursos na troca. Preserve os materiais PBR com a iluminação Ultra da pista.
- Monte o grupo externo para orientar a frente de −X para +Z. Preserve o esterço dos `Hub_*`, o giro dos `Wheel_*` em Z e as pinças junto aos cubos. Refaça as referências ao trocar o conjunto autoral de rodas. Use a suspensão visual do Rosso para o shake.
- Cadastre edições, opcionais e skins em `src/content/vehicleSetup.ts`. As skins entram como pacotes originais, com rodas e grafismos da fonte. A cor fica livre quando o pacote autoral admite repintura. Conecte peças e luzes ao menu **Controles → Ações do carro** e os movimentos de condução à telemetria. L3 é o modificador padrão do joystick. Tanto o modificador quanto o botão de cada ação são configuráveis.
- Meça lentes, lanternas e saídas de escape no espaço autoral e registre em `src/content/proceduralOptics.ts`. Nos escamoteáveis, marque o pivô e a posição local da lente. Confira os fachos, os freios e a chama nas posições reais durante a corrida.

- As peças opacas são desenhadas em lotes (`src/render/carBatch.ts`, R422) e a pintura ganha verniz (`src/render/clearCoat.ts`, R420), os dois sem cadastro. Mova, esconda e recolora as peças no modelo, como sempre: o lote acompanha em `updateMatrixWorld`. Vidro e peças com `onBeforeRender` ou `customDepthMaterial` próprios ficam fora dele. Uma pintura precisa de `clearcoat` de 0,3 ou mais para receber o verniz; abaixo disso, conta como chapa acetinada.

## Validação

1. Rode `npm run build`, `node scripts/car-palettes.mjs`, `npm run typecheck` e `npm test`. Calibre a reta e a curva padronizadas, em câmbio manual e automático. Compare o tempo até 200 km/h, velocidade final e estabilidade com os carros da garagem.
2. Gere o retrato com `node development/headless/run.mjs car-portraits --serve --cars=<id>`. Confira pintura, variantes, skins, os quatro cubos e as peças articuladas na garagem e na pista. Teste os atalhos configuráveis com teclado e controle.
3. Meça tempo até o primeiro quadro, FPS e memória em Ultra no duelo e na corrida de quatro carros. Confira a liberação dos recursos ao alternar a garagem e o reaproveitamento nos reinícios.
4. Depois do balanceamento, registre o carro nos rivais adequados e revise fichas, falas, cenas e fotos afetadas. Confira o mesmo modelo no carrossel e na corrida.
