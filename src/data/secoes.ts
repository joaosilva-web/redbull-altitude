/* As seções do salto, de cima para baixo (docs/comportamento.md, "Scroll e storytelling").
   O trilho do altímetro mostra só as que já existem na página. */
export const SECOES = [
  { id: 'z-estratosfera', nome: 'Estratosfera', altitude: 39000 },
  { id: 'z-asas', nome: 'Asas', altitude: 30000 },
  { id: 'z-nuvens', nome: 'Nuvens', altitude: 20000 },
  { id: 'z-forma', nome: 'Forma', altitude: 12000 },
  { id: 'z-atletas', nome: 'Atletas', altitude: 8000 },
  { id: 'z-eventos', nome: 'Eventos', altitude: 1000 },
  { id: 'z-pouso', nome: 'Pouso', altitude: 0 },
] as const;

export const MENU = [
  { href: '#z-atletas', rotulo: 'Esportes' },
  { href: '#z-atletas', rotulo: 'Atletas' },
  { href: '#z-eventos', rotulo: 'Eventos' },
  { href: '#z-asas', rotulo: 'Vídeos' },
  { href: '#z-produto', rotulo: 'Energético' },
];

/* Links sociais: placeholders até termos os endereços oficiais */
export const SOCIAL = [
  { href: '#z-pouso', rotulo: 'Newsletter' },
  { href: '#z-pouso', rotulo: 'Instagram (link)' },
  { href: '#z-pouso', rotulo: 'YouTube (link)' },
];
