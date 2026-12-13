/* Rótulos oficiais fornecidos pelo autor do projeto (as artes ficam em public/img/rotulos). Nada é redesenhado.
   tipo: planificado (dá a volta inteira) | frontal (só o arco da frente). cores: fundo da seção (onda de cor). */
export type CoresEdicao = { base: string; fundoTopo: string; fundoBase: string; podio: string; acento: string };
export type Rotulo = { nome: string; sabor: string; tipo: 'planificado' | 'frontal'; arco: number; frente: number; src: string; cores: CoresEdicao };

export const ROTULOS: Record<string, Rotulo> = {
  "summer-morango": {
    "nome": "Summer Edition",
    "sabor": "Morango e Pêssego",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.66,
    "src": "/img/rotulos/summer-morango.jpg",
    "cores": {
      "base": "#F88818",
      "fundoTopo": "#F7A33A",
      "fundoBase": "#9A4508",
      "podio": "#E8780F",
      "acento": "#FFE2A8"
    }
  },
  "winter-cereja": {
    "nome": "Winter Edition",
    "sabor": "Cereja e Frutas Silvestres",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.66,
    "src": "/img/rotulos/winter-cereja.jpg",
    "cores": {
      "base": "#0888C8",
      "fundoTopo": "#3AA9E0",
      "fundoBase": "#04466B",
      "podio": "#0A74AD",
      "acento": "#CFEFFF"
    }
  },
  "energy-drink-classico": {
    "nome": "Energy Drink",
    "sabor": "O original",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.33,
    "src": "/img/rotulos/energy-drink-classico.jpg",
    "cores": {
      "base": "#1B3A8C",
      "fundoTopo": "#2A4FA8",
      "fundoBase": "#08143A",
      "podio": "#C9D1DC",
      "acento": "#FFCC00"
    }
  },
  "zero": {
    "nome": "Zero",
    "sabor": "Sem açúcar",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.31,
    "src": "/img/rotulos/zero.jpg",
    "cores": {
      "base": "#9CC6EA",
      "fundoTopo": "#BBDAF3",
      "fundoBase": "#3F6C94",
      "podio": "#E3EAF1",
      "acento": "#FFFFFF"
    }
  },
  "tropical": {
    "nome": "Tropical Edition",
    "sabor": "Frutas Tropicais",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.51,
    "src": "/img/rotulos/tropical.jpg",
    "cores": {
      "base": "#F6C51B",
      "fundoTopo": "#FFD84A",
      "fundoBase": "#8E6A00",
      "podio": "#EDB80F",
      "acento": "#FFF4C2"
    }
  },
  "maca-sugarfree": {
    "nome": "Maçã Edition",
    "sabor": "Sugarfree",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.51,
    "src": "/img/rotulos/maca-sugarfree.jpg",
    "cores": {
      "base": "#F28C3B",
      "fundoTopo": "#F7B23B",
      "fundoBase": "#9E3518",
      "podio": "#E9663A",
      "acento": "#FFE0B0"
    }
  },
  "melancia": {
    "nome": "Melancia Edition",
    "sabor": "Melancia",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.6,
    "src": "/img/rotulos/melancia.jpg",
    "cores": {
      "base": "#E2463C",
      "fundoTopo": "#EE6A5E",
      "fundoBase": "#7E1A15",
      "podio": "#D23A31",
      "acento": "#FFD0C8"
    }
  },
  "pomelo-sugarfree": {
    "nome": "Pomelo Edition",
    "sabor": "Sugarfree",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.51,
    "src": "/img/rotulos/pomelo-sugarfree.jpg",
    "cores": {
      "base": "#9C7FD1",
      "fundoTopo": "#B79CE3",
      "fundoBase": "#432A78",
      "podio": "#8B6CC4",
      "acento": "#EDE2FF"
    }
  },
  "summer-nectarina": {
    "nome": "Summer Edition",
    "sabor": "Tropical Fruits",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.51,
    "src": "/img/rotulos/summer-nectarina.jpg",
    "cores": {
      "base": "#E8559A",
      "fundoTopo": "#F27DB4",
      "fundoBase": "#7E1B4B",
      "podio": "#DC468C",
      "acento": "#FFD6EA"
    }
  },
  "winter-pistache": {
    "nome": "Winter Edition",
    "sabor": "Pistácio e Frutos Vermelhos",
    "tipo": "planificado",
    "arco": 1.0,
    "frente": 0.51,
    "src": "/img/rotulos/winter-pistache.jpg",
    "cores": {
      "base": "#B5CC55",
      "fundoTopo": "#CADF7A",
      "fundoBase": "#526719",
      "podio": "#A8C046",
      "acento": "#F6FFD6"
    }
  }
};
