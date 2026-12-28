// bars: fração da altura útil quando a thumb tem tarja preta (letterbox)
// external: vídeo com incorporação desativada no YouTube, abre em nova aba
export const REEL_ID = 'GsFIyAq4ZIk';
export const works = [
  { id: 'y3XEVkKzI04', title: 'Aniversário Giassi', kind: 'Campanha 2025' },
  { id: 'PvBlgBCwLbo', title: 'Festa da Tainha', kind: 'Balneário Rincão, 2025' },
  { id: '81THpYkv9vM', title: 'Ouro Negro 20 anos', kind: 'Institucional' },
  { id: 'YIsyVpQsytQ', title: 'Unesc Virtual', kind: 'Campanha' },
  { id: 'Xh795p1qVzI', title: 'NSC Criciúma 100 anos', kind: 'Episódio 1, Criciúma E.C.' },
  { id: 'veaC1Wgfsfo', title: 'Combo Atacadista', kind: 'Institucional 2025' },
  { id: 'v1-Pse8UFZw', title: 'Ema Sistemas', kind: 'Institucional 2024' },
  { id: 'Xi-UYvS84RU', title: 'Parco Savello', kind: 'Fontana' },
  { id: 'IBCxWcZKsV8', title: 'YED Sand', kind: 'Primavera/Verão', bars: 0.93 },
  { id: 'Pfdm_DvwNJw', title: 'Hospital São João Batista', kind: 'Unimed', external: true },
  { id: 'rKBEeAMYZpU', title: 'Superação', kind: 'É o que faz Criciúma ser Criciúma' },
  { id: '557JQerbWms', title: 'Novembro Azul', kind: 'Prefeitura de Criciúma, 2025' },
  { id: 'PnR_l5aBuzc', title: 'Aurea 60 anos', kind: 'Institucional' },
  { id: 'lKkhtgTzo0I', title: 'Câmara de Vereadores', kind: 'Criciúma, 2025' },
  { id: 'Wctqpzbm1zA', title: 'Convenção Anjo Tintas', kind: 'Evento 2023' },
  { id: '1m0C4L-8Mw0', title: 'Betha Sistemas', kind: 'Gestão pública digital', bars: 0.75 },
  { id: 'by_ZX2VhpPY', title: 'Centro de Especialidades', kind: 'Saúde São José, 2023', external: true },
  { id: 'IZm0cDuXbiA', title: 'Amin Governador', kind: 'Campanha 2022' },
];
// Cada tijolo tem a proporção do próprio vídeo: nada de rosto ou texto cortado.
// Fiadas alternam a quantidade de tijolos para as juntas não se alinharem, como num muro.
export const aspect = w => 16 / 9 / (w.bars || 1);
export const REEL_ASPECT = 1280 / 538;
export const rows = { wide: [3, 2, 3, 2, 3, 3], small: [1, 2] }; // small se repete até acabar
