import { useState } from 'react';
import { FileText, ExternalLink } from 'lucide-react';
import { CAD_AND_PHOTO_ASSETS, PDF_DRAWINGS, MediaAsset } from '../data/locomotiveData';
import { ResilientImage } from './ResilientImage';
import { RealisticMechanismShowcase } from './RealisticMechanismShowcase';

type GalleryFilter = 'all' | MediaAsset['category'];

const FILTER_OPTIONS: Array<{ id: GalleryFilter; label: string }> = [
  { id: 'all', label: 'Todas as Vistas' },
  { id: 'cad-montagem', label: 'Montagem' },
  { id: 'cad-chassi', label: 'Carcaça & Caixa' },
  { id: 'cad-transmissao', label: 'Transmissão' },
  { id: 'motor-real', label: 'Motor Real' },
];

export function MechanicsSection() {
  const [filter, setFilter] = useState<GalleryFilter>('all');
  const [selectedId, setSelectedId] = useState<string>(CAD_AND_PHOTO_ASSETS[0].id);

  const filteredAssets =
    filter === 'all'
      ? CAD_AND_PHOTO_ASSETS
      : CAD_AND_PHOTO_ASSETS.filter((item) => item.category === filter);

  const selectedAsset =
    filteredAssets.find((item) => item.id === selectedId) ||
    filteredAssets[0] ||
    CAD_AND_PHOTO_ASSETS[0];

  return (
    <div className="space-y-10">
      {/* Cabeçalho e Pranchas Técnicas PDF */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
            Projeto Mecânico, Desenhos Cotados e Inspeção CAD
          </h1>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            Especificações geométricas extraídas das pranchas técnicas originais (<span className="font-mono">D-locomotiva.pdf</span> e{' '}
            <span className="font-mono">D-roda-eixo.pdf</span>) e vistas isométricas do modelo em Onshape.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {PDF_DRAWINGS.map((pdf) => (
            <article
              key={pdf.id}
              className="bg-slate-50 border border-slate-200 rounded-md p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3">
                    <FileText className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
                    <div>
                      <h2 className="text-base font-semibold text-slate-900">{pdf.title}</h2>
                      <p className="text-xs text-slate-500 mt-0.5">{pdf.scaleNote}</p>
                    </div>
                  </div>
                  <a
                    href={pdf.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white border border-slate-200 hover:border-blue-400 rounded-md transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Abrir PDF</span>
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t border-slate-200 text-xs">
                  {pdf.dimensions.map((dim) => (
                    <div key={dim.label}>
                      <dt className="text-slate-500">{dim.label}</dt>
                      <dd className="font-mono tabular-nums font-semibold text-slate-900 mt-0.5">
                        {dim.value}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            </article>
          ))}
        </div>

        {/* Diagrama Esquemático Vetorial das Cotas Principais */}
        <div className="border border-slate-200 rounded-md p-5 bg-slate-50">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h2 className="text-sm font-semibold text-slate-900">
              Esquema Dimensional Consolidado (Cotas em mm)
            </h2>
            <span className="text-xs text-slate-500 font-mono">
              Bitola oficial (centro a centro das rodas): 150 mm · Pista R10
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* SVG Perfil Lateral Locomotiva */}
            <svg
              viewBox="0 0 420 220"
              className="w-full h-52 bg-white border border-slate-200 rounded-sm"
              role="img"
              aria-label="Diagrama lateral cotado do modelo real: comprimento 250 mm, altura 180 mm e largura 200 mm"
            >
              {/* Perfil externo */}
              <path
                d="M 55 165 L 55 35 L 200 35 Q 290 35 345 125 L 365 142 L 330 165 Z"
                fill="#eff6ff"
                stroke="#1e293b"
                strokeWidth="2"
              />
              {/* Janela traseira e porta */}
              <rect x="75" y="55" width="38" height="48" rx="4" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
              <rect x="130" y="55" width="35" height="95" rx="3" fill="#ffffff" stroke="#475569" strokeWidth="1.5" />
              {/* Janela frontal */}
              <path
                d="M 185 55 L 220 55 Q 275 55 305 112 L 185 112 Z"
                fill="#ffffff"
                stroke="#475569"
                strokeWidth="1.5"
              />
              {/* Rodas indicativas */}
              <circle cx="110" cy="155" r="24" fill="#cbd5e1" fillOpacity="0.6" stroke="#1d4ed8" strokeWidth="1.5" />
              <circle cx="275" cy="155" r="24" fill="#cbd5e1" fillOpacity="0.6" stroke="#1d4ed8" strokeWidth="1.5" />
              {/* Motor central */}
              <rect x="165" y="128" width="58" height="30" rx="6" fill="#f59e0b" fillOpacity="0.4" stroke="#b45309" strokeWidth="1.5" />

              {/* Largura real informada */}
              <text x="210" y="20" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono font-semibold">
                Modelo Real · Largura: 200 mm · C×L×A: 250 × 200 × 180 mm
              </text>

              {/* Cota 250 mm (Comprimento) */}
              <line x1="55" y1="192" x2="365" y2="192" stroke="#1d4ed8" strokeWidth="1.2" />
              <line x1="55" y1="170" x2="55" y2="198" stroke="#94a3b8" strokeWidth="1" />
              <line x1="365" y1="148" x2="365" y2="198" stroke="#94a3b8" strokeWidth="1" />
              <text x="210" y="187" textAnchor="middle" className="fill-blue-800 text-[11px] font-mono font-semibold">
                250 mm (Comprimento)
              </text>

              {/* Cota 180 mm (Altura) */}
              <line x1="390" y1="35" x2="390" y2="165" stroke="#1d4ed8" strokeWidth="1.2" />
              <line x1="205" y1="35" x2="396" y2="35" stroke="#94a3b8" strokeWidth="1" />
              <line x1="335" y1="165" x2="396" y2="165" stroke="#94a3b8" strokeWidth="1" />
              <text x="382" y="102" textAnchor="end" className="fill-blue-800 text-[11px] font-mono font-semibold">
                180 mm (Alt.)
              </text>
            </svg>

            {/* SVG Conjunto Roda e Eixo */}
            <svg
              viewBox="0 0 420 220"
              className="w-full h-52 bg-white border border-slate-200 rounded-sm"
              role="img"
              aria-label="Diagrama cotado do conjunto roda-eixo bitola 150 mm e pista de 60 mm"
            >
              {/* Linha de centro */}
              <line x1="30" y1="100" x2="390" y2="100" stroke="#94a3b8" strokeDasharray="6 3" strokeWidth="1" />
              {/* Pontas Ø13 */}
              <rect x="48" y="88" width="22" height="24" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.5" />
              <rect x="350" y="88" width="22" height="24" fill="#cbd5e1" stroke="#1e293b" strokeWidth="1.5" />
              {/* Assentos Ø17,6 (20 mm) */}
              <rect x="70" y="82" width="32" height="36" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
              <rect x="318" y="82" width="32" height="36" fill="#94a3b8" stroke="#1e293b" strokeWidth="1.5" />
              {/* Corpo do eixo ajustado para bitola 150 mm */}
              <rect x="102" y="87" width="216" height="26" fill="#e2e8f0" stroke="#1e293b" strokeWidth="1.5" />
              {/* Rodas (sulco R10) com centros em x=86 e x=334 */}
              <path
                d="M 74 40 L 98 40 L 98 52 Q 86 60 74 52 Z"
                fill="#1d4ed8"
                fillOpacity="0.2"
                stroke="#1d4ed8"
                strokeWidth="1.5"
              />
              <rect x="74" y="40" width="24" height="120" rx="2" fill="#3b82f6" fillOpacity="0.14" stroke="#1d4ed8" strokeWidth="1.5" />
              <rect x="322" y="40" width="24" height="120" rx="2" fill="#3b82f6" fillOpacity="0.14" stroke="#1d4ed8" strokeWidth="1.5" />
              {/* Linhas de centro dos sulcos das rodas */}
              <line x1="86" y1="36" x2="86" y2="184" stroke="#1d4ed8" strokeDasharray="3 3" strokeWidth="1" />
              <line x1="334" y1="36" x2="334" y2="184" stroke="#1d4ed8" strokeDasharray="3 3" strokeWidth="1" />
              {/* Coroa no eixo */}
              <rect x="122" y="62" width="12" height="76" fill="#f59e0b" fillOpacity="0.35" stroke="#b45309" strokeWidth="1.5" />

              {/* Cota 150 mm centro a centro */}
              <line x1="86" y1="178" x2="334" y2="178" stroke="#1d4ed8" strokeWidth="1.4" />
              <text x="210" y="172" textAnchor="middle" className="fill-blue-800 text-[11px] font-mono font-semibold">
                150 mm (bitola centro a centro)
              </text>
              <text x="86" y="28" textAnchor="middle" className="fill-slate-800 text-[10px] font-mono">
                Roda Ø60,0 (Flange Ø63,5)
              </text>
              <text x="362" y="75" textAnchor="middle" className="fill-slate-800 text-[10px] font-mono">
                Ø13
              </text>
              <text x="144" y="55" textAnchor="start" className="fill-amber-800 text-[10px] font-mono">
                Coroa #25
              </text>
            </svg>
          </div>
        </div>
      </section>

      {/* Desenho Realista de Impressão 3D e Mecanismo de Funcionamento */}
      <RealisticMechanismShowcase />

      {/* Galeria Técnica Interativa de Vistas CAD */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Inspeção Visual de Modelos CAD e Subconjuntos
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Selecione uma vista abaixo para examinar encaixes mecânicos, transmissão por corrente e alinhamento de eixos.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar vistas CAD"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {FILTER_OPTIONS.map((opt) => {
              const active = filter === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setFilter(opt.id);
                    const nextList =
                      opt.id === 'all'
                        ? CAD_AND_PHOTO_ASSETS
                        : CAD_AND_PHOTO_ASSETS.filter((i) => i.category === opt.id);
                    if (nextList.length > 0 && !nextList.some((i) => i.id === selectedId)) {
                      setSelectedId(nextList[0].id);
                    }
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Inspetor Principal */}
          <div className="lg:col-span-8 bg-slate-50 border border-slate-200 rounded-md p-4 space-y-4">
            <div className="aspect-16/10 w-full bg-white border border-slate-200 rounded-sm overflow-hidden flex items-center justify-center">
              <ResilientImage
                src={selectedAsset.src}
                alt={selectedAsset.title}
                className="w-full h-full object-contain p-3"
              />
            </div>

            <div className="space-y-2">
              <h3 className="text-base font-bold text-slate-900" data-testid="cad-selected-title">
                {selectedAsset.title}
              </h3>
              <p className="text-sm text-slate-700 leading-relaxed">{selectedAsset.caption}</p>
              <ul className="space-y-1.5 pt-2 border-t border-slate-200 text-xs text-slate-600">
                {selectedAsset.highlights.map((note) => (
                  <li key={note} className="flex items-start gap-2">
                    <span className="text-blue-700 font-bold" aria-hidden="true">
                      •
                    </span>
                    <span>{note}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Lista de Miniaturas */}
          <div className="lg:col-span-4 space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {filteredAssets.map((item) => {
              const isSelected = item.id === selectedAsset.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left p-2.5 rounded-md border transition-colors flex items-center gap-3 ${
                    isSelected
                      ? 'bg-blue-50 border-blue-600'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="w-16 h-12 shrink-0 bg-slate-100 rounded-sm overflow-hidden border border-slate-200">
                    <ResilientImage
                      src={item.src}
                      alt={item.title}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 line-clamp-2 mt-0.5">{item.caption}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
}
