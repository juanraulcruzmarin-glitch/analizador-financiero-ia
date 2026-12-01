import { AlertTriangle, CheckCircle2, Info, Loader2, ShieldAlert } from 'lucide-react';
import type { InvestmentObjective, RiskTolerance, UserProfileInput } from '../types/portfolio.ts';
import {
  formatCOP,
  getAgeStageLabel,
  getHorizonLabel,
  getObjectiveLabel,
  getRiskLabel,
} from '../utils/formatters.ts';

interface ProfileFormProps {
  value: UserProfileInput;
  onChange: (next: UserProfileInput) => void;
  onSubmit: () => void;
  isLoading: boolean;
  error: string | null;
}

interface ProfilePreset {
  id: string;
  label: string;
  data: UserProfileInput;
}

const PRESETS: ProfilePreset[] = [
  {
    id: 'young-growth',
    label: 'Joven 24 años · Crecimiento',
    data: {
      age: 24,
      monthlyIncomeCop: 4_200_000,
      monthlyExpensesCop: 2_500_000,
      emergencyFundCop: 9_000_000,
      availableCapitalCop: 10_000_000,
      horizonYears: 12,
      riskTolerance: 'high',
      objective: 'capital_growth',
    },
  },
  {
    id: 'mid-balanced',
    label: 'Profesional 35 años · Mixto',
    data: {
      age: 35,
      monthlyIncomeCop: 7_500_000,
      monthlyExpensesCop: 4_800_000,
      emergencyFundCop: 18_000_000,
      availableCapitalCop: 25_000_000,
      horizonYears: 8,
      riskTolerance: 'moderate',
      objective: 'both',
    },
  },
  {
    id: 'conservative-dividends',
    label: 'Consolidado 56 años · Dividendos',
    data: {
      age: 56,
      monthlyIncomeCop: 9_000_000,
      monthlyExpensesCop: 5_200_000,
      emergencyFundCop: 30_000_000,
      availableCapitalCop: 40_000_000,
      horizonYears: 4,
      riskTolerance: 'low',
      objective: 'dividends',
    },
  },
  {
    id: 'no-emergency',
    label: 'Sin fondo de emergencia',
    data: {
      age: 23,
      monthlyIncomeCop: 2_600_000,
      monthlyExpensesCop: 2_350_000,
      emergencyFundCop: 600_000,
      availableCapitalCop: 3_000_000,
      horizonYears: 6,
      riskTolerance: 'moderate',
      objective: 'capital_growth',
    },
  },
];

function parseCopInput(raw: string): number {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return 0;
  return Number(digits);
}

function formatInputNumber(val: number): string {
  if (!val) return '';
  return new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 }).format(val);
}

