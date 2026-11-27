import { useState } from 'react';
import { Printer, ImageDown } from 'lucide-react';
import { CompetitionInputs, simulateAllTrials } from '../utils/competitionSim';
import { ResilientImage } from './ResilientImage';

interface BannerSectionProps {
  inputs: CompetitionInputs;
}

function loadImg(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

export function BannerSection({ inputs }: BannerSectionProps) {
  const [teamName, setTeamName] = useState('Equipe Engenharia Ferroviária T-12');
  const [institution, setInstitution] = useState('Desafio Cavalos de Ferro 2026 · UFSC Joinville');
  const [captainName, setCaptainName] = useState('Capitão / Integrantes da Equipe');
  const [exportingPng, setExportingPng] = useState(false);

  const summary = simulateAllTrials(inputs);

  const handlePrintBanner = () => {
    window.print();
  };

  const handleExportHighResPng = async () => {
    setExportingPng(true);
    try {
      // Exporta exatamente na proporção 60x90 cm (2:3) a 1800 x 2700 px
      const W = 1800;
      const H = 2700;
      const canvas = document.createElement('canvas');
      canvas.width = W;
      canvas.height = H;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      // Fundo claro limpo
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, W, H);

      // Faixa de Cabeçalho Azul/Grafite
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, W, 330);
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(0, 330, W, 18);

      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 32px "JetBrains Mono", monospace';
      ctx.fillText(institution.toUpperCase(), 72, 84);

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 84px "Plus Jakarta Sans", sans-serif';
      ctx.fillText('LOCOMOTIVA T-12 · 12V / ESP32', 72, 184);

      ctx.fillStyle = '#cbd5e1';
      ctx.font = '500 34px "IBM Plex Sans", sans-serif';
      ctx.fillText(`${teamName}  ·  ${captainName}`, 72, 260);

      // Bloco 1: Imagens CAD e Motor Real
      const [cadIso, cadChain, motorPhoto] = await Promise.all([
        loadImg('/assets/aistudio/Screenshot_20261123-131921_be2744b3.png'),
        loadImg('/assets/aistudio/Screenshot_20261123-132010_c894acef.png'),
        loadImg('/assets/aistudio/IMG_20261125_122357217_afc1e6d3.jpg'),
      ]);

      const drawCard = (x: number, y: number, w: number, h: number, title: string) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(x, y, w, 58);
        ctx.fillStyle = '#ffffff';
        ctx.font = '700 26px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(title, x + 24, y + 38);
      };

      // Hero Isométrica CAD + Cards Mecânicos
      drawCard(72, 396, 1020, 660, '01. PROJETO MECÂNICO & CHASSI CAD (350 × 220 × 200 MM)');
      if (cadIso) {
        ctx.drawImage(cadIso, 110, 470, 940, 560);
      }

      drawCard(1124, 396, 604, 315, '02. MOTOR ALOBRAX 12V');
      if (motorPhoto) {
        ctx.drawImage(motorPhoto, 1144, 466, 260, 225);
      }
      ctx.fillStyle = '#0f172a';
      ctx.font = '700 26px "JetBrains Mono", monospace';
      ctx.fillText('60 – 100 N·m', 1425, 518);
      ctx.fillStyle = '#334155';
      ctx.font = '500 22px "IBM Plex Sans", sans-serif';
      ctx.fillText('1 – 1500 rpm', 1425, 558);
      ctx.fillText('Impacto travado (0 rpm)', 1425, 595);
      ctx.fillText('Bateria 12V · 2,0 Ah', 1425, 632);
      ctx.fillText('Mandril 10 mm + #25', 1425, 669);

      drawCard(1124, 741, 604, 315, '03. BITOLA & RODADOS R10');
      if (cadChain) {
        ctx.drawImage(cadChain, 1144, 810, 260, 225);
      }
      ctx.fillStyle = '#1d4ed8';
      ctx.font = '800 38px "JetBrains Mono", monospace';
      ctx.fillText('BITOLA 150 mm', 1425, 868);
      ctx.fillStyle = '#334155';
      ctx.font = '500 22px "IBM Plex Sans", sans-serif';
      ctx.fillText('Pista Ø 69,91 mm (R10)', 1425, 912);
      ctx.fillText('Flange Ø 73,4 mm', 1425, 948);
      ctx.fillText(`Engate ${inputs.inspection.couplerHeightMm} mm`, 1425, 984);
      ctx.fillText(`Massa ${inputs.inspection.massGrams} g (≤ 8000 g)`, 1425, 1020);

      // Bloco 2: Arquitetura Eletrônica e Controle
      drawCard(72, 1096, 1656, 460, '04. ARQUITETURA DE CONTROLE E POTÊNCIA (ESP32 + BTS7960 + PS4)');
      const blocks = [
        { x: 112, t: 'CONTROLE PS4', s1: 'DualShock 4', s2: 'Bluetooth BR/EDR', s3: 'R2/L2 + Emergência', c: '#eff6ff' },
        { x: 526, t: 'DOIT ESP32 30P', s1: 'ESP32-WROOM-32', s2: 'PWM 20 kHz · Slew', s3: 'Failsafe < 350 ms', c: '#eff6ff' },
        { x: 940, t: 'DRIVER BTS7960', s1: 'Ponte H 43 A Máx.', s2: 'GPIO 25/26/27/14', s3: 'Dissipação Lateral', c: '#fef2f2' },
        { x: 1354, t: 'BATERIA + MOTOR', s1: 'Li-Ion 12V 2,0 Ah', s2: 'Buck 5V (470 µF)', s3: 'Motor ALOBRAX 12V', c: '#fffbeb' },
      ];
      blocks.forEach((b, idx) => {
        ctx.fillStyle = b.c;
        ctx.fillRect(b.x, 1210, 350, 260);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 3;
        ctx.strokeRect(b.x, 1210, 350, 260);

        ctx.fillStyle = '#0f172a';
        ctx.font = '800 28px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(b.t, b.x + 24, 1264);
        ctx.fillStyle = '#334155';
        ctx.font = '500 24px "JetBrains Mono", monospace';
        ctx.fillText(b.s1, b.x + 24, 1322);
        ctx.fillText(b.s2, b.x + 24, 1368);
        ctx.fillText(b.s3, b.x + 24, 1414);

        if (idx < blocks.length - 1) {
          ctx.fillStyle = '#1d4ed8';
          ctx.font = '800 42px sans-serif';
          ctx.fillText('→', b.x + 366, 1354);
        }
      });

      // Bloco 3: Simulação de Desempenho nas Provas (Regulamento)
      drawCard(72, 1596, 1656, 560, '05. DESEMPENHO VERIFICADO NAS PROVAS DO REGULAMENTO 2026');
      const trialCards = [
        { x: 112, t: '4.1 PROJETO', v: `${summary.projectScore.toFixed(1)} pts`, d: 'CAD + Memória + Telemetria' },
        { x: 434, t: '4.2 HELPERS', v: `+${summary.helpers.maxLoadPassedKg} kg`, d: `${summary.helpers.points} pts (${summary.helpers.projectedRank}º prev.)` },
        { x: 756, t: '4.3 ELEVAÇÃO', v: `${summary.elevation.maxAnglePassedDeg}°`, d: `${summary.elevation.points} pts (Rampa 2 m)` },
        { x: 1078, t: '4.4 ACELERAÇÃO', v: `${summary.acceleration.bestTimeS.toFixed(2)} s`, d: `${summary.acceleration.points} pts (2500 mm)` },
        { x: 1400, t: '4.5 CABO GUERRA', v: summary.tugOfWar.outcome, d: `${summary.tugOfWar.points} pts (${summary.tugOfWar.projectedStage})` },
      ];
      trialCards.forEach((tc) => {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(tc.x, 1696, 294, 240);
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(tc.x, 1696, 294, 240);

        ctx.fillStyle = '#475569';
        ctx.font = '700 22px "Plus Jakarta Sans", sans-serif';
        ctx.fillText(tc.t, tc.x + 20, 1744);
        ctx.fillStyle = '#1d4ed8';
        ctx.font = '800 42px "JetBrains Mono", monospace';
        ctx.fillText(tc.v, tc.x + 20, 1816);
        ctx.fillStyle = '#334155';
        ctx.font = '500 20px "IBM Plex Sans", sans-serif';
        const lines = wrapTextLines(ctx, tc.d, 254);
        lines.forEach((ln, li) => ctx.fillText(ln, tc.x + 20, 1866 + li * 28));
      });

      // Faixa de Pontuação Total dentro do bloco
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(112, 1974, 1582, 134);
      ctx.fillStyle = '#93c5fd';
      ctx.font = '700 26px "IBM Plex Sans", sans-serif';
      ctx.fillText('PONTUAÇÃO TOTAL SIMULADA (FICHA 2 · MÁXIMO 50 PTS)', 148, 2028);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 48px "JetBrains Mono", monospace';
      ctx.fillText(
        `${summary.totalScore.toFixed(1)} / 50,0 PTS   ·   F_tração: ${summary.effectiveTractiveN} N   ·   Inspeção: ${summary.inspection.passed ? 'APROVADA (BITOLA 150 MM)' : 'VERIFICAR'}`,
        148,
        2082,
      );

      // Bloco 4: Segurança e Metodologia de Oficina
      drawCard(72, 2196, 1656, 360, '06. METODOLOGIA CONSTRUTIVA & SEGURANÇA OPERACIONAL');
      const notes = [
        '• Travamento mecânico do seletor ALOBRAX em furação direta: modo impacto (0–3000 RPM) desabilitado na operação ferroviária.',
        '• Proteção do barramento 12V com chave geral 30 A, fusível 35 A e conversor Buck 5V com capacitor 470 µF anti-brownout.',
        '• Eixos usinados conforme D-roda-eixo.pdf ajustados rigorosamente para bitola de 150 mm entre centros das rodas (pista Ø 69,91 mm).',
        '• Firmware ESP32 com rampa suave (slew-rate), PWM 20 kHz silencioso no BTS7960 e failsafe automático < 350 ms via DualShock 4.',
      ];
      ctx.fillStyle = '#1e293b';
      ctx.font = '500 25px "IBM Plex Sans", sans-serif';
      notes.forEach((n, i) => {
        ctx.fillText(n, 108, 2306 + i * 58);
      });

      // Rodapé técnico do Banner
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 2600, W, 100);
      ctx.fillStyle = '#e2e8f0';
      ctx.font = '600 24px "JetBrains Mono", monospace';
      ctx.fillText(
        `FORMATO OFICIAL PARA PLOTAGEM: 60 × 90 CM (1800 × 2700 PX)   ·   RELAÇÃO ${inputs.drivetrain.motorPinionTeeth}T:${inputs.drivetrain.axleSprocketTeeth}T   ·   CORRENTE #25`,
        72,
        2660,
      );

      const url = canvas.toDataURL('image/png');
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
              onChange={(e) => setTeamName(e.target.value)}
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
              onChange={(e) => setInstitution(e.target.value)}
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
              onChange={(e) => setCaptainName(e.target.value)}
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
                      <p>Transmissão #25 ({inputs.drivetrain.motorPinionTeeth}T:{inputs.drivetrain.axleSprocketTeeth}T)</p>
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
                  <p className="text-[10px] text-slate-600 text-center mt-1">
                    Eixo traseiro motorizado com opção de transferência 4×4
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
            <span>FORMATO DE PLOTAGEM: 60 × 90 CM (PROPORÇÃO 2:3)</span>
            <span>LOCOMOTIVA T-12 · BITOLA OFICIAL 150 MM</span>
          </footer>
        </article>
      </div>
    </div>
  );
}
