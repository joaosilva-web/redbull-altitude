import { Anel3D } from '../components/Anel3D';
import { CartaoAtleta } from '../components/CartaoAtleta';
import { ATLETAS } from '../data/atletas';

/* 8 000 m · Atletas. Título mega que estica com a velocidade (M2) e o anel 3D (M5) de cartões com inclinação (M6).
   O anel também gira um pouco com o scroll da página. Atletas da página oficial da Red Bull Brasil, sem fotos (src/data/atletas.ts). */
export function Atletas() {
  return (
    <section className="ov-secao ov-atletas" id="z-atletas" aria-labelledby="atletas-titulo">
      <div className="grade ov-recuo ov-atletas__topo">
        <h2 className="t-display ov-atletas__titulo" id="atletas-titulo" data-reveal><span className="tipo-velocidade">Atletas</span></h2>
        <div className="ov-atletas__lado">
          <p className="ov-rotulo t-hud" data-reveal><b>07</b> 8 000 m · Companhia</p>
          <p className="t-corpo" data-reveal data-ordem="1">Você não é o único no ar. Skatistas, surfistas, ciclistas e esquiadores também vivem de gravidade. Gire o anel e conheça quem cai junto.</p>
        </div>
      </div>
      <Anel3D
        rotulo="Atletas. Use as setas do teclado para girar."
        rotuloItem="Atleta"
        itens={ATLETAS.map((a, i) => <CartaoAtleta key={i} atleta={a} numero={i + 1} total={ATLETAS.length} />)}
      />
    </section>
  );
}
