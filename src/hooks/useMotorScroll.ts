import { useEffect } from 'react';
import { ALT, ALTITUDE_MAX, limitar, milhar, reduzido } from '../lib/movimento';

/* Motor de scroll do salto (porte de interactions.js do design system): um laço de requestAnimationFrame que lê o
   scroll e escreve no DOM só quando o valor muda. Cuida de M1 (cor do céu), M2 (tipografia que estica), altímetro
   (trilho e barra), HUD, item ativo do trilho e da barra de missão (compacta, some na descida, volta na subida). */

type Parada = { pos: number; r: number; g: number; b: number };

function lerParadas(attr: string | undefined): Parada[] {
  if (!attr) return [];
  return attr.split(',').map((p) => {
    const [cor, pos] = p.trim().split(/\s+/);
    const h = cor.replace('#', '');
    return { pos: parseFloat(pos), r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
  });
}

function corDoCeu(paradas: Parada[], p: number): string | null {
  if (!paradas.length) return null;
  let a = paradas[0], b = paradas[paradas.length - 1];
  for (let i = 0; i < paradas.length - 1; i++) {
    if (p >= paradas[i].pos && p <= paradas[i + 1].pos) { a = paradas[i]; b = paradas[i + 1]; break; }
  }
  const t = b.pos === a.pos ? 0 : limitar((p - a.pos) / (b.pos - a.pos), 0, 1);
  return `rgb(${Math.round(a.r + (b.r - a.r) * t)},${Math.round(a.g + (b.g - a.g) * t)},${Math.round(a.b + (b.b - a.b) * t)})`;
}

export function useMotorScroll() {
  useEffect(() => {
    const ultimo: Record<string, string> = {};
    const escrever = (chave: string, el: HTMLElement, prop: string, valor: string) => {
      if (ultimo[chave] === valor) return;
      ultimo[chave] = valor;
      if (prop === 'text') el.textContent = valor;
      else if (prop === 'aria') { if (valor === 'true') el.setAttribute('aria-current', 'true'); else el.removeAttribute('aria-current'); }
      else el.style.setProperty(prop, valor);
    };

    const ceu = document.querySelector<HTMLElement>('[data-ceu]');
    const paradas = lerParadas(ceu?.dataset.ceu);
    const barra = document.querySelector<HTMLElement>('.barra-missao');
    const sel = (s: string) => Array.from(document.querySelectorAll<HTMLElement>(s));

    /* marcas do trilho: cada uma na posição real da sua seção; seção que ainda não existe some do trilho */
    type Marca = { a: HTMLAnchorElement; secao: HTMLElement; li: HTMLElement };
    let marcas: Marca[] = [];
    const lerMarcas = () => {
      marcas = [];
      document.querySelectorAll<HTMLAnchorElement>('.trilho-altimetro__marcas a').forEach((a) => {
        const secao = document.querySelector<HTMLElement>(a.getAttribute('href') || '');
        const li = a.parentElement as HTMLElement;
        li.hidden = !secao;
        if (secao) marcas.push({ a, secao, li });
      });
    };
    const posicionarMarcas = () => {
      const total = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
      marcas.forEach((m) => {
        const topo = m.secao.getBoundingClientRect().top + scrollY;
        m.li.style.top = limitar(topo / total, 0, 1) * 100 + '%';
      });
    };
    lerMarcas(); posicionarMarcas();
    const aoRedimensionar = () => posicionarMarcas();
    addEventListener('resize', aoRedimensionar);
    addEventListener('load', aoRedimensionar);

    let ultimoY = scrollY, ultimoT = performance.now(), velSuave = 0, vTipo = 0, ultimaDirecao = 0, acumulado = 0, id = 0;
    const quadro = (t: number) => {
      const y = scrollY, dt = Math.max(t - ultimoT, 1);
      let v = (y - ultimoY) / dt;
      ultimoY = y; ultimoT = t;
      if (reduzido()) v = 0;
      velSuave += (v - velSuave) * 0.18;
      if (Math.abs(velSuave) < 0.002) velSuave = 0;
      ALT.velSuave = velSuave;
      ALT.velocidade = limitar(velSuave * 0.03, -0.15, 0.15);
      const total = Math.max(document.documentElement.scrollHeight - innerHeight, 1);
      const p = limitar(y / total, 0, 1);
      ALT.progresso = p;

      /* M2: a tipografia estica e inclina com a velocidade, volta como mola */
      vTipo += (limitar(Math.abs(velSuave) / 3.5, 0, 1) - vTipo) * 0.14;
      const vt = vTipo < 0.004 ? '0' : vTipo.toFixed(3);
      sel('.tipo-velocidade').forEach((el, i) => escrever('tipo' + i, el, '--v', vt));

      /* M1: cor do céu por altitude */
      if (ceu) { const c = corDoCeu(paradas, p); if (c) escrever('ceu', ceu, 'background-color', c); }

      /* altímetro: trilho no desktop, barra no celular */
      const alt = Math.round((ALTITUDE_MAX * (1 - p)) / 10) * 10;
      const texto = milhar(alt) + ' m';
      sel('.trilho-altimetro').forEach((tr, i) => {
        escrever('trp' + i, tr, '--progresso', p.toFixed(4));
        const cur = tr.querySelector<HTMLElement>('[data-altitude]'); if (cur) escrever('trt' + i, cur, 'text', texto);
      });
      sel('.barra-altitude').forEach((b, i) => {
        escrever('bap' + i, b, '--progresso', p.toFixed(4));
        const n = b.querySelector<HTMLElement>('b'); if (n) escrever('bat' + i, n, 'text', texto);
      });
      sel('[data-hud]').forEach((h, i) => {
        const tipo = h.dataset.hud;
        let val = '';
        if (tipo === 'altitude') val = milhar(alt);
        else if (tipo === 'velocidade') val = String(Math.round(Math.abs(velSuave) * 320)).padStart(3, '0');
        else if (tipo === 'g') val = (1 + Math.abs(velSuave) * 0.9).toFixed(1);
        else if (tipo === 'progresso') val = Math.round(p * 100) + '%';
        escrever('hud' + i, h, 'text', val);
      });

      /* item ativo do trilho */
      let ativo: Marca | null = null;
      marcas.forEach((m) => { if (m.secao.getBoundingClientRect().top < innerHeight * 0.45) ativo = m; });
      marcas.forEach((m, i) => escrever('mk' + i, m.a, 'aria', m === ativo ? 'true' : 'false'));

      /* barra de missão: compacta depois de 40px, some depois de 120px descendo, volta com 40px subindo */
      if (barra && !barra.classList.contains('is-travada')) {
        barra.classList.toggle('is-compacta', y > 40);
        const dir = v > 0.05 ? 1 : v < -0.05 ? -1 : 0;
        if (dir !== 0) { if (dir !== ultimaDirecao) acumulado = 0; acumulado += Math.abs(v * dt); ultimaDirecao = dir; }
        if (dir === 1 && acumulado > 120 && y > 600) barra.classList.add('is-escondida');
        if (dir === -1 && acumulado > 40) barra.classList.remove('is-escondida');
      }
      id = requestAnimationFrame(quadro);
    };
    id = requestAnimationFrame(quadro);
    return () => {
      cancelAnimationFrame(id);
      removeEventListener('resize', aoRedimensionar);
      removeEventListener('load', aoRedimensionar);
    };
  }, []);
}
