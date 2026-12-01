import { useRef, useState } from 'react';
import { Info, X } from 'lucide-react';
import { Header } from './components/Header.tsx';
import { MethodologySection } from './components/MethodologySection.tsx';
import { PortfolioDashboard } from './components/PortfolioDashboard.tsx';
import { ProfileForm } from './components/ProfileForm.tsx';
import type { GeneratedPortfolio, UserProfileInput } from './types/portfolio.ts';

const INITIAL_PROFILE: UserProfileInput = {
  age: 24,
  monthlyIncomeCop: 4_200_000,
  monthlyExpensesCop: 2_500_000,
  emergencyFundCop: 9_000_000,
  availableCapitalCop: 10_000_000,
  horizonYears: 12,
  riskTolerance: 'high',
  objective: 'capital_growth',
};

function DashboardSkeleton() {
  return (
    <section
      aria-label="Cargando análisis de portafolio"
      className="py-10 border-t border-slate-200 space-y-6 animate-pulse"
    >
      <div className="space-y-2">
        <div className="h-4 w-48 bg-slate-200 rounded" />
        <div className="h-8 w-96 max-w-full bg-slate-200 rounded" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <div className="h-3 w-24 bg-slate-200 rounded" />
            <div className="h-7 w-32 bg-slate-200 rounded" />
            <div className="h-3 w-36 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 h-72 bg-white border border-slate-200 rounded-xl p-6" />
        <div className="lg:col-span-6 h-72 bg-white border border-slate-200 rounded-xl p-6" />
      </div>

      <div className="space-y-4">
        {[0, 1, 2, 3, 4].map((i) => (
          <div key={i} className="h-36 bg-white border border-slate-200 rounded-xl p-6" />
        ))}
      </div>
    </section>
  );
}

