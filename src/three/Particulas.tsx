import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { reduzido } from '../lib/movimento';

/* M4 Partículas que formam, versão do site: três formas com volume de verdade, não recortes planos.
   - Asa: penas desenhadas em camadas (coberteiras, secundárias e primárias), amostradas de um canvas 2D e curvadas
     em arco no espaço, como uma asa aberta vista de lado.
   - Sol: uma esfera de pontos (distribuição de Fibonacci) com uma coroa que rareia para fora; o disco do logo, em 3D.
   - Número: "39" com espessura (frente, fundo e miolo), do branco no alto ao vermelho embaixo.
   Os pontos são um shader próprio: tamanho variado, miolo brilhante com halo, profundidade que apaga o que fica atrás.
   A troca de forma varre da esquerda para a direita e cada ponto faz um arco no caminho. O cursor afasta os pontos,
   que voltam como mola. O grupo inclina seguindo o ponteiro. Movimento reduzido: forma final direto, sem arco. */

type Alvo = { pos: Float32Array; cor: Float32Array; n: number };
type Desenho = (ctx: CanvasRenderingContext2D, W: number, H: number) => void;

/** amostra o desenho: pontos do preenchimento e, à parte, os da borda (vizinho transparente a até 2px) */
function amostrar(desenhar: Desenho, W: number, H: number, passo: number, escala: number) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff';
  desenhar(ctx, W, H);
  const px = ctx.getImageData(0, 0, W, H).data, cheio: [number, number][] = [], borda: [number, number][] = [];
  const dentro = (x: number, y: number) => x >= 0 && y >= 0 && x < W && y < H && px[(y * W + x) * 4 + 3] > 140;
  for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) {
    if (!dentro(x, y)) continue;
    const q: [number, number] = [(x + (Math.random() - 0.5) * passo - W / 2) / escala, -(y + (Math.random() - 0.5) * passo - H / 2) / escala];
    cheio.push(q);
    if (!dentro(x - 2, y) || !dentro(x + 2, y) || !dentro(x, y - 2) || !dentro(x, y + 2)) borda.push(q);
  }
  return { cheio: cheio.length ? cheio : [[0, 0]] as [number, number][], borda: borda.length ? borda : cheio };
}

/* ---------- asa: penas em camadas (de baixo para cima: primárias, secundárias, coberteiras, braço) ----------
   Cada pena recorta um vinco fino na camada de baixo antes de ser pintada: na amostragem, o vinco vira a linha que
   separa uma pena da outra. */
