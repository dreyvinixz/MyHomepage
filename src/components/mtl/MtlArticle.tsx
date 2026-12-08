import type { ReactNode } from 'react';
import type { Language } from '../../translations';
import { mtlPdf, mtlSections, references } from '../../content/mtl';
import { blue, jade, peach, lilac, sample, Figure, Legend, Plot2D, Plot3D } from './Plots';
import './MtlArticle.css';

const horizons = [5, 10, 15];
const colors = [blue, peach, jade];
const logits = [[-.8, 1.4], [.1, 1], [1.1, -.2]];
const p = logits.map(([a, b]) => 1 / (1 + Math.exp(a - b)));
const targets = [1, 0, 0];
const loss = p.map((value, i) => -Math.log(targets[i] ? value : 1 - value));
const first = [.8, .85, .9];
const second = [.64, .808, .675];
const ratio = second.map((value, i) => value / first[i]);
const exponentials = ratio.map(value => Math.exp(value / 2));
const weights = exponentials.map(value => value / exponentials.reduce((a, b) => a + b));
const gradient = [[-3 * (1 - p[0]), -(1 - p[0]), 2 * (1 - p[0])], [p[1], p[1], -p[1]], [-2 * p[2], 0, p[2]]];
const combined = gradient[0].map((_, i) => gradient.reduce((sum, g, j) => sum + g[i] * weights[j], 0));
const price = sample(60, 1, 60, s => 130000 + 4.8 * (s - 1) + 65 * Math.sin((s - 1) * .32) + 24 * Math.sin((s - 1) * 1.8) - Math.max(0, s - 45) * 13);
const quadratic = (u: number, v: number) => (u * u + 2 * v * v) / 2;
const trajectory = Array.from({ length: 10 }, (_, i): [number, number, number] => {
  const u = 1.9 * .65 ** i;
  const v = -1.7 * .30 ** i;
  return [u, v, quadratic(u, v)];
});
const cubePositions = Array.from({ length: 24 }, (_, i): [number, number, number] => [Math.floor(i / 6), Math.floor(i / 2) % 3, i % 2]);

function Table({ headers, rows, caption }: { headers: ReactNode[]; rows: ReactNode[][]; caption: string }) {
  return <div className="mtl-table-scroll"><table className="mtl-table">
    <caption>{caption}</caption>
    <thead><tr>{headers.map((header, i) => <th key={i} scope="col">{header}</th>)}</tr></thead>
    <tbody>{rows.map(([label, ...values], i) => <tr key={i}><th scope="row">{label}</th>{values.map((value, j) => <td key={j}>{value}</td>)}</tr>)}</tbody>
  </table></div>;
}

function Flow({ pt }: { pt: boolean }) {
  return <Figure title={pt ? 'Da janela à perda multitarefa' : 'From the window to the multitask loss'}
    caption={pt ? 'As três cabeças usam o mesmo estado final da GRU. Durante o treinamento, os gradientes das três perdas retornam ao encoder por BPTT.'
      : 'All three heads use the same final GRU state. During training, BPTT sends gradients from all three losses back through the encoder.'}>
    <div className="mtl-flow">
      <div className="mtl-node">{pt ? 'Janela causal' : 'Causal window'} <b>X ∈ ℝ⁶⁰ˣ⁵</b></div>
      <span aria-hidden="true">↓</span>
      <div className="mtl-node">{pt ? 'GRU compartilhada' : 'Shared GRU'} <b>H = h₆₀</b></div>
      <div className="mtl-branches">{horizons.map((k, i) => <div key={k}>
        <span aria-hidden="true">↓</span>
        <div className="mtl-node" style={{ borderColor: colors[i] }}>{pt ? 'Cabeça' : 'Head'} <b>{k} min</b></div>
        <span aria-hidden="true">↓</span>
        <div className="mtl-node">{pt ? 'Perda' : 'Loss'} <b>{['ℒ₅', 'ℒ₁₀', 'ℒ₁₅'][i]}</b></div>
        <span aria-hidden="true">↓</span>
      </div>)}</div>
      <div className="mtl-node mtl-objective">{pt ? 'Média ponderada' : 'Weighted mean'} <b>∑ₖ αₖℒₖ</b></div>
    </div>
  </Figure>;
}

