import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  FinancialHealthAssessment,
  GeneratedPortfolio,
  InvestmentObjective,
  InvestmentScenario,
  PortfolioBetaAnalysis,
  PortfolioProjections,
  RiskTolerance,
  SectorAllocation,
  StockBetaDetail,
  StockRecommendation,
  UserProfileInput,
} from './src/types/portfolio.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY_MISSING');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function validateUserProfile(body: unknown): { valid: true; data: UserProfileInput } | { valid: false; error: string } {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Datos de perfil inválidos.' };
  }

  const raw = body as Record<string, unknown>;
  const age = Number(raw.age);
  const monthlyIncomeCop = Number(raw.monthlyIncomeCop);
  const monthlyExpensesCop = Number(raw.monthlyExpensesCop);
  const availableCapitalCop = Number(raw.availableCapitalCop);
  const emergencyFundCop = Number(raw.emergencyFundCop);
  const horizonYears = Number(raw.horizonYears);
  const riskTolerance = raw.riskTolerance as RiskTolerance;
  const objective = raw.objective as InvestmentObjective;

  if (!Number.isFinite(age) || age < 18 || age > 95) {
    return { valid: false, error: 'La edad debe estar entre 18 y 95 años.' };
  }
  if (!Number.isFinite(monthlyIncomeCop) || monthlyIncomeCop < 0 || monthlyIncomeCop > 5_000_000_000) {
    return { valid: false, error: 'Los ingresos mensuales en COP deben ser un valor válido no negativo.' };
  }
  if (!Number.isFinite(monthlyExpensesCop) || monthlyExpensesCop < 0 || monthlyExpensesCop > 5_000_000_000) {
    return { valid: false, error: 'Los gastos mensuales en COP deben ser un valor válido no negativo.' };
  }
  if (!Number.isFinite(availableCapitalCop) || availableCapitalCop < 100_000 || availableCapitalCop > 50_000_000_000) {
    return {
      valid: false,
      error: 'El capital disponible para invertir debe ser de al menos $ 100.000 COP.',
    };
  }
  if (!Number.isFinite(emergencyFundCop) || emergencyFundCop < 0 || emergencyFundCop > 50_000_000_000) {
    return { valid: false, error: 'El fondo de emergencia debe ser un valor válido no negativo.' };
  }
  if (!Number.isFinite(horizonYears) || horizonYears < 1 || horizonYears > 40) {
    return { valid: false, error: 'El horizonte de inversión debe estar entre 1 y 40 años.' };
  }
  if (!['low', 'moderate', 'high'].includes(riskTolerance)) {
    return { valid: false, error: 'Tolerancia al riesgo inválida.' };
  }
  if (!['capital_growth', 'dividends', 'both'].includes(objective)) {
    return { valid: false, error: 'Objetivo de inversión inválido.' };
  }

  return {
    valid: true,
    data: {
      age: Math.round(age),
      monthlyIncomeCop: Math.round(monthlyIncomeCop),
      monthlyExpensesCop: Math.round(monthlyExpensesCop),
      availableCapitalCop: Math.round(availableCapitalCop),
      emergencyFundCop: Math.round(emergencyFundCop),
      horizonYears: Math.round(horizonYears),
      riskTolerance,
      objective,
    },
  };
}

