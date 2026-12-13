import type { CSSProperties, PointerEvent } from 'react';
import type { Atleta } from '../data/atletas';
import { reduzido } from '../lib/movimento';

/* Cartão de atleta com M6 (inclinação com reflexo): só com ponteiro fino e sem movimento reduzido.
   --rx/--ry inclinam a placa, --gx/--gy movem o reflexo; ao sair, tudo volta pelo CSS. */
const ponteiroFino = typeof matchMedia === 'function' && matchMedia('(hover: hover) and (pointer: fine)').matches;

function inclinar(e: PointerEvent<HTMLElement>) {
  if (!ponteiroFino || reduzido()) return;
  const el = e.currentTarget, r = el.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  el.style.setProperty('--ry', ((x - 0.5) * 18).toFixed(2) + 'deg');
  el.style.setProperty('--rx', ((0.5 - y) * 14).toFixed(2) + 'deg');
  el.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
  el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
}
function soltar(e: PointerEvent<HTMLElement>) {
  ['--rx', '--ry', '--gx', '--gy'].forEach((p) => e.currentTarget.style.removeProperty(p));
}

export function CartaoAtleta({ atleta, numero }: { atleta: Atleta; numero: number }) {
  const estilo = { '--arte-a': atleta.cor, ...(atleta.foto ? { '--foto': `url('${atleta.foto}')` } : {}) } as CSSProperties;
  return (
    <a
      className={'cartao-atleta' + (atleta.foto ? ' tem-foto' : '')}
      href={atleta.href || '#z-atletas'}
      {...(atleta.href?.startsWith('http') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      style={estilo}
      onPointerMove={inclinar}
      onPointerLeave={soltar}
    >
      <span className="cartao-atleta__placa" />
      <span className="cartao-atleta__arte" aria-hidden="true">{String(numero).padStart(2, '0')}</span>
      <span className="cartao-atleta__info">
        <span className="t-hud cartao-atleta__esporte">{atleta.esporte}</span>
        <strong>{atleta.nome}</strong>
      </span>
    </a>
  );
}