export function ProfileForm({ value, onChange, onSubmit, isLoading, error }: ProfileFormProps) {
  const monthlySurplus = value.monthlyIncomeCop - value.monthlyExpensesCop;
  const savingsRate =
    value.monthlyIncomeCop > 0 ? Math.round((monthlySurplus / value.monthlyIncomeCop) * 100) : 0;
  const recommendedEmergency = Math.max(value.monthlyExpensesCop * 3, 1_500_000);
  const emergencyMonths =
    value.monthlyExpensesCop > 0
      ? Number((value.emergencyFundCop / value.monthlyExpensesCop).toFixed(1))
      : value.emergencyFundCop >= recommendedEmergency
        ? 6
        : Number((value.emergencyFundCop / 500_000).toFixed(1));

  const hasLiquidityAlert = monthlySurplus <= 0 || emergencyMonths < 3;
  const isCriticalLiquidity = monthlySurplus <= 0 || emergencyMonths < 1.5;

  const updateField = <K extends keyof UserProfileInput>(field: K, fieldVal: UserProfileInput[K]) => {
    onChange({ ...value, [field]: fieldVal });
  };

  return (
    <section id="perfil" className="pt-8 pb-10">
      <div className="mb-8 max-w-3xl">
        <p className="text-xs font-medium text-emerald-700 tracking-wide mb-2">
          Asesoría de portafolios para inversionistas en Colombia · Moneda base COP
        </p>
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance leading-tight">
          Construye tu portafolio personalizado de 5 acciones reales
        </h1>
        <p className="mt-3 text-base text-slate-600 leading-relaxed">
          Analizamos tu edad, flujo mensual, respaldo de emergencia, capital disponible y tolerancia al riesgo para
          diseñar una distribución exacta al 100% en pesos colombianos.
        </p>
      </div>

      {/* Quick Presets */}
      <div className="mb-6">
        <span className="block text-xs font-medium text-slate-500 mb-2">
          Perfiles de ejemplo para probar al instante
        </span>
        <div className="flex flex-wrap gap-2">
          {PRESETS.map((preset) => {
            const isActive =
              preset.data.age === value.age &&
              preset.data.availableCapitalCop === value.availableCapitalCop &&
              preset.data.riskTolerance === value.riskTolerance &&
              preset.data.emergencyFundCop === value.emergencyFundCop;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange(preset.data)}
                className={`px-3.5 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Form Inputs */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onSubmit();
          }}
          className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8"
        >
          {/* Group 1: Age & Cashflow */}
          <div>
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-3 mb-5">
              <h2 className="text-base font-semibold text-slate-900">
                1. Situación personal y flujo mensual
              </h2>
              <span className="text-xs text-slate-500">Cifras en pesos colombianos (COP)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              {/* Age */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="age-input" className="text-sm font-medium text-slate-700">
                    Edad actual
                  </label>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                    {value.age} años · {getAgeStageLabel(value.age)}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    id="age-range"
                    type="range"
                    min={18}
                    max={85}
                    value={value.age}
                    onChange={(e) => updateField('age', Number(e.target.value))}
                    aria-label="Seleccionar edad con deslizador"
                    className="w-full accent-emerald-700 cursor-pointer"
                  />
                  <input
                    id="age-input"
                    type="number"
                    min={18}
                    max={95}
                    value={value.age}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n)) updateField('age', Math.max(18, Math.min(95, n)));
                    }}
                    className="w-20 px-3 py-2 text-sm font-mono tabular-nums text-right border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </div>
              </div>

              {/* Monthly Income */}
              <div>
                <label htmlFor="income-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Ingresos mensuales netos (COP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-mono">
                    $
                  </span>
                  <input
                    id="income-input"
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(value.monthlyIncomeCop)}
                    onChange={(e) => updateField('monthlyIncomeCop', parseCopInput(e.target.value))}
                    placeholder="4.200.000"
                    className="w-full pl-7 pr-14 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                    COP
                  </span>
                </div>
              </div>

              {/* Monthly Expenses */}
              <div>
                <label htmlFor="expenses-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Gastos mensuales aproximados (COP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-mono">
                    $
                  </span>
                  <input
                    id="expenses-input"
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(value.monthlyExpensesCop)}
                    onChange={(e) => updateField('monthlyExpensesCop', parseCopInput(e.target.value))}
                    placeholder="2.500.000"
                    className="w-full pl-7 pr-14 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                    COP
                  </span>
                </div>
              </div>

              {/* Emergency Fund */}
              <div>
                <label htmlFor="emergency-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Fondo de emergencia actual (COP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-mono">
                    $
                  </span>
                  <input
                    id="emergency-input"
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(value.emergencyFundCop)}
                    onChange={(e) => updateField('emergencyFundCop', parseCopInput(e.target.value))}
                    placeholder="9.000.000"
                    className="w-full pl-7 pr-14 py-2 text-sm font-mono tabular-nums border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                    COP
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Ahorro líquido reservado aparte para imprevistos (distinto al capital a invertir).
                </p>
              </div>
            </div>
          </div>

          {/* Group 2: Capital & Investment Parameters */}
          <div>
            <div className="flex items-baseline justify-between border-b border-slate-100 pb-3 mb-5">
              <h2 className="text-base font-semibold text-slate-900">
                2. Capital y parámetros de inversión
              </h2>
              <span className="text-xs text-slate-500">Asignación exacta al 100%</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 mb-6">
              {/* Available Investment Capital */}
              <div>
                <label htmlFor="capital-input" className="block text-sm font-medium text-slate-700 mb-1.5">
                  Capital disponible para invertir (COP)
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-slate-400 font-mono">
                    $
                  </span>
                  <input
                    id="capital-input"
                    type="text"
                    inputMode="numeric"
                    value={formatInputNumber(value.availableCapitalCop)}
                    onChange={(e) => updateField('availableCapitalCop', parseCopInput(e.target.value))}
                    placeholder="10.000.000"
                    className="w-full pl-7 pr-14 py-2 text-sm font-mono tabular-nums font-medium text-slate-900 border border-slate-300 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 font-mono">
                    COP
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Monto único que vas a distribuir hoy entre las 5 acciones (no es tu salario).
                </p>
              </div>

              {/* Horizon */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="horizon-input" className="text-sm font-medium text-slate-700">
                    Horizonte de inversión
                  </label>
                  <span className="text-xs font-mono tabular-nums text-emerald-700 font-medium">
                    {value.horizonYears} {value.horizonYears === 1 ? 'año' : 'años'} · {getHorizonLabel(value.horizonYears)}
                  </span>
                </div>
                <div className="flex items-center gap-3 pt-1">
                  <input
                    id="horizon-range"
                    type="range"
                    min={1}
                    max={30}
                    value={value.horizonYears}
                    onChange={(e) => updateField('horizonYears', Number(e.target.value))}
                    aria-label="Seleccionar horizonte en años"
                    className="w-full accent-emerald-700 cursor-pointer"
                  />
                  <input
                    id="horizon-input"
                    type="number"
                    min={1}
                    max={40}
                    value={value.horizonYears}
                    onChange={(e) => {
                      const n = Number(e.target.value);
                      if (Number.isFinite(n)) updateField('horizonYears', Math.max(1, Math.min(40, n)));
                    }}
                    className="w-20 px-3 py-2 text-sm font-mono tabular-nums text-right border border-slate-200 rounded-lg focus:outline-none focus:border-emerald-700"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  Tiempo estimado en que no necesitarás retirar este capital.
                </p>
              </div>
            </div>

            {/* Risk Tolerance */}
            <div className="mb-6">
              <span className="block text-sm font-medium text-slate-700 mb-2">
                Tolerancia al riesgo
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'low',
                      title: 'Baja',
                      desc: 'Prioriza estabilidad y menor caída ante volatilidad.',
                    },
                    {
                      id: 'moderate',
                      title: 'Moderada',
                      desc: 'Balance entre crecimiento y empresas consolidadas.',
                    },
                    {
                      id: 'high',
                      title: 'Alta',
                      desc: 'Acepta fluctuaciones buscando mayor crecimiento.',
                    },
                  ] as { id: RiskTolerance; title: string; desc: string }[]
                ).map((option) => {
                  const active = value.riskTolerance === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateField('riskTolerance', option.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-50/70 border-emerald-700 text-slate-900'
                          : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold">{option.title}</span>
                        <span
                          className={`text-xs font-medium ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                        >
                          {active ? 'Seleccionado' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-snug">{option.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Investment Objective */}
            <div>
              <span className="block text-sm font-medium text-slate-700 mb-2">
                Objetivo principal de inversión
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: 'capital_growth',
                      title: 'Crecimiento de capital',
                      desc: 'Aumentar el valor del patrimonio en el mediano/largo plazo.',
                    },
                    {
                      id: 'dividends',
                      title: 'Dividendos',
                      desc: 'Empresas consolidadas con historial constante de pagos.',
                    },
                    {
                      id: 'both',
                      title: 'Ambos',
                      desc: 'Combinar apreciación de capital y flujo por dividendos.',
                    },
                  ] as { id: InvestmentObjective; title: string; desc: string }[]
                ).map((option) => {
                  const active = value.objective === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => updateField('objective', option.id)}
                      className={`text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                        active
                          ? 'bg-emerald-50/70 border-emerald-700 text-slate-900'
                          : 'bg-slate-50/60 border-slate-200 text-slate-700 hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-sm font-semibold">{option.title}</span>
                        <span
                          className={`text-xs font-medium ${active ? 'text-emerald-700' : 'text-slate-400'}`}
                        >
                          {active ? 'Seleccionado' : ''}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 leading-snug">{option.desc}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-800 flex items-start gap-2.5"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-t border-slate-100">
            <p className="text-xs text-slate-500 max-w-md">
              Generaremos exactamente 5 acciones reales diversificadas por sector y sumando el 100% de{' '}
              <span className="font-mono font-medium text-slate-700 tabular-nums">
                {formatCOP(value.availableCapitalCop)}
              </span>
              .
            </p>
            <button
              type="submit"
              disabled={isLoading || value.availableCapitalCop < 100_000}
              className="px-6 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:bg-slate-300 disabled:cursor-not-allowed rounded-lg transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Analizando perfil...</span>
                </>
              ) : (
                <span>Generar portafolio de 5 acciones</span>
              )}
            </button>
          </div>
        </form>

        {/* Right: Live Financial Health Preview */}
        <aside className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div>
            <h2 className="text-base font-semibold text-slate-900">Diagnóstico previo en tiempo real</h2>
            <p className="text-xs text-slate-500 mt-1">
              Validamos tu flujo de caja y respaldo antes de sugerir acciones.
            </p>
          </div>

          <dl className="space-y-4 text-sm border-t border-slate-100 pt-4">
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Capacidad de ahorro mensual</dt>
              <dd
                className={`font-mono tabular-nums font-semibold ${
                  monthlySurplus > 0 ? 'text-emerald-700' : 'text-red-700'
                }`}
              >
                {formatCOP(monthlySurplus)}
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Tasa de ahorro mensual</dt>
              <dd className="font-mono tabular-nums font-medium text-slate-900">{savingsRate}%</dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Cobertura de emergencia</dt>
              <dd
                className={`font-mono tabular-nums font-semibold ${
                  emergencyMonths >= 3
                    ? 'text-emerald-700'
                    : emergencyMonths >= 1.5
                      ? 'text-amber-700'
                      : 'text-red-700'
                }`}
              >
                {emergencyMonths} meses
              </dd>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <dt className="text-slate-600">Meta sugerida (3 meses)</dt>
              <dd className="font-mono tabular-nums text-slate-700">{formatCOP(recommendedEmergency)}</dd>
            </div>
          </dl>

          <div className="border-t border-slate-100 pt-4 space-y-2.5 text-xs">
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-slate-500">Capital a invertir hoy</span>
              <span className="font-mono tabular-nums font-semibold text-slate-900">
                {formatCOP(value.availableCapitalCop)}
              </span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-slate-500">Perfil de riesgo</span>
              <span className="font-medium text-slate-800">{getRiskLabel(value.riskTolerance)}</span>
            </div>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-slate-500">Objetivo</span>
              <span className="font-medium text-slate-800">{getObjectiveLabel(value.objective)}</span>
            </div>
          </div>

          {hasLiquidityAlert ? (
            <div
              className={`p-4 rounded-lg border text-xs leading-relaxed ${
                isCriticalLiquidity
                  ? 'bg-amber-50 border-amber-300 text-amber-950'
                  : 'bg-amber-50/60 border-amber-200 text-amber-900'
              }`}
            >
              <div className="flex items-center gap-2 font-semibold mb-1.5">
                <ShieldAlert className="w-4 h-4 text-amber-700 shrink-0" />
                <span>Alerta preventiva de liquidez</span>
              </div>
              <p>
                {monthlySurplus <= 0
                  ? 'Tus gastos actuales igualan o superan tus ingresos. '
                  : ''}
                {emergencyMonths < 3
                  ? `Tu fondo de emergencia cubre ${emergencyMonths} meses (ideal: 3 a 6 meses). `
                  : ''}
                Al generar el portafolio verás una advertencia prioritaria antes de la simulación de acciones.
              </p>
            </div>
          ) : (
            <div className="p-4 rounded-lg border border-emerald-200 bg-emerald-50/50 text-xs text-emerald-950 leading-relaxed">
              <div className="flex items-center gap-2 font-semibold mb-1">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
                <span>Base financiera saludable</span>
              </div>
              <p>
                Tienes flujo mensual positivo y un fondo de emergencia de {emergencyMonths} meses. Tu capital de{' '}
                <span className="font-mono tabular-nums font-medium">{formatCOP(value.availableCapitalCop)}</span> está
                separado de tu reserva de seguridad.
              </p>
            </div>
          )}

          <div className="flex items-start gap-2 text-xs text-slate-500 pt-1">
            <Info className="w-4 h-4 shrink-0 mt-0.5 text-slate-400" />
            <span>
              ProFinances tiene fines educativos: no garantiza rentabilidades futuras ni reemplaza asesoría financiera
              regulada.
            </span>
          </div>
        </aside>
      </div>
    </section>
  );
}