function assessFinancialHealth(profile: UserProfileInput): FinancialHealthAssessment {
  const monthlySurplusCop = profile.monthlyIncomeCop - profile.monthlyExpensesCop;
  const savingsRatePercent =
    profile.monthlyIncomeCop > 0 ? Math.round((monthlySurplusCop / profile.monthlyIncomeCop) * 100) : 0;

  const baseMonthlyBurn = Math.max(profile.monthlyExpensesCop, 500_000);
  const recommendedEmergencyFundCop = baseMonthlyBurn * 3;
  const emergencyMonthsCovered =
    profile.monthlyExpensesCop > 0
      ? Number((profile.emergencyFundCop / profile.monthlyExpensesCop).toFixed(1))
      : profile.emergencyFundCop >= recommendedEmergencyFundCop
        ? 6
        : Number((profile.emergencyFundCop / baseMonthlyBurn).toFixed(1));

  const actionSteps: string[] = [];
  let warningLevel: 'none' | 'caution' | 'critical' = 'none';
  let warningTitle = '';
  let warningMessage = '';

  const negativeCashflow = profile.monthlyIncomeCop === 0 || monthlySurplusCop <= 0;
  const noOrTinyEmergency = profile.emergencyFundCop === 0 || emergencyMonthsCovered < 1.5;
  const partialEmergency = emergencyMonthsCovered >= 1.5 && emergencyMonthsCovered < 3;
  const lowCapital = profile.availableCapitalCop < 400_000;
  const tightSavingsRate = !negativeCashflow && savingsRatePercent < 10;

  if (negativeCashflow || noOrTinyEmergency) {
    warningLevel = 'critical';
    warningTitle = 'Prioridad financiera: construye primero tu colchón de seguridad';

    const reasons: string[] = [];
    if (negativeCashflow) {
      reasons.push(
        'Tus gastos mensuales igualan o superan tus ingresos actuales, por lo que hoy no cuentas con flujo mensual positivo para sostener imprevistos.',
      );
    }
    if (noOrTinyEmergency) {
      reasons.push(
        `Tu fondo de emergencia actual cubre aproximadamente ${emergencyMonthsCovered} meses de gastos (se recomienda cubrir al menos 3 meses antes de asumir volatilidad en acciones).`,
      );
    }
    warningMessage =
      reasons.join(' ') +
      ' Invertir en bolsa sin respaldo líquido puede obligarte a vender acciones con pérdidas si surge una emergencia.';

    if (negativeCashflow) {
      actionSteps.push('Ajusta gastos fijos o variables para generar un excedente mensual positivo constante.');
    }
    if (noOrTinyEmergency) {
      actionSteps.push(
        `Destina parte de tu liquidez a completar un fondo de emergencia de al menos 3 meses de gastos en una cuenta remunerada de alta liquidez o CDT corto en Colombia.`,
      );
    }
    actionSteps.push('Mientras estabilizas tu liquidez, utiliza este análisis como una simulación educativa.');
  } else if (partialEmergency || lowCapital || tightSavingsRate) {
    warningLevel = 'caution';
    warningTitle = 'Recomendación previa: fortalece tu reserva de emergencia y margen de ahorro';

    const notes: string[] = [];
    if (partialEmergency) {
      notes.push(
        `Tu fondo de emergencia cubre ${emergencyMonthsCovered} meses de gastos; lo ideal en Colombia es alcanzar entre 3 y 6 meses antes de aumentar exposición a renta variable.`,
      );
    }
    if (tightSavingsRate) {
      notes.push(
        `Tu capacidad de ahorro mensual es del ${savingsRatePercent}% de tus ingresos, un margen ajustado frente a gastos inesperados.`,
      );
    }
    if (lowCapital) {
      notes.push(
        'Con un capital inicial inferior a $ 400.000 COP, las comisiones de compra o conversión de divisas pueden reducir significativamente tu inversión neta.',
      );
    }
    warningMessage = notes.join(' ');
    actionSteps.push('Completa gradualmente tu meta de 3 meses de gastos en un producto líquido de bajo riesgo.');
    actionSteps.push('Evalúa comenzar con montos fraccionados en un bróker regulado de bajas comisiones.');
  }

  return {
    monthlySurplusCop,
    savingsRatePercent,
    emergencyMonthsCovered,
    hasWarning: warningLevel !== 'none',
    warningLevel,
    warningTitle,
    warningMessage,
    recommendedEmergencyFundCop,
    actionSteps,
  };
}

interface RawGeminiStock {
  ticker: string;
  exchange: string;
  companyName: string;
  sector: string;
  allocationPercent: number;
  investmentStyle: string;
  fundamentalsSummary: string;
  rationale: string;
  mainRisks: string;
}

interface RawGeminiPortfolio {
  strategyTitle: string;
  ageStrategyAnalysis: string;
  portfolioSummary: string;
  diversificationNote: string;
  riskCommunication: string;
  stocks: RawGeminiStock[];
}

