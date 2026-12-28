# Spec 02 · Direção, física, drift e controles

Pedidos do usuário com o texto original, a data, o status e como foram atendidos. Índice e processo em [README.md](README.md).

## R002 · 2026-12-02 18:14 · ✅ Feito

> use libs de fisicas ou libs proprias de jogos de corrida, deixe os drifts mais fluidos e com efeitos igual no outrun 2 coast 2 coast

**Como ficou:** Física com Rapier (`@dimforge/rapier3d-compat`) e diretor de drift estilo OutRun 2. `src/physics/*`.

## R003 · 2026-12-02 18:17 · ✅ Feito

> hoje os botões de 'A' e 'D' estão trocados, conserte isso

**Como ficou:** Referencial da pista corrigido (A esquerda, D direita), com teste automático.

## R007 · 2026-12-02 18:28 · ✅ Feito

> quero controles estilo outrun 2 coast 2 coast

**Como ficou:** Mapeamento estilo OutRun 2 Coast 2 Coast. `src/input.ts`.

## R009 · 2026-12-02 18:36 · ✅ Feito

> hoje conforme anda o carro fica se tremendo, como se errasse o ponto de renderização, corrija isso deixe mais natural

**Como ficou:** Interpolação do passo fixo, pista contínua (Hermite), câmera com mola, sombras estáveis.

## R012 · 2026-12-02 18:41 · ✅ Feito

> o sistema de drifts deve ser igual ao do outrun 2 e tambem permitindo fazer drifts por ajustes de marchas

**Como ficou:** Drift de freio e de câmbio (shift flick e redução), transferência mantendo combo. `src/game.ts`.

## R023 · 2026-12-02 19:45 · ✅ Feito

> para virar para esquerda e para direita ta meio travado, lembre-se que ainda é um jogo arcade ala outrun 2 coast 2 coast

**Como ficou:** Esterço mais solto, estilo OutRun 2.

## R094 · 2026-12-02 23:50 · ✅ Feito

> Deixe todo jogo compatível com controles xinput , controles de ps5
>
> Deve ser a mesma configuração de controles do que o outrun 2 de Xbox

**Como ficou:** XInput e PS5 com o esquema do OutRun 2 de Xbox.

## R139 · 2026-12-03 06:57 · ✅ Feito

> Nos controles, ofereça vibração de diferentes níveis dependendo da ação como bater, derrapar ou até para efeitos de alta velocidade

**Critérios de aceite:**
- [x] Vibração no gamepad (Gamepad API: vibrationActuator dual-rumble, ou hapticActuators) em níveis diferentes por ação: batida (forte e curta, pela severidade), raspar no guardrail (contínua média), drift (leve contínua pelo ângulo), alta velocidade (zumbido fino acima de ~250 km/h), troca de marcha (pulso curto), two-wheel (raspado/pouso).
- [x] Opção nas Opções/pausa: vibração Desligada / Fraca / Média / Forte, salva no cartão.
- [x] Sem erro em navegadores ou controles sem vibração.

**Como ficou:** Vibração por ação via `vibrationActuator` dual-rumble (`src/rumble.ts`): batida forte e curta pela severidade, troca de marcha (pulso curto, mais forte na perfeita), entrada de drift, near miss, contínua ao raspar no guard-rail, leve no drift pelo ângulo, zumbido fino acima de 250 km/h, e no duas rodas (equilíbrio, raspado, pouso e queda). Opção VIBRAÇÃO (Desligada/Fraca/Média/Forte) nas Opções e na pausa, salva em `rosso-rumble`; sem erro em controles sem vibração.

## R146 · 2026-12-03 06:57 · ✅ Feito

