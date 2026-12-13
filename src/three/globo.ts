import * as THREE from 'three';
import { GLOBO_TERRA } from '../data/globoTerra';
import { reduzido, saida, suave } from '../lib/movimento';

/* M14 Globo pontilhado com arcos (porte de assets/js/globo.js do design system; inspirado no conceito do Globe do
   React Bits Pro, código próprio). Continentes em pontos (máscara Natural Earth), corpo escuro com borda azul,
   atmosfera, arcos que nascem em ciclo entre cidades, pulso no pouso, giro automático, arrasto e toque do ponteiro.
   Mergulho: com o progresso do hero, a câmera desce sobre o alvo até o globo virar horizonte com campo de pontos. */

const GRAU = Math.PI / 180;

export type Lugar = { nome: string; lat: number; lon: number };

/* Cidades de exemplo: no site final, os lugares reais dos eventos da marca. */
export const PONTOS_PADRAO: Lugar[] = [
  { nome: 'São Paulo', lat: -23.55, lon: -46.63 }, { nome: 'Rio de Janeiro', lat: -22.91, lon: -43.17 },
  { nome: 'Buenos Aires', lat: -34.6, lon: -58.38 }, { nome: 'Cidade do México', lat: 19.43, lon: -99.13 },
  { nome: 'Los Angeles', lat: 34.05, lon: -118.24 }, { nome: 'Nova York', lat: 40.71, lon: -74.01 },
  { nome: 'Lisboa', lat: 38.72, lon: -9.14 }, { nome: 'Londres', lat: 51.51, lon: -0.13 },
  { nome: 'Salzburgo', lat: 47.81, lon: 13.04 }, { nome: 'Cidade do Cabo', lat: -33.92, lon: 18.42 },
  { nome: 'Dubai', lat: 25.2, lon: 55.27 }, { nome: 'Mumbai', lat: 19.08, lon: 72.88 },
  { nome: 'Cingapura', lat: 1.35, lon: 103.82 }, { nome: 'Seul', lat: 37.57, lon: 126.98 },
  { nome: 'Tóquio', lat: 35.68, lon: 139.69 }, { nome: 'Sydney', lat: -33.87, lon: 151.21 },
];

export type OpcoesGlobo = {
  pontos?: Lugar[]; arcos?: number; duracao?: number; linhas?: number; tamanhoPonto?: number; giro?: number;
  inclinacao?: number; lonInicial?: number; atmosfera?: number; alturaArco?: number;
  mergulho?: { altitude: number; horizonte: number; alvo: { lat: number; lon: number } } | null;
  corPonto?: string; corArco?: string; corArco2?: string; corAtmosfera?: string; corCorpo?: string;
  toque?: boolean; corToque?: string; toqueRaio?: number; toqueForca?: number;
  raio?: (w: number, h: number) => number;
  centro?: (w: number, h: number) => { x: number; y: number };
  progresso?: () => number;
  /** depois do mergulho (0 a 1): a câmera continua descendo, voa para dentro do campo de pontos e atravessa o chão */
  entrada?: () => number;
  aoArco?: (de: Lugar, para: Lugar) => void;
};

function mascara() {
  const m = GLOBO_TERRA, bin = atob(m.bits), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return (lat: number, lon: number) => {
    const x = Math.floor(((lon + 180) / 360) * m.largura) % m.largura;
    const y = Math.min(m.altura - 1, Math.floor(((90 - lat) / 180) * m.altura));
    const k = y * m.largura + x;
    return (u[k >> 3] >> (k & 7)) & 1;
  };
}

function textura(naTerra: (lat: number, lon: number) => number) { /* continentes como textura para a superfície de perto */
  const W = 1024, H = 512, dados = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = naTerra(90 - ((y + 0.5) * 180) / H, -180 + ((x + 0.5) * 360) / W) * 255, k = (y * W + x) * 4;
    dados[k] = dados[k + 1] = dados[k + 2] = v; dados[k + 3] = 255;
  }
  const t = new THREE.DataTexture(dados, W, H, THREE.RGBAFormat);
  t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.needsUpdate = true;
  return t;
}

/** lat/lon → vetor (lon 0 em +x; o grupo gira para pôr a longitude pedida de frente) */
function vetor(lat: number, lon: number, r: number) {
  const f = (90 - lat) * GRAU, t = (lon + 180) * GRAU;
  return new THREE.Vector3(-r * Math.sin(f) * Math.cos(t), r * Math.cos(f), r * Math.sin(f) * Math.sin(t));
}
const cor = (c: string) => new THREE.Color(c);

