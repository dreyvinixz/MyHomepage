export const ilSlug = 'independent-learning-financial-time-series';
export const mtlSlug = 'multitask-learning-financial-time-series';

export type UpdateCategory = 'article' | 'youtube' | 'instagram' | 'linkedin';
export type LocalizedText = { en: string; pt: string };
export type Update = {
  slug: string;
  date: string; // YYYY-MM-DD
  category: UpdateCategory;
  title: LocalizedText;
  summary: LocalizedText;
  /** External URL for a social post or video. Omit for an article on this site. */
  url?: string;
  /** Paragraphs for articles hosted on this site. */
  body?: { en: string[]; pt: string[] };
};

// Entries with the same date are shown in this order.
export const updates: Update[] = [
  {
    slug: mtlSlug,
    date: '2026-12-07',
    category: 'article',
    title: {
      en: 'Mathematical foundations of multitask learning in financial time series',
      pt: 'Fundamentos matemáticos do aprendizado multitarefa em séries financeiras',
    },
    summary: {
      en: 'Follow one synthetic price window through a shared GRU, three prediction horizons, adaptive loss weighting, and gradient updates. Explore the equations with 2D and interactive 3D figures.',
      pt: 'Veja como uma GRU compartilhada transforma uma janela de preços sintéticos em previsões para três horizontes e como as perdas ponderadas orientam a atualização dos parâmetros. Explore as equações com figuras 2D e 3D interativas.',
    },
  },
  {
    slug: ilSlug,
    date: '2026-12-07',
    category: 'article',
    title: {
      en: 'Mathematical foundations of independent learning in financial time series',
      pt: 'Fundamentos matemáticos do aprendizado independente em séries financeiras',
    },
    summary: {
      en: 'Explore how three independent MLPs turn the same price window into predictions at 5, 10, and 15 minutes. Change the inputs and follow ReLU, cross-entropy, and gradient updates in 2D and interactive 3D.',
      pt: 'Explore como três MLPs independentes transformam a mesma janela de preços em previsões de 5, 10 e 15 minutos. Mude as entradas e acompanhe a ReLU, a entropia cruzada e as atualizações por gradiente em gráficos 2D e 3D interativos.',
    },
  },
];
