import { useCallback, useEffect, useRef, useState, type CSSProperties, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { ROTULOS, type Rotulo } from '../data/rotulos';
import { criarLata, type Lata } from '../three/lata';

/* M13 no site: a lata 3D com o disco em parábola e as setas, o seletor de edições e a troca de cor do fundo.
   aoTrocar é chamado no mesmo instante em que o disco começa a andar (a arte já carregou), para a onda de cor sair
   junto. As setas e o seletor dão a volta na lista. Carregado sob demanda junto com o Three.js. */
type Props = {
  inicial: string;
  progresso: () => number;
  aoTrocar: (r: Rotulo, inicial: boolean) => void;
  /** onde o seletor de edições é desenhado (fica na coluna de texto) */
  seletorRef: RefObject<HTMLDivElement | null>;
};

const CHAVES = Object.keys(ROTULOS);
const nomeBotao = (k: string) => {
  const d = ROTULOS[k];
  const repetido = CHAVES.some((o) => o !== k && ROTULOS[o].nome === d.nome);
  return repetido ? `${d.nome} · ${d.sabor.split(' ')[0]}` : d.nome;
};

export default function Lata3D({ inicial, progresso, aoTrocar, seletorRef }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const lata = useRef<Lata | null>(null);
  const atual = useRef<string | null>(null);
  const [ativa, setAtiva] = useState<string | null>(null);
  const [semWebgl, setSemWebgl] = useState(false);
  const progressoRef = useRef(progresso);
  const aoTrocarRef = useRef(aoTrocar);
  useEffect(() => { progressoRef.current = progresso; aoTrocarRef.current = aoTrocar; }, [progresso, aoTrocar]);

  /* dir: +1 próxima (chega pela direita), −1 anterior; pelo seletor, o sentido sai da ordem da lista */
  const usar = useCallback((k: string, dir?: number) => {
    const l = lata.current; if (!l || k === atual.current) return;
    const era = atual.current === null;
    if (dir === undefined && !era) dir = CHAVES.indexOf(k) > CHAVES.indexOf(atual.current!) ? 1 : -1;
    atual.current = k;
    l.usarEdicao(ROTULOS[k], era ? 0 : dir).then(() => {
      aoTrocarRef.current(ROTULOS[k], era);
      setAtiva(k);
    });
  }, []);
  const passo = (d: number) => {
    const i = atual.current ? CHAVES.indexOf(atual.current) : 0, n = CHAVES.length;
    usar(CHAVES[(i + d + n) % n], d);
  };

  useEffect(() => {
    const c = canvas.current; if (!c) return;
    const l = criarLata(c, { progresso: () => progressoRef.current() });
    if (!l) { setSemWebgl(true); return; }
    lata.current = l;
    usar(inicial);
    return () => { l.descartar(); lata.current = null; atual.current = null; };
  }, [inicial, usar]);

  const seletor = seletorRef.current;
  const d = ativa ? ROTULOS[ativa] : null;
  return (
    <>
      <button type="button" className="botao-icone lata-seta lata-seta--anterior" aria-label="Edição anterior" onClick={() => passo(-1)}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 4.5 6.5 10l5.5 5.5" /></svg>
      </button>
      <button type="button" className="botao-icone lata-seta lata-seta--proxima" aria-label="Próxima edição" onClick={() => passo(1)}>
        <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M8 4.5 13.5 10 8 15.5" /></svg>
      </button>
      <div className={'lata-3d' + (ativa ? ' tem-rotulo' : '') + (semWebgl ? ' sem-webgl' : '')}>
        <canvas ref={canvas} tabIndex={0} role="img" aria-label={`Lata em 3D${d ? `: ${d.nome}, ${d.sabor}` : ''}. Arraste para girar ou use as setas do teclado.`} />
        <div className="lata-3d__barra">
          <p className="lata-3d__status t-hud" aria-live="polite">{d ? `${d.nome} · ${d.sabor}` : semWebgl ? 'WebGL indisponível neste navegador.' : ''}</p>
        </div>
      </div>
      {seletor && createPortal(
        CHAVES.map((k) => (
          <button
            type="button"
            className="lata-edicao"
            key={k}
            aria-pressed={k === ativa}
            title={ROTULOS[k].sabor}
            style={{ '--edicao': ROTULOS[k].cores.base } as CSSProperties}
            onClick={() => usar(k)}
          >
            {nomeBotao(k)}
          </button>
        )),
        seletor,
      )}
    </>
  );
}
