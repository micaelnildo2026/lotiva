import { useState } from 'react';
import { Printer, ImageDown } from 'lucide-react';
import { CompetitionInputs, simulateAllTrials } from '../utils/competitionSim';
import { calculateChainAndTransferMetrics } from '../utils/locomotiveMath';
import {
  BannerMetadata,
  DEFAULT_BANNER_METADATA,
  renderBannerToDataUrl,
} from '../utils/bannerRenderer';
import { ResilientImage } from './ResilientImage';

interface BannerSectionProps {
  inputs: CompetitionInputs;
  meta?: BannerMetadata;
  onChangeMeta?: (next: BannerMetadata) => void;
}

export function BannerSection({ inputs, meta, onChangeMeta }: BannerSectionProps) {
  const [localMeta, setLocalMeta] = useState<BannerMetadata>(DEFAULT_BANNER_METADATA);
  const currentMeta = meta ?? localMeta;
  const updateMeta = (patch: Partial<BannerMetadata>) => {
    const next = { ...currentMeta, ...patch };
    if (onChangeMeta) {
      onChangeMeta(next);
    } else {
      setLocalMeta(next);
    }
  };

  const { teamName, institution, captainName } = currentMeta;
  const [exportingPng, setExportingPng] = useState(false);

  const summary = simulateAllTrials(inputs);
  const chainMetrics = calculateChainAndTransferMetrics(inputs.drivetrain);

  const handlePrintBanner = () => {
    document.body.setAttribute('data-print-mode', 'banner');
    const styleEl = document.createElement('style');
    styleEl.id = 'banner-page-size-override';
    styleEl.textContent = '@page { size: 60cm 90cm; margin: 0; }';
    document.head.appendChild(styleEl);

    const cleanup = () => {
      document.body.removeAttribute('data-print-mode');
      styleEl.remove();
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    window.setTimeout(cleanup, 1500);
  };

  const handleExportHighResPng = async () => {
    setExportingPng(true);
    try {
      const url = await renderBannerToDataUrl(currentMeta, inputs, summary);
      if (!url) return;
      const link = document.createElement('a');
      link.href = url;
      link.download = 'banner_locomotiva_t12_60x90cm.png';
      link.click();
    } finally {
      setExportingPng(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Barra de Edição e Impressão (oculta ao imprimir) */}
      <section className="no-print bg-white border border-slate-200 rounded-lg p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-mono font-semibold text-blue-700">
              Prancha Vertical 60 × 90 cm (Proporção 2:3)
            </p>
            <h1 className="text-2xl font-bold text-slate-900">
              Estúdio de Banner Técnico para Impressão / Plotagem (60×90 cm)
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Personalize o cabeçalho da equipe e exporte em PNG de alta resolução (1800×2700 px) ou imprima direto em folha 60×90 cm.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleExportHighResPng}
              disabled={exportingPng}
              data-testid="export-banner-png"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors disabled:opacity-60"
            >
              <ImageDown className="w-4 h-4" />
              <span>{exportingPng ? 'Gerando PNG 60×90...' : 'Baixar Banner PNG (1800×2700)'}</span>
            </button>
            <button
              type="button"
              onClick={handlePrintBanner}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-slate-900 bg-amber-100 border border-amber-300 hover:bg-amber-200 rounded-md transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Imprimir / Salvar PDF (60×90 cm)</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label htmlFor="banner-team" className="block text-xs font-medium text-slate-700 mb-1">
              Nome da Equipe
            </label>
            <input
              id="banner-team"
              type="text"
              value={teamName}
              onChange={(e) => updateMeta({ teamName: e.target.value })}
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="banner-inst" className="block text-xs font-medium text-slate-700 mb-1">
              Evento / Instituição
            </label>
            <input
              id="banner-inst"
              type="text"
              value={institution}
              onChange={(e) => updateMeta({ institution: e.target.value })}
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
          <div>
            <label htmlFor="banner-cap" className="block text-xs font-medium text-slate-700 mb-1">
              Capitão / Integrantes
            </label>
            <input
              id="banner-cap"
              type="text"
              value={captainName}
              onChange={(e) => updateMeta({ captainName: e.target.value })}
              className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>
      </section>

      {/* Folha do Banner 60x90 cm (2:3) */}
      <div className="flex justify-center">
        <article
          data-testid="banner-60x90-sheet"
          className="banner-print-sheet w-full max-w-[780px] aspect-[2/3] bg-white border-2 border-slate-300 shadow-lg flex flex-col justify-between overflow-hidden"
        >
          {/* Cabeçalho */}
          <header className="bg-slate-950 text-white px-7 py-5 border-b-4 border-blue-600">
            <p className="text-[11px] font-mono uppercase tracking-wider text-blue-300">
              {institution}
            </p>
            <div className="flex items-end justify-between gap-4 mt-1">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                LOCOMOTIVA T-12 · TRAÇÃO 12V / ESP32
              </h2>
              <span className="font-mono text-xs bg-blue-700 px-2.5 py-1 rounded-sm shrink-0">
                BITOLA 150 mm
              </span>
            </div>
            <p className="text-xs text-slate-300 mt-1.5">
              {teamName} · {captainName}
            </p>
          </header>

          {/* Corpo Estruturado do Banner */}
          <div className="flex-1 p-5 sm:p-6 flex flex-col justify-between gap-4 bg-slate-50">
            {/* Linha 1: CAD Isométrico + Especificações */}
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-7 bg-white border border-slate-300 rounded-sm overflow-hidden flex flex-col">
                <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5">
                  01. CONJUNTO ESTRUTURAL CAD (350 × 220 × 200 mm)
                </div>
                <div className="flex-1 p-2 flex items-center justify-center bg-white">
                  <ResilientImage
                    src="/assets/aistudio/Screenshot_20261123-131921_be2744b3.png"
                    alt="Modelo CAD Isométrico T-12"
                    className="max-h-44 object-contain"
                  />
                </div>
              </div>

              <div className="col-span-5 flex flex-col gap-3">
                <div className="bg-white border border-slate-300 rounded-sm overflow-hidden flex-1 flex flex-col">
                  <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5">
                    02. UNIDADE MOTRIZ ALOBRAX
                  </div>
                  <div className="p-2.5 grid grid-cols-5 gap-2 items-center flex-1">
                    <div className="col-span-2 aspect-square overflow-hidden rounded-sm bg-slate-900">
                      <ResilientImage
                        src="/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg"
                        alt="Motor ALOBRAX"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="col-span-3 text-[11px] leading-tight space-y-1 text-slate-700">
                      <p className="font-mono font-bold text-slate-900">60–100 N·m</p>
                      <p>1–1500 rpm (sem impacto)</p>
                      <p>Bateria 12V · 2,0 Ah</p>
                      <p>
                        Est.1: {inputs.drivetrain.motorPinionTeeth}T (Ø{(inputs.drivetrain.motorGearDiameterMm ?? 50) / 10}cm)→{inputs.drivetrain.axleSprocketTeeth}T (Ø{(inputs.drivetrain.axleGearDiameterMm ?? 75) / 10}cm)
                      </p>
                      <p>
                        4×4: {inputs.drivetrain.transferRearTeeth ?? 10}T→{inputs.drivetrain.transferFrontTeeth ?? 11}T (Ø{(inputs.drivetrain.transferRearDiameterMm ?? 40) / 10}cm)
                      </p>
                    </div>
                  </div>
                </div>

                <div className="bg-white border border-slate-300 rounded-sm p-2.5 text-[11px] space-y-1">
                  <p className="font-bold text-blue-800 font-mono">
                    INSPEÇÃO: BITOLA {inputs.inspection.trackGaugeMm} mm · ENGATE {inputs.inspection.couplerHeightMm} mm
                  </p>
                  <p className="text-slate-700">
                    Rodas R10 (Ø 69,91 mm / flange Ø 73,4 mm) · Massa {inputs.inspection.massGrams} g (limite 8000 g)
                  </p>
                </div>
              </div>
            </div>

            {/* Linha 2: Fluxo Eletrônico */}
            <div className="bg-white border border-slate-300 rounded-sm overflow-hidden">
              <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5">
                03. ARQUITETURA DE CONTROLE SEM FIO E POTÊNCIA (43 A)
              </div>
              <div className="p-3 grid grid-cols-4 gap-2.5 text-[11px]">
                <div className="bg-blue-50 border border-blue-200 p-2 rounded-sm">
                  <p className="font-bold text-slate-900">DualShock 4 (PS4)</p>
                  <p className="font-mono text-slate-700 mt-0.5">Bluetooth Clássico</p>
                  <p className="text-slate-600">R2/L2 proporcional</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 p-2 rounded-sm">
                  <p className="font-bold text-slate-900">ESP32 DOIT (30P)</p>
                  <p className="font-mono text-slate-700 mt-0.5">PWM 20 kHz + Slew</p>
                  <p className="text-slate-600">Failsafe &lt; 350 ms</p>
                </div>
                <div className="bg-rose-50 border border-rose-200 p-2 rounded-sm">
                  <p className="font-bold text-slate-900">Ponte H BTS7960</p>
                  <p className="font-mono text-slate-700 mt-0.5">43 A Pico · RPWM/LPWM</p>
                  <p className="text-slate-600">Buffer isolador 74HC244</p>
                </div>
                <div className="bg-amber-50 border border-amber-200 p-2 rounded-sm">
                  <p className="font-bold text-slate-900">Barramento 12V / 5V</p>
                  <p className="font-mono text-slate-700 mt-0.5">Fusível 35 A · Chave 30 A</p>
                  <p className="text-slate-600">Buck 5V + Cap. 470 µF</p>
                </div>
              </div>
            </div>

            {/* Linha 3: Transmissão + Resultados das Provas */}
            <div className="grid grid-cols-12 gap-4">
              <div className="col-span-4 bg-white border border-slate-300 rounded-sm overflow-hidden flex flex-col">
                <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5">
                  04. CORRENTE E COROAS
                </div>
                <div className="p-2 flex-1 flex flex-col items-center justify-center">
                  <ResilientImage
                    src="/assets/aistudio/Screenshot_20261123-132010_c894acef.png"
                    alt="Transmissão por corrente"
                    className="max-h-28 object-contain"
                  />
                  <p className="text-[10px] text-slate-700 font-mono text-center mt-1 leading-tight">
                    C1: {chainMetrics.chain1LengthFlatMm.toFixed(1)}–{chainMetrics.chain1LengthCradleMm.toFixed(1)} mm · C2: {chainMetrics.chain2LengthMm.toFixed(1)} mm
                  </p>
                  <p className="text-[10px] text-slate-600 text-center mt-0.5 leading-tight">
                    Estágio 1 ({inputs.drivetrain.motorPinionTeeth}T→{inputs.drivetrain.axleSprocketTeeth}T) + Transferência 4×4 ({inputs.drivetrain.transferRearTeeth ?? 10}T→{inputs.drivetrain.transferFrontTeeth ?? 11}T)
                  </p>
                </div>
              </div>

              <div className="col-span-8 bg-white border border-slate-300 rounded-sm overflow-hidden flex flex-col justify-between">
                <div className="bg-slate-900 text-white text-[11px] font-bold px-3 py-1.5">
                  05. DESEMPENHO NAS PROVAS DO REGULAMENTO 2026
                </div>
                <div className="p-3 grid grid-cols-5 gap-2 text-center">
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-sm">
                    <p className="text-[10px] font-bold text-slate-500">PROJETO</p>
                    <p className="text-sm font-bold font-mono text-blue-700 mt-0.5">
                      {summary.projectScore.toFixed(1)}
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-sm">
                    <p className="text-[10px] font-bold text-slate-500">HELPERS</p>
                    <p className="text-sm font-bold font-mono text-blue-700 mt-0.5">
                      +{summary.helpers.maxLoadPassedKg} kg
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-sm">
                    <p className="text-[10px] font-bold text-slate-500">ELEVAÇÃO</p>
                    <p className="text-sm font-bold font-mono text-blue-700 mt-0.5">
                      {summary.elevation.maxAnglePassedDeg}°
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-sm">
                    <p className="text-[10px] font-bold text-slate-500">2500 MM</p>
                    <p className="text-sm font-bold font-mono text-blue-700 mt-0.5">
                      {summary.acceleration.bestTimeS.toFixed(2)}s
                    </p>
                  </div>
                  <div className="bg-slate-50 border border-slate-200 p-2 rounded-sm">
                    <p className="text-[10px] font-bold text-slate-500">CABO GUERRA</p>
                    <p className="text-xs font-bold font-mono text-blue-700 mt-1">
                      {summary.tugOfWar.points} pts
                    </p>
                  </div>
                </div>
                <div className="mx-3 mb-3 bg-slate-900 text-white px-3 py-2 rounded-sm flex items-center justify-between text-xs font-mono">
                  <span>TOTAL PROJETADO (FICHA 2)</span>
                  <span className="font-bold text-blue-300">
                    {summary.totalScore.toFixed(1)} / 50,0 PTS · F_tração = {summary.effectiveTractiveN} N
                  </span>
                </div>
              </div>
            </div>

            {/* Linha 4: Pontos-chave construtivos */}
            <div className="bg-white border border-slate-300 rounded-sm px-3.5 py-2.5 text-[11px] text-slate-700 space-y-1">
              <p className="font-bold text-slate-900">06. DESTAQUES DE CONSTRUÇÃO E SEGURANÇA</p>
              <p>
                • <strong>Travamento do Impacto:</strong> Seletor da parafusadeira mantido em furação direta, preservando pinhão e driver BTS7960.
              </p>
              <p>
                • <strong>Estabilidade Elétrica:</strong> Regulação 12V → 5V com capacitor 470 µF evitando reinicialização do ESP32 no pico de partida.
              </p>
            </div>
          </div>

          {/* Rodapé do Banner */}
          <footer className="bg-slate-900 text-slate-300 px-7 py-3 flex items-center justify-between text-[10px] font-mono">
            <span>FORMATO DE PLOTAGEM: 60 × 90 CM (PROPORÇÃO 2:3) · C1 {chainMetrics.chain1LengthCradleMm.toFixed(1)} mm · C2 {chainMetrics.chain2LengthMm.toFixed(1)} mm</span>
            <span>LOCOMOTIVA T-12 · BITOLA OFICIAL 150 MM</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
