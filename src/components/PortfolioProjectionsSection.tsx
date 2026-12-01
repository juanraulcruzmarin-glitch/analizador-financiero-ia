import { useState } from 'react';
import { AlertTriangle, Info } from 'lucide-react';
import type { PortfolioProjections, ScenarioKey } from '../types/portfolio.ts';
import {
  formatBeta,
  formatCOP,
  formatCompactCOP,
  formatPercentSigned,
  formatSignedCOP,
} from '../utils/formatters.ts';

interface PortfolioProjectionsSectionProps {
  projections: PortfolioProjections;
}

const SCENARIO_STYLE: Record<
  ScenarioKey,
  {
    stroke: string;
    rateClass: string;
    gainClass: string;
    subtitle: string;
  }
> = {
  pessimistic: {
    stroke: '#B45309',
    rateClass: 'text-amber-700',
    gainClass: 'text-amber-800',
    subtitle: 'Mercado desfavorable',
  },
  neutral: {
    stroke: '#047857',
    rateClass: 'text-emerald-700',
    gainClass: 'text-emerald-700',
    subtitle: 'Escenario moderado',
  },
  optimistic: {
    stroke: '#0F172A',
    rateClass: 'text-slate-900',
    gainClass: 'text-emerald-700',
    subtitle: 'Mercado favorable',
  },
};

