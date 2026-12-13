/* Eventos da lista, conferidos em 13.12.2026 nas páginas oficiais: redbull.com/br-pt (home e páginas de cada evento) e
   o calendário global redbull.com/int-en/events, para os que estão acontecendo agora. Os da página brasileira já
   aconteceram; por isso entram também os eventos em andamento. Status como a Red Bull mostra (ou "Encerrado").
   categoria liga o evento ao filtro. Ao atualizar, confira data, local e status na página do evento (href). */
export type Categoria = 'gravidade' | 'agua' | 'palco' | 'games';
export type Evento = {
  data: string; nome: string; esporte: string; cidade: string; categoria: Categoria; status: string; href?: string;
};

export const CATEGORIAS: { valor: Categoria | 'todos'; rotulo: string }[] = [
  { valor: 'todos', rotulo: 'Todos' },
  { valor: 'gravidade', rotulo: 'Gravidade' },
  { valor: 'agua', rotulo: 'Água' },
  { valor: 'palco', rotulo: 'Palco' },
  { valor: 'games', rotulo: 'Games' },
];

const BR = 'https://www.redbull.com/br-pt/events/';
const INT = 'https://www.redbull.com/int-en/events/';

export const EVENTOS: Evento[] = [
  {
    data: '01.11.26–31.03.27', nome: 'TUDOR Nazaré Big Wave Challenge', esporte: 'Surfe', cidade: 'Nazaré, Portugal',
    categoria: 'agua', status: 'Acontecendo agora', href: INT + 'tudor-nazare-big-wave-challenge',
  },
  {
    data: '10–13.12.2026', nome: 'Red Bull Home Ground — Final Mundial', esporte: 'Esports', cidade: 'Los Angeles, EUA',
    categoria: 'games', status: 'Ingressos disponíveis', href: INT + 'red-bull-home-ground',
  },
  {
    data: '29.11.2026', nome: 'Red Bull BC One — Final Mundial', esporte: 'Breaking', cidade: 'Toronto, Canadá',
    categoria: 'palco', status: 'Assista de novo', href: INT + 'red-bull-bc-one-world-final-toronto',
  },
  {
    data: '15.11.2026', nome: 'Red Bull Ladeira Abaixo Edição Geek', esporte: 'Carrinhos sem motor', cidade: 'São Paulo, SP',
    categoria: 'gravidade', status: 'Encerrado', href: BR + 'red-bull-ladeira-abaixo-2026',
  },
  {
    data: '28.09–31.10.2026', nome: 'Red Bull Wings Cup Brasil', esporte: 'EA Sports FC 27', cidade: 'Curitiba, PR',
    categoria: 'games', status: 'Encerrado', href: BR + 'red-bull-wings-cup-brasil-2026',
  },
  {
    data: '24.10.2026', nome: 'Red Bull Dance Your Style — Final Mundial', esporte: 'Dança', cidade: 'Zurique, Suíça',
    categoria: 'palco', status: 'Assista de novo', href: BR + 'red-bull-dance-your-style-2026-final-mundial-zurique',
  },
  {
    data: '08–10.10.2026', nome: 'Red Bull Rampage', esporte: 'MTB', cidade: 'Virgin, EUA',
    categoria: 'gravidade', status: 'Assista de novo', href: BR + 'red-bull-rampage-2026',
  },
  {
    data: '26.09.2026', nome: 'Red Bull Turn It Up — Final Nacional', esporte: 'DJ', cidade: 'Londrina, PR',
    categoria: 'palco', status: 'Encerrado', href: BR + 'turn-it-up-tropicadelia',
  },
];