> Crie um repo do jogo e versione antes, na sequência implemente essa spec abaixo (mas não versione)
>
> A principal mudança é tratar o Two-Wheel Driving como uma extensão da jogabilidade atual, e não como um novo sistema de física veicular.
>
> Considerando que seu jogo é altamente inspirado em OutRun 2, a mecânica deve privilegiar a fluidez das corridas, a sensação de velocidade, a facilidade de controle e o espetáculo visual. Removi todas as referências a nitro e estabeleci guardrails explícitos para impedir que o Claude Code introduza sistemas inexistentes ou modifique desnecessariamente as mecânicas atuais.
>
> Também simplifiquei o sistema de estabilidade para evitar que a manobra se torne excessivamente simulacionista.
>
> Feature Specification — Two-Wheel Driving
>
> 1. Objetivo
>
> Implementar uma mecânica de Two-Wheel Driving, inspirada em Midnight Club 3: DUB Edition, permitindo que o jogador incline lateralmente o veículo e continue dirigindo sobre duas rodas do mesmo lado.
>
> A mecânica deve oferecer novas possibilidades de ultrapassagem, esquiva de obstáculos e condução em alta velocidade, acompanhadas de efeitos audiovisuais característicos dos jogos de corrida arcade dos anos 2000.
>
> O jogo possui uma identidade de gameplay arcade altamente inspirada em OutRun 2, e essa identidade deve ser integralmente preservada.
>
> O objetivo não é reproduzir uma simulação realista de condução sobre duas rodas, mas adaptar essa manobra à experiência arcade que o jogo já oferece.
>
> ⸻
>
> 2. Guardrails obrigatórios
>
> 2.1. Preservação das mecânicas existentes
>
> Antes de implementar a funcionalidade, compreender como o jogo funciona atualmente, especialmente seus controles, movimentação, colisões, velocidade, curvas, câmera, veículos e efeitos audiovisuais.
>
> A implementação deve:
>
> * Preservar todas as mecânicas existentes.
> * Preservar o comportamento convencional dos veículos.
> * Preservar o modelo de direção arcade atual.
> * Preservar as características de aceleração e desaceleração existentes quando a manobra estiver desativada.
> * Preservar o comportamento das curvas.
> * Preservar os sistemas de colisão existentes.
> * Preservar as características individuais dos veículos.
> * Preservar o funcionamento das pistas e do tráfego.
> * Preservar a interface e os sistemas de progressão existentes.
> * Reutilizar os efeitos audiovisuais existentes quando apropriado.
> * Adaptar a nova funcionalidade às limitações e características do jogo atual.
>
> Nenhuma mecânica existente deve ser removida, substituída ou descaracterizada para acomodar o Two-Wheel Driving.
>
> 2.2. Proibição de expansão indevida de escopo
>
> Não implementar funcionalidades adicionais que não existam atualmente no jogo, mesmo que estejam presentes nos jogos utilizados como referência.
>
> Não introduzir:
>
> * Novos sistemas de física veicular.
> * Novos sistemas de transmissão.
> * Novos sistemas de recursos consumíveis.
> * Sistemas de danos veiculares.
> * Sistemas de capotamento.
> * Sistemas de desgaste de pneus.
> * Sistemas de temperatura.
> * Sistemas de aerodinâmica.
> * Sistemas de progressão.
> * Sistemas de pontuação.
> * Novas barras de recursos.
> * Novos sistemas de habilidades especiais.
> * Novas mecânicas de corrida não solicitadas.
>
> Quando uma integração depender de uma funcionalidade inexistente, simplesmente ignorar essa integração.
>
> Não implementar uma funcionalidade ausente exclusivamente para permitir sua integração com o Two-Wheel Driving.
>
> 2.3. Preservação da identidade OutRun 2
>
> O jogo é arcade, não um simulador.
>
> As referências devem ser utilizadas da seguinte maneira:
>
> Referência	Finalidade
> OutRun 2	Filosofia de gameplay, fluidez, velocidade e dirigibilidade
> Midnight Club 3	Mecânica de condução sobre duas rodas
> Initial D Arcade Stage	Intensidade visual e sensação de velocidade
> Wangan Midnight Maximum Tune	Apresentação de manobras em alta velocidade
> Need for Speed da geração PS2	Efeitos audiovisuais cinematográficos
>
> OutRun 2 permanece como a principal referência de jogabilidade.
>
> A implementação deve priorizar:
>
> * Controles responsivos.
> * Direção acessível.
> * Manobras exageradas e satisfatórias.
> * Continuidade do fluxo da corrida.
> * Preservação da velocidade.
> * Sensação de domínio do veículo.
> * Espetáculo audiovisual.
> * Facilidade de aprendizado.
> * Profundidade baseada na habilidade do jogador.
>
> Não introduzir complexidade física desnecessária.
>
> 2.4. Limites da implementação
>
> Esta especificação descreve requisitos funcionais e comportamentais.
>
> Não impõe:
>
> * Arquitetura.
> * Estrutura de pastas.
> * Linguagem de programação.
> * Bibliotecas.
> * Frameworks.
> * Padrões de projeto.
> * Organização interna do código.
> * Técnicas específicas de renderização.
>
> A implementação deve respeitar as convenções e os sistemas já utilizados pelo projeto.
>
> ⸻
>
> 3. Conceito da mecânica
>
> Two-Wheel Driving permite que o jogador incline o veículo lateralmente, reduzindo temporariamente sua largura efetiva e permitindo a passagem por espaços estreitos.
>
> Durante a manobra:
>
> * Duas rodas permanecem apoiadas no asfalto.
> * As duas rodas do lado oposto ficam levantadas.
> * O jogador mantém o controle do veículo.
> * A largura efetiva de colisão diminui.
> * A dirigibilidade recebe pequenas penalidades.
> * A velocidade é amplamente preservada.
> * Efeitos visuais e sonoros reforçam a sensação de velocidade e equilíbrio.
>
> A mecânica deve funcionar como uma técnica de pilotagem, não como uma habilidade especial.
>
> ⸻
>
> 4. Controles
>
> Utilizar um botão modificador combinado com os comandos direcionais já existentes.
>
> Mapeamento sugerido
>
> Ação	Teclado	Controle
> Ativar modificador	Shift	LB / L1
> Inclinar para a esquerda	Shift + esquerda	LB + direção esquerda
> Inclinar para a direita	Shift + direita	LB + direção direita
> Manter inclinação	Segurar Shift	Segurar LB
> Encerrar manobra	Soltar Shift	Soltar LB
> Acelerar	Controle atual	Controle atual
> Frear	Controle atual	Controle atual
> Esterçar	Controle atual	Controle atual
>
> O mapeamento apresentado é apenas uma sugestão.
>
> Caso esses comandos já estejam ocupados, adaptar a ativação aos controles disponíveis sem substituir ou prejudicar funcionalidades existentes.
>
> Regras de controle
>
> * Pressionar apenas o modificador não inicia a inclinação.
> * A primeira entrada direcional válida determina o lado da inclinação.
> * O lado selecionado permanece travado durante a ativação.
> * O jogador pode soltar a direção sem perder a inclinação.
> * Os comandos direcionais posteriores continuam controlando a trajetória.
> * Soltar o modificador encerra a manobra.
> * Para trocar o lado, retornar à posição normal e ativar novamente na direção oposta.
> * Pequenas movimentações involuntárias do controle não devem ativar a manobra.
> * A resposta inicial deve ser imediata, ainda que a animação seja progressiva.
>
> Não exigir que o jogador mantenha pressionada uma direção específica para continuar sobre duas rodas.
>
> ⸻
>
> 5. Direção da inclinação
>
> A direção deve considerar a perspectiva do veículo.
>
> Comando	Rodas apoiadas	Rodas levantadas
> Esquerda	Esquerdas	Direitas
> Direita	Direitas	Esquerdas
>
> Ao inclinar para a esquerda, o veículo apoia-se sobre as rodas esquerdas e levanta as direitas.
>
> Ao inclinar para a direita, o veículo apoia-se sobre as rodas direitas e levanta as esquerdas.
>
> O comportamento deve ser simétrico para ambos os lados.
>
> A inclinação não deve obrigar o veículo a deslocar-se lateralmente ou virar automaticamente na direção selecionada.
>
> ⸻
>
> 6. Estados comportamentais
>
> Os estados abaixo descrevem o comportamento esperado da mecânica, sem impor uma arquitetura específica.
>
> Estado	Comportamento
> NORMAL	Veículo apoiado sobre quatro rodas
> ENTERING	Transição para a inclinação
> ACTIVE LEFT	Veículo apoiado sobre as rodas esquerdas
> ACTIVE RIGHT	Veículo apoiado sobre as rodas direitas
> UNSTABLE	Veículo apresentando dificuldade de equilíbrio
> EXITING	Retorno progressivo às quatro rodas
> FAILED	Interrupção forçada da manobra
>
> Fluxo principal
>
> NORMAL → ENTERING → ACTIVE → EXITING → NORMAL.
>
> Fluxo de recuperação
>
> ACTIVE → UNSTABLE → ACTIVE.
>
> Fluxo de falha
>
> ACTIVE → UNSTABLE → FAILED → EXITING → NORMAL.
>
> Todas as transições devem ser rápidas, fluidas e coerentes com o ritmo arcade do jogo.
>
> ⸻
>
> 7. Condições de ativação
>
> Permitir ativação quando:
>
> * O jogador estiver controlando o veículo.
> * O veículo estiver em movimento.
> * A velocidade mínima exigida tiver sido atingida.
> * O jogador realizar uma entrada direcional válida.
> * Nenhuma condição existente impedir o controle convencional do veículo.
>
> Não permitir ativação quando:
>
> * O veículo estiver parado.
> * O veículo estiver em marcha à ré, caso essa funcionalidade exista.
> * O jogador não possuir controle sobre o veículo.
> * O jogo estiver executando uma transição incompatível.
> * O veículo estiver em uma condição de acidente ou reposicionamento, caso existente.
>
> Evitar ativações e desativações repetitivas quando a velocidade estiver próxima do limite mínimo.
>
> ⸻
>
> 8. Parâmetros iniciais de balanceamento
>
> Os valores abaixo são sugestões iniciais e devem ser ajustados de acordo com a escala de velocidade, dirigibilidade e características atuais do jogo.
>
> Propriedade	Valor sugerido
> Velocidade mínima de ativação	60 km/h
> Velocidade de desativação automática	40 km/h
> Ângulo médio de inclinação	40°
> Ângulo máximo de inclinação	45°
> Tempo de entrada	250 ms
> Tempo de saída	200 ms
> Redução da largura de colisão	30%
> Redução da aderência lateral	15%
> Redução da capacidade de esterçamento	15%
> Redução da eficiência de frenagem	10%
> Redução da aceleração	5%
> Redução da velocidade máxima	0%
> Tempo de recuperação após falha	400 ms
> Inclinação máxima da câmera	4°
> Duração máxima da manobra	Ilimitada
>
> Todos os valores são relativos ao comportamento convencional dos veículos.
>
> As penalidades devem ser suficientemente perceptíveis para criar uma decisão estratégica, mas não podem prejudicar excessivamente a fluidez da corrida.
>
> Caso os parâmetros não sejam compatíveis com a jogabilidade existente, adaptá-los em favor da experiência arcade.
>
> ⸻
>
> 9. Comportamento da velocidade
>
> A velocidade deve ser amplamente preservada durante a manobra.
>
> Entrada
>
> * Não provocar desaceleração abrupta.
> * Não aplicar aceleração artificial.
> * Preservar o ritmo atual do veículo.
> * Aplicar as pequenas penalidades progressivamente.
>
> Durante a manobra
>
> * Manter a velocidade máxima convencional.
> * Permitir aceleração normalmente, com pequena penalidade quando apropriado.
> * Permitir frenagem normalmente.
> * Preservar a velocidade durante ultrapassagens bem executadas.
> * Evitar perda contínua de velocidade causada exclusivamente pela inclinação.
>
> Saída
>
> * Não provocar perda obrigatória de velocidade.
> * Retornar progressivamente às características convencionais.
> * Preservar o ritmo da corrida quando a manobra for encerrada corretamente.
>
> A principal recompensa é conseguir atravessar espaços estreitos sem precisar frear ou alterar drasticamente a trajetória.
>
> ⸻
>
> 10. Comportamento conforme a velocidade
>
> Velocidade	Comportamento esperado
> Abaixo de 60 km/h	Ativação indisponível
> 60–120 km/h	Inclinação estável
> 120–180 km/h	Sensação mais pronunciada de movimento
> 180–240 km/h	Efeitos audiovisuais intensificados
> 240–300 km/h	Maior sensibilidade a comandos agressivos
> Acima de 300 km/h	Sensação extrema de velocidade e maior risco durante impactos
>
> A escala deve ser adaptada às velocidades efetivamente alcançáveis no jogo.
>
> Velocidade elevada, isoladamente, não deve provocar falha.
>
> O jogador deve conseguir permanecer sobre duas rodas em alta velocidade quando estiver dirigindo de maneira adequada.
>
> ⸻
>
> 11. Dirigibilidade arcade
>
> O veículo deve continuar fácil e satisfatório de controlar.
>
> Durante a inclinação:
>
> * Preservar o modelo de direção atual.
> * Reduzir discretamente a capacidade de esterçamento.
> * Reduzir discretamente a aderência lateral.
> * Permitir correções suaves de trajetória.
> * Permitir ultrapassagens.
> * Permitir curvas compatíveis com a manobra.
> * Evitar mudanças bruscas e artificiais na trajetória.
>
> A manobra não deve transformar a condução em uma experiência lenta, pesada ou excessivamente técnica.
>
> Assistência de equilíbrio
>
> O veículo deve possuir um comportamento de equilíbrio assistido.
>
> O jogador não deve precisar:
>
> * Corrigir constantemente a inclinação.
> * Alternar comandos direcionais repetidamente.
> * Executar quick time events.
> * Monitorar uma barra de equilíbrio.
> * Realizar contrapesos complexos.
> * Controlar individualmente as rodas.
>
> A dificuldade deve estar em escolher quando utilizar a manobra, atravessar espaços estreitos e controlar o veículo em situações de risco.
>
> ⸻
>
> 12. Estabilidade simplificada
>
> O equilíbrio deve ser predominantemente automático.
>
> A estabilidade pode ser representada conceitualmente em diferentes níveis.
>
> Condição	Comportamento
> Estável	Inclinação firme e previsível
> Levemente instável	Pequenas oscilações da carroceria
> Instável	Oscilações perceptíveis e perda parcial de controle
> Crítica	Risco de interrupção da manobra
> Falha	Retorno forçado às quatro rodas
>
> Fatores de instabilidade
>
> * Mudanças direcionais muito agressivas.
> * Colisões laterais.
> * Impactos contra obstáculos.
> * Curvas excessivamente fechadas.
> * Perda de aderência significativa.
> * Frenagens extremas, quando coerentes com a jogabilidade atual.
>
> Fatores de recuperação
>
> * Condução em linha reta.
> * Comandos suaves.
> * Ausência de impactos.
> * Redução do esforço direcional.
> * Encerramento voluntário da manobra.
>
> Regras fundamentais
>
> * Não utilizar uma barra de energia.
> * Não limitar a duração artificialmente.
> * Não reduzir estabilidade apenas pelo tempo de utilização.
> * Não exigir gerenciamento manual constante.
> * Não provocar falhas aleatórias.
>
> Um jogador habilidoso deve conseguir manter a manobra indefinidamente em condições adequadas.
>
> ⸻
>
> 13. Sistema de colisão
>
> A redução da largura efetiva de colisão representa o principal benefício estratégico do Two-Wheel Driving.
>
> Comportamento esperado
>
> * Reduzir progressivamente a largura durante a entrada.
> * Manter a redução durante a inclinação.
> * Restaurar progressivamente a largura durante a saída.
> * Preservar o comprimento efetivo do veículo.
> * Manter coerência entre a representação visual e a área de colisão.
> * Preservar as regras convencionais de colisão do jogo.
> * Não conceder invulnerabilidade.
>
> A redução sugerida é de aproximadamente 30%.
>
> O valor deve ser ajustado conforme a representação dos veículos e a largura disponível nas pistas.
>
> Exemplo conceitual
>
> Um veículo possui largura convencional equivalente a 100 unidades.
>
> Durante o Two-Wheel Driving, sua largura efetiva passa a aproximadamente 70 unidades.
>
> Consequentemente, o jogador consegue atravessar uma abertura que seria estreita demais durante a condução convencional.
>
> Retorno em espaços estreitos
>
> Caso o jogador encerre a inclinação enquanto estiver entre obstáculos:
>
> * A restauração da largura deve respeitar as colisões existentes.
> * O veículo não pode atravessar objetos.
> * O veículo não pode ser teleportado.
> * Não aplicar impulsos artificiais desproporcionais.
> * A resolução deve ser compatível com o comportamento de colisão atual.
>
> Não substituir o sistema de colisão existente.
>
> ⸻
>
> 14. Comportamento durante impactos
>
> Intensidade	Consequência sugerida
> Leve	Pequena oscilação e redução de estabilidade
> Moderada	Instabilidade perceptível e possível perda de velocidade
> Severa	Interrupção da manobra e aplicação das consequências existentes
>
> A manobra não deve criar um novo sistema de acidentes.
>
> A perda de controle deve ser breve e proporcional ao impacto, permitindo que o jogador retorne rapidamente à corrida.
>
> Não adicionar capotamentos ou acidentes cinematográficos caso essas mecânicas não existam atualmente.
>
> ⸻
>
> 15. Animação do veículo
>
> A inclinação deve ser expressiva e estilizada, remetendo aos arcades da geração PlayStation 2.
>
> Não é necessário simular fisicamente todos os componentes do veículo.
>
> Entrada
>
> * Realizar uma pequena transferência visual de peso.
> * Inclinar progressivamente a carroceria.
> * Elevar as rodas do lado oposto.
> * Manter o lado apoiado coerente com a superfície da pista.
> * Estabilizar rapidamente o veículo.
>
> Durante a manobra
>
> * Manter a inclinação entre aproximadamente 35° e 45°.
> * Aplicar pequenas oscilações visuais.
> * Intensificar as oscilações durante instabilidade.
> * Preservar a sensação de movimento das rodas.
> * Manter a representação visual coerente com a trajetória.
>
> Saída
>
> * Reduzir progressivamente a inclinação.
> * Aproximar as rodas levantadas da pista.
> * Produzir uma pequena reação visual de impacto.
> * Restaurar a posição convencional.
>
> Regras de apresentação
>
> * Não permitir que o veículo pareça flutuar.
> * Não permitir que a carroceria atravesse visualmente o asfalto.
> * Não permitir mudanças abruptas de posição.
> * Não exigir novos modelos de veículos ou sistemas complexos de animação.
> * Adaptar os efeitos à representação visual já utilizada pelo jogo.
>
> A apresentação visual deve ser satisfatória mesmo quando obtida por meio de aproximações arcade.
>
> ⸻
>
> 16. Efeitos visuais — VFX
>
> Os efeitos devem reforçar a sensação de velocidade, perigo e domínio do veículo.
>
> 16.1. Body Roll
>
> Inclinação lateral da carroceria durante a manobra.
>
> Características:
>
> * Transição rápida.
> * Movimento progressivo.
> * Pequenas oscilações.
> * Sensação visual de transferência de peso.
>
> 16.2. Ground Sparks
>
> Faíscas emitidas quando a parte inferior da carroceria aparentar raspar no asfalto.
>
> Características:
>
> * Cores amarelas, laranjas e brancas.
> * Partículas projetadas para trás.
> * Emissão próxima ao ponto de contato aparente.
> * Intensidade proporcional à velocidade e ao atrito.
> * Pequenas variações de tamanho e luminosidade.
>
> Não exigir um novo sistema de detecção física de atrito.
>
> As faíscas podem utilizar aproximações visuais coerentes com a natureza arcade do jogo.
>
> Não emitir faíscas permanentemente sem justificativa visual.
>
> 16.3. Spark Trails
>
> Rastros luminosos produzidos pelas faíscas em alta velocidade.
>
> Quanto maior a velocidade, mais alongados podem ser os rastros.
>
> O resultado deve remeter à estética dos jogos arcade dos anos 2000.
>
> 16.4. Tire Smoke
>
> Pequenas quantidades de fumaça podem surgir nas rodas apoiadas durante esforço lateral, perda de aderência ou recuperação de estabilidade.
>
> Reutilizar os efeitos existentes quando disponíveis.
>
> Não produzir fumaça de atrito nas rodas levantadas.
>
> 16.5. Speed Lines
>
> Caso o jogo já possua linhas de velocidade, permitir uma intensificação discreta durante a manobra em velocidades elevadas.
>
> Não prejudicar a visibilidade da pista.
>
> 16.6. Radial Motion Blur
>
> Caso exista um efeito de desfoque de velocidade:
>
> * Intensificar discretamente durante manobras em alta velocidade.
> * Preservar a região central da pista.
> * Manter a interface legível.
> * Evitar sobreposição excessiva de efeitos.
>
> Não criar um novo sistema completo de pós-processamento exclusivamente para atender à mecânica.
>
> 16.7. Light Trails
>
> Caso existam rastros luminosos nos veículos, preservar sua coerência durante a inclinação.
>
> Os rastros devem acompanhar visualmente a posição das lanternas.
>
> 16.8. Landing Impact
>
> Ao retornar às quatro rodas:
>
> * Aplicar pequena oscilação da carroceria.
> * Produzir sensação visual de contato com o asfalto.
> * Emitir partículas discretas quando apropriado.
> * Transmitir sensação de peso sem prejudicar o ritmo da corrida.
>
> ⸻
>
> 17. Efeitos de câmera
>
> A câmera deve preservar a identidade atual do jogo.
>
> Os efeitos associados à manobra devem ser discretos e complementares.
>
> Camera Roll
>
> Aplicar uma pequena inclinação visual na direção da carroceria, caso seja compatível com a câmera existente.
>
> Condição	Inclinação sugerida
> Condução normal	0° adicional
> Entrada na manobra	1°
> Inclinação estável	2°
> Alta velocidade	3°
> Instabilidade elevada	Até 4°
>
> A câmera não deve acompanhar integralmente a rotação do veículo.
>
> Camera Shake
>
> Aplicar pequenas vibrações relacionadas a:
>
> * Instabilidade.
> * Atrito.
> * Impactos.
> * Retorno ao solo.
>
> Durante uma manobra estável, a vibração deve ser mínima.
>
> Camera Lag
>
> Caso seja compatível com a câmera atual, permitir um pequeno atraso visual durante a inclinação, reforçando a sensação de peso.
>
> Landing Camera Kick
>
> Aplicar um pequeno impacto visual no retorno às quatro rodas.
>
> Guardrails de câmera
>
> * Não substituir o sistema de câmera.
> * Não alterar permanentemente o enquadramento.
> * Não comprometer a visibilidade da pista.
> * Não girar os elementos da interface.
> * Não provocar vibração excessiva.
> * Não prejudicar a percepção das curvas.
> * Não modificar o comportamento convencional da câmera fora da manobra.
>
> Caso determinado efeito não seja compatível com a câmera existente, priorizar a preservação da jogabilidade.
>
> ⸻
>
> 18. Efeitos sonoros — SFX
>
> Quando compatíveis com o sistema de áudio existente, utilizar os seguintes efeitos:
>
> Efeito	Momento
> Weight Transfer	Início da inclinação
> Chassis Movement	Movimento da carroceria
> Tire Squeal	Esforço lateral excessivo
> Metal Scraping	Atrito aparente contra o asfalto
> Spark Crackling	Emissão de faíscas
> Wind Rush	Condução em alta velocidade
> Landing Thump	Retorno às quatro rodas
> Impact	Interrupção por colisão
>
> Regras sonoras
>
> * Preservar a audibilidade do motor.
> * Preservar a trilha sonora.
> * Evitar sons repetitivos excessivos.
> * Evitar sons contínuos quando não houver justificativa.
> * Ajustar a intensidade dos efeitos conforme o comportamento do veículo.
> * Reutilizar sons existentes quando apropriado.
> * Encerrar corretamente todos os efeitos ao finalizar a manobra.
>
> A identidade sonora deve ser expressiva e arcade, não necessariamente realista.
>
> ⸻
>
> 19. Compatibilidade com curvas e drift
>
> A fluidez das curvas é uma característica fundamental de uma jogabilidade inspirada em OutRun 2.
>
> A implementação deve preservar integralmente o comportamento atual das curvas e de qualquer sistema de drift existente.
>
> Curvas convencionais
>
> * Permitir condução sobre duas rodas em curvas suaves.
> * Permitir pequenas correções de trajetória.
> * Evitar penalidades exageradas.
> * Aumentar discretamente a instabilidade em curvas muito agressivas.
>
> Drift
>
> Caso exista um sistema de drift:
>
> * Preservar seu funcionamento original.
> * Não modificar seus parâmetros convencionais.
> * Não substituir suas animações.
> * Não alterar suas regras de ativação.
>
> Quando houver conflito entre o drift e o Two-Wheel Driving, priorizar uma transição fluida para a mecânica de condução apropriada.
>
> Caso seja necessário interromper o Two-Wheel Driving para executar um drift, realizar a saída rapidamente.
>
> Não bloquear os comandos existentes do jogador.
>
> Não introduzir um novo sistema de drift.
>
> ⸻
>
> 20. Aplicações estratégicas
>
> Narrow Gap
>
> Atravessar uma abertura estreita entre veículos ou obstáculos.
>
> Traffic Overtake
>
> Realizar ultrapassagens sem precisar reduzir significativamente a velocidade.
>
> Collision Evasion
>
> Evitar uma colisão quando a largura convencional do veículo impediria a passagem.
>
> High-Speed Maneuver
>
> Executar uma manobra visualmente espetacular durante uma corrida em alta velocidade.
>
> Precision Driving
>
> Utilizar a largura reduzida para navegar por situações de tráfego intenso.
>
> Risk and Reward
>
> O jogador troca uma pequena parcela de estabilidade e dirigibilidade pela capacidade de atravessar espaços estreitos.
>
> A manobra deve ser útil em situações específicas, sem substituir a condução convencional.
>
> ⸻
>
> 21. Feedback ao jogador
>
> O jogador deve compreender o estado da manobra principalmente por meio de:
>
> * Inclinação da carroceria.
> * Posição das rodas.
> * Oscilações do veículo.
> * Faíscas.
> * Sons.
> * Reações da câmera.
> * Resposta direcional.
>
> Caso o jogo já possua notificações de manobras, pode utilizar a mensagem:
>
> TWO-WHEEL DRIVING
>
> A notificação deve seguir o padrão visual existente.
>
> Não criar uma nova interface permanente.
>
> Não adicionar barras de equilíbrio, indicadores de recursos ou elementos que prejudiquem a visibilidade.
>
> ⸻
>
> 22. Integração com sistemas existentes
>
> Sistema	Comportamento esperado
> Aceleração	Preservada, com pequena penalidade durante a manobra
> Frenagem	Preservada, com pequena penalidade durante a manobra
> Direção	Preservada, com pequenas limitações
> Curvas	Compatíveis com a inclinação
> Drift	Preservar funcionamento e evitar conflitos
> Colisões	Respeitar regras existentes
> Tráfego	Permitir novas possibilidades de ultrapassagem
> Câmera	Preservar comportamento principal
> Efeitos de velocidade	Reutilizar quando apropriado
> Pausa	Preservar estado coerente
> Reinício da corrida	Restaurar condição normal
> Reposicionamento	Restaurar condição normal, quando aplicável
>
> Esta tabela não autoriza a criação de sistemas ausentes.
>
> Todas as integrações são condicionadas à existência das respectivas funcionalidades no jogo atual.
>
> ⸻
>
> 23. Casos extremos
>
> Validar o comportamento nas seguintes situações, quando aplicáveis:
>
> * Jogador solta o modificador durante a entrada.
> * Jogador tenta ativar repetidamente a manobra.
> * Jogador pressiona direções opostas simultaneamente.
> * Jogador tenta trocar o lado durante a inclinação.
> * Veículo perde velocidade.
> * Veículo realiza uma curva fechada.
> * Veículo colide durante a entrada.
> * Veículo colide durante a saída.
> * Jogador encerra a manobra em um espaço estreito.
> * Jogador pausa durante a inclinação.
> * Jogador reinicia a corrida durante a inclinação.
> * Jogador mantém a manobra por um período prolongado.
> * Jogador alterna rapidamente entre aceleração e frenagem.
> * Jogador utiliza uma mecânica existente incompatível com a inclinação.
>
> Nenhuma dessas situações deve produzir estados travados, penalidades permanentes ou alterações indevidas no funcionamento convencional do veículo.
>
> ⸻
>
> 24. Anti-exploit
>
> Impedir que a mecânica seja utilizada para:
>
> * Aumentar artificialmente a velocidade máxima.
> * Ganhar aceleração por meio de ativações repetidas.
> * Atravessar veículos.
> * Atravessar barreiras.
> * Ignorar colisões.
> * Obter impulsos artificiais.
> * Manter a largura reduzida após finalizar a manobra.
> * Remover penalidades convencionais de colisão.
> * Burlar limites existentes das pistas.
>
> A mecânica deve oferecer vantagem legítima por meio da redução temporária da largura do veículo.
>
> ⸻
>
> 25. Critérios de aceitação
>
> Preservação do jogo
>
> * [ ]	Todas as mecânicas anteriores continuam funcionando.
> * [ ]	Nenhuma funcionalidade inexistente foi introduzida desnecessariamente.
> * [ ]	A identidade arcade inspirada em OutRun 2 foi preservada.
> * [ ]	A direção convencional não foi descaracterizada.
> * [ ]	A condução em curvas mantém sua fluidez.
> * [ ]	O comportamento convencional dos veículos permanece inalterado fora da manobra.
> * [ ]	Os controles existentes continuam disponíveis.
>
> Controles
>
> * [ ]	É possível ativar a manobra para ambos os lados.
> * [ ]	O lado selecionado corresponde ao comando.
> * [ ]	O jogador consegue dirigir enquanto mantém a inclinação.
> * [ ]	Soltar o modificador encerra a manobra.
> * [ ]	Não ocorrem ativações involuntárias.
> * [ ]	A resposta dos controles é imediata.
>
> Gameplay
>
> * [ ]	A largura efetiva de colisão é reduzida.
> * [ ]	A largura convencional é restaurada corretamente.
> * [ ]	O veículo consegue atravessar espaços mais estreitos.
> * [ ]	A velocidade máxima permanece inalterada.
> * [ ]	Não ocorre desaceleração abrupta durante a entrada.
> * [ ]	A manobra permite ultrapassagens em alta velocidade.
> * [ ]	A dirigibilidade permanece acessível.
> * [ ]	O jogador não precisa equilibrar manualmente o veículo.
> * [ ]	Curvas suaves continuam possíveis.
> * [ ]	Impactos severos podem interromper a manobra.
> * [ ]	O uso prolongado é possível em condições adequadas.
>
> Apresentação visual
>
> * [ ]	As rodas corretas permanecem apoiadas.
> * [ ]	A inclinação é visualmente convincente.
> * [ ]	A entrada é suave e responsiva.
> * [ ]	A saída possui sensação de impacto.
> * [ ]	O veículo não parece flutuar.
> * [ ]	Os dois lados apresentam comportamento equivalente.
> * [ ]	Os efeitos acompanham a velocidade.
> * [ ]	As faíscas acompanham o atrito aparente.
> * [ ]	A câmera preserva a visibilidade da pista.
>
> Estabilidade e integração
>
> * [ ]	Nenhuma penalidade permanece após a desativação.
> * [ ]	Não há conflitos permanentes com outras mecânicas.
> * [ ]	A pausa não provoca inconsistências.
> * [ ]	Reiniciar a corrida restaura o estado normal.
> * [ ]	Colisões continuam funcionando corretamente.
> * [ ]	Ativações repetidas não geram vantagens indevidas.
> * [ ]	A mecânica não reduz desnecessariamente o desempenho do jogo.
>
> ⸻
>
> 26. Ordem de implementação
>
> Etapa 1 — Compreensão do jogo atual
>
> Identificar as características existentes de:
>
> * Controles.
> * Movimentação.
> * Velocidade.
> * Curvas.
> * Colisões.
> * Representação dos veículos.
> * Câmera.
> * Efeitos audiovisuais.
>
> Identificar possíveis conflitos antes de introduzir a funcionalidade.
>
> Etapa 2 — Mecânica fundamental
>
> * Ativação.
> * Seleção do lado.
> * Inclinação.
> * Manutenção.
> * Desativação.
> * Retorno à posição normal.
>
> Etapa 3 — Comportamento de gameplay
>
> * Redução da largura de colisão.
> * Pequenas penalidades de dirigibilidade.
> * Preservação da velocidade.
> * Equilíbrio assistido.
> * Resposta a impactos.
>
> Etapa 4 — Integração
>
> * Controles existentes.
> * Curvas.
> * Colisões.
> * Tráfego.
> * Câmera.
> * Demais mecânicas presentes no jogo.
>
> Etapa 5 — Apresentação audiovisual
>
> * Inclinação expressiva.
> * Faíscas.
> * Rastros luminosos.
> * Pequenas oscilações.
> * Feedback de câmera.
> * Efeitos sonoros.
> * Impacto de retorno ao solo.
>
> Etapa 6 — Balanceamento e validação
>
> * Ajustar os parâmetros.
> * Validar os casos extremos.
> * Corrigir exploits.
> * Validar a preservação das mecânicas existentes.
> * Validar a fluidez da jogabilidade arcade.
> * Executar os critérios de aceitação.
>
> ⸻
>
> 27. Resultado esperado
>
> O Two-Wheel Driving deve parecer uma funcionalidade natural do jogo, como se sempre tivesse feito parte da experiência original.
>
> O jogador deve conseguir inclinar o veículo rapidamente, atravessar espaços estreitos, ultrapassar o tráfego e retornar às quatro rodas sem interromper o fluxo da corrida.
>
> A mecânica deve ser:
>
> * Fácil de aprender.
> * Satisfatória de executar.
> * Visualmente espetacular.
> * Responsiva.
> * Útil em alta velocidade.
> * Estratégica sem ser excessivamente complexa.
> * Compatível com todas as mecânicas existentes.
>
> A referência de Midnight Club 3 deve definir a natureza da manobra, enquanto OutRun 2 deve definir a maneira como ela é sentida durante a corrida.
>
> Em caso de conflito entre realismo físico e diversão arcade, priorizar a diversão arcade.
>
> Em caso de conflito entre a nova funcionalidade e uma mecânica existente, priorizar a preservação da mecânica existente.
>
> Não descaracterizar o jogo para implementar a funcionalidade. Adaptar a funcionalidade ao jogo.
>
> Balanceamento revisado para OutRun 2
>
> Reduzi as penalidades em relação à especificação anterior, justamente para preservar a fluidez característica desse estilo de corrida.
>
> Tempo de ativação
>
> 250 ms
>
> Inclinação máxima
>
> 45°
>
> Normal
>
> Two-Wheel
>
> Velocidade máxima
>
> 100%
>
> Aceleração
>
> 95%
>
> Frenagem
>
> 90%
>
> Esterçamento
>
> 85%
>
> Aderência lateral
>
> 85%
>
> Largura de colisão
>
> 70%
>
> Parâmetros iniciais sugeridos, sujeitos ao balanceamento com a jogabilidade atual.
>
> A filosofia que eu adotaria para seu jogo é Arcade Handling, Cinematic Physics: controles simples e responsivos, acompanhados de comportamentos visuais exagerados que transmitem peso, perigo e velocidade sem exigir do jogador a complexidade de um simulador.

