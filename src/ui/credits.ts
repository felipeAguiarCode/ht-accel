export function renderCredits(content: HTMLElement): void {
  content.innerHTML = `
    <article class="hw-credits" lang="pt-BR">
      <header><div class="eyebrow">CRÉDITOS</div><h2>Hot Wheels AcceleRacers</h2>
        <p>Criação e desenvolvimento por <strong>Felipe Silva Aguiar</strong>.</p>
        <div class="hw-credit-links"><a href="https://github.com/felipeAguiarCode" target="_blank" rel="noopener noreferrer">GitHub · @felipeAguiarCode</a>
          <a href="https://www.linkedin.com/in/felipeaguiar-exe/" target="_blank" rel="noopener noreferrer">LinkedIn</a></div>
      </header>
      <h3>Como o jogo foi feito</h3>
      <dl>
        <div><dt>Pistas e cenários</dt><dd>Curvas amostradas ao longo do traçado geram a pista laranja, as barreiras e os suportes. O relevo, as ilhas e os detalhes laterais usam regras procedurais e verificações de espaço livre.</dd></div>
        <div><dt>Carros e corrida</dt><dd>Os modelos da coleção têm rodas e peças separadas para animação. Um passo de física fixo simula direção, aderência e colisões. A IA escolhe a linha e adapta a velocidade às curvas.</dd></div>
        <div><dt>Menus, câmeras e efeitos</dt><dd>HTML, CSS e SVG desenham a interface. Câmeras do próprio jogo produzem os clipes e as fotos. Fumaça, faíscas e marcas de pneus são geradas em tempo real.</dd></div>
        <div><dt>Som e ferramentas</dt><dd>Web Audio mistura motores, colisões e trilha. FFmpeg codifica o áudio e o vídeo. O Chrome é usado para testar as corridas, medir quadros e capturar imagens.</dd></div>
      </dl>
      <h3>Bibliotecas</h3>
      <ul>
        <li><a href="https://threejs.org/" target="_blank" rel="noopener noreferrer">Three.js</a> · renderização 3D, MIT</li>
        <li><a href="https://rapier.rs/" target="_blank" rel="noopener noreferrer">Rapier</a> · física WebAssembly, Apache 2.0</li>
        <li><a href="https://esbuild.github.io/" target="_blank" rel="noopener noreferrer">esbuild</a> · compilação, MIT</li>
        <li><a href="https://sharp.pixelplumbing.com/" target="_blank" rel="noopener noreferrer">Sharp</a> · conversão das capturas, Apache 2.0</li>
      </ul>
      <p>Tipografia SIL Open Font License. Barlow, Barlow Condensed, Saira, Dela Gothic One, M PLUS 1p, Yuji Syuku, Shippori Mincho B1 e DSEG7.</p>
      <h3>Trilha sonora</h3>
      <ul>
        <li><a href="https://commons.wikimedia.org/wiki/File:Portrayal_-_01_-_Lost_Souls.ogg" target="_blank" rel="noopener noreferrer">Lost Souls — Portrayal</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></li>
        <li><a href="https://commons.wikimedia.org/wiki/File:Gazapo_-_Belafonte_Sensacional_(song).ogg" target="_blank" rel="noopener noreferrer">Gazapo — Belafonte Sensacional</a> · <a href="https://creativecommons.org/licenses/by/3.0/">CC BY 3.0</a></li>
      </ul>
      <p>As faixas foram recodificadas e divididas em blocos para reprodução durante o jogo.</p>
      <h3>Modelos, efeitos e demais recursos</h3>
      <div class="hw-credit-links"><a href="./assets/VEHICLE_CREDITS.txt" target="_blank" rel="noopener noreferrer">Créditos dos veículos</a>
        <a href="./assets/CREDITS.txt" target="_blank" rel="noopener noreferrer">Créditos e licenças dos recursos</a></div>
      <p class="note">Projeto independente de fãs. As marcas e os nomes pertencem aos respectivos titulares.</p>
    </article>`;
}