type Conjunto = {
  n: number; repouso: Float32Array; desloc: Float32Array; calor: Float32Array;
  aD: THREE.BufferAttribute; aC: THREE.BufferAttribute; resto: boolean; raio: number; forca: number; eleva: number;
};

export type QuadroGlobo = {
  camera: THREE.PerspectiveCamera; w: number; h: number; dpr: number; rect: DOMRect; agora: number;
};

export function criarGlobo(opcoes: OpcoesGlobo = {}) {
  const o = {
    pontos: opcoes.pontos || PONTOS_PADRAO, arcos: opcoes.arcos || 7, duracao: opcoes.duracao || 3000,
    linhas: opcoes.linhas || 180, tamanhoPonto: opcoes.tamanhoPonto || 0.55, giro: opcoes.giro ?? 0.06,
    inclinacao: opcoes.inclinacao ?? 0.28, lonInicial: opcoes.lonInicial ?? -38, mergulho: opcoes.mergulho || null,
    atmosfera: opcoes.atmosfera ?? 0.24, corPonto: opcoes.corPonto || '#C9D1DC', corArco: opcoes.corArco || '#FFCC00',
    corArco2: opcoes.corArco2 || '#D2003C', corAtmosfera: opcoes.corAtmosfera || '#3D7BFF', corCorpo: opcoes.corCorpo || '#0A1230',
    toque: opcoes.toque !== false, corToque: opcoes.corToque || '#FFCC00', toqueRaio: opcoes.toqueRaio || 0.24, toqueForca: opcoes.toqueForca || 0.05,
  };
  const raiz = new THREE.Group(), grupo = new THREE.Group(); raiz.add(grupo);
  const escalaPonto = { value: 600 }, tempo = { value: 0 }, maxPx = { value: 7 }, opacidadeArcos = { value: 1 }, opacidadePontos = { value: 1 };
  const misturaTerra = { value: 0 }, brilhoBorda = { value: 0.75 }, opacidadeCampo = { value: 0 };
  const pertoMin = { value: 0.05 }; /* pontos mais perto que isso da câmera somem (texto legível); diminui na entrada */
  const naTerra = mascara();
  const descartaveis: { dispose(): void }[] = [];
  const guardar = <T extends { dispose(): void }>(x: T) => { descartaveis.push(x); return x; };

  /* Corpo: esfera escura com borda que acende no contorno (esconde os pontos do verso) */
  const corpo = new THREE.Mesh(guardar(new THREE.SphereGeometry(0.994, 256, 192)), guardar(new THREE.ShaderMaterial({
    uniforms: { base: { value: cor(o.corCorpo) }, borda: { value: cor(o.corAtmosfera) },
      mapa: { value: o.mergulho ? guardar(textura(naTerra)) : null }, mistura: misturaTerra, brilhoBorda },
    vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vP; void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 base; uniform vec3 borda; uniform sampler2D mapa; uniform float mistura; uniform float brilhoBorda; varying vec3 vN; varying vec3 vV; varying vec3 vP;' +
      'void main(){ vec3 c = base;' +
      ' if (mistura > 0.001) { vec3 n = normalize(vP); float u = fract(atan(n.z, -n.x) / 6.2831853 + 1.), v = .5 - asin(clamp(n.y, -1., 1.)) / 3.1415927;' +
      '  c = mix(base, base * 1.3, texture2D(mapa, vec2(u, v)).r * mistura); }' +
      ' float f = pow(1. - max(dot(vN, vV), 0.), 3.); gl_FragColor = vec4(mix(c, borda, f * brilhoBorda), 1.); }',
  })));
  grupo.add(corpo);

  /* Pontos da terra em linhas de latitude, com espaçamento igual na esfera */
  const pos: number[] = [], acaso: number[] = [];
  let rnd = 7;
  const aleatorio = () => { rnd = (rnd * 16807) % 2147483647; return rnd / 2147483647; };
  for (let i = 0; i < o.linhas; i++) {
    const lat = 90 - ((i + 0.5) * 180) / o.linhas, n = Math.max(1, Math.round(2 * o.linhas * Math.cos(lat * GRAU)));
    for (let j = 0; j < n; j++) {
      const lon = -180 + ((j + 0.5 + (i % 2) * 0.5) * 360) / n;
      if (!naTerra(lat, lon > 180 ? lon - 360 : lon)) continue;
      const v = vetor(lat, lon, 1.001); pos.push(v.x, v.y, v.z); acaso.push(aleatorio());
    }
  }
  const geoPontos = guardar(new THREE.BufferGeometry()), nPontos = pos.length / 3;
  const repouso = new Float32Array(pos), desloc = new Float32Array(nPontos * 3), calor = new Float32Array(nPontos);
  geoPontos.setAttribute('position', new THREE.Float32BufferAttribute(repouso, 3));
  geoPontos.setAttribute('aAcaso', new THREE.Float32BufferAttribute(acaso, 1));
  const atribDesloc = new THREE.BufferAttribute(desloc, 3).setUsage(THREE.DynamicDrawUsage);
  const atribCalor = new THREE.BufferAttribute(calor, 1).setUsage(THREE.DynamicDrawUsage);
  geoPontos.setAttribute('aDesloc', atribDesloc); geoPontos.setAttribute('aCalor', atribCalor);
  const tamanho = (Math.PI / o.linhas) * o.tamanhoPonto;
  grupo.add(new THREE.Points(geoPontos, guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { cor: { value: cor(o.corPonto) }, corToque: { value: cor(o.corToque) }, tamanho: { value: tamanho }, escala: escalaPonto, tempo, maxPx, opacidade: opacidadePontos },
    vertexShader: 'attribute float aAcaso; attribute vec3 aDesloc; attribute float aCalor; uniform float tamanho; uniform float escala; uniform float tempo; uniform float maxPx; uniform float opacidade; varying float vLuz; varying float vCalor;' +
      'void main(){ vec3 p = position + aDesloc; vec4 mv = modelViewMatrix*vec4(p,1.); vec3 n = normalize(normalMatrix*position); float frente = dot(n, normalize(-mv.xyz));' +
      ' vCalor = aCalor;' +
      ' vLuz = opacidade * smoothstep(-.05, .55, frente) * (.72 + .28 * sin(tempo * 1.4 + aAcaso * 6.2832));' +
      ' gl_PointSize = min(tamanho * escala / -mv.z, maxPx) * (1. + aCalor * 0.9); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 cor; uniform vec3 corToque; varying float vLuz; varying float vCalor; void main(){ float d = length(gl_PointCoord - .5); float a = 1. - smoothstep(.36, .5, d); if (a < .01) discard;' +
      ' gl_FragColor = vec4(mix(cor, corToque, smoothstep(0., .55, vCalor)), a * min(1., vLuz * (1. + vCalor * 1.2))); }',
  }))));

  /* Campo do horizonte (mergulho): pontos-objeto soltos num semicírculo ao norte do alvo até quase o horizonte */
  let campo: Conjunto | null = null;
  if (o.mergulho) {
    const al = o.mergulho.alvo, vAlvo = vetor(al.lat, al.lon, 1), passo = 0.125, cp: number[] = [], ca: number[] = [], cb: number[] = [];
    for (let la = al.lat + 1; la <= al.lat + 15; la += passo) {
      const passoLon = passo / Math.cos(la * GRAU), linha = Math.round((la - al.lat) / passo);
      for (let lo = al.lon - 18 + ((linha % 2) * passoLon) / 2; lo <= al.lon + 18; lo += passoLon) {
        /* desvio de até 35% da célula: sem ele, as fileiras viram linhas quando vistas de raspão */
        const laJ = la + (aleatorio() - 0.5) * 0.7 * passo, loJ = lo + (aleatorio() - 0.5) * 0.7 * passoLon;
        const vv = vetor(laJ, loJ, 1), dAng = Math.acos(Math.min(1, vv.dot(vAlvo)));
        if (dAng > 0.25 || !naTerra(laJ, loJ)) continue;
        vv.multiplyScalar(1.0006); cp.push(vv.x, vv.y, vv.z); ca.push(aleatorio());
        cb.push(Math.max(0, Math.min(1, (0.25 - dAng) / 0.03) * Math.min(1, (laJ - al.lat - 1) / 1.5)));
      }
    }
    const cRep = new Float32Array(cp), cN = cRep.length / 3, cDes = new Float32Array(cN * 3), cCal = new Float32Array(cN);
    const geoCampo = guardar(new THREE.BufferGeometry());
    geoCampo.setAttribute('position', new THREE.Float32BufferAttribute(cRep, 3));
    geoCampo.setAttribute('aAcaso', new THREE.Float32BufferAttribute(ca, 1));
    geoCampo.setAttribute('aBorda', new THREE.Float32BufferAttribute(cb, 1));
    const cAtD = new THREE.BufferAttribute(cDes, 3).setUsage(THREE.DynamicDrawUsage), cAtC = new THREE.BufferAttribute(cCal, 1).setUsage(THREE.DynamicDrawUsage);
    geoCampo.setAttribute('aDesloc', cAtD); geoCampo.setAttribute('aCalor', cAtC);
    const malhaCampo = new THREE.Points(geoCampo, guardar(new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { cor: { value: cor(o.corPonto) }, corToque: { value: cor(o.corToque) }, tamanho: { value: passo * GRAU * 0.45 }, escala: escalaPonto, tempo, maxPx, opacidade: opacidadeCampo, pertoMin },
      vertexShader: 'attribute float aAcaso; attribute vec3 aDesloc; attribute float aCalor; attribute float aBorda; uniform float tamanho; uniform float escala; uniform float tempo; uniform float maxPx; uniform float opacidade; uniform float pertoMin; varying float vLuz; varying float vCalor;' +
        'void main(){ vec4 mv = modelViewMatrix*vec4(position + aDesloc, 1.); float px = tamanho * escala / -mv.z;' +
        ' float perto = smoothstep(pertoMin, pertoMin * 4., length(mv.xyz)), sub = clamp(px * px / 2.5, .12, 1.);' +
        ' float raso = smoothstep(.03, .14, dot(normalize(normalMatrix * position), normalize(-mv.xyz)));' +
        ' vCalor = aCalor; vLuz = opacidade * aBorda * raso * max(perto, min(1., aCalor * 2.)) * sub * (.75 + .25 * sin(tempo * 1.4 + aAcaso * 6.2832));' +
        ' gl_PointSize = clamp(px, 1., maxPx) * (1. + aCalor * .9); gl_Position = projectionMatrix*mv; }',
      fragmentShader: 'uniform vec3 cor; uniform vec3 corToque; varying float vLuz; varying float vCalor; void main(){ float d = length(gl_PointCoord - .5); float a = 1. - smoothstep(.36, .5, d); if (a < .01) discard;' +
        ' gl_FragColor = vec4(mix(cor, corToque, smoothstep(0., .55, vCalor)), a * min(1., vLuz * (.55 + vCalor * 1.4))); }',
    })));
    malhaCampo.renderOrder = 2;
    grupo.add(malhaCampo);
    campo = { n: cN, repouso: cRep, desloc: cDes, calor: cCal, aD: cAtD, aC: cAtC, resto: false, raio: 0.022, forca: 0.011, eleva: 0.12 };
  }

  /* Toque do ponteiro: pontos dentro do raio do cursor são empurrados para fora do ponto tocado (e erguidos), com força
     influência², e esquentam na mesma medida (amarelo, maiores). Seguem rápido e voltam devagar. */
  const TOQUE = { raio: o.toqueRaio, forca: o.toqueForca, eleva: 0.55, segue: 0.24, volta: 0.035 };
  const ponteiro = { dentro: false, x: 0, y: 0 }, raio = new THREE.Raycaster(), ndc = new THREE.Vector2(), esfera = new THREE.Sphere(new THREE.Vector3(), 1);
  const toque = new THREE.Vector3(), auxToque = new THREE.Vector3();
  const orbita: Conjunto = { n: nPontos, repouso, desloc, calor, aD: atribDesloc, aC: atribCalor, resto: false, raio: TOQUE.raio, forca: TOQUE.forca, eleva: TOQUE.eleva };
  function passoToque(est: Conjunto, ativo: boolean, kSegue: number, kVolta: number) {
    if (!ativo && !est.resto) return;
    const R = est.raio, px = toque.x, py = toque.y, pz = toque.z, rep = est.repouso, des = est.desloc, cal = est.calor;
    est.resto = false;
    for (let i = 0, j = 0; i < est.n; i++, j += 3) {
      const rx = rep[j], ry = rep[j + 1], rz = rep[j + 2];
      let inf = 0, dx = 0, dy = 0, dz = 0, d = 0;
      if (ativo) {
        dx = rx - px; dy = ry - py; dz = rz - pz;
        if (dx < R && dx > -R && dy < R && dy > -R && dz < R && dz > -R) { d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d < R) inf = 1 - d / R; }
      }
      if (inf === 0 && cal[i] === 0) continue;
      const h = inf * inf;
      let tx = 0, ty = 0, tz = 0;
      if (inf > 0) { const f = (h * est.forca) / Math.max(d, 1e-5), up = h * est.forca * est.eleva; tx = dx * f + rx * up; ty = dy * f + ry * up; tz = dz * f + rz * up; }
      const k = inf > 0 ? kSegue : kVolta;
      des[j] += (tx - des[j]) * k; des[j + 1] += (ty - des[j + 1]) * k; des[j + 2] += (tz - des[j + 2]) * k;
      cal[i] += (h - cal[i]) * k;
      if (inf === 0 && cal[i] < 0.0005) { cal[i] = 0; des[j] = des[j + 1] = des[j + 2] = 0; }
      else { est.resto = true; if (cal[i] === 0) cal[i] = 1e-6; }
    }
    est.aD.needsUpdate = true; est.aC.needsUpdate = true;
  }
  function tocar(q: QuadroGlobo, dt: number, desligado: boolean, desligadoCampo: boolean) {
    let ativo = false;
    const r = q.rect;
    if (!(desligado && desligadoCampo) && ponteiro.dentro && r.width) {
      if (ponteiro.x >= r.left && ponteiro.x <= r.right && ponteiro.y >= r.top && ponteiro.y <= r.bottom) {
        ndc.set(((ponteiro.x - r.left) / r.width) * 2 - 1, -((ponteiro.y - r.top) / r.height) * 2 + 1);
        raio.setFromCamera(ndc, q.camera);
        if (raio.ray.intersectSphere(esfera, toque)) { grupo.worldToLocal(toque); ativo = true; }
      }
    }
    const kSegue = 1 - Math.pow(1 - TOQUE.segue, dt * 60), kVolta = 1 - Math.pow(1 - TOQUE.volta, dt * 60);
    passoToque(orbita, ativo && !desligado, kSegue, kVolta);
    if (campo) {
      /* no campo, o raio cresce com a distância do ponto tocado: o efeito tem quase o mesmo tamanho na tela */
      if (ativo) {
        const dCam = q.camera.position.distanceTo(grupo.localToWorld(auxToque.copy(toque)));
        campo.raio = Math.min(Math.max(dCam * 0.2, 0.01), 0.05); campo.forca = campo.raio * 0.5;
      }
      passoToque(campo, ativo && !desligadoCampo, kSegue, kVolta);
    }
  }

  /* Atmosfera: esfera maior, lado de trás, brilho que some para fora; névoa rasante perto do horizonte */
  const raioAtm = 1 + o.atmosfera, camAtm = { value: new THREE.Vector3() }, expoente = { value: 2.6 }, forca = { value: 0.6 }, nevoa = { value: 0.35 };
  const atmosfera = new THREE.Mesh(guardar(new THREE.SphereGeometry(raioAtm, 72, 48)), guardar(new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
    uniforms: { cor: { value: cor(o.corAtmosfera) }, R: { value: raioAtm }, ref: { value: 2 * Math.sqrt(raioAtm * raioAtm - 1) }, cam: camAtm, expoente, forca, nevoa },
    vertexShader: 'varying vec3 vW; void main(){ vW = (modelMatrix*vec4(position,1.)).xyz; gl_Position = projectionMatrix*viewMatrix*vec4(vW,1.); }',
    fragmentShader: 'uniform vec3 cor; uniform vec3 cam; uniform float R; uniform float ref; uniform float expoente; uniform float forca; uniform float nevoa; varying vec3 vW;' +
      'void main(){ vec3 d = normalize(vW - cam); float b = dot(cam, d), cc = dot(cam, cam), disc = b*b - (cc - R*R); if (disc <= 0.) discard;' +
      ' float s = sqrt(disc), t0 = max(-b - s, 0.), t1 = -b + s, disc1 = b*b - (cc - 1.);' +
      ' float extra = 0.; if (disc1 > 0.) { float th = -b - sqrt(disc1); if (th > 0.) { t1 = min(t1, th);' +
      '  float g = 1. - abs(dot(normalize(cam + d * th), d)); extra = pow(g, 8.) * nevoa; } }' +
      ' float i = pow(clamp((t1 - t0) / ref, 0., 1.), expoente) * forca + extra;' +
      ' gl_FragColor = vec4(mix(cor, vec3(.78, .87, 1.), i * .45) * i * 1.2, i); }',
  })));
  atmosfera.renderOrder = 10;
  if (o.atmosfera > 0) raiz.add(atmosfera);

  /* Cidades: ponto fixo em amarelo */
  const vetoresPontos = o.pontos.map((p) => vetor(p.lat, p.lon, 1));
  grupo.add(new THREE.Points(guardar(new THREE.BufferGeometry().setFromPoints(vetoresPontos.map((v) => v.clone().multiplyScalar(1.004)))), guardar(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { cor: { value: cor(o.corArco) }, tamanho: { value: tamanho * 2.4 }, escala: escalaPonto, opacidade: opacidadeArcos, maxPx },
    vertexShader: 'uniform float tamanho; uniform float escala; uniform float opacidade; uniform float maxPx; varying float vLuz; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.); vLuz = opacidade * smoothstep(0., .4, dot(normalize(normalMatrix*position), normalize(-mv.xyz))); gl_PointSize = min(tamanho * escala / -mv.z, maxPx * 2.); gl_Position = projectionMatrix*mv; }',
    fragmentShader: 'uniform vec3 cor; varying float vLuz; void main(){ float d = length(gl_PointCoord - .5); float a = 1. - smoothstep(.3, .5, d); if (a < .01) discard; gl_FragColor = vec4(cor, a * vLuz); }',
  }))));

  /* Arcos: grande círculo erguido no meio; o traço tem cabeça e cauda que andam pelo comprimento */
  const arcoVert = 'varying float vU; void main(){ vU = uv.x; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }';
  const arcoFrag = 'uniform vec3 cor1; uniform vec3 cor2; uniform float cabeca; uniform float cauda; uniform float opacidade; varying float vU;' +
    'void main(){ if (vU > cabeca || vU < cauda) discard; float a = smoothstep(cauda, cauda + .12, vU); float brilho = smoothstep(cabeca - .06, cabeca, vU);' +
    ' vec3 c = mix(cor2, cor1, smoothstep(0., 1., vU)); gl_FragColor = vec4(mix(c, vec3(1.), brilho * .7), a * opacidade); }';
  type Arco = { malha: THREE.Mesh; mat: THREE.ShaderMaterial; vb: THREE.Vector3; inicio: number; dur: number; pousou: boolean };
  const vivos: Arco[] = [], aneis: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>[] = [];
  let ultimoNascimento = -1e9, relogio = 0;
  function curva(a: THREE.Vector3, b: THREE.Vector3) {
    const w = Math.acos(Math.min(Math.max(a.dot(b), -1), 1)), alt = 0.035 + (opcoes.alturaArco || 0.2) * (w / Math.PI), pts: THREE.Vector3[] = [];
    for (let k = 0; k <= 48; k++) {
      const t = k / 48, s = Math.sin(w) || 1;
      const p = a.clone().multiplyScalar(Math.sin((1 - t) * w) / s).add(b.clone().multiplyScalar(Math.sin(t * w) / s));
      pts.push(p.normalize().multiplyScalar(1.004 + alt * Math.sin(Math.PI * t)));
    }
    return new THREE.CatmullRomCurve3(pts);
  }
  function anel(v: THREE.Vector3) {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.014, 0.022, 40), new THREE.MeshBasicMaterial({ color: cor(o.corArco), transparent: true, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(v).multiplyScalar(1.006); m.lookAt(v.clone().multiplyScalar(2)); m.userData.inicio = relogio;
    grupo.add(m); aneis.push(m);
  }
  function nascer(agora: number, completo: boolean) {
    const ia = Math.floor(Math.random() * o.pontos.length);
    let ib = ia;
    while (ib === ia) ib = Math.floor(Math.random() * o.pontos.length);
    const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: arcoVert, fragmentShader: arcoFrag,
      uniforms: { cor1: { value: cor(o.corArco) }, cor2: { value: cor(o.corArco2) }, cabeca: { value: completo ? 1 : 0 }, cauda: { value: 0 }, opacidade: opacidadeArcos } });
    const malha = new THREE.Mesh(new THREE.TubeGeometry(curva(vetoresPontos[ia], vetoresPontos[ib]), 96, 0.0042, 6, false), mat);
    grupo.add(malha);
    vivos.push({ malha, mat, vb: vetoresPontos[ib], inicio: agora, dur: o.duracao * (0.85 + Math.random() * 0.3), pousou: false });
    if (!completo) { anel(vetoresPontos[ia]); opcoes.aoArco?.(o.pontos[ia], o.pontos[ib]); }
  }
  function remover(a: Arco) { grupo.remove(a.malha); a.malha.geometry.dispose(); a.mat.dispose(); }

  /* Rotação: giro automático + arrasto com inércia + setas; inclinação leve para mostrar o hemisfério de cima */
  let rotY = -(o.lonInicial + 90) * GRAU, rotX = o.inclinacao, vel = 0, alvoTeclado = 0, arrastando = false, ux = 0, uy = 0;
  let anterior: number | null = null, pausado = false;
  const dirCam = new THREE.Vector3(), dirFim = new THREE.Vector3(), cimaFim = new THREE.Vector3(), alvoCam = new THREE.Vector3();
  const giroEntrada = new THREE.Matrix4();
  let entradaAtual = 0;

  /** Liga arrasto, teclado e toque a um canvas. Devolve a função que desliga. */
  function ligar(canvas: HTMLCanvasElement, pedirQuadro: () => void) {
    canvas.style.touchAction = 'pan-y';
    const baixo = (e: PointerEvent) => { arrastando = true; ux = e.clientX; uy = e.clientY; vel = 0; canvas.setPointerCapture(e.pointerId); };
    const mover = (e: PointerEvent) => {
      if (!arrastando) return;
      const dx = e.clientX - ux, dy = e.clientY - uy; ux = e.clientX; uy = e.clientY;
      vel = dx * 0.0055; rotY += vel; rotX = Math.min(Math.max(rotX + dy * 0.004, -0.5), 0.8);
      pedirQuadro();
    };
    const soltar = () => { arrastando = false; };
    const tecla = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault();
      const passo = (e.key === 'ArrowLeft' ? -1 : 1) * 15 * GRAU;
      if (reduzido()) rotY += passo; else alvoTeclado += passo;
      pedirQuadro();
    };
    const moverJanela = (e: PointerEvent) => { ponteiro.x = e.clientX; ponteiro.y = e.clientY; ponteiro.dentro = true; };
    const sair = () => { ponteiro.dentro = false; };
    const soltarToque = (e: PointerEvent) => { if (e.pointerType === 'touch') sair(); };
    canvas.addEventListener('pointerdown', baixo); canvas.addEventListener('pointermove', mover);
    canvas.addEventListener('pointerup', soltar); canvas.addEventListener('pointercancel', soltar);
    canvas.addEventListener('keydown', tecla);
    if (o.toque) {
      addEventListener('pointermove', moverJanela, { passive: true });
      document.addEventListener('pointerleave', sair); addEventListener('blur', sair); addEventListener('pointerup', soltarToque);
    }
    return () => {
      canvas.removeEventListener('pointerdown', baixo); canvas.removeEventListener('pointermove', mover);
      canvas.removeEventListener('pointerup', soltar); canvas.removeEventListener('pointercancel', soltar);
      canvas.removeEventListener('keydown', tecla);
      removeEventListener('pointermove', moverJanela); document.removeEventListener('pointerleave', sair);
      removeEventListener('blur', sair); removeEventListener('pointerup', soltarToque);
    };
  }

  /** Um quadro: anda o relógio, gira, nasce/encerra arcos, enquadra a câmera (órbita → mergulho) e aplica o toque. */
  function quadro(q: QuadroGlobo) {
    const camera = q.camera, agora = q.agora;
    const dt = anterior === null ? 0 : Math.min((agora - anterior) / 1000, 0.05); anterior = agora;
    const parado = reduzido() || pausado;
    if (!parado) relogio += dt * 1000;
    tempo.value = relogio / 1000;
    if (!arrastando && !parado) { rotY += o.giro * dt + vel; vel *= 0.94; }
    if (alvoTeclado) { const passo = alvoTeclado * 0.12; rotY += passo; alvoTeclado -= passo; if (Math.abs(alvoTeclado) < 0.001) alvoTeclado = 0; }
    const p = opcoes.progresso ? opcoes.progresso() : 0;
    let mostraY = rotY, mostraX = rotX;
    if (o.mergulho) {
      const eAlvo = suave(suave(p) / 0.6);
      let dif = -(o.mergulho.alvo.lon + 90) * GRAU - rotY;
      dif = Math.atan2(Math.sin(dif), Math.cos(dif)); /* menor caminho */
      mostraY = rotY + dif * eAlvo; mostraX = rotX + (o.mergulho.alvo.lat * GRAU - rotX) * eAlvo;
    }
    grupo.rotation.set(mostraX, mostraY, 0, 'XYZ');
    if (parado) {
      if (!vivos.length) for (let s = 0; s < Math.min(5, o.arcos); s++) nascer(relogio, true);
    } else {
      if (opacidadeArcos.value > 0.5 && relogio - ultimoNascimento > o.duracao / o.arcos && vivos.length < o.arcos) { nascer(relogio, false); ultimoNascimento = relogio; }
      for (let k = vivos.length - 1; k >= 0; k--) {
        const a = vivos[k], f = (relogio - a.inicio) / a.dur;
        a.mat.uniforms.cabeca.value = saida(f / 0.55);
        a.mat.uniforms.cauda.value = suave((f - 0.45) / 0.55);
        if (!a.pousou && f >= 0.55) { a.pousou = true; anel(a.vb); }
        if (f >= 1) { remover(a); vivos.splice(k, 1); }
      }
      for (let r = aneis.length - 1; r >= 0; r--) {
        const m = aneis[r], fa = (relogio - m.userData.inicio) / 1300;
        m.scale.setScalar(1 + fa * 3.2); m.material.opacity = (1 - saida(fa)) * opacidadeArcos.value;
        if (fa >= 1) { grupo.remove(m); m.geometry.dispose(); m.material.dispose(); aneis.splice(r, 1); }
      }
    }
    /* enquadramento: raio e centro do globo em pixels; silhueta exata da esfera em perspectiva */
    const { w, h } = q;
    const raioPx = opcoes.raio ? opcoes.raio(w, h) : Math.min(w, h) * 0.4;
    const c = opcoes.centro ? opcoes.centro(w, h) : { x: w / 2, y: h / 2 };
    const meio = Math.tan((camera.fov * GRAU) / 2), k = h / 2 / (raioPx * meio), dA = Math.sqrt(k * k + 1);
    camera.aspect = w / h;
    if (o.mergulho) {
      /* Mergulho: a câmera desce (altitude em escala exponencial) e inclina até olhar o horizonte, que termina a
         o.mergulho.horizonte da altura, a partir do topo. */
      const e = suave(p), eGiro = suave((e - 0.3) / 0.7);
      const dB = 1 + o.mergulho.altitude;
      const queda = Math.acos(1 / dB), ndcY = 1 - 2 * o.mergulho.horizonte, theta = queda + Math.atan(ndcY * meio);
      /* Entrada (depois do mergulho): a câmera continua descendo até perto do chão (altitude ×0,17), avança para o
         norte por dentro do campo de pontos (0,07 rad) e inclina para baixo (+0,55 rad). Os pontos mais próximos
         crescem e somem ao passar pela câmera; no fim, a camada inteira se apaga (Globo.tsx). */
      const ent = suave(opcoes.entrada ? opcoes.entrada() : 0);
      const mergulhoAlt = (dA - 1) * Math.pow((dB - 1) / (dA - 1), e) * Math.pow(0.17, ent);
      const thetaE = theta + 0.55 * ent;
      dirCam.set(0, 0, -1).lerp(dirFim.set(0, Math.cos(thetaE), -Math.sin(thetaE)), eGiro).normalize();
      camera.up.set(0, 1, 0).lerp(cimaFim.set(0, 0, 1), eGiro).normalize();
      camera.position.set(0, 0, 1 + mergulhoAlt);
      if (ent > 0) {
        giroEntrada.makeRotationX(-0.07 * ent); /* gira em torno do centro da Terra: leva a câmera para o norte */
        camera.position.applyMatrix4(giroEntrada); dirCam.applyMatrix4(giroEntrada); camera.up.applyMatrix4(giroEntrada);
      }
      entradaAtual = ent;
      pertoMin.value = 0.05 * Math.pow(0.03, ent); /* na entrada a câmera chega perto do chão: os pontos só somem ao passar por ela */
      camera.lookAt(alvoCam.copy(camera.position).add(dirCam));
      camera.setViewOffset(w, h, (w / 2 - c.x) * (1 - e), (h / 2 - c.y) * (1 - e), w, h);
      opacidadeArcos.value = 1 - suave(e / 0.55);
      opacidadePontos.value = 1 - suave((e - 0.25) / 0.4);
      misturaTerra.value = suave((e - 0.15) / 0.45);
      opacidadeCampo.value = suave((e - 0.45) / 0.3);
      expoente.value = 2.6 - 0.9 * e; forca.value = 0.6 + 1.0 * e; nevoa.value = 0.35 + 0.95 * e;
      brilhoBorda.value = 0.75 * (1 - 0.9 * e);
    } else {
      camera.position.set(0, 0, dA);
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(w, h, w / 2 - c.x, h / 2 - c.y, w, h);
    }
    camAtm.value.copy(camera.position);
    maxPx.value = (7 + 34 * entradaAtual) * q.dpr; /* na entrada, os pontos perto da câmera podem crescer bastante */
    escalaPonto.value = (h * q.dpr) / (2 * Math.tan((camera.fov * GRAU) / 2));
    if (o.toque) {
      camera.updateMatrixWorld(); raiz.updateMatrixWorld();
      tocar(q, dt, reduzido() || opacidadePontos.value < 0.5, reduzido() || opacidadeCampo.value < 0.3);
    }
  }

  function descartar() {
    vivos.forEach(remover); vivos.length = 0;
    aneis.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); aneis.length = 0;
    descartaveis.forEach((d) => d.dispose());
  }

  return {
    raiz, quadro, ligar, descartar,
    pausar(v?: boolean) { pausado = v === undefined ? !pausado : v; anterior = null; },
    pausado: () => pausado,
    /** para capturas e testes: anda o relógio sem esperar */
    avancar(ms: number) { relogio += ms; },
    pontos: nPontos,
  };
}

export type Globo = ReturnType<typeof criarGlobo>;
