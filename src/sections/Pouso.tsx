import { useRef, useState, type FormEvent } from 'react';

/* 0 m · Pouso (zona impacto). Palavra mega que estica com a velocidade (M2), chamada e o campo de inscrição
   (campo-orbita) com validação em texto, aria-invalid e aria-live, e a linha do chão.
   O site é um conceito não oficial: o formulário valida o e-mail, mas não envia nem guarda nada, e diz isso. */
type Estado = { tipo: 'neutro' | 'erro' | 'sucesso'; msg: string };

export function Pouso() {
  const campo = useRef<HTMLInputElement>(null);
  const [estado, setEstado] = useState<Estado>({ tipo: 'neutro', msg: '' });

  const enviar = (e: FormEvent) => {
    e.preventDefault();
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(campo.current?.value.trim() || '');
    if (ok) setEstado({ tipo: 'sucesso', msg: 'E-mail válido. Este site é um conceito: nada foi enviado nem guardado.' });
    else { setEstado({ tipo: 'erro', msg: 'Digite um e-mail válido, como nome@email.com.' }); campo.current?.focus(); }
  };

  return (
    <section className="ov-pouso zona-impacto" id="z-pouso" aria-labelledby="pouso-titulo">
      <div className="grade ov-recuo">
        <p className="t-mega ov-pouso__mega" aria-hidden="true"><span className="tipo-velocidade">Pouso</span></p>
        <div className="ov-pouso__texto">
          <p className="ov-rotulo t-hud" data-reveal><b>11</b> 0 m · Pés no chão</p>
          <h2 className="t-h2" id="pouso-titulo" data-reveal>Você chegou. Por enquanto.</h2>
          <p className="t-corpo" data-reveal data-ordem="1">No salto de verdade, do balão saindo do chão até os pés de volta nele, foram 2 horas e 47 minutos. Em queda livre, só 4 minutos e 20 segundos. O próximo salto começa na sua caixa de entrada.</p>
        </div>
        <form className="ov-pouso__form" noValidate onSubmit={enviar}>
          <div className={'campo-orbita' + (estado.tipo === 'erro' ? ' is-erro' : estado.tipo === 'sucesso' ? ' is-sucesso' : '')}>
            <label htmlFor="email-pouso">Seu e-mail</label>
            <div className="campo-orbita__linha">
              <input
                id="email-pouso"
                ref={campo}
                type="email"
                placeholder="nome@email.com"
                autoComplete="email"
                aria-describedby="msg-pouso nota-pouso"
                aria-invalid={estado.tipo === 'erro' || undefined}
                onInput={() => estado.tipo !== 'neutro' && setEstado({ tipo: 'neutro', msg: '' })}
              />
              <button type="submit" className="botao-ignicao">
                Quero subir de novo
                <span className="seta" aria-hidden="true">
                  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 14 14 4M6 4h8v8" /></svg>
                  <svg viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.2"><path d="M4 14 14 4M6 4h8v8" /></svg>
                </span>
              </button>
            </div>
            <p className="campo-orbita__msg" id="msg-pouso" aria-live="polite">{estado.msg}</p>
          </div>
          <p className="t-hud ov-pouso__nota" id="nota-pouso">Conceito não oficial: nenhum e-mail é enviado ou guardado.</p>
        </form>
        <span className="ov-pouso__chao" aria-hidden="true" />
      </div>
    </section>
  );
}
