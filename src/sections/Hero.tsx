import type { RefObject } from 'react';

/* 39 000 m · Estratosfera. Layout do padrão "Hero estratosfera" (docs/visual.md): chip e índice nas colunas 1–6,
   título e texto em 8–12, HUD em 8–12, palavra mega na base, sangrando. O globo (M14) fica na camada fixa atrás;
   o hero deixa o arrasto passar para ele, e só links e botões recebem o ponteiro. */

type Props = {
  rotaRef: RefObject<HTMLElement | null>;
  pausado: boolean;
  aoPausar: () => void;
};

export function Hero({ rotaRef, pausado, aoPausar }: Props) {
  return (
    <section className="ov-hero" id="z-estratosfera" aria-labelledby="hero-titulo">
      <div className="ov-hero__topo">
        <span className="chip-hud"><span className="chip-hud__ponto" aria-hidden="true" />Porta aberta · 38 969 m</span>
        <span className="t-hud t-suave">01 · Estratosfera</span>
      </div>

      <div className="ov-hero__texto" data-reveal="linhas">
        <h1 id="hero-titulo">
          <span className="linha-mascara"><span>A Terra inteira</span></span>
          <span className="linha-mascara"><span>embaixo dos seus pés</span></span>
        </h1>
        <p className="t-lead t-suave">A porta da cápsula abriu. Aqui em cima o céu é preto, o ar não segura ninguém e só existe um caminho: para baixo. Cada scroll é um segundo de queda.</p>
        <div>
          <a className="botao-ignicao" href="#z-asas">
            Soltar
            <span className="seta" aria-hidden="true">
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 14 14 4M6 4h8v8" /></svg>
              <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 14 14 4M6 4h8v8" /></svg>
            </span>
          </a>
        </div>
      </div>

      <div className="ov-hero__rota ov-recuo">
        <button
          type="button"
          className="botao-icone ov-hero__pausa"
          aria-pressed={pausado}
          aria-label={pausado ? 'Retomar o giro do globo' : 'Pausar o giro do globo'}
          onClick={aoPausar}
        >
          <svg viewBox="0 0 20 20" fill="currentColor" aria-hidden="true"><rect x="5" y="4" width="3" height="12" /><rect x="12" y="4" width="3" height="12" /></svg>
        </button>
        <p className="t-hud"><span className="t-suave">Rota</span> <b ref={rotaRef} aria-live="off">São Paulo → Salzburgo</b></p>
      </div>

      <p className="ov-hero__dica t-hud ov-recuo"><i aria-hidden="true" />Role para soltar</p>

      <dl className="painel-hud ov-hero__hud" aria-label="Telemetria da queda">
        <div><dt>Altitude</dt><dd><span data-hud="altitude">39 000</span> m</dd></div>
        <div><dt>Velocidade</dt><dd><b data-hud="velocidade">000</b> km/h</dd></div>
        <div><dt>Força</dt><dd><span data-hud="g">1.0</span> G</dd></div>
      </dl>

      <p className="t-mega ov-hero__mega" aria-hidden="true"><span className="tipo-velocidade">Salte</span></p>
    </section>
  );
}