function figures(language: Language): Record<string, ReactNode> {
  const pt = language === 'pt';
  const t = (en: string, br: string) => pt ? br : en;
  const locale = pt ? 'pt-BR' : 'en-US';
  const fmt = (value: number, digits: number) => new Intl.NumberFormat(locale, { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
  const causalTitle = t('Synthetic price window', 'Janela sintética de preço');
  const stateTitle = t('Hidden-state trajectory', 'Trajetória do estado oculto');
  const lossTitle = t('Loss for each true class', 'Perda para cada classe verdadeira');
  const surfaceTitle = t('Weight of the 10-minute task', 'Peso da tarefa de 10 minutos');
  const gradientTitle = t('Gradients in the shared state', 'Gradientes no estado compartilhado');
  const descentTitle = t('Gradient descent in one parameter', 'Descida do gradiente em um parâmetro');
  const bowlTitle = t('Gradient descent in two parameters', 'Descida do gradiente em dois parâmetros');
  const tangentTitle = t('The surface and its tangent plane', 'A superfície e seu plano tangente');
  const updateTitle = t('One update to the 10-minute head', 'Uma atualização na cabeça de 10 minutos');
  const tensorTitle = t('The probability tensor', 'O tensor de probabilidades');
  const seriesLabels: [string, string][] = horizons.map((k, i) => [colors[i], k + ' min']);
  return {
    window: <>
      <Figure title={causalTitle} caption={t('The dashed line is the noon decision cutoff. The input ends at that point.', 'A linha tracejada marca o instante de decisão ao meio-dia. A entrada termina nesse ponto.')}>
        <Plot2D title={causalTitle} xLabel={t('Time', 'Horário')} yLabel={t('Price (points)', 'Preço (pontos)')} xTicks={[1, 15, 30, 45, 60, 63]} xNames={['11:01', '11:15', '11:30', '11:45', '12:00', '']} yTicks={[129950, 130050, 130150, 130250, 130350]} series={[{ points: price, color: blue }]} locale={locale} reference={{ axis: 'x', value: 60 }} />
      </Figure>
      <Table caption={t('Illustrative features before normalization', 'Atributos ilustrativos antes da normalização')} headers={[t('Time', 'Horário'), t('Return', 'Retorno'), t('Log volume', 'Log volume'), t('Volatility', 'Volatilidade'), t('Body', 'Corpo'), t('Mask', 'Máscara')]}
        rows={[
          ['11:01', fmt(.0002, 4), fmt(8.42, 2), fmt(.0021, 4), fmt(.0001, 4), 1],
          ['11:02', fmt(.0004, 4), fmt(8.51, 2), fmt(.0023, 4), fmt(.0003, 4), 1],
          ['12:00', fmt(.0003, 4), fmt(9.45, 2), fmt(.0027, 4), fmt(.0002, 4), 1],
        ]} />
    </>,
    encoder: <>
      <Figure title={t('The GRU unrolled in time', 'A GRU desenrolada no tempo')} caption={t('Each step takes a new xₛ and passes hₛ forward using the same parameters.', 'Cada passo recebe um novo xₛ e transmite hₛ usando os mesmos parâmetros.')}>
        <div className="mtl-recurrence" aria-label={t('From h₀ through GRU steps 1, 2, and 60 to H', 'De h₀ pelos passos 1, 2 e 60 da GRU até H')}>
          <span>h₀</span><span aria-hidden="true">→</span><div className="mtl-node">x₁ → GRU <b>11:01</b></div><span aria-hidden="true">→</span><div className="mtl-node">x₂ → GRU <b>11:02</b></div><span aria-hidden="true">→ ⋯ →</span><div className="mtl-node">x₆₀ → GRU <b>12:00</b></div><span aria-hidden="true">→</span><span>H</span>
        </div>
      </Figure>
      <Figure title={stateTitle} caption={t('The line connects selected hypothetical states. The green end point is H = (0.50, 0.10, −0.30).', 'A linha conecta estados hipotéticos selecionados. O ponto final em verde é H = (0,50, 0,10, −0,30).')}>
        <Plot3D language={language} title={stateTitle} bounds={[[-.1, -.35, -.5], [.75, .4, .35]]} axes={['H₁', 'H₂', 'H₃']} lines={[
          { color: blue, points: [[0, 0, 0], [.12, -.08, .05], [.21, -.15, .09], [.28, -.1, .14], [.42, .18, -.21], [.46, -.16, -.34], [.6, -.2, -.4], [.5, .1, -.3]], labels: { 0: 'h₀', 6: 'h₅₉' } },
          { color: jade, points: [[.5, .1, -.3]], labels: { 0: 'h₆₀' } },
        ]} />
      </Figure>
    </>,
    heads: <>
      <Figure title={t('Inside the 5-minute head', 'Dentro da cabeça de 5 minutos')} caption={t('Each row of V₅ multiplies the same three hidden coordinates. Softmax turns the two logits into probabilities.', 'Cada linha de V₅ multiplica as mesmas três coordenadas ocultas. O softmax converte os dois logits em probabilidades.')}>
        <div className="mtl-flow">
          <div className="mtl-node"><b>H = ({fmt(.5, 2)}, {fmt(.1, 2)}, {fmt(-.3, 2)})ᵀ</b></div>
          <span aria-hidden="true">↓</span>
          <div className="mtl-recurrence">
            <div className="mtl-node">{t('Class 0 weights', 'Pesos da classe 0')} <b>(−1, 0, 1)</b><span>a₅,₀ = {fmt(-.8, 2)}</span></div>
            <div className="mtl-node">{t('Class 1 weights', 'Pesos da classe 1')} <b>(2, 1, −1)</b><span>a₅,₁ = {fmt(1.4, 2)}</span></div>
          </div>
          <span aria-hidden="true">↓</span>
          <div className="mtl-node">Softmax <b>p₅ = {fmt(p[0] * 100, 2)}%</b></div>
        </div>
      </Figure>
      <Table caption={t('Outputs from the three classification heads', 'Saídas das três cabeças classificatórias')} headers={[t('Horizon', 'Horizonte'), 'aₖ,₀', 'aₖ,₁', t('P(up)', 'P(alta)'), t('P(class 0)', 'P(classe 0)'), t('True class', 'Classe real'), t('Predicted class', 'Classe prevista'), 'ℒₖ']}
      rows={horizons.map((k, i) => [k + ' min', ...logits[i].map(value => fmt(value, 2)), fmt(p[i], 5), fmt(1 - p[i], 5), targets[i], Number(p[i] >= .5), fmt(loss[i], 6)])} />
    </>,
    loss: <Figure title={lossTitle} caption={t('The point at p ≈ 0.71 is the 10-minute prediction. It has the largest loss of the three because the true class is 0.', 'O ponto em p ≈ 0,71 é a previsão de 10 minutos. Ele tem a maior perda das três porque a classe verdadeira é 0.')}>
      <Plot2D title={lossTitle} xLabel={t('Probability of an increase', 'Probabilidade de alta')} yLabel={t('Cross-entropy', 'Entropia cruzada')} xTicks={[0, .25, .5, .75, 1]} yTicks={[0, 1, 2, 3, 4]} locale={locale} series={[
        { points: sample(140, Math.exp(-4), 1, x => -Math.log(x)), color: jade },
        { points: sample(140, 0, 1 - Math.exp(-4), x => -Math.log(1 - x)), color: peach },
        { points: [[p[0], loss[0]]], color: jade, kind: 'dots' },
        { points: [[p[1], loss[1]], [p[2], loss[2]]], color: peach, kind: 'dots' },
      ]} />
      <Legend entries={[[jade, 'y = 1'], [peach, 'y = 0']]} />
    </Figure>,
    dwa: <>
      <Table caption={t('Training loss history and epoch-three weights', 'Histórico de perdas e pesos da terceira época')} headers={[t('Quantity', 'Grandeza'), ...horizons.map(k => k + ' min')]}
        rows={[
          [t('Epoch 1', 'Época 1'), ...first.map(value => fmt(value, 3))],
          [t('Epoch 2', 'Época 2'), ...second.map(value => fmt(value, 3))],
          ['qₖ', ...ratio.map(value => fmt(value, 5))],
          ['αₖ', ...weights.map(value => fmt(value, 5))],
        ]} />
      <Figure title={t('Training loss across epochs', 'Perda de treinamento por época')} caption={t('The 10-minute task has the smallest relative decrease.', 'A tarefa de 10 minutos tem a menor queda relativa.')}>
        <Plot2D title={t('Training loss across epochs', 'Perda de treinamento por época')} xLabel={t('Epoch', 'Época')} yLabel={t('Mean loss', 'Perda média')} xTicks={[.8, 1, 2, 2.2]} xNames={['', '1', '2', '']} yTicks={[.6, .7, .8, .9, 1]} locale={locale}
          series={horizons.flatMap((_, i) => {
            const points: [number, number][] = [[1, first[i]], [2, second[i]]];
            return [{ color: colors[i], points }, { color: colors[i], points, kind: 'dots' }];
          })} />
        <Legend entries={seriesLabels} />
      </Figure>
      <Figure title={t('DWA weights at epoch three', 'Pesos DWA na terceira época')} caption={t('The dashed line marks the uniform weight of one third.', 'A linha tracejada marca o peso uniforme de um terço.')}>
        <Plot2D title={t('DWA weights at epoch three', 'Pesos DWA na terceira época')} xLabel={t('Horizon', 'Horizonte')} yLabel={t('Weight', 'Peso')} xTicks={[0, 1, 2, 3, 4]} xNames={['', '5 min', '10 min', '15 min', '']} yTicks={[0, .1, .2, .3, .4]} locale={locale} reference={{ axis: 'y', value: 1 / 3 }}
          series={[{ color: blue, points: weights.map((value, i) => [i + 1, value]), kind: 'bars' }]} />
      </Figure>
      <Figure title={surfaceTitle} caption={t('q₁₅ = 0.75 and T = 2. The highlighted point is the worked example (q₅ = 0.80, q₁₀ ≈ 0.951, α₁₀ ≈ 0.353).', 'q₁₅ = 0,75 e T = 2. O ponto em destaque é o exemplo numérico (q₅ = 0,80, q₁₀ ≈ 0,951, α₁₀ ≈ 0,353).')}>
        <Plot3D language={language} title={surfaceTitle} initialView={[105, 38]} bounds={[[0, 0, .2], [1.6, 1.6, .5]]} axes={['q₅', 'q₁₀', 'α₁₀']}
          surfaces={[{ x: [0, 1.6], y: [0, 1.6], color: blue, fn: (x, y) => Math.exp(y / 2) / (Math.exp(x / 2) + Math.exp(y / 2) + Math.exp(.75 / 2)) }]}
          lines={[{ points: [[ratio[0], ratio[1], weights[1]]], color: peach, labels: { 0: 'α₁₀' } }]} />
      </Figure>
    </>,
    backpropagation: <>
      <Figure title={gradientTitle} caption={t('The lilac bars sum the three gradients using the DWA weights. Opposite signs along H₁ partially cancel.', 'As barras lilás somam os três gradientes usando os pesos DWA. Sinais opostos em H₁ se compensam parcialmente.')}>
      <Plot2D title={gradientTitle} xLabel={t('Hidden coordinate', 'Coordenada oculta')} yLabel={t('Gradient', 'Gradiente')} xTicks={[0, 1, 2, 3, 4]} xNames={['', 'H₁', 'H₂', 'H₃', '']} yTicks={[-.8, -.4, 0, .4, .8]} locale={locale}
        series={[...gradient, combined].map((values, i) => ({ points: values.map((value, j) => [j + 1, value]), kind: 'bars', color: [...colors, lilac][i] }))} />
        <Legend entries={[...seriesLabels, [lilac, 'DWA']]} />
      </Figure>
      <Figure title={t('How the encoder receives gradients', 'Como o encoder recebe gradientes')} caption={t('The individual head gradients add at H before BPTT carries the signal across the recurrent steps.', 'Os gradientes das cabeças se somam em H antes de a BPTT propagar o sinal pelos passos recorrentes.')}>
        <div className="mtl-flow">
          <div className="mtl-node">{t('Shared GRU parameters', 'Parâmetros da GRU compartilhada')} <b>∇θℒ</b></div>
          <span aria-hidden="true">↑</span>
          <div className="mtl-node">BPTT <b>g₆₀ = ∑ₖ αₖgₖ</b></div>
          <div className="mtl-branches">{horizons.map((k, i) => <div key={k}>
            <span aria-hidden="true">↑</span>
            <div className="mtl-node" style={{ borderColor: colors[i] }}>{k} min <b>{['α₅g₅', 'α₁₀g₁₀', 'α₁₅g₁₅'][i]}</b></div>
          </div>)}</div>
        </div>
      </Figure>
    </>,
    descent: <>
      <Figure title={descentTitle} caption={t('The dots follow uⱼ₊₁ = 0.6uⱼ, starting at u₀ = 2. The straight line is the tangent at u₀.', 'Os pontos seguem uⱼ₊₁ = 0,6uⱼ a partir de u₀ = 2. A reta é a tangente em u₀.')}>
        <Plot2D title={descentTitle} xLabel="u" yLabel="J(u)" xTicks={[-2, -1, 0, 1, 2, 2.4]} yTicks={[0, 1, 2, 3]} locale={locale} series={[
          { points: sample(100, -2, 2.4, x => x * x / 2), color: blue },
          { points: [[1.1, .2], [2.4, 2.8]], color: lilac },
          { points: Array.from({ length: 6 }, (_, i) => { const u = 2 * .6 ** i; return [u, u * u / 2]; }), color: peach, kind: 'dots' },
        ]} />
      </Figure>
      <Figure title={bowlTitle} caption={t('The calculated path starts at (1.9, −1.7) and approaches the minimum (0, 0).', 'A trajetória calculada começa em (1,9, −1,7) e se aproxima do mínimo (0, 0).')}>
        <Plot3D language={language} title={bowlTitle} bounds={[[-2, -2, 0], [2, 2, 6]]} axes={['u', 'v', 'J(u,v)']} surfaces={[{ x: [-2, 2], y: [-2, 2], color: blue, fn: quadratic }]}
          lines={[{ points: trajectory, color: peach, labels: { 0: 'u₀,v₀' } }, { points: [[0, 0, 0]], color: jade, labels: { 0: 'min' } }]} />
      </Figure>
      <Figure title={tangentTitle} caption={t('The blue mesh is J. The peach plane meets it at (1, 0.5, 0.75). The lilac segment follows the linearized descent step.', 'A malha azul é J. O plano laranja toca a função em (1, 0,5, 0,75). O segmento lilás acompanha o passo de descida linearizado.')}>
        <Plot3D language={language} title={tangentTitle} bounds={[[-1.5, -1.5, -1], [1.5, 1.5, 3.5]]} axes={['u', 'v', 'J(u,v)']} surfaces={[
          { x: [-1.5, 1.5], y: [-1.5, 1.5], color: blue, fn: quadratic, meshOnly: true },
          { x: [.2, 1.5], y: [-.3, 1.2], color: peach, fn: (u, v) => u + v - .75 },
        ]} lines={[{ points: [[1, .5, .75], [.65, .15, .05]], color: lilac }]} />
      </Figure>
      <Figure title={updateTitle} caption={t('The loss for the same example falls from 1.241154 to 1.193442 with the encoder frozen.', 'Com o encoder congelado, a perda para o mesmo exemplo cai de 1,241154 para 1,193442.')}>
        <Plot2D title={updateTitle} xLabel={t('Gradient step', 'Passo de gradiente')} yLabel={t('Cross-entropy', 'Entropia cruzada')} xTicks={[0, 1, 2, 3]} xNames={['', t('Before', 'Antes'), t('After', 'Depois'), '']} yTicks={[0, .35, .7, 1.05, 1.4]} locale={locale}
          series={[{ points: [[1, loss[1]], [2, 1.193442]], color: blue, kind: 'bars' }]} />
      </Figure>
    </>,
    evaluation: <Figure title={tensorTitle} caption={t('The 24 cubes locate four samples × three tasks × two classes. Each cube is a position in the tensor.', 'Os 24 cubos localizam quatro amostras × três tarefas × duas classes. Cada cubo é uma posição no tensor.')}>
      <Plot3D language={language} title={tensorTitle} bounds={[[0, 0, 0], [4, 3, 2]]} axes={[t('Samples (4)', 'Amostras (4)'), t('Tasks (3)', 'Tarefas (3)'), t('Classes (2)', 'Classes (2)')]} cubes={cubePositions} />
    </Figure>,
  };
}

export default function MtlArticle({ language }: { language: Language }) {
  const pt = language === 'pt';
  const artwork = figures(language);
  return <div className="mtl-article">
    <div className="mtl-byline"><strong>Andrey Souza</strong><span>·</span><span>{pt ? 'Engenharia de Computação, FURG' : 'Computer Engineering, FURG'}</span></div>
    <div className="mtl-actions"><a href={mtlPdf} download>{pt ? 'Baixar o artigo original (PDF, PT)' : 'Download the original article (PDF, PT)'}</a></div>
    <Flow pt={pt} />
    <nav className="mtl-contents" aria-label={pt ? 'Nesta página' : 'On this page'}>
      <h2>{pt ? 'Nesta página' : 'On this page'}</h2>
      <ol>{mtlSections.map(section => <li key={section.id}><a href={'#' + section.id}>{section.title[language]}</a></li>)}</ol>
    </nav>
    {mtlSections.map(section => <section className="mtl-section" id={section.id} key={section.id}>
      <h2>{section.title[language]}</h2>
      {section.paragraphs.map(paragraph => <p key={paragraph.en}>{paragraph[language]}</p>)}
      {section.equations && <div className="mtl-equations">{section.equations.map(equation => <div key={equation}>{equation}</div>)}</div>}
      {artwork[section.id]}
    </section>)}
    <section className="mtl-section" id="references">
      <h2>{pt ? 'Referências' : 'References'}</h2>
      <ul className="mtl-references">{references.map(([label, url]) => <li key={url}><a href={url}>{label}</a></li>)}</ul>
    </section>
  </div>;
}
