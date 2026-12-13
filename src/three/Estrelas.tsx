import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { ALT, reduzido } from '../lib/movimento';

/* M1 Queda livre: campo de estrelas que corre para cima com o scroll e estica em riscos com a velocidade
   (porte de Altitude3D.estrelas). Estrelas mais próximas correm mais: parallax de profundidade. */

function texturaDisco() {
  const c = document.createElement('canvas'); c.width = c.height = 32;
  const x = c.getContext('2d')!, g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.45, 'rgba(255,255,255,0.9)'); g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g; x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}

function Campo({ quantidade }: { quantidade: number }) {
  const { camera, invalidate } = useThree();
  const dados = useMemo(() => {
    const N = quantidade;
    const base = new Float32Array(N * 3), pontos = new Float32Array(N * 3), riscos = new Float32Array(N * 6);
    const cores = new Float32Array(N * 3), coresRisco = new Float32Array(N * 6);
    const amarelo = new THREE.Color('#FFCC00'), branco = new THREE.Color('#F4F6FA'), azul = new THREE.Color('#8CB8FF');
    for (let i = 0; i < N; i++) {
      base[i * 3] = (Math.random() - 0.5) * 60;
      base[i * 3 + 1] = (Math.random() - 0.5) * 60;
      base[i * 3 + 2] = -6 - Math.random() * 56;
      const r = Math.random(), c = r > 0.94 ? amarelo : r > 0.8 ? azul : branco;
      cores.set([c.r, c.g, c.b], i * 3);
      coresRisco.set([c.r, c.g, c.b, c.r, c.g, c.b], i * 6);
    }
    const gPontos = new THREE.BufferGeometry();
    gPontos.setAttribute('position', new THREE.BufferAttribute(pontos, 3));
    gPontos.setAttribute('color', new THREE.BufferAttribute(cores, 3));
    const mPontos = new THREE.PointsMaterial({ map: texturaDisco(), alphaTest: 0.2, size: 0.16, vertexColors: true, transparent: true, opacity: 0.9, sizeAttenuation: true, depthWrite: false });
    const gRiscos = new THREE.BufferGeometry();
    gRiscos.setAttribute('position', new THREE.BufferAttribute(riscos, 3));
    gRiscos.setAttribute('color', new THREE.BufferAttribute(coresRisco, 3));
    const mRiscos = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false });
    return { N, base, pontos, riscos, gPontos, mPontos, gRiscos, mRiscos };
  }, [quantidade]);

  const estado = useRef({ desloc: 0, vel: 0, mx: 0, my: 0, tmx: 0, tmy: 0 });
  useEffect(() => {
    const mover = (e: PointerEvent) => { estado.current.tmx = e.clientX / innerWidth - 0.5; estado.current.tmy = e.clientY / innerHeight - 0.5; };
    addEventListener('pointermove', mover, { passive: true });
    invalidate();
    return () => removeEventListener('pointermove', mover);
  }, [invalidate]);
  useEffect(() => () => { dados.gPontos.dispose(); dados.gRiscos.dispose(); dados.mPontos.map?.dispose(); dados.mPontos.dispose(); dados.mRiscos.dispose(); }, [dados]);

  useFrame(() => {
    const s = estado.current, { N, base, pontos, riscos } = dados;
    const parado = reduzido();
    s.vel += ((parado ? 0 : ALT.velocidade) - s.vel) * 0.12;
    if (!parado) s.desloc += 0.004 + s.vel * 0.9;
    s.mx += (s.tmx - s.mx) * 0.05; s.my += (s.tmy - s.my) * 0.05;
    camera.rotation.y = -s.mx * 0.12; camera.rotation.x = -s.my * 0.08;
    const estica = Math.min(Math.abs(s.vel) * 9, 7), sinal = s.vel < 0 ? -1 : 1;
    for (let i = 0; i < N; i++) {
      const z = base[i * 3 + 2], fator = 40 / -z;
      let y = base[i * 3 + 1] + s.desloc * fator * 0.25;
      y = (((y + 30) % 60) + 60) % 60 - 30;
      const x = base[i * 3];
      pontos[i * 3] = x; pontos[i * 3 + 1] = y; pontos[i * 3 + 2] = z;
      riscos[i * 6] = x; riscos[i * 6 + 1] = y; riscos[i * 6 + 2] = z;
      riscos[i * 6 + 3] = x; riscos[i * 6 + 4] = y - estica * fator * 0.08 * sinal; riscos[i * 6 + 5] = z;
    }
    dados.gPontos.attributes.position.needsUpdate = true;
    dados.gRiscos.attributes.position.needsUpdate = true;
    dados.mRiscos.opacity = Math.min(Math.abs(s.vel) * 6, 0.85);
  });

  return (
    <>
      <points geometry={dados.gPontos} material={dados.mPontos} frustumCulled={false} />
      <lineSegments geometry={dados.gRiscos} material={dados.mRiscos} frustumCulled={false} />
    </>
  );
}

/** Estrelas do céu fixo (vai dentro de .ceu, que App renderiza com a cor por altitude). Carregado sob demanda:
    o texto do hero aparece antes do Three.js chegar. Celular: metade das estrelas. */
export default function EstrelasCanvas() {
  const quantidade = innerWidth < 700 ? 700 : 1400;
  return (
    <Canvas
      flat
      linear
      legacy /* cores em hex sem conversão, como no design system (Three r149) */
      dpr={[1, 2]}
      frameloop={reduzido() ? 'demand' : 'always'}
      gl={{ antialias: false, alpha: true, powerPreference: 'low-power' }}
      camera={{ fov: 60, near: 0.1, far: 120, position: [0, 0, 0] }}
    >
      <Campo quantidade={quantidade} />
    </Canvas>
  );
}
