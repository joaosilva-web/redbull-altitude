/* Rodapé: logo grande e o selo de conceito não oficial, que no celular só aparece aqui (sai da barra de missão). */
export function Rodape() {
  return (
    <footer className="ov-rodape">
      <div className="grade ov-recuo">
        <div className="ov-rodape__marca">
          <span className="logo-marca logo-marca--grande"><img src="/img/redbull-logo-oficial.svg" alt="Red Bull" width={450} height={72} /></span>
          <span className="selo-conceito">Conceito não oficial · não afiliado à Red Bull · campanha Dia N</span>
        </div>
        <nav className="ov-rodape__links" aria-label="Rodapé">
          <a className="link-trajetoria" href="#z-estratosfera">Voltar à estratosfera</a>
          {/* placeholder: crédito e link do autor do conceito */}
          <a className="link-trajetoria" href="#z-estratosfera">Conceito por Nome do estúdio</a>
        </nav>
      </div>
    </footer>
  );
}
