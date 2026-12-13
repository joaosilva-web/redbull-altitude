import type { CoresEdicao } from '../data/rotulos';
import { reduzido } from './movimento';

/* M13 · Onda de cor (porte de interactions.js do design system): cada edição da lata tem o seu fundo. Na troca, a cor
   nova nasce do círculo atrás da lata ([data-onda-origem]) e se expande em círculo até cobrir a caixa; o texto troca
   de tom (claro ou escuro, pelo contraste) no meio do caminho. 950ms, --curva-decolagem (no CSS de .onda-cor).
   As ondas entram num contêiner próprio ([data-ondas]) para não mexer nos filhos que o React controla. */

type Caixa = HTMLElement & { _ondaCores?: CoresEdicao; _ondaUltima?: HTMLElement };

const rgb = (h: string) => [0, 2, 4].map((i) => parseInt(h.replace('#', '').substr(i, 2), 16));
const mistura = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return x.map((v, i) => Math.round(v + (y[i] - v) * t)); };
const css = (c: number[]) => `rgb(${c.join(',')})`;
const lum = (c: number[]) => {
  const l = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * l[0] + 0.7152 * l[1] + 0.0722 * l[2];
};
const TOM_CLARO: Record<string, string> = { '--cor-texto': '#F4F6FA', '--cor-texto-suave': 'rgba(244,246,250,0.8)', '--cor-acento': '#F4F6FA', '--cor-sobre-acento': '#05070F',
  '--cor-borda': 'rgba(244,246,250,0.24)', '--cor-borda-forte': 'rgba(244,246,250,0.62)', '--cor-foco': '#F4F6FA' };
const TOM_ESCURO: Record<string, string> = { '--cor-texto': '#05070F', '--cor-texto-suave': 'rgba(5,7,15,0.74)', '--cor-acento': '#05070F', '--cor-sobre-acento': '#F4F6FA',
  '--cor-borda': 'rgba(5,7,15,0.18)', '--cor-borda-forte': 'rgba(5,7,15,0.55)', '--cor-foco': '#05070F' };

function geometria(caixa: HTMLElement) {
  const r = caixa.getBoundingClientRect(), o = caixa.querySelector('[data-onda-origem]');
  const ro = o ? o.getBoundingClientRect() : { left: r.left + r.width / 2, top: r.top + r.height / 2, width: 0 };
  const x = ro.left - r.left + ro.width / 2, y = ro.top - r.top + ro.width / 2;
  const longe = Math.max(Math.hypot(x, y), Math.hypot(r.width - x, y), Math.hypot(x, r.height - y), Math.hypot(r.width - x, r.height - y));
  return { x, y, inicio: ro.width * 0.36, fim: longe + 2 }; /* 0,36: raio do círculo interno (inset 14%) */
}
function fundo(cores: CoresEdicao, g: { x: number; y: number }) {
  const borda = mistura(cores.base, cores.fundoBase, 0.5);
  return `radial-gradient(circle at ${g.x}px ${g.y}px, ${cores.base} 0%, ${cores.base} 16%, ${css(borda)} 88%)`;
}
function tom(caixa: HTMLElement, cores: CoresEdicao) {
  const amostra = lum(mistura(cores.base, cores.fundoBase, 0.38)); /* cor média onde fica o texto */
  const claro = 1.05 / (amostra + 0.05) > (amostra + 0.05) / 0.0525;
  const t = claro ? TOM_CLARO : TOM_ESCURO;
  Object.keys(t).forEach((k) => caixa.style.setProperty(k, t[k]));
  caixa.style.setProperty('--onda-cor', cores.base);
  caixa.dataset.ondaTom = claro ? 'claro' : 'escuro';
}
function aplicar(caixa: Caixa, cores: CoresEdicao) {
  caixa._ondaCores = cores;
  caixa.style.background = fundo(cores, geometria(caixa));
  tom(caixa, cores);
}

/** Troca o fundo da caixa para as cores da edição. inicial ou movimento reduzido: troca direto, sem onda. */
export function trocarCor(caixaEl: HTMLElement, cores: CoresEdicao, inicial = false) {
  const caixa = caixaEl as Caixa;
  if (inicial || reduzido() || !caixa._ondaCores) { aplicar(caixa, cores); return; }
  const contem = caixa.querySelector<HTMLElement>('[data-ondas]') || caixa;
  const g = geometria(caixa), onda = document.createElement('div');
  onda.className = 'onda-cor'; onda.setAttribute('aria-hidden', 'true');
  onda.style.background = fundo(cores, g);
  onda.style.clipPath = `circle(${g.inicio}px at ${g.x}px ${g.y}px)`;
  contem.appendChild(onda);
  onda.getBoundingClientRect(); /* garante o estado inicial antes da transição */
  onda.style.clipPath = `circle(${g.fim}px at ${g.x}px ${g.y}px)`;
  caixa._ondaUltima = onda;
  setTimeout(() => { if (caixa._ondaUltima === onda) tom(caixa, cores); }, 380);
  const fim = (ev: TransitionEvent) => {
    if (ev.propertyName !== 'clip-path') return;
    onda.removeEventListener('transitionend', fim);
    if (caixa._ondaUltima === onda) aplicar(caixa, cores);
    else caixa.style.background = fundo(cores, g);
    let anterior = onda.previousElementSibling;
    while (anterior && anterior.classList.contains('onda-cor')) { const a = anterior; anterior = anterior.previousElementSibling; a.remove(); }
    if (caixa._ondaUltima === onda) onda.remove();
  };
  onda.addEventListener('transitionend', fim);
}

/** Recalcula o centro do degradê quando a página muda de tamanho. */
export function reajustarCor(caixaEl: HTMLElement) {
  const caixa = caixaEl as Caixa;
  if (caixa._ondaCores) caixa.style.background = fundo(caixa._ondaCores, geometria(caixa));
}
