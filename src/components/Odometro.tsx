import { useEffect, useRef } from 'react';
import { reduzido } from '../lib/movimento';

/* M8 Odômetro: cada dígito é uma fita 0–9 0–9 que roda até 10 + dígito (uma volta completa) quando o número entra 40%
   na tela, uma vez por visita. 1100ms com a curva decolagem (no CSS), 70ms entre dígitos. Movimento reduzido: valor
   final direto. Leitores de tela recebem o valor inteiro (role="img" + aria-label). */
export function Odometro({ valor }: { valor: string }) {
  const raiz = useRef<HTMLSpanElement>(null);
  const partes = valor.split('');

  useEffect(() => {
    const el = raiz.current; if (!el) return;
    const fitas = Array.from(el.querySelectorAll<HTMLElement>('.odometro__fita'));
    const final = () => fitas.forEach((f) => f.style.setProperty('--d', f.dataset.alvo!));
    if (reduzido() || !('IntersectionObserver' in window)) { final(); return; }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      fitas.forEach((f, i) => { f.style.transitionDelay = i * 70 + 'ms'; f.style.setProperty('--d', f.dataset.alvo!); });
      io.disconnect();
    }, { threshold: 0.4 });
    io.observe(el);
    return () => io.disconnect();
  }, [valor]);

  return (
    <span className="odometro" ref={raiz} role="img" aria-label={valor}>
      {partes.map((ch, i) => /\d/.test(ch) ? (
        <span className="odometro__digito" aria-hidden="true" key={i}>
          <span className="odometro__fita" data-alvo={10 + Number(ch)}>
            {Array.from({ length: 20 }, (_, k) => <span key={k}>{k % 10}</span>)}
          </span>
        </span>
      ) : <span aria-hidden="true" key={i}>{ch === ' ' ? ' ' /* espaço comum some no flex */ : ch}</span>)}
    </span>
  );
}
