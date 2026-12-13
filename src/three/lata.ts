import * as THREE from 'three';
import type { Rotulo } from '../data/rotulos';
import { reduzido } from '../lib/movimento';

/* M13 Lata em rotação (porte da versão de página de assets/js/lata3d.js do design system).
   - Geometria da lata slim de 250 ml (53 × 134 mm) em três tornos: fundo, faixa impressa e topo; lingueta, rebite,
     linha da abertura e gotas de condensação. Alumínio iluminado por um estúdio gerado em código (PMREM).
   - O rótulo é a arte oficial (public/img/rotulos). Nada do rótulo é desenhado aqui.
   - Gira uma volta com o progresso da seção; arrasto com inércia, setas do teclado e inclinação pelo ponteiro.
   - Disco: na troca de edição a lata atual sai por uma lateral em parábola e a nova chega pela outra, no mesmo tempo
     e curva da onda de cor do fundo (950ms, --curva-decolagem).
   Ajustes para o Three atual: cores em hex sem conversão (como no r149), luz direcional ×π (luzes físicas). */

THREE.ColorManagement.enabled = false;

const YP0 = 0.05, YP1 = 2.56; /* faixa impressa (unidades = mm/50) */
const FUNDO: [number, number][] = [[0, 0.085], [0.18, 0.072], [0.33, 0.036], [0.405, 0.006], [0.43, 0], [0.455, 0.006], [0.485, 0.026], [0.501, 0.05]];
const CORPO: [number, number][] = [[0.501, 0.05], [0.515, 0.075], [0.527, 0.11], [0.53, 0.15], [0.53, 0.6], [0.53, 1.4], [0.53, 2.3], [0.5296, 2.34], [0.5284, 2.38], [0.5262, 2.42], [0.5228, 2.46], [0.5178, 2.495], [0.5095, 2.53], [0.5015, 2.548], [0.493, 2.56]];
const TOPO: [number, number][] = [[0.493, 2.56], [0.487, 2.585], [0.494, 2.607], [0.507, 2.63], [0.51, 2.655], [0.503, 2.676], [0.49, 2.681], [0.478, 2.672],
  [0.474, 2.645], [0.466, 2.624], [0.445, 2.615], [0.3, 2.613], [0.12, 2.613], [0, 2.612]];

const vetores = (l: [number, number][]) => l.map((q) => new THREE.Vector2(q[0], q[1]));
const curva = (l: [number, number][], n: number) => new THREE.SplineCurve(vetores(l)).getPoints(n);

/** cubic-bezier(x1, y1, x2, y2) do CSS: devolve y para um x em 0..1 */
function bezier([x1, y1, x2, y2]: number[]) {
  const f = (t: number, a: number, b: number) => ((1 - 3 * b + 3 * a) * t + (3 * b - 6 * a)) * t * t + 3 * a * t;
  const df = (t: number, a: number, b: number) => 3 * (1 - 3 * b + 3 * a) * t * t + 2 * (3 * b - 6 * a) * t + 3 * a;
  return (x: number) => {
    if (x <= 0) return 0; if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 8; i++) { const d = df(t, x1, x2); if (Math.abs(d) < 1e-6) break; t -= (f(t, x1, x2) - x) / d; }
    if (t < 0 || t > 1 || Math.abs(f(t, x1, x2) - x) > 1e-4) {
      let lo = 0, hi = 1; t = x;
      for (let j = 0; j < 30; j++) { if (f(t, x1, x2) < x) lo = t; else hi = t; t = (lo + hi) / 2; }
    }
    return f(t, y1, y2);
  };
}
function lerCurva(nome: string, padrao: number[]) { /* a mesma curva da onda de cor, lida do CSS */
  const m = getComputedStyle(document.documentElement).getPropertyValue(nome).match(/cubic-bezier\(([^)]+)\)/);
  const n = m ? m[1].split(',').map(parseFloat) : [];
  return n.length === 4 && n.every(Number.isFinite) ? n : padrao;
}