function pena(ctx: CanvasRenderingContext2D, x: number, y: number, comp: number, larg: number, ang: number) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); /* ang: 0 aponta para a direita, π/2 para baixo */
  ctx.beginPath(); ctx.moveTo(0, -larg * 0.32);
  ctx.bezierCurveTo(comp * 0.45, -larg * 0.55, comp * 0.85, -larg * 0.38, comp, 0);
  ctx.bezierCurveTo(comp * 0.85, larg * 0.45, comp * 0.45, larg * 0.6, 0, larg * 0.32);
  ctx.closePath();
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 5; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.fill();
  ctx.restore();
}
const asa: Desenho = (ctx) => {
  const ombro = [50, 250], pulso = [300, 105], ponta = [470, 70];
  const borda = (t: number): [number, number] => { /* borda de ataque: ombro → pulso → ponta */
    if (t < 0.6) { const a = t / 0.6; return [ombro[0] + (pulso[0] - ombro[0]) * a, ombro[1] + (pulso[1] - ombro[1]) * Math.pow(a, 0.8)]; }
    const b = (t - 0.6) / 0.4; return [pulso[0] + (ponta[0] - pulso[0]) * b, pulso[1] + (ponta[1] - pulso[1]) * b];
  };
  for (let i = 9; i >= 0; i--) { const t = i / 9, [x, y] = borda(0.58 + t * 0.4); pena(ctx, x, y + 8, 120 + t * 55, 30, 0.95 - t * 0.78); } /* primárias */
  for (let i = 0; i < 10; i++) { const t = i / 9, [x, y] = borda(0.04 + t * 0.56); pena(ctx, x + 6, y + 10, 118 + t * 14, 32, 1.2 - t * 0.15); } /* secundárias */
  for (let f = 0; f < 2; f++) for (let i = 0; i < 14; i++) { /* coberteiras: duas fileiras curtas */
    const t = i / 13, [x, y] = borda(0.02 + t * 0.9); pena(ctx, x - 6, y + 4 + f * 10, (f ? 70 : 48) - t * 12, 26, 1.0 - t * 0.55 - f * 0.05);
  }
  ctx.beginPath(); ctx.moveTo(ombro[0] - 20, ombro[1] + 10); /* braço por cima */
  for (let k = 0; k <= 40; k++) { const [x, y] = borda(k / 40); ctx.lineTo(x, y - 10); }
  for (let k = 40; k >= 0; k--) { const [x, y] = borda(k / 40); ctx.lineTo(x, y + 16 - (k / 40) * 10); }
  ctx.closePath();
  ctx.globalCompositeOperation = 'destination-out'; ctx.lineWidth = 5; ctx.stroke();
  ctx.globalCompositeOperation = 'source-over'; ctx.fill();
};
const numero = (texto: string): Desenho => (ctx, W, H) => {
  ctx.font = '900 300px "Archivo RB", "Arial Narrow", sans-serif';
  try { (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'ultra-condensed'; } catch { /* sem fontStretch */ }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(texto, W / 2, H / 2 + 14);
};

const cor = (h: string) => new THREE.Color(h);
const BRANCO = cor('#F4F6FA'), PRATA = cor('#C9D1DC'), NEVOA = cor('#8CB8FF'), SOL = cor('#FFCC00'), SOL_CLARO = cor('#FFE066'), LARANJA = cor('#FF9A1F'), VERMELHO = cor('#D2003C');

/** cria as três formas com N pontos cada (posição e cor) */
function formas(N: number, texto: string): Alvo[] {
  const tmp = new THREE.Color();
  const novo = (): Alvo => ({ pos: new Float32Array(N * 3), cor: new Float32Array(N * 3), n: N });

  /* asa: arco no espaço (as penas da ponta vão para trás) e leve ondulação */
  /* metade dos pontos desenha o contorno de cada pena: é o que deixa as penas legíveis */
  const pa = amostrar(asa, 640, 420, 2, 92), fa = novo();
  for (let i = 0; i < N; i++) {
    const contorno = i % 3 === 0, lista = contorno ? pa.borda : pa.cheio;
    const [x0, y0] = lista[(i * 7919) % lista.length], u = Math.min(Math.max((x0 + 3.1) / 6.6, 0), 1); /* 0 no ombro, 1 na ponta */
    /* asa erguida: gira 0,32 rad (a ponta sobe) e cresce 12% */
    const x = (x0 * Math.cos(0.32) - y0 * Math.sin(0.32)) * 1.12, y = (x0 * Math.sin(0.32) + y0 * Math.cos(0.32)) * 1.12;
    fa.pos[i * 3] = x + 0.1; fa.pos[i * 3 + 1] = y - 0.1;
    fa.pos[i * 3 + 2] = -u * u * 0.8 + Math.sin(u * 5 + y) * 0.05 + (Math.random() - 0.5) * 0.05;
    tmp.copy(BRANCO).lerp(PRATA, contorno ? u * 0.4 : 0.55 + u * 0.3).lerp(NEVOA, contorno ? 0 : 0.35);
    fa.cor.set([tmp.r, tmp.g, tmp.b], i * 3);
  }

  /* sol: 80% numa esfera (Fibonacci) e 20% numa coroa em volta, que vai rareando para fora (o brilho do sol) */
  const fs = novo(), R = 1.75, nEsfera = Math.floor(N * 0.8), ouro = Math.PI * (3 - Math.sqrt(5)), dir = new THREE.Vector3();
  for (let i = 0; i < N; i++) {
    if (i < nEsfera) {
      const yy = 1 - (i + 0.5) / nEsfera * 2, r = Math.sqrt(1 - yy * yy), th = i * ouro;
      fs.pos.set([Math.cos(th) * r * R, yy * R, Math.sin(th) * r * R], i * 3);
      tmp.copy(SOL_CLARO).lerp(SOL, 0.5 + 0.5 * Math.random()).lerp(LARANJA, Math.max(0, -yy) * 0.6);
    } else {
      dir.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize();
      const k = Math.random(), rr = R * (1.06 + k * k * 0.55);
      fs.pos.set([dir.x * rr, dir.y * rr, dir.z * rr], i * 3);
      tmp.copy(SOL_CLARO).lerp(BRANCO, 0.25 + k * 0.4);
    }
    fs.cor.set([tmp.r, tmp.g, tmp.b], i * 3);
  }

  /* número: espessura de 0,5; a frente e o fundo mais cheios, o miolo mais ralo; branco no alto, vermelho embaixo */
  const pn = amostrar(numero(texto), 560, 380, 2, 88), fn = novo();
  for (let i = 0; i < N; i++) {
    const lista = i % 3 === 0 ? pn.borda : pn.cheio, [x, y] = lista[(i * 7919) % lista.length], r = Math.random();
    const z = r < 0.4 ? 0.25 : r < 0.8 ? -0.25 : (Math.random() - 0.5) * 0.5;
    fn.pos.set([x, y + 0.1, z + (Math.random() - 0.5) * 0.03], i * 3);
    const v = Math.min(Math.max((1.6 - y) / 3.2, 0), 1);
    tmp.copy(BRANCO).lerp(VERMELHO, v * v * 0.95);
    fn.cor.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  return [fa, fs, fn];
}

const VERT = `
attribute vec3 cor; attribute float tamanho; attribute float fase;
uniform float escala; uniform float tempo; uniform float pxMax;
varying vec3 vCor; varying float vAlfa;
void main(){
  vec4 mv = modelViewMatrix * vec4(position, 1.);
  float prof = -mv.z;
  vCor = cor;
  vAlfa = clamp(1.25 - (prof - 7.5) * 0.18, 0.25, 1.) * (0.82 + 0.18 * sin(tempo * 1.6 + fase * 6.2832));
  gl_PointSize = min(tamanho * escala / prof, pxMax);
  gl_Position = projectionMatrix * mv;
}`;
const FRAG = `
varying vec3 vCor; varying float vAlfa;
void main(){
  float d = length(gl_PointCoord - .5) * 2.;
  if (d > 1.) discard;
  float miolo = 1. - smoothstep(0., .45, d);
  float halo = 1. - smoothstep(.2, 1., d);
  vec3 c = mix(vCor, vec3(1.), miolo * .35);
  gl_FragColor = vec4(c, (halo * .55 + miolo * .45) * vAlfa);
}`;

type Props = { passo: number; quantidade: number; numero?: string; visivel?: boolean };

const facil = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function Nuvem({ passo, quantidade, numero: texto = '39' }: Props) {
  const { camera, size, gl, invalidate } = useThree();
  const d = useMemo(() => {
    const N = quantidade;
    const pos = new Float32Array(N * 3), corA = new Float32Array(N * 3), tam = new Float32Array(N), fase = new Float32Array(N);
    const inicio = new Float32Array(N * 3), inicioCor = new Float32Array(N * 3), arco = new Float32Array(N * 3), atraso = new Float32Array(N), empurra = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
      corA.set([0.55, 0.6, 0.7], i * 3);
      const r = Math.random();
      tam[i] = r < 0.82 ? 0.035 + Math.random() * 0.03 : 0.07 + Math.random() * 0.06; /* poucos pontos grandes dão profundidade */
      fase[i] = Math.random();
      arco.set([(Math.random() - 0.5) * 1.6, (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.2], i * 3);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('cor', new THREE.BufferAttribute(corA, 3).setUsage(THREE.DynamicDrawUsage));
    geo.setAttribute('tamanho', new THREE.BufferAttribute(tam, 1));
    geo.setAttribute('fase', new THREE.BufferAttribute(fase, 1));
    const uniforms = { escala: { value: 800 }, tempo: { value: 0 }, pxMax: { value: 24 } };
    const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: false });
    return {
      N, pos, corA, inicio, inicioCor, arco, atraso, empurra, geo, mat, uniforms,
      formas: [] as Alvo[], indice: -1, t0: 0, emTroca: false,
      mx: 0, my: 0, tmx: 0, tmy: 0, ponteiro: new THREE.Vector2(9, 9), dentro: false, solAng: 0,
    };
  }, [quantidade]);
  const grupo = useRef<THREE.Group>(null);
  const passoAtual = useRef(passo);
  const raio = useMemo(() => new THREE.Raycaster(), []);
  const plano = useMemo(() => new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), []);
  const toque = useMemo(() => new THREE.Vector3(), []);

  const irPara = (n: number) => {
    if (!d.formas.length) return;
    const f = d.formas[n];
    d.indice = n;
    if (reduzido()) {
      d.pos.set(f.pos); d.corA.set(f.cor); d.emTroca = false;
    } else {
      d.inicio.set(d.pos); d.inicioCor.set(d.corA);
      /* varredura: a troca anda da esquerda para a direita, com um pouco de acaso */
      for (let i = 0; i < d.N; i++) d.atraso[i] = Math.min(Math.max((f.pos[i * 3] + 3.5) / 7, 0), 1) * 0.55 + Math.random() * 0.2;
      d.t0 = performance.now(); d.emTroca = true;
    }
    d.geo.attributes.position.needsUpdate = true; d.geo.attributes.cor.needsUpdate = true;
    invalidate();
  };

  /* a fonte do número pode chegar depois: as formas são criadas quando ela carregar */
  useEffect(() => {
    let vivo = true;
    const aplicar = () => { if (!vivo) return; d.formas = formas(d.N, texto); irPara(passoAtual.current); };
    (document.fonts?.load('900 100px "Archivo RB"') ?? Promise.resolve()).then(aplicar, aplicar);
    return () => { vivo = false; };
  }, [d, texto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    passoAtual.current = passo;
    if (d.formas.length && d.indice !== passo) irPara(passo);
  }, [passo, d]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = gl.domElement;
    const mover = (e: PointerEvent) => {
      const r = c.getBoundingClientRect();
      d.tmx = (e.clientX - r.left) / r.width - 0.5; d.tmy = (e.clientY - r.top) / r.height - 0.5;
      d.ponteiro.set(d.tmx * 2, -d.tmy * 2); d.dentro = true;
      invalidate();
    };
    const sair = () => { d.tmx = d.tmy = 0; d.dentro = false; };
    c.addEventListener('pointermove', mover); c.addEventListener('pointerleave', sair);
    return () => { c.removeEventListener('pointermove', mover); c.removeEventListener('pointerleave', sair); d.geo.dispose(); d.mat.dispose(); };
  }, [d, gl, invalidate]);

  useFrame((estado, delta) => {
    const t = estado.clock.elapsedTime, parado = reduzido();
    const cam = camera as THREE.PerspectiveCamera;
    cam.position.z = size.width / size.height < 1 ? 14 : 9;
    d.uniforms.tempo.value = parado ? 0 : t;
    d.uniforms.escala.value = size.height * estado.gl.getPixelRatio() / (2 * Math.tan((cam.fov * Math.PI) / 360));
    d.uniforms.pxMax.value = 28 * estado.gl.getPixelRatio();

    /* cursor: ponto tocado no plano da forma, no espaço do grupo */
    let tocando = false;
    if (d.dentro && !parado && grupo.current) {
      raio.setFromCamera(d.ponteiro, cam);
      if (raio.ray.intersectPlane(plano, toque)) { grupo.current.worldToLocal(toque); tocando = true; }
    }
    const kVolta = 1 - Math.pow(0.9, Math.min(delta, 0.1) * 60);

    if (d.indice >= 0 && d.formas.length) {
      const f = d.formas[d.indice], agora = (performance.now() - d.t0) / 1000, DUR = 1.3;
      let terminou = true;
      for (let i = 0; i < d.N; i++) {
        const j = i * 3;
        let x = f.pos[j], y = f.pos[j + 1], z = f.pos[j + 2];
        if (d.emTroca) {
          const k = Math.min(Math.max((agora - d.atraso[i]) / DUR, 0), 1), e = facil(k), s = Math.sin(Math.PI * e);
          if (k < 1) terminou = false;
          x = d.inicio[j] + (x - d.inicio[j]) * e + d.arco[j] * s;
          y = d.inicio[j + 1] + (y - d.inicio[j + 1]) * e + d.arco[j + 1] * s;
          z = d.inicio[j + 2] + (z - d.inicio[j + 2]) * e + d.arco[j + 2] * s;
          d.corA[j] = d.inicioCor[j] + (f.cor[j] - d.inicioCor[j]) * e;
          d.corA[j + 1] = d.inicioCor[j + 1] + (f.cor[j + 1] - d.inicioCor[j + 1]) * e;
          d.corA[j + 2] = d.inicioCor[j + 2] + (f.cor[j + 2] - d.inicioCor[j + 2]) * e;
        } else if (!parado) {
          const fase = i * 0.37; /* respiração: cada ponto flutua um pouco no lugar */
          x += Math.sin(t * 0.9 + fase) * 0.012; y += Math.cos(t * 0.7 + fase) * 0.012; z += Math.sin(t * 0.5 + fase) * 0.02;
        }
        /* empurrão do cursor: raio de 0,7; volta como mola */
        let ex = 0, ey = 0, ez = 0;
        if (tocando) {
          const dx = x - toque.x, dy = y - toque.y, dd = dx * dx + dy * dy;
          if (dd < 0.49) { const inf = 1 - Math.sqrt(dd) / 0.7, h = inf * inf * 0.45, l = Math.sqrt(dd) || 1; ex = (dx / l) * h; ey = (dy / l) * h; ez = h * 0.8; }
        }
        d.empurra[j] += (ex - d.empurra[j]) * kVolta; d.empurra[j + 1] += (ey - d.empurra[j + 1]) * kVolta; d.empurra[j + 2] += (ez - d.empurra[j + 2]) * kVolta;
        d.pos[j] = x + d.empurra[j]; d.pos[j + 1] = y + d.empurra[j + 1]; d.pos[j + 2] = z + d.empurra[j + 2];
      }
      if (d.emTroca && terminou) { d.emTroca = false; d.corA.set(f.cor); }
      d.geo.attributes.position.needsUpdate = true; d.geo.attributes.cor.needsUpdate = true;
    }

    d.mx += (d.tmx - d.mx) * 0.06; d.my += (d.tmy - d.my) * 0.06;
    if (grupo.current) {
      /* o sol gira devagar sobre o próprio eixo; nas outras formas, o giro volta suave para a volta inteira mais próxima */
      if (d.indice === 1 && !parado) d.solAng += Math.min(delta, 0.1) * 0.25;
      else d.solAng += (Math.round(d.solAng / (Math.PI * 2)) * Math.PI * 2 - d.solAng) * (1 - Math.pow(0.95, Math.min(delta, 0.1) * 60));
      grupo.current.rotation.y = d.mx * 0.7 + (parado ? 0 : Math.sin(t * 0.4) * 0.18) + d.solAng;
      grupo.current.rotation.x = d.my * 0.4 + (parado ? 0 : Math.sin(t * 0.3) * 0.05);
    }
  });

  return (
    <group ref={grupo}>
      <points geometry={d.geo} material={d.mat} frustumCulled={false} />
    </group>
  );
}

/** Canvas das partículas (carregado sob demanda). passo: 0 asa, 1 sol, 2 número. */
export default function Particulas(props: Props) {
  return (
    <Canvas
      flat
      linear
      legacy /* cores em hex sem conversão, como no design system (Three r149) */
      dpr={[1, 2]}
      frameloop={props.visivel === false ? 'never' : reduzido() ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
      camera={{ fov: 40, near: 0.1, far: 50, position: [0, 0, 9] }}
      role="img"
      aria-label="Partículas formando uma asa aberta, o sol em 3D e o número 39"
    >
      <Nuvem {...props} />
    </Canvas>
  );
}
