import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { reduzido } from '../lib/movimento';

/* M4 Partículas que formam (porte de Altitude3D.particulas do design system): os pontos vão até formas amostradas de
   um canvas 2D, a asa ("te dá asas"), o disco solar do logo e o número da altitude. Cada ponto tem atraso aleatório
   de até 0,45s e aproximação exponencial; a forma seguinte parte de onde os pontos estão. O grupo segue o ponteiro. */

type Desenho = (ctx: CanvasRenderingContext2D, W: number, H: number) => void;

function amostrar(desenhar: Desenho, passo: number): [number, number][] {
  const W = 420, H = 300, cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = '#fff';
  desenhar(ctx, W, H);
  const px = ctx.getImageData(0, 0, W, H).data, saida: [number, number][] = [];
  for (let y = 0; y < H; y += passo) for (let x = 0; x < W; x += passo) {
    if (px[(y * W + x) * 4 + 3] > 128) saida.push([(x - W / 2) / 70, -(y - H / 2) / 70]);
  }
  return saida.length ? saida : [[0, 0]];
}
const asa: Desenho = (ctx, W, H) => {
  ctx.save(); ctx.translate(W * 0.16, H * 0.66); ctx.rotate(-0.16);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(60, -120, 200, -150, 300, -112);
  ctx.bezierCurveTo(250, -80, 180, -40, 120, 10);
  ctx.closePath(); ctx.fill();
  for (let i = 0; i < 7; i++) { /* penas */
    ctx.save(); ctx.translate(40 + i * 34, -12 + i * 4); ctx.rotate(0.5 + i * 0.05);
    ctx.beginPath(); ctx.ellipse(0, 40, 12, 58 - i * 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  ctx.restore();
};
const sol: Desenho = (ctx, W, H) => { ctx.beginPath(); ctx.arc(W / 2, H / 2, 118, 0, Math.PI * 2); ctx.fill(); };
const numero = (texto: string): Desenho => (ctx, W, H) => {
  ctx.font = '900 250px "Archivo RB", "Arial Narrow", sans-serif';
  try { (ctx as CanvasRenderingContext2D & { fontStretch: string }).fontStretch = 'ultra-condensed'; } catch { /* navegador sem fontStretch */ }
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(texto, W / 2, H / 2 + 10);
};

function texturaDisco() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

const PALETAS = [
  [new THREE.Color('#F4F6FA'), new THREE.Color('#C9D1DC')], /* asa: branco e prata */
  [new THREE.Color('#FFCC00'), new THREE.Color('#FFE066')], /* sol: amarelo */
  [new THREE.Color('#F4F6FA'), new THREE.Color('#D2003C')], /* número: branco e vermelho */
];

type Props = { passo: number; quantidade: number; numero?: string; visivel?: boolean };

function Nuvem({ passo, quantidade, numero: texto = '39' }: Props) {
  const { camera, size, gl, invalidate } = useThree();
  const d = useMemo(() => {
    const N = quantidade;
    const pos = new Float32Array(N * 3), cor = new Float32Array(N * 3), alvo = new Float32Array(N * 3), alvoCor = new Float32Array(N * 3), atraso = new Float32Array(N);
    for (let i = 0; i < N; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 14; pos[i * 3 + 1] = (Math.random() - 0.5) * 9; pos[i * 3 + 2] = (Math.random() - 0.5) * 6;
      cor[i * 3] = cor[i * 3 + 1] = cor[i * 3 + 2] = 0.6;
      atraso[i] = Math.random();
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(cor, 3));
    const mat = new THREE.PointsMaterial({ map: texturaDisco(), alphaTest: 0.15, size: 0.07, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false });
    return { N, pos, cor, alvo, alvoCor, atraso, geo, mat, formas: [] as [number, number][][], indice: -1, inicio: 0, mx: 0, my: 0, tmx: 0, tmy: 0 };
  }, [quantidade]);
  const grupo = useRef<THREE.Group>(null);
  const passoAtual = useRef(passo);

  const irPara = (n: number) => {
    if (!d.formas.length) return;
    d.indice = n; d.inicio = performance.now();
    const f = d.formas[n], p = PALETAS[n];
    for (let i = 0; i < d.N; i++) {
      const a = f[(i * 7919) % f.length];
      d.alvo[i * 3] = a[0] + (Math.random() - 0.5) * 0.04;
      d.alvo[i * 3 + 1] = a[1] + (Math.random() - 0.5) * 0.04;
      d.alvo[i * 3 + 2] = (Math.random() - 0.5) * (n === 1 ? 0.25 : 0.7);
      const c = Math.random() > (n === 2 ? 0.55 : 0.82) ? p[1] : p[0];
      d.alvoCor[i * 3] = c.r; d.alvoCor[i * 3 + 1] = c.g; d.alvoCor[i * 3 + 2] = c.b;
    }
    if (reduzido()) { /* pula direto para a forma final */
      d.pos.set(d.alvo); d.cor.set(d.alvoCor);
      d.geo.attributes.position.needsUpdate = true; d.geo.attributes.color.needsUpdate = true;
    }
    invalidate();
  };

  /* a fonte do número pode chegar depois: amostra quando ela carregar e vai para o passo atual */
  useEffect(() => {
    let vivo = true;
    const aplicar = () => { if (!vivo) return; d.formas = [amostrar(asa, 3), amostrar(sol, 3), amostrar(numero(texto), 3)]; irPara(passoAtual.current); };
    (document.fonts?.load('900 100px "Archivo RB"') ?? Promise.resolve()).then(aplicar, aplicar);
    return () => { vivo = false; };
  }, [d, texto]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    passoAtual.current = passo;
    if (d.formas.length && d.indice !== passo) irPara(passo);
  }, [passo, d]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const c = gl.domElement;
    const mover = (e: PointerEvent) => { const r = c.getBoundingClientRect(); d.tmx = (e.clientX - r.left) / r.width - 0.5; d.tmy = (e.clientY - r.top) / r.height - 0.5; invalidate(); };
    const sair = () => { d.tmx = d.tmy = 0; };
    c.addEventListener('pointermove', mover); c.addEventListener('pointerleave', sair);
    return () => { c.removeEventListener('pointermove', mover); c.removeEventListener('pointerleave', sair); d.geo.dispose(); d.mat.map?.dispose(); d.mat.dispose(); };
  }, [d, gl, invalidate]);

  useFrame((estado, delta) => {
    const t = estado.clock.elapsedTime * 1000;
    (camera as THREE.PerspectiveCamera).position.z = size.width / size.height < 1 ? 14 : 9;
    if (d.indice >= 0 && !reduzido()) {
      const dt = (performance.now() - d.inicio) / 1000;
      const quadros = Math.min(delta, 0.1) * 60; /* a aproximação vale por quadro a 60 fps: em telas mais lentas, compensa */
      for (let i = 0; i < d.N; i++) {
        const k = Math.min(Math.max((dt - d.atraso[i] * 0.45) * 1.6, 0), 1), e = 1 - Math.pow(1 - (k * 0.09 + 0.01), quadros);
        for (let j = 0; j < 3; j++) {
          d.pos[i * 3 + j] += (d.alvo[i * 3 + j] - d.pos[i * 3 + j]) * e;
          d.cor[i * 3 + j] += (d.alvoCor[i * 3 + j] - d.cor[i * 3 + j]) * e;
        }
        d.pos[i * 3 + 2] += Math.sin(t * 0.0012 + i) * 0.0015;
      }
      d.geo.attributes.position.needsUpdate = true; d.geo.attributes.color.needsUpdate = true;
    }
    d.mx += (d.tmx - d.mx) * 0.06; d.my += (d.tmy - d.my) * 0.06;
    if (grupo.current) {
      grupo.current.rotation.y = d.mx * 0.7 + (reduzido() ? 0 : Math.sin(t * 0.0004) * 0.12);
      grupo.current.rotation.x = d.my * 0.4;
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
      gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
      camera={{ fov: 40, near: 0.1, far: 50, position: [0, 0, 9] }}
      role="img"
      aria-label="Partículas formando uma asa, o sol e o número 39"
    >
      <Nuvem {...props} />
    </Canvas>
  );
}