function normalizePortfolioMath(
  raw: RawGeminiPortfolio,
  profile: UserProfileInput,
): { stocks: StockRecommendation[]; sectorBreakdown: SectorAllocation[] } {
  if (!Array.isArray(raw.stocks) || raw.stocks.length !== 5) {
    throw new Error('INVALID_STOCK_COUNT');
  }

  const seenTickers = new Set<string>();
  const cleaned = raw.stocks.map((item) => {
    const ticker = String(item.ticker || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9.-]/g, '');
    if (!ticker || seenTickers.has(ticker)) {
      throw new Error('INVALID_OR_DUPLICATE_TICKER');
    }
    seenTickers.add(ticker);

    const rawPct = Number(item.allocationPercent);
    return {
      ticker,
      exchange: String(item.exchange || 'NASDAQ').trim().slice(0, 24),
      companyName: String(item.companyName || ticker).trim(),
      sector: String(item.sector || 'Tecnología').trim(),
      rawPercent: Number.isFinite(rawPct) && rawPct > 0 ? rawPct : 20,
      investmentStyle: String(item.investmentStyle || 'Equilibrado').trim(),
      fundamentalsSummary: String(item.fundamentalsSummary || '').trim(),
      rationale: String(item.rationale || '').trim(),
      mainRisks: String(item.mainRisks || '').trim(),
    };
  });

  // Normalize percentages to integers summing to exactly 100, with min 5% each
  const totalRaw = cleaned.reduce((acc, s) => acc + s.rawPercent, 0) || 100;
  const scaled = cleaned.map((s) => (s.rawPercent / totalRaw) * 100);
  const floored = scaled.map((val) => Math.max(5, Math.floor(val)));

  let currentSum = floored.reduce((a, b) => a + b, 0);
  const remainders = scaled.map((val, idx) => ({ idx, rem: val - floored[idx] }));

  if (currentSum < 100) {
    remainders.sort((a, b) => b.rem - a.rem);
    let i = 0;
    while (currentSum < 100) {
      const targetIdx = remainders[i % remainders.length].idx;
      floored[targetIdx] += 1;
      currentSum += 1;
      i += 1;
    }
  } else if (currentSum > 100) {
    // Reduce from largest allocations while keeping min 5%
    const bySize = floored
      .map((val, idx) => ({ idx, val }))
      .sort((a, b) => b.val - a.val);
    let i = 0;
    while (currentSum > 100 && i < 200) {
      const targetIdx = bySize[i % bySize.length].idx;
      if (floored[targetIdx] > 5) {
        floored[targetIdx] -= 1;
        currentSum -= 1;
      }
      i += 1;
    }
  }

  // Exact COP amounts summing to profile.availableCapitalCop using largest remainder
  const exactCop = floored.map((pct) => (profile.availableCapitalCop * pct) / 100);
  const flooredCop = exactCop.map((v) => Math.floor(v));
  let copDiff = profile.availableCapitalCop - flooredCop.reduce((a, b) => a + b, 0);

  const copRemainders = exactCop
    .map((val, idx) => ({ idx, rem: val - flooredCop[idx] }))
    .sort((a, b) => b.rem - a.rem);

  let k = 0;
  while (copDiff > 0) {
    const targetIdx = copRemainders[k % copRemainders.length].idx;
    flooredCop[targetIdx] += 1;
    copDiff -= 1;
    k += 1;
  }

  const stocks: StockRecommendation[] = cleaned
    .map((s, idx) => ({
      ticker: s.ticker,
      exchange: s.exchange,
      companyName: s.companyName,
      sector: s.sector,
      allocationPercent: floored[idx],
      amountCop: flooredCop[idx],
      investmentStyle: s.investmentStyle,
      fundamentalsSummary: s.fundamentalsSummary,
      rationale: s.rationale,
      mainRisks: s.mainRisks,
    }))
    .sort((a, b) => b.allocationPercent - a.allocationPercent);

  const sectorMap = new Map<string, { percent: number; amountCop: number }>();
  for (const stock of stocks) {
    const prev = sectorMap.get(stock.sector) ?? { percent: 0, amountCop: 0 };
    sectorMap.set(stock.sector, {
      percent: prev.percent + stock.allocationPercent,
      amountCop: prev.amountCop + stock.amountCop,
    });
  }

  const sectorBreakdown: SectorAllocation[] = Array.from(sectorMap.entries())
    .map(([sector, values]) => ({
      sector,
      percent: values.percent,
      amountCop: values.amountCop,
    }))
    .sort((a, b) => b.percent - a.percent);

  return { stocks, sectorBreakdown };
}

