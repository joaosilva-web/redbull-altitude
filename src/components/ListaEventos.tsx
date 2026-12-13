import { useEffect, useRef, useState } from 'react';
import type { Evento } from '../data/eventos';
import { limitar, reduzido } from '../lib/movimento';

/* Lista de eventos com M12 (prévia que segue o cursor): uma única placa acompanha o ponteiro (+28px, −150px),
   inclina até ±12° na direção do movimento e mostra o evento da linha sob o cursor. Só com ponteiro fino;
   com movimento reduzido acompanha sem atraso. */
const ponteiroFino = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

export function ListaEventos({ eventos, id }: { eventos: (Evento & { oculto?: boolean })[]; id?: string }) {
  const lista = useRef<HTMLUListElement>(null);
  const previa = useRef<HTMLDivElement>(null);
  const [atual, setAtual] = useState<Evento | null>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    const ul = lista.current, pv = previa.current;
    if (!ul || !pv || !ponteiroFino) return;
    let tx = 0, ty = 0, px = 0, py = 0, rodando = false, ativo = false;
    const loop = () => {
      px += (tx - px) * 0.16; py += (ty - py) * 0.16;
      pv.style.setProperty('--px', px.toFixed(1) + 'px');
      pv.style.setProperty('--py', py.toFixed(1) + 'px');
      pv.style.setProperty('--pr', limitar((tx - px) * 0.06, -12, 12).toFixed(2) + 'deg');
      if (ativo || Math.abs(tx - px) > 0.5) requestAnimationFrame(loop); else rodando = false;
    };
    const mover = (e: PointerEvent) => {
      tx = e.clientX + 28; ty = e.clientY - 150;
      if (reduzido()) { px = tx; py = ty; }
      ativo = true;
      if (!rodando) { rodando = true; requestAnimationFrame(loop); }
    };
    const sair = () => { ativo = false; setVisivel(false); };
    ul.addEventListener('pointermove', mover);
    ul.addEventListener('pointerleave', sair);
    return () => { ul.removeEventListener('pointermove', mover); ul.removeEventListener('pointerleave', sair); };
  }, []);

  return (
    <>
      <ul className="lista-eventos" id={id} ref={lista}>
        {eventos.map((e, i) => (
          <li key={i} data-esporte={e.categoria} hidden={e.oculto}>
            <a
              className="lista-eventos__linha"
              href={e.href || '#z-eventos'}
              {...(e.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
              onPointerEnter={() => { if (ponteiroFino) { setAtual(e); setVisivel(true); } }}
            >
              <span className="t-hud">{e.data}</span>
              <span className="lista-eventos__nome">{e.nome}</span>
              <span className="t-hud">{e.esporte}</span>
              <span className="t-hud">{e.cidade}</span>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6" /></svg>
            </a>
          </li>
        ))}
      </ul>
      <div className={'lista-eventos__previa' + (visivel ? ' is-visivel' : '')} ref={previa} aria-hidden="true">
        <span className="t-hud">{atual?.esporte}</span>
        <strong className="t-h3">{atual?.nome}</strong>
        <span className="t-hud">{atual?.status}</span>
      </div>
    </>
  );
}
