import { useEffect, useRef, useState } from 'react';
import { reduzido } from '../lib/movimento';

/* 30 000 m · Te dá asas. Vídeo dentro da tipografia (padrão .video-tipografia do design system): a palavra "Asas"
   é a janela por onde o vídeo aparece. O recorte é um <clipPath> SVG com o mesmo texto, medido sobre a palavra real
   (que continua no fluxo e dá o tamanho). Sem vídeo (erro ou antes de medir), a palavra mostra o céu animado do sistema.
   Vídeo: montagem de produto da página oficial do Red Bull Energy Drink (redbull.com/br-pt), sem som, usada só neste
   conceito não oficial. Só toca com a seção na tela; o botão pausa e retoma (WCAG 2.2.2); com movimento reduzido
   começa parado na capa. */
const VIDEO = '/video/asas.mp4';
const CAPA = '/video/asas-capa.jpg';

export function Asas() {
  const [pausado, setPausado] = useState(() => reduzido());
  const [comVideo, setComVideo] = useState(false);
  const secaoRef = useRef<HTMLElement>(null);
  const palavraRef = useRef<HTMLParagraphElement>(null);
  const baseRef = useRef<HTMLSpanElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const textoRef = useRef<SVGTextElement>(null);
  const contornoRef = useRef<SVGTextElement>(null);
  const camadaRef = useRef<SVGSVGElement>(null);
  const naTelaRef = useRef(false);
  const pausadoRef = useRef(pausado);

  /* Mede a palavra e posiciona vídeo + recorte exatamente sobre as letras. */
  useEffect(() => {
    const p = palavraRef.current, v = videoRef.current, t = textoRef.current, marca = baseRef.current;
    const c = contornoRef.current, camada = camadaRef.current;
    if (!p || !v || !t || !marca || !c || !camada) return;

    const ajustar = () => {
      const cs = getComputedStyle(p);
      const caixaP = p.getBoundingClientRect();
      const faixa = document.createRange();
      faixa.selectNodeContents(p);
      const letras = faixa.getBoundingClientRect();
      const tam = parseFloat(cs.fontSize);
      const base = marca.getBoundingClientRect().top - caixaP.top;
      const topo = base - tam * 0.86, fundo = base + tam * 0.06; /* folga acima das maiúsculas e abaixo da linha */

      /* vídeo e camada do contorno ocupam a mesma caixa; o recorte usa as coordenadas dessa caixa */
      for (const el of [v, camada] as (HTMLElement | SVGSVGElement)[]) {
        el.style.left = `${letras.left - caixaP.left}px`;
        el.style.top = `${topo}px`;
        el.style.width = `${letras.width}px`;
        el.style.height = `${fundo - topo}px`;
      }
      for (const el of [t, c]) {
        el.style.fontFamily = cs.fontFamily;
        el.style.fontWeight = cs.fontWeight;
        el.style.fontStretch = cs.fontStretch;
        el.style.fontSize = cs.fontSize;
        el.style.letterSpacing = cs.letterSpacing;
        el.setAttribute('x', '0');
        el.setAttribute('y', String(base - topo));
      }
      setComVideo(true);
    };

    let vivo = true;
    document.fonts.ready.then(() => vivo && ajustar());
    const obs = new ResizeObserver(() => ajustar());
    obs.observe(p);
    const falhou = () => setComVideo(false);
    v.addEventListener('error', falhou);
    v.querySelector('source')?.addEventListener('error', falhou);
    return () => {
      vivo = false;
      obs.disconnect();
      v.removeEventListener('error', falhou);
    };
  }, []);

  /* Toca só com a seção na tela e sem pausa. */
  useEffect(() => {
    const s = secaoRef.current, v = videoRef.current;
    if (!s || !v) return;
    const io = new IntersectionObserver(([e]) => {
      naTelaRef.current = e.isIntersecting;
      if (e.isIntersecting && !pausadoRef.current) v.play().catch(() => {});
      else v.pause();
    }, { rootMargin: '200px 0px' });
    io.observe(s);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    pausadoRef.current = pausado;
    const v = videoRef.current;
    if (!v) return;
    if (pausado) v.pause();
    else if (naTelaRef.current) v.play().catch(() => {});
  }, [pausado]);

  return (
    <section className="ov-secao ov-asas" id="z-asas" aria-labelledby="asas-titulo" ref={secaoRef}>
      <div className="grade ov-recuo">
        <p className="ov-rotulo t-hud col-total" data-reveal><b>02</b> 30 000 m · Os primeiros segundos</p>
        <div className="ov-asas__palavra" aria-hidden="true">
          <p
            ref={palavraRef}
            className={`video-tipografia${comVideo ? ' is-com-video' : ''}`}
            style={{ animationPlayState: pausado ? 'paused' : undefined }}
          >
            Asas<span ref={baseRef} className="ov-asas__base" />
          </p>
          <video
            ref={videoRef}
            className="ov-asas__video"
            muted
            loop
            playsInline
            preload="none"
            poster={CAPA}
            tabIndex={-1}
            style={{ clipPath: 'url(#asas-recorte)', WebkitClipPath: 'url(#asas-recorte)', visibility: comVideo ? 'visible' : 'hidden' }}
          >
            <source src={VIDEO} type="video/mp4" />
          </video>
          {/* recorte do vídeo + contorno fino de luz, para a palavra não sumir nos trechos escuros do vídeo */}
          <svg className="ov-asas__recorte" ref={camadaRef} focusable="false" style={{ visibility: comVideo ? 'visible' : 'hidden' }}>
            <defs>
              <clipPath id="asas-recorte" clipPathUnits="userSpaceOnUse">
                <text ref={textoRef}>ASAS</text>
              </clipPath>
            </defs>
            <text ref={contornoRef} className="ov-asas__contorno">ASAS</text>
          </svg>
        </div>
        <div className="ov-asas__lado">
          <h2 className="t-h2" id="asas-titulo" data-reveal>Ninguém nasce com asas.</h2>
          <p className="t-corpo t-suave" data-reveal data-ordem="1">
            Sem motor, sem asa, só o corpo apontado para baixo. No salto de verdade, bastaram 34 segundos para passar a
            velocidade do som. É aqui que a gente descobre o que te dá asas.
          </p>
          <div className="ov-asas__play" data-reveal data-ordem="2">
            <button
              type="button"
              className="botao-icone"
              aria-pressed={pausado}
              aria-label={pausado ? 'Retomar o vídeo da palavra Asas' : 'Pausar o vídeo da palavra Asas'}
              onClick={() => setPausado((p) => !p)}
            >
              {pausado ? (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><path d="M6 4l10 6-10 6z" /></svg>
              ) : (
                <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="3" height="12" /><rect x="12" y="4" width="3" height="12" /></svg>
              )}
            </button>
            <span className="t-hud">{pausado ? 'Retomar' : 'Pausar'} o vídeo</span>
          </div>
        </div>
      </div>
    </section>
  );
}
