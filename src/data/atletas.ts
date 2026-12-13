/* Atletas do anel. PROVISÓRIO: nomes e fotos entram como dados oficiais da marca (com direito de imagem).
   foto: caminho em /public (ex.: '/img/atletas/nome.jpg'); sem foto, a placa mostra a arte de cor com o número. */
export type Atleta = { esporte: string; nome: string; cor: string; foto?: string; href?: string };

export const ATLETAS: Atleta[] = [
  { esporte: 'Fórmula 1', nome: 'Nome do atleta', cor: '#D2003C' },
  { esporte: 'Cliff diving', nome: 'Nome do atleta', cor: '#0B2A6F' },
  { esporte: 'Air race', nome: 'Nome do atleta', cor: '#2F6BFF' },
  { esporte: 'BMX', nome: 'Nome do atleta', cor: '#5B4500' },
  { esporte: 'Wingsuit', nome: 'Nome do atleta', cor: '#0A1230' },
  { esporte: 'Surf', nome: 'Nome do atleta', cor: '#7A0024' },
  { esporte: 'Skate', nome: 'Nome do atleta', cor: '#1B4DB8' },
  { esporte: 'Snowboard', nome: 'Nome do atleta', cor: '#3A3F4F' },
];
