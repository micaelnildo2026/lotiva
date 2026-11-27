import { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw } from 'lucide-react';
import {
  CompetitionInputs,
  CompetitionSummary,
  TrialId,
  computeLiveTrialTelemetry,
} from '../utils/competitionSim';

interface Locomotive2DCanvasProps {
  trial: TrialId;
  summary: CompetitionSummary;
  inputs: CompetitionInputs;
  selectedHelpersIdx: number;
  selectedElevIdx: number;
  onTimeUpdate?: (elapsedS: number) => void;
}

export function Locomotive2DCanvas({
  trial,
  summary,
  inputs,
  selectedHelpersIdx,
  selectedElevIdx,
  onTimeUpdate,
}: Locomotive2DCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [speedMult, setSpeedMult] = useState<number>(1);
  const [simClock, setSimClock] = useState<number>(0);

  const stateRef = useRef({
    trial,
    summary,
    inputs,
    selectedHelpersIdx,
    selectedElevIdx,
    playing,
    speedMult,
    elapsed: 0,
    onTimeUpdate,
  });

  stateRef.current.trial = trial;
  stateRef.current.summary = summary;
  stateRef.current.inputs = inputs;
  stateRef.current.selectedHelpersIdx = selectedHelpersIdx;
  stateRef.current.selectedElevIdx = selectedElevIdx;
  stateRef.current.playing = playing;
  stateRef.current.speedMult = speedMult;
  stateRef.current.onTimeUpdate = onTimeUpdate;

  // Reinicia ciclo quando trocar a prova ou estágio
  useEffect(() => {
    stateRef.current.elapsed = 0;
    setSimClock(0);
    onTimeUpdate?.(0);
  }, [trial, selectedHelpersIdx, selectedElevIdx]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let uiSyncAccum = 0;

    const resize = () => {
      const parent = canvas.parentElement;
      if (!parent) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = parent.clientWidth;
      const h = 360;
      canvas.width = Math.max(300, Math.floor(w * dpr));
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawWheel = (cx: number, cy: number, radiusPx: number, angleRad: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(angleRad);
      // Flange externo
      ctx.beginPath();
      ctx.arc(0, 0, radiusPx, 0, Math.PI * 2);
      ctx.fillStyle = '#334155';
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Pista interna R10
      ctx.beginPath();
      ctx.arc(0, 0, radiusPx * 0.82, 0, Math.PI * 2);
      ctx.fillStyle = '#94a3b8';
      ctx.fill();

      // Raios indicadores de rotação
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * radiusPx * 0.78, Math.sin(a) * radiusPx * 0.78);
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
      // Cubo Ø 17.6 mm
      ctx.beginPath();
      ctx.arc(0, 0, radiusPx * 0.28, 0, Math.PI * 2);
      ctx.fillStyle = '#1d4ed8';
      ctx.fill();
      ctx.restore();
    };

    const drawLocomotive = (
      x: number,
      railY: number,
      wheelAngle: number,
      flipX = false,
      label = 'T-12 (150 mm)',
      accent = '#1d4ed8',
    ) => {
      ctx.save();
      ctx.translate(x, railY);
      if (flipX) ctx.scale(-1, 1);

      const wheelR = 14;
      const rearAxleX = -32;
      const frontAxleX = 32;
      const wheelCenterY = -wheelR;

      // Engate traseiro e dianteiro (altura 108 mm escala)
      ctx.fillStyle = '#475569';
      ctx.fillRect(-62, -44, 14, 5);
      ctx.fillRect(48, -44, 14, 5);

      // Corrente #25 simplificada entre pinhão central e eixo traseiro
      ctx.strokeStyle = '#b45309';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(0, -24);
      ctx.lineTo(rearAxleX, wheelCenterY);
      ctx.stroke();

      // Carenagem T-12 (perfil D-locomotiva.pdf)
      ctx.beginPath();
      ctx.moveTo(-50, -14);
      ctx.lineTo(-50, -76);
      ctx.lineTo(4, -76);
      ctx.quadraticCurveTo(36, -76, 52, -34);
      ctx.lineTo(54, -14);
      ctx.closePath();
      ctx.fillStyle = accent === '#1d4ed8' ? '#dbeafe' : '#fee2e2';
      ctx.fill();
      ctx.lineWidth = 2.2;
      ctx.strokeStyle = '#0f172a';
      ctx.stroke();

      // Janelas laterais
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#475569';
      ctx.lineWidth = 1.4;
      ctx.fillRect(-40, -64, 15, 22);
      ctx.strokeRect(-40, -64, 15, 22);
      ctx.fillRect(-20, -64, 14, 42);
      ctx.strokeRect(-20, -64, 14, 42);

      // Janela frontal inclinada
      ctx.beginPath();
      ctx.moveTo(2, -64);
      ctx.lineTo(14, -64);
      ctx.quadraticCurveTo(34, -62, 42, -36);
      ctx.lineTo(2, -36);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Motor ALOBRAX laranja no berço central
      ctx.fillStyle = '#ea580c';
      ctx.strokeStyle = '#9a3412';
      ctx.fillRect(-10, -32, 24, 15);
      ctx.strokeRect(-10, -32, 24, 15);

      // Rodas
      drawWheel(rearAxleX, wheelCenterY, wheelR, wheelAngle);
      drawWheel(frontAxleX, wheelCenterY, wheelR, wheelAngle);

      // Farol dianteiro
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(52, -24, 3.5, 0, Math.PI * 2);
      ctx.fill();

      if (flipX) ctx.scale(-1, 1);
      ctx.fillStyle = '#0f172a';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(label, 0, -84);
      ctx.restore();
    };

    const drawWagon = (
      x: number,
      railY: number,
      wheelAngle: number,
      loadKg: number,
      hitchSide: 'left' | 'right' = 'right',
    ) => {
      ctx.save();
      ctx.translate(x, railY);
      const wheelR = 12;
      // Engate do vagão na face voltada à traseira da locomotiva
      ctx.fillStyle = '#475569';
      if (hitchSide === 'right') {
        ctx.fillRect(38, -44, 16, 5);
      } else {
        ctx.fillRect(-52, -44, 14, 5);
      }
      // Plataforma do vagão
      ctx.fillStyle = '#475569';
      ctx.fillRect(-44, -28, 88, 12);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.8;
      ctx.strokeRect(-44, -28, 88, 12);
      // Caçamba
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(-40, -52, 80, 24);
      ctx.strokeRect(-40, -52, 80, 24);

      // Barras de lastro proporcionais ao peso
      const bars = Math.min(8, Math.ceil(loadKg / 2.5));
      for (let i = 0; i < bars; i++) {
        const bx = -34 + (i % 4) * 17;
        const by = -42 - Math.floor(i / 4) * 10;
        ctx.fillStyle = '#b45309';
        ctx.fillRect(bx, by, 14, 8);
      }

      drawWheel(-26, -wheelR, wheelR, wheelAngle);
      drawWheel(26, -wheelR, wheelR, wheelAngle);

      ctx.fillStyle = '#334155';
      ctx.font = '600 11px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.fillText(`Vagão +${loadKg} kg`, 0, -62);
      ctx.restore();
    };

    const drawFrame = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;

      const s = stateRef.current;
      const live = computeLiveTrialTelemetry(
        s.trial,
        s.summary,
        s.inputs,
        s.selectedHelpersIdx,
        s.selectedElevIdx,
        s.elapsed,
      );

      if (s.playing) {
        s.elapsed += dt * s.speedMult;
        uiSyncAccum += dt;
        if (uiSyncAccum >= 0.08) {
          uiSyncAccum = 0;
          setSimClock(s.elapsed);
          s.onTimeUpdate?.(s.elapsed);
        }
      }

      const w = canvas.clientWidth;
      const h = canvas.clientHeight;
      ctx.clearRect(0, 0, w, h);

      // Fundo técnico limpo
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 0, w, h);

      // Grade milimetrada sutil
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      const t = s.elapsed;
      const railY = h - 76;

      if (s.trial === 'helpers') {
        const stage =
          s.summary.helpers.stages[s.selectedHelpersIdx] ?? s.summary.helpers.stages[0];

        const trackStart = 185;
        const trackEnd = w - 95;
        const travelPx = Math.max(160, trackEnd - trackStart - 70);

        // Trilho
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(40, railY, w - 80, 7);
        ctx.fillStyle = '#475569';
        ctx.fillRect(40, railY, w - 80, 3);
        for (let tx = 50; tx < w - 50; tx += 22) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx, railY + 7, 10, 6);
        }

        // Marcações 0m e 2,0m
        ctx.strokeStyle = '#1d4ed8';
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(trackStart + 32, railY - 110);
        ctx.lineTo(trackStart + 32, railY + 18);
        ctx.moveTo(trackStart + 32 + travelPx, railY - 110);
        ctx.lineTo(trackStart + 32 + travelPx, railY + 18);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#1d4ed8';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText('LARGADA 0,0 m', trackStart + 36, railY + 32);
        ctx.fillText('META 2,00 m', trackStart + 36 + travelPx - 36, railY + 32);

        const moveFrac = live.moveFrac;
        const locoX = trackStart + moveFrac * travelPx;
        // Vagão tracionado pelo ENGATE TRASEIRO da locomotiva (-62 na loco <-> +54 no vagão)
        const wagonX = locoX - 108;
        const wheelAngle = live.wheelSpinRad;

        drawWagon(wagonX, railY, stage.passed ? wheelAngle : moveFrac * 18, stage.loadKg, 'right');
        drawLocomotive(locoX, railY, wheelAngle, false, `T-12 (${live.speedKmh.toFixed(1)} km/h)`);

        // Pino e destaque do engate traseiro (altura 108 mm)
        const pinX = locoX - 56;
        const pinY = railY - 42;
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(pinX, pinY, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 10px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('Engate traseiro (108 mm)', pinX - 24, railY - 114);
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(pinX - 14, railY - 108);
        ctx.lineTo(pinX, pinY - 6);
        ctx.stroke();

        // Faíscas/alerta de patinação se falhar
        if (live.slipping) {
          ctx.fillStyle = '#dc2626';
          ctx.font = '700 11.5px "IBM Plex Sans", sans-serif';
          ctx.textAlign = 'left';
          ctx.fillText(
            `Patinação (${stage.limitingFactor}) · F_req=${stage.requiredForceN} N > F_disp=${stage.availableForceN} N`,
            24,
            56,
          );
        }

        // HUD superior responsivo à largura com velocidade e configuração ao vivo
        ctx.fillStyle = '#0f172a';
        ctx.font = w < 680 ? '600 10.5px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        const hudText =
          w < 680
            ? `4.2 TRAÇÃO (+${stage.loadKg} kg) | ${live.speedKmh.toFixed(1)} km/h | ${live.distanceM.toFixed(2)}/2.00 m | ${live.currentA.toFixed(1)} A`
            : `PROVA 4.2 TRAÇÃO (+${stage.loadKg} kg) | Vel: ${live.speedKmh.toFixed(2)} km/h (${live.speedMs.toFixed(2)} m/s) | Dist: ${live.distanceM.toFixed(2)}/2.00 m | ${live.currentA.toFixed(1)} A | ${live.gearRatio.toFixed(1)}:1`;
        ctx.fillText(hudText, 20, 28);
      } else if (s.trial === 'elevation') {
        const stage =
          s.summary.elevation.stages[s.selectedElevIdx] ?? s.summary.elevation.stages[0];
        const rad = (stage.angleDeg * Math.PI) / 180;

        const pivotX = 110;
        const pivotY = h - 55;
        const rampLen = Math.min(w - 220, 560);

        ctx.save();
        ctx.translate(pivotX, pivotY);
        ctx.rotate(-rad);

        // Rampa e trilho inclinado
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(0, 0, rampLen, 8);
        ctx.fillStyle = '#334155';
        ctx.fillRect(0, 0, rampLen, 3);
        for (let tx = 12; tx < rampLen - 12; tx += 22) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx, 8, 10, 6);
        }

        // Bandeira 2,0 m
        const finishX = rampLen - 70;
        ctx.strokeStyle = '#059669';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(finishX, -95);
        ctx.lineTo(finishX, 0);
        ctx.stroke();
        ctx.fillStyle = '#059669';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText('2,00 m', finishX - 20, -102);

        const moveFrac = live.moveFrac;
        const locoX = 75 + moveFrac * (finishX - 100);
        const wheelAngle = live.wheelSpinRad;

        drawLocomotive(locoX, 0, wheelAngle, false, `T-12 (${stage.angleDeg}° · ${live.speedKmh.toFixed(1)} km/h)`);
        ctx.restore();

        // Suporte da rampa horizontal no chão
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(pivotX + rampLen * Math.cos(rad), pivotY);
        ctx.lineTo(
          pivotX + rampLen * Math.cos(rad),
          pivotY - rampLen * Math.sin(rad),
        );
        ctx.stroke();

        ctx.fillStyle = '#0f172a';
        ctx.font = w < 680 ? '600 10.5px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `PROVA 4.3 ELEVAÇÃO (${stage.angleDeg}°) | Vel: ${live.speedKmh.toFixed(2)} km/h (${live.speedMs.toFixed(2)} m/s) | Subida: ${live.distanceM.toFixed(2)}/2.00 m | ${live.currentA.toFixed(1)} A`,
          20,
          28,
        );
      } else if (s.trial === 'acceleration') {
        const posFrac = live.moveFrac;

        const startX = 95;
        const endX = w - 110;
        const span = endX - startX;

        // Trilho 2500 mm
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(40, railY, w - 80, 7);
        ctx.fillStyle = '#334155';
        ctx.fillRect(40, railY, w - 80, 3);
        for (let tx = 50; tx < w - 50; tx += 22) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx, railY + 7, 10, 6);
        }

        // Portal fotoelétrico de chegada em 2500 mm
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(endX - 4, railY - 105, 8, 105);
        ctx.fillStyle = live.finished ? '#10b981' : '#ef4444';
        ctx.beginPath();
        ctx.arc(endX, railY - 108, 7, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0f172a';
        ctx.font = '600 11px "JetBrains Mono", monospace';
        ctx.fillText('0 mm', startX - 15, railY + 32);
        ctx.fillText('2500 mm (CHEGADA)', endX - 65, railY + 32);

        const locoX = startX + posFrac * span;
        drawLocomotive(locoX, railY, live.wheelSpinRad, false, `T-12 (${live.speedKmh.toFixed(1)} km/h)`);

        ctx.fillStyle = '#0f172a';
        ctx.font = w < 680 ? '600 10.5px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `PROVA 4.4 ACELERAÇÃO | Vel: ${live.speedKmh.toFixed(2)} km/h (${live.speedMs.toFixed(2)} m/s) | Dist: ${live.distanceM.toFixed(2)}/2.50 m | Crono: ${live.cycleTimeS.toFixed(2)} s | ${live.currentA.toFixed(1)} A`,
          20,
          28,
        );
      } else {
        // Cabo de Guerra: Pista 3,00 m, vitória em 1,20 m
        const netF = s.summary.tugOfWar.netPullForceN;
        const centerX = w / 2;
        const maxPullPx = Math.min(150, Math.max(108, w * 0.2));
        const shiftPx = live.moveFrac * maxPullPx;

        // Trilho 3,00 m
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(40, railY, w - 80, 7);
        ctx.fillStyle = '#334155';
        ctx.fillRect(40, railY, w - 80, 3);
        for (let tx = 50; tx < w - 50; tx += 22) {
          ctx.fillStyle = '#78350f';
          ctx.fillRect(tx, railY + 7, 10, 6);
        }

        // Linhas de centro e vitória (1,2 m)
        ctx.strokeStyle = '#dc2626';
        ctx.lineWidth = 2;
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(centerX - maxPullPx, railY - 90);
        ctx.lineTo(centerX - maxPullPx, railY + 20);
        ctx.moveTo(centerX + maxPullPx, railY - 90);
        ctx.lineTo(centerX + maxPullPx, railY + 20);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.strokeStyle = '#0f172a';
        ctx.beginPath();
        ctx.moveTo(centerX, railY - 60);
        ctx.lineTo(centerX, railY + 22);
        ctx.stroke();

        ctx.font = '600 9.5px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillStyle = '#dc2626';
        ctx.fillText('VITÓRIA T-12 (-1,2 m)', centerX - maxPullPx, railY + 46);
        ctx.fillText('VITÓRIA ADV. (+1,2 m)', centerX + maxPullPx, railY + 46);
        ctx.fillStyle = '#0f172a';
        ctx.fillText('CENTRO (0 m)', centerX, railY + 30);

        const ourX = centerX - 115 + shiftPx;
        const oppX = centerX + 115 + shiftPx;

        // Cabo tensionado entre engates (108 mm escala = -42 px)
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(ourX + 60, railY - 42);
        ctx.lineTo(oppX - 60, railY - 42);
        ctx.stroke();

        // Nó central do cabo
        ctx.fillStyle = '#dc2626';
        ctx.beginPath();
        ctx.arc(centerX + shiftPx, railY - 42, 5, 0, Math.PI * 2);
        ctx.fill();

        const wheelRot = shiftPx * 0.08;
        drawLocomotive(ourX, railY, wheelRot, false, `Nossa T-12 (${live.speedKmh.toFixed(1)} km/h)`, '#1d4ed8');
        drawLocomotive(oppX, railY, wheelRot, true, 'Adversária', '#dc2626');

        ctx.fillStyle = '#0f172a';
        ctx.font = w < 680 ? '600 10.5px "JetBrains Mono", monospace' : '600 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'left';
        ctx.fillText(
          `PROVA 4.5 CABO DE GUERRA | Vel: ${live.speedKmh.toFixed(2)} km/h | Nossa F: ${s.summary.tugOfWar.ourForceN} N vs Adv.: ${s.summary.tugOfWar.opponentForceN} N | Saldo: ${netF >= 0 ? '+' : ''}${netF} N | ${live.currentA.toFixed(1)} A`,
          20,
          28,
        );
      }

      rafId = requestAnimationFrame(drawFrame);
    };

    rafId = requestAnimationFrame(drawFrame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div className="border border-slate-200 rounded-md overflow-hidden bg-white">
      <div className="px-4 py-2.5 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
          <span className="font-semibold text-blue-300">Simulação Cinemática 2D</span>
          <span className="text-slate-400">|</span>
          <span>t = {simClock.toFixed(1)} s</span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPlaying((p) => !p)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-blue-600 hover:bg-blue-500 text-white rounded-sm transition-colors"
          >
            {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{playing ? 'Pausar' : 'Executar'}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              stateRef.current.elapsed = 0;
              setSimClock(0);
              onTimeUpdate?.(0);
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-slate-700 hover:bg-slate-600 text-white rounded-sm transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reiniciar</span>
          </button>
          <select
            aria-label="Velocidade da animação 2D"
            value={speedMult}
            onChange={(e) => setSpeedMult(Number(e.target.value))}
            className="px-2 py-1 text-xs font-mono bg-slate-800 border border-slate-700 text-white rounded-sm"
          >
            <option value={0.5}>0.5x</option>
            <option value={1}>1.0x</option>
            <option value={2}>2.0x</option>
          </select>
        </div>
      </div>

      <div className="w-full">
        <canvas ref={canvasRef} className="block w-full h-[360px]" />
      </div>
    </div>
  );
}
