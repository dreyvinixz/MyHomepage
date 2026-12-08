export type HiddenState = [number, number, number];

export const horizons = [5, 10, 15];
export const initialHidden: HiddenState = [.5, .1, -.3];
export const targets = [1, 0, 0];
export const headWeights = [
  [[-1, 0, 1], [2, 1, -1]],
  [[0, 1, 0], [1, 2, -1]],
  [[2, 1, 0], [0, 1, 1]],
];

export function evaluateHeads(hidden: HiddenState) {
  return headWeights.map((rows, index) => {
    const logits = rows.map(row => row.reduce((sum, weight, axis) => sum + weight * hidden[axis], 0));
    const margin = logits[1] - logits[0];
    const probability = 1 / (1 + Math.exp(-margin));
    return {
      logits,
      probability,
      gradient: rows[1].map((weight, axis) => (weight - rows[0][axis]) * (probability - targets[index])),
      loss: Math.log1p(Math.exp(targets[index] ? -margin : margin)),
    };
  });
}

export const first = [.8, .85, .9];
export const second = [.64, .808, .675];
export const ratio = second.map((value, i) => value / first[i]);

export function dwaWeights(ratios: number[], temperature: number) {
  const maxRatio = Math.max(...ratios);
  const exponentials = ratios.map(value => Math.exp((value - maxRatio) / temperature));
  const sum = exponentials.reduce((a, b) => a + b, 0);
  return exponentials.map(value => value / sum);
}

export const weights = dwaWeights(ratio, 2);
export const quadratic = (u: number, v: number) => (u * u + 2 * v * v) / 2;

export function sumGradients(gradients: number[][], coefficients: number[]) {
  return gradients[0].map((_, axis) => gradients.reduce((sum, gradient, i) => sum + gradient[axis] * coefficients[i], 0));
}
