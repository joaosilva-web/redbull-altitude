import { useEffect, useRef, useState } from 'react';
import { reduzido } from '../lib/movimento';

/* M9 Contagem de salto: 3, 2, 1, JÁ (520ms cada) e o painel sai por cima. Só na primeira visita da sessão;
   com movimento reduzido termina na hora. Não segura o conteúdo: a página já está montada por baixo. */
const SEQ = ['3', '2', '1', 'JÁ'];
const CHAVE = 'rb-altitude-contagem';

function jaViu() {
  try { return sessionStorage.getItem(CHAVE) === '1'; } catch { return false; }
}

export function Contagem() {
  const [mostrar] = useState(() => !jaViu());
  const [concluida, setConcluida] = useState(false);
  const num = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const raiz = document.documentElement;
    if (!mostrar) { raiz.classList.add('is-pronto'); return; }
    try { sessionStorage.setItem(CHAVE, '1'); } catch { /* sessão sem armazenamento: mostra de novo na próxima */ }
    if (reduzido()) {
      if (num.current) num.current.textContent = 'JÁ';
      setConcluida(true); raiz.classList.add('is-pronto');
      return;
    }
    const timers = SEQ.map((s, i) => setTimeout(() => {
      const el = num.current; if (!el) return;
      el.textContent = s;
      el.animate?.([{ transform: 'translateY(40%) scaleY(1.3)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.12,.9,.2,1)' });
    }, i * 520));
    timers.push(setTimeout(() => { setConcluida(true); raiz.classList.add('is-pronto'); }, SEQ.length * 520 + 200));
    return () => timers.forEach(clearTimeout);
  }, [mostrar]);

  if (!mostrar) return null;
  return (
    <div className={'contagem' + (concluida ? ' is-concluida' : '')} aria-hidden="true">
      <span className="contagem__numero" ref={num}>3</span>
      <div className="contagem__rodape t-hud"><span>Altitude de salto · 39 000 m</span><span>Conceito não oficial</span></div>
    </div>
  );
}
