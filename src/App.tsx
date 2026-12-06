import { useCallback, useState } from 'react';
import { TopNav, SectionTab } from './components/TopNav';
import { OverviewSection } from './components/OverviewSection';
import { TrialsAnd3DSection } from './components/TrialsAnd3DSection';
import { BannerSection } from './components/BannerSection';
import { MechanicsSection } from './components/MechanicsSection';
import { ElectronicsSection } from './components/ElectronicsSection';
import { DEFAULT_FIRMWARE_CONFIG, FirmwareSection } from './components/FirmwareSection';
import { ConstructionSection } from './components/ConstructionSection';
import { DossierPrintModal } from './components/DossierPrintModal';
import { GoogleDocsModal } from './components/GoogleDocsModal';
import {
  DEFAULT_DRIVETRAIN_PARAMS,
  DrivetrainParams,
  FirmwareConfig,
  generateMarkdownReport,
} from './utils/locomotiveMath';
import {
  CompetitionInputs,
  DEFAULT_COMPETITION_INPUTS,
  simulateAllTrials,
} from './utils/competitionSim';
import {
  BlueprintConfig,
  DEFAULT_BLUEPRINT_CONFIG,
} from './utils/locomotiveBlueprint';
import { BannerMetadata, DEFAULT_BANNER_METADATA } from './utils/bannerRenderer';
import { CompletePdfExportInput } from './utils/pdfExportManifest';
import { exportCompleteLocomotivePdf } from './utils/pdfExporter';
import {
  DEFAULT_GOOGLE_DOCS_META,
  GoogleDocsReportMetadata,
  exportLocomotiveGoogleDocx,
} from './utils/googleDocsExporter';
import cutaway3dImg from './assets/images/locomotiva_3d_cutaway_limpo_1795629119771.jpg';
import drivetrainCloseImg from './assets/images/mecanismo_transmissao_corrente_3d_1795629099586.jpg';

const CHECKLIST_STORAGE_KEY = 'locomotiva_t12_checklist_v1';

function readSavedChecklist(): Record<string, boolean> {
  try {
    const saved = window.localStorage.getItem(CHECKLIST_STORAGE_KEY);
    return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
  } catch {
    return {};
  }
}

function getInitialTab(): SectionTab {
  if (typeof window === 'undefined') return 'overview';
  const search = new URLSearchParams(window.location.search);
  const tab = search.get('tab');
  if (
    tab === 'overview' ||
    tab === 'trials' ||
    tab === 'banner' ||
    tab === 'mechanics' ||
    tab === 'electronics' ||
    tab === 'firmware' ||
    tab === 'construction'
  ) {
    return tab;
  }
  return 'overview';
}