async function generatePortfolioWithGemini(
  profile: UserProfileInput,
  health: FinancialHealthAssessment,
): Promise<{ stocks: StockRecommendation[]; sectorBreakdown: SectorAllocation[]; narrative: RawGeminiPortfolio }> {
  const ai = getGeminiClient();

  const riskMap: Record<RiskTolerance, string> = {
    low: 'Baja (prioridad en estabilidad, menor volatilidad, flujo de caja defensivo y preservación de capital)',
    moderate: 'Moderada (equilibrio entre crecimiento compuesto de calidad y estabilidad defensiva)',
    high: 'Alta (mayor tolerancia a volatilidad de corto plazo buscando crecimiento secular a largo plazo)',
  };

  const objectiveMap: Record<InvestmentObjective, string> = {
    capital_growth: 'Crecimiento de capital a mediano/largo plazo',
    dividends: 'Generación de dividendos y estabilidad de ingresos',
    both: 'Combinación de crecimiento de capital y dividendos crecientes',
  };

  const formatCopPlain = (n: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(n);

  const prompt = `Eres un estratega financiero senior especializado en construir portafolios educativos de renta variable para inversionistas en Colombia.

Analiza el siguiente perfil financiero real del usuario (moneda base: pesos colombianos COP):
- Edad: ${profile.age} años
- Ingresos mensuales: ${formatCopPlain(profile.monthlyIncomeCop)}
- Gastos mensuales: ${formatCopPlain(profile.monthlyExpensesCop)}
- Capacidad de ahorro mensual estimada: ${formatCopPlain(health.monthlySurplusCop)} (${health.savingsRatePercent}% de sus ingresos)
- Fondo de emergencia actual: ${formatCopPlain(profile.emergencyFundCop)} (cubre aprox. ${health.emergencyMonthsCovered} meses de gastos)
- Capital disponible para invertir hoy (monto único, NO confundir con ingresos mensuales): ${formatCopPlain(profile.availableCapitalCop)}
- Horizonte de inversión: ${profile.horizonYears} años
- Tolerancia al riesgo: ${riskMap[profile.riskTolerance]}
- Objetivo de inversión: ${objectiveMap[profile.objective]}

REGLAS ESTRICTAS DE DISEÑO DEL PORTAFOLIO:
1. Selecciona EXACTAMENTE 5 empresas públicas REALES que coticen en bolsa (preferiblemente NYSE o NASDAQ, accesibles desde Colombia mediante brókers internacionales o plataformas locales, incluyendo si aplica ADRs relevantes de alta liquidez). Nunca más ni menos de 5 acciones, y nunca tickers repetidos.
2. NUNCA inventes precios actuales de acciones, múltiplos P/E numéricos exactos, dividend yields numéricos inventados ni datos financieros ficticios. Habla únicamente de fundamentos reales verificables (modelo de negocio, generación de caja, ventaja competitiva, solidez de balance, historial operativo, exposición sectorial).
3. NUNCA garantices rendimientos futuros. Comunica con total transparencia los riesgos reales de cada empresa y del mercado.
4. Adapta explícitamente la selección y los porcentajes de asignación a la EDAD (${profile.age} años), HORIZONTE (${profile.horizonYears} años), RIESGO (${profile.riskTolerance}), OBJETIVO (${profile.objective}) y situación de flujo mensual:
   - Inversionistas más jóvenes con horizontes largos y riesgo moderado/alto pueden tener mayor exposición a empresas de crecimiento secular de calidad, manteniendo diversificación sectorial.
   - Inversionistas mayores o con horizontes cortos (1-4 años) o riesgo bajo deben recibir asignaciones más conservadoras, priorizando empresas defensivas, consumo básico, salud, servicios o pagadoras consistentes de dividendos.
   - Si el objetivo es dividendos o mixto, refleja ese criterio claramente en las compañías seleccionadas.
5. Los 5 porcentajes ("allocationPercent") deben ser números enteros positivos (mínimo 5, máximo 45 cada uno) que sumen EXACTAMENTE 100.
6. Diversifica entre sectores industriales reales y distintos (ej. Tecnología, Salud, Consumo Básico, Finanzas, Industria, Energía, Consumo Discrecional, Servicios Públicos, Telecomunicaciones) según el perfil.
7. Todo el texto debe estar escrito en español natural, claro, cercano y profesional para un público en Colombia.`;

  const responseSchema = {
    type: Type.OBJECT,
    properties: {
      strategyTitle: {
        type: Type.STRING,
        description: 'Título breve y claro de la estrategia personalizada (máximo 10 palabras).',
      },
      ageStrategyAnalysis: {
        type: Type.STRING,
        description:
          'Explicación de 2 a 3 oraciones sobre cómo se adaptó el portafolio a la edad del usuario, su horizonte en años y su flujo de ingresos/gastos.',
      },
      portfolioSummary: {
        type: Type.STRING,
        description:
          'Resumen ejecutivo de 2 a 3 oraciones del equilibrio general entre crecimiento, valoración, solidez y riesgo del portafolio.',
      },
      diversificationNote: {
        type: Type.STRING,
        description: 'Nota breve sobre la diversificación sectorial y por qué estas 5 compañías se complementan.',
      },
      riskCommunication: {
        type: Type.STRING,
        description:
          'Comunicación clara y honesta de riesgos generales de renta variable, tipo de cambio USD/COP y ausencia de rendimientos garantizados.',
      },
      stocks: {
        type: Type.ARRAY,
        description: 'Exactamente 5 acciones reales recomendadas cuya suma de allocationPercent sea 100.',
        items: {
          type: Type.OBJECT,
          properties: {
            ticker: { type: Type.STRING, description: 'Símbolo bursátil oficial (ej. MSFT, JNJ, KO, MELI).' },
            exchange: { type: Type.STRING, description: 'Bolsa donde cotiza (ej. NASDAQ, NYSE).' },
            companyName: { type: Type.STRING, description: 'Nombre oficial de la empresa.' },
            sector: { type: Type.STRING, description: 'Sector industrial en español (ej. Tecnología, Salud, Consumo Básico).' },
            allocationPercent: {
              type: Type.INTEGER,
              description: 'Porcentaje entero asignado (entre 5 y 45). La suma de los 5 debe ser 100.',
            },
            investmentStyle: {
              type: Type.STRING,
              description: 'Rol en el portafolio (ej. Crecimiento de calidad, Dividendos estables, Valor defensivo).',
            },
            fundamentalsSummary: {
              type: Type.STRING,
              description:
                'Análisis cualitativo real de fundamentos, solidez financiera, ventaja competitiva y potencial/trayectoria sin inventar precios.',
            },
            rationale: {
              type: Type.STRING,
              description:
                'Por qué esta empresa encaja específicamente con la edad, ingresos/gastos, horizonte, tolerancia al riesgo y objetivo de este usuario.',
            },
            mainRisks: {
              type: Type.STRING,
              description: 'Principales riesgos de negocio, regulatorios, competitivos o de mercado de esta empresa.',
            },
          },
          required: [
            'ticker',
            'exchange',
            'companyName',
            'sector',
            'allocationPercent',
            'investmentStyle',
            'fundamentalsSummary',
            'rationale',
            'mainRisks',
          ],
        },
      },
    },
    required: [
      'strategyTitle',
      'ageStrategyAnalysis',
      'portfolioSummary',
      'diversificationNote',
      'riskCommunication',
      'stocks',
    ],
  };

  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  const isTransientError = (err: unknown): boolean => {
    const errObj = err as { status?: number; message?: string };
    const msg = err instanceof Error ? err.message : String(err);
    return (
      errObj?.status === 503 ||
      errObj?.status === 429 ||
      errObj?.status === 500 ||
      msg.includes('UNAVAILABLE') ||
      msg.includes('RESOURCE_EXHAUSTED') ||
      msg.includes('503') ||
      msg.includes('429')
    );
  };

  const withTimeout = <T>(promise: Promise<T>, ms: number, label: string): Promise<T> => {
    return Promise.race([
      promise,
      new Promise<T>((_, reject) =>
        setTimeout(() => reject(new Error(`TIMEOUT_${label}_${ms}ms`)), ms),
      ),
    ]);
  };

  const attempts: { model: string; thinkingLevel?: ThinkingLevel; delayMs: number; timeoutMs: number }[] = [
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 0, timeoutMs: 14_000 },
    { model: 'gemini-3.1-flash-lite', delayMs: 800, timeoutMs: 16_000 },
    { model: 'gemini-4-hydrogen', thinkingLevel: ThinkingLevel.LOW, delayMs: 1_600, timeoutMs: 16_000 },
    { model: 'gemini-3.1-flash-lite', delayMs: 2_600, timeoutMs: 18_000 },
  ];

  const attemptLog: string[] = [];
  let lastError: unknown = null;
  for (const attempt of attempts) {
    if (attempt.delayMs > 0) {
      await sleep(attempt.delayMs);
    }
    const t0 = Date.now();
    try {
      const response = await withTimeout(
        ai.models.generateContent({
          model: attempt.model,
          contents: prompt,
          config: {
            systemInstruction:
              'Eres ProFinances, asesor educativo de portafolios bursátiles para inversionistas en Colombia. Responde únicamente con JSON válido acorde al esquema. Selecciona siempre exactamente 5 empresas públicas reales y distintas. Jamás inventes precios actuales ni garantices retornos.',
            responseMimeType: 'application/json',
            responseSchema,
            ...(attempt.thinkingLevel
              ? { thinkingConfig: { thinkingLevel: attempt.thinkingLevel } }
              : {}),
          },
        }),
        attempt.timeoutMs,
        attempt.model,
      );

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        throw new Error('EMPTY_MODEL_RESPONSE');
      }
      const parsed = JSON.parse(rawText) as RawGeminiPortfolio;
      const normalized = normalizePortfolioMath(parsed, profile);
      return {
        stocks: normalized.stocks,
        sectorBreakdown: normalized.sectorBreakdown,
        narrative: parsed,
      };
    } catch (err) {
      lastError = err;
      const elapsed = Date.now() - t0;
      const errObj = err as { status?: number };
      const msg = err instanceof Error ? err.message : String(err);
      attemptLog.push(`${attempt.model} (${elapsed}ms): status=${errObj?.status ?? 'none'} ${msg.slice(0, 180)}`);
      if (
        errObj?.status === 403 ||
        msg.includes('PERMISSION_DENIED') ||
        msg.includes('API_KEY_INVALID') ||
        msg.includes('GEMINI_API_KEY_MISSING')
      ) {
        break;
      }
      if (!isTransientError(err) && !msg.startsWith('TIMEOUT_') && attempt.model === 'gemini-3.1-flash-lite') {
        break;
      }
    }
  }

  if (attemptLog.length > 0) {
    console.error('Gemini attempt failures:', attemptLog.join(' | '));
  }

  throw lastError instanceof Error ? lastError : new Error('GEMINI_GENERATION_FAILED');
}

