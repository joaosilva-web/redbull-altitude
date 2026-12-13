import { useEffect, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { reduzido } from '../lib/movimento';

/* M3 Nuvens finas com vento (porte de assets/js/nuvens.js do design system; inspirado no conceito do Cloud Atlas do
   React Bits Pro, código próprio). Cirros em duas camadas que derivam sozinhos na horizontal; o scroll os desloca e o
   cursor os empurra como vento (campo de deslocamento em ping-pong que se dissipa e devolve as nuvens ao lugar).
   Desenhado a 40% da resolução: nuvens macias e baratas. */

const RUIDO = [
  'float hash(vec3 p){ p = fract(p * .3183099 + .1); p *= 17.; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
  'float ruido(vec3 x){ vec3 i = floor(x), f = fract(x); f = f * f * (3. - 2. * f);',
  ' return mix(mix(mix(hash(i), hash(i + vec3(1,0,0)), f.x), mix(hash(i + vec3(0,1,0)), hash(i + vec3(1,1,0)), f.x), f.y),',
  '            mix(mix(hash(i + vec3(0,0,1)), hash(i + vec3(1,0,1)), f.x), mix(hash(i + vec3(0,1,1)), hash(i + vec3(1,1,1)), f.x), f.y), f.z); }',
  'float fbm(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + vec3(1.7, 9.2, 3.1); a *= .5; } return s; }',
].join('\n');

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

const FRAG_NUVENS = [
  'uniform vec2 uRes; uniform float uTempo, uAltura, uCobertura, uDensidade, uEscala, uTorres, uOpacidade, uVento, uOndula, uSemente, uSubida, uTopo;',
  'uniform vec3 uLuz, uSombra, uBrilho; uniform sampler2D uCampo; uniform float uTemCampo; varying vec2 vUv;',
  RUIDO,
  'float fbm3(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 3; i++) { s += a * ruido(p); p = p * 2.07 + vec3(4.1, 1.3, 7.7); a *= .5; } return s / .875; }',
  'vec2 gira(vec2 v, float a){ float c = cos(a), s = sin(a); return vec2(c * v.x - s * v.y, s * v.x + c * v.y); }',
  'float camada(vec2 q, float esc, float deriva, float sem){',
  '  float t = uTempo * .025 * uOndula;',
  '  vec2 m = q / (uEscala * esc);',
  '  m.x += uTempo * uVento * deriva / esc;', /* derivam sozinhas na horizontal */
  '  float cob = fbm3(vec3(m * vec2(.22, 1.05), t * .5 + sem));', /* manchas esparsas, alongadas na horizontal */
  '  float corte = .66 - uCobertura * .38;',
  '  float mascara = smoothstep(corte, corte + .2, cob);',
  '  float ang = (fbm3(vec3(m * vec2(.3, .6) + 11.3, t * .3 + sem)) - .5) * .5 * uTorres;', /* plumas */
  '  vec2 r = gira(m, ang);',
  '  vec2 w = vec2(fbm3(vec3(r * vec2(.7, 2.6), t + sem)), fbm3(vec3(r * vec2(.7, 2.6) + 4.1, t + sem)));',
  '  float fib = fbm(vec3(r * vec2(1.4, 9.) + (w - .5) * vec2(.55, .3), t * .7 + sem));', /* fiapos */
  '  fib = smoothstep(.36, .6, fib);',
  '  float estria = fbm3(vec3(r * vec2(3.2, 30.) + w * 2., t + sem * 2.));', /* estrias */
  '  return mascara * fib * (.45 + .9 * estria) * uDensidade;',
  '}',
  'void main(){',
  '  vec2 uv = vUv;',
  '  if (uTemCampo > .5) uv -= texture2D(uCampo, vUv).xy;', /* vento do cursor */
  '  float asp = uRes.x / uRes.y;',
  '  float y = uTopo > .5 ? 1. - uv.y : uv.y;',
  '  vec2 q = vec2(uv.x * asp, y);',
  '  float perto = camada(q + vec2(0., uSubida), 1., 1., uSemente);',
  '  float longe = camada(q + vec2(3.7, 1.3 + uSubida * .45), .55, .55, uSemente + 5.);',
  '  float d = perto + longe * .55;',
  '  d *= smoothstep(1. - uAltura - .15, 1. - uAltura + .3, y);', /* altura: até onde o céu tem nuvem */
  '  if (d < .004) { gl_FragColor = vec4(0.); return; }',
  '  float a = (1. - exp(-d * 1.7)) * uOpacidade;',
  '  vec3 c = mix(uSombra, uLuz, smoothstep(.05, .7, d));', /* fino = azulado; grosso = branco */
  '  c += uBrilho * smoothstep(.5, 1., d) * .05;',
  '  gl_FragColor = vec4(c * a, a);', /* alfa pré-multiplicado */
  '}',
].join('\n');

const FRAG_CAMPO = [
  'uniform sampler2D uAnterior; uniform vec2 uTam, uPonteiro, uVel; uniform float uRaio, uForca, uAspecto, uDecai, uAtivo; varying vec2 vUv;',
  'void main(){',
  '  vec2 px = 1. / uTam;',
  '  vec2 d = texture2D(uAnterior, vUv).xy * .6 + (texture2D(uAnterior, vUv + vec2(px.x, 0.)).xy + texture2D(uAnterior, vUv - vec2(px.x, 0.)).xy',
  '         + texture2D(uAnterior, vUv + vec2(0., px.y)).xy + texture2D(uAnterior, vUv - vec2(0., px.y)).xy) * .1;',
  '  d *= uDecai;',
  '  vec2 dd = vUv - uPonteiro; dd.x *= uAspecto;',
  '  d += uVel * exp(-dot(dd, dd) / (uRaio * uRaio)) * uForca * uAtivo;',
  '  float m = length(d); if (m > .18) d *= .18 / m;',
  '  gl_FragColor = vec4(d, 0., 1.);',
  '}',
].join('\n');

export type OpcoesNuvens = {
  /** progresso da seção pela tela (0 a 1): desloca as nuvens com o scroll */
  progresso?: () => number;
  pausado?: boolean;
  /** fora da tela o laço de desenho para */
  visivel?: boolean;
  cores?: [string, string]; brilho?: string; ancora?: 'baixo' | 'topo'; altura?: number; cobertura?: number;
  densidade?: number; escala?: number; torres?: number; opacidade?: number; vento?: number; ondula?: number;
  velocidade?: number; resolucao?: number; forcaCursor?: number; raioCursor?: number; interativo?: boolean; semente?: number; subida?: number;
};

function Cena(props: OpcoesNuvens) {
  const { gl, invalidate } = useThree();
  const o = {
    cores: props.cores || ['#FFFFFF', '#A9BCE3'], brilho: props.brilho || '#FFCC00', ancora: props.ancora || 'baixo',
    altura: props.altura ?? 0.9, cobertura: props.cobertura ?? 0.62, densidade: props.densidade ?? 0.95, escala: props.escala ?? 1,
    torres: props.torres ?? 1, opacidade: props.opacidade ?? 0.85, vento: props.vento ?? 0.035, ondula: props.ondula ?? 1,
    velocidade: props.velocidade ?? 1, forcaCursor: props.forcaCursor ?? 1, raioCursor: props.raioCursor ?? 0.16,
    interativo: props.interativo !== false, semente: props.semente ?? 0, subida: props.subida ?? 0.5,
  };

  /* as opções são lidas uma vez, na criação, como no design system */
  const recursos = useMemo(() => {
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), plano = new THREE.PlaneGeometry(2, 2);
    const temCampo = o.interativo && (gl.capabilities.isWebGL2 || gl.extensions.has('OES_texture_half_float'));
    const CW = 128, CH = 72;
    const alvos = temCampo
      ? [0, 1].map(() => new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }))
      : [];
    const matCampo = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_CAMPO, depthTest: false,
      uniforms: { uAnterior: { value: null }, uTam: { value: new THREE.Vector2(CW, CH) }, uPonteiro: { value: new THREE.Vector2(-9, -9) },
        uVel: { value: new THREE.Vector2() }, uRaio: { value: o.raioCursor }, uForca: { value: 1.6 * o.forcaCursor }, uAspecto: { value: 1 },
        uDecai: { value: 0.965 }, uAtivo: { value: 0 } },
    });
    const cenaCampo = new THREE.Scene(); cenaCampo.add(new THREE.Mesh(plano, matCampo));
    const mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG_NUVENS, transparent: true, depthTest: false,
      uniforms: { uRes: { value: new THREE.Vector2(1, 1) }, uTempo: { value: 0 }, uAltura: { value: o.altura }, uCobertura: { value: o.cobertura },
        uDensidade: { value: o.densidade }, uEscala: { value: o.escala }, uTorres: { value: o.torres }, uOpacidade: { value: o.opacidade },
        uVento: { value: o.vento }, uOndula: { value: o.ondula }, uSemente: { value: o.semente * 7.31 }, uSubida: { value: 0 },
        uTopo: { value: o.ancora === 'topo' ? 1 : 0 }, uLuz: { value: new THREE.Color(o.cores[0]) }, uSombra: { value: new THREE.Color(o.cores[1]) },
        uBrilho: { value: new THREE.Color(o.brilho) }, uCampo: { value: null }, uTemCampo: { value: temCampo ? 1 : 0 } },
    });
    const cena = new THREE.Scene(); cena.add(new THREE.Mesh(plano, mat));
    return { camera, plano, temCampo, alvos, matCampo, cenaCampo, mat, cena,
      estado: { tempo: 0, anterior: null as number | null, ping: 0 },
      ponteiro: { x: -9, y: -9, px: -9, py: -9, dentro: false, novo: false }, vel: new THREE.Vector2() };
  }, [gl]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const r = recursos;
    const mover = (e: PointerEvent) => {
      const b = gl.domElement.getBoundingClientRect(); if (!b.width) return;
      const x = (e.clientX - b.left) / b.width, y = 1 - (e.clientY - b.top) / b.height;
      Object.assign(r.ponteiro, { dentro: x >= 0 && x <= 1 && y >= 0 && y <= 1, x, y, novo: true });
    };
    const sair = () => { r.ponteiro.dentro = false; };
    const rolar = () => invalidate(); /* com movimento reduzido o laço é sob demanda: o scroll pede o quadro */
    if (r.temCampo) { addEventListener('pointermove', mover, { passive: true }); addEventListener('blur', sair); }
    addEventListener('scroll', rolar, { passive: true });
    return () => {
      removeEventListener('pointermove', mover); removeEventListener('blur', sair); removeEventListener('scroll', rolar);
      r.alvos.forEach((a) => a.dispose()); r.plano.dispose(); r.mat.dispose(); r.matCampo.dispose();
    };
  }, [recursos, gl, invalidate]);

  useEffect(() => { recursos.estado.anterior = null; invalidate(); }, [props.pausado, recursos, invalidate]);

  /* prioridade 1: este quadro desenha sozinho (campo do vento e depois as nuvens) */
  useFrame((estado) => {
    const r = recursos, s = r.estado, agora = performance.now();
    const dt = s.anterior === null ? 0 : Math.min((agora - s.anterior) / 1000, 0.05); s.anterior = agora;
    const parado = reduzido() || !!props.pausado;
    if (!parado) s.tempo += dt * o.velocidade;
    const w = estado.size.width, h = estado.size.height;
    const p = props.progresso ? props.progresso() : 0.5;
    r.mat.uniforms.uTempo.value = s.tempo + 40;
    r.mat.uniforms.uRes.value.set(w, h);
    r.mat.uniforms.uSubida.value = (0.5 - p) * o.subida;
    if (r.temCampo) {
      const pt = r.ponteiro;
      if (pt.novo && pt.px > -5) r.vel.set(pt.x - pt.px, pt.y - pt.py).multiplyScalar(dt > 0 ? 1 : 0);
      else r.vel.multiplyScalar(0.8);
      pt.px = pt.x; pt.py = pt.y; pt.novo = false;
      const u = r.matCampo.uniforms;
      u.uPonteiro.value.set(pt.x, pt.y); u.uVel.value.copy(r.vel);
      u.uAtivo.value = pt.dentro && !reduzido() ? 1 : 0;
      u.uAspecto.value = w / h;
      u.uAnterior.value = r.alvos[s.ping].texture;
      gl.setRenderTarget(r.alvos[1 - s.ping]); gl.render(r.cenaCampo, r.camera);
      s.ping = 1 - s.ping;
      r.mat.uniforms.uCampo.value = r.alvos[s.ping].texture;
    }
    gl.setRenderTarget(null);
    gl.render(r.cena, r.camera);
  }, 1);

  return null;
}

/** Canvas das nuvens (carregado sob demanda). Fica dentro do palco preso na tela da seção.
    Pausado, o tempo congela mas o vento do cursor continua; com movimento reduzido, quadro único por scroll. */
export default function NuvensVento(props: OpcoesNuvens) {
  const dpr = Math.min(devicePixelRatio || 1, 2) * (props.resolucao ?? 0.4);
  return (
    <Canvas
      flat
      linear
      legacy /* cores em hex sem conversão, como no design system (Three r149) */
      dpr={dpr}
      frameloop={props.visivel === false ? 'never' : reduzido() ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true, premultipliedAlpha: true }}
    >
      <Cena {...props} />
    </Canvas>
  );
}
