// HTML de la experiencia (se inyecta dentro de .recap-root)
export const PLANTILLA = `<canvas id="scene" aria-label="Casa navideña de Be Fit Lab"></canvas>

  <!-- barra superior: vidrio líquido -->
  <header class="top" id="top">
    <div class="glass capsule"><img src="/favicon_peach.png" alt="" class="peach"><span class="who" id="tTitle"></span><span class="sep"></span><span class="prog" id="prog">0/11</span></div>
    <div class="right">
      <button class="glass round" id="btnStory" hidden aria-label="Ver y compartir mi resumen"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 8l5-5 5 5"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg></button>
      <button class="glass round" id="btnGuide" aria-label="Recorrido guiado" title="Recorrido guiado: abre las ventanas solas, una tras otra"><svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg></button>
      <button class="glass salir" id="btnClose" aria-label="Salir y volver a la app"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M10 16l-4-4 4-4M6 12h10"/></svg><span>Salir</span></button>
      <button class="glass round" id="mute" aria-label="Silenciar o activar música"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M11 5 6 9H3v6h3l5 4z"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/><path class="x" d="M16 9l6 6M22 9l-6 6"/></svg></button>
    </div>
  </header>

  <div class="hint glass hide" id="hint">Toca la puerta</div>

  <!-- bienvenida: carta en sobre -->
  <section class="envelope welcome" id="welcome" aria-live="polite">
    <div class="env-back"></div><div class="env-flap"></div>
    <div class="letter">
      <div class="eye" id="wEye">Pasa, estás en casa</div>
      <h1 id="wTit" class="foil">Tu temporada</h1>
      <div class="lab" id="wRange">Be Fit Lab</div>
      <p class="sub" id="wSub">Ábrelas en el orden que quieras.</p>
    </div>
    <i class="seal" aria-hidden="true"></i>
    <div class="pocket"><button class="cta" id="btnFoyer">Ver mi casa</button></div>
  </section>

  <!-- dato de cada ventana: carta en sobre -->
  <section class="envelope card" id="card" aria-hidden="true" aria-live="polite">
    <div class="env-back"></div><div class="env-flap"></div>
    <div class="letter">
      <div class="eye" id="cEye">Ventana 1</div>
      <div class="val foil" id="cVal">148</div>
      <div class="lab" id="cLab">clases</div>
      <p class="sub" id="cSub"></p>
    </div>
    <div class="pocket">
      <button class="cta ghost" id="btnBack">Volver</button>
      <button class="cta ig" id="btnShareWin" aria-label="Compartir esta ventana en Instagram"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/></svg></button>
      <button class="cta" id="btnNext">Siguiente</button>
    </div>
  </section>

  <!-- telón -->
  <div class="curtain" id="curtain">
    <div class="spot"></div>
    <div class="half l"><i class="tie"></i></div><div class="half r"><i class="tie"></i></div>
    <div class="valance"><div class="fringe"></div></div>
    <div class="dust" id="dust"></div>
    <div class="txt">
      <div class="a">Ya casi…</div>
      <div class="b">Tu temporada</div>
      <div class="c">Be Fit Lab · Navidad 2026</div>
      <button class="open-btn glass" id="btnOpen">Abrir el telón</button>
    </div>
    <div class="firma">Una experiencia de KaiZen</div>
  </div>

  <!-- compartir: historias para Instagram -->
  <section class="share" id="share" aria-hidden="true">
    <div class="share-in">
      <div class="share-top"><div><div class="eye">Para tus historias</div><h2 id="shTitle">Comparte tu temporada</h2></div><button class="glass round dark" id="shClose" aria-label="Cerrar"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>
      <div class="share-strip" id="shStrip"></div>
      <p class="share-note" id="shNote">Etiqueta a <b>@befitlab</b> y usa <b>#MiTemporadaBeFit</b></p>
      <div class="row"><button class="cta ghost" id="shSave">Guardar</button><button class="cta" id="shGo">Compartir en Instagram</button></div>
      <p class="share-firma">Hecho por KaiZen</p>
    </div>
  </section>
  <div class="toast" id="toast"></div>
  `;
