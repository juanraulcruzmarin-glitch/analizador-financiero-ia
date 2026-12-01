import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import type { GeneratedPortfolio } from '../types/portfolio.ts';
import {
  formatCOP,
  getAgeStageLabel,
  getHorizonLabel,
  getObjectiveLabel,
  getRiskShortLabel,
} from '../utils/formatters.ts';
import { EmergencyWarningBanner } from './EmergencyWarningBanner.tsx';
import { PortfolioChart } from './PortfolioChart.tsx';
import { PortfolioProjectionsSection } from './PortfolioProjectionsSection.tsx';
import { StockCardList } from './StockCardList.tsx';

interface PortfolioDashboardProps {
  portfolio: GeneratedPortfolio;
  onEditProfile: () => void;
}

export function PortfolioDashboard({ portfolio, onEditProfile }: PortfolioDashboardProps) {
  const [activeTicker, setActiveTicker] = useState<string | null>(null);
  const [acknowledgedCritical, setAcknowledgedCritical] = useState(false);

  const { profileSnapshot, financialHealth, stocks, sectorBreakdown, projections } = portfolio;
  const requiresCriticalAck = financialHealth.warningLevel === 'critical';
  const showRecommendations = !requiresCriticalAck || acknowledgedCritical;

  return (
    <section id="portafolio" className="py-10 border-t border-slate-200 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-emerald-700 mb-1">
            Portafolio generado · {getObjectiveLabel(profileSnapshot.objective)}
          </p>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
            {portfolio.strategyTitle}
          </h2>
        </div>
        <button
          type="button"
          onClick={onEditProfile}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
        >
          Modificar datos del perfil
        </button>
      </div>

      {/* Warning FIRST if insufficient savings or no emergency fund */}
      <EmergencyWarningBanner
        health={financialHealth}
        requiresAck={requiresCriticalAck}
        acknowledged={acknowledgedCritical}
        onAcknowledge={() => setAcknowledgedCritical(true)}
      />

      {showRecommendations && (
        <>
          {/* 4-column KPI Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <span className="block text-xs text-slate-500 mb-1">Capital asignado</span>
              <span className="block text-2xl font-bold font-mono tabular-nums text-slate-900">
                {formatCOP(profileSnapshot.availableCapitalCop)}
              </span>
              <span className="block text-xs text-slate-500 mt-1">
                Distribuido al 100% en 5 acciones
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <span className="block text-xs text-slate-500 mb-1">Perfil de riesgo</span>
              <span className="block text-2xl font-bold text-slate-900">
                {getRiskShortLabel(profileSnapshot.riskTolerance)}
              </span>
              <span className="block text-xs text-slate-500 mt-1">
                {getObjectiveLabel(profileSnapshot.objective)}
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <span className="block text-xs text-slate-500 mb-1">Estrategia por edad y plazo</span>
              <span className="block text-2xl font-bold font-mono tabular-nums text-slate-900">
                {profileSnapshot.age} años · {profileSnapshot.horizonYears}a
              </span>
              <span className="block text-xs text-slate-500 mt-1">
                {getAgeStageLabel(profileSnapshot.age)} · {getHorizonLabel(profileSnapshot.horizonYears)}
              </span>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5">
              <span className="block text-xs text-slate-500 mb-1">Diversificación sectorial</span>
              <span className="block text-2xl font-bold font-mono tabular-nums text-slate-900">
                {sectorBreakdown.length} sectores
              </span>
              <span className="block text-xs text-slate-500 mt-1">
                Exposición equilibrada en {stocks.length} compañías
              </span>
            </div>
          </div>

          {/* Age-based strategy & summary */}
          <div
            id="estrategia"
            className="bg-white border border-slate-200 rounded-xl p-6 grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Estrategia según tu edad y horizonte
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{portfolio.ageStrategyAnalysis}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Enfoque del portafolio
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{portfolio.portfolioSummary}</p>
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 mb-2">
                Balance de sectores
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed">{portfolio.diversificationNote}</p>
            </div>
          </div>

          {/* Interactive Distribution Chart & Sector Diversification */}
          <PortfolioChart
            stocks={stocks}
            sectorBreakdown={sectorBreakdown}
            totalCapitalCop={profileSnapshot.availableCapitalCop}
            activeTicker={activeTicker}
            onSelectTicker={setActiveTicker}
          />

          {/* 5 Stock Details */}
          <StockCardList
            stocks={stocks}
            totalCapitalCop={profileSnapshot.availableCapitalCop}
            activeTicker={activeTicker}
            onSelectTicker={setActiveTicker}
          />

          {/* Performance Projections & Portfolio Beta */}
          {projections && <PortfolioProjectionsSection projections={projections} />}

          {/* Risk & Transparency Notice */}
          <div className="bg-slate-100/80 border border-slate-200 rounded-xl p-5 flex items-start gap-3 text-xs text-slate-600 leading-relaxed">
            <ShieldCheck className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold text-slate-900">
                Comunicación clara de riesgos y uso responsable
              </p>
              <p>{portfolio.riskCommunication}</p>
              <p>
                ProFinances no garantiza rendimientos futuros ni muestra cotizaciones en tiempo real. Antes de
                ejecutar operaciones reales desde Colombia, verifica los precios vigentes, comisiones de tu
                bróker y tasa de cambio USD/COP del día.
              </p>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
