export function MethodologySection() {
  return (
    <section id="metodologia" className="py-12 border-t border-slate-200">
      <div className="max-w-3xl mb-8">
        <h2 className="text-xl font-bold text-slate-900">Cómo construye ProFinances tu portafolio</h2>
        <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
          Cada recomendación combina reglas estrictas de salud financiera personal con selección fundamental
          de 5 compañías públicas reales.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <span className="text-xs font-mono font-semibold text-emerald-700">01. Liquidez primero</span>
          <h3 className="text-base font-semibold text-slate-900">
            Ingresos vs. capital disponible
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Separamos tus ingresos mensuales de tu capital único para invertir y revisamos si cuentas con un
            fondo de emergencia mínimo antes de sugerir exposición a renta variable.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <span className="text-xs font-mono font-semibold text-emerald-700">02. Edad y horizonte</span>
          <h3 className="text-base font-semibold text-slate-900">
            Ajuste dinámico del riesgo
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Quienes tienen más tiempo por delante pueden tolerar mayor peso en crecimiento de largo plazo; a
            mayor edad o menor horizonte, el enfoque prioriza estabilidad y dividendos.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
          <span className="text-xs font-mono font-semibold text-emerald-700">03. Precisión al 100%</span>
          <h3 className="text-base font-semibold text-slate-900">
            Exactamente 5 acciones en COP
          </h3>
          <p className="text-sm text-slate-600 leading-relaxed">
            Seleccionamos 5 compañías cotizadas reales diversificadas por sector y ajustamos matemáticamente los
            porcentajes y montos para sumar el 100% exacto de tu capital en pesos colombianos.
          </p>
        </div>
      </div>
    </section>
  );
}
