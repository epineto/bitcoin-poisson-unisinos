// Distribuições usadas no laboratório: Exponencial e Poisson (sem dependências). Verificadas contra o scipy em tests/.

/** Logaritmo de (x-1)! estendido a reais (aproximação de Lanczos, g = 7); usado na pmf da Poisson. */
const LG = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059,
  12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7];
export function lgamma(x) {
  if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgamma(1 - x);
  x -= 1;
  let a = LG[0];
  const t = x + 7.5;
  for (let i = 1; i < 9; i++) a += LG[i] / (x + i);
  return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a);
}

/** Exponencial com média `m` (taxa 1/m). */
export const Exponencial = {
  nome: 'Exponencial',
  pdf: (x, [m]) => (x < 0 ? 0 : Math.exp(-x / m) / m),
  cdf: (x, [m]) => (x <= 0 ? 0 : -Math.expm1(-x / m)),
  sf: (x, [m]) => (x <= 0 ? 1 : Math.exp(-x / m)),
  ppf: (p, [m]) => -Math.log1p(-p) * m,
  media: ([m]) => m,
};

export const MODELOS = { Exponencial };

/** Poisson: P(X = k) com média `mu`. */
export const poissonPmf = (k, mu) => (k < 0 || !Number.isInteger(k) ? 0 : Math.exp(k * Math.log(mu) - mu - lgamma(k + 1)));
export function poissonCdf(k, mu) {
  let s = 0;
  for (let i = 0; i <= k; i++) s += poissonPmf(i, mu);
  return Math.min(1, s);
}
