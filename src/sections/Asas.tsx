import { useState } from 'react';

/* 30 000 m · Te dá asas. Vídeo dentro da tipografia (padrão .video-tipografia do design system): a palavra "Asas"
   é a janela por onde o vídeo de ação aparece. Enquanto não há o vídeo oficial, roda o céu provisório do sistema
   (degradê animado por CSS). O botão pausa e retoma o movimento (WCAG 2.2.2); com movimento reduzido ele já vem parado. */
export function Asas() {
  const [pausado, setPausado] = useState(false);

  return (
    <section className="ov-secao ov-asas" id="z-asas" aria-labelledby="asas-titulo">
      <div className="grade ov-recuo">
        <p className="ov-rotulo t-hud col-total" data-reveal><b>02</b> 30 000 m · Te dá asas</p>
        <p
          className="video-tipografia ov-asas__palavra"
          aria-hidden="true"
          style={{ animationPlayState: pausado ? 'paused' : undefined }}
        >
          Asas
        </p>
        <div className="ov-asas__lado">
          <h2 className="t-h2" id="asas-titulo" data-reveal>Red Bull te dá asas.</h2>
          <p className="t-corpo t-suave" data-reveal data-ordem="1">
            O vídeo de ação oficial roda dentro da palavra. Por enquanto, um céu provisório ocupa o lugar do vídeo.
          </p>
          <div className="ov-asas__play" data-reveal data-ordem="2">
            <button
              type="button"
              className="botao-icone"
              aria-pressed={pausado}
              aria-label={pausado ? 'Reproduzir vídeo' : 'Pausar vídeo'}
              onClick={() => setPausado((p) => !p)}
            >
              {pausado ? (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 4l10 6-10 6z" /></svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="3" height="12" /><rect x="12" y="4" width="3" height="12" /></svg>
              )}
            </button>
            <span className="t-hud">{pausado ? 'Reproduzir' : 'Pausar'} · vídeo (provisório)</span>
          </div>
        </div>
      </div>
    </section>
  );
}
