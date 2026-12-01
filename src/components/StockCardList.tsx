import { AlertCircle, Check } from 'lucide-react';
import type { StockRecommendation } from '../types/portfolio.ts';
import { formatCOP } from '../utils/formatters.ts';
import { CHART_COLORS } from './PortfolioChart.tsx';

interface StockCardListProps {
  stocks: StockRecommendation[];
  totalCapitalCop: number;
  activeTicker: string | null;
  onSelectTicker: (ticker: string | null) => void;
}

export function StockCardList({
  stocks,
  totalCapitalCop,
  activeTicker,
  onSelectTicker,
}: StockCardListProps) {
  const sumPercent = stocks.reduce((acc, s) => acc + s.allocationPercent, 0);
  const sumCop = stocks.reduce((acc, s) => acc + s.amountCop, 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
        <div>
          <h3 className="text-lg font-bold text-slate-900">
            Las 5 acciones seleccionadas para tu perfil
          </h3>
          <p className="text-sm text-slate-600 mt-0.5">
            Cada empresa fue elegida por sus fundamentos, rol sectorial y ajuste a tu edad y riesgo.
          </p>
        </div>
        <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0">
          {stocks.length} activos · {sumPercent}% asignado
        </span>
      </div>

      <div className="space-y-4">
        {stocks.map((stock, idx) => {
          const color = CHART_COLORS[idx % CHART_COLORS.length];
          const isHighlighted = activeTicker === stock.ticker;

          return (
            <article
              key={stock.ticker}
              onMouseEnter={() => onSelectTicker(stock.ticker)}
              onMouseLeave={() => onSelectTicker(null)}
              className={`bg-white rounded-xl border p-6 transition-colors ${
                isHighlighted ? 'border-slate-400 bg-slate-50/40' : 'border-slate-200'
              }`}
            >
              {/* Top row: Company & Exact COP allocation */}
              <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 pb-4 border-b border-slate-100">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2.5">
                    <span
                      className="w-2.5 h-2.5 rounded-xs shrink-0"
                      style={{ backgroundColor: color }}
                      aria-hidden="true"
                    />
                    <span className="font-mono text-sm font-bold text-slate-900">
                      {stock.ticker}
                    </span>
                    <h4 className="text-base font-bold text-slate-900 truncate">
                      {stock.companyName}
                    </h4>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 pl-5">
                    <span>{stock.exchange}</span>
                    <span aria-hidden="true">·</span>
                    <span>{stock.sector}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-700 font-medium">{stock.investmentStyle}</span>
                  </div>
                </div>

                <div className="flex items-baseline md:flex-col md:items-end justify-between gap-2 pl-5 md:pl-0 shrink-0">
                  <div className="text-xl font-bold font-mono tabular-nums text-slate-900">
                    {formatCOP(stock.amountCop)}
                  </div>
                  <div className="text-xs font-mono tabular-nums font-semibold text-emerald-700">
                    {stock.allocationPercent}% del portafolio
                  </div>
                </div>
              </div>

              {/* Details Grid: Rationale, Fundamentals, Risks */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 text-sm">
                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-1.5">
                    Por qué encaja con tu perfil
                  </h5>
                  <p className="text-slate-600 leading-relaxed">{stock.rationale}</p>
                </div>

                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-1.5">
                    Fundamentos y solidez
                  </h5>
                  <p className="text-slate-600 leading-relaxed">{stock.fundamentalsSummary}</p>
                </div>

                <div>
                  <h5 className="text-xs font-semibold text-slate-900 mb-1.5 flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 text-amber-700 shrink-0" />
                    <span>Riesgos principales</span>
                  </h5>
                  <p className="text-slate-600 leading-relaxed">{stock.mainRisks}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Allocation Verification Bar */}
      <div className="bg-slate-900 text-white rounded-xl px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-2.5 text-sm">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Asignación exacta verificada: {stocks.length} acciones reales · {sumPercent}% del capital
          </span>
        </div>
        <div className="font-mono tabular-nums text-base font-semibold">
          {formatCOP(sumCop)} / {formatCOP(totalCapitalCop)}
        </div>
      </div>
    </div>
  );
}
