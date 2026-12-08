import { useLayoutEffect, useState, type ReactNode } from 'react';
import { ilSections } from '../content/il';
import { mtlSlug } from '../content/updates';
import type { Language } from '../translations';
import { defaultInputs, evaluateNetworks, HeadLossSurface, horizons, IlBackprop, IlHead, IndependentFlow, ReluSurface } from './IlSimulators';
import { blue, Figure, jade, Legend, lilac, peach, Plot2D, Plot3D, sample } from './mtl/Plots';
import { DescentSimulator } from './mtl/Simulators';
import { quadratic } from './mtl/model';
import './mtl/MtlArticle.css';
import './IlArticle.css';

const pdf = '/articles/il-mlp-fundamentos-publico-v2.pdf';
const referenceData = [
  ['Goodfellow, Bengio & Courville (2016) · Deep Learning', 'https://www.deeplearningbook.org/'],
  ['Caruana (1997) · Multitask Learning', 'https://doi.org/10.1023/A:1007379606734'],
  ['Loshchilov & Hutter (2019) · Decoupled Weight Decay Regularization', 'https://arxiv.org/abs/1711.05101'],
];
const examples = evaluateNetworks(defaultInputs);
const [five, ten, fifteen] = examples;
const colors = [blue, peach, jade];
const price = sample(60, 1, 60, s => 130000 + 4.8 * (s - 1) + 65 * Math.sin((s - 1) * .32) + 24 * Math.sin((s - 1) * 1.8) - Math.max(0, s - 45) * 13);
const updatedMargin = .9 - 2 * .1 * ten.probability * (1 + ten.hidden.reduce((sum, value) => sum + value * value, 0));
const updatedLoss = Math.log1p(Math.exp(updatedMargin));

