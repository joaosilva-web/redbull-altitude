import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { limitar } from '../lib/movimento';

const NuvensVento = lazy(() => import('../three/NuvensVento'));

/* 20 000 m · Nuvens (M3). Seção de 190vh com o palco das nuvens preso na tela (sticky, 40vh acima da seção, com as
   bordas em degradê); o texto passa por cima. Os cirros derivam sozinhos, o scroll os desloca e o cursor os empurra.
   Botão de pausa ao lado (WCAG 2.2.2). */
export function Nuvens({ webgl }: { webgl: boolean }) {
  const secao = useRef<HTMLElement>(null);
  const [pausado, setPausado] = useState(false);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = secao.current;
    if (!el || !('IntersectionObserver' in window)) { setVisivel(true); return; }
    const io = new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { rootMargin: '45% 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const progresso = useCallback(() => {
    const el = secao.current; if (!el) return 0.5;
    const r = el.getBoundingClientRect();
    return limitar((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
  }, []);

  return (
    <section className="nuvens ov-nuvens" id="z-nuvens" ref={secao} aria-labelledby="nuvens-titulo">
      <div className="ov-nuvens__palco" aria-hidden="true">
        {webgl && (
          <Suspense fallback={null}>
            <NuvensVento progresso={progresso} pausado={pausado} visivel={visivel} />
          </Suspense>
        )}
      </div>
      <div className="grade ov-recuo">
        <h2 className="t-display ov-nuvens__titulo" id="nuvens-titulo" data-reveal>
          <span className="tipo-velocidade">Atravesse<br />as nuvens</span>
        </h2>
        <div className="ov-nuvens__texto">
          <p className="ov-rotulo t-hud" data-reveal><b>03</b> 20 000 m · O frio</p>
          <p className="t-lead" data-reveal data-ordem="1">
            A 18 mil metros, o ar chega a 70 graus negativos. Os cirros passam rasgados ao seu lado, finos como fumaça. Passe o
            cursor: eles abrem caminho para você.
          </p>
          <div className="ov-nuvens__acoes" data-reveal data-ordem="2">
            <a className="link-trajetoria" href="#z-forma">Continuar a queda</a>
            <button
              type="button"
              className="botao-icone"
              aria-pressed={pausado}
              aria-label={pausado ? 'Retomar o movimento das nuvens' : 'Pausar o movimento das nuvens'}
              onClick={() => setPausado((p) => !p)}
            >
              {pausado ? (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 4l10 6-10 6z" /></svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="3" height="12" /><rect x="12" y="4" width="3" height="12" /></svg>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