**Critérios de aceite:**
- [x] Criar um repositório git do jogo e versionar o estado atual antes da feature (sem versionar depois).
- [x] Two-Wheel Driving conforme a spec do usuário: modificador + direção para inclinar (sugestão Shift / LB, adaptada aos controles livres: Shift esquerdo no teclado, analógico direito no controle, porque LB/RB já trocam marcha); o lado trava; soltar encerra; sem barra, sem limite de tempo, sem nitro.
- [x] Estados NORMAL/ENTERING/ACTIVE/UNSTABLE/EXITING/FAILED; entrada 250 ms, saída 200 ms, ângulo 35–45°; mínimo 60 km/h, desliga abaixo de 40 km/h.
- [x] Largura de colisão 70% (progressiva), aceleração 95%, frenagem 90%, esterço 85%, aderência lateral 85%, velocidade máxima 100%.
- [x] Impacto leve oscila, moderado desestabiliza, severo derruba (FAILED → 400 ms) com as consequências existentes.
- [x] VFX: body roll com rodas certas no chão, faíscas e rastros, fumaça só nas rodas apoiadas, pouso com tranco; câmera com roll ≤ 4°, shake mínimo e kick no pouso.
- [x] SFX: transferência de peso, raspado metálico, faíscas, pouso, impacto; aviso "TWO-WHEEL DRIVING" no padrão das mensagens existentes.
- [x] Pausa, reinício e respawn restauram o estado normal; drift tem prioridade (sai rápido do two-wheel); sem exploits de velocidade.

