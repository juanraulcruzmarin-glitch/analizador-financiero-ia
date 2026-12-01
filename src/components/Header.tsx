interface HeaderProps {
  hasPortfolio: boolean;
  onActionClick: () => void;
}

export function Header({ hasPortfolio, onActionClick }: HeaderProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#perfil"
          className="flex items-center gap-2.5 text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 font-display focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-700 rounded-sm"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-emerald-700 shrink-0"
          >
            <rect x="2" y="13" width="4" height="8" rx="1" fill="currentColor" opacity="0.45" />
            <rect x="8" y="9" width="4" height="12" rx="1" fill="currentColor" opacity="0.7" />
            <rect x="14" y="4" width="4" height="17" rx="1" fill="currentColor" />
            <path
              d="M20 4L22 6M22 4V10"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>ProFinances</span>
        </a>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600"
        >
          <a
            href="#perfil"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Mi perfil
          </a>
          <a
            href="#portafolio"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Portafolio
          </a>
          <a
            href="#estrategia"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Estrategia
          </a>
          <a
            href="#metodologia"
            className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Metodología
          </a>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onActionClick}
            className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            {hasPortfolio ? 'Ajustar perfil' : 'Crear portafolio'}
          </button>
        </div>
      </div>
    </header>
  );
}
