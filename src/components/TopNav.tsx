import { Download } from 'lucide-react';

export type SectionTab =
  | 'overview'
  | 'trials'
  | 'banner'
  | 'mechanics'
  | 'electronics'
  | 'firmware'
  | 'construction';

interface TopNavProps {
  activeTab: SectionTab;
  onSelectTab: (tab: SectionTab) => void;
  onExportReport: () => void;
}

const NAV_ITEMS: Array<{ id: SectionTab; label: string }> = [
  { id: 'overview', label: 'Relatório' },
  { id: 'trials', label: 'Provas 2D/3D' },
  { id: 'banner', label: 'Banner 60×90' },
  { id: 'mechanics', label: 'Mecânica' },
  { id: 'electronics', label: 'Eletrônica' },
  { id: 'firmware', label: 'Firmware' },
  { id: 'construction', label: 'Planta & Obra' },
];

export function TopNav({ activeTab, onSelectTab, onExportReport }: TopNavProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('overview');
          }}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-blue-700 rounded-sm"
        >
          Locomotiva T-12
        </a>

        <nav aria-label="Navegação principal" className="hidden lg:flex items-center gap-5">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`py-2 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-blue-700 ${
                  isActive
                    ? 'border-blue-700 text-slate-900'
                    : 'border-transparent text-slate-600 hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onExportReport}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exportar Relatório</span>
          </button>
        </div>
      </div>

      <nav
        aria-label="Navegação secundária móvel"
        className="flex lg:hidden items-center gap-1 px-4 py-1.5 border-t border-slate-100 overflow-x-auto bg-slate-50"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? 'bg-white text-slate-900 border border-slate-200'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