**Como ficou:** Repositório git criado e versionado antes (commit fd354d6 em main); a feature não foi versionada. Two-Wheel Driving como extensão da direção atual (`src/twoWheel.ts`): Shift esquerdo + direção (teclado; Shift direito já sobe marcha) e, no controle, o analógico direito (LB/RB/X/B já trocam marcha e LB→RB é o shift flick); o primeiro lado trava, a direção pode ser solta, soltar o modificador encerra. Fases NORMAL/ENTERING/ACTIVE/UNSTABLE/EXITING/FAILED; 250 ms para subir, 200 ms para descer, 35–45°; só a partir de 60 km/h e desce abaixo de 40 km/h. Colisor 30% mais estreito, progressivo (`setHalfExtents` no Rapier), aceleração 95% (some perto da máxima, que fica 100%), freio 90%, esterço 85%, aderência lateral 85%. Equilíbrio assistido sem barra nem limite de tempo; impacto leve balança, moderado desestabiliza, severo derruba (400 ms) com as regras de colisão existentes. Carroceria gira sobre as rodas apoiadas (sem flutuar nem afundar), lanternas e rastros acompanham, faíscas e rastros do assoalho, fumaça só nas rodas no chão, pouso com tranco e puff; câmera com roll de 1–4° respeitando a opção de inclinação, shake mínimo e kick no pouso; sons de transferência de peso, raspado, faíscas, vento, pouso e impacto; aviso TWO-WHEEL DRIVING no feed de manobras (sem pontos); vibração própria. Drift tem prioridade (sai em 120 ms); reinício, troca de carro e respawn voltam ao normal. Testes em `tests/twoWheel.test.ts` e `tests/twoWheel-physics.test.ts` (fresta que só passa inclinado, velocidade máxima igual em seis carros, freio, drift, batida, reinício).

