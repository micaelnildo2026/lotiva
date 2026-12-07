import { useEffect, useState } from 'react';
import { Download, Printer, X, FileCheck2, Loader2 } from 'lucide-react';
import {
  BOM_ITEMS,
  CAD_AND_PHOTO_ASSETS,
  CONSTRUCTION_PHASES,
  DIAGNOSTICS_MATRIX,
  PDF_DRAWINGS,
  PINOUT_CONNECTIONS,
} from '../data/locomotiveData';
import { renderBannerToDataUrl } from '../utils/bannerRenderer';
import {
  calculateDrivetrainPerformance,
  generateFirmwareCode,
} from '../utils/locomotiveMath';
import {
  computeAeroMetrics,
  generateMdfLaserSvg,
  getMdfPartsList,
} from '../utils/locomotiveBlueprint';
import {
  CompletePdfExportInput,
  buildPdfExportManifest,
} from '../utils/pdfExportManifest';
import { RegulationBarChart } from './RegulationBarChart';
import { VisualEngineeringFormulas } from './VisualEngineeringFormulas';
import { ResilientImage } from './ResilientImage';

interface DossierPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDownloadPdf: () => void;
  isGeneratingPdf: boolean;
  exportInput: CompletePdfExportInput;
}

export function DossierPrintModal({
  isOpen,
  onClose,
  onDownloadPdf,
  isGeneratingPdf,
  exportInput,
}: DossierPrintModalProps) {
  const [bannerPreviewUrl, setBannerPreviewUrl] = useState<string>('');

  useEffect(() => {
    if (!isOpen) return;
    document.body.setAttribute('data-print-mode', 'dossier');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.removeAttribute('data-print-mode');
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const summary = buildPdfExportManifest(exportInput).summary;
    renderBannerToDataUrl(exportInput.bannerMeta, exportInput.compInputs, summary).then(
      (url) => {
        if (active && url) setBannerPreviewUrl(url);
      },
    );
    return () => {
      active = false;
    };
  }, [isOpen, exportInput]);

  if (!isOpen) return null;

  const manifest = buildPdfExportManifest(exportInput);
  const { summary, aeroMetrics, mdfParts } = manifest;
  const perf = calculateDrivetrainPerformance(exportInput.drivetrainParams);
  const firmwareCode = generateFirmwareCode(exportInput.firmwareConfig);
  const laserSvg = generateMdfLaserSvg(exportInput.blueprintConfig).replace(
    /width="560mm" height="460mm"/,
    'class="w-full h-auto"',
  );
  const completedMap = exportInput.completedChecklistSteps ?? {};

  const handleBrowserPrint = () => {
    document.body.setAttribute('data-print-mode', 'dossier');
    window.print();
  };

  return (
    <div
      id="dossier-print-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dossier-modal-title"
      data-testid="dossier-print-modal"
      className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs overflow-y-auto p-3 sm:p-6"
    >
      {/* Barra superior fixa não imprimível */}
      <div className="no-print sticky top-0 z-10 max-w-5xl mx-auto mb-4 bg-slate-900 text-white border border-slate-700 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-xl">
        <div className="flex items-center gap-2.5 min-w-0">
          <FileCheck2 className="w-5 h-5 text-blue-400 shrink-0" aria-hidden="true" />
          <div className="min-w-0">
            <h2 id="dossier-modal-title" className="text-sm font-bold truncate">
              Dossiê Completo em PDF — Relatório + Todas as 7 Páginas
            </h2>
            <p className="text-[11px] text-slate-300 font-mono truncate">
              {manifest.sections.length} blocos consolidados · Pontuação {summary.totalScore.toFixed(1)}/50 pts · Bitola {exportInput.compInputs.inspection.trackGaugeMm} mm
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onDownloadPdf}
            disabled={isGeneratingPdf}
            data-testid="dossier-download-pdf-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-md transition-colors disabled:opacity-60"
          >
            {isGeneratingPdf ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            <span>{isGeneratingPdf ? 'Gerando .PDF...' : 'Baixar Arquivo .PDF (A4)'}</span>
          </button>

          <button
            type="button"
            onClick={handleBrowserPrint}
            data-testid="dossier-browser-print-btn"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-900 bg-amber-100 hover:bg-amber-200 rounded-md transition-colors"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Imprimir / PDF Navegador (A4)</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar visualização do dossiê"
            data-testid="dossier-close-btn"
            className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-slate-200 bg-slate-800 hover:bg-slate-700 rounded-md transition-colors"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Fechar</span>
          </button>
        </div>
      </div>

      {/* Folha A4 Consolidada */}
      <article
        id="dossier-print-sheet"
        className="max-w-5xl mx-auto bg-white text-slate-900 border border-slate-300 rounded-lg shadow-2xl p-6 sm:p-10 space-y-10"
      >
        {/* Capa / Cabeçalho Consolidado */}
        <header className="border-b-2 border-slate-900 pb-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-blue-800 font-semibold">
            <span>DOSSIÊ TÉCNICO COMPLETO · DESAFIO CAVALOS DE FERRO 2026 (UFSC JOINVILLE)</span>
            <span>EMITIDO EM {manifest.generatedIsoDate}</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-950">
            Locomotiva T-12 — Relatório Técnico Completo e Pranchas de Engenharia
          </h1>
          <p className="text-sm text-slate-700 leading-relaxed">
            Documento unificado reunindo o Relatório Técnico Oficial e todas as páginas da plataforma:{' '}
            <strong>{exportInput.bannerMeta.teamName}</strong> · {exportInput.bannerMeta.institution} ·{' '}
            {exportInput.bannerMeta.captainName}.
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2 text-xs">
            <div className="bg-slate-900 text-white rounded-md p-3">
              <p className="text-slate-300">Pontuação Ficha 2</p>
              <p className="text-lg font-bold font-mono mt-0.5">{summary.totalScore.toFixed(1)} / 50 pts</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Bitola / Engate</p>
              <p className="text-sm font-bold font-mono mt-0.5">
                {exportInput.compInputs.inspection.trackGaugeMm} mm · {exportInput.compInputs.inspection.couplerHeightMm} mm
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Massa / Engrenagens</p>
              <p className="text-sm font-bold font-mono mt-0.5">
                {exportInput.compInputs.inspection.massGrams} g · {exportInput.drivetrainParams.motorPinionTeeth}T→{exportInput.drivetrainParams.axleSprocketTeeth}T / {exportInput.drivetrainParams.transferRearTeeth ?? 10}T→{exportInput.drivetrainParams.transferFrontTeeth ?? 11}T
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Tração / Corrente</p>
              <p className="text-sm font-bold font-mono mt-0.5">
                {summary.effectiveTractiveN} N · {perf.estimatedCurrentA.toFixed(1)} A
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 rounded-md p-3">
              <p className="text-slate-500">Progresso Obra</p>
              <p className="text-sm font-bold font-mono mt-0.5">
                {manifest.checklistDone}/{manifest.checklistTotal} itens
              </p>
            </div>
          </div>

          {/* Sumário das 10 Seções */}
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4">
            <p className="text-xs font-bold text-slate-900 mb-2">Índice Consolidado (Relatório + 7 Páginas):</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-700">
              {manifest.sections.map((sec) => (
                <div key={sec.id} className="flex items-center justify-between gap-2 border-b border-slate-200/70 py-1">
                  <span className="font-medium text-slate-900">{sec.title}</span>
                  <span className="text-[11px] font-mono text-slate-500 shrink-0">[{sec.sourceTab}]</span>
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Seção 1-3: Relatório Técnico, Especificações, Diagrama de Blocos e Fórmulas */}
        <section className="space-y-6">
          <div className="border-l-4 border-blue-700 pl-3">
            <p className="text-xs font-mono text-blue-700 font-semibold">ABA: RELATÓRIO TÉCNICO</p>
            <h2 className="text-xl font-bold text-slate-900">
              1. Sumário Executivo, Diagrama de Blocos e Especificações Motor/Bateria
            </h2>
          </div>

          <p className="text-sm text-slate-700 leading-relaxed">
            A Locomotiva T-12 integra chassi em MDF cortado a laser com encaixes finger-joint e carenagem aerodinâmica
            impressa em 3D (PETG/ABS), tracionada por unidade ALOBRAX 12V (60–100 N·m, 1–1500 rpm sem impacto), bateria
            embarcada Li-Ion 12V 2,0 Ah (24 Wh), ponte H BTS7960 de 43 A a 20 kHz e controle sem fio via DOIT ESP32 (30
            pinos) pareado ao DualShock 4.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pdf-avoid-break">
            <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
              <ResilientImage
                src="/assets/aistudio/Screenshot_20261123-131921_be2744b3.png"
                alt="Vista isométrica CAD completa"
                className="w-full h-44 object-contain bg-white rounded-sm p-2"
              />
              <figcaption className="text-xs text-slate-600">
                Fig. 01 — Conjunto CAD & modelo real (250 × 200 × 180 mm · C×L×A) com bitola de 150 mm e engate traseiro a 108 mm.
              </figcaption>
            </figure>
            <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
              <ResilientImage
                src="/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg"
                alt="Motor ALOBRAX 12V real"
                className="w-full h-44 object-cover bg-slate-900 rounded-sm"
              />
              <figcaption className="text-xs text-slate-600">
                Fig. 02 — Unidade ALOBRAX 12V: torque 60–100 N·m, 1–1500 r/min e bateria Li-Ion 2,0 Ah.
              </figcaption>
            </figure>
          </div>

          <div className="pdf-avoid-break">
            <VisualEngineeringFormulas
              params={exportInput.drivetrainParams}
              compInputs={exportInput.compInputs}
            />
          </div>
        </section>

        {/* Seção 4: Simulador de Provas & Gráfico Recharts */}
        <section className="space-y-6 pdf-break-before">
          <div className="border-l-4 border-blue-700 pl-3">
            <p className="text-xs font-mono text-blue-700 font-semibold">ABA: PROVAS 2D/3D & REGULAMENTO</p>
            <h2 className="text-xl font-bold text-slate-900">
              2. Desempenho Simulado nas Provas (4.1–4.5) e Gráfico Comparativo
            </h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs pdf-avoid-break">
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-md">
              <p className="text-slate-500 font-semibold">4.1 Projeto</p>
              <p className="text-lg font-bold font-mono text-blue-700 mt-0.5">{summary.projectScore.toFixed(1)} pts</p>
              <p className="text-[11px] text-slate-600">Penalidade: -{summary.inspection.projectPenaltyPts.toFixed(1)}</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-md">
              <p className="text-slate-500 font-semibold">4.2 Helpers</p>
              <p className="text-lg font-bold font-mono text-blue-700 mt-0.5">+{summary.helpers.maxLoadPassedKg} kg</p>
              <p className="text-[11px] text-slate-600">{summary.helpers.points} pts ({summary.helpers.projectedRank}º)</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-md">
              <p className="text-slate-500 font-semibold">4.3 Elevação</p>
              <p className="text-lg font-bold font-mono text-blue-700 mt-0.5">{summary.elevation.maxAnglePassedDeg}°</p>
              <p className="text-[11px] text-slate-600">{summary.elevation.points} pts (rampa 2 m)</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-md">
              <p className="text-slate-500 font-semibold">4.4 Aceleração</p>
              <p className="text-lg font-bold font-mono text-blue-700 mt-0.5">{summary.acceleration.bestTimeS.toFixed(2)} s</p>
              <p className="text-[11px] text-slate-600">{summary.acceleration.points} pts (2500 mm)</p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-3 rounded-md">
              <p className="text-slate-500 font-semibold">4.5 Cabo Guerra</p>
              <p className="text-lg font-bold font-mono text-blue-700 mt-0.5">{summary.tugOfWar.outcome}</p>
              <p className="text-[11px] text-slate-600">{summary.tugOfWar.points} pts ({summary.tugOfWar.projectedStage})</p>
            </div>
          </div>

          <div className="pdf-avoid-break">
            <RegulationBarChart summary={summary} inputs={exportInput.compInputs} />
          </div>
        </section>

        {/* Seção 5: Banner 60x90 cm */}
        <section className="space-y-4 pdf-break-before pdf-avoid-break">
          <div className="border-l-4 border-amber-600 pl-3">
            <p className="text-xs font-mono text-amber-700 font-semibold">ABA: BANNER 60×90 CM</p>
            <h2 className="text-xl font-bold text-slate-900">
              3. Prancha do Banner Explicativo (Formato 60 × 90 cm · Proporção 2:3)
            </h2>
          </div>

          {bannerPreviewUrl ? (
            <div className="flex justify-center bg-slate-100 border border-slate-200 rounded-md p-4">
              <img
                src={bannerPreviewUrl}
                alt="Banner técnico 60x90 cm da Locomotiva T-12"
                className="max-h-[700px] w-auto border border-slate-300 shadow-sm"
              />
            </div>
          ) : (
            <p className="text-xs text-slate-500 font-mono">Renderizando prancha 60×90 cm...</p>
          )}
        </section>

        {/* Seção 6: Mecânica & Mecanismo 3D */}
        <section className="space-y-5 pdf-break-before">
          <div className="border-l-4 border-blue-700 pl-3">
            <p className="text-xs font-mono text-blue-700 font-semibold">ABA: MECÂNICA</p>
            <h2 className="text-xl font-bold text-slate-900">
              4. Pranchas Cotadas CAD (Bitola 150 mm) e Mecanismo de Impressão 3D
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pdf-avoid-break">
            {exportInput.mechanismImages?.cutawaySrc && (
              <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                <ResilientImage
                  src={exportInput.mechanismImages.cutawaySrc}
                  alt="Vista em corte da impressão 3D e mecanismo interno"
                  className="w-full h-52 object-cover rounded-sm"
                />
                <figcaption className="text-xs text-slate-600">
                  Fig. 03 — Corte 3D realista: motor ALOBRAX central, transmissão #25 e eixos R10 (bitola 150 mm).
                </figcaption>
              </figure>
            )}
            {exportInput.mechanismImages?.closeupSrc && (
              <figure className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                <ResilientImage
                  src={exportInput.mechanismImages.closeupSrc}
                  alt="Detalhe de corrente, coroa e mancais 3D"
                  className="w-full h-52 object-cover rounded-sm"
                />
                <figcaption className="text-xs text-slate-600">
                  Fig. 04 — Detalhe cinemático: Est.1 {exportInput.drivetrainParams.motorPinionTeeth}T→{exportInput.drivetrainParams.axleSprocketTeeth}T (C1 {perf.chain1LengthMm.toFixed(1)} mm) e 4×4 {exportInput.drivetrainParams.transferRearTeeth ?? 10}T→{exportInput.drivetrainParams.transferFrontTeeth ?? 11}T (C2 {perf.chain2LengthMm.toFixed(1)} mm).
                </figcaption>
              </figure>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs pdf-avoid-break">
            {PDF_DRAWINGS.map((pdf) => (
              <div key={pdf.id} className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2">
                <p className="font-bold text-slate-900">{pdf.title}</p>
                <p className="text-[11px] text-slate-500">{pdf.scaleNote}</p>
                <dl className="space-y-1 border-t border-slate-200 pt-2">
                  {pdf.dimensions.map((d) => (
                    <div key={d.label} className="flex justify-between gap-2">
                      <dt className="text-slate-600">{d.label}</dt>
                      <dd className="font-mono font-semibold text-slate-900">{d.value}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pdf-avoid-break">
            {CAD_AND_PHOTO_ASSETS.slice(0, 4).map((asset) => (
              <figure key={asset.id} className="bg-slate-50 border border-slate-200 rounded-sm p-2 space-y-1">
                <ResilientImage
                  src={asset.src}
                  alt={asset.title}
                  className="w-full h-24 object-contain bg-white"
                />
                <figcaption className="text-[11px] font-medium text-slate-700 truncate">
                  {asset.title}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        {/* Seção 7 & 8: Eletrônica, Pinagem e Firmware */}
        <section className="space-y-5 pdf-break-before">
          <div className="border-l-4 border-indigo-700 pl-3">
            <p className="text-xs font-mono text-indigo-700 font-semibold">ABAS: ELETRÔNICA & FIRMWARE</p>
            <h2 className="text-xl font-bold text-slate-900">
              5. Pinagem ESP32 ↔ BTS7960 e Código-Fonte Completo (.ino)
            </h2>
          </div>

          <div className="overflow-x-auto border border-slate-200 rounded-md pdf-avoid-break">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 font-semibold">ESP32 DOIT</th>
                  <th className="py-2 px-3 font-semibold">BTS7960</th>
                  <th className="py-2 px-3 font-semibold">Tipo</th>
                  <th className="py-2 px-3 font-semibold">Tensão</th>
                  <th className="py-2 px-3 font-semibold">Função</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {PINOUT_CONNECTIONS.map((row) => (
                  <tr key={row.esp32Pin + row.bts7960Pin}>
                    <td className="py-1.5 px-3 font-mono font-semibold text-blue-800">{row.esp32Pin}</td>
                    <td className="py-1.5 px-3 font-mono text-slate-900">{row.bts7960Pin}</td>
                    <td className="py-1.5 px-3 text-slate-700">{row.signalType}</td>
                    <td className="py-1.5 px-3 font-mono text-slate-600">{row.voltage}</td>
                    <td className="py-1.5 px-3 text-slate-600">{row.functionDesc}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-slate-800">
              Firmware ESP32 + DualShock 4 · MAC {exportInput.firmwareConfig.ps4MacAddress} · PWM{' '}
              {exportInput.firmwareConfig.pwmFrequencyHz} Hz · Failsafe {exportInput.firmwareConfig.failsafeTimeoutMs} ms
            </p>
            <pre className="bg-slate-900 text-slate-100 rounded-md p-4 text-[11px] font-mono leading-snug overflow-x-auto whitespace-pre-wrap">
              <code>{firmwareCode}</code>
            </pre>
          </div>
        </section>

        {/* Seção 9 & 10: Planta & Obra (Laser MDF, Peças, BOM, 8 Fases, Diagnóstico) */}
        <section className="space-y-6 pdf-break-before">
          <div className="border-l-4 border-emerald-700 pl-3">
            <p className="text-xs font-mono text-emerald-700 font-semibold">ABA: PLANTA & OBRA</p>
            <h2 className="text-xl font-bold text-slate-900">
              6. Planta de Corte Laser MDF ({exportInput.blueprintConfig.mdfThicknessMm} mm), Carenagem 3D, BOM e Fases
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start pdf-avoid-break">
            <div className="border border-slate-200 rounded-md p-3 bg-white">
              <p className="text-xs font-bold text-slate-900 mb-2">
                Prancha Laser MDF ({exportInput.blueprintConfig.mdfThicknessMm} mm · Kerf {exportInput.blueprintConfig.laserKerfMm} mm)
              </p>
              <div dangerouslySetInnerHTML={{ __html: laserSvg }} />
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-1">
                <p className="font-bold text-slate-900">Parâmetros Aerodinâmicos & Envelope</p>
                <p className="font-mono text-slate-700">
                  Envelope: {aeroMetrics.totalLengthMm} × {aeroMetrics.totalWidthMm} × {aeroMetrics.totalHeightAboveRailMm} mm
                </p>
                <p className="font-mono text-slate-700">
                  Cd estimado: {aeroMetrics.estimatedCd.toFixed(2)} · Massa MDF+3D: {aeroMetrics.estimatedMdfMassGrams + aeroMetrics.estimated3dPrintGrams} g
                </p>
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-md">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                    <tr>
                      <th className="py-1.5 px-2.5 font-semibold">Peça MDF</th>
                      <th className="py-1.5 px-2.5 font-semibold">Qtd</th>
                      <th className="py-1.5 px-2.5 font-semibold">Medidas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {mdfParts.map((p) => (
                      <tr key={p.id}>
                        <td className="py-1.5 px-2.5 font-medium text-slate-900">{p.name}</td>
                        <td className="py-1.5 px-2.5 font-mono font-bold text-blue-700">{p.qty}×</td>
                        <td className="py-1.5 px-2.5 font-mono text-slate-700">
                          {p.widthMm}×{p.heightMm}×{p.thicknessMm} mm
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* BOM */}
          <div className="overflow-x-auto border border-slate-200 rounded-md pdf-avoid-break">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 font-semibold">Componente (BOM)</th>
                  <th className="py-2 px-3 font-semibold">Subsistema</th>
                  <th className="py-2 px-3 font-semibold">Especificação</th>
                  <th className="py-2 px-3 font-semibold">Qtd.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {BOM_ITEMS.map((item) => (
                  <tr key={item.id}>
                    <td className="py-1.5 px-3 font-semibold text-slate-900">{item.name}</td>
                    <td className="py-1.5 px-3 text-slate-600">{item.category}</td>
                    <td className="py-1.5 px-3 text-slate-700">{item.specification}</td>
                    <td className="py-1.5 px-3 font-mono text-slate-900">{item.qty}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* 8 Fases */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CONSTRUCTION_PHASES.map((phase) => (
              <div
                key={phase.id}
                className="bg-slate-50 border border-slate-200 rounded-md p-3 space-y-2 text-xs pdf-avoid-break"
              >
                <p className="font-mono font-bold text-blue-700">
                  Fase 0{phase.phase} — {phase.title}
                </p>
                <ul className="space-y-1 text-slate-700">
                  {phase.checklist.map((step, idx) => {
                    const checked = Boolean(completedMap[`${phase.id}-${idx}`]);
                    return (
                      <li key={`${phase.id}-${idx}`} className="font-mono">
                        [{checked ? 'OK' : '  '}] {step}
                      </li>
                    );
                  })}
                </ul>
                <p className="text-[11px] font-medium text-amber-800">
                  Tolerância: {phase.criticalTolerance}
                </p>
              </div>
            ))}
          </div>

          {/* Diagnóstico */}
          <div className="overflow-x-auto border border-slate-200 rounded-md pdf-avoid-break">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="py-2 px-3 font-semibold">Sintoma Observado</th>
                  <th className="py-2 px-3 font-semibold">Severidade</th>
                  <th className="py-2 px-3 font-semibold">Ação Corretiva</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {DIAGNOSTICS_MATRIX.map((d) => (
                  <tr key={d.symptom}>
                    <td className="py-1.5 px-3 font-medium text-slate-900">{d.symptom}</td>
                    <td className="py-1.5 px-3 font-mono font-semibold text-slate-800">{d.severity}</td>
                    <td className="py-1.5 px-3 text-slate-700">{d.solution}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </article>
    </div>
  );
}