export function PortfolioProjectionsSection({ projections }: PortfolioProjectionsSectionProps) {
  const { initialInvestmentCop, horizonYears, scenarios, betaAnalysis, dataSourceNote, disclaimer } =
    projections;

  const [hoveredYear, setHoveredYear] = useState<number>(horizonYears);

  // SVG Chart dimensions
  const svgW = 720;
  const svgH = 270;
  const padL = 78;
  const padR = 24;
  const padT = 20;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const allValues = [
    initialInvestmentCop,
    ...scenarios.flatMap((s) => s.yearlyValues.map((pt) => pt.valueCop)),
  ];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues);
  const minVal = Math.max(0, Math.floor(rawMin * 0.9));
  const maxVal = Math.max(minVal + 1, Math.ceil(rawMax * 1.06));

  const xForYear = (year: number) =>
    padL + (horizonYears > 0 ? (year / horizonYears) * plotW : plotW / 2);

  const yForValue = (val: number) =>
    padT + plotH - ((val - minVal) / (maxVal - minVal)) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const val = minVal + t * (maxVal - minVal);
    return { val, y: yForValue(val) };
  });

  const xTickStep = horizonYears <= 6 ? 1 : horizonYears <= 14 ? 2 : 5;
  const xTicks: number[] = [];
  for (let y = 0; y <= horizonYears; y += xTickStep) {
    xTicks.push(y);
  }
  if (xTicks[xTicks.length - 1] !== horizonYears) {
    xTicks.push(horizonYears);
  }

  const activeYear = Math.min(horizonYears, Math.max(0, hoveredYear));

  // Sum of displayed contributions for verification display
  const betaContributionSum = betaAnalysis.isReliable
    ? betaAnalysis.stockBetas.reduce((acc, b) => acc + (b.weightedContribution ?? 0), 0)
    : null;

  return (
    <section id="proyecciones" className="pt-8 border-t border-slate-200 space-y-8">
      {/* Section Header */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2">
        <div>
          <p className="text-xs font-medium text-emerald-700 mb-1">
            Proyección hipotética a {horizonYears} {horizonYears === 1 ? 'año' : 'años'} · Fórmula: VF = Capital × (1 + r)ⁿ
          </p>
          <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
            Proyección de rendimiento y Beta del portafolio
          </h3>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500">
          Capital inicial: {formatCOP(initialInvestmentCop)}
        </span>
      </div>

      {/* 1. Three Scenario Comparison Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {scenarios.map((scenario) => {
          const style = SCENARIO_STYLE[scenario.key];
          const isPositiveGain = scenario.estimatedGainLossCop >= 0;

          return (
            <article
              key={scenario.key}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-2 border-b border-slate-100 pb-3">
                  <div>
                    <h4 className="text-base font-bold text-slate-900">{scenario.label}</h4>
                    <p className="text-xs text-slate-500">{style.subtitle} · Supuesto estimado</p>
                  </div>
                  <span
                    className={`text-base font-bold font-mono tabular-nums ${style.rateClass}`}
                  >
                    {formatPercentSigned(scenario.annualReturnPercent)} / año
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div>
                    <span className="block text-xs text-slate-500">
                      Valor proyectado en {scenario.horizonYears}{' '}
                      {scenario.horizonYears === 1 ? 'año' : 'años'}
                    </span>
                    <span className="block text-2xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                      {formatCOP(scenario.projectedValueCop)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 text-xs pt-1">
                    <span className="text-slate-500">Ganancia / pérdida estimada</span>
                    <span
                      className={`font-mono tabular-nums font-semibold ${
                        isPositiveGain ? 'text-emerald-700' : 'text-red-700'
                      }`}
                    >
                      {formatSignedCOP(scenario.estimatedGainLossCop)}
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between gap-3 text-xs">
                    <span className="text-slate-500">Horizonte aplicado</span>
                    <span className="font-mono tabular-nums text-slate-700 font-medium">
                      {scenario.horizonYears} {scenario.horizonYears === 1 ? 'año' : 'años'}
                    </span>
                  </div>
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-1">
                <p className="text-xs text-slate-600 leading-relaxed">{scenario.description}</p>
                <p className="text-xs text-slate-500 leading-relaxed">{scenario.assumptionBasis}</p>
              </div>
            </article>
          );
        })}
      </div>

      {/* 2. Projected Portfolio Value Comparison Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h4 className="text-base font-semibold text-slate-900">
              Comparación de valor proyectado por escenario (COP)
            </h4>
            <p className="text-xs text-slate-500 mt-0.5">
              Pasa el cursor o toca un año para comparar el crecimiento compuesto acumulado.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            {scenarios.map((s) => (
              <div key={s.key} className="flex items-center gap-1.5">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: SCENARIO_STYLE[s.key].stroke }}
                  aria-hidden="true"
                />
                <span>
                  {s.label} ({formatPercentSigned(s.annualReturnPercent)})
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Readout Bar for Hovered Year */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-50 border border-slate-200/80 rounded-lg px-4 py-3 text-xs">
          <div>
            <span className="block text-slate-500">Año observado</span>
            <span className="font-mono tabular-nums font-bold text-slate-900 text-sm">
              Año {activeYear} de {horizonYears}
            </span>
          </div>
          {scenarios.map((s) => {
            const pt = s.yearlyValues.find((v) => v.year === activeYear) ?? s.yearlyValues[0];
            return (
              <div key={s.key}>
                <span className="block text-slate-500">{s.label}</span>
                <span className="font-mono tabular-nums font-semibold text-slate-900 text-sm">
                  {formatCOP(pt.valueCop)}
                </span>
              </div>
            );
          })}
        </div>

        <div className="w-full overflow-x-auto">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            className="w-full min-w-[540px] h-auto select-none"
            role="img"
            aria-label="Gráfico comparativo de crecimiento compuesto en escenarios pesimista, neutral y positivo"
          >
            {/* Horizontal grid lines */}
            {yTicks.map((tick, idx) => (
              <g key={idx}>
                <line
                  x1={padL}
                  x2={svgW - padR}
                  y1={tick.y}
                  y2={tick.y}
                  stroke="#E2E8F0"
                  strokeWidth="1"
                />
                <text
                  x={padL - 10}
                  y={tick.y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[11px] font-mono"
                >
                  {formatCompactCOP(tick.val)}
                </text>
              </g>
            ))}

            {/* Initial Capital Baseline */}
            <line
              x1={padL}
              x2={svgW - padR}
              y1={yForValue(initialInvestmentCop)}
              y2={yForValue(initialInvestmentCop)}
              stroke="#94A3B8"
              strokeWidth="1.25"
              strokeDasharray="4 4"
            />

            {/* X-axis ticks */}
            {xTicks.map((yr) => (
              <text
                key={yr}
                x={xForYear(yr)}
                y={svgH - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[11px] font-mono"
              >
                {yr === 0 ? 'Hoy' : `Año ${yr}`}
              </text>
            ))}

            {/* Active Year Vertical Guide */}
            <line
              x1={xForYear(activeYear)}
              x2={xForYear(activeYear)}
              y1={padT}
              y2={padT + plotH}
              stroke="#CBD5E1"
              strokeWidth="1"
              strokeDasharray="3 3"
            />

            {/* Scenario Lines */}
            {scenarios.map((scenario) => {
              const color = SCENARIO_STYLE[scenario.key].stroke;
              const pointsAttr = scenario.yearlyValues
                .map((pt) => `${xForYear(pt.year).toFixed(1)},${yForValue(pt.valueCop).toFixed(1)}`)
                .join(' ');
              const activePt =
                scenario.yearlyValues.find((pt) => pt.year === activeYear) ??
                scenario.yearlyValues[0];

              return (
                <g key={scenario.key}>
                  <polyline
                    fill="none"
                    stroke={color}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={pointsAttr}
                  />
                  <circle
                    cx={xForYear(activePt.year)}
                    cy={yForValue(activePt.valueCop)}
                    r="4.5"
                    fill="#FFFFFF"
                    stroke={color}
                    strokeWidth="2.5"
                  />
                </g>
              );
            })}

            {/* Interactive Hover Columns for every year */}
            {Array.from({ length: horizonYears + 1 }, (_, yr) => {
              const colW = horizonYears > 0 ? plotW / horizonYears : plotW;
              const cx = xForYear(yr);
              return (
                <rect
                  key={yr}
                  x={Math.max(padL, cx - colW / 2)}
                  y={padT}
                  width={Math.max(10, colW)}
                  height={plotH}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredYear(yr)}
                  onClick={() => setHoveredYear(yr)}
                />
              );
            })}
          </svg>
        </div>

        <p className="text-xs text-slate-500">{dataSourceNote}</p>
      </div>

      {/* 3. Portfolio Beta Analysis & 5-Stock Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Overall Portfolio Beta Card */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-base font-semibold text-slate-900">Beta del portafolio</h4>
            <span className="text-xs text-slate-500">
              Referencia: {betaAnalysis.benchmarkName} (1,00)
            </span>
          </div>

          {betaAnalysis.isReliable && betaAnalysis.portfolioBeta !== null ? (
            <>
              <div className="py-4 border-y border-slate-100 flex items-baseline justify-between gap-4">
                <div>
                  <span className="block text-xs text-slate-500 mb-1">
                    Beta ponderada total
                  </span>
                  <span className="text-4xl font-bold font-mono tabular-nums text-slate-900">
                    {formatBeta(betaAnalysis.portfolioBeta)}
                  </span>
                </div>
                <div className="text-right">
                  <span className="block text-xs text-slate-500 mb-1">Volatilidad relativa</span>
                  <span
                    className={`text-sm font-semibold ${
                      betaAnalysis.volatilityComparison === 'higher'
                        ? 'text-amber-700'
                        : betaAnalysis.volatilityComparison === 'lower'
                          ? 'text-emerald-700'
                          : 'text-slate-900'
                    }`}
                  >
                    {betaAnalysis.volatilityComparisonLabel}
                  </span>
                </div>
              </div>

              <p className="text-sm text-slate-600 leading-relaxed">{betaAnalysis.explanation}</p>

              <p className="text-xs text-slate-500 leading-relaxed">
                Fórmula: Beta del portafolio = Σ (Peso de la acción × Beta individual) frente a retornos
                mensuales de 5 años del {betaAnalysis.benchmarkName}.
              </p>
            </>
          ) : (
            <div className="p-4 rounded-lg bg-amber-50 border border-amber-200 text-sm text-amber-950 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                <span>No se puede calcular la Beta con precisión</span>
              </div>
              <p className="text-xs leading-relaxed text-amber-900">
                {betaAnalysis.unavailableReason}
              </p>
              <p className="text-xs leading-relaxed text-slate-700">{betaAnalysis.explanation}</p>
            </div>
          )}
        </div>

        {/* Right: Per-Stock Beta Contribution Table */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex items-baseline justify-between gap-2">
            <h4 className="text-base font-semibold text-slate-900">
              Contribución individual a la Beta
            </h4>
            <span className="text-xs text-slate-500">5 acciones · Peso × Beta</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-sm border-collapse">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 text-left">
                  <th className="py-2.5 pr-3 font-medium">Acción</th>
                  <th className="py-2.5 px-3 font-medium text-right">Peso</th>
                  <th className="py-2.5 px-3 font-medium text-right">Beta ind.</th>
                  <th className="py-2.5 px-3 font-medium text-right">Aporte</th>
                  <th className="py-2.5 pl-3 font-medium text-right">Historial</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {betaAnalysis.stockBetas.map((item) => (
                  <tr key={item.ticker} className="hover:bg-slate-50/70">
                    <td className="py-3 pr-3">
                      <div className="font-mono font-semibold text-slate-900 text-xs sm:text-sm">
                        {item.ticker}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[160px]">
                        {item.companyName}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                      {item.weightPercent}%
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-medium text-slate-900">
                      {item.beta !== null ? formatBeta(item.beta) : 'No disp.'}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                      {item.weightedContribution !== null
                        ? item.weightedContribution.toFixed(3).replace('.', ',')
                        : '—'}
                    </td>
                    <td className="py-3 pl-3 text-right text-xs text-slate-500 whitespace-nowrap">
                      {item.statusNote}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="border-t border-slate-200 font-semibold text-slate-900 bg-slate-50/60">
                  <td className="py-3 pr-3 text-xs">Total del portafolio</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs">100%</td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-xs text-slate-500">
                    S&P 500 = 1,00
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {betaContributionSum !== null
                      ? formatBeta(Number(betaContributionSum.toFixed(2)))
                      : 'No disp.'}
                  </td>
                  <td className="py-3 pl-3 text-right text-xs text-slate-500">
                    {betaAnalysis.isReliable ? 'Cálculo verificado' : 'Datos incompletos'}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      </div>

      {/* 4. Explicit Hypothetical Disclaimer */}
      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex items-start gap-2.5 text-xs text-slate-600 leading-relaxed">
        <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
        <p>{disclaimer}</p>
      </div>
    </section>
  );
}