async function fetchMonthlyReturns(symbol: string): Promise<Map<string, number> | null> {
  const yahooSymbol = symbol === '^GSPC' ? '^GSPC' : symbol.replace(/\./g, '-');
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahooSymbol)}?range=5y&interval=1mo`;
  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0',
        Accept: 'application/json',
      },
      signal: AbortSignal.timeout(5_000),
    });
    if (!response.ok) return null;

    const json = (await response.json()) as {
      chart?: {
        result?: Array<{
          timestamp?: number[];
          indicators?: {
            adjclose?: Array<{ adjclose?: Array<number | null> }>;
            quote?: Array<{ close?: Array<number | null> }>;
          };
        }>;
      };
    };

    const result = json?.chart?.result?.[0];
    if (!result) return null;

    const timestamps = result.timestamp ?? [];
    const prices =
      result.indicators?.adjclose?.[0]?.adjclose ??
      result.indicators?.quote?.[0]?.close ??
      [];

    const priceByMonth = new Map<string, number>();
    for (let i = 0; i < timestamps.length; i++) {
      const price = prices[i];
      if (typeof price === 'number' && Number.isFinite(price) && price > 0) {
        const dt = new Date(timestamps[i] * 1000);
        const key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`;
        priceByMonth.set(key, price);
      }
    }

    const sortedMonths = Array.from(priceByMonth.keys()).sort();
    if (sortedMonths.length < 2) return null;

    const returns = new Map<string, number>();
    for (let i = 1; i < sortedMonths.length; i++) {
      const prevPrice = priceByMonth.get(sortedMonths[i - 1])!;
      const currPrice = priceByMonth.get(sortedMonths[i])!;
      if (prevPrice > 0) {
        returns.set(sortedMonths[i], (currPrice - prevPrice) / prevPrice);
      }
    }
    return returns;
  } catch {
    return null;
  }
}