/* ---------- texturas procedurais (não são arte da marca) ---------- */
function escovado() { /* alumínio escovado em anéis concêntricos */
  const c = document.createElement('canvas'); c.width = 8; c.height = 1024;
  const x = c.getContext('2d')!;
  for (let y = 0; y < 1024; y++) {
    const v = Math.round(120 + Math.random() * 70 + (Math.random() > 0.97 ? 50 : 0));
    x.fillStyle = `rgb(${v},${v},${v})`; x.fillRect(0, y, 8, 1);
  }
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
  return t;
}
function condensacao() { /* normais de microgotículas */
  const W = 1024, H = 768, h = new Float32Array(W * H);
  let semente = 7;
  const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
  for (let k = 0; k < 5200; k++) {
    const cx = rnd() * W, cy = rnd() * H, r = 0.8 + rnd() * rnd() * 3.2;
    for (let yy = Math.max(0, (cy - r) | 0); yy <= Math.min(H - 1, (cy + r) | 0); yy++)
      for (let xx = Math.max(0, (cx - r) | 0); xx <= Math.min(W - 1, (cx + r) | 0); xx++) {
        const d = ((xx - cx) * (xx - cx) + (yy - cy) * (yy - cy)) / (r * r);
        if (d < 1) h[yy * W + xx] = Math.max(h[yy * W + xx], Math.sqrt(1 - d) * r);
      }
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const x = c.getContext('2d')!, img = x.createImageData(W, H), p = img.data;
  for (let y = 0; y < H; y++) for (let i = 0; i < W; i++) {
    const dx = h[y * W + ((i + 1) % W)] - h[y * W + ((i - 1 + W) % W)];
    const dy = h[Math.min(H - 1, y + 1) * W + i] - h[Math.max(0, y - 1) * W + i];
    const nx = -dx * 0.9, ny = dy * 0.9, l = Math.sqrt(nx * nx + ny * ny + 1), o = (y * W + i) * 4;
    p[o] = (nx / l * 0.5 + 0.5) * 255; p[o + 1] = (ny / l * 0.5 + 0.5) * 255; p[o + 2] = (1 / l * 0.5 + 0.5) * 255; p[o + 3] = 255;
  }
  x.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping;
  return t;
}
function radial(a0: number, a1: number) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d')!, g = x.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0, `rgba(0,0,0,${a0})`); g.addColorStop(0.55, `rgba(0,0,0,${a1})`); g.addColorStop(1, 'rgba(0,0,0,0)');
  x.fillStyle = g; x.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(c);
}
function retArred(s: THREE.Shape | THREE.Path, x: number, y: number, w: number, h: number, r: number) {
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
}
/** estúdio gerado em código: painéis de luz vistos pelo alumínio (ambiente PMREM) */
function estudio(renderer: THREE.WebGLRenderer) {
  const pm = new THREE.PMREMGenerator(renderer);
  const env = new THREE.Scene();
  env.background = new THREE.Color('#05070F');
  const painel = (cor: string, intensidade: number, w: number, h: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(cor).multiplyScalar(intensidade), side: THREE.DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m);
  };
  painel('#ffffff', 7, 5, 11, -8, 3, 6);    /* softbox principal, à esquerda */
  painel('#ffffff', 4, 1.6, 12, 8, 1, 4);   /* faixa de recorte, à direita */
  painel('#FFCC00', 2.4, 10, 3, 0, -7, -5); /* rebatedor do sol, embaixo */
  painel('#3D7BFF', 3, 4, 10, 7, 2, -8);    /* contraluz do céu */
  painel('#ffffff', 1.4, 14, 4, 0, 10, 0);  /* teto */
  const textura = pm.fromScene(env, 0.035).texture;
  pm.dispose();
  return textura;
}
function carregarImagem(src: string) {
  return new Promise<HTMLImageElement>((ok, falha) => { const img = new Image(); img.onload = () => ok(img); img.onerror = falha; img.src = src; });
}

type Vaga = { v: THREE.Group; giro: THREE.Group; lata: THREE.Group; mat: THREE.MeshPhysicalMaterial };

export type OpcoesLata = { progresso?: () => number; gotas?: boolean };

