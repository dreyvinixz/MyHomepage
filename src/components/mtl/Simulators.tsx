import { useEffect, useState } from 'react';
import type { Language } from '../../translations';
import { Figure, Plot3D, blue, jade, peach } from './Plots';
import { dwaWeights, evaluateHeads, headWeights, type HiddenState, horizons, initialHidden, quadratic, ratio, sumGradients, targets, weights } from './model';

const colors = [blue, peach, jade];
const axes = ['H₁', 'H₂', 'H₃'];
type Direction = 'forward' | 'backward';
type Animation = { id: number; direction: Direction };

const splitThree = ['M150 0 V14 H50 V30', 'M150 0 V30', 'M150 0 V14 H250 V30'];
const mergeThree = ['M50 0 V16 H150 V30', 'M150 0 V30', 'M250 0 V16 H150 V30'];

function localizedNumber(language: Language, digits: number) {
  return new Intl.NumberFormat(language === 'pt' ? 'pt-BR' : 'en', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function useFlowAnimation() {
  const [animation, setAnimation] = useState<Animation | null>(null);
  const [runCount, setRunCount] = useState(0);
  useEffect(() => {
    if (!animation) return;
    const timer = window.setTimeout(() => setAnimation(null), 1960);
    return () => window.clearTimeout(timer);
  }, [animation]);
  function play(direction: Direction) {
    setRunCount(runCount + 1);
    setAnimation({ id: runCount + 1, direction });
  }
  return { animation, play, clear: () => setAnimation(null) };
}

function HiddenControls({ language, hidden, setHidden }: { language: Language; hidden: HiddenState; setHidden: (values: HiddenState) => void }) {
  const format = localizedNumber(language, 2);
  return <div className="mtl-sim-controls">
    {axes.map((label, index) => <label key={label}><span>{label}</span>
      <input type="range" min="-1" max="1" step=".01" value={hidden[index]} onChange={event => {
        const next: HiddenState = [...hidden];
        next[index] = Number(event.target.value);
        setHidden(next);
      }} />
      <output>{format.format(hidden[index])}</output>
    </label>)}
  </div>;
}
export function Connectors({ paths, stage }: { paths: string[]; stage: number }) {
  return <svg className="mtl-connectors" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
    {paths.map((path, i) => <g key={path}><path className="mtl-connection" d={path} data-highlight={paths.length > 1 ? i : undefined} /><path className="mtl-pulse" d={path} pathLength={1} data-stage={stage} data-route={paths.length > 1 ? i : undefined} /></g>)}
  </svg>;
}

export function FlowSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [hidden, setHidden] = useState(initialHidden);
  const [active, setActive] = useState(0);
  const { animation, play, clear } = useFlowAnimation();
  const results = evaluateHeads(hidden);
  const total = results.reduce((sum, result, index) => sum + result.loss * weights[index], 0);
  const format = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { style: 'percent', maximumFractionDigits: 1 });
  const lossFormat = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const title = pt ? 'Da janela à perda multitarefa' : 'From the window to the multitask loss';

  return <Figure title={title} caption={pt
    ? 'Os alvos históricos são 1, 0 e 0. Os três pesos DWA do manuscrito ficam fixos neste quadro. Ao mover H, você simula a saída do encoder antes de aplicar as cabeças.'
    : 'The historical targets are 1, 0, and 0. This diagram holds the three DWA weights from the manuscript fixed. Moving H simulates the encoder output fed into the heads.'}>
    <p className="mtl-sim-intro">{pt ? 'Altere H, selecione um horizonte e acione a passagem direta ou o retorno dos gradientes.' : 'Change H, select a horizon, and run the forward pass or trace the gradients back.'}</p>
    <div className="mtl-flow mtl-simulator" data-active={active} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'Janela causal' : 'Causal window'}</span><b>60 × 5</b></div>
      <div className="mtl-connector-slot" key={'input-' + animation?.id}><Connectors paths={['M150 0 V30']} stage={0} /></div>
      <div className="mtl-node mtl-sim-core mtl-flow-receiver"><span>{pt ? 'GRU compartilhada' : 'Shared GRU'}</span><b>H = h₆₀</b></div>
      <div className="mtl-connector-slot" key={'split-' + animation?.id}><Connectors paths={splitThree} stage={1} /></div>
      <div className="mtl-sim-branches" role="group" aria-label={pt ? 'Selecionar horizonte' : 'Select horizon'}>
        {results.map((result, i) => <button key={horizons[i]} type="button" className="mtl-node mtl-head-button" aria-pressed={active === i} onClick={() => setActive(i)}>
          <span>{horizons[i]} min</span><b>{percent.format(result.probability)}</b>
          <small>{pt ? 'P(alta)' : 'P(up)'}</small>
        </button>)}
      </div>
      <div className="mtl-connector-slot" key={'loss-' + animation?.id}><Connectors paths={['M50 0 V30', 'M150 0 V30', 'M250 0 V30']} stage={2} /></div>
      <div className="mtl-sim-branches">
        {results.map((result, i) => <div key={horizons[i]} className="mtl-node mtl-sim-loss" data-selected={active === i}>
          <span>{pt ? 'Perda' : 'Loss'}</span><b>{lossFormat.format(result.loss)}</b>
        </div>)}
      </div>
      <div className="mtl-connector-slot" key={'merge-' + animation?.id}><Connectors paths={mergeThree} stage={3} /></div>
      <div className="mtl-node mtl-sim-core mtl-objective"><span>{pt ? 'Perda ponderada' : 'Weighted loss'}</span><b>{lossFormat.format(total)}</b></div>
    </div>
    <HiddenControls language={language} hidden={hidden} setHidden={setHidden} />
    <div className="mtl-sim-detail" aria-live="polite">
      <strong>{horizons[active]} min</strong>
      <span>Logits <b>{results[active].logits.map(value => format.format(value)).join(' / ')}</b></span>
      <span>{pt ? 'Alvo' : 'Target'} <b>{targets[active]}</b></span>
      <span>{pt ? 'Classe prevista' : 'Predicted class'} <b>{Number(results[active].probability >= .5)}</b></span>
      <span>{pt ? 'Peso DWA' : 'DWA weight'} <b>{percent.format(weights[active])}</b></span>
    </div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('forward')}>{pt ? 'Passagem direta' : 'Forward pass'}</button>
      <button type="button" onClick={() => play('backward')}>{pt ? 'Retorno dos gradientes' : 'Trace gradients back'}</button>
      <button type="button" onClick={() => { setHidden(initialHidden); setActive(0); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function HeadSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [hidden, setHidden] = useState(initialHidden);
  const [selected, setSelected] = useState(1);
  const { animation, play, clear } = useFlowAnimation();
  const result = evaluateHeads(hidden)[0];
  const rows = headWeights[0];
  const number = localizedNumber(language, 2);
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { style: 'percent', maximumFractionDigits: 2 });
  const title = pt ? 'Dentro da cabeça de 5 minutos' : 'Inside the 5-minute head';

  return <Figure title={title} caption={pt
    ? 'Cada classe usa os mesmos três valores de H e sua própria linha de pesos. A soma dos produtos dá o logit, e o softmax converte os dois logits em probabilidades.'
    : 'Each class uses the same three values of H and its own row of weights. Summing the products gives the logit, and softmax converts the two logits into probabilities.'}>
    <p className="mtl-sim-intro">{pt ? 'Selecione uma classe e altere H para acompanhar seus produtos e sua probabilidade.' : 'Select a class and change H to see its products and probability.'}</p>
    <div className="mtl-flow mtl-simulator" data-active={selected} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'Estado oculto H' : 'Hidden state H'}</span><b>[{hidden.map(value => number.format(value)).join(' · ')}]</b></div>
      <div className="mtl-connector-slot" key={'head-split-' + animation?.id}><Connectors paths={['M150 0 V14 H75 V30', 'M150 0 V14 H225 V30']} stage={0} /></div>
      <div className="mtl-sim-branches mtl-sim-two-columns" role="group" aria-label={pt ? 'Selecionar classe' : 'Select class'}>
        {rows.map((row, index) => <button key={index} type="button" className="mtl-node mtl-head-button" aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <span>{pt ? 'Classe' : 'Class'} {index}</span><b>{number.format(result.logits[index])}</b>
          <small>{pt ? 'Pesos' : 'Weights'} [{row.join(' · ')}]</small>
        </button>)}
      </div>
      <div className="mtl-connector-slot" key={'head-merge-' + animation?.id}><Connectors paths={['M75 0 V16 H150 V30', 'M225 0 V16 H150 V30']} stage={1} /></div>
      <div className="mtl-node mtl-sim-core mtl-objective"><span>Softmax</span><b>{pt ? 'P(alta)' : 'P(up)'} = {percent.format(result.probability)}</b></div>
    </div>
    <HiddenControls language={language} hidden={hidden} setHidden={setHidden} />
    <div className="mtl-sim-detail" aria-live="polite">
      {axes.map((axis, index) => <span key={axis}>{axis} × {rows[selected][index]} = <b>{number.format(hidden[index] * rows[selected][index])}</b></span>)}
      <span>{pt ? 'Probabilidade da classe' : 'Class probability'} <b>{percent.format(selected === 1 ? result.probability : 1 - result.probability)}</b></span>
    </div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('forward')}>{pt ? 'Animar cálculo' : 'Animate calculation'}</button>
      <button type="button" onClick={() => { setHidden(initialHidden); setSelected(1); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function EncoderGradientSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [hidden, setHidden] = useState(initialHidden);
  const [selected, setSelected] = useState(1);
  const [weighted, setWeighted] = useState(true);
  const { animation, play, clear } = useFlowAnimation();
  const results = evaluateHeads(hidden);
  const factors = weighted ? weights : [1 / 3, 1 / 3, 1 / 3];
  const contributions = results.map((result, i) => result.gradient.map(value => value * factors[i]));
  const total = sumGradients(results.map(result => result.gradient), factors);
  const number = localizedNumber(language, 5);
  const vector = (values: number[]) => '[' + values.map(value => number.format(value)).join(' · ') + ']';
  const title = pt ? 'Como o encoder recebe gradientes' : 'How the encoder receives gradients';

  return <Figure title={title} caption={pt
    ? 'O gradiente em H é a soma das três contribuições. A BPTT propaga esse sinal pelos passos anteriores da GRU.'
    : 'The gradient at H is the sum of the three contributions. BPTT carries that signal through the preceding GRU steps.'}>
    <p className="mtl-sim-intro">{pt ? 'Compare DWA com pesos uniformes e selecione um horizonte para ver seu gradiente antes e depois da ponderação.' : 'Compare DWA with uniform weights and select a horizon to see its gradient before and after weighting.'}</p>
    <div className="mtl-flow mtl-simulator" data-active={selected} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core mtl-flow-receiver"><span>{pt ? 'GRU compartilhada' : 'Shared GRU'}</span><b>BPTT → ∇θℒ</b></div>
      <div className="mtl-connector-slot" key={'encoder-' + animation?.id}><Connectors paths={['M150 0 V30']} stage={1} /></div>
      <div className="mtl-node mtl-sim-core mtl-objective"><span>{pt ? 'Gradiente em H' : 'Gradient at H'}</span><b>{vector(total)}</b></div>
      <div className="mtl-connector-slot" key={'encoder-sum-' + animation?.id}><Connectors paths={splitThree} stage={2} /></div>
      <div className="mtl-sim-branches" role="group" aria-label={pt ? 'Selecionar contribuição' : 'Select contribution'}>
        {horizons.map((horizon, index) => <button key={horizon} type="button" className="mtl-node mtl-head-button mtl-gradient-branch" aria-pressed={selected === index} onClick={() => setSelected(index)}>
          <b>{horizon} min</b><small>{pt ? 'Peso' : 'Weight'} {localizedNumber(language, 3).format(factors[index])}</small>
        </button>)}
      </div>
      <div className="mtl-connector-slot" key={'encoder-losses-' + animation?.id}><Connectors paths={mergeThree} stage={3} /></div>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'Perdas das três tarefas' : 'Losses from all three tasks'}</span><b>ℒ₅ · ℒ₁₀ · ℒ₁₅</b></div>
    </div>
    <HiddenControls language={language} hidden={hidden} setHidden={setHidden} />
    <div className="mtl-sim-actions" role="group" aria-label={pt ? 'Ponderação' : 'Weighting'}>
      <button type="button" aria-pressed={weighted} onClick={() => setWeighted(true)}>DWA</button>
      <button type="button" aria-pressed={!weighted} onClick={() => setWeighted(false)}>{pt ? 'Pesos uniformes' : 'Uniform weights'}</button>
    </div>
    <div className="mtl-sim-detail" aria-live="polite">
      <strong>{horizons[selected]} min</strong>
      <span>{pt ? 'Gradiente' : 'Gradient'} <b>{vector(results[selected].gradient)}</b></span>
      <span>{pt ? 'Contribuição ponderada' : 'Weighted contribution'} <b>{vector(contributions[selected])}</b></span>
    </div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('backward')}>{pt ? 'Animar gradientes' : 'Animate gradients'}</button>
      <button type="button" onClick={() => { setHidden(initialHidden); setSelected(1); setWeighted(true); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function DwaSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [temperature, setTemperature] = useState(2);
  const [five, setFive] = useState(ratio[0]);
  const [ten, setTen] = useState(ratio[1]);
  const result = dwaWeights([five, ten, ratio[2]], temperature);
  const title = pt ? 'Peso da tarefa de 10 minutos' : 'Weight of the 10-minute task';
  const number = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { style: 'percent', maximumFractionDigits: 1 });
  return <Figure title={title} caption={pt
    ? 'Mova q₅ ou q₁₀ para deslocar o ponto. A temperatura modifica a superfície inteira. A razão q₁₅ permanece em 0,75.'
    : 'Move q₅ or q₁₀ to shift the point. Temperature changes the whole surface. The q₁₅ ratio stays at 0.75.'}>
    <Plot3D language={language} title={title} initialView={[105, 38]} bounds={[[0, 0, 0], [1.6, 1.6, 1]]} axes={['q₅', 'q₁₀', 'α₁₀']}
      surfaces={[{ x: [0, 1.6], y: [0, 1.6], color: blue, fn: (x, y) => dwaWeights([x, y, ratio[2]], temperature)[1] }]}
      lines={[{ points: [[five, ten, result[1]]], color: peach, labels: { 0: 'α₁₀' } }]} />
    <div className="mtl-sim-controls">
      <label><span>q₅</span><input type="range" min="0" max="1.6" step=".01" value={five} onChange={event => setFive(+event.target.value)} /><output>{number.format(five)}</output></label>
      <label><span>q₁₀</span><input type="range" min="0" max="1.6" step=".01" value={ten} onChange={event => setTen(+event.target.value)} /><output>{number.format(ten)}</output></label>
      <label><span>{pt ? 'Temperatura' : 'Temperature'}</span><input type="range" min=".25" max="5" step=".05" value={temperature} onChange={event => setTemperature(+event.target.value)} /><output>{number.format(temperature)}</output></label>
    </div>
    <div className="mtl-sim-detail" aria-live="polite">{result.map((weight, i) => <span key={horizons[i]}>{horizons[i]} min <b style={{ color: colors[i] }}>{percent.format(weight)}</b></span>)}</div>
    <div className="mtl-sim-actions"><button type="button" onClick={() => { setFive(ratio[0]); setTen(ratio[1]); setTemperature(2); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button></div>
  </Figure>;
}

const iterations = 10;

export function DescentSimulator({ language, initialV = -1.7 }: { language: Language; initialV?: number }) {
  const pt = language === 'pt';
  const [rate, setRate] = useState(.35);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const title = pt ? 'Descida do gradiente em dois parâmetros' : 'Gradient descent in two parameters';
  const path = Array.from({ length: step + 1 }, (_, i): [number, number, number] => {
    const u = 1.9 * (1 - rate) ** i;
    const v = initialV * (1 - 2 * rate) ** i;
    return [u, v, quadratic(u, v)];
  });
  const [u, v, value] = path[step];
  const format = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 2, maximumFractionDigits: 4 });

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      if (step < iterations) setStep(step + 1);
      if (step + 1 >= iterations) setPlaying(false);
    }, 460);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  function togglePlayback() {
    if (playing) {
      setPlaying(false);
      return;
    }
    if (step === iterations) setStep(0);
    setPlaying(true);
  }

  return <Figure title={title} caption={pt
    ? 'Cada passo aplica o gradiente ∇J = (u, 2v). Acima de η = 0,5, a coordenada v troca de sinal entre iterações.'
    : 'Each step applies the gradient ∇J = (u, 2v). Above η = 0.5, the v coordinate changes sign between iterations.'}>
    <Plot3D language={language} title={title} bounds={[[-2, -2, 0], [2, 2, 6]]} axes={['u', 'v', 'J(u,v)']} surfaces={[{ x: [-2, 2], y: [-2, 2], color: blue, fn: quadratic }]}
      lines={[{ points: path, color: peach, labels: { [step]: 'j = ' + step } }, { points: [[0, 0, 0]], color: jade, labels: { 0: 'min' } }]} />
    <div className="mtl-sim-controls">
      <label><span>{pt ? 'Taxa η' : 'Rate η'}</span><input type="range" min=".05" max=".95" step=".05" value={rate} onChange={event => { setRate(+event.target.value); setPlaying(false); setStep(0); }} /><output>{format.format(rate)}</output></label>
      <label><span>{pt ? 'Iteração' : 'Iteration'}</span><input type="range" min="0" max={iterations} step="1" value={step} onChange={event => { setPlaying(false); setStep(+event.target.value); }} /><output>{step}</output></label>
    </div>
    <div className="mtl-sim-detail" aria-live={playing ? 'off' : 'polite'}><span>u <b>{format.format(u)}</b></span><span>v <b>{format.format(v)}</b></span><span>J <b>{format.format(value)}</b></span></div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={togglePlayback}>{playing ? (pt ? 'Pausar' : 'Pause') : (pt ? 'Animar descida' : 'Play descent')}</button>
      <button type="button" disabled={step >= iterations} onClick={() => { setPlaying(false); setStep(step + 1); }}>{pt ? 'Próximo passo' : 'Next step'}</button>
      <button type="button" onClick={() => { setRate(.35); setStep(0); setPlaying(false); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}
