/* Estado compartilhado do salto: o motor de scroll (useMotorScroll) escreve, as cenas 3D leem a cada quadro.
   Fica fora do React de propósito: muda 60 vezes por segundo e não deve causar novas renderizações. */

export const ALTITUDE_MAX = 39000;

export const ALT = {
  /** velocidade do scroll suavizada, já limitada para as cenas (-0,15 a 0,15) */
  velocidade: 0,
  /** velocidade suavizada em px/ms (sem limite), para o HUD */
  velSuave: 0,
  /** progresso da página inteira, 0 no topo e 1 no fim */
  progresso: 0,
};

/** Movimento reduzido: preferência do sistema ou ?movimento=reduzido (útil para testar). */
export function reduzido(): boolean {
  return (
    document.documentElement.dataset.motion === 'reduced' ||
    (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  );
}

export const limitar = (v: number, a: number, b: number) => Math.min(Math.max(v, a), b);
export const milhar = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
export const suave = (t: number) => (t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t));
export const saida = (t: number) => 1 - Math.pow(1 - limitar(t, 0, 1), 3);

export function suportaWebGL(): boolean {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}
