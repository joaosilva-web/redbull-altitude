import { Odometro } from '../components/Odometro';

/* 4 000 m · Telemetria (M8). Números do salto que chegam rolando: os dados oficiais da missão Red Bull Stratos
   (14 de outubro de 2012), publicados pela Red Bull em "Red Bull Stratos: The Vital Statistics"
   (redbull.com/us-en/red-bull-stratos-release-mission-data) e nos recordes da FAI. */
const DADOS = {
  principal: { rotulo: 'De onde o salto de verdade começou', valor: '38 969', unidade: 'm' },
  lista: [
    { rotulo: 'Velocidade máxima · Mach 1,25', valor: '1 357,6', unidade: 'km/h' },
    { rotulo: 'Tempo em queda livre', valor: '4:20', unidade: 'min' },
  ],
  fonte: 'Dados oficiais da missão Red Bull Stratos, 14 out. 2012. Altitude de saída da cápsula; velocidade vertical máxima sem paraquedas de estabilização.',
};

export function Telemetria() {
  return (
    <section className="ov-secao ov-telemetria" id="z-telemetria" aria-labelledby="telemetria-titulo">
      <h2 className="sr-only" id="telemetria-titulo">Telemetria do salto Red Bull Stratos</h2>
      <div className="grade ov-recuo">
        <p className="ov-rotulo t-hud col-total" data-reveal><b>08</b> 4 000 m · Não é ficção</p>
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
          <p className="t-hud t-suave ov-telemetria__fonte" data-reveal data-ordem={3}>{DADOS.fonte}</p>
        </div>
      </div>
    </section>
  );
}