## R179 · 2026-12-04 00:30 · ✅ Feito

> Eu também quero que por default os botões que troquem as marchas no controle sejam "X" e "B". Podendo ser alterados depois em menu

**Critérios de aceite:**
- [x] No controle, por padrão, só X e B trocam as marchas (X sobe, B reduz; ✕/○ não, pois são outros botões no DualSense: □ sobe e ○ reduz, na mesma posição).
- [x] Os botões de troca de marcha do controle podem ser redefinidos no menu de controles ("PRESS A BUTTON"), e a escolha fica salva.

**Como ficou:** No controle, por padrão só X sobe e B reduz a marcha (□ e ○ no DualSense); LB/RB e Y não trocam mais marcha (`DEFAULT_PAD_BINDINGS` em `src/input.ts`). Dá para trocar em dois lugares: na pausa, em CONTROLES (linhas CONTROLE · SUBIR/REDUZIR MARCHA: aperte e depois o novo botão, B, X, Y, LB ou RB; START ou Esc cancela), e nas OPÇÕES do menu (← → escolhem). Escolher o botão da outra marcha troca as duas de lugar. A escolha fica salva em `rosso-pad-bindings`, e RESTAURAR PADRÃO volta a X e B. As dicas (como jogar, aviso de controle conectado, guia da pausa) seguem a escolha. Há testes novos em `tests/input.test.ts`. No navegador, as linhas mostram X / □ e B / ○.

