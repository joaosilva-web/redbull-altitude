import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import type { Rotulo } from '../data/rotulos';
import { limitar } from '../lib/movimento';
import { reajustarCor, trocarCor } from '../lib/ondaCor';

const Lata3D = lazy(() => import('../components/Lata3D'));

/* 500 m · Produto (zona sol) · M13. A lata 3D dá uma volta enquanto a seção passa, sobre o disco solar; arrasto gira
   à mão. As setas e o seletor trocam de edição: a lata sai em parábola e a próxima chega pelo outro lado, e o fundo
   ganha a cor da edição numa onda que nasce do círculo atrás da lata, no mesmo tempo e curva. */
export function Produto({ webgl }: { webgl: boolean }) {
  const secao = useRef<HTMLElement>(null);
  const seletor = useRef<HTMLDivElement>(null);
  const [montado, setMontado] = useState(false);

  useEffect(() => {
    setMontado(true); /* o seletor de edições é desenhado depois que a coluna de texto existe */
    const el = secao.current; if (!el) return;
    const ajustar = () => reajustarCor(el);
    addEventListener('resize', ajustar);
    return () => removeEventListener('resize', ajustar);
  }, []);

  const progresso = useCallback(() => {
    const el = secao.current; if (!el) return 0;
    const r = el.getBoundingClientRect();
    return limitar((innerHeight - r.top) / (innerHeight + r.height), 0, 1);
  }, []);
  const aoTrocar = useCallback((r: Rotulo, inicial: boolean) => { if (secao.current) trocarCor(secao.current, r.cores, inicial); }, []);

  return (
    <section className="ov-secao ov-produto zona-sol" id="z-produto" ref={secao} data-onda-cor aria-labelledby="produto-titulo">
      <div className="ov-produto__ondas" data-ondas aria-hidden="true" />
      <div className="grade ov-recuo">
        <div className="ov-produto__palco">
          <span className="ov-produto__disco" aria-hidden="true" data-onda-origem />
          {webgl && montado && (
            <Suspense fallback={null}>
              <Lata3D inicial="summer-morango" progresso={progresso} aoTrocar={aoTrocar} seletorRef={seletor} />
            </Suspense>
          )}
        </div>
        <div className="ov-produto__texto">
          <p className="ov-rotulo t-hud" data-reveal><b>09</b> 500 m · Combustível</p>
          <h2 className="t-h1" id="produto-titulo" data-reveal>A lata, em 3D, gira com a queda.</h2>
          <p className="t-corpo" data-reveal data-ordem="1">
            Cada edição com a sua cor. Ela dá uma volta enquanto você desce; arraste para girar à mão. As setas trocam de
            edição: a lata sai em parábola, a próxima chega pelo outro lado e o fundo muda junto.
          </p>
          <div className="lata-edicoes" ref={seletor} data-reveal data-ordem="2" role="group" aria-label="Edições" />
        </div>
      </div>
    </section>
  );
}
