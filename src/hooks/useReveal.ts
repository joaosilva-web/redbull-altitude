import { useEffect } from 'react';

/* M11 Rastro de velocidade: [data-reveal] entra quando aparece na tela (classe is-visible; o CSS de motion.css faz o
   resto). data-ordem atrasa em passos; em [data-reveal="linhas"] cada .linha-mascara > span ganha seu índice. */
export function useReveal() {
  useEffect(() => {
    const itens = Array.from(document.querySelectorAll<HTMLElement>('[data-reveal]'));
    itens.forEach((el) => {
      if (el.dataset.ordem) el.style.setProperty('--ordem', el.dataset.ordem);
      el.querySelectorAll<HTMLElement>('.linha-mascara > span').forEach((s, i) => s.style.setProperty('--l', String(i)));
    });
    if (!('IntersectionObserver' in window)) {
      itens.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const observador = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); observador.unobserve(e.target); }
      }),
      { threshold: 0.12 },
    );
    itens.forEach((el) => observador.observe(el));
    return () => observador.disconnect();
  }, []);
}