export default function App() {
  const [profile, setProfile] = useState<UserProfileInput>(INITIAL_PROFILE);
  const [portfolio, setPortfolio] = useState<GeneratedPortfolio | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('profinances_welcome_dismissed') !== 'true';
    } catch {
      return true;
    }
  });

  const dismissWelcome = () => {
    setShowWelcome(false);
    try {
      window.localStorage.setItem('profinances_welcome_dismissed', 'true');
    } catch {
      // Ignore storage failures
    }
  };

  const resultsRef = useRef<HTMLDivElement | null>(null);

  const handleGenerate = async () => {
    setError(null);
    setIsLoading(true);

    setTimeout(() => {
      resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 70_000);

    try {
      const response = await fetch('/api/portfolio/generate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(profile),
        signal: controller.signal,
      });

      const contentType = response.headers.get('content-type') ?? '';
      const rawText = await response.text();
      const trimmed = rawText.trim();

      if (!trimmed) {
        throw new Error('El servidor devolvió una respuesta vacía. Por favor intenta nuevamente.');
      }

      const looksLikeHtml = trimmed.startsWith('<') || contentType.includes('text/html');
      if (looksLikeHtml) {
        if (response.status === 404) {
          throw new Error(
            'No se encontró el servicio de generación de portafolios en el servidor. Intenta recargar la página.',
          );
        }
        throw new Error(
          'El servidor está iniciándose o experimentando alta carga temporal. Espera unos segundos e intenta de nuevo.',
        );
      }

      let data: unknown;
      try {
        data = JSON.parse(trimmed);
      } catch {
        throw new Error(
          'No pudimos interpretar la respuesta del servidor. Por favor intenta nuevamente en unos segundos.',
        );
      }

      const payload = data as Partial<GeneratedPortfolio> & { error?: string };

      if (!response.ok) {
        throw new Error(
          payload?.error || 'Ocurrió un error al generar el portafolio. Por favor intenta de nuevo.',
        );
      }

      if (
        !Array.isArray(payload.stocks) ||
        payload.stocks.length !== 5 ||
        !payload.projections ||
        !Array.isArray(payload.projections.scenarios) ||
        payload.projections.scenarios.length !== 3
      ) {
        throw new Error(
          'La respuesta recibida no contiene exactamente 5 acciones y sus proyecciones completas. Por favor intenta generar nuevamente.',
        );
      }

      setPortfolio(payload as GeneratedPortfolio);
    } catch (err: unknown) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(
          'El análisis tardó más de lo esperado. Por favor verifica tu conexión e intenta nuevamente.',
        );
      } else {
        const msg =
          err instanceof Error && !err.message.includes('Unexpected token')
            ? err.message
            : 'No pudimos conectar correctamente con el servicio de análisis. Intenta nuevamente.';
        setError(msg);
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  };

  const scrollToProfile = () => {
    const el = document.getElementById('perfil');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header
        hasPortfolio={portfolio !== null}
        onActionClick={portfolio ? scrollToProfile : handleGenerate}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {showWelcome && (
          <div
            role="region"
            aria-label="Bienvenida a ProFinances"
            className="mt-6 bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between gap-4"
          >
            <div className="space-y-1.5">
              <h2 className="text-sm font-semibold text-slate-900">
                Bienvenido a ProFinances
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                Esta aplicación construye un portafolio personalizado de exactamente 5 acciones reales en
                pesos colombianos (COP), adaptado a tu perfil de riesgo y objetivos de inversión.
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500 pt-0.5">
                <span>1. Ingresa tu edad, ingresos y capital</span>
                <span aria-hidden="true">·</span>
                <span>2. Define tu horizonte y riesgo</span>
                <span aria-hidden="true">·</span>
                <span>3. Recibe 5 acciones, proyecciones y Beta</span>
              </div>
            </div>
            <button
              type="button"
              onClick={dismissWelcome}
              aria-label="Ocultar mensaje de bienvenida"
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        <ProfileForm
          value={profile}
          onChange={setProfile}
          onSubmit={handleGenerate}
          isLoading={isLoading}
          error={error}
        />

        <div ref={resultsRef}>
          {isLoading && <DashboardSkeleton />}
          {!isLoading && portfolio && (
            <PortfolioDashboard
              key={portfolio.generatedAt}
              portfolio={portfolio}
              onEditProfile={scrollToProfile}
            />
          )}
          {!isLoading && !portfolio && (
            <section
              id="portafolio"
              className="py-10 border-t border-slate-200"
            >
              <div id="estrategia" className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
                <div className="max-w-2xl space-y-2">
                  <p className="text-xs font-medium text-emerald-700">
                    Portafolio pendiente de generación
                  </p>
                  <h2 className="text-xl font-bold text-slate-900">
                    Tu distribución de 5 acciones aparecerá aquí
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    Completa tu perfil financiero o elige uno de los perfiles de ejemplo arriba para ver el
                    análisis por edad, gráfico de distribución, diversificación sectorial y el detalle en
                    pesos colombianos (COP) de cada compañía.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleGenerate}
                  className="px-5 py-3 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start md:self-center"
                >
                  Generar portafolio ahora
                </button>
              </div>
            </section>
          )}
        </div>

        <MethodologySection />

        <aside
          aria-label="Aviso educativo"
          className="mb-10 bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3 text-xs text-slate-600 leading-relaxed"
        >
          <Info className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-semibold text-slate-900">Aviso educativo</p>
            <p>
              ProFinances es una herramienta exclusivamente educativa e informativa. Los portafolios,
              proyecciones y métricas mostradas no constituyen asesoría financiera ni recomendación de compra o
              venta de valores, y no garantizan rendimientos futuros.
            </p>
          </div>
        </aside>
      </main>

      <footer className="border-t border-slate-200 bg-white py-6">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <span>
            ProFinances · Herramienta educativa de asignación de portafolios en pesos colombianos (COP).
          </span>
          <span>
            La inversión en acciones conlleva riesgos de mercado y no garantiza rendimientos futuros.
          </span>
        </div>
      </footer>
    </div>
  );
}
