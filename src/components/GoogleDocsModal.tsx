import { useEffect, useState } from 'react';
import {
  FileText,
  Download,
  Loader2,
  Plus,
  Trash2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { CompletePdfExportInput } from '../utils/pdfExportManifest';
import {
  DEFAULT_PROJECT_COSTS,
  GoogleDocsReportMetadata,
  buildUfscReportContent,
  formatBrl,
} from '../utils/googleDocsExporter';
import {
  ColoredCalculationSnapshots,
  TrialAnimationSnapshots,
  renderColoredCalculationsPngs,
  renderTrialAnimationSequencesPngs,
} from '../utils/reportVisualSnapshots';
import { generateMdfLaserSvg } from '../utils/locomotiveBlueprint';
import { ResilientImage } from './ResilientImage';

interface GoogleDocsModalProps {
  isOpen: boolean;
  onClose: () => void;
  exportInput: CompletePdfExportInput;
  meta: GoogleDocsReportMetadata;
  onChangeMeta: (next: GoogleDocsReportMetadata) => void;
  onDownloadDocx: () => void;
  isGeneratingDocx: boolean;
  lastExportMessage?: string | null;
}

export function GoogleDocsModal({
  isOpen,
  onClose,
  exportInput,
  meta,
  onChangeMeta,
  onDownloadDocx,
  isGeneratingDocx,
  lastExportMessage,
}: GoogleDocsModalProps) {
  const [calcSnapshots, setCalcSnapshots] = useState<ColoredCalculationSnapshots | null>(null);
  const [animSnapshots, setAnimSnapshots] = useState<TrialAnimationSnapshots | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);

    Promise.all([
      renderColoredCalculationsPngs(exportInput.drivetrainParams, exportInput.compInputs),
      renderTrialAnimationSequencesPngs(exportInput.compInputs),
    ])
      .then(([calcs, anims]) => {
        if (!active) return;
        setCalcSnapshots(calcs);
        setAnimSnapshots(anims);
      })
      .catch(() => {
        // Fallback silencioso mantendo texto e tabelas na prévia
      });

    return () => {
      active = false;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose, exportInput]);

  if (!isOpen) return null;

  const content = buildUfscReportContent(exportInput, meta);
  const mdfLaserSvg = generateMdfLaserSvg(exportInput.blueprintConfig);

  const handleMemberChange = (
    idx: number,
    field: 'matricula' | 'turma' | 'nome',
    value: string,
  ) => {
    const nextMembers = meta.members.map((m, i) =>
      i === idx ? { ...m, [field]: value } : m,
    );
    onChangeMeta({ ...meta, members: nextMembers });
  };

  const handleAddMember = () => {
    onChangeMeta({
      ...meta,
      members: [
        ...meta.members,
        { matricula: '20260004', turma: 'A', nome: 'Novo Integrante' },
      ],
    });
  };

  const handleRemoveMember = (idx: number) => {
    if (meta.members.length <= 1) return;
    onChangeMeta({
      ...meta,
      members: meta.members.filter((_, i) => i !== idx),
    });
  };

  const handleCostValueChange = (id: string, rawVal: string) => {
    const normalized = rawVal.replace(',', '.').trim();
    const parsed = normalized === '' ? null : Number(normalized);
    const items = meta.costItems?.length ? meta.costItems : DEFAULT_PROJECT_COSTS;
    const nextCosts = items.map((item) =>
      item.id === id
        ? {
            ...item,
            paidAmountBrl: parsed !== null && !Number.isNaN(parsed) ? parsed : null,
          }
        : item,
    );
    onChangeMeta({ ...meta, costItems: nextCosts });
  };

  const resolvePreviewImageUrls = (figId: string): string[] => {
    switch (figId) {
      case 'fig-1':
        return ['/assets/aistudio/IMG-20261125-WA0032_3e2c74c3.jpg'];
      case 'fig-2':
        return [
          '/assets/aistudio/Screenshot_20261123-131921_be2744b3.png',
          '/assets/aistudio/Screenshot_20261123-132010_c894acef.png',
        ];
      case 'fig-3':
        return [
          '/assets/aistudio/Screenshot_20261123-131937_f8cb4674.png',
          '/assets/aistudio/Screenshot_20261123-131814_2c8688c7.png',
          '/assets/aistudio/Screenshot_20261124-174743_ebaa58b6.png',
        ];
      case 'fig-4':
        return [
          '/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg',
          '/assets/aistudio/IMG_20261125_122524076_4196c67b.jpg',
        ];
      case 'fig-5':
        return [
          exportInput.mechanismImages?.cutawaySrc ?? '',
          exportInput.mechanismImages?.closeupSrc ?? '',
        ].filter(Boolean);
      case 'fig-6':
        return calcSnapshots ? [calcSnapshots.board1TransmissionAndTorque.dataUrl] : [];
      case 'fig-7':
        return calcSnapshots ? [calcSnapshots.board2ForcesRampAndBattery.dataUrl] : [];
      case 'fig-8':
        return calcSnapshots ? [calcSnapshots.board3ChainsAndBarChart.dataUrl] : [];
      case 'fig-9':
        return animSnapshots ? [animSnapshots.helpers.dataUrl] : [];
      case 'fig-10':
        return animSnapshots ? [animSnapshots.elevation.dataUrl] : [];
      case 'fig-11':
        return animSnapshots ? [animSnapshots.acceleration.dataUrl] : [];
      case 'fig-12':
        return animSnapshots ? [animSnapshots.tugOfWar.dataUrl] : [];
      default:
        return [];
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Gerador e Pré-visualização de Relatório Google Docs (.DOCX)"
      className="fixed inset-0 z-50 bg-slate-900/75 backdrop-blur-xs flex flex-col"
    >
      {/* Top Toolbar */}
      <div className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-md bg-blue-50 border border-blue-200 flex items-center justify-center">
            <FileText className="w-5 h-5 text-blue-700" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Relatório Oficial UFSC — Formato Google Docs (.DOCX)
            </h2>
            <p className="text-xs text-slate-600">
              Baseado integralmente em Modelo.pdf · Contém imagens anexas, cálculos coloridos e animações das 4 provas.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {lastExportMessage && (
            <span
              data-testid="docx-download-status"
              className="hidden md:inline-flex items-center gap-1.5 text-xs font-mono text-emerald-800 bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 rounded-md"
            >
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {lastExportMessage}
            </span>
          )}
          <button
            type="button"
            data-testid="btn-download-google-docx"
            disabled={isGeneratingDocx}
            onClick={onDownloadDocx}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-60"
          >
            {isGeneratingDocx ? (
              <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-4 h-4" aria-hidden="true" />
            )}
            <span>
              {isGeneratingDocx
                ? 'Empacotando .DOCX...'
                : 'Baixar para Google Docs (.DOCX)'}
            </span>
          </button>
          <button
            type="button"
            data-testid="btn-close-google-docs-modal"
            onClick={onClose}
            aria-label="Fechar pré-visualização Google Docs"
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Main Content Split: Config Sidebar + Live UFSC Document Preview */}
      <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        {/* Left Config Sidebar */}
        <aside className="lg:col-span-4 bg-white border-r border-slate-200 overflow-y-auto p-5 space-y-5">
          <div className="bg-blue-50 border border-blue-200 rounded-md p-3.5 text-xs text-blue-950 leading-relaxed">
            <strong>Como abrir no Google Docs:</strong> clique em{' '}
            <span className="font-semibold">Baixar para Google Docs (.DOCX)</span> e envie o arquivo baixado ao seu Google Drive ou use{' '}
            <span className="font-mono">Arquivo → Abrir</span> no Docs. Cabeçalho UFSC, tabelas ABNT, imagens CAD e quadros de cálculo serão preservados.
          </div>

          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Cabeçalho do Modelo UFSC
            </h3>
            <div>
              <label htmlFor="gdoc-group" className="block text-xs font-medium text-slate-700 mb-1">
                Identificação do Grupo
              </label>
              <input
                id="gdoc-group"
                type="text"
                value={meta.groupName}
                onChange={(e) => onChangeMeta({ ...meta, groupName: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="gdoc-course" className="block text-xs font-medium text-slate-700 mb-1">
                Disciplina / Evento
              </label>
              <input
                id="gdoc-course"
                type="text"
                value={meta.courseOrEventLine}
                onChange={(e) => onChangeMeta({ ...meta, courseOrEventLine: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
            </div>
            <div>
              <label htmlFor="gdoc-title" className="block text-xs font-medium text-slate-700 mb-1">
                Título Central do Relatório
              </label>
              <input
                id="gdoc-title"
                type="text"
                value={meta.reportTitle}
                onChange={(e) => onChangeMeta({ ...meta, reportTitle: e.target.value })}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md"
              />
            </div>
          </div>

          <div className="space-y-3 border-t border-slate-200 pt-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Integrantes (ordenados A–Z automaticamente)
              </h3>
              <button
                type="button"
                onClick={handleAddMember}
                className="inline-flex items-center gap-1 px-2 py-1 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                Adicionar
              </button>
            </div>

            <div className="space-y-2.5">
              {meta.members.map((m, idx) => (
                <div
                  key={`member-edit-${idx}`}
                  className="bg-slate-50 border border-slate-200 rounded-md p-2.5 space-y-2"
                >
                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      aria-label={`Matrícula do integrante ${idx + 1}`}
                      value={m.matricula}
                      placeholder="Matrícula"
                      onChange={(e) => handleMemberChange(idx, 'matricula', e.target.value)}
                      className="col-span-5 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-sm"
                    />
                    <input
                      type="text"
                      aria-label={`Turma do integrante ${idx + 1}`}
                      value={m.turma}
                      placeholder="Turma"
                      onChange={(e) => handleMemberChange(idx, 'turma', e.target.value)}
                      className="col-span-4 px-2 py-1 text-xs font-mono bg-white border border-slate-300 rounded-sm"
                    />
                    <button
                      type="button"
                      disabled={meta.members.length <= 1}
                      onClick={() => handleRemoveMember(idx)}
                      aria-label={`Remover integrante ${idx + 1}`}
                      className="col-span-3 inline-flex items-center justify-center text-rose-700 bg-white border border-slate-300 hover:bg-rose-50 rounded-sm disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <input
                    type="text"
                    aria-label={`Nome completo do integrante ${idx + 1}`}
                    value={m.nome}
                    placeholder="Nome do Estudante"
                    onChange={(e) => handleMemberChange(idx, 'nome', e.target.value)}
                    className="w-full px-2 py-1 text-xs bg-white border border-slate-300 rounded-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Custos do Projeto (Tabela 4)
              </h3>
              <span className="text-xs font-mono font-bold text-emerald-800">
                {formatBrl(content.costTotals.totalPaidBrl)}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              Valores já extraídos dos comprovantes; preencha abaixo caso tenha o valor de Rodas ou Transmissão:
            </p>
            <div className="space-y-1.5">
              {(meta.costItems?.length ? meta.costItems : DEFAULT_PROJECT_COSTS).map((c) => (
                <div
                  key={c.id}
                  className="flex items-center justify-between gap-2 bg-slate-50 border border-slate-200 rounded-sm px-2.5 py-1.5"
                >
                  <span className="text-[11px] text-slate-800 leading-tight truncate" title={c.description}>
                    {c.description}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    aria-label={`Valor R$ de ${c.description}`}
                    placeholder="A def."
                    value={c.paidAmountBrl === null ? '' : String(c.paidAmountBrl)}
                    onChange={(e) => handleCostValueChange(c.id, e.target.value)}
                    className="w-20 shrink-0 px-2 py-1 text-xs font-mono text-right bg-white border border-slate-300 rounded-sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-slate-200 pt-4 text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-800">Conteúdo incluído no .DOCX:</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Cabeçalho oficial UFSC Campus Joinville + tabela do grupo</li>
              <li>Seção 1 (Introdução + 4 palavras-chave definidas)</li>
              <li>Seção 2 (Materiais e Métodos: MDF, Impressão 3D, ALOBRAX, BTS7960)</li>
              <li>Seção 3 (Resultados e Discussão com 4 Tabelas, 2 Quadros e 13 Figuras)</li>
              <li>Tabela 4 completa com custos e valores das imagens anexas</li>
              <li>3 pranchas de Cálculos Visuais Coloridos + Gráfico Comparativo</li>
              <li>4 pranchas de Animação por Quadros das Provas 4.2 a 4.5</li>
              <li>Seção 4 (Conclusões), Referências ABNT e Apêndice A</li>
            </ul>
          </div>
        </aside>

        {/* Right Live A4 Preview */}
        <div
          data-testid="google-docs-preview-sheet"
          className="lg:col-span-8 bg-slate-200 overflow-y-auto p-4 sm:p-8"
        >
          <article className="max-w-[820px] mx-auto bg-white shadow-lg border border-slate-300 p-8 sm:p-12 space-y-6 font-serif text-slate-900">
            {/* Header UFSC idêntico ao Modelo.pdf */}
            <header className="flex items-start gap-6">
              <img
                src="/assets/ufsc_joinville_logo.png"
                alt="Brasão UFSC Joinville"
                className="w-20 h-auto shrink-0"
              />
              <div className="text-sm leading-snug pt-2 space-y-0.5">
                <p className="font-bold">{meta.institutionLine1}</p>
                <p>{meta.institutionLine2}</p>
                <p>{meta.institutionLine3}</p>
                <p className="font-bold">{meta.courseOrEventLine}</p>
              </div>
            </header>

            <p className="text-center font-bold text-sm pt-2">{meta.groupName}</p>

            {/* Tabela de Integrantes */}
            <table className="w-full border-collapse border border-slate-800 text-xs">
              <thead>
                <tr className="bg-slate-50">
                  <th className="border border-slate-800 px-2.5 py-1.5 text-center w-28">
                    Matrícula
                  </th>
                  <th className="border border-slate-800 px-2.5 py-1.5 text-center w-20">
                    Turma
                  </th>
                  <th className="border border-slate-800 px-2.5 py-1.5 text-center">
                    Nome do Estudante (em ordem alfabética)
                  </th>
                </tr>
              </thead>
              <tbody>
                {content.sortedMembers.map((m, idx) => (
                  <tr key={`${m.matricula}-${idx}`}>
                    <td className="border border-slate-800 px-2.5 py-1 text-center font-mono">
                      {m.matricula}
                    </td>
                    <td className="border border-slate-800 px-2.5 py-1 text-center font-mono">
                      {m.turma}
                    </td>
                    <td className="border border-slate-800 px-2.5 py-1">{m.nome}</td>
                  </tr>
                ))}
              </tbody>
            </table>

            <h1 className="text-center font-bold text-base uppercase tracking-wide pt-4 pb-2">
              {meta.reportTitle}
            </h1>

            {/* 1 INTRODUÇÃO */}
            <section className="space-y-2.5">
              <h2 className="font-bold text-sm uppercase">1 INTRODUÇÃO</h2>
              {content.introParagraphs.map((p, i) => (
                <p key={i} className="text-xs leading-relaxed text-justify">
                  {p}
                </p>
              ))}
              <ul className="space-y-1.5 text-xs leading-relaxed text-justify pl-2">
                {content.keywords.map((kw) => (
                  <li key={kw.term}>
                    <strong>{kw.term}:</strong> {kw.definition}
                  </li>
                ))}
              </ul>
            </section>

            {/* 2 MATERIAIS E MÉTODOS */}
            <section className="space-y-2.5">
              <h2 className="font-bold text-sm uppercase">2 MATERIAIS E MÉTODOS</h2>
              {content.materialsParagraphs.map((p, i) => (
                <p key={i} className="text-xs leading-relaxed text-justify">
                  {p}
                </p>
              ))}
              <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed text-justify">
                {content.materialsBullets.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ol>
            </section>

            {/* 3 RESULTADOS E DISCUSSÃO */}
            <section className="space-y-4">
              <h2 className="font-bold text-sm uppercase">3 RESULTADOS E DISCUSSÃO</h2>
              {content.resultsDiscussionParagraphs.map((p, i) => (
                <p key={i} className="text-xs leading-relaxed text-justify">
                  {p}
                </p>
              ))}

              {/* Tabela 1 */}
              <div className="space-y-1.5 pt-2">
                <p className="text-xs text-center">
                  <strong>Tabela 1 –</strong> Verificação dimensional e critérios de inspeção técnica frente ao Regulamento Cavalos de Ferro 2026 (unidades SI / mm).
                </p>
                <table className="w-full text-[11px] border-t-2 border-b-2 border-slate-900 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900">
                      {content.inspectionTableRows[0].map((col) => (
                        <th key={col} className="py-1.5 px-2 text-left font-bold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.inspectionTableRows.slice(1).map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="py-1 px-2">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-center text-slate-700">
                  Fonte: Elaborado pelos autores (2026).
                </p>
              </div>

              {/* Tabela 2 */}
              <div className="space-y-1.5 pt-2">
                <p className="text-xs text-center">
                  <strong>Tabela 2 –</strong> Especificações numéricas de transmissão por duas correntes, desempenho eletromecânico e comprimentos das Correntes 1 e 2.
                </p>
                <table className="w-full text-[11px] border-t-2 border-b-2 border-slate-900 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900">
                      {content.specsTableRows[0].map((col) => (
                        <th key={col} className="py-1.5 px-2 text-left font-bold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.specsTableRows.slice(1).map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="py-1 px-2">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-center text-slate-700">
                  Fonte: Elaborado pelos autores (2026).
                </p>
              </div>

              {/* Tabela 3 */}
              <div className="space-y-1.5 pt-2">
                <p className="text-xs text-center">
                  <strong>Tabela 3 –</strong> Desempenho simulado da Locomotiva T-12 frente aos limites mínimos do Regulamento e pontuação projetada (Ficha 2).
                </p>
                <table className="w-full text-[11px] border-t-2 border-b-2 border-slate-900 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900">
                      {content.trialsTableRows[0].map((col) => (
                        <th key={col} className="py-1.5 px-2 text-left font-bold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.trialsTableRows.slice(1).map((row, idx) => (
                      <tr key={idx} className="border-b border-slate-200">
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="py-1 px-2">
                            {val}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-center text-slate-700">
                  Fonte: Elaborado pelos autores (2026).
                </p>
              </div>

              {/* Tabela 4 (Levantamento de Custos) */}
              <div className="space-y-1.5 pt-2" data-testid="gdoc-tabela4-custos">
                <p className="text-xs text-center">
                  <strong>Tabela 4 –</strong> Levantamento de custos dos materiais, eletrônica, conjunto motriz e ferramental da Locomotiva T-12.
                </p>
                <table className="w-full text-[11px] border-t-2 border-b-2 border-slate-900 border-collapse">
                  <thead>
                    <tr className="border-b border-slate-900">
                      {content.costsTableRows[0].map((col) => (
                        <th key={col} className="py-1.5 px-2 text-left font-bold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.costsTableRows.slice(1).map((row, idx, arr) => {
                      const isTotal = idx === arr.length - 1;
                      return (
                        <tr
                          key={idx}
                          className={`border-b ${isTotal ? 'border-slate-900 font-bold bg-slate-50' : 'border-slate-200'}`}
                        >
                          {row.map((val, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-1 px-2 ${cIdx === 3 ? 'text-right font-mono whitespace-nowrap' : ''}`}
                            >
                              {val}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="text-[11px] text-center text-slate-700">
                  Fonte: Elaborado pelos autores com base nos comprovantes de aquisição (2026).
                </p>
              </div>

              {/* Quadro 1 */}
              <div className="space-y-1.5 pt-2">
                <p className="text-xs text-center">
                  <strong>Quadro 1 –</strong> Justificativa de engenharia para seleção dos materiais (MDF, Impressão 3D, Aço 1045) e posicionamento traseiro do engate.
                </p>
                <table className="w-full text-[11px] border border-slate-800 border-collapse">
                  <thead>
                    <tr className="bg-slate-100">
                      {content.materialsRationaleQuadroRows[0].map((col) => (
                        <th key={col} className="border border-slate-800 py-1.5 px-2 text-left font-bold">
                          {col}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {content.materialsRationaleQuadroRows.slice(1).map((row, idx) => (
                      <tr key={idx}>
                        <td className="border border-slate-800 py-1.5 px-2 font-bold w-48 align-top">
                          {row[0]}
                        </td>
                        <td className="border border-slate-800 py-1.5 px-2">{row[1]}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="text-[11px] text-center text-slate-700">
                  Fonte: Elaborado pelos autores (2026).
                </p>
              </div>

              {/* Figuras 1 a 13 */}
              <div className="space-y-6 pt-3">
                {content.figures.map((fig) => {
                  const urls = resolvePreviewImageUrls(fig.id);
                  return (
                    <figure key={fig.id} className="space-y-2 border-t border-slate-200 pt-4">
                      <figcaption className="text-xs text-center">
                        <strong>Figura {fig.number} –</strong> {fig.caption}
                      </figcaption>

                      {fig.id === 'fig-13' ? (
                        <div
                          className="max-w-lg mx-auto border border-slate-200 p-2 bg-white overflow-hidden [&_svg]:w-full [&_svg]:h-auto"
                          dangerouslySetInnerHTML={{ __html: mdfLaserSvg }}
                        />
                      ) : (
                        <div
                          className={`grid gap-3 ${
                            urls.length === 1
                              ? 'grid-cols-1'
                              : urls.length === 2
                                ? 'grid-cols-2'
                                : 'grid-cols-3'
                          }`}
                        >
                          {urls.map((src, i) => (
                            <div
                              key={`${fig.id}-${i}`}
                              className="border border-slate-200 bg-slate-50 rounded-xs p-1.5 flex items-center justify-center"
                            >
                              <ResilientImage
                                src={src}
                                alt={`Figura ${fig.number}`}
                                className="max-h-72 w-auto object-contain"
                              />
                            </div>
                          ))}
                        </div>
                      )}

                      <p className="text-[11px] text-center text-slate-700">{fig.source}</p>
                    </figure>
                  );
                })}
              </div>
            </section>

            {/* 4 CONCLUSÕES */}
            <section className="space-y-2.5 pt-2">
              <h2 className="font-bold text-sm uppercase">4 CONCLUSÕES</h2>
              {content.conclusionParagraphs.map((p, i) => (
                <p key={i} className="text-xs leading-relaxed text-justify">
                  {p}
                </p>
              ))}
            </section>

            {/* REFERÊNCIAS */}
            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-sm uppercase">REFERÊNCIAS</h2>
              <ul className="space-y-1.5 text-[11px] leading-snug">
                {content.references.map((ref, i) => (
                  <li key={i}>{ref}</li>
                ))}
              </ul>
            </section>

            {/* APÊNDICES */}
            <section className="space-y-2 pt-2">
              <h2 className="font-bold text-sm uppercase">APÊNDICES</h2>
              <p className="text-xs font-bold">{content.appendixTitle}</p>
              <div className="space-y-1.5 text-xs leading-relaxed">
                {content.appendixItems.map((item, i) => (
                  <p key={i}>{item}</p>
                ))}
              </div>
            </section>
          </article>
        </div>
      </div>
    </div>
  );
}