export default function App() {
  const [activeTab, setActiveTab] = useState<SectionTab>(getInitialTab);
  const [simParams, setSimParams] = useState<DrivetrainParams>(DEFAULT_DRIVETRAIN_PARAMS);
  const [compInputs, setCompInputs] = useState<CompetitionInputs>(DEFAULT_COMPETITION_INPUTS);
  const [bannerMeta, setBannerMeta] = useState<BannerMetadata>(DEFAULT_BANNER_METADATA);
  const [firmwareConfig, setFirmwareConfig] = useState<FirmwareConfig>(DEFAULT_FIRMWARE_CONFIG);
  const [blueprintConfig, setBlueprintConfig] = useState<BlueprintConfig>(DEFAULT_BLUEPRINT_CONFIG);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [dossierModalOpen, setDossierModalOpen] = useState(false);
  const [pdfStatusMessage, setPdfStatusMessage] = useState<string | null>(null);
  const [googleDocsMeta, setGoogleDocsMeta] =
    useState<GoogleDocsReportMetadata>(DEFAULT_GOOGLE_DOCS_META);
  const [googleDocsModalOpen, setGoogleDocsModalOpen] = useState(false);
  const [isExportingDocx, setIsExportingDocx] = useState(false);
  const [docxStatusMessage, setDocxStatusMessage] = useState<string | null>(null);

  const handleSelectTab = (tab: SectionTab) => {
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleChangeDrivetrain = (next: DrivetrainParams) => {
    setSimParams(next);
    setCompInputs((prev) => ({
      ...prev,
      drivetrain: {
        ...next,
        pwmDutyPercent: 100,
      },
    }));
  };

  const handleChangeCompInputs = (next: CompetitionInputs) => {
    setCompInputs(next);
    setSimParams((prev) => ({
      ...prev,
      motorPinionTeeth: next.drivetrain.motorPinionTeeth,
      axleSprocketTeeth: next.drivetrain.axleSprocketTeeth,
      transferRearTeeth: next.drivetrain.transferRearTeeth,
      transferFrontTeeth: next.drivetrain.transferFrontTeeth,
      trackGaugeMm: next.inspection.trackGaugeMm,
      totalMassKg: next.inspection.massGrams / 1000,
    }));
    setBlueprintConfig((prev) => ({
      ...prev,
      trackGaugeMm: next.inspection.trackGaugeMm,
      couplerHeightMm: next.inspection.couplerHeightMm,
    }));
  };

  const buildCurrentPdfInput = useCallback((): CompletePdfExportInput => {
    return {
      drivetrainParams: simParams,
      compInputs,
      bannerMeta,
      firmwareConfig,
      blueprintConfig,
      completedChecklistSteps: readSavedChecklist(),
      mechanismImages: {
        cutawaySrc: cutaway3dImg,
        closeupSrc: drivetrainCloseImg,
      },
    };
  }, [simParams, compInputs, bannerMeta, firmwareConfig, blueprintConfig]);

  const handleExportReport = () => {
    const summary = simulateAllTrials(compInputs);
    const markdown = generateMarkdownReport(simParams, summary);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'relatorio_tecnico_locomotiva_t12.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportCompletePdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setPdfStatusMessage(null);
    try {
      const result = await exportCompleteLocomotivePdf(buildCurrentPdfInput());
      setPdfStatusMessage(`PDF (${result.pageCount} págs.) baixado`);
      window.setTimeout(() => setPdfStatusMessage(null), 5000);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleExportGoogleDocx = async () => {
    if (isExportingDocx) return;
    setIsExportingDocx(true);
    setDocxStatusMessage(null);
    try {
      const result = await exportLocomotiveGoogleDocx(buildCurrentPdfInput(), googleDocsMeta);
      const sizeKb = Math.max(1, Math.round(result.byteLength / 1024));
      setDocxStatusMessage(`.DOCX baixado (${sizeKb} KB · ${result.figureCount} figs.)`);
      window.setTimeout(() => setDocxStatusMessage(null), 6000);
    } finally {
      setIsExportingDocx(false);
    }
  };

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <div id="app-shell" className="min-h-screen flex flex-col">
        <TopNav
          activeTab={activeTab}
          onSelectTab={handleSelectTab}
          onExportReport={handleExportReport}
          onExportCompletePdf={handleExportCompletePdf}
          onOpenDossierPreview={() => setDossierModalOpen(true)}
          onOpenGoogleDocs={() => setGoogleDocsModalOpen(true)}
          isExportingPdf={isExportingPdf || isExportingDocx}
          pdfStatusMessage={docxStatusMessage ?? pdfStatusMessage}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
          {activeTab === 'overview' && (
            <OverviewSection
              params={simParams}
              onChangeParams={handleChangeDrivetrain}
              compInputs={compInputs}
              onChangeCompInputs={handleChangeCompInputs}
              onNavigate={handleSelectTab}
              onExportCompletePdf={handleExportCompletePdf}
              onOpenGoogleDocs={() => setGoogleDocsModalOpen(true)}
            />
          )}
          {activeTab === 'trials' && (
            <TrialsAnd3DSection
              inputs={compInputs}
              onChangeInputs={handleChangeCompInputs}
            />
          )}
          {activeTab === 'banner' && (
            <BannerSection
              inputs={compInputs}
              meta={bannerMeta}
              onChangeMeta={setBannerMeta}
            />
          )}
          {activeTab === 'mechanics' && <MechanicsSection />}
          {activeTab === 'electronics' && <ElectronicsSection />}
          {activeTab === 'firmware' && (
            <FirmwareSection
              config={firmwareConfig}
              onChangeConfig={setFirmwareConfig}
            />
          )}
          {activeTab === 'construction' && (
            <ConstructionSection
              blueprintConfig={blueprintConfig}
              onChangeBlueprintConfig={setBlueprintConfig}
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white mt-12">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
            <span>
              Locomotiva T-12 · Bitola 150 mm · Engenharia ALOBRAX 12V · ESP32 · BTS7960 · DualShock 4
            </span>
            <div className="flex items-center gap-4">
              <a
                href="/assets/aistudio/Regulamento-Cavalos-de-Ferro-2026_03d893c8.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 underline underline-offset-2"
              >
                Regulamento 2026.pdf
              </a>
              <a
                href="/assets/aistudio/D-locomotiva_3624b41f.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 underline underline-offset-2"
              >
                D-locomotiva.pdf
              </a>
              <a
                href="/assets/aistudio/D-roda-eixo_c01a7dbf.pdf"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-slate-900 underline underline-offset-2"
              >
                D-roda-eixo.pdf
              </a>
            </div>
          </div>
        </footer>
      </div>

      <DossierPrintModal
        isOpen={dossierModalOpen}
        onClose={() => setDossierModalOpen(false)}
        onDownloadPdf={handleExportCompletePdf}
        isGeneratingPdf={isExportingPdf}
        exportInput={buildCurrentPdfInput()}
      />

      <GoogleDocsModal
        isOpen={googleDocsModalOpen}
        onClose={() => setGoogleDocsModalOpen(false)}
        exportInput={buildCurrentPdfInput()}
        meta={googleDocsMeta}
        onChangeMeta={setGoogleDocsMeta}
        onDownloadDocx={handleExportGoogleDocx}
        isGeneratingDocx={isExportingDocx}
        lastExportMessage={docxStatusMessage}
      />
    </div>
  );
}

