import { useEffect, useRef, useState } from 'react';
import { ChevronDown, Download, FileDown, FileText, Loader2, Printer } from 'lucide-react';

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
  onExportCompletePdf: () => void;
  onOpenDossierPreview: () => void;
  onOpenGoogleDocs: () => void;
  isExportingPdf: boolean;
  pdfStatusMessage?: string | null;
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

export function TopNav({
  activeTab,
  onSelectTab,
  onExportReport,
  onExportCompletePdf,
  onOpenDossierPreview,
  onOpenGoogleDocs,
  isExportingPdf,
  pdfStatusMessage,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleOutsideClick = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [menuOpen]);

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

        <div ref={menuContainerRef} className="relative shrink-0 flex items-center gap-2">
          {pdfStatusMessage && (
            <span
              role="status"
              data-testid="pdf-export-status"
              className="hidden sm:inline-block text-[11px] font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-md"
            >
              {pdfStatusMessage}
            </span>
          )}

          <button
            type="button"
            data-testid="export-menu-button"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {isExportingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isExportingPdf ? 'Gerando...' : 'Exportar Docs / PDF'}</span>
            <ChevronDown className="w-3.5 h-3.5 opacity-80" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              aria-label="Opções de exportação"
              className="absolute right-0 top-full mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-xl py-1.5 z-40"
            >
              <button
                type="button"
                role="menuitem"
                data-testid="btn-open-google-docs-modal"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenGoogleDocs();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors flex items-start gap-3"
              >
                <FileText className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Baixar Relatório Google Docs (.DOCX · Modelo UFSC)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Edite integrantes/grupo e baixe .docx no padrão UFSC com cálculos coloridos, imagens 3D e animações.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                data-testid="btn-export-complete-pdf"
                disabled={isExportingPdf}
                onClick={() => {
                  setMenuOpen(false);
                  onExportCompletePdf();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-blue-50 transition-colors flex items-start gap-3 border-t border-slate-100 disabled:opacity-60"
              >
                <FileDown className="w-4 h-4 text-slate-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Baixar PDF Completo (Relatório + Todas as Páginas)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Compila relatório, provas 2D/3D, banner 60×90, mecânica, eletrônica, firmware e planta em A4.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                data-testid="btn-open-dossier-preview"
                onClick={() => {
                  setMenuOpen(false);
                  onOpenDossierPreview();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-start gap-3 border-t border-slate-100"
              >
                <Printer className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-bold text-slate-900">
                    Visualizar / Imprimir Tudo em PDF (A4)
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    Abre o dossiê unificado com todas as páginas prontas para impressão direta no navegador.
                  </p>
                </div>
              </button>

              <button
                type="button"
                role="menuitem"
                data-testid="btn-export-markdown"
                onClick={() => {
                  setMenuOpen(false);
                  onExportReport();
                }}
                className="w-full text-left px-4 py-2.5 hover:bg-slate-50 transition-colors flex items-start gap-3 border-t border-slate-100"
              >
                <FileText className="w-4 h-4 text-slate-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs font-semibold text-slate-800">
                    Baixar Relatório Técnico (.md)
                  </p>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    Exporta apenas o texto estruturado em Markdown para edição rápida.
                  </p>
                </div>
              </button>
            </div>
          )}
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

