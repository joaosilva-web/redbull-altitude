# Red Bull Altitude

Site conceito **não oficial**, feito para a campanha "Dia N fazendo sites para marcas famosas sem elas pedirem, até alguma me notar". Não é afiliado à Red Bull. O logo e as artes das latas são arquivos oficiais fornecidos pelo autor do projeto e não foram redesenhados.

**Conceito:** o site se rola como um salto da estratosfera. O topo é noite e estrelas, com a Terra em pontos; cada scroll é queda livre, e o céu clareia até o pouso.

## A história

O visitante é quem salta. Cada seção é um momento da queda, contado em segunda pessoa, com os números reais da missão
Red Bull Stratos (2012) como pano de fundo:

| Altitude | Momento |
|---|---|
| 38 969 m | A porta da cápsula abre: a Terra inteira embaixo dos seus pés |
| 30 000 m | Os primeiros segundos: ninguém nasce com asas (34 s até a velocidade do som) |
| 20 000 m | O frio: a 18 mil metros o ar chega a −70 °C; os cirros abrem caminho |
| 12 000 → 9 000 m | O corpo vira asa, o sol aparece, 39 km de céu ficam para trás |
| 8 000 m | Companhia: outros atletas também vivem de gravidade |
| 4 000 m | Não é ficção: os números do salto real |
| 1 000 m | O chão ganha cor: escolha onde pousar |
| 500 m | Toda queda começa antes do salto: a lata |
| 0 m | Pés no chão. Por enquanto. |

Fontes dos números: "Red Bull Stratos: The Vital Statistics" (redbull.com) e os recordes homologados pela FAI.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento
npm run build     # checa os tipos e gera dist/
npm run preview   # serve o build
```

`?movimento=reduzido` na URL força o modo de movimento reduzido (o site também respeita `prefers-reduced-motion`).

## Stack

Vite + React 19 + TypeScript, Three.js 0.187 com `@react-three/fiber` 9. As cenas 3D carregam num pacote separado, depois do texto.

## Design system

Tudo segue o **Red Bull Altitude Design System** (pacote separado): tokens, componentes, fichas de movimento (M1 a M14) e layouts.

- `src/styles/tokens.css`, `base.css`, `components.css`, `motion.css`, `layouts.css`: copiados do design system, sem alteração. `tokens.json` é a fonte dos tokens.
- `src/styles/site.css`: só ajustes do site.
- Componente ou comportamento que não existe no design system entra primeiro nele, depois aqui.

## Estrutura

```
src/
  App.tsx                 monta a página: céu, globo, navegação, seções e rodapé
  lib/movimento.ts        estado do salto (velocidade, progresso), movimento reduzido, utilitários
  hooks/useMotorScroll.ts motor de scroll: cor do céu (M1), tipografia que estica (M2), altímetro, HUD, barra de missão
  hooks/useReveal.ts      entradas no scroll (M11)
  components/             Navegacao (barra de missão, menu cápsula M10, trilho e barra de altitude), Contagem (M9), Rodape,
                          Anel3D (M5), CartaoAtleta (M6), Odometro (M8), SeletorEsporte, ListaEventos (M12), Lata3D (M13)
  sections/               as dez seções, do Hero (39 000 m) ao Pouso (0 m)
  three/Estrelas.tsx      M1: estrelas que esticam com a velocidade
  three/globo.ts          M14: globo pontilhado com arcos e mergulho (núcleo em Three.js)
  three/Globo.tsx         M14 no React: camada fixa, mergulho ligado ao scroll do hero, saída
  three/NuvensVento.tsx   M3: cirros com vento do cursor (shader de tela cheia, campo do vento em ping-pong)
  three/Particulas.tsx    M4: partículas com volume: asa de penas em arco, sol em esfera com coroa, 39 com espessura
  three/lata.ts           M13: lata slim de 250 ml em Three.js, com o disco em parábola (renderizador próprio)
  lib/ondaCor.ts          M13: onda de cor do fundo na troca de edição
  data/                   seções, menu e a máscara dos continentes (Natural Earth, domínio público)
```

## Andamento

- [x] Tokens, base e navegação (barra de missão, menu, trilho do altímetro, barra de altitude)
- [x] Hero: contagem de salto, céu com estrelas, globo com mergulho até o horizonte
- [x] 02 Asas: palavra com o vídeo dentro (recorte `<clipPath>` com o texto, contorno fino de luz), toca só com a seção na tela, botão de pausa
- [x] 03 Nuvens: cirros em WebGL que derivam sozinhos, deslocam com o scroll e cedem ao cursor como vento (M3)
- [x] Forma (12 000 → 9 000 m): seção fixada de 320vh; as partículas formam a asa, o sol e o número 39 (M4)
- [x] Atletas (8 000 m): anel 3D de cartões que gira por arrasto, botões, teclado e scroll (M5), com inclinação (M6)
  e cartões em camadas: atleta recortado (rembg) que sai pela borda, esporte gigante ao fundo, nome em dois pesos
- [x] Telemetria (4 000 m): odômetros que rolam ao entrar na tela (M8), com os dados oficiais do Red Bull Stratos
- [x] Eventos (1 000 m, zona sol): filtro por esporte e lista com prévia que segue o cursor (M12), com 8 eventos reais (páginas oficiais da Red Bull, conferidos em 13.12.2026)
- [x] Produto (500 m): lata 3D com as artes oficiais, disco em parábola, setas, seletor de 10 edições e onda de cor (M13)
- [x] Pouso (0 m, zona impacto): palavra mega, inscrição com validação acessível e a linha do chão

O formulário valida o e-mail, mas não envia nem guarda nada (e diz isso na tela): é um conceito. A agenda fica em
`src/data/eventos.ts`; os atletas em `src/data/atletas.ts`; as edições da lata em `src/data/rotulos.ts` (artes em
`public/img/rotulos/`). Atletas: 9 nomes da página oficial de atletas da Red Bull Brasil, com link para o perfil e
fotos em `public/img/atletas/` (miniaturas de 192 px ampliadas 4x com Real-ESRGAN; troque por originais licenciados antes de
qualquer uso público). No anel, a foto toma a cor do cartão e volta à cor natural no cartão da frente e no hover.

## Deploy

Vercel, ligado a este repositório: cada push em `main` publica em produção (https://redbull-altitude.vercel.app); outras branches geram prévias.

## Conteúdo provisório

Cidades dos arcos do globo e links sociais são exemplos: troque pelos dados oficiais. Atletas e eventos vêm das páginas
oficiais da Red Bull (fonte e data de conferência no topo de `src/data/atletas.ts` e `src/data/eventos.ts`); eventos
mudam de status rápido, então confira antes de apresentar.

Vídeo da seção Asas (`public/video/asas.mp4`, capa `asas-capa.jpg`): montagem de produto da página oficial do Red Bull
Energy Drink (redbull.com/br-pt), recomprimida sem som (1280 px, H.264). Material da Red Bull, usado só neste conceito
não oficial; fora dele, precisa de autorização.
