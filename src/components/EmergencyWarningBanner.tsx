import { AlertTriangle, ShieldAlert } from 'lucide-react';
import type { FinancialHealthAssessment } from '../types/portfolio.ts';
import { formatCOP } from '../utils/formatters.ts';

interface EmergencyWarningBannerProps {
  health: FinancialHealthAssessment;
  requiresAck: boolean;
  acknowledged: boolean;
  onAcknowledge: () => void;
}

export function EmergencyWarningBanner({
  health,
  requiresAck,
  acknowledged,
  onAcknowledge,
}: EmergencyWarningBannerProps) {
  if (!health.hasWarning) return null;

  const isCritical = health.warningLevel === 'critical';

  return (
    <div
      role="region"
      aria-label="Advertencia financiera previa"
      className={`rounded-xl border p-6 mb-8 ${
        isCritical ? 'bg-amber-50 border-amber-300 text-amber-950' : 'bg-amber-50/60 border-amber-200 text-slate-900'
      }`}
    >
      <div className="flex items-start gap-3.5">
        <div className="mt-0.5 shrink-0">
          {isCritical ? (
            <ShieldAlert className="w-6 h-6 text-amber-700" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-amber-700" />
          )}
        </div>
        <div className="flex-1 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-base font-bold text-slate-900">{health.warningTitle}</h3>
            <span className="text-xs font-medium text-amber-800">
              {isCritical ? 'Prioridad alta · Liquidez insuficiente' : 'Advertencia preventiva'}
            </span>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">{health.warningMessage}</p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-3 border-y border-amber-200/80 text-xs">
            <div>
              <span className="block text-slate-600">Excedente mensual</span>
              <span
                className={`font-mono tabular-nums text-sm font-semibold ${
                  health.monthlySurplusCop > 0 ? 'text-slate-900' : 'text-red-700'
                }`}
              >
                {formatCOP(health.monthlySurplusCop)}
              </span>
            </div>
            <div>
              <span className="block text-slate-600">Meses cubiertos hoy</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {health.emergencyMonthsCovered} meses
              </span>
            </div>
            <div>
              <span className="block text-slate-600">Meta mínima sugerida (3 meses)</span>
              <span className="font-mono tabular-nums text-sm font-semibold text-slate-900">
                {formatCOP(health.recommendedEmergencyFundCop)}
              </span>
            </div>
          </div>

          {health.actionSteps.length > 0 && (
            <ul className="space-y-1.5 text-sm text-slate-700 list-disc pl-5">
              {health.actionSteps.map((step, i) => (
                <li key={i}>{step}</li>
              ))}
            </ul>
          )}

          {requiresAck && !acknowledged && (
            <div className="pt-2">
              <button
                type="button"
                onClick={onAcknowledge}
                className="px-4 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
              >
                Entiendo los riesgos, ver simulación educativa de 5 acciones
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
