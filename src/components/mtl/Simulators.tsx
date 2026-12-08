import { useEffect, useState } from 'react';
import type { Language } from '../../translations';
import { Figure, Plot3D, blue, jade, peach } from './Plots';
import { dwaWeights, evaluateHeads, horizons, initialHidden, quadratic, ratio, targets, weights } from './model';

const colors = [blue, peach, jade];
const axes = ['H₁', 'H₂', 'H₃'];
type Direction = 'forward' | 'backward';
type Animation = { id: number; direction: Direction };

function Connectors({ paths, stage }: { paths: string[]; stage: number }) {
  return <svg className="mtl-connectors" viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true">
    {paths.map((path, i) => <g key={path}><path className="mtl-connection" d={path} data-highlight={paths.length > 1 ? i : undefined} /><path className="mtl-pulse" d={path} pathLength={1} data-stage={stage} /></g>)}
  </svg>;
}

export function FlowSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [hidden, setHidden] = useState(initialHidden);
  const [active, setActive] = useState(0);
  const [animation, setAnimation] = useState<Animation | null>(null);
  const [runCount, setRunCount] = useState(0);
  const results = evaluateHeads(hidden);
  const total = results.reduce((sum, result, index) => sum + result.loss * weights[index], 0);
  const format = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const percent = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { style: 'percent', maximumFractionDigits: 1 });
  const lossFormat = new Intl.NumberFormat(pt ? 'pt-BR' : 'en', { minimumFractionDigits: 4, maximumFractionDigits: 4 });
  const title = pt ? 'Da janela à perda multitarefa' : 'From the window to the multitask loss';

  useEffect(() => {
    if (!animation) return;
    const timeout = window.setTimeout(() => setAnimation(null), 1960);
    return () => window.clearTimeout(timeout);
  }, [animation]);

  function play(direction: Direction) {
    setRunCount(runCount + 1);
    setAnimation({ id: runCount + 1, direction });
  }

  return <Figure title={title} caption={pt
    ? 'Os alvos históricos são 1, 0 e 0. Os três pesos DWA do manuscrito ficam fixos neste quadro. Ao mover H, você simula a saída do encoder antes de aplicar as cabeças.'
    : 'The historical targets are 1, 0, and 0. This diagram holds the three DWA weights from the manuscript fixed. Moving H simulates the encoder output fed into the heads.'}>
    <p className="mtl-sim-intro">{pt ? 'Altere H, selecione um horizonte e acione a passagem direta ou o retorno dos gradientes.' : 'Change H, select a horizon, and run the forward pass or trace the gradients back.'}</p>
    <div className="mtl-flow mtl-simulator" data-active={active} data-motion={animation?.direction}>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'Janela causal' : 'Causal window'}</span><b>60 × 5</b></div>
      <div className="mtl-connector-slot" key={'input-' + animation?.id}><Connectors paths={['M150 0 V30']} stage={0} /></div>
      <div className="mtl-node mtl-sim-core"><span>{pt ? 'GRU compartilhada' : 'Shared GRU'}</span><b>H = h₆₀</b></div>
      <div className="mtl-connector-slot" key={'split-' + animation?.id}><Connectors paths={['M150 0 V14 H50 V30', 'M150 0 V30', 'M150 0 V14 H250 V30']} stage={1} /></div>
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
      <div className="mtl-connector-slot" key={'merge-' + animation?.id}><Connectors paths={['M50 0 V16 H150 V30', 'M150 0 V30', 'M250 0 V16 H150 V30']} stage={3} /></div>
      <div className="mtl-node mtl-sim-core mtl-objective"><span>{pt ? 'Perda ponderada' : 'Weighted loss'}</span><b>{lossFormat.format(total)}</b></div>
    </div>
    <div className="mtl-sim-controls">
      {axes.map((label, index) => <label key={label}><span>{label}</span>
        <input type="range" min="-1" max="1" step=".01" value={hidden[index]} onChange={event => {
          const next = [...hidden] as typeof hidden;
          next[index] = Number(event.target.value);
          setHidden(next);
        }} />
        <output>{format.format(hidden[index])}</output>
      </label>)}
    </div>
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
      <button type="button" onClick={() => { setHidden(initialHidden); setActive(0); setAnimation(null); }}>{pt ? 'Restaurar exemplo' : 'Reset example'}</button>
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

export function DescentSimulator({ language }: { language: Language }) {
  const pt = language === 'pt';
  const [rate, setRate] = useState(.35);
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const title = pt ? 'Descida do gradiente em dois parâmetros' : 'Gradient descent in two parameters';
  const path = Array.from({ length: step + 1 }, (_, i): [number, number, number] => {
    const u = 1.9 * (1 - rate) ** i;
    const v = -1.7 * (1 - 2 * rate) ** i;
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