## R180 · 2026-12-04 00:30 · ✅ Feito

> Antes de dar a largada, ao invés de uma contagem, eu quero ali um farol, que vai do vermelho para o amarelo para o verde; já posso ir acelerando sem sair do lugar; largada melhor ou pior como no Need for Speed Pro Street

**Critérios de aceite:**
- [x] No lugar da contagem 3-2-1, um semáforo de largada (vermelho, amarelo, verde) no estilo de jogo de corrida arcade.
- [x] Durante o semáforo o carro fica parado, mas o acelerador funciona: o giro sobe e desce com o pedal (som e conta-giros), sem o carro andar.
- [x] Ao acender o verde, a largada depende do giro, como no NFS ProStreet: giro na faixa ideal dá uma largada PERFEITA (impulso extra), perto dela uma boa, fora dela (baixo demais ou no limitador, patinando) uma largada fraca. Um aviso mostra o resultado.
- [x] O HUD mostra a faixa ideal no conta-giros ou um indicador de largada durante o semáforo.

**Como ficou:** A contagem 3-2-1 deu lugar a um farol de largada (`src/ui/startLights.ts`, estilos `.rh-start` em `src/styles/hud.css`): apagado, vermelho, amarelo e verde, com um bip em cada luz. Durante o farol, o acelerador gira o motor solto e o carro fica parado (`revInPlace`): o giro sobe com o pedal, cai ao soltar e bate no limitador. O medidor LAUNCH mostra as faixas do carro (GIRO BAIXO, BOM, PERFEITO, BOM, PATINANDO) e a agulha. No verde, `applyLaunch` em `src/game.ts` avalia o giro, no estilo NFS ProStreet:
- PERFECT START: tração 1,55× por 1,6 s, com o nitro;
- GOOD START: 1,22×;
- SLOW START: o motor afoga (0,62×);
- WHEELSPIN, no limitador: 0,55× e fumaça nos pneus traseiros (`wheelspin` em `EffectsFrame`).
O giro cai suave após o verde, e o resultado aparece por 1,5 s. A pausa no farol funciona. Há testes novos em `tests/game.test.ts`. No navegador, saíram WHEELSPIN no fundo, PERFECT START com pedal 0,6 e SLOW START com giro baixo.

## R193 · 2026-12-04 05:00 · ✅ Feito

> Na largada no farol, uma janela bem pequena no meio: quem acertar o perfect start ali sai acelerando, com uma leve levantada das rodas dianteiras, fumaça e um impulso inicial focado nas rodas traseiras

**Critérios de aceite:**
- [x] A faixa PERFEITO do medidor de largada é um trechinho bem estreito no meio da escala (mais difícil de acertar que hoje).
- [x] Acertar o perfect start faz o carro sair com a frente levantando de leve (as rodas dianteiras sobem um pouco e assentam), fumaça saindo das rodas traseiras e um impulso inicial (boost) que empurra pela traseira.
- [x] Fora da janela perfeita a largada segue as outras faixas (boa, giro baixo, patinando) como antes.

**Como ficou:** A faixa PERFEITO do medidor de largada virou um trechinho estreito no meio: 63% a 68% do giro máximo (`LAUNCH.perfect` em `src/game.ts`; o medidor de `src/ui/startLights.ts` desenha a faixa a partir dele). A largada perfeita tem arrancada mais forte (escala 1,72 por 1,8 s), nitro por 1,4 s, fumaça nas rodas traseiras (`launchSpin` 0,65, `LAUNCH.perfectSmoke`) e uma leve levantada da frente. `state.launchLift` dura 1,15 s; `launchLiftAngle` sobe a 4,1° em 0,18 s e assenta com um pequeno quique. O renderer gira a carroceria sobre o eixo traseiro (`src/renderer.ts`). Fora da janela, as outras faixas seguem como antes. Teste novo em `tests/game.test.ts`. No navegador: PERFECT START com `launchSpin` 0,56 e fumaça traseira; arfagem da carroceria de −5,4° (frente para cima) que volta em 1,3 s, contra −0,9° numa largada boa.

## R206 · 2026-12-04 15:00 · ✅ Feito

