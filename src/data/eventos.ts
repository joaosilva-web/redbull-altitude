/* Eventos da lista. PROVISÓRIO: data, nome e cidade entram como dados oficiais da agenda da marca.
   categoria liga o evento ao filtro (ar, água, pista). */
export type Categoria = 'ar' | 'agua' | 'pista';
export type Evento = { data: string; nome: string; esporte: string; cidade: string; categoria: Categoria; href?: string };

export const CATEGORIAS: { valor: Categoria | 'todos'; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'ar', rotulo: 'Ar' },
  { valor: 'agua', rotulo: 'Água' },
  { valor: 'pista', rotulo: 'Pista' },
];

export const EVENTOS: Evento[] = [
  { data: '00.00.0000', nome: 'Nome do evento', esporte: 'Air race', cidade: 'Cidade', categoria: 'ar' },
  { data: '00.00.0000', nome: 'Nome do evento', esporte: 'Cliff diving', cidade: 'Cidade', categoria: 'agua' },
  { data: '00.00.0000', nome: 'Nome do evento', esporte: 'Fórmula 1', cidade: 'Cidade', categoria: 'pista' },
  { data: '00.00.0000', nome: 'Nome do evento', esporte: 'Wingsuit', cidade: 'Cidade', categoria: 'ar' },
  { data: '00.00.0000', nome: 'Nome do evento', esporte: 'Surf', cidade: 'Cidade', categoria: 'agua' },
];
