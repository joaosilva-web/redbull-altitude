import { lazy, Suspense, useRef, useState } from 'react';
import { Contagem } from './components/Contagem';
import { Navegacao } from './components/Navegacao';
import { Rodape } from './components/Rodape';
import { useMotorScroll } from './hooks/useMotorScroll';
import { useReveal } from './hooks/useReveal';
import { suportaWebGL } from './lib/movimento';
import { Asas } from './sections/Asas';
import { Atletas } from './sections/Atletas';
import { Forma } from './sections/Forma';
import { Hero } from './sections/Hero';
import { Nuvens } from './sections/Nuvens';

/* As cenas 3D (Three.js + R3F) vêm num pacote separado, depois do texto. Sem WebGL, fica o céu em CSS. */
const EstrelasCanvas = lazy(() => import('./three/Estrelas'));
const Globo = lazy(() => import('./three/Globo'));
const webgl = suportaWebGL();
/* M1: cor do céu por altitude (lida pelo useMotorScroll) */
const PARADAS_CEU = '#05070F 0, #0A1230 0.2, #0B2A6F 0.42, #1B4DB8 0.58, #2F6BFF 0.66';

export default function App() {
  useMotorScroll();
  useReveal();
  const rotaRef = useRef<HTMLElement>(null);
  const [globoPausado, setGloboPausado] = useState(false);

  return (
    <>
      <a className="pular" href="#conteudo">Pular para o conteúdo</a>
      <Contagem />
      <div className="ceu" data-ceu={PARADAS_CEU} aria-hidden="true">
        {webgl && <Suspense fallback={null}><EstrelasCanvas /></Suspense>}
      </div>
      {webgl && <Suspense fallback={null}><Globo heroId="z-estratosfera" rotaRef={rotaRef} pausado={globoPausado} /></Suspense>}
      <Navegacao />

      <main id="conteudo">
        <Hero rotaRef={rotaRef} pausado={globoPausado} aoPausar={() => setGloboPausado((p) => !p)} />

        <Asas />

        <Nuvens webgl={webgl} />

        <Forma webgl={webgl} />

        <Atletas />

        {/* Provisório: a seção de telemetria (4 000 m) entra na próxima etapa. */}
        <section className="ov-secao ov-em-obras" id="z-telemetria" aria-labelledby="telemetria-titulo">
          <div className="grade ov-recuo">
            <p className="ov-rotulo t-hud col-total"><b>08</b> 4 000 m · Telemetria</p>
            <h2 className="t-h2 ov-em-obras__titulo col-total" id="telemetria-titulo">Próxima seção em construção.</h2>
          </div>
        </section>
      </main>

      <Rodape />
    </>
  );
}
