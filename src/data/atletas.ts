/* Atletas do anel: nomes, esportes e perfis da página oficial de atletas da Red Bull Brasil
   (redbull.com/br-pt/athletes, conferida em 13.12.2026). Fotos fornecidas pelo autor do conceito (public/img/atletas/,
   miniaturas de 192 px ampliadas 4x com Real-ESRGAN, 15% de Lanczos e grão leve): troque por originais licenciados
   antes de qualquer uso público. Neymar Jr: perfil indicado pelo autor (redbull.com/br-pt/athlete/neymar-...).
   recorte: a mesma foto sem fundo (rembg), que sai pela borda de cima do cartão. Sem foto, a placa mostra a arte de cor. */
export type Atleta = { esporte: string; nome: string; cor: string; foto?: string; recorte?: string; href?: string };

const PERFIL = 'https://www.redbull.com/br-pt/athlete/';

export const ATLETAS: Atleta[] = [
  { esporte: 'Futebol', nome: 'Neymar Jr', foto: '/img/atletas/neymar.webp', recorte: '/img/atletas/recorte/neymar.webp', cor: '#2F6BFF', href: PERFIL + 'neymar-da-silva-santos-j%C3%BAnior' },
  { esporte: 'Skate', nome: 'Leticia Bufoni', foto: '/img/atletas/leticia-bufoni.webp', recorte: '/img/atletas/recorte/leticia-bufoni.webp', cor: '#D2003C', href: PERFIL + 'leticia-bufoni' },
  { esporte: 'Surfe', nome: 'João Chianca', foto: '/img/atletas/joao-chianca.webp', recorte: '/img/atletas/recorte/joao-chianca.webp', cor: '#0B2A6F', href: PERFIL + 'joao-vitor-chianca' },
  { esporte: 'MTB', nome: 'Henrique Avancini', foto: '/img/atletas/henrique-avancini.webp', recorte: '/img/atletas/recorte/henrique-avancini.webp', cor: '#5B4500', href: PERFIL + 'henrique-avancini' },
  { esporte: 'Esqui alpino', nome: 'Lucas Braathen', foto: '/img/atletas/lucas-braathen.webp', recorte: '/img/atletas/recorte/lucas-braathen.webp', cor: '#2F6BFF', href: PERFIL + 'lucas-pinheiro-braathen' },
  { esporte: 'Corrida', nome: 'Fernanda Maciel', foto: '/img/atletas/fernanda-maciel.webp', recorte: '/img/atletas/recorte/fernanda-maciel.webp', cor: '#7A0024', href: PERFIL + 'fernanda-maciel' },
  { esporte: 'Wakeboard', nome: 'Pedro Caldas', foto: '/img/atletas/pedro-caldas.webp', recorte: '/img/atletas/recorte/pedro-caldas.webp', cor: '#1B4DB8', href: PERFIL + 'pedro-caldas' },
  { esporte: 'Futebol', nome: 'Endrick', foto: '/img/atletas/endrick.webp', recorte: '/img/atletas/recorte/endrick.webp', cor: '#0A1230', href: PERFIL + 'endrick' },
  { esporte: 'Skate', nome: 'Yndiara Asp', foto: '/img/atletas/yndiara-asp.webp', recorte: '/img/atletas/recorte/yndiara-asp.webp', cor: '#3A3F4F', href: PERFIL + 'yndiara-asp' },
  { esporte: 'Surfe', nome: 'Carlos Burle', foto: '/img/atletas/carlos-burle.webp', recorte: '/img/atletas/recorte/carlos-burle.webp', cor: '#5B4500', href: PERFIL + 'carlos-burle' },
];
