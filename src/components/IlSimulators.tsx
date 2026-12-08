import { useEffect, useState } from 'react';
import type { Language } from '../translations';
import { Connectors, useFlowAnimation } from './mtl/Simulators';
import { blue, Figure, jade, peach, Plot3D } from './mtl/Plots';

export type Inputs = [number, number, number, number];
export const defaultInputs: Inputs = [.2, -.1, .4, -.2];
export const horizons = [5, 10, 15];
const targets = [1, 0, 0];
const biases = [[0, 0, 0], [-.1, 0, 0], [0, 0, 0]];
const encoders = [
  [[1, -1, 1, 0], [0, 0, 1, 1], [0, 0, 1, 0]],
  [[1, 0, 1, 0], [0, 1, 0, -1], [1, 1, 0, -1]],
  [[1, -1, 0, 0], [0, 1, 0, -1], [0, 0, 2, 0]],
];
export const classifier = [
  [[-1, 0, -1], [2, 1, 1]],
  [[0, 1, 0], [1, 2, 1]],
  [[0, 1, 2], [-1, 0, -1]],
];

const dot = (row: number[], values: number[]) => row.reduce((sum, weight, i) => sum + weight * values[i], 0);
const relu = (x: number) => Math.max(0, x);
const sigmoid = (x: number) => 1 / (1 + Math.exp(-x));
const softplus = (x: number) => Math.log1p(Math.exp(x));

export function evaluateNetworks(input: Inputs) {
  return encoders.map((matrix, k) => {
    const preactivation = matrix.map((row, i) => dot(row, input) + biases[k][i]);
    const hidden = preactivation.map(relu);
    const [low, high] = classifier[k];
    const logits = [dot(low, hidden), dot(high, hidden)];
    const margin = logits[1] - logits[0];
    const probability = sigmoid(margin);
    const gradient = high.map((value, i) => (value - low[i]) * (probability - targets[k]));
    return {
      preactivation, hidden, logits, probability, gradient, target: targets[k],
      activatedGradient: gradient.map((value, i) => preactivation[i] > 0 ? value : 0),
      loss: softplus(targets[k] ? -margin : margin),
    };
  });
}

const labels = ['v₁', 'v₁₄₆', 'v₂₉₆', 'v₂₉₇'];
const inputTimes = ['11:01', '11:30', '12:00', '12:00'];
const threePaths = ['M50 0 V30', 'M150 0 V30', 'M250 0 V30'];
const branchPaths = ['M150 0 V14 H50 V30', 'M150 0 V30', 'M150 0 V14 H250 V30'];
const transitionPaths = ['M150 0 V30'];
type Controls = { language: Language; inputs: Inputs; setInputs: (value: Inputs) => void };

