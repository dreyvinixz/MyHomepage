import type { LocalizedText } from './updates';

type Section = { id: string; title: LocalizedText; paragraphs: LocalizedText[]; equations: string[] };

export const ilSections: Section[] = [
  {
    id: 'window',
    title: { en: 'The causal window', pt: 'A janela causal' },
    paragraphs: [
      {
        en: 'At noon, each of the three networks sees the same 60 one-minute observations of a fictitious asset. Each row contains return, log volume, volatility, candle body, and a presence mask. For each horizon, the target is 1 if the future price exceeds the noon price and 0 otherwise. The future prices supply labels for historical training windows.',
        pt: 'Ao meio-dia, cada uma das três redes recebe as mesmas 60 observações de um minuto de um ativo fictício. Cada linha contém retorno, logaritmo do volume, volatilidade, corpo do candle e uma máscara de presença. Em cada horizonte, o alvo vale 1 se o preço futuro superar o preço das 12h00 e 0 nos demais casos. Os preços futuros fornecem os rótulos das janelas históricas de treinamento.',
      },
      {
        en: 'Fit normalization on the training set and keep the chronological split. The price curve, feature rows, and normalized MLP input in the examples are synthetic and were constructed independently.',
        pt: 'Ajuste a normalização no conjunto de treinamento e preserve a ordem temporal da divisão. A curva de preço, as linhas de atributos e a entrada normalizada da MLP são exemplos sintéticos construídos de forma independente.',
      },
    ],
    equations: ['X ∈ ℝ⁶⁰ˣ⁵', 'yₖ = 𝟙[P(t+k) > P(t)],   k ∈ {5, 10, 15}'],
  },
  {
    id: 'encoder',
    title: { en: 'Flattening and the ReLU encoder', pt: 'Da janela ao encoder com ReLU' },
    paragraphs: [
      {
        en: 'The MLP reads the whole window in one pass. Flattening the rows into a vector of 300 entries preserves position through a fixed feature order. Each hidden unit adds a bias to a weighted sum of inputs and applies ReLU.',
        pt: 'A MLP lê a janela inteira em uma passagem. Ao achatar as linhas em um vetor de 300 valores, a posição temporal é preservada pela ordem fixa dos atributos. Cada unidade oculta soma um viés à combinação ponderada das entradas e aplica ReLU.',
      },
      {
        en: 'The worked example uses four normalized values, q = (0.2, −0.1, 0.4, −0.2), and three hidden units. The other 296 columns of the weight matrices are zero here. The three networks yield H₅ = (0.7, 0.2, 0.4), H₁₀ = (0.5, 0.1, 0.3) and H₁₅ = (0.3, 0.1, 0.8). Each network has its own latent coordinates. Geometric comparisons across networks require an alignment of those coordinates.',
        pt: 'O exemplo usa quatro valores normalizados, q = (0,2 · −0,1 · 0,4 · −0,2), e três unidades ocultas. As outras 296 colunas das matrizes de pesos são nulas neste exemplo. As três redes produzem H₅ = (0,7 · 0,2 · 0,4), H₁₀ = (0,5 · 0,1 · 0,3) e H₁₅ = (0,3 · 0,1 · 0,8). Cada rede tem suas próprias coordenadas latentes. Comparações geométricas entre redes exigem alinhar essas coordenadas.',
      },
    ],
    equations: ['v = vec(X) ∈ ℝ³⁰⁰', 'uₖ = Aₖv + bₖ', 'Hₖ = ReLU(uₖ) = max(0, uₖ)'],
  },
  {
    id: 'heads',
    title: { en: 'Independent classification heads', pt: 'Cabeças classificatórias independentes' },
    paragraphs: [
      {
        en: 'Each head maps its own Hₖ to two logits. With H₁₀ = (0.5, 0.1, 0.3), the class-0 weight vector (0, 1, 0) produces 0.1 and the class-1 vector (1, 2, 1) produces 1.0. The softmax assigns class 1 a probability of about 71.09%.',
        pt: 'Cada cabeça transforma seu próprio Hₖ em dois logits. Com H₁₀ = (0,5 · 0,1 · 0,3), o vetor de pesos (0, 1, 0) da classe 0 produz 0,1 e o vetor (1, 2, 1) da classe 1 produz 1,0. O softmax atribui cerca de 71,09% à classe 1.',
      },
      {
        en: 'For hidden width 32, each encoder has 9,632 parameters and each head adds 66. The three independent networks have 29,094 parameters. The comparison with 9,830 parameters in the manuscript assumes the same MLP width and one shared MLP encoder.',
        pt: 'Com largura oculta 32, cada encoder tem 9.632 parâmetros e cada cabeça acrescenta 66. As três redes independentes somam 29.094 parâmetros. A comparação do manuscrito com 9.830 parâmetros pressupõe a mesma largura e um encoder MLP compartilhado.',
      },
    ],
    equations: ['aₖ = VₖHₖ + cₖ', 'pₖ = σ(aₖ,₁ − aₖ,₀)'],
  },
  {
    id: 'loss',
    title: { en: 'Cross-entropy for each horizon', pt: 'Entropia cruzada em cada horizonte' },
    paragraphs: [
      {
        en: 'The historical labels are (1, 0, 0). The 10-minute head assigns the wrong class about 71.09% and incurs the largest loss. You can report the numerical mean, 0.448084. In training, each optimizer receives gradients from its own loss.',
        pt: 'Os rótulos históricos são (1, 0, 0). A cabeça de 10 minutos atribui cerca de 71,09% à classe errada e apresenta a maior perda. É possível relatar a média numérica de 0,448084. No treinamento, cada otimizador recebe gradientes de sua própria perda.',
      },
      {
        en: 'Class weighting can balance examples within a horizon. With both classes present, inverse-frequency weights wₖ,꜀ = Nₖ/(2Nₖ,꜀) give each class equal total weight before minibatch normalization.',
        pt: 'A ponderação de classes pode equilibrar exemplos dentro de um horizonte. Com as duas classes presentes, os pesos de frequência inversa wₖ,꜀ = Nₖ/(2Nₖ,꜀) dão o mesmo peso total a cada classe antes da normalização do minibatch.',
      },
    ],
    equations: ['ℒₖ = −yₖ ln(pₖ) − (1 − yₖ) ln(1 − pₖ)'],
  },
  {
    id: 'backpropagation',
    title: { en: 'Separate gradients and AdamW', pt: 'Gradientes separados e AdamW' },
    paragraphs: [
      {
        en: 'Different horizons have disjoint parameter sets. A derivative of one loss with respect to another network’s parameters is zero. In the 10-minute network, the two logit derivatives are (−0.7109495, 0.7109495), giving a hidden-state gradient of (0.7109495, 0.7109495, 0.7109495). Each gradient in the chart acts only in its own network.',
        pt: 'Horizontes distintos têm conjuntos disjuntos de parâmetros. A derivada de uma perda em relação aos parâmetros de outra rede é zero. Na rede de 10 minutos, as duas derivadas dos logits são (−0,7109495 · 0,7109495) e dão o gradiente (0,7109495 · 0,7109495 · 0,7109495) no estado oculto. Cada gradiente no gráfico atua apenas em sua própria rede.',
      },
      {
        en: 'The ReLU derivative masks the hidden gradient wherever the preactivation is zero or negative. The remaining gradient multiplies the input vector to give the weight derivatives. For the connection from the noon return to the first hidden unit, the derivative is 0.284380. A simple step with rate 0.1 changes the weight from 1 to 0.971562 and gives a new activation of 0.488625 when the other weights stay fixed.',
        pt: 'A derivada da ReLU zera o gradiente onde a pré-ativação é nula ou negativa. O gradiente restante multiplica o vetor de entrada para dar as derivadas dos pesos. Para a conexão do retorno das 12h00 à primeira unidade oculta, a derivada é 0,284380. Um passo simples com taxa 0,1 muda o peso de 1 para 0,971562 e produz ativação de 0,488625 com os demais pesos fixos.',
      },
      {
        en: 'AdamW uses bias-corrected gradient moments and decoupled weight decay. Each network has its own optimizer state. The hidden representation is recalculated after updating the encoder weights.',
        pt: 'O AdamW usa momentos do gradiente corrigidos pelo viés inicial e decaimento desacoplado dos pesos. Cada rede tem seu próprio estado de otimização. A representação oculta é recalculada após a atualização dos pesos do encoder.',
      },
    ],
    equations: ['∂ℒᵢ/∂ωₖ = 0  (i ≠ k)', '∂ℒₖ/∂Vₖ = δₖHₖᵀ', 'gₖ = ∂ℒₖ/∂Hₖ = Vₖᵀδₖ', 'δ⁽¹⁾ = gₖ ⊙ 𝟙[uₖ > 0]', '∇ₐℒₖ = δ⁽¹⁾vᵀ'],
  },
  {
    id: 'descent',
    title: { en: 'The geometry of a gradient step', pt: 'A geometria do passo de gradiente' },
    paragraphs: [
      {
        en: 'For J(u) = u²/2, rate 0.4 and initial u = 2, the first step lowers the loss from 2 to 0.72. With two parameters, J(u,v) = (u² + 2v²)/2. Rate 0.35 contracts u by 0.65 and v by 0.30 each step, and the path converges to (0, 0).',
        pt: 'Para J(u) = u²/2, taxa 0,4 e u inicial igual a 2, o primeiro passo reduz a perda de 2 para 0,72. Com dois parâmetros, J(u,v) = (u² + 2v²)/2. A taxa 0,35 contrai u por um fator de 0,65 e v por um fator de 0,30 a cada passo, e a trajetória converge para (0, 0).',
      },
      {
        en: 'At (1, 0.5), the tangent plane P(u,v) = u + v − 0.75 predicts 0.05 after a step of size 0.35. The true quadratic is 0.23375 at the same coordinates. The difference of 0.18375 measures the curvature term for that step.',
        pt: 'Em (1 · 0,5), o plano tangente P(u,v) = u + v − 0,75 prevê 0,05 após um passo com taxa 0,35. A quadrática vale 0,23375 nas mesmas coordenadas. A diferença de 0,18375 mede o termo de curvatura desse passo.',
      },
    ],
    equations: ['ωⱼ₊₁ = ωⱼ − η∇ℒ(ωⱼ)', '∇J(u,v) = (u, 2v)ᵀ'],
  },
  {
    id: 'head-loss',
    title: { en: 'The exact loss surface of one head', pt: 'A superfície exata da perda de uma cabeça' },
    paragraphs: [
      {
        en: 'Freeze H₁₀ and take a gradient step on all weights and biases of the 10-minute head with rate 0.1. The new logits are approximately (0.195978, 0.904022). The probability of class 1 drops to 66.9969% and the loss for the true class 0 drops from 1.241154 to 1.108568.',
        pt: 'Congele H₁₀ e aplique um passo de gradiente com taxa 0,1 a todos os pesos e vieses da cabeça de 10 minutos. Os novos logits são aproximadamente (0,195978 · 0,904022). A probabilidade da classe 1 cai para 66,9969%, e a perda para a classe verdadeira 0 passa de 1,241154 para 1,108568.',
      },
      {
        en: 'The 3D exercise below varies only two weights of the class-1 neuron with all other parameters and the input held fixed. Starting from (1, 1), rate 0.4 moves along the gradient of the exact single-sample loss. The Hessian has rank one, so directions perpendicular to (0.5, 0.3) leave the loss unchanged. In the full plane the loss approaches zero as the margin tends to negative infinity.',
        pt: 'O exercício 3D abaixo varia apenas dois pesos do neurônio da classe 1 com os demais parâmetros e a entrada fixos. Partindo de (1, 1), a taxa 0,4 acompanha o gradiente da perda exata de uma amostra. A Hessiana tem posto um, de modo que direções perpendiculares a (0,5 · 0,3) preservam a perda. No plano todo, a perda tende a zero quando a margem tende a menos infinito.',
      },
    ],
    equations: ['d = 0.5u + 0.3v + 0.1', 'ℒ(u,v) = ln(1 + exp(d))', '∇ℒ(u,v) = σ(d)(0.5, 0.3)ᵀ'],
  },
];
