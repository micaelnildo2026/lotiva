import { useState } from 'react';
import { TopNav, SectionTab } from './components/TopNav';
import { OverviewSection } from './components/OverviewSection';
import { TrialsAnd3DSection } from './components/TrialsAnd3DSection';
import { BannerSection } from './components/BannerSection';
import { MechanicsSection } from './components/MechanicsSection';
import { ElectronicsSection } from './components/ElectronicsSection';
import { FirmwareSection } from './components/FirmwareSection';
import { ConstructionSection } from './components/ConstructionSection';
import {
  DEFAULT_DRIVETRAIN_PARAMS,
  DrivetrainParams,
  generateMarkdownReport,
} from './utils/locomotiveMath';
import {
  CompetitionInputs,
  DEFAULT_COMPETITION_INPUTS,
  simulateAllTrials,
} from './utils/competitionSim';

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
      trackGaugeMm: next.inspection.trackGaugeMm,
      totalMassKg: next.inspection.massGrams / 1000,
    }));
  };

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

  return (
    <div id="top" className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        onExportReport={handleExportReport}
      />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8">
        {activeTab === 'overview' && (
          <OverviewSection
            params={simParams}
            onChangeParams={handleChangeDrivetrain}
            compInputs={compInputs}
            onChangeCompInputs={handleChangeCompInputs}
            onNavigate={handleSelectTab}
          />
        )}
        {activeTab === 'trials' && (
          <TrialsAnd3DSection
            inputs={compInputs}
            onChangeInputs={handleChangeCompInputs}
          />
        )}
        {activeTab === 'banner' && <BannerSection inputs={compInputs} />}
        {activeTab === 'mechanics' && <MechanicsSection />}
        {activeTab === 'electronics' && <ElectronicsSection />}
        {activeTab === 'firmware' && <FirmwareSection />}
        {activeTab === 'construction' && <ConstructionSection />}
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
  );
}
