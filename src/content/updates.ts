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
];
