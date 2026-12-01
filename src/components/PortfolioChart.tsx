import type { SectorAllocation, StockRecommendation } from '../types/portfolio.ts';
import { formatCOP, formatCompactCOP } from '../utils/formatters.ts';

export const CHART_COLORS = ['#047857', '#0F172A', '#0369A1', '#B45309', '#475569'];

interface PortfolioChartProps {
  stocks: StockRecommendation[];
  sectorBreakdown: SectorAllocation[];
  totalCapitalCop: number;
  activeTicker: string | null;
  onSelectTicker: (ticker: string | null) => void;
}

export function PortfolioChart({
  stocks,
  sectorBreakdown,
  totalCapitalCop,
  activeTicker,
  onSelectTicker,
}: PortfolioChartProps) {
  const radius = 84;
  const strokeWidth = 28;
  const center = 112;
  const circumference = 2 * Math.PI * radius;

  let cumulativePercent = 0;
  const segments = stocks.map((stock, idx) => {
    const dashLength = (stock.allocationPercent / 100) * circumference;
    const dashOffset = -((cumulativePercent / 100) * circumference);
    cumulativePercent += stock.allocationPercent;
    return {
      stock,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      dashLength,
      dashOffset,
    };
  });

  const activeStock = stocks.find((s) => s.ticker === activeTicker) ?? null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Left: Interactive SVG Donut Chart */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex items-baseline justify-between mb-4">
          <h3 className="text-base font-semibold text-slate-900">Distribución del portafolio</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">5 acciones · 100%</span>
        </div>

        <div className="flex flex-col sm:flex-row items-center gap-6">
          <div className="relative shrink-0">
            <svg
              width="224"
              height="224"
              viewBox="0 0 224 224"
              role="img"
              aria-label="Gráfico circular de distribución del portafolio en 5 acciones"
              className="block"
            >
              <circle
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke="#F1F5F9"
                strokeWidth={strokeWidth}
              />
              <g transform={`rotate(-90 ${center} ${center})`}>
                {segments.map(({ stock, color, dashLength, dashOffset }) => {
                  const isSelected = activeTicker === stock.ticker;
                  const isDimmed = activeTicker !== null && !isSelected;
                  return (
                    <circle
                      key={stock.ticker}
                      cx={center}
                      cy={center}
                      r={radius}
                      fill="none"
                      stroke={color}
                      strokeWidth={isSelected ? strokeWidth + 4 : strokeWidth}
                      strokeDasharray={`${Math.max(0, dashLength - 2)} ${circumference}`}
                      strokeDashoffset={dashOffset}
                      opacity={isDimmed ? 0.35 : 1}
                      className="transition-opacity duration-150 cursor-pointer"
                      onMouseEnter={() => onSelectTicker(stock.ticker)}
                      onMouseLeave={() => onSelectTicker(null)}
                      onClick={() =>
                        onSelectTicker(activeTicker === stock.ticker ? null : stock.ticker)
                      }
                    />
                  );
                })}
              </g>
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center px-6">
              {activeStock ? (
                <>
                  <span className="text-xs font-mono font-semibold text-slate-500">
                    {activeStock.ticker}
                  </span>
                  <span className="text-xl font-bold font-mono tabular-nums text-slate-900">
                    {activeStock.allocationPercent}%
                  </span>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                    {formatCompactCOP(activeStock.amountCop)}
                  </span>
                </>
              ) : (
                <>
                  <span className="text-xs text-slate-500">Capital total</span>
                  <span className="text-lg font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                    {formatCompactCOP(totalCapitalCop)}
                  </span>
                  <span className="text-xs font-mono tabular-nums text-slate-500">100% asignado</span>
                </>
              )}
            </div>
          </div>

          <div className="w-full space-y-2.5">
            {segments.map(({ stock, color }) => {
              const isSelected = activeTicker === stock.ticker;
              return (
                <button
                  key={stock.ticker}
                  type="button"
                  onMouseEnter={() => onSelectTicker(stock.ticker)}
                  onMouseLeave={() => onSelectTicker(null)}
                  onClick={() =>
                    onSelectTicker(activeTicker === stock.ticker ? null : stock.ticker)
                  }
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-slate-100' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-xs font-semibold text-slate-900 shrink-0">
                      {stock.ticker}
                    </span>
                    <span className="text-xs text-slate-600 truncate">{stock.companyName}</span>
                  </div>
                  <div className="flex items-center gap-3 shrink-0 font-mono tabular-nums text-xs">
                    <span className="font-semibold text-slate-900">{stock.allocationPercent}%</span>
                    <span className="text-slate-500 hidden sm:inline">
                      {formatCOP(stock.amountCop)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Sector Diversification */}
      <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
        <div className="flex items-baseline justify-between">
          <h3 className="text-base font-semibold text-slate-900">Diversificación por sector</h3>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {sectorBreakdown.length} {sectorBreakdown.length === 1 ? 'sector' : 'sectores'}
          </span>
        </div>

        {/* Stacked proportional bar */}
        <div
          className="h-3.5 w-full rounded-md overflow-hidden flex bg-slate-100"
          role="img"
          aria-label="Barra proporcional de diversificación sectorial"
        >
          {sectorBreakdown.map((sec, idx) => (
            <div
              key={sec.sector}
              style={{
                width: `${sec.percent}%`,
                backgroundColor: CHART_COLORS[idx % CHART_COLORS.length],
              }}
              title={`${sec.sector}: ${sec.percent}%`}
              className="h-full border-r border-white last:border-r-0"
            />
          ))}
        </div>

        {/* Sector Table */}
        <div className="divide-y divide-slate-100">
          {sectorBreakdown.map((sec, idx) => (
            <div key={sec.sector} className="py-2.5 flex items-center justify-between gap-4 text-sm">
              <div className="flex items-center gap-2.5 min-w-0">
                <span
                  className="w-2.5 h-2.5 rounded-xs shrink-0"
                  style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                  aria-hidden="true"
                />
                <span className="font-medium text-slate-800 truncate">{sec.sector}</span>
              </div>
              <div className="flex items-center gap-4 shrink-0 font-mono tabular-nums text-xs sm:text-sm">
                <span className="text-slate-500">{formatCOP(sec.amountCop)}</span>
                <span className="font-semibold text-slate-900 w-10 text-right">{sec.percent}%</span>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
          <span>Suma verificada del portafolio</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900">
            100% · {formatCOP(totalCapitalCop)}
          </span>
        </div>
      </div>
    </div>
  );
}
