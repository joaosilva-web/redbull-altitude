import { useCallback, useEffect, useRef, useState } from 'react';
import { MENU, SECOES, SOCIAL } from '../data/secoes';
import { reduzido } from '../lib/movimento';

/* Navegação do salto: barra de missão (com o selo e o relógio), menu cápsula (M10), trilho do altímetro (desktop) e
   barra de altitude (celular). Os valores que mudam com o scroll são escritos pelo useMotorScroll. */

function useRelogio() {
  const [texto, setTexto] = useState('T+00:00:00');
  useEffect(() => {
    const t0 = Date.now();
    const atualizar = () => {
      const s = Math.floor((Date.now() - t0) / 1000);
      setTexto('T+' + [Math.floor(s / 3600), Math.floor(s / 60) % 60, s % 60].map((n) => String(n).padStart(2, '0')).join(':'));
    };
    const id = setInterval(atualizar, 1000);
    return () => clearInterval(id);
  }, []);
  return texto;
}

export function Navegacao() {
  const relogio = useRelogio();
  const [aberto, setAberto] = useState(false);
  const botao = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);
  const barra = useRef<HTMLElement>(null);

  const fechar = useCallback((devolver = true) => {
    setAberto(false);
    if (devolver) botao.current?.focus();
  }, []);

  const abrir = () => {
    const b = botao.current, m = menu.current;
    if (b && m) {
      const r = b.getBoundingClientRect();
      m.style.setProperty('--ox', r.left + r.width / 2 + 'px');
      m.style.setProperty('--oy', r.top + r.height / 2 + 'px');
    }
    setAberto(true);
  };

  /* aberto: trava a rolagem, mantém a barra visível, foco no primeiro link, Tab circula, Esc fecha */
  useEffect(() => {
    const raiz = document.documentElement, b = barra.current, m = menu.current;
    if (!aberto || !m) return;
    raiz.style.overflow = 'hidden';
    b?.classList.remove('is-escondida');
    b?.classList.add('is-travada');
    const foco = setTimeout(() => m.querySelector<HTMLElement>('a[href]')?.focus(), reduzido() ? 0 : 200);
    const focaveis = () => [botao.current!, ...Array.from(m.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'))];
    const teclado = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); fechar(); return; }
      if (e.key !== 'Tab') return;
      const f = focaveis(), i = f.indexOf(document.activeElement as HTMLElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    };
    document.addEventListener('keydown', teclado);
    return () => {
      clearTimeout(foco);
      document.removeEventListener('keydown', teclado);
      raiz.style.overflow = '';
      b?.classList.remove('is-travada');
    };
  }, [aberto, fechar]);

  return (
    <>
      <header className="barra-missao" ref={barra}>
        <a className="logo-marca" href="#z-estratosfera" aria-label="Red Bull, início">
          <img src="/img/redbull-logo-oficial.svg" alt="Red Bull" width={163} height={26} />
          <span>Altitude</span>
        </a>
        <span className="selo-conceito">Conceito não oficial · não afiliado à Red Bull</span>
        <div className="barra-missao__relogio t-hud"><span>Missão</span><b>{relogio}</b></div>
        <button
          type="button"
          className="botao-menu"
          ref={botao}
          aria-controls="menu"
          aria-expanded={aberto}
          onClick={() => (aberto ? fechar() : abrir())}
        >
          <span>{aberto ? 'Fechar' : 'Menu'}</span>
          <span className="botao-menu__icone" aria-hidden="true" />
        </button>
      </header>

      <nav className="trilho-altimetro" aria-label="Seções por altitude">
        <span className="trilho-altimetro__leitura">Altímetro</span>
        <div className="trilho-altimetro__escala">
          <span className="trilho-altimetro__cursor"><span data-altitude>39 000 m</span></span>
          <ol className="trilho-altimetro__marcas">
            {SECOES.map((s, i) => (
              <li key={s.id} style={{ top: (i / (SECOES.length - 1)) * 96 + '%' }}>
                <a href={'#' + s.id}><span>{s.nome}</span></a>
              </li>
            ))}
          </ol>
        </div>
      </nav>

      <div
        className={'menu-capsula' + (aberto ? ' is-aberto' : '')}
        id="menu"
        ref={menu}
        role="dialog"
        aria-modal="true"
        aria-label="Menu"
        inert={!aberto}
        onClick={(e) => { if ((e.target as HTMLElement).closest('a[href]')) fechar(false); }}
      >
        <ul className="menu-capsula__lista">
          {MENU.map((m, i) => (
            <li key={m.rotulo}><a href={m.href}><small>{String(i + 1).padStart(2, '0')}</small>{m.rotulo}</a></li>
          ))}
        </ul>
        <div className="menu-capsula__lado">
          <span className="t-hud t-suave">Altitude atual</span>
          <p className="t-display" style={{ fontSize: 'clamp(3rem,7vw,6rem)' }}><span data-hud="altitude">39 000</span> m</p>
          <ul className="t-hud">
            {SOCIAL.map((s) => <li key={s.rotulo}><a className="link-trajetoria" href={s.href}>{s.rotulo}</a></li>)}
          </ul>
        </div>
      </div>

      <div className="barra-altitude" aria-hidden="true">
        <span>ALT</span><span className="barra-altitude__trilha"><i /></span><b>39 000 m</b>
      </div>
    </>
  );
}
