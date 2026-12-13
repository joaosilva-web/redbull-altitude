import { useEffect, useMemo, useState, type RefObject } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import type { PerspectiveCamera } from 'three';
import { criarGlobo, type Lugar } from './globo';
import { limitar, reduzido } from '../lib/movimento';

/* M14 no site: camada fixa atrás do conteúdo. Começa em órbita e, enquanto o hero rola, a câmera mergulha sobre o
   Brasil até o globo virar o horizonte; depois do hero, a camada some enquanto a próxima seção entra. */

type Props = {
  /** id do hero: o progresso do mergulho é o quanto ele já rolou */
  heroId: string;
  /** elemento que mostra a rota do arco mais recente ("São Paulo → Salzburgo") */
  rotaRef?: RefObject<HTMLElement | null>;
  pausado: boolean;
  pontos?: Lugar[];
};

const estreito = () => innerWidth < 861;
/** a entrada no globo dura 1,2 tela de scroll depois do mergulho; a camada some no último terço */
const ENTRADA = 1.2;

function Cena({ heroId, rotaRef, pausado, pontos }: Props) {
  const { gl, invalidate } = useThree();
  const globo = useMemo(() => {
    const hero = () => document.getElementById(heroId);
    return criarGlobo({
      pontos,
      mergulho: { altitude: 0.035, horizonte: estreito() ? 0.4 : 0.36, alvo: { lat: -14, lon: -52 } }, /* desce sobre o Brasil, olhando para o norte */
      raio: (w, h) => (w < 861 ? Math.min(w * 0.33, h * 0.15) : Math.min(h * 0.56, w * 0.36)),
      centro: (w, h) => (w < 861 ? { x: w * 0.5, y: h * 0.41 } : { x: w * 0.35, y: h * 0.9 }),
      progresso: () => { const el = hero(); return el ? limitar(scrollY / (el.offsetHeight * 0.95), 0, 1) : 0; },
      entrada: () => { const el = hero(); return el ? limitar((scrollY - el.offsetHeight * 0.95) / (innerHeight * ENTRADA), 0, 1) : 0; },
      aoArco: (de, para) => { if (rotaRef?.current) rotaRef.current.textContent = `${de.nome} → ${para.nome}`; },
    });
  }, [heroId, rotaRef, pontos]);

  useEffect(() => {
    const desligar = globo.ligar(gl.domElement, invalidate);
    const rolar = () => invalidate(); /* com movimento reduzido o laço é sob demanda: o scroll pede o quadro */
    addEventListener('scroll', rolar, { passive: true });
    return () => { desligar(); removeEventListener('scroll', rolar); globo.descartar(); };
  }, [globo, gl, invalidate]);

  useEffect(() => { globo.pausar(pausado); invalidate(); }, [globo, pausado, invalidate]);

  useFrame((estado) => {
    globo.quadro({
      camera: estado.camera as PerspectiveCamera,
      w: estado.size.width, h: estado.size.height, dpr: estado.gl.getPixelRatio(),
      rect: estado.gl.domElement.getBoundingClientRect(), agora: performance.now(),
    });
  });

  return <primitive object={globo.raiz} />;
}

export default function Globo(props: Props) {
  const [visivel, setVisivel] = useState(true);
  const [opacidade, setOpacidade] = useState(1);

  /* Saída: depois do mergulho, a câmera entra no globo (ENTRADA) e a camada some no último terço dessa entrada.
     Escondida de vez, o laço para. */
  useEffect(() => {
    const saida = () => {
      const hero = document.getElementById(props.heroId);
      if (!hero) return;
      const f = limitar((scrollY - hero.offsetHeight * 0.95 - innerHeight * ENTRADA * 0.66) / (innerHeight * ENTRADA * 0.34), 0, 1);
      setOpacidade(1 - f);
      setVisivel(f < 1);
    };
    addEventListener('scroll', saida, { passive: true });
    addEventListener('resize', saida);
    saida();
    return () => { removeEventListener('scroll', saida); removeEventListener('resize', saida); };
  }, [props.heroId]);

  return (
    <div className="ov-globo" style={{ opacity: opacidade }} hidden={!visivel}>
      <Canvas
        flat
        linear
        legacy /* cores em hex sem conversão, como no design system (Three r149) */
        dpr={[1, 2]}
        frameloop={!visivel ? 'never' : reduzido() ? 'demand' : 'always'}
        gl={{ antialias: true, alpha: true }}
        camera={{ fov: 30, near: 0.003, far: 40, position: [0, 0, 4.6] }}
        onCreated={({ gl }) => {
          const c = gl.domElement;
          c.tabIndex = 0;
          c.setAttribute('role', 'img');
          c.setAttribute('aria-label', 'Globo em pontos girando, com arcos amarelos ligando cidades do mundo. Ao rolar, a vista desce até o horizonte da Terra. Arraste para girar ou use as setas do teclado.');
        }}
      >
        <Cena {...props} />
      </Canvas>
    </div>
  );
}