export default function IlArticle({ language }: { language: Language }) {
  const pt = language === 'pt';
  const locale = pt ? 'pt-BR' : 'en-US';
  const t = (en: string, br: string) => pt ? br : en;
  const [inputs, setInputs] = useState(defaultInputs);
  const controls = { language, inputs, setInputs };
  const fmt = (value: number, digits: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  useLayoutEffect(() => {
    document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
  }, []);

  const priceTitle = t('Synthetic price window', 'Janela sintética de preço');
  const lossTitle = t('Cross-entropy by true class', 'Entropia cruzada por classe verdadeira');
  const gradientTitle = t('Gradients in the three latent spaces', 'Gradientes nos três espaços latentes');
  const oneTitle = t('Gradient descent in one parameter', 'Descida do gradiente em um parâmetro');
  const planeTitle = t('The quadratic and its tangent plane', 'A quadrática e seu plano tangente');
  const stepTitle = t('Before and after one update', 'Antes e depois de uma atualização');
  const graph: Record<string, ReactNode> = {
    window: <Figure title={priceTitle} caption={t('The dashed line marks noon, the last observation used as input.', 'A linha tracejada marca o meio-dia, última observação usada como entrada.')}>
      <Plot2D title={priceTitle} xLabel={t('Time', 'Horário')} yLabel={t('Price (points)', 'Preço (pontos)')} xTicks={[1, 15, 30, 45, 60, 63]} xNames={['11:01', '11:15', '11:30', '11:45', '12:00', '']} yTicks={[129950, 130050, 130150, 130250, 130350]} series={[{ points: price, color: blue }]} locale={locale} reference={{ axis: 'x', value: 60 }} />
    </Figure>,
    encoder: <ReluSurface {...controls} />,
    heads: <>
      <IlHead {...controls} />
      <div className="mtl-table-scroll"><table className="mtl-table">
        <caption>{t('Outputs from the worked example', 'Saídas do exemplo do manuscrito')}</caption>
        <thead><tr>{[t('Horizon', 'Horizonte'), 'aₖ,₀', 'aₖ,₁', t('P(up)', 'P(alta)'), t('Target', 'Alvo'), 'ℒₖ'].map(label => <th key={label} scope="col">{label}</th>)}</tr></thead>
        <tbody>{examples.map((result, i) => <tr key={horizons[i]}>
          <th scope="row">{horizons[i]} min</th><td>{fmt(result.logits[0], 2)}</td><td>{fmt(result.logits[1], 2)}</td>
          <td>{fmt(result.probability, 5)}</td><td>{result.target}</td><td>{fmt(result.loss, 6)}</td>
        </tr>)}</tbody>
      </table></div>
    </>,
    loss: <Figure title={lossTitle} caption={t('The three dots represent the three horizons for the noon example. The point near p = 0.71 belongs to the 10-minute network.', 'Os três pontos mostram os horizontes do exemplo das 12h00. O ponto perto de p = 0,71 pertence à rede de 10 minutos.')}>
      <Plot2D title={lossTitle} xLabel={t('Probability of an increase', 'Probabilidade de alta')} yLabel={t('Cross-entropy', 'Entropia cruzada')} xTicks={[0, .25, .5, .75, 1]} yTicks={[0, 1, 2, 3, 4]} locale={locale}
        series={[
          { points: sample(140, Math.exp(-4), 1, x => -Math.log(x)), color: jade },
          { points: sample(140, 0, 1 - Math.exp(-4), x => -Math.log(1 - x)), color: peach },
          { points: [[five.probability, five.loss]], color: jade, kind: 'dots' },
          { points: [[ten.probability, ten.loss], [fifteen.probability, fifteen.loss]], color: peach, kind: 'dots' },
        ]} />
      <Legend entries={[[jade, 'y = 1'], [peach, 'y = 0']]} />
    </Figure>,
    backpropagation: <>
      <Figure title={gradientTitle} caption={t('Each color belongs to a separate encoder. The three bars of one color are the components of that encoder’s local gradient.', 'Cada cor corresponde a um encoder separado. As três barras de uma cor são as componentes do gradiente local daquele encoder.')}>
        <Plot2D title={gradientTitle} xLabel={t('Hidden coordinate', 'Coordenada oculta')} yLabel={t('Local gradient', 'Gradiente local')} xTicks={[0, 1, 2, 3, 4]} xNames={['', 'H₁', 'H₂', 'H₃', '']} yTicks={[-.8, -.4, 0, .4, .8]} locale={locale}
          series={examples.map((example, i) => ({ points: example.gradient.map((value, axis) => [axis + 1, value]), kind: 'bars', color: colors[i] }))} />
        <Legend entries={horizons.map((horizon, i) => [colors[i], horizon + ' min'])} />
      </Figure>
      <IlBackprop {...controls} />
    </>,
    descent: <>
      <Figure title={oneTitle} caption={t('The dots follow uⱼ₊₁ = 0.6uⱼ. The straight line is the tangent at the starting point u₀ = 2.', 'Os pontos seguem uⱼ₊₁ = 0,6uⱼ. A reta é a tangente no ponto inicial u₀ = 2.')}>
        <Plot2D title={oneTitle} xLabel="u" yLabel="J(u)" xTicks={[-2, -1, 0, 1, 2, 2.4]} yTicks={[0, 1, 2, 3]} locale={locale} series={[
          { points: sample(100, -2, 2.4, x => x * x / 2), color: blue },
          { points: [[1.1, .2], [2.4, 2.8]], color: lilac },
          { points: Array.from({ length: 6 }, (_, i) => { const u = 2 * .6 ** i; return [u, u * u / 2]; }), color: peach, kind: 'dots' },
        ]} />
      </Figure>
      <DescentSimulator language={language} initialV={1.7} />
      <Figure title={planeTitle} caption={t('The blue mesh is J, the peach plane touches J at (1, 0.5, 0.75), and the lilac line traces the linearized step.', 'A malha azul é J, o plano laranja toca J em (1 · 0,5 · 0,75) e o segmento lilás acompanha o passo linearizado.')}>
        <Plot3D title={planeTitle} language={language} bounds={[[-1.5, -1.5, -1], [1.5, 1.5, 3.5]]} axes={['u', 'v', 'J(u,v)']} surfaces={[
          { x: [-1.5, 1.5], y: [-1.5, 1.5], color: blue, fn: quadratic, meshOnly: true },
          { x: [.2, 1.5], y: [-.3, 1.2], color: peach, fn: (u, v) => u + v - .75 },
        ]} lines={[{ points: [[1, .5, .75], [.65, .15, .05]], color: lilac }]} />
      </Figure>
    </>,
    'head-loss': <>
      <Figure title={stepTitle} caption={t('The 10-minute head’s loss falls from 1.241154 to 1.108568 after a step updating its weights and biases.', 'A perda da cabeça de 10 minutos cai de 1,241154 para 1,108568 após um passo de atualização dos pesos e vieses.')}>
        <Plot2D title={stepTitle} xLabel={t('Gradient step', 'Passo de gradiente')} yLabel={t('Cross-entropy', 'Entropia cruzada')} xTicks={[0, 1, 2, 3]} xNames={['', t('Before', 'Antes'), t('After', 'Depois'), '']} yTicks={[0, .375, .75, 1.125, 1.5]} locale={locale} series={[{ points: [[1, ten.loss], [2, updatedLoss]], color: blue, kind: 'bars' }]} />
      </Figure>
      <HeadLossSurface language={language} />
    </>,
  };

  return <div className="mtl-article">
    <div className="mtl-byline"><strong>Andrey Souza</strong><span>·</span><span>{t('Computer Engineering, FURG', 'Engenharia de Computação, FURG')}</span></div>
    <div className="mtl-actions"><a href={pdf} download>{t('Download the original article (PDF, PT)', 'Baixar o artigo original (PDF, PT)')}</a></div>
    <IndependentFlow {...controls} />
    <nav className="mtl-contents" aria-label={t('On this page', 'Nesta página')}>
      <h2>{t('On this page', 'Nesta página')}</h2><ol>{ilSections.map(section => <li key={section.id}><a href={'#' + section.id}>{section.title[language]}</a></li>)}</ol>
    </nav>
    {ilSections.map(section => <section className="mtl-section" id={section.id} key={section.id}>
      <h2>{section.title[language]}</h2>
      {section.paragraphs.map(paragraph => <p key={paragraph.en}>{paragraph[language]}</p>)}
      <div className="mtl-equations">{section.equations.map(equation => <div key={equation}>{equation}</div>)}</div>
      {graph[section.id]}
    </section>)}
    <section className="mtl-section" id="references">
      <h2>{t('References and further reading', 'Referências e leitura complementar')}</h2>
      <ul className="mtl-references">{referenceData.map(([label, href]) => <li key={href}><a href={href}>{label}</a></li>)}</ul>
      <p>{t('Continue with the shared-GRU example.', 'Continue com o exemplo da GRU compartilhada.')} <a href={'/updates/' + mtlSlug}>{t('Mathematical foundations of multitask learning', 'Fundamentos matemáticos do aprendizado multitarefa')}</a></p>
    </section>
  </div>;
}
