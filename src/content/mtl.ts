import type { LocalizedText } from './updates';

export const mtlPdf = '/articles/mtl-fundamentos-publico-v3.pdf';

type Section = {
  id: string;
  title: LocalizedText;
  paragraphs: LocalizedText[];
  equations?: string[];
};

export const mtlSections: Section[] = [
  {
    id: 'window',
    title: { en: 'The causal window', pt: 'A janela causal' },
    paragraphs: [
      {
        en: 'At noon, we have 60 one-minute observations and ask three questions about the same fictitious asset. Will its price be above the noon price in 5, 10, or 15 minutes? Each horizon has its own binary label. An unchanged price belongs to class 0.',
        pt: 'Ao meio-dia, temos 60 observações de um minuto e fazemos três perguntas sobre o mesmo ativo fictício. O preço estará acima do valor das 12h00 após 5, 10 ou 15 minutos? Cada horizonte tem seu próprio rótulo binário. Um preço igual ao das 12h00 pertence à classe 0.',
      },
      {
        en: 'Each observation contains return, log volume, volatility, candle body, and a presence mask. The input window holds 300 entries. Future prices supply the historical targets, and the scaler is fitted on the training data. The synthetic price curve and the example feature rows are constructed independently.',
        pt: 'Cada observação contém retorno, logaritmo do volume, volatilidade, corpo do candle e uma máscara de presença. A janela de entrada tem 300 valores. Os preços futuros fornecem os rótulos históricos, e a padronização é ajustada no conjunto de treinamento. A curva sintética de preço e as linhas de atributos do exemplo foram construídas de forma independente.',
      },
    ],
    equations: ['X ∈ ℝ⁶⁰ˣ⁵', 'yₖ = 𝟙[P(t+k) > P(t)],    k ∈ {5, 10, 15}'],
  },
  {
    id: 'encoder',
    title: { en: 'A shared GRU encoder', pt: 'Um encoder GRU compartilhado' },
    paragraphs: [
      {
        en: 'The gated recurrent unit starts at h₀ = 0 and reuses the same parameters at every step. The reset gate rₛ controls how much of the previous state enters the candidate nₛ. The update gate zₛ controls how much of the previous state is retained.',
        pt: 'A unidade recorrente com portas (GRU) começa em h₀ = 0 e reutiliza os mesmos parâmetros a cada passo. A porta de reset rₛ controla quanto do estado anterior entra na candidata nₛ. A porta de atualização zₛ controla quanto do estado anterior é preservado.',
      },
      {
        en: 'For the worked example, use three hidden coordinates. At the last step, h₅₉ = (0.60, −0.20, −0.40), z₆₀ = (0.75, 0.50, 0.75), r₆₀ = (0.50, 0.50, 0.50), and n₆₀ = (0.20, 0.40, 0). The final state H goes to all three heads. The intermediate points in the 3D figure are hypothetical and its axes are hidden activations.',
        pt: 'Para expor o cálculo, usamos três coordenadas ocultas. No último passo, h₅₉ = (0,60, −0,20, −0,40), z₆₀ = (0,75, 0,50, 0,75), r₆₀ = (0,50, 0,50, 0,50) e n₆₀ = (0,20, 0,40, 0). O estado final H segue para as três cabeças. Os pontos intermediários da figura 3D são hipotéticos, e seus eixos representam ativações ocultas.',
      },
      {
        en: 'For this last step, take x₆₀ = (0.4, −0.2, 0.1, 0, 1). Setting the gate matrices to zero and the combined biases to 0 and (ln 3, 0, ln 3) produces the specified gates. Taking the candidate input matrix as [I₃  0], the recurrent matrix as I₃, and input bias (−0.497267, 0.723649, 0.1) gives the required preactivation when the recurrent bias is zero.',
        pt: 'Nesse último passo, tome x₆₀ = (0,4, −0,2, 0,1, 0, 1). Matrizes das portas nulas e vieses combinados 0 e (ln 3, 0, ln 3) produzem as portas dadas. Para a candidata, a matriz de entrada [I₃  0], a matriz recorrente I₃ e o viés de entrada (−0,497267, 0,723649, 0,1) dão a pré-ativação desejada com viés recorrente nulo.',
      },
    ],
    equations: [
      'rₛ = σ(Wᵢᵣ xₛ + bᵢᵣ + Wₕᵣ hₛ₋₁ + bₕᵣ)',
      'zₛ = σ(Wᵢ𝓏 xₛ + bᵢ𝓏 + Wₕ𝓏 hₛ₋₁ + bₕ𝓏)',
      'nₛ = tanh(Wᵢₙ xₛ + bᵢₙ + rₛ ⊙ (Wₕₙ hₛ₋₁ + bₕₙ))',
      'hₛ = (1 − zₛ) ⊙ nₛ + zₛ ⊙ hₛ₋₁',
      'H = h₆₀ = (0.50, 0.10, −0.30)ᵀ',
    ],
  },
  {
    id: 'heads',
    title: { en: 'Three classification heads', pt: 'Três cabeças classificatórias' },
    paragraphs: [
      {
        en: 'Each head maps H to two logits with an independent matrix Vₖ and bias cₖ. The first row corresponds to class 0 and the second to class 1. For 5 minutes, the rows (−1, 0, 1) and (2, 1, −1) give logits (−0.80, 1.40). The softmax gives a 90.02% probability of an increase.',
        pt: 'Cada cabeça transforma H em dois logits com uma matriz Vₖ e um viés cₖ independentes. A primeira linha corresponde à classe 0 e a segunda, à classe 1. Para 5 minutos, as linhas (−1, 0, 1) e (2, 1, −1) dão os logits (−0,80, 1,40). O softmax produz uma probabilidade de alta de 90,02%.',
      },
      {
        en: 'With 32 hidden units, a single GRU layer has 3,744 parameters, and each head adds 66. The shared architecture totals 3,942, while three independent models with the same width total 11,430.',
        pt: 'Com 32 unidades ocultas, uma camada GRU tem 3.744 parâmetros, e cada cabeça acrescenta 66. A arquitetura compartilhada totaliza 3.942, enquanto três modelos independentes da mesma largura totalizam 11.430.',
      },
    ],
    equations: ['aₖ = VₖH + cₖ', 'pₖ = σ(aₖ,₁ − aₖ,₀)'],
  },
  {
    id: 'loss',
    title: { en: 'Cross-entropy and supervision', pt: 'Entropia cruzada e supervisão' },
    paragraphs: [
      {
        en: 'Take the historical labels (1, 0, 0). The prediction for 10 minutes assigns 71.09% to an increase even though the true class is 0. This gives the largest loss among the three heads. The mean of the three sample losses is 0.529082.',
        pt: 'Considere os rótulos históricos (1, 0, 0). A previsão de 10 minutos atribui 71,09% à alta, embora a classe verdadeira seja 0. Isso produz a maior perda entre as três cabeças. A média das perdas dessa amostra é 0,529082.',
      },
      {
        en: 'Class weights can compensate for imbalance within a task. A weighted minibatch mean divides the sum of the weighted losses by the sum of the applicable class weights. The worked example uses unweighted class losses so we can follow the weights assigned across tasks.',
        pt: 'Pesos de classe podem compensar o desbalanceamento dentro de uma tarefa. A média ponderada do minibatch divide a soma das perdas ponderadas pela soma dos pesos das classes observadas. O exemplo usa perdas de classe sem ponderação para que possamos acompanhar os pesos atribuídos entre tarefas.',
      },
    ],
    equations: ['ℒₖ = −yₖ ln(pₖ) − (1 − yₖ) ln(1 − pₖ)'],
  },
  {
    id: 'dwa',
    title: { en: 'Dynamic Weight Average', pt: 'Ponderação adaptativa com DWA' },
    paragraphs: [
      {
        en: 'Dynamic Weight Average compares each task’s mean training loss in two consecutive epochs. The first two epochs use equal weights. From epoch three, the ratios enter a softmax with temperature T. This example uses T = 2 and unit-sum weights, equivalent to dividing the original DWA objective by three. Implementations should guard against near-zero denominators.',
        pt: 'O Dynamic Weight Average compara a perda média de treinamento de cada tarefa em duas épocas consecutivas. As duas primeiras épocas usam pesos iguais. A partir da terceira, as razões entram em um softmax com temperatura T. O exemplo usa T = 2 e pesos de soma unitária, o que equivale a dividir por três o objetivo do DWA original. A implementação deve proteger a divisão contra denominadores próximos de zero.',
      },
      {
        en: 'The 10-minute loss falls from 0.850 to 0.808, the smallest relative decrease. It receives weight 0.35310. The weighted loss for our sample is 0.549648. Its difference from 0.529082 comes from changing the objective. A higher temperature makes the weights more uniform.',
        pt: 'A perda de 10 minutos passa de 0,850 para 0,808, a menor queda relativa. Essa tarefa recebe peso 0,35310. A perda ponderada da nossa amostra é 0,549648. A diferença em relação a 0,529082 vem da mudança do objetivo. Uma temperatura maior torna os pesos mais uniformes.',
      },
      {
        en: 'With q₁₅ fixed at 0.75, the surface shows how the 10-minute weight rises with its own ratio and falls as the competing 5-minute ratio rises. DWA follows training-loss ratios. Gradient directions and validation quality require separate measurements.',
        pt: 'Com q₁₅ fixado em 0,75, a superfície mostra como o peso de 10 minutos cresce com sua própria razão e cai à medida que a razão concorrente de 5 minutos cresce. O DWA acompanha razões de perdas de treinamento. As direções dos gradientes e a qualidade em validação exigem medidas próprias.',
      },
    ],
    equations: ['qₖ(e−1) = ℒ̄ₖ(e−1) / ℒ̄ₖ(e−2)', 'αₖ = exp(qₖ/T) / ∑ⱼ exp(qⱼ/T)', '∂αₖ/∂qₖ = αₖ(1 − αₖ)/T', '∂αₖ/∂qⱼ = −αₖαⱼ/T  (j ≠ k)'],
  },
  {
    id: 'backpropagation',
    title: { en: 'From the heads back to the encoder', pt: 'Das cabeças de volta ao encoder' },
    paragraphs: [
      {
        en: 'The derivative of softmax cross-entropy with respect to the logits is δₖ = (1 − pₖ, pₖ)ᵀ − onehot(yₖ). Each head receives its own weighted contribution. In the shared encoder, the contributions add up. The first coordinate illustrates the cancellation between positive and negative gradients.',
        pt: 'A derivada da entropia cruzada com softmax em relação aos logits é δₖ = (1 − pₖ, pₖ)ᵀ − onehot(yₖ). Cada cabeça recebe a contribuição ponderada de sua tarefa. No encoder compartilhado, as contribuições se somam. A primeira coordenada ilustra a compensação entre gradientes positivos e negativos.',
      },
      {
        en: 'Backpropagation through time sends the gradient from step 60 through the transposed Jacobian at each previous step and sums the local parameter derivatives. For the candidate input bias, the last step contributes approximately (0.00389, 0.09172, −0.02932). The complete gradient includes the other 59 steps.',
        pt: 'A retropropagação através do tempo leva o gradiente do passo 60 pelos jacobianos transpostos dos passos anteriores e soma as derivadas locais dos parâmetros. Para o viés de entrada da candidata, o último passo contribui com aproximadamente (0,00389, 0,09172, −0,02932). O gradiente completo inclui os outros 59 passos.',
      },
      {
        en: 'AdamW tracks bias-corrected first and second moments of the gradient and applies decoupled weight decay. After an update to the encoder parameters, H is recalculated by running the window through the GRU again.',
        pt: 'O AdamW acompanha os momentos de primeira e segunda ordem do gradiente, corrigidos pelo viés inicial, e aplica decaimento de pesos desacoplado. Depois de atualizar os parâmetros do encoder, H é recalculado em uma nova passagem da janela pela GRU.',
      },
    ],
    equations: ['∂ℒ/∂Vₖ = αₖδₖHᵀ,    ∂ℒ/∂cₖ = αₖδₖ', 'g₆₀ = ∑ₖ αₖVₖᵀδₖ = (0.01622, 0.21837, −0.11730)ᵀ', 'gₛ₋₁ = (∂fθ/∂hₛ₋₁)ᵀ gₛ', '∇θℒ = ∑ₛ (∂fθ/∂θ)ᵀ gₛ', 'uⱼ = (1 − ηλ)uⱼ₋₁ − η m̂ⱼ/(√v̂ⱼ + ε)'],
  },
  {
    id: 'descent',
    title: { en: 'The geometry of a gradient step', pt: 'A geometria de um passo de gradiente' },
    paragraphs: [
      {
        en: 'A first-order Taylor expansion predicts a local loss change of −η‖∇ℒ‖² along a negative-gradient step. In one dimension, J(u) = u²/2 and η = 0.4 give uⱼ₊₁ = 0.6uⱼ. Starting at 2, the first step moves to 1.2 and lowers J from 2 to 0.72.',
        pt: 'Uma expansão de Taylor de primeira ordem prevê variação local de −η‖∇ℒ‖² ao dar um passo na direção oposta ao gradiente. Em uma dimensão, J(u) = u²/2 e η = 0,4 dão uⱼ₊₁ = 0,6uⱼ. Partindo de 2, o primeiro passo leva a 1,2 e reduz J de 2 para 0,72.',
      },
      {
        en: 'For J(u,v) = (u² + 2v²)/2, the Hessian has diagonal (1, 2). The unique minimum is (0, 0) and convergence from any starting point requires 0 < η < 1. With η = 0.35, the coordinates contract by factors of 0.65 and 0.30 at each step.',
        pt: 'Para J(u,v) = (u² + 2v²)/2, a Hessiana tem diagonal (1, 2). O mínimo único é (0, 0), e a convergência a partir de qualquer ponto inicial exige 0 < η < 1. Com η = 0,35, as coordenadas se contraem por fatores de 0,65 e 0,30 a cada passo.',
      },
      {
        en: 'At (1, 0.5), the tangent plane P(u,v) = u + v − 0.75 predicts a loss of 0.05 after a step of size 0.35 along −∇J. The quadratic gives 0.23375 at the same point. The difference of 0.18375 comes from curvature.',
        pt: 'Em (1, 0,5), o plano tangente P(u,v) = u + v − 0,75 prevê perda de 0,05 depois de um passo com taxa 0,35 na direção de −∇J. A quadrática vale 0,23375 no mesmo ponto. A diferença de 0,18375 vem da curvatura.',
      },
      {
        en: 'Freeze H and take a single gradient step with η = 0.1 on the 10-minute head. Its logits become (0.133890, 0.966110), and P(up) falls from 0.7109495 to 0.6968241. The class prediction stays at 1 while the loss for the true class 0 falls from 1.241154 to 1.193442. Under AdamW, the worked first-step example for a weight of 1 and gradient of 0.125519 gives a new weight of approximately 0.998990.',
        pt: 'Congele H e aplique um passo com η = 0,1 à cabeça de 10 minutos. Os logits passam a (0,133890, 0,966110) e P(alta) cai de 0,7109495 para 0,6968241. A classe prevista permanece 1, enquanto a perda para a classe verdadeira 0 cai de 1,241154 para 1,193442. Com AdamW, o primeiro passo do exemplo para um peso igual a 1 e gradiente de 0,125519 produz um novo peso de aproximadamente 0,998990.',
      },
    ],
    equations: ['ωⱼ₊₁ = ωⱼ − η∇ℒ(ωⱼ)', '∇J(u,v) = (u, 2v)ᵀ'],
  },
  {
    id: 'evaluation',
    title: { en: 'Tensors and temporal evaluation', pt: 'Tensores e avaliação temporal' },
    paragraphs: [
      {
        en: 'A batch has B windows, each of shape 60 × 5. The encoder produces B hidden states with d coordinates, and the heads produce B × 3 × 2 probabilities. Each class pair sums to one.',
        pt: 'Um minibatch tem B janelas, cada uma de dimensão 60 × 5. O encoder produz B estados ocultos com d coordenadas, e as cabeças produzem B × 3 × 2 probabilidades. Cada par de classes soma um.',
      },
      {
        en: 'Split training, validation, and test in chronological order, taking into account when each label becomes available. Fit preprocessing on training data and use validation for model selection. The Brier score measures the squared forecast error for each binary task, whereas accuracy evaluates the thresholded decision. Report each horizon alongside the average.',
        pt: 'Separe treinamento, validação e teste em ordem cronológica, considerando quando cada rótulo fica disponível. Ajuste o pré-processamento no treinamento e use a validação para escolher o modelo. O Brier Score mede o erro quadrático das probabilidades por tarefa, e a acurácia avalia a decisão após aplicar o limiar. Apresente os resultados de cada horizonte junto com a média.',
      },
      {
        en: 'The numerical examples show how the architecture and optimizer work with synthetic inputs. Generalization calls for evaluation on held-out time periods. Financial performance also depends on the decision rule and execution costs.',
        pt: 'Os exemplos numéricos mostram como a arquitetura e o otimizador operam com entradas sintéticas. A generalização exige avaliação em períodos reservados. O desempenho financeiro depende também da regra de decisão e dos custos de execução.',
      },
    ],
    equations: ['ℝᴮˣ⁶⁰ˣ⁵ → ℝᴮˣᵈ → [0, 1]ᴮˣ³ˣ²', 'BSₖ = (1/N) ∑ⱼ (pⱼₖ − yⱼₖ)²'],
  },
];

export const references = [
  ['Caruana (1997) · Multitask Learning', 'https://doi.org/10.1023/A:1007379606734'],
  ['Cho et al. (2014) · Learning Phrase Representations using RNN Encoder–Decoder', 'https://arxiv.org/abs/1406.1078'],
  ['PyTorch · GRU', 'https://docs.pytorch.org/docs/stable/generated/torch.nn.GRU.html'],
  ['Liu, Johns & Davison (2019) · End-to-End Multi-Task Learning with Attention', 'https://arxiv.org/abs/1803.10704'],
  ['Loshchilov & Hutter (2019) · Decoupled Weight Decay Regularization', 'https://arxiv.org/abs/1711.05101'],
];