function formatNumber(language: Language, digits: number) {
  return new Intl.NumberFormat(language === 'pt' ? 'pt-BR' : 'en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

function InputControls({ language, inputs, setInputs, indices }: Controls & { indices: number[] }) {
  const number = formatNumber(language, 2);
  return <div className="mtl-sim-controls">{indices.map(index => <label key={index}>
    <span>{labels[index]} · {inputTimes[index]}</span>
    <input aria-label={labels[index]} type="range" min="-.6" max=".8" step=".01" value={inputs[index]} onChange={event => {
      const next: Inputs = [...inputs];
      next[index] = Number(event.target.value);
      setInputs(next);
    }} />
    <output>{number.format(inputs[index])}</output>
  </label>)}</div>;
}

export function IndependentFlow({ language, inputs, setInputs }: Controls) {
  const pt = language === 'pt';
  const [selected, setSelected] = useState(1);
  const { animation, play, clear } = useFlowAnimation();
  const networks = evaluateNetworks(inputs);
  const result = networks[selected];
  const number = formatNumber(language, 3);
  const probability = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-US', { style: 'percent', maximumFractionDigits: 2 });
  const vector = (values: number[]) => '[' + values.map(value => number.format(value)).join(' · ') + ']';
  const title = pt ? 'Uma janela, três redes independentes' : 'One window, three independent networks';

  return <Figure title={title} caption={pt
    ? 'A entrada alimenta as três MLPs. Cada perda volta pela própria cabeça e pela máscara ReLU do seu encoder.'
    : 'The input feeds all three MLPs. Each loss propagates through its own head and its encoder’s ReLU mask.'}>
    <p className="mtl-sim-intro">{pt ? 'Mude os atributos normalizados, escolha um horizonte e acompanhe a passagem direta ou a retropropagação.' : 'Change the normalized features, select a horizon, and trace the forward pass or backpropagation.'}</p>
    <div className="mtl-flow mtl-simulator il-simulator" data-active={selected} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'Janela causal' : 'Causal window'}</span><b>60 × 5 → 300</b></div>
      <div className="mtl-connector-slot" key={'input-' + animation?.id}><Connectors paths={branchPaths} stage={0} /></div>
      <div className="mtl-sim-branches" role="group" aria-label={pt ? 'Selecionar horizonte' : 'Select horizon'}>
        {horizons.map((horizon, i) => <button type="button" key={horizon} className="mtl-node mtl-head-button mtl-gradient-branch mtl-flow-receiver" aria-pressed={selected === i} onClick={() => setSelected(i)}><span>MLP</span><b>{horizon} min</b></button>)}
      </div>
      <div className="mtl-connector-slot" key={'hidden-' + animation?.id}><Connectors paths={threePaths} stage={1} /></div>
      <div className="mtl-sim-branches">
        {networks.map((network, i) => <div className="mtl-node mtl-sim-loss" data-selected={selected === i} key={horizons[i]}><span>{pt ? 'Cabeça' : 'Head'}</span><b>{probability.format(network.probability)}</b><small>{pt ? 'P(alta)' : 'P(up)'}</small></div>)}
      </div>
      <div className="mtl-connector-slot" key={'loss-' + animation?.id}><Connectors paths={threePaths} stage={2} /></div>
      <div className="mtl-sim-branches">
        {networks.map((network, i) => <div className="mtl-node mtl-sim-loss" data-selected={selected === i} key={horizons[i]}><span>{pt ? 'Perda' : 'Loss'}</span><b>{number.format(network.loss)}</b></div>)}
      </div>
      <div className="mtl-connector-slot" key={'optimizer-' + animation?.id}><Connectors paths={threePaths} stage={3} /></div>
      <div className="mtl-sim-branches">
        {horizons.map(horizon => <div className="mtl-node mtl-sim-loss" key={horizon}>AdamW <b>{horizon} min</b></div>)}
      </div>
    </div>
    <InputControls language={language} inputs={inputs} setInputs={setInputs} indices={[0, 1, 2, 3]} />
    <div className="mtl-sim-detail" aria-live="polite">
      <strong>{horizons[selected]} min</strong>
      <span>H <b>{vector(result.hidden)}</b></span>
      <span>Logits <b>{vector(result.logits)}</b></span>
      <span>{pt ? 'Alvo' : 'Target'} <b>{result.target}</b></span>
      <span>{pt ? 'Gradiente após ReLU' : 'Gradient after ReLU'} <b>{vector(result.activatedGradient)}</b></span>
    </div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('forward')}>{pt ? 'Passagem direta' : 'Forward pass'}</button>
      <button type="button" onClick={() => play('backward')}>{pt ? 'Retropropagar' : 'Backpropagate'}</button>
      <button type="button" onClick={() => { setInputs(defaultInputs); setSelected(1); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function ReluSurface({ language, inputs, setInputs }: Controls) {
  const pt = language === 'pt';
  const title = pt ? 'A fronteira de ativação da primeira unidade' : 'Activation boundary of the first hidden unit';
  const activation = (x: number, y: number) => relu(x + y - .1);
  const z = activation(inputs[0], inputs[2]);
  return <Figure title={title} caption={pt
    ? 'A linha destaca v₁ + v₂₉₆ = 0,1. Mova os dois retornos para cruzar a fronteira. O mesmo ponto atualiza a rede de 10 minutos no primeiro quadro.'
    : 'The line marks v₁ + v₂₉₆ = 0.1. Move the two returns across the boundary. The same point updates the 10-minute network in the first diagram.'}>
    <Plot3D title={title} language={language} initialView={[-125, 35]} bounds={[[-.6, -.6, 0], [.8, .8, 1.5]]} axes={['v₁', 'v₂₉₆', 'H₁']}
      surfaces={[{ x: [-.6, .8], y: [-.6, .8], fn: activation, color: blue }]}
      lines={[{ points: [[-.6, .7, 0], [.7, -.6, 0]], color: peach },
        { points: [[inputs[0], inputs[2], z]], color: jade, labels: { 0: 'H₁' } }]} />
    <InputControls language={language} inputs={inputs} setInputs={setInputs} indices={[0, 2]} />
    <div className="mtl-sim-detail" aria-live="polite"><span>H₁ <b>{formatNumber(language, 2).format(z)}</b></span><span>{z > 0 ? (pt ? 'Unidade ativa' : 'Active unit') : (pt ? 'Unidade inativa' : 'Inactive unit')}</span></div>
  </Figure>;
}

export function IlHead({ language, inputs, setInputs }: Controls) {
  const pt = language === 'pt';
  const [selected, setSelected] = useState(1);
  const { animation, play, clear } = useFlowAnimation();
  const result = evaluateNetworks(inputs)[1];
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en-US', { style: 'percent', maximumFractionDigits: 2 });
  const number = formatNumber(language, 3);
  const rows = classifier[1];
  return <Figure title={pt ? 'Dentro da cabeça de 10 minutos' : 'Inside the 10-minute head'}
    caption={pt ? 'Os logits vêm de H₁₀, calculado com a MLP do horizonte de 10 minutos.' : 'Both logits use H₁₀, computed by the 10-minute MLP.'}>
    <div className="mtl-flow mtl-simulator" data-active={selected} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core"><span>H₁₀</span><b>[{result.hidden.map(value => number.format(value)).join(' · ')}]</b></div>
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
    <InputControls language={language} inputs={inputs} setInputs={setInputs} indices={[0, 2]} />
    <div className="mtl-sim-detail" aria-live="polite">
      {rows[selected].map((weight, index) => <span key={index}>H{['₁', '₂', '₃'][index]} × {weight} = <b>{number.format(weight * result.hidden[index])}</b></span>)}
    </div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('forward')}>{pt ? 'Animar cálculo' : 'Animate calculation'}</button>
      <button type="button" onClick={() => { setInputs(defaultInputs); setSelected(1); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function IlBackprop({ language, inputs, setInputs }: Controls) {
  const pt = language === 'pt';
  const result = evaluateNetworks(inputs)[1];
  const { animation, play, clear } = useFlowAnimation();
  const format = formatNumber(language, 4);
  const vector = (values: number[]) => '[' + values.map(value => format.format(value)).join(' · ') + ']';
  const dWeight = result.activatedGradient[0] * inputs[2];
  const nodes = [
    { label: pt ? 'Camada afim A₁₀v + b₁₀' : 'Affine layer A₁₀v + b₁₀', value: '∂ℒ/∂A₁,₂₉₆ = ' + format.format(dWeight) },
    { label: pt ? 'Máscara ReLU' : 'ReLU mask', value: vector(result.activatedGradient) },
    { label: pt ? 'Gradiente em H₁₀' : 'Gradient at H₁₀', value: vector(result.gradient) },
    { label: pt ? 'Perda da rede de 10 minutos' : 'Loss of the 10-minute network', value: format.format(result.loss) },
  ];
  return <Figure title={pt ? 'Retropropagação pela camada oculta' : 'Backpropagation through the hidden layer'}
    caption={pt ? 'Uma pré-ativação menor ou igual a zero bloqueia a derivada naquela unidade. Observe o primeiro componente ao mover os retornos.' : 'A preactivation at or below zero blocks the derivative at that unit. Watch the first component as you move the returns.'}>
    <div className="mtl-flow mtl-simulator" data-motion={animation?.direction}>
      {nodes.map((node, index) => <div className="il-backprop-row" key={node.label}>
        {index > 0 && <div className="mtl-connector-slot" key={'gradient-' + animation?.id}><Connectors paths={transitionPaths} stage={index} /></div>}
        <div className="mtl-node mtl-sim-core"><span>{node.label}</span><b>{node.value}</b></div>
      </div>)}
    </div>
    <InputControls language={language} inputs={inputs} setInputs={setInputs} indices={[0, 2]} />
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => play('backward')}>{pt ? 'Animar gradientes' : 'Animate gradients'}</button>
      <button type="button" onClick={() => { setInputs(defaultInputs); clear(); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}

export function HeadLossSurface({ language }: { language: Language }) {
  const pt = language === 'pt';
  const title = pt ? 'Descida na perda exata da cabeça' : 'Descent on the exact head loss';
  const [rate, setRate] = useState(.4);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const margin = (x: number, y: number) => .5 * x + .3 * y + .1;
  const loss = (x: number, y: number) => softplus(margin(x, y));
  const path: [number, number, number][] = [[1, 1, loss(1, 1)]];
  for (let i = 0; i < step; i += 1) {
    const [x, y] = path[i];
    const factor = rate * sigmoid(margin(x, y));
    const nextX = x - .5 * factor;
    const nextY = y - .3 * factor;
    path.push([nextX, nextY, loss(nextX, nextY)]);
  }
  const [u, v, current] = path[step];
  const number = formatNumber(language, 4);
  const last = 8;

  useEffect(() => {
    if (!playing) return;
    const timer = window.setTimeout(() => {
      setStep(step + 1);
      if (step + 1 >= last) setPlaying(false);
    }, 500);
    return () => window.clearTimeout(timer);
  }, [playing, step]);

  return <Figure title={title} caption={pt ? 'A superfície fixa a amostra e todos os parâmetros, exceto os pesos u e v. O ponto começa em (1, 1).' : 'The surface fixes the sample and every parameter except weights u and v. The point starts at (1, 1).'}>
    <Plot3D title={title} language={language} initialView={[-115, 36]} bounds={[[-2, -2, 0], [2, 2, 2]]} axes={['u', 'v', 'ℒ']}
      surfaces={[{ x: [-2, 2], y: [-2, 2], color: blue, fn: loss }]} lines={[{ points: path, color: peach, labels: { [step]: 'j = ' + step } }]} />
    <div className="mtl-sim-controls">
      <label><span>{pt ? 'Taxa η' : 'Rate η'}</span><input type="range" min=".05" max=".9" step=".05" value={rate} onChange={event => { setRate(+event.target.value); setStep(0); setPlaying(false); }} /><output>{rate.toLocaleString(pt ? 'pt-BR' : 'en-US')}</output></label>
      <label><span>{pt ? 'Iteração' : 'Iteration'}</span><input type="range" min="0" max={last} step="1" value={step} onChange={event => { setStep(+event.target.value); setPlaying(false); }} /><output>{step}</output></label>
    </div>
    <div className="mtl-sim-detail" aria-live={playing ? 'off' : 'polite'}><span>u <b>{number.format(u)}</b></span><span>v <b>{number.format(v)}</b></span><span>ℒ <b>{number.format(current)}</b></span></div>
    <div className="mtl-sim-actions">
      <button type="button" onClick={() => { if (step === last) setStep(0); setPlaying(!playing); }}>{playing ? (pt ? 'Pausar' : 'Pause') : (pt ? 'Animar descida' : 'Play descent')}</button>
      <button type="button" disabled={step === last} onClick={() => { setStep(step + 1); setPlaying(false); }}>{pt ? 'Próximo passo' : 'Next step'}</button>
      <button type="button" onClick={() => { setStep(0); setRate(.4); setPlaying(false); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
    </div>
  </Figure>;
}
