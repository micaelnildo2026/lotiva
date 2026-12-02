import { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';
import { FirmwareConfig, generateFirmwareCode } from '../utils/locomotiveMath';

export const DEFAULT_FIRMWARE_CONFIG: FirmwareConfig = {
  ps4MacAddress: '1A:2B:3C:4D:5E:6F',
  pwmFrequencyHz: 20000,
  deadzone: 15,
  slewStepPerCycle: 8,
  failsafeTimeoutMs: 300,
};

interface FirmwareSectionProps {
  config?: FirmwareConfig;
  onChangeConfig?: (next: FirmwareConfig) => void;
}

export function FirmwareSection({
  config: controlledConfig,
  onChangeConfig,
}: FirmwareSectionProps) {
  const [localConfig, setLocalConfig] = useState<FirmwareConfig>(DEFAULT_FIRMWARE_CONFIG);
  const config = controlledConfig ?? localConfig;
  const setConfig = (next: FirmwareConfig) => {
    if (onChangeConfig) {
      onChangeConfig(next);
    } else {
      setLocalConfig(next);
    }
  };
  const [copied, setCopied] = useState(false);

  const code = generateFirmwareCode(config);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handleDownload = () => {
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'locomotiva_t12_esp32_ps4.ino';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8">
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
              Firmware ESP32 (Arduino / PlatformIO) e Pareamento DualShock 4
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Código parametrizável com PWM a 20 kHz, limitador de rampa de corrente (slew-rate), proteção anti-reversão instantânea e failsafe por perda de sinal Bluetooth.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" aria-hidden="true" /> : <Copy className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{copied ? 'Copiado' : 'Copiar Código'}</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Baixar .ino</span>
            </button>
          </div>
        </div>

        {/* Parâmetros Configuráveis */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 bg-slate-50 border border-slate-200 rounded-md p-4">
          <div>
            <label htmlFor="fw-mac" className="block text-xs font-medium text-slate-700 mb-1">
              MAC Bluetooth do PS4
            </label>
            <input
              id="fw-mac"
              type="text"
              value={config.ps4MacAddress}
              onChange={(e) => setConfig({ ...config, ps4MacAddress: e.target.value })}
              className="w-full px-3 py-1.5 text-xs font-mono bg-white border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="fw-freq" className="block text-xs font-medium text-slate-700 mb-1">
              Frequência PWM (Hz)
            </label>
            <input
              id="fw-freq"
              type="number"
              min={5000}
              max={25000}
              step={1000}
              value={config.pwmFrequencyHz}
              onChange={(e) => setConfig({ ...config, pwmFrequencyHz: Number(e.target.value) || 20000 })}
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="fw-dz" className="block text-xs font-medium text-slate-700 mb-1">
              Zona Morta R2/L2
            </label>
            <input
              id="fw-dz"
              type="number"
              min={5}
              max={60}
              value={config.deadzone}
              onChange={(e) => setConfig({ ...config, deadzone: Number(e.target.value) || 15 })}
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="fw-slew" className="block text-xs font-medium text-slate-700 mb-1">
              Passo de Rampa (Slew)
            </label>
            <input
              id="fw-slew"
              type="number"
              min={1}
              max={25}
              value={config.slewStepPerCycle}
              onChange={(e) => setConfig({ ...config, slewStepPerCycle: Number(e.target.value) || 8 })}
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
            />
          </div>

          <div>
            <label htmlFor="fw-failsafe" className="block text-xs font-medium text-slate-700 mb-1">
              Failsafe (ms)
            </label>
            <input
              id="fw-failsafe"
              type="number"
              min={100}
              max={2000}
              step={50}
              value={config.failsafeTimeoutMs}
              onChange={(e) => setConfig({ ...config, failsafeTimeoutMs: Number(e.target.value) || 300 })}
              className="w-full px-3 py-1.5 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-md"
            />
          </div>
        </div>

        {/* Visualizador de Código */}
        <pre
          data-testid="firmware-code-block"
          className="bg-slate-900 text-slate-100 rounded-md p-5 overflow-x-auto text-xs font-mono leading-relaxed"
        >
          <code>{code}</code>
        </pre>

        {/* Instruções de Pareamento */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-900">1. Dependência Arduino</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Instale a biblioteca <span className="font-mono text-slate-900">PS4Controller</span> (repositório{' '}
              <span className="font-mono">aed3/PS4-esp32</span>) e selecione a placa{' '}
              <span className="font-mono text-slate-900">DOIT ESP32 DEVKIT V1</span>.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-900">2. Gravação do MAC no DualShock 4</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Conecte o controle PS4 via cabo USB no computador e utilize o utilitário{' '}
              <span className="font-mono text-slate-900">SixaxisPairTool</span> para gravar o MAC configurado acima como dispositivo mestre.
            </p>
          </div>
          <div className="bg-slate-50 border border-slate-200 rounded-md p-4 space-y-1.5">
            <h2 className="text-sm font-semibold text-slate-900">3. Mapeamento em Operação</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              <strong className="text-slate-900">R2</strong> acelera à frente ·{' '}
              <strong className="text-slate-900">L2</strong> aciona ré ·{' '}
              <strong className="text-slate-900">Quadrado</strong> limita a 50% ·{' '}
              <strong className="text-slate-900">Círculo</strong> trava freio de emergência.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
