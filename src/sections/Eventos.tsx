import { useState } from 'react';
import { ListaEventos } from '../components/ListaEventos';
import { SeletorEsporte } from '../components/SeletorEsporte';
import { CATEGORIAS, EVENTOS } from '../data/eventos';

/* 1 000 m · Eventos (zona sol: o sol aparece e os componentes se recolorem sozinhos). Filtro por esporte e lista com
   prévia que segue o cursor (M12). Eventos provisórios até a agenda oficial. */
export function Eventos() {
  const [filtro, setFiltro] = useState('todos');
  const eventos = EVENTOS.map((e) => ({ ...e, oculto: filtro !== 'todos' && e.categoria !== filtro }));

  return (
    <section className="ov-secao ov-eventos zona-sol" id="z-eventos" aria-labelledby="eventos-titulo">
      <div className="grade ov-recuo ov-eventos__topo">
        <div className="ov-eventos__titulo">
          <p className="ov-rotulo t-hud" data-reveal><b>08</b> 1 000 m · O sol aparece</p>
          <h2 className="t-display" id="eventos-titulo" data-reveal><span className="tipo-velocidade">Eventos</span></h2>
        </div>
        <SeletorEsporte
          className="ov-eventos__filtro"
          rotulo="Filtrar eventos por esporte"
          opcoes={CATEGORIAS}
          valor={filtro}
          aoMudar={setFiltro}
        />
      </div>
      <div className="ov-recuo ov-eventos__corpo">
        <ListaEventos eventos={eventos} id="lista-eventos" />
      </div>
    </section>
  );
}
