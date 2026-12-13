import { useEffect, useRef, type ReactNode } from 'react';
import { limitar, reduzido } from '../lib/movimento';

/* M5 Anel 3D (porte de interactions.js do design system): itens num anel em perspectiva que gira por arrasto (com
   inércia e encaixe), botões, setas do teclado, foco (o item focado vem para a frente) e também com o scroll da página
   (desvio de até ±25°). Itens de trás ficam apagados e sem clique. */
type Props = { itens: ReactNode[]; rotulo: string; rotuloItem: string };

export function Anel3D({ itens, rotulo, rotuloItem }: Props) {
  const raiz = useRef<HTMLDivElement>(null);
  const contador = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = raiz.current; if (!el) return;
    const itensAnel = Array.from(el.querySelectorAll<HTMLElement>('.anel-3d__item'));
    const n = itensAnel.length; if (!n) return;
    el.style.setProperty('--n', String(n));
    itensAnel.forEach((it, i) => it.style.setProperty('--i', String(i)));
    const passo = 360 / n;
    let ang = 0, alvo = 0, desvio = 0, arrastando = false, moveu = 0, x0 = 0, a0 = 0, vx = 0, ux = 0, ut = 0, rodando = false;
    const frente = () => (((Math.round(-alvo / passo) % n) + n) % n);
    const desenhar = () => {
      const total = ang + desvio;
      el.style.setProperty('--angulo', total.toFixed(3) + 'deg');
      itensAnel.forEach((it, i) => {
        const rel = (((i * passo + total) % 360) + 360) % 360, cos = Math.cos((rel * Math.PI) / 180);
        it.style.opacity = (0.15 + 0.85 * Math.max(cos, 0)).toFixed(3);
        it.style.pointerEvents = cos > 0.5 ? 'auto' : 'none';
        it.classList.toggle('is-frente', i === frente());
      });
      if (contador.current) contador.current.textContent = String(frente() + 1).padStart(2, '0');
    };
    const animar = () => {
      if (reduzido()) { ang = alvo; desenhar(); rodando = false; return; }
      ang += (alvo - ang) * 0.1;
      desenhar();
      if (Math.abs(alvo - ang) > 0.02 || arrastando) requestAnimationFrame(animar); else { ang = alvo; desenhar(); rodando = false; }
    };
    const chutar = () => { if (!rodando) { rodando = true; requestAnimationFrame(animar); } };
    const encaixar = () => { alvo = Math.round(alvo / passo) * passo; chutar(); };

    const baixo = (e: PointerEvent) => {
      if (e.button !== 0 || (e.target as HTMLElement).closest('.anel-3d__controles')) return;
      arrastando = true; moveu = 0; x0 = ux = e.clientX; ut = performance.now(); a0 = alvo; vx = 0;
      el.classList.add('is-arrastando');
      chutar();
    };
    const mover = (e: PointerEvent) => {
      if (!arrastando) return;
      const agora = performance.now();
      vx = (e.clientX - ux) / Math.max(agora - ut, 1); ux = e.clientX; ut = agora;
      moveu = Math.max(moveu, Math.abs(e.clientX - x0));
      alvo = a0 + (e.clientX - x0) * 0.22;
    };
    const cima = () => {
      if (!arrastando) return;
      arrastando = false; el.classList.remove('is-arrastando');
      alvo += limitar(vx, -3, 3) * 60; /* inércia */
      encaixar();
    };
    const clique = (e: MouseEvent) => {
      const b = (e.target as HTMLElement).closest<HTMLElement>('[data-anel]');
      if (b) { alvo += b.dataset.anel === 'proximo' ? -passo : passo; encaixar(); return; }
      if (moveu > 6) { e.preventDefault(); e.stopPropagation(); } /* arrasto não vira clique */
    };
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') { alvo += passo; encaixar(); }
      if (e.key === 'ArrowRight') { alvo -= passo; encaixar(); }
    };
    const foco = (e: FocusEvent) => {
      const it = (e.target as HTMLElement).closest<HTMLElement>('.anel-3d__item'); if (!it) return;
      let desejado = -itensAnel.indexOf(it) * passo;
      desejado += Math.round((alvo - desejado) / 360) * 360;
      alvo = desejado; chutar();
    };
    const rolar = () => {
      if (reduzido()) { if (desvio) { desvio = 0; desenhar(); } return; }
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const d = ((innerHeight - r.top) / (innerHeight + r.height) - 0.5) * -50;
      if (Math.abs(d - desvio) > 0.05) { desvio = d; desenhar(); }
    };

    el.addEventListener('pointerdown', baixo);
    addEventListener('pointermove', mover);
    addEventListener('pointerup', cima);
    el.addEventListener('click', clique, true);
    el.addEventListener('keydown', tecla);
    el.addEventListener('focusin', foco);
    addEventListener('scroll', rolar, { passive: true });
    rolar(); desenhar();
    return () => {
      el.removeEventListener('pointerdown', baixo);
      removeEventListener('pointermove', mover);
      removeEventListener('pointerup', cima);
      el.removeEventListener('click', clique, true);
      el.removeEventListener('keydown', tecla);
      el.removeEventListener('focusin', foco);
      removeEventListener('scroll', rolar);
    };
  }, [itens.length]);

  const total = String(itens.length).padStart(2, '0');
  return (
    <div className="anel-3d" ref={raiz} tabIndex={0} aria-roledescription="carrossel" aria-label={rotulo}>
      <div className="anel-3d__cena">
        <div className="anel-3d__eixo">
          {itens.map((item, i) => <div className="anel-3d__item" key={i}>{item}</div>)}
        </div>
      </div>
      <p className="anel-3d__contador t-hud"><b ref={contador}>01</b> / {total}</p>
      <div className="anel-3d__controles">
        <button type="button" className="botao-icone" data-anel="anterior" aria-label={`${rotuloItem} anterior`}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M12 4l-6 6 6 6" /></svg>
        </button>
        <button type="button" className="botao-icone" data-anel="proximo" aria-label={`Próximo ${rotuloItem.toLowerCase()}`}>
          <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M8 4l6 6-6 6" /></svg>
        </button>
      </div>
    </div>
  );
}
