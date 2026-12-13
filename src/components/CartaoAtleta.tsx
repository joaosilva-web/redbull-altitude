import type { CSSProperties, PointerEvent } from 'react';
import type { Atleta } from '../data/atletas';
import { reduzido } from '../lib/movimento';

/* Cartão de atleta com M6 (inclinação com reflexo): só com ponteiro fino e sem movimento reduzido.
   --rx/--ry inclinam a placa, --gx/--gy movem o reflexo; ao sair, tudo volta pelo CSS.
   Camadas em profundidade (de trás para a frente): placa de cor com retícula · esporte em letra gigante ·
   atleta recortado, que sai pela borda de cima · sombra para o texto · esporte, número e nome · reflexo.
   Com a inclinação, cada camada anda um pouco diferente (translateZ), o que dá o volume. */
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

/* "Leticia Bufoni" → prenome pequeno + sobrenome grande; nome de uma palavra ou com "Jr" fica inteiro em destaque. */
function partesDoNome(nome: string): [string, string] {
  const i = nome.indexOf(' ');
  if (i < 0 || /\sJr\.?$/i.test(nome)) return ['', nome];
  return [nome.slice(0, i), nome.slice(i + 1)];
}

export function CartaoAtleta({ atleta, numero, total }: { atleta: Atleta; numero: number; total?: number }) {
  const estilo = { '--arte-a': atleta.cor, ...(atleta.foto && !atleta.recorte ? { '--foto': `url('${atleta.foto}')` } : {}) } as CSSProperties;
  const externo = atleta.href?.startsWith('http');
  const [prenome, destaque] = partesDoNome(atleta.nome);
  const classes = ['cartao-atleta', atleta.foto && !atleta.recorte && 'tem-foto', atleta.recorte && 'tem-recorte'].filter(Boolean).join(' ');

  return (
    <a
      className={classes}
      href={atleta.href || '#z-atletas'}
      {...(externo ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      aria-label={`${atleta.nome}, ${atleta.esporte}${externo ? ' (abre o perfil na Red Bull em nova aba)' : ''}`}
      style={estilo}
      onPointerMove={inclinar}
      onPointerLeave={soltar}
    >
      <span className="cartao-atleta__placa" />
      <span className="cartao-atleta__fundo" aria-hidden="true"><span>{atleta.esporte}</span></span>
      {atleta.recorte ? (
        <img className="cartao-atleta__recorte" src={atleta.recorte} alt="" loading="lazy" decoding="async" draggable={false} />
      ) : (
        <span className="cartao-atleta__arte" aria-hidden="true">{String(numero).padStart(2, '0')}</span>
      )}
      <span className="cartao-atleta__sombra" aria-hidden="true" />
      <span className="cartao-atleta__info" aria-hidden="true">
        <span className="cartao-atleta__linha">
          <span className="t-hud cartao-atleta__esporte">{atleta.esporte}</span>
          {atleta.recorte && (
            <span className="t-hud cartao-atleta__numero"><b>{String(numero).padStart(2, '0')}</b>{total ? ` / ${String(total).padStart(2, '0')}` : ''}</span>
          )}
        </span>
        <strong>
          {prenome && <span className="cartao-atleta__prenome">{prenome}</span>}
          <span className="cartao-atleta__destaque">{destaque}</span>
        </strong>
        <span className="t-hud cartao-atleta__perfil">Ver perfil <span aria-hidden="true">↗</span></span>
      </span>
      <span className="cartao-atleta__brilho" aria-hidden="true" />
    </a>
  );
}
