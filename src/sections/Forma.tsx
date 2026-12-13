import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { limitar } from '../lib/movimento';

const Particulas = lazy(() => import('../three/Particulas'));

/* 12 000 m · Forma (M4). A única seção fixada do site: 320vh com o palco preso na tela e três passos (asa, sol,
   número), um por terço da seção. Começo, meio e saída previsíveis; a rolagem nunca é sequestrada. No passo do sol,
   o logo oficial aparece no canto. Celular: cena em cima, só o passo atual embaixo, 2 600 partículas (6 000 no desktop). */
const PASSOS = [
  { hud: '04 · 12 000 m', titulo: 'Asas', texto: 'Você abre os braços e o corpo vira asa. É assim que se controla uma queda.' },
  { hud: '05 · 10 000 m', titulo: 'O sol', texto: 'O sol bate de frente e acende tudo de amarelo, o mesmo disco que você conhece do logo.' },
  { hud: '06 · 9 000 m', titulo: '39 km', texto: 'Olhe para cima: trinta e nove quilômetros de céu ficaram para trás.' },
];

export function Forma({ webgl }: { webgl: boolean }) {
  const secao = useRef<HTMLElement>(null);
  const [passo, setPasso] = useState(0);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const el = secao.current; if (!el) return;
    const verificar = () => {
      const r = el.getBoundingClientRect();
      const p = limitar(-r.top / Math.max(r.height - innerHeight, 1), 0, 0.999);
      setPasso(Math.floor(p * 3)); /* o React ignora se o valor não mudou */
    };
    addEventListener('scroll', verificar, { passive: true });
    addEventListener('resize', verificar);
    verificar();
    const io = 'IntersectionObserver' in window
      ? new IntersectionObserver(([e]) => setVisivel(e.isIntersecting), { rootMargin: '30% 0px' })
      : null;
    if (io) io.observe(el); else setVisivel(true);
    return () => { removeEventListener('scroll', verificar); removeEventListener('resize', verificar); io?.disconnect(); };
  }, []);

  const quantidade = typeof innerWidth === 'number' && innerWidth < 700 ? 2600 : 6000; /* celular: menos pontos */

  return (
    <section className="ov-forma" id="z-forma" ref={secao} data-passo={passo} aria-labelledby="forma-titulo">
      <h2 className="sr-only" id="forma-titulo">Em queda: o corpo vira asa, o sol aparece, o céu fica para trás</h2>
      <div className="ov-forma__fixo">
        <ol className="ov-forma__passos ov-recuo">
          {PASSOS.map((p, i) => (
            <li key={p.titulo} className={i === passo ? 'is-ativo' : undefined} aria-current={i === passo ? 'step' : undefined}>
              <span className="t-hud t-suave">{p.hud}</span>
              <h3>{p.titulo}</h3>
              <p className="t-corpo t-suave">{p.texto}</p>
            </li>
          ))}
        </ol>
        <div className="ov-forma__cena">
          {webgl && (
            <Suspense fallback={null}>
              <Particulas passo={passo} quantidade={quantidade} visivel={visivel} />
            </Suspense>
          )}
          <span className="ov-forma__logo"><img src="/img/redbull-logo-oficial.svg" alt="" width={212} height={34} /></span>
        </div>
      </div>
    </section>
  );
}