export function criarLata(canvas: HTMLCanvasElement, opcoes: OpcoesLata = {}) {
  let renderer: THREE.WebGLRenderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return null; }
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1;
  const cena = new THREE.Scene();
  cena.environment = estudio(renderer);
  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 80);
  const lataG = new THREE.Group();
  const giroG = new THREE.Group(); giroG.add(lataG);

  const metal = new THREE.MeshPhysicalMaterial({ color: 0xd3d9e0, metalness: 1, roughness: 0.62, roughnessMap: escovado(), envMapIntensity: 1.15 });
  const metalLiso = new THREE.MeshPhysicalMaterial({ color: 0xc9cfd7, metalness: 1, roughness: 0.3 });
  const rotuloMat = new THREE.MeshPhysicalMaterial({ color: 0xc9ced6, metalness: 0.95, roughness: 0.3, clearcoat: 0.55, clearcoatRoughness: 0.18,
    normalMap: opcoes.gotas === false ? null : condensacao(), normalScale: new THREE.Vector2(0.16, 0.16), envMapIntensity: 0.75 });

  const fundo = new THREE.Mesh(new THREE.LatheGeometry(curva(FUNDO, 40), 128), metalLiso);
  const corpoGeo = new THREE.LatheGeometry(curva(CORPO, 90), 200);
  const pos = corpoGeo.attributes.position, uv = corpoGeo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, (pos.getY(i) - YP0) / (YP1 - YP0)); /* v pela altura real: a arte não deforma no ombro */
  const corpo = new THREE.Mesh(corpoGeo, rotuloMat);
  const topo = new THREE.Mesh(new THREE.LatheGeometry(curva(TOPO, 70), 128), metal);
  lataG.add(fundo, corpo, topo);

  const forma = new THREE.Shape(); retArred(forma, -0.085, -0.07, 0.17, 0.32, 0.07);
  const furo = new THREE.Path(); retArred(furo, -0.05, 0.08, 0.1, 0.13, 0.045); forma.holes.push(furo);
  const lingueta = new THREE.Mesh(new THREE.ExtrudeGeometry(forma, { depth: 0.008, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.004, bevelSegments: 3, curveSegments: 24 }), metalLiso);
  lingueta.rotation.x = -Math.PI / 2; lingueta.position.set(0, 2.618, 0);
  const rebite = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.014, 32), metalLiso); rebite.position.set(0, 2.618, 0);
  const abertura = new THREE.EllipseCurve(0, 0.27, 0.13, 0.105, 0, Math.PI * 2).getPoints(80).map((p) => new THREE.Vector3(p.x, 2.6138, p.y));
  const linha = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(abertura, true), 120, 0.0045, 8, true), new THREE.MeshStandardMaterial({ color: 0x8d949e, metalness: 1, roughness: 0.5 }));
  lataG.add(lingueta, rebite, linha);

  if (opcoes.gotas !== false) {
    /* gotas de condensação: verniz translúcido (barato e quase igual à transmissão de verdade nesse tamanho) */
    const N = 300;
    let semente = 11;
    const rnd = () => { semente = (semente * 16807) % 2147483647; return semente / 2147483647; };
    const gotaMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.32,
      clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2.2, depthWrite: false });
    const gotas = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 18, 9, 0, Math.PI * 2, 0, Math.PI / 2), gotaMat, N);
    const m = new THREE.Matrix4(), X = new THREE.Vector3(), Y = new THREE.Vector3(), Z = new THREE.Vector3(0, -1, 0), P = new THREE.Vector3();
    for (let g = 0; g < N; g++) {
      const phi = rnd() * Math.PI * 2, y = 0.22 + rnd() * 2.18, u = rnd();
      const s = u < 0.72 ? 0.006 + rnd() * 0.009 : u < 0.95 ? 0.016 + rnd() * 0.013 : 0.03 + rnd() * 0.014;
      const alonga = s > 0.028 ? 1.35 + rnd() * 0.5 : 1 + rnd() * 0.25;
      X.set(Math.cos(phi), 0, -Math.sin(phi)).multiplyScalar(s);
      Y.set(Math.sin(phi), 0, Math.cos(phi)).multiplyScalar(s * 0.5);
      const zz = Z.clone().multiplyScalar(s * alonga);
      P.set(Math.sin(phi) * 0.5305, y, Math.cos(phi) * 0.5305);
      m.makeBasis(X, Y, zz); m.setPosition(P); gotas.setMatrixAt(g, m);
    }
    gotas.instanceMatrix.needsUpdate = true;
    lataG.add(gotas);
  }

  const sombraLarga = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: radial(0.55, 0.18), transparent: true, depthWrite: false }));
  sombraLarga.rotation.x = -Math.PI / 2; sombraLarga.position.y = 0.003;
  const sombraJusta = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.25), new THREE.MeshBasicMaterial({ map: radial(0.85, 0.5), transparent: true, depthWrite: false }));
  sombraJusta.rotation.x = -Math.PI / 2; sombraJusta.position.y = 0.004;

  /* Disco: duas vagas num trilho em parábola (y = −s² × queda), inclinando para fora como numa roda */
  const TRILHO = { largura: 3.7, queda: 1.7, fundo: 0.7, inclina: 0.5 }, DURACAO_DISCO = 950;
  const curvaTroca = bezier(lerCurva('--curva-decolagem', [0.12, 0.9, 0.2, 1]));
  const trilhoG = new THREE.Group(); cena.add(trilhoG);
  const novaVaga = (giro: THREE.Group, lata: THREE.Group, mat: THREE.MeshPhysicalMaterial, sl: THREE.Object3D, sj: THREE.Object3D): Vaga => {
    const v = new THREE.Group(); v.add(giro, sl, sj); trilhoG.add(v);
    return { v, giro, lata, mat };
  };
  const rotuloMatB = rotuloMat.clone(), lataB = lataG.clone(), giroB = new THREE.Group();
  lataB.traverse((o) => { if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).material === rotuloMat) (o as THREE.Mesh).material = rotuloMatB; });
  giroB.add(lataB);
  const vagas: Vaga[] = [novaVaga(giroG, lataG, rotuloMat, sombraLarga, sombraJusta), novaVaga(giroB, lataB, rotuloMatB, sombraLarga.clone(), sombraJusta.clone())];
  vagas[1].v.visible = false;
  let ativa = 0, animDisco: { dir: number; t0: number; nova: number } | null = null;
  const posicionarVaga = (vg: Vaga, s: number) => {
    vg.v.position.set(s * TRILHO.largura, -s * s * TRILHO.queda, -Math.abs(s) * TRILHO.fundo);
    vg.v.rotation.z = -s * TRILHO.inclina;
  };
  const concluirDisco = () => {
    if (!animDisco) return;
    vagas[ativa].v.visible = false; posicionarVaga(vagas[ativa], 0);
    ativa = animDisco.nova; posicionarVaga(vagas[ativa], 0);
    animDisco = null;
  };
  const passoDisco = () => {
    if (!animDisco) return;
    const k = Math.min((performance.now() - animDisco.t0) / DURACAO_DISCO, 1), e = curvaTroca(k);
    posicionarVaga(vagas[ativa], -animDisco.dir * e);              /* a atual vai para o lado oposto ao da chegada */
    posicionarVaga(vagas[animDisco.nova], animDisco.dir * (1 - e)); /* a nova vem da borda até o centro */
    if (k >= 1) concluirDisco();
  };

  const luz = new THREE.DirectionalLight(0xffffff, 1.1 * Math.PI); luz.position.set(-3, 5, 4); cena.add(luz);

  let edicao = { arco: 1 };
  let arrasto = 0, velArrasto = 0, arrastando = false, ux = 0, alvoTecla = 0, tecla = 0, tx = 0, ty = 0, ix = 0, iy = 0;
  const tBase = performance.now();
  const tamanho = { w: 0, h: 0 };
  const tempo = () => (performance.now() - tBase) / 1000;
  const angulo = () => {
    if (!opcoes.progresso) return 0;
    const p = opcoes.progresso() - 0.5; /* com a seção no meio da tela, o logo fica de frente */
    return edicao.arco >= 0.99 ? p * Math.PI * 2 : Math.sin(p * Math.PI * 2) * 0.28;
  };
  const ajustar = (w: number, h: number) => {
    if (w === tamanho.w && h === tamanho.h) return;
    tamanho.w = w; tamanho.h = h;
    renderer.setSize(w, h, false);
    const asp = w / h; camera.aspect = asp;
    camera.position.set(0, 1.45, asp < 0.8 ? 9.2 : 7); camera.lookAt(0, 1.3, 0);
    camera.updateProjectionMatrix();
  };
  const desenhar = (t: number) => {
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    ajustar(canvas.clientWidth || 1, canvas.clientHeight || 1);
    if (!arrastando) { arrasto += velArrasto; velArrasto *= 0.94; }
    tecla += (alvoTecla - tecla) * 0.08;
    ix += (tx - ix) * 0.06; iy += (ty - iy) * 0.06;
    passoDisco();
    const giroY = angulo() + arrasto + tecla, flutua = reduzido() ? 0 : Math.sin(t * 1.2) * 0.035;
    vagas.forEach((vg) => {
      vg.giro.rotation.y = giroY;
      vg.lata.rotation.z = -0.05 - ix * 0.16;
      vg.giro.rotation.x = iy * 0.1;
      vg.lata.position.y = flutua;
    });
    (sombraLarga.material as THREE.MeshBasicMaterial).opacity = (sombraJusta.material as THREE.MeshBasicMaterial).opacity = 1 - flutua * 5;
    renderer.render(cena, camera);
  };

  /* ciclo: pausa fora da tela e com a aba oculta; com movimento reduzido, só um quadro quando algo muda */
  let visivel = true, rodando = false, vivo = true;
  const passo = () => {
    if (!vivo || !visivel || document.hidden || reduzido()) { rodando = false; return; }
    desenhar(tempo());
    requestAnimationFrame(passo);
  };
  const iniciar = () => { if (vivo && !rodando && !reduzido()) { rodando = true; requestAnimationFrame(passo); } };
  const quadroUnico = () => { if (vivo) desenhar(tempo()); };
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(([e]) => { visivel = e.isIntersecting; if (visivel) iniciar(); }, { rootMargin: '120px' }) : null;
  io?.observe(canvas);
  const aoVoltar = () => { if (!document.hidden) iniciar(); };
  document.addEventListener('visibilitychange', aoVoltar);
  const aoRolar = () => { if (reduzido() && visivel) quadroUnico(); };
  addEventListener('scroll', aoRolar, { passive: true });

  const baixo = (e: PointerEvent) => { arrastando = true; ux = e.clientX; velArrasto = 0; try { canvas.setPointerCapture(e.pointerId); } catch { /* sem captura */ } iniciar(); };
  const mover = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    tx = (e.clientX - r.left) / r.width - 0.5; ty = (e.clientY - r.top) / r.height - 0.5;
    if (arrastando) { const d = (e.clientX - ux) * 0.011; arrasto += d; velArrasto = d; ux = e.clientX; }
    if (reduzido()) quadroUnico();
  };
  const cima = () => { arrastando = false; };
  const sair = () => { tx = ty = 0; };
  const teclado = (e: KeyboardEvent) => {
    if (e.key === 'ArrowLeft') { alvoTecla -= Math.PI / 6; e.preventDefault(); }
    if (e.key === 'ArrowRight') { alvoTecla += Math.PI / 6; e.preventDefault(); }
    if (reduzido()) { tecla = alvoTecla; quadroUnico(); } else iniciar();
  };
  canvas.addEventListener('pointerdown', baixo); canvas.addEventListener('pointermove', mover);
  canvas.addEventListener('pointerup', cima); canvas.addEventListener('pointerleave', sair);
  canvas.addEventListener('keydown', teclado);

  const aplicarImagem = (img: HTMLImageElement, d: Rotulo, alvoMat?: THREE.MeshPhysicalMaterial, deFrente = false) => {
    let mat = alvoMat;
    if (!mat) { concluirDisco(); mat = vagas[ativa].mat; }
    let metalMapa = (mat.userData.metalMapa as THREE.Texture | null) || null;
    let fonte: HTMLImageElement | HTMLCanvasElement = img, frente = d.frente;
    if (d.tipo !== 'planificado') { /* frontal: arte no arco da frente, alumínio no resto */
      const W = Math.min(4096, Math.round(img.width / d.arco)), H = img.height;
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const x = c.getContext('2d')!, gr = x.createLinearGradient(0, 0, W, 0);
      gr.addColorStop(0, '#9aa1ab'); gr.addColorStop(0.5, '#c9ced6'); gr.addColorStop(1, '#9aa1ab');
      x.fillStyle = gr; x.fillRect(0, 0, W, H);
      const lw = Math.round(W * d.arco); x.drawImage(img, (W - lw) / 2, 0, lw, H);
      fonte = c;
      const mc = document.createElement('canvas'); mc.width = 256; mc.height = 4;
      const mx = mc.getContext('2d')!; mx.fillStyle = '#fff'; mx.fillRect(0, 0, 256, 4);
      mx.fillStyle = 'rgb(40,40,40)'; mx.fillRect(Math.round(128 - 128 * d.arco), 0, Math.round(256 * d.arco), 4);
      metalMapa?.dispose();
      metalMapa = new THREE.CanvasTexture(mc);
      frente = 0.5;
    } else if (metalMapa) { metalMapa.dispose(); metalMapa = null; }
    const tex = new THREE.Texture(fonte); tex.needsUpdate = true;
    tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping;
    tex.offset.x = frente; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
    mat.userData.metalMapa = metalMapa;
    mat.map?.dispose();
    mat.map = tex; mat.color.set(0xffffff);
    mat.metalnessMap = metalMapa;
    mat.metalness = d.tipo === 'planificado' ? 0.28 : 1;
    mat.roughness = d.tipo === 'planificado' ? 0.34 : 0.42;
    mat.needsUpdate = true;
    edicao = { arco: d.arco };
    if (deFrente) {
      /* troca pelo disco: a lata nova chega com o logo de frente (o giro total vai para a volta inteira mais próxima);
         depois disso, o scroll continua girando a lata normalmente */
      const base = angulo() + arrasto;
      alvoTecla = Math.round((base + tecla) / (Math.PI * 2)) * Math.PI * 2 - base;
    } else alvoTecla = Math.round(alvoTecla / (Math.PI * 2)) * Math.PI * 2; /* primeira lata: logo de frente com a seção no meio da tela */
    quadroUnico(); iniciar();
  };

  /** direcao: +1 a nova chega pela direita, −1 pela esquerda, 0 troca no lugar */
  const usarEdicao = (d: Rotulo, direcao = 0) => carregarImagem(d.src).then((img) => {
    if (!vivo) return;
    if (direcao && !reduzido() && vagas[ativa].mat.map) {
      concluirDisco();
      const nova = 1 - ativa, dir = direcao > 0 ? 1 : -1;
      aplicarImagem(img, d, vagas[nova].mat, true);
      posicionarVaga(vagas[nova], dir); vagas[nova].v.visible = true;
      animDisco = { dir, t0: performance.now(), nova };
      iniciar();
    } else aplicarImagem(img, d);
  });

  setTimeout(() => { quadroUnico(); iniciar(); }, 0);

  const descartar = () => {
    vivo = false; io?.disconnect();
    document.removeEventListener('visibilitychange', aoVoltar);
    removeEventListener('scroll', aoRolar);
    canvas.removeEventListener('pointerdown', baixo); canvas.removeEventListener('pointermove', mover);
    canvas.removeEventListener('pointerup', cima); canvas.removeEventListener('pointerleave', sair);
    canvas.removeEventListener('keydown', teclado);
    const texturas = new Set<THREE.Texture>();
    cena.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const mats = m.material ? (Array.isArray(m.material) ? m.material : [m.material]) : [];
      mats.forEach((mt) => {
        Object.values(mt).forEach((v) => { if (v && (v as THREE.Texture).isTexture) texturas.add(v as THREE.Texture); });
        mt.dispose();
      });
    });
    texturas.forEach((t) => t.dispose());
    (cena.environment as THREE.Texture | null)?.dispose();
    renderer.dispose();
  };

  return { usarEdicao, girando: () => !!animDisco, descartar };
}

export type Lata = NonNullable<ReturnType<typeof criarLata>>;
