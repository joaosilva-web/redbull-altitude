import { useEffect, useLayoutEffect, useRef } from 'react';

/* Seletor de esporte (filtro em pílulas): o indicador desliza até o botão ativo (--x, --y, --w no CSS).
   Grupo de botões com aria-pressed; o filtro em si fica com quem usa o componente. */
type Opcao = { valor: string; rotulo: string };
type Props = { opcoes: Opcao[]; valor: string; aoMudar: (v: string) => void; rotulo: string; className?: string };

export function SeletorEsporte({ opcoes, valor, aoMudar, rotulo, className }: Props) {
  const raiz = useRef<HTMLDivElement>(null);

  const posicionar = () => {
    const sel = raiz.current; if (!sel) return;
    const b = sel.querySelector<HTMLElement>('button[aria-pressed="true"]'); if (!b) return;
    sel.style.setProperty('--x', b.offsetLeft - 4 + 'px');
    sel.style.setProperty('--y', b.offsetTop - 4 + 'px');
    sel.style.setProperty('--w', b.offsetWidth + 'px');
  };
  useLayoutEffect(posicionar, [valor]);
  useEffect(() => {
    addEventListener('resize', posicionar);
    document.fonts?.ready.then(posicionar);
    return () => removeEventListener('resize', posicionar);
  }, []);

  return (
    <div className={'seletor-esporte' + (className ? ' ' + className : '')} ref={raiz} role="group" aria-label={rotulo}>
      <span className="seletor-esporte__indicador" aria-hidden="true" />
      {opcoes.map((o) => (
        <button type="button" key={o.valor} aria-pressed={o.valor === valor} onClick={() => aoMudar(o.valor)}>{o.rotulo}</button>
      ))}
    </div>
  );
}
