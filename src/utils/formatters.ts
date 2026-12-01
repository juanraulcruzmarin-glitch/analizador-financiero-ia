import type { InvestmentObjective, RiskTolerance } from '../types/portfolio.ts';

const copFormatter = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

export function formatCOP(value: number): string {
  if (!Number.isFinite(value)) return '$ 0';
  return copFormatter.format(Math.round(value));
}

export function formatSignedCOP(value: number): string {
  if (!Number.isFinite(value)) return '$ 0';
  const rounded = Math.round(value);
  if (rounded > 0) return `+ ${copFormatter.format(rounded)}`;
  if (rounded < 0) return `- ${copFormatter.format(Math.abs(rounded))}`;
  return copFormatter.format(0);
}

export function formatPercentSigned(value: number): string {
  if (!Number.isFinite(value)) return '0,0%';
  const formatted = Math.abs(value).toFixed(1).replace('.', ',');
  if (value > 0) return `+${formatted}%`;
  if (value < 0) return `-${formatted}%`;
  return `0,0%`;
}

export function formatBeta(value: number): string {
  if (!Number.isFinite(value)) return '—';
  return value.toFixed(2).replace('.', ',');
}

export function formatCompactCOP(value: number): string {
  if (!Number.isFinite(value)) return '$ 0';
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) {
    return `$ ${(value / 1_000_000_000).toFixed(1).replace('.', ',')} MM`;
  }
  if (abs >= 1_000_000) {
    return `$ ${(value / 1_000_000).toFixed(1).replace('.', ',')} M`;
  }
  return formatCOP(value);
}

export function getRiskLabel(risk: RiskTolerance): string {
  switch (risk) {
    case 'low':
      return 'Conservador (Riesgo bajo)';
    case 'moderate':
      return 'Equilibrado (Riesgo moderado)';
    case 'high':
      return 'Dinámico (Riesgo alto)';
  }
}

export function getRiskShortLabel(risk: RiskTolerance): string {
  switch (risk) {
    case 'low':
      return 'Baja';
    case 'moderate':
      return 'Moderada';
    case 'high':
      return 'Alta';
  }
}

export function getObjectiveLabel(objective: InvestmentObjective): string {
  switch (objective) {
    case 'capital_growth':
      return 'Crecimiento de capital';
    case 'dividends':
      return 'Dividendos e ingresos';
    case 'both':
      return 'Crecimiento y dividendos';
  }
}

export function getAgeStageLabel(age: number): string {
  if (age < 28) return 'Acumulación temprana';
  if (age < 40) return 'Crecimiento y consolidación';
  if (age < 55) return 'Consolidación patrimonial';
  return 'Preservación y estabilidad';
}

export function getHorizonLabel(years: number): string {
  if (years <= 2) return 'Corto plazo';
  if (years <= 5) return 'Mediano plazo';
  if (years <= 10) return 'Largo plazo';
  return 'Muy largo plazo';
}