> Implementar também um algoritmo completo de rubber banding baseado em jogos modernos para manter a competição acirrada (no grilling: dificuldade FÁCIL com desempenho ajustado e rubber band nos dois carros, NORMAL ajustado com rubber band só no rival, DIFÍCIL com desempenho real e rubber band só no rival)

**Critérios de aceite:**
- [x] Rubber band invisível e limitado: só por desempenho (velocidade máxima, aceleração, aderência), nunca por posição ou teleporte.
- [x] Zona morta, integral com vazamento, taxa limitada, limites por dificuldade e nível do rival, e fade nos últimos ~15% da distância.
- [x] FÁCIL: o jogador também recebe uma ajuda limitada quando fica atrás. NORMAL e DIFÍCIL: só o rival.
- [x] Desempenho do rival ajustado ao carro do jogador em FÁCIL e NORMAL (mais ou menos pelo nível); real no DIFÍCIL.

**Como ficou:** O rubber band (`src/battle/rubberBand.ts`) mede o gap em segundos, com zona morta de 0,35 s, integral com vazamento e anti-windup, taxa de 0,02/s, limites por dificuldade e nível, e fade nos últimos 15%. Age só no desempenho (velocidade máxima, aceleração e aderência, com limites absolutos), nunca na posição. No FÁCIL o jogador recebe uma ajuda limitada quando fica atrás. `src/battle/match.ts` ajusta o carro do rival ao do jogador no FÁCIL e no NORMAL; no DIFÍCIL os carros são os reais. Testes cobrem zona morta, limites, taxa, fade e ajuda só no FÁCIL.

## R208 · 2026-12-04 15:00 · ✅ Feito

> Quero também um efeito de conseguir pegar o vácuo e aumentar um pouco mais a velocidade máxima

**Critérios de aceite:**
- [x] Vácuo atrás do rival e do trânsito no mesmo sentido, para os dois carros e também no CHALLENGE.
- [x] Até ~30 m e alinhado; carrega em ~0,5 s; até +6% de velocidade máxima e mais aceleração, mais forte quanto mais perto.
- [x] Linhas de vento, som de ar e aviso SLIPSTREAM; o skill SLIPSTREAM usa o mesmo detector.

**Como ficou:** Vácuo (`src/slipstream.ts`) atrás do rival e do trânsito no mesmo sentido, para os dois carros e também no CHALLENGE: até 30 m, cone alinhado, carga em 0,5 s e queda em 0,8 s, até +6% de velocidade máxima e +30% de aceleração, mais forte quanto mais perto. Mostra linhas de vento, som de ar e aviso SLIPSTREAM, e o skill SLIPSTREAM usa o mesmo detector. No navegador o rival chegou a 0,75 de vácuo e o jogador a 0,49 durante o duelo. (R254: rastro de ar em volta do carro, linhas de velocidade azuladas, sopro de túnel e aviso de carga.)

## R209 · 2026-12-04 15:00 · ✅ Feito

> O rival deve ter uma boa IA de pilotagem, tanto para evitar os carros quanto para usar tudo que tem disponível para sair das situações mais complicadas. Ele também pode andar em 2 rodas, deve evitar o máximo bater, tem que ser habilidoso mas não impossível; deve ter uma chance, não alta, de bater em algum carro, e pode cometer falhas, um pouco mais raras que o normal

**Critérios de aceite:**
- [x] IA com linha de corrida, planejamento de velocidade, escolha de faixa pelo trânsito previsto, ultrapassagem e defesa.
- [x] Usa drift (pelas mesmas regras do jogador), duas rodas para passar em vãos estreitos e o vácuo.
- [x] Manobras de emergência: frear, desviar, duas rodas, transferir o drift.
- [x] Erros raros por nível (C erra mais, S quase nunca): frenagem atrasada, curva aberta, raspada, reação lenta e, raramente, batida.

**Como ficou:** A IA (`src/ai/*`) tem linha de corrida, planejamento de velocidade, escolha de faixa pelo trânsito previsto com percepção atrasada, ultrapassagem pelo vácuo e defesa. Faz drift pelas regras do jogador, uma vez por curva conforme a personalidade e com o corredor livre (na Costa em hora do rush, cerca de 0,4 a 0,65 drift por km; no touge, quase toda curva). Passa de duas rodas nos vãos estreitos, freia, desvia ou transfere o drift em emergência, e erra raramente por nível (`src/ai/mistakes.ts`). Testes no Rapier: desvia de carro lento e da contramão, passa de duas rodas, pega vácuo, poucas batidas por km, determinismo. (R236/R237: provocação ao volante quando tem vantagem grande, com distância e número próprios de cada rival.)

## R236 · 2026-12-04 03:10 · ✅ Feito

> Comportamento de provocação: se o rival está vencendo muito na frente, com uma vantagem grande sobre o jogador, ele começa a fazer drifts mais ousados para caçoar do jogador, ou fica andando em duas rodas para tirar onda.

**Critérios de aceite:**
- [x] Com vantagem grande, a IA entra num modo de exibição: drifts mais longos e de ângulo maior nas curvas e em retas, troca de lado (transfer) e trechos em duas rodas nas retas livres.
- [x] O exibicionismo só acontece com pista livre (sem trânsito perto) e para quando o jogador se aproxima, na reta final ou depois de uma batida.
- [x] A caixa do rival mostra a cara de deboche e um movimento próprio enquanto ele se exibe.
- [x] Testado na IA (puro e no Rapier).

**Como ficou:** Provocação ao volante (`src/ai/showOff.ts`, pilotagem em `src/ai/driver.ts`). Com vantagem grande, o rival entra no modo de exibição:
- **drifts ousados:** entra de lado em toda curva que der, aceitando 14% a mais de perda, e segura o drift até 12 s;
- **serpente de drift:** nas retas (curvatura abaixo de 0,0016 rad/m por 2,2 s), desliza para um lado e vira para o outro de 3 a 6 vezes, balançando 2 m para cada lado, com fumaça e marcas;
- **duas rodas:** de 2,6 a 4,4 s numa reta.
Cada número só começa com espaço livre na faixa dele (sem trânsito por perto à frente nem logo atrás) e para quando o espaço acaba. Há pausa de 1,4 a 3,2 s entre os números. Nunca abaixo de 100 km/h, nos últimos 450 m, logo depois de bater, errar ou desviar. O modo continua até a vantagem cair a 70% da que o começou, nunca com o jogador a menos de 45 m. A caixa mostra TAUNTING com aura roxa e faíscas, cara de deboche e um tranco quando o jogador o alcança. Testado puro e no Rapier, e no navegador num duelo real contra o ROYAL CLOWN: uma serpente e duas vezes duas rodas, sem bater.

## R237 · 2026-12-04 03:10 · ✅ Feito

> O comportamento provocativo de movimentos ousados varia de personagem para personagem: alguns começam a pilotagem provocativa com pouca vantagem, outros só com mais.

**Critérios de aceite:**
- [x] Cada rival tem a sua distância para começar a provocar (por exemplo, de uns 60 m nos mais convencidos a uns 300 m nos mais frios) e o seu jeito (mais drift ou mais duas rodas).
- [x] Alguns frios praticamente não provocam.
- [x] O RIVAL SELECT ou a documentação mostram isso, e um teste confere os limites de cada rival.

**Como ficou:** Cada rival tem a sua vantagem para começar a provocar e o seu número (`SHOW_OFF`):
- de 60 a 75 m: BADDIE ANNIE, ROYAL CLOWN, SILVER EYE, TROUBLE & DOUBLE, UNKNOWN GIRL, MISS BRAH;
- de 80 a 120 m: RYU DRAGON, ROSE RIVALZ, MIKE 777, RACER V, RYAN MARTINEZ;
- de 150 a 200 m: GAMER GT123, NASH RASH, ANGEL REVENGE, MERCANT MAN, AGENT NITRO II;
- de 220 a 300 m: PATY SWAN, AGENT NITRO, MERCANT MAN II, TAICHI SUZUKI, MAFUNI;
- de 340 a 400 m: AKIRA AKIMOTO, NANA F., NAMELESS LEADER;
- nunca: AGENT WHEEL e NO NAME.
O número é drift, duas rodas ou os dois alternados. Um rival sem entrada usa um perfil tirado do temperamento. A tabela está no README. `tests/rival-show.test.ts` confere que cada rival tem o seu perfil, que os convencidos começam antes dos frios e que ninguém provoca abaixo da própria vantagem.