function computeAnnualizedVolatility(returns: number[]): number | null {
  if (returns.length < 12) return null;
  const mean = returns.reduce((acc, r) => acc + r, 0) / returns.length;
  const variance =
    returns.reduce((acc, r) => acc + (r - mean) * (r - mean), 0) / Math.max(1, returns.length - 1);
  return Math.sqrt(variance) * Math.sqrt(12) * 100;
}

async function buildPortfolioProjections(
  profile: UserProfileInput,
  stocks: StockRecommendation[],
): Promise<PortfolioProjections> {
  const [spxReturns, ...stockReturnSeries] = await Promise.all([
    fetchMonthlyReturns('^GSPC'),
    ...stocks.map((s) => fetchMonthlyReturns(s.ticker)),
  ]);

  const missingTickers: string[] = [];
  const stockBetas: StockBetaDetail[] = stocks.map((stock, idx) => {
    const series = stockReturnSeries[idx];
    if (!spxReturns || !series) {
      missingTickers.push(stock.ticker);
      return {
        ticker: stock.ticker,
        companyName: stock.companyName,
        weightPercent: stock.allocationPercent,
        beta: null,
        weightedContribution: null,
        monthsAnalyzed: series ? series.size : 0,
        annualizedVolatilityPercent: series ? computeAnnualizedVolatility(Array.from(series.values())) : null,
        statusNote: !spxReturns
          ? 'Benchmark S&P 500 no disponible temporalmente'
          : 'Sin datos históricos suficientes',
      };
    }

    const pairs: Array<[number, number]> = [];
    for (const [month, stockRet] of series.entries()) {
      const spxRet = spxReturns.get(month);
      if (typeof spxRet === 'number' && Number.isFinite(spxRet)) {
        pairs.push([spxRet, stockRet]);
      }
    }

    if (pairs.length < 12) {
      missingTickers.push(stock.ticker);
      return {
        ticker: stock.ticker,
        companyName: stock.companyName,
        weightPercent: stock.allocationPercent,
        beta: null,
        weightedContribution: null,
        monthsAnalyzed: pairs.length,
        annualizedVolatilityPercent: null,
        statusNote: `Historial menor a 12 meses (${pairs.length} meses)`,
      };
    }

    const n = pairs.length;
    const meanM = pairs.reduce((acc, p) => acc + p[0], 0) / n;
    const meanS = pairs.reduce((acc, p) => acc + p[1], 0) / n;
    let cov = 0;
    let varM = 0;
    for (const [mRet, sRet] of pairs) {
      cov += (mRet - meanM) * (sRet - meanS);
      varM += (mRet - meanM) * (mRet - meanM);
    }

    if (varM <= 0) {
      missingTickers.push(stock.ticker);
      return {
        ticker: stock.ticker,
        companyName: stock.companyName,
        weightPercent: stock.allocationPercent,
        beta: null,
        weightedContribution: null,
        monthsAnalyzed: n,
        annualizedVolatilityPercent: null,
        statusNote: 'Varianza insuficiente en el período',
      };
    }

    const beta = Number((cov / varM).toFixed(2));
    const weightedContribution = Number(((stock.allocationPercent / 100) * beta).toFixed(4));
    const volRaw = computeAnnualizedVolatility(pairs.map((p) => p[1]));
    const annualizedVolatilityPercent = volRaw !== null ? Number(volRaw.toFixed(1)) : null;

    return {
      ticker: stock.ticker,
      companyName: stock.companyName,
      weightPercent: stock.allocationPercent,
      beta,
      weightedContribution,
      monthsAnalyzed: n,
      annualizedVolatilityPercent,
      statusNote: `${n} meses vs. S&P 500`,
    };
  });

  const isReliable = spxReturns !== null && stockBetas.every((b) => b.beta !== null);
  let portfolioBeta: number | null = null;
  let volatilityComparison: PortfolioBetaAnalysis['volatilityComparison'] = 'unavailable';
  let volatilityComparisonLabel = 'No calculable con precisión';
  let unavailableReason: string | null = null;
  let betaExplanation = '';

  if (isReliable) {
    const sumBeta = stockBetas.reduce(
      (acc, b) => acc + (b.weightPercent / 100) * (b.beta as number),
      0,
    );
    portfolioBeta = Number(sumBeta.toFixed(2));
    const betaFormatted = portfolioBeta.toFixed(2).replace('.', ',');

    if (portfolioBeta < 0.9) {
      volatilityComparison = 'lower';
      volatilityComparisonLabel = 'Menor volatilidad sistemática que el S&P 500';
      betaExplanation = `Una Beta de ${betaFormatted} indica que, históricamente, este portafolio ha mostrado movimientos más moderados frente a las oscilaciones generales del S&P 500 (β = 1,00), lo cual ayuda a amortiguar caídas bruscas de mercado sin eliminar el riesgo.`;
    } else if (portfolioBeta <= 1.1) {
      volatilityComparison = 'similar';
      volatilityComparisonLabel = 'Volatilidad sistemática similar al S&P 500';
      betaExplanation = `Una Beta de ${betaFormatted} señala que el portafolio tiende a moverse en línea con el comportamiento general del S&P 500 (β = 1,00), combinando exposición de mercado con diversificación entre las 5 empresas.`;
    } else {
      volatilityComparison = 'higher';
      volatilityComparisonLabel = 'Mayor volatilidad sistemática que el S&P 500';
      betaExplanation = `Una Beta de ${betaFormatted} indica que este portafolio amplifica los movimientos del S&P 500 (β = 1,00): ante alzas del mercado suele responder con mayor fuerza, pero ante caídas también puede experimentar descensos más profundos.`;
    }
  } else {
    unavailableReason =
      spxReturns === null
        ? 'No fue posible consultar la serie histórica del índice S&P 500 (^GSPC) en este momento para calcular la Beta de mercado.'
        : `No hay suficientes datos históricos verificables (mínimo 12 meses) para: ${missingTickers.join(', ')}. Por rigor financiero, no se inventan valores de Beta.`;
    betaExplanation =
      'La Beta mide la sensibilidad de un portafolio frente a los movimientos del mercado (S&P 500 = 1,00). Cuando faltan datos históricos confiables para uno o más activos, la Beta total no puede calcularse con precisión.';
  }

  const betaAnalysis: PortfolioBetaAnalysis = {
    benchmarkName: 'S&P 500',
    benchmarkTicker: '^GSPC',
    isReliable,
    unavailableReason,
    portfolioBeta,
    volatilityComparison,
    volatilityComparisonLabel,
    explanation: betaExplanation,
    stockBetas,
  };

  // Compute observed weighted volatility from stocks that have valid market history
  const stocksWithVol = stockBetas.filter((b) => b.annualizedVolatilityPercent !== null);
  const weightSumWithVol = stocksWithVol.reduce((acc, b) => acc + b.weightPercent, 0);
  const hasMarketVol = weightSumWithVol >= 60;
  const weightedVolPercent = hasMarketVol
    ? stocksWithVol.reduce(
        (acc, b) => acc + (b.weightPercent / weightSumWithVol) * (b.annualizedVolatilityPercent as number),
        0,
      )
    : 18.0;

  const effectiveBeta = portfolioBeta ?? (profile.riskTolerance === 'low' ? 0.75 : profile.riskTolerance === 'high' ? 1.2 : 0.98);
  const clampedBeta = Math.min(1.55, Math.max(0.55, effectiveBeta));

  let neutralRate = Number((4.2 + clampedBeta * 4.4).toFixed(1));
  if (profile.objective === 'dividends' || profile.riskTolerance === 'low') {
    neutralRate = Number(Math.max(5.5, neutralRate - 0.6).toFixed(1));
  }
  neutralRate = Math.min(11.5, Math.max(5.5, neutralRate));

  const downsideSpread = Math.max(7.5, Math.min(14.5, Number((weightedVolPercent * 0.52).toFixed(1))));
  const upsideSpread = Math.max(4.0, Math.min(6.8, Number((weightedVolPercent * 0.26).toFixed(1))));

  const pessimisticRate = Number((neutralRate - downsideSpread).toFixed(1));
  const optimisticRate = Number(Math.min(17.5, neutralRate + upsideSpread).toFixed(1));

  const buildCompoundScenario = (
    key: InvestmentScenario['key'],
    label: string,
    description: string,
    annualReturnPercent: number,
    assumptionBasis: string,
  ): InvestmentScenario => {
    const r = annualReturnPercent / 100;
    const yearlyValues: { year: number; valueCop: number }[] = [];
    for (let y = 0; y <= profile.horizonYears; y++) {
      yearlyValues.push({
        year: y,
        valueCop: Math.round(profile.availableCapitalCop * Math.pow(1 + r, y)),
      });
    }
    const projectedValueCop = yearlyValues[yearlyValues.length - 1].valueCop;
    const estimatedGainLossCop = projectedValueCop - profile.availableCapitalCop;

    return {
      key,
      label,
      description,
      annualReturnPercent,
      projectedValueCop,
      estimatedGainLossCop,
      horizonYears: profile.horizonYears,
      assumptionBasis,
      yearlyValues,
    };
  };

  const volStr = weightedVolPercent.toFixed(1).replace('.', ',');
  const betaStr = (portfolioBeta ?? effectiveBeta).toFixed(2).replace('.', ',');
  const marketContextSource = isReliable
    ? `beta histórica ponderada de ${betaStr} frente al S&P 500 y volatilidad anualizada observada de ${volStr}%`
    : `referencia conservadora de volatilidad accionaria (${volStr}%) ante datos históricos parciales`;

  const scenarios: InvestmentScenario[] = [
    buildCompoundScenario(
      'pessimistic',
      'Pesimista',
      'Condiciones desfavorables de mercado, desaceleración económica o presión sobre múltiplos.',
      pessimisticRate,
      `Supuesto hipotético de estrés calculado a partir de una ${marketContextSource}, reflejando caídas o bajo desempeño sostenido en ciclos adversos.`,
    ),
    buildCompoundScenario(
      'neutral',
      'Neutral',
      'Condiciones moderadas de mercado acordes con fundamentos y crecimiento histórico promedio.',
      neutralRate,
      `Supuesto hipotético base anclado a la ${marketContextSource} y al equilibrio sectorial de las 5 compañías seleccionadas.`,
    ),
    buildCompoundScenario(
      'optimistic',
      'Positivo',
      'Entorno macroeconómico favorable, expansión sólida de ingresos y buen apetito por renta variable.',
      optimisticRate,
      `Supuesto hipotético favorable acotado por la ${marketContextSource}, sin extrapolar picos extraordinarios de corto plazo.`,
    ),
  ];

  return {
    initialInvestmentCop: profile.availableCapitalCop,
    horizonYears: profile.horizonYears,
    dataSourceNote: isReliable
      ? 'Betas y volatilidad calculadas a partir de retornos mensuales reales de los últimos 5 años frente al S&P 500 (^GSPC).'
      : 'Algunas métricas históricas no estuvieron completas; las tasas de escenarios usan supuestos hipotéticos conservadores debidamente señalados.',
    disclaimer:
      'Estas proyecciones son ejercicios matemáticos hipotéticos basados en supuestos estimados y crecimiento compuesto anual en COP nominales (sin descontar impuestos, comisiones de bróker ni fluctuaciones de tasa de cambio USD/COP). Los rendimientos pasados no garantizan resultados futuros.',
    scenarios,
    betaAnalysis,
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '100kb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/portfolio/generate', async (req, res) => {
    const validation = validateUserProfile(req.body);
    if (!validation.valid) {
      res.status(400).json({ error: validation.error });
      return;
    }

    const profile = validation.data;
    const financialHealth = assessFinancialHealth(profile);

    try {
      const { stocks, sectorBreakdown, narrative } = await generatePortfolioWithGemini(profile, financialHealth);
      const projections = await buildPortfolioProjections(profile, stocks);

      const result: GeneratedPortfolio = {
        generatedAt: new Date().toISOString(),
        profileSnapshot: profile,
        financialHealth,
        strategyTitle: narrative.strategyTitle,
        ageStrategyAnalysis: narrative.ageStrategyAnalysis,
        portfolioSummary: narrative.portfolioSummary,
        diversificationNote: narrative.diversificationNote,
        riskCommunication: narrative.riskCommunication,
        stocks,
        sectorBreakdown,
        projections,
      };

      res.json(result);
    } catch (err: unknown) {
      const errObj = err as { status?: number; code?: string | number; message?: string; name?: string };
      const message = err instanceof Error ? err.message : String(err);
      const safeDetail = `${errObj?.name ?? 'Error'} (status=${errObj?.status ?? 'none'}, code=${errObj?.code ?? 'none'}): ${message.slice(0, 400)}`;
      console.error('Error generating portfolio:', safeDetail);

      if (message.includes('GEMINI_API_KEY_MISSING')) {
        res.status(500).json({
          errorCode: 'GEMINI_API_KEY_MISSING',
          error:
            'No se encontró una clave válida de Gemini API en el servidor. Configura GEMINI_API_KEY en el panel de Secrets.',
        });
        return;
      }

      if (
        errObj?.status === 403 ||
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('API key not valid') ||
        message.includes('403')
      ) {
        // Use HTTP 500 so Nginx error_page 403 interception does not replace JSON with forbidden.html
        res.status(500).json({
          errorCode: 'API_KEY_INVALID',
          error: 'La clave de Gemini API no tiene permisos o es inválida. Verifica la configuración en Settings > Secrets.',
        });
        return;
      }

      if (errObj?.status === 429 || message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          errorCode: 'RATE_LIMITED',
          error: 'Se alcanzó temporalmente el límite de solicitudes del modelo. Intenta nuevamente en unos segundos.',
        });
        return;
      }

      if (errObj?.status === 503 || message.includes('UNAVAILABLE') || message.includes('503')) {
        // Use HTTP 500 so Nginx error_page 503 interception does not replace JSON with warmup.html
        res.status(500).json({
          errorCode: 'UPSTREAM_UNAVAILABLE',
          error: 'El servicio de análisis está experimentando alta demanda temporal. Por favor intenta de nuevo en unos segundos.',
        });
        return;
      }

      if (message.startsWith('TIMEOUT_')) {
        // Use HTTP 500 so Nginx error_page 504 interception does not replace JSON with warmup.html
        res.status(500).json({
          errorCode: 'UPSTREAM_TIMEOUT',
          error: 'El servicio de análisis tardó más de lo esperado por alta demanda. Por favor intenta de nuevo en unos segundos.',
        });
        return;
      }

      if (errObj?.status === 404 || message.includes('NOT_FOUND')) {
        res.status(500).json({
          errorCode: 'MODEL_NOT_FOUND',
          error: 'El modelo de análisis configurado no está disponible temporalmente. Intenta de nuevo en unos instantes.',
        });
        return;
      }

      res.status(500).json({
        errorCode: 'GENERATION_FAILED',
        error: 'No pudimos completar el análisis de tu portafolio en este momento. Por favor intenta de nuevo.',
      });
    }
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Endpoint de API no encontrado.' });
  });

  app.use((err: unknown, req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (req.path.startsWith('/api')) {
      console.error('API middleware error:', err);
      res.status(400).json({ error: 'La solicitud enviada no tiene un formato JSON válido.' });
      return;
    }
    next(err);
  });

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ProFinances server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
