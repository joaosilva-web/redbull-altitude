import { Odometro } from '../components/Odometro';

/* 4 000 m · Telemetria (M8). Números do salto que chegam rolando. PROVISÓRIO: os valores são placeholders até os
   dados oficiais do evento. */
const DADOS = {
  principal: { rotulo: 'Altitude do salto · dado do evento (placeholder)', valor: '00 000', unidade: 'm' },
  lista: [
    { rotulo: 'Velocidade máxima (placeholder)', valor: '0 000', unidade: 'km/h' },
    { rotulo: 'Tempo de queda livre (placeholder)', valor: '0:00', unidade: 'min' },
  ],
};

export function Telemetria() {
  return (
    <section className="ov-secao ov-telemetria" id="z-telemetria" aria-labelledby="telemetria-titulo">
      <h2 className="sr-only" id="telemetria-titulo">Telemetria do salto</h2>
      <div className="grade ov-recuo">
        <div className="telemetria ov-telemetria__principal" data-reveal>
          <span className="t-hud t-suave">{DADOS.principal.rotulo}</span>
          <span className="telemetria__valor"><Odometro valor={DADOS.principal.valor} /><small>{DADOS.principal.unidade}</small></span>
        </div>
        <div className="ov-telemetria__lista">
          {DADOS.lista.map((d, i) => (
            <div className="telemetria" data-reveal data-ordem={i + 1} key={d.rotulo}>
              <span className="t-hud t-suave">{d.rotulo}</span>
              <span className="telemetria__valor"><Odometro valor={d.valor} /><small>{d.unidade}</small></span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