## R410 · 2026-12-27 15:19 · ✅ Feito

> Eu quero que você analise quadro a quadro desses dois vídeos abaixo, que são do mesmo jogo, eles Code Game, que eles são jogos mais arcade. Eu quero que você analise a jogabilidade deles, quero que você analise posições da câmera quando ele está correndo, como é o efeito de velocidade, o que tem para dar efeito de velocidade, como a câmera se posiciona num drift, como o drift é fluido, como que a jogabilidade arcade garante a diversão. Quero que você estude quadro a quadro, com base nos vídeos que eu estou te passando, a jogabilidade por completo desse jogo e você adapte e implemente no nosso. Eu quero uma jogabilidade arcade gostosa, fluida, que dê um jeito épico toda vez que ele for fazer alguma coisa tipo um drift, algo do tipo. Então estuda como que esses vídeos aí, quadro a quadro, eles garantem um efeito de velocidade contínua e o drift seja ao mesmo tempo que mentiroso, mas épico e divertido. Analise também o efeito de shake nos carros, de como a carroceria se mexe, se balança, como os drifts são fluidos, e observe também como o salto dos carros em determinados momentos e relevos se comportam, como que As marcas que deixam drift no chão, que deixam marcações, como é feito o grip do carro na própria pista, como as rodas comportam, como elas giram, os efeitos que dão velocidade. Analisa tudo isso, quadro a quadro dos vídeos que eu te mandei anexo, e adapte por completo para a gente deixar essa mecânica arcade focada em alta velocidade e drifts épicos e fluidos. https://youtu.be/DSH-ZQCh15c?is=c8KroPa2o3LyDNrt https://youtu.be/R1_veKpOXsU?is=-VpgacNTvPcIHsNx https://youtu.be/QEzatGFboM8?is=JedTqmo2ZdaWT8kd

**Critérios de aceite:**
- [x] Os três vídeos são analisados quadro a quadro, com medidas anotadas: câmera em corrida e no drift, entrada, sustentação e saída do drift (ângulo, tempo, perda de velocidade), balanço da carroceria, salto e aterrissagem no relevo, marcas de pneu, giro e esterço das rodas, efeitos de velocidade
- [x] O drift entra rápido, segura fluido na curva inteira e sai sem tranco, com pouca perda de velocidade, seguindo os tempos e ângulos medidos; funciona no teclado e no controle
- [x] O grip mantém o carro colado na linha em alta velocidade, e a curva em grip e em drift é comparada antes e depois por uma medição em passo fixo
- [x] A carroceria rola, mergulha, levanta e assenta como na referência; o carro sai do chão nos relevos, pousa com compressão da suspensão e continua dirigível
- [x] Rodas giram e esterçam de acordo com a velocidade e com o contraesterço no drift; as marcas de pneu ficam no chão com o desenho medido, também em curva peraltada
- [x] Efeito de velocidade contínuo, que cresce com a velocidade sem esconder a pista nem o HUD
- [x] A IA e os modos do jogo continuam funcionando com a nova dirigibilidade: relógios, batidas e voltas conferidos nos oito circuitos
- [x] Capturas antes e depois nas mesmas situações e FPS antes e depois

**Como ficou:** Direção arcade refeita a partir dos três vídeos: o drift chega a 35° em 0,35 s (antes 0,49 s), perde 6,1% da velocidade (antes 11,4%), ganha velocidade de lado e fecha em 0,44 s (antes 1,35 s). Curva em grip a 310 km/h sem batida. Saltos em cristas nas oito pistas.

A IA ficou de 1% a 7% mais rápida e os relógios não mudaram, então a folga aumentou. FPS na Forja a 250 km/h em drift: 60 antes e depois, com 1% mais lento de 57,5–59,2 para 59,2–59,5. Quatro rivais juntos terminam nas oito pistas sem respawn. Nota técnica: `.docs/technical/track-frame-jumps.md`. Testes: `tests/arcade-handling.test.ts`. Detalhes em `docs/verification.md`, R410.

## R419 · 2026-12-28 12:40 · ✅ Feito

> Implemente também a possibilitar de estar fazendo drift e ficar apertando para trás e dependendo da velocidade o carro fazer um backreserve drift sem parar de acelerar

**Critérios de aceite:**
- [x] Em drift, com o acelerador apertado, tocar várias vezes para trás faz o carro girar e seguir de ré no drift, sem perder a aceleração
- [x] O giro depende da velocidade: abaixo da mínima ele não acontece, e o drift comum continua como era
- [x] O jogador sai do drift de ré para a frente de forma controlada, sem rodar sozinho nem ficar preso de costas
- [x] Funciona no teclado, no controle e no volante, e a freada e a entrada de drift por toque no freio continuam iguais fora dele
- [x] Testes automáticos cobrem a entrada, a velocidade mínima, a aceleração mantida e a saída

**Como ficou:** - **Como fazer:** no meio de um drift, com o acelerador no fundo, dois toques no freio em até 0,75 s, ou segurar. Vale no teclado, no controle, no volante e no toque, porque todos passam pelo mesmo comando.
- **O que acontece**, a 250 km/h: o carro gira de 40° até 160°, desliza de ré e completa a volta em cerca de 1,2 s, com a velocidade subindo de 252 para 265 km/h. Cada toque a mais segura a ré por mais meio segundo, até um limite de 0,35 s a 140 km/h e 2,2 s a 280 km/h.
- **Abaixo de 140 km/h** não acontece.
- **Não mudou:** o toque de freio que inicia o drift, o freio fora do drift e os rivais, que não fazem a manobra.
- **Painel:** o medidor de ângulo não entra em alerta durante a manobra, e aparece REVERSE DRIFT.

Checagens: `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.

## R421 · 2026-12-28 12:47 · ✅ Feito

> Com base nos vídeos que te mandei analise os flips no ar, os carros devem fazer pelo
> Menos um no ar sozinhos sempre que possível

**Critérios de aceite:**
- [x] Os flips dos vídeos estão medidos na nota: eixo, tempo por volta, quantas voltas por salto e o que a câmera faz
- [x] Em todo salto com tempo de voo suficiente o carro dá pelo menos um flip completo sozinho, sem comando do jogador, e mais de um nos saltos longos
- [x] O carro sempre pousa sobre as quatro rodas, com o giro completo, e não atravessa a pista enquanto gira
- [x] Vale para o jogador e para os rivais
- [x] Testes automáticos cobrem o voo curto (sem flip), o flip completo e o flip múltiplo

**Como ficou:** - **O que os vídeos mostram:** o carro gira em torno do próprio comprimento, de 0,65 a 0,84 s por volta, duas ou três voltas por salto, e nivela de 0,1 a 0,25 s antes de tocar. A câmera não gira com ele.
- **Agora** todo voo com pelo menos 0,73 s tem um giro completo e automático; os longos têm dois ou três. O jogo calcula o tempo de voo na saída da rampa, e por isso a volta sempre fecha e o carro pousa nivelado, sobre as quatro rodas.
- **Na corrida**, por carro: 23 a 24 giros na Forja Solar, 17 no Reino da Selva, 19 a 20 no Reino das Nuvens, 13 no Reino do Gelo, 11 na Volta da Caldera, 7 no Reino do Vulcão, 6 a 8 no Pico Cobalto e 2 no Anel do Âmbar.
- **Sem giro:** voos curtos demais para uma volta inteira, como o do relevo de 940 m do Anel do Âmbar (0,4 s).
- **Nenhum canto da carroceria** entra na pista durante o giro, em nenhum dos 58 saltos, a 160, 220, 280 e 340 km/h.

Checagens: `tsc` sem erros, `npm test` 595/595, build, e 0 erros no console em todas as rodadas headless. O drift de ré foi testado pelo comando de freio, que teclado, controle e volante compartilham; não houve teste com um controle ou volante de verdade.
