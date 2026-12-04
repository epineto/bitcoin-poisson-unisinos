// Intervalos reais: histograma e QQ-plot contra a Exponencial (média ajustável), com leitura simples de média, desvio e mediana.
import { $, css, fmt, fmtInt, slider } from './util.js';
import { quadro, linha, legenda, ligar } from './graf.js';
import { Exponencial as M } from '../core/dist.js';
import { histograma, pontosQQ, quantil } from '../core/estat.js';
import { t, onLang } from './i18n.js';

export function iniciarIntervalos(S) {
  const ord = S.ord, n = ord.length;
  const mObs = S.mu, dpObs = Math.sqrt(ord.reduce((s, v) => s + (v - mObs) ** 2, 0) / (n - 1)), medObs = quantil(ord, 0.5);
  let pars = [mObs];   // média da Exponencial, em segundos

  const p1 = $('#int-p1');
  p1.value = (mObs / 60).toFixed(2);   // o navegador ajusta ao passo do controle
  slider('int-p1', (v) => fmt(v, 2), (v) => { pars = [v * 60]; atualizar(); });
  const larg = slider('int-bins', (v) => `${fmt(v, 1)} min`, () => desenhar());
  const hist = $('#int-hist'), qq = $('#int-qq');

  function desenharHist() {
    const w = larg(), nb = Math.floor(60 / w), cont = histograma(Array.from(ord, (v) => v / 60), 0, nb * w, nb);
    const dens = cont.cont.map((c) => c / (n * w));
    const xs = Array.from({ length: 241 }, (_, i) => i / 4), ys = xs.map((x) => M.pdf(x * 60, pars) * 60);
    const ymax = Math.max(...dens, ...ys.filter((v) => Number.isFinite(v) && v < 1)) * 1.1;
    const q = quadro(hist, { xlim: [0, nb * w], ylim: [0, ymax], xlabel: t('sim.ax.x'), ylabel: t('int.ax.dens'), yfmt: (v) => fmt(v, 2), xticks: [0, 10, 20, 30, 40, 50, 60].filter((v) => v <= nb * w) });
    hist.__q = q; hist.__d = { dens, w, nb };
    const { ctx } = q, bw = q.X(w) - q.X(0);
    ctx.fillStyle = css('--c-obs'); ctx.globalAlpha = 0.75;
    dens.forEach((d, i) => ctx.fillRect(q.X(i * w) + 1, q.Y(d), Math.max(1, bw - 2), q.Y(0) - q.Y(d)));
    ctx.globalAlpha = 1;
    linha(q, xs, ys, { cor: css('--c-mod'), largura: 3 });
    legenda(q, [{ nome: t('int.leg.reais'), cor: css('--c-obs'), tipo: 'caixa' }, { nome: t('int.leg.modelo'), cor: css('--c-mod') }]);
  }
  function desenharQQ() {
    const pts = pontosQQ(ord, (p) => M.ppf(p, pars)).map((p) => ({ p: p.p, emp: p.emp / 60, mod: p.mod / 60 }));
    const lim = Math.ceil(Math.max(...pts.map((p) => p.emp)) / 10) * 10;
    const q = quadro(qq, { xlim: [0, lim], ylim: [0, lim], xlabel: t('int.ax.qqx'), ylabel: t('int.ax.qqy'), L: 50 });
    qq.__q = q; qq.__pts = pts;
    const { ctx } = q;
    linha(q, [0, lim], [0, lim], { cor: css('--g-eixo'), largura: 2, tracejado: [6, 4] });
    ctx.save(); ctx.beginPath(); ctx.rect(q.L, q.T, q.w - q.L - q.R, q.h - q.T - q.B); ctx.clip();
    ctx.fillStyle = css('--c-obs'); ctx.strokeStyle = css('--cartao'); ctx.lineWidth = 1;
    for (const p of pts) { ctx.beginPath(); ctx.arc(q.X(p.mod), q.Y(p.emp), 3.2, 0, 7); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    legenda(q, [{ nome: t('int.leg.q'), cor: css('--c-obs'), tipo: 'caixa' }, { nome: t('int.leg.diag'), cor: css('--g-eixo'), tracejado: [6, 4] }]);
  }
  const desenhar = () => { desenharHist(); desenharQQ(); };
  function atualizar() {
    const mm = M.media(pars) / 60, mdPrev = M.ppf(0.5, pars) / 60, o = (v) => `${fmt(v / 60, 2)} min`;
    $('#int-hud').innerHTML = [[t('int.hud.mo'), o(mObs)], [t('int.hud.mm'), `${fmt(mm, 2)} min`], [t('int.hud.so'), o(dpObs)], [t('int.hud.sm'), `${fmt(mm, 2)} min`], [t('int.hud.mdo'), o(medObs)], [t('int.hud.mdm'), `${fmt(mdPrev, 2)} min`]]
      .map(([x, y]) => `<div><dt>${x}</dt><dd>${y}</dd></div>`).join('');
    $('#int-leitura').textContent = Math.abs(mm - mObs / 60) < 0.3
      ? t('int.l.ok', { mo: fmt(mObs / 60, 2), dp: fmt(dpObs / 60, 2), a: fmt(medObs / 60, 1), b: fmt(mdPrev, 1) })
      : t('int.l.dif', { m: fmt(mm, 2), mo: fmt(mObs / 60, 2) });
    desenhar();
  }

  ligar(hist, desenharHist, (px, q) => {
    const d = hist.__d; if (!q || !d) return null;
    const i = Math.floor(((px - q.L) / (q.w - q.L - q.R)) * d.nb); if (i < 0 || i >= d.nb) return null;
    const esp = n * (M.cdf((i + 1) * d.w * 60, pars) - M.cdf(i * d.w * 60, pars)), obs = d.dens[i] * n * d.w;
    return { x: q.X((i + 0.5) * d.w), html: `<b>${t('g.faixa', { a: fmt(i * d.w, 1), b: fmt((i + 1) * d.w, 1) })} min</b>${t('int.dica.real')}: <b style="display:inline">${fmtInt(obs)}</b><br>${t('int.dica.mod')}: <b style="display:inline">${fmt(esp, 1)}</b>` };
  });
  ligar(qq, desenharQQ, (px, q) => {
    const pts = qq.__pts; if (!q || !pts) return null;
    let b = 0;
    for (let i = 1; i < pts.length; i++) if (Math.abs(q.X(pts[i].mod) - px) < Math.abs(q.X(pts[b].mod) - px)) b = i;
    const p = pts[b];
    return { x: q.X(p.mod), html: `<b>${t('int.dica.q', { p: fmt(p.p * 100, 2) })}</b>${t('int.dica.real')}: <b style="display:inline">${fmt(p.emp, 1)} min</b><br>${t('int.dica.mod')}: <b style="display:inline">${fmt(p.mod, 1)} min</b>` };
  });

  onLang(atualizar);   // a média e a largura das barras escolhidas ficam como estão
  atualizar();
  return { ativar: desenhar, __estado: () => ({ media: pars[0] / 60 }) };
}
