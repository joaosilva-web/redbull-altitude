/* Atletas do anel: nomes, esportes e perfis da página oficial de atletas da Red Bull Brasil
   (redbull.com/br-pt/athletes, conferida em 13.12.2026). Sem fotos: imagem de atleta é direito de imagem dele e da marca,
   então a placa mostra a arte de cor com o número. Para pôr uma foto licenciada: foto: '/img/atletas/nome.jpg'. */
export type Atleta = { esporte: string; nome: string; cor: string; foto?: string; href?: string };

const PERFIL = 'https://www.redbull.com/br-pt/athlete/';

export const ATLETAS: Atleta[] = [
  { esporte: 'Skate', nome: 'Leticia Bufoni', cor: '#D2003C', href: PERFIL + 'leticia-bufoni' },
  { esporte: 'Surfe', nome: 'João Chianca', cor: '#0B2A6F', href: PERFIL + 'joao-vitor-chianca' },
  { esporte: 'MTB', nome: 'Henrique Avancini', cor: '#5B4500', href: PERFIL + 'henrique-avancini' },
  { esporte: 'Esqui alpino', nome: 'Lucas Braathen', cor: '#2F6BFF', href: PERFIL + 'lucas-pinheiro-braathen' },
  { esporte: 'Corrida', nome: 'Fernanda Maciel', cor: '#7A0024', href: PERFIL + 'fernanda-maciel' },
  { esporte: 'Wakeboard', nome: 'Pedro Caldas', cor: '#1B4DB8', href: PERFIL + 'pedro-caldas' },
  { esporte: 'Futebol', nome: 'Endrick', cor: '#0A1230', href: PERFIL + 'endrick' },
  { esporte: 'Skate', nome: 'Yndiara Asp', cor: '#3A3F4F', href: PERFIL + 'yndiara-asp' },
  { esporte: 'Surfe', nome: 'Carlos Burle', cor: '#5B4500', href: PERFIL + 'carlos-burle' },
];
