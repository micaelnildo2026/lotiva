import { useState } from 'react';
import { PINOUT_CONNECTIONS } from '../data/locomotiveData';
import { mapControllerToPwm } from '../utils/locomotiveMath';

type WiringLayer = 'all' | 'power' | 'pwm' | 'logic';

export function ElectronicsSection() {
  const [layer, setLayer] = useState<WiringLayer>('all');
  const [r2Trigger, setR2Trigger] = useState<number>(140);
  const [l2Trigger, setL2Trigger] = useState<number>(0);
  const [speedLimitHalf, setSpeedLimitHalf] = useState<boolean>(false);
  const [emergencyStop, setEmergencyStop] = useState<boolean>(false);
  const [bluetoothConnected, setBluetoothConnected] = useState<boolean>(true);

  const pwmState = mapControllerToPwm({
    r2Trigger,
    l2Trigger,
    deadzone: 15,
    speedLimitHalf,
    emergencyStop,
    bluetoothConnected,
  });

  const powerOpacity = layer === 'all' || layer === 'power' ? 1 : 0.18;
  const pwmOpacity = layer === 'all' || layer === 'pwm' ? 1 : 0.18;
  const logicOpacity = layer === 'all' || layer === 'logic' ? 1 : 0.18;

  return (
    <div className="space-y-10">
      {/* Diagrama Interativo de Ligações */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl lg:text-3xl font-bold text-slate-900">
              Arquitetura Elétrica, Ponte H BTS7960 e Pinagem ESP32
            </h1>
            <p className="text-sm text-slate-600 mt-1 max-w-3xl">
              Topologia de potência isolada (12V 2,0 Ah · até 43 A) separada da alimentação lógica de 5V estabilizados para o DOIT ESP32 DevKit V1 (30 pinos).
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar camadas do diagrama elétrico"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {[
              { id: 'all', label: 'Todos os Barramentos' },
              { id: 'power', label: 'Potência 12V' },
              { id: 'pwm', label: 'Sinais PWM' },
              { id: 'logic', label: 'Lógica 5V / GND' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setLayer(item.id as WiringLayer)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  layer === item.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        {/* SVG Esquemático Elétrico */}
        <div className="bg-slate-50 border border-slate-200 rounded-md p-4 overflow-x-auto">
          <svg
            viewBox="0 0 920 330"
            className="w-full min-w-[700px] h-80"
            role="img"
            aria-label="Diagrama esquemático de ligação entre Bateria 12V, Buck 5V, ESP32 30 pinos, BTS7960 e Motor ALOBRAX"
          >
            {/* LINHA SUPERIOR: BARRAMENTO DE POTÊNCIA 12V */}
            <rect x="20" y="24" width="195" height="96" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
            <text x="117" y="50" textAnchor="middle" className="fill-slate-900 text-xs font-semibold">
              Bateria ALOBRAX
            </text>
            <text x="117" y="70" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              12V · 2,0 Ah Li-Ion
            </text>
            <text x="117" y="92" textAnchor="middle" className="fill-amber-700 text-[10px] font-mono">
              Chave 30A / Fusível 35A
            </text>

            <rect x="355" y="24" width="235" height="122" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.8" />
            <text x="472" y="48" textAnchor="middle" className="fill-slate-900 text-xs font-bold">
              Driver Ponte H BTS7960
            </text>
            <text x="472" y="66" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              43A Contínuos · 20 kHz
            </text>
            <text x="472" y="88" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              B+ / B- (12V) · M+ / M- (Motor)
            </text>
            <text x="472" y="108" textAnchor="middle" className="fill-blue-700 text-[10px] font-mono">
              RPWM / LPWM / R_EN / L_EN
            </text>
            <text x="472" y="128" textAnchor="middle" className="fill-slate-600 text-[10px] font-mono">
              VCC (5V) / GND / R_IS / L_IS
            </text>

            <rect x="700" y="34" width="200" height="96" rx="6" fill="#fffbeb" stroke="#b45309" strokeWidth="1.8" />
            <text x="800" y="62" textAnchor="middle" className="fill-amber-950 text-xs font-bold">
              Motor ALOBRAX
            </text>
            <text x="800" y="82" textAnchor="middle" className="fill-amber-800 text-[11px] font-mono">
              12V DC + Planetária
            </text>
            <text x="800" y="102" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              60–100 N·m · 1–1500 rpm
            </text>

            {/* LINHA INFERIOR: LÓGICA 5V E BLUETOOTH */}
            <rect x="20" y="190" width="195" height="96" rx="6" fill="#ffffff" stroke="#1e293b" strokeWidth="1.5" />
            <text x="117" y="216" textAnchor="middle" className="fill-slate-900 text-xs font-semibold">
              Conversor Buck DC-DC
            </text>
            <text x="117" y="236" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              12V → 5,00V (3A)
            </text>
            <text x="117" y="256" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              Cap. 470 µF Anti-Brownout
            </text>

            <rect x="355" y="190" width="235" height="114" rx="6" fill="#ffffff" stroke="#1d4ed8" strokeWidth="1.8" />
            <text x="472" y="214" textAnchor="middle" className="fill-blue-900 text-xs font-bold">
              DOIT ESP32 DevKit V1
            </text>
            <text x="472" y="232" textAnchor="middle" className="fill-slate-600 text-[11px] font-mono">
              30 Pinos · WROOM-32
            </text>
            <text x="472" y="254" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              GPIO 25 (RPWM) · 26 (LPWM)
            </text>
            <text x="472" y="272" textAnchor="middle" className="fill-slate-700 text-[10px] font-mono">
              GPIO 27 (R_EN) · 14 (L_EN)
            </text>
            <text x="472" y="290" textAnchor="middle" className="fill-blue-700 text-[10px] font-mono">
              Bluetooth Clássico ↔ PS4
            </text>

            <rect x="700" y="200" width="200" height="84" rx="6" fill="#f8fafc" stroke="#64748b" strokeWidth="1.5" strokeDasharray="4 3" />
            <text x="800" y="226" textAnchor="middle" className="fill-slate-900 text-xs font-semibold">
              Controle DualShock 4 (PS4)
            </text>
            <text x="800" y="246" textAnchor="middle" className="fill-slate-600 text-[10.5px] font-mono">
              R2 / L2 / □ / ○ via Bluetooth
            </text>
            <text x="800" y="264" textAnchor="middle" className="fill-slate-500 text-[10px] font-mono">
              Failsafe &lt; 350 ms
            </text>

            {/* Barramento Potência 12V */}
            <g opacity={powerOpacity}>
              <path d="M 215 58 L 355 58" fill="none" stroke="#dc2626" strokeWidth="3" />
              <path d="M 215 84 L 355 84" fill="none" stroke="#0f172a" strokeWidth="3" />
              <path d="M 590 68 L 700 68" fill="none" stroke="#dc2626" strokeWidth="3" />
              <path d="M 590 96 L 700 96" fill="none" stroke="#0f172a" strokeWidth="3" />
              <path d="M 117 120 L 117 190" fill="none" stroke="#dc2626" strokeWidth="2.4" />
            </g>

            {/* Lógica 5V e GND */}
            <g opacity={logicOpacity}>
              <path d="M 215 228 L 355 228" fill="none" stroke="#d97706" strokeWidth="2.4" />
              <path d="M 215 256 L 355 256" fill="none" stroke="#334155" strokeWidth="2.4" />
              <path d="M 388 190 L 388 146" fill="none" stroke="#d97706" strokeWidth="2" />
            </g>

            {/* Sinais PWM, Enable e Bluetooth */}
            <g opacity={pwmOpacity}>
              <path d="M 472 190 L 472 146" fill="none" stroke="#1d4ed8" strokeWidth="2.6" />
              <path d="M 590 242 L 700 242" fill="none" stroke="#1d4ed8" strokeWidth="2" strokeDasharray="5 4" />
            </g>
          </svg>
        </div>

        {/* Tabela de Pinagem Completa */}
        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">ESP32 DOIT (30 Pinos)</th>
                <th className="py-3 px-4 font-semibold">Módulo BTS7960</th>
                <th className="py-3 px-4 font-semibold">Tipo</th>
                <th className="py-3 px-4 font-semibold">Tensão</th>
                <th className="py-3 px-4 font-semibold">Função no Sistema</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {PINOUT_CONNECTIONS.map((row) => (
                <tr key={row.esp32Pin + row.bts7960Pin} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-mono tabular-nums font-semibold text-blue-800 whitespace-nowrap">
                    {row.esp32Pin}
                  </td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-slate-900 whitespace-nowrap">
                    {row.bts7960Pin}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-700 whitespace-nowrap">{row.signalType}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                    {row.voltage}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{row.functionDesc}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Simulador de Comando DualShock 4 -> Ponte H BTS7960 */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Simulador de Controle DualShock 4 ↔ Sinais PWM do BTS7960
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Teste a lógica de mapeamento do firmware entre os gatilhos analógicos R2/L2, modo manobra (50%), parada de emergência e failsafe Bluetooth.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-5">
            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="ds4-r2">Gatilho R2 (Aceleração Frente)</label>
                <span className="font-mono tabular-nums text-slate-900">{r2Trigger} / 255</span>
              </div>
              <input
                id="ds4-r2"
                type="range"
                min={0}
                max={255}
                value={r2Trigger}
                onChange={(e) => setR2Trigger(Number(e.target.value))}
                className="w-full accent-blue-700"
              />
            </div>

            <div>
              <div className="flex justify-between text-xs font-medium text-slate-700 mb-1.5">
                <label htmlFor="ds4-l2">Gatilho L2 (Marcha à Ré)</label>
                <span className="font-mono tabular-nums text-slate-900">{l2Trigger} / 255</span>
              </div>
              <input
                id="ds4-l2"
                type="range"
                min={0}
                max={255}
                value={l2Trigger}
                onChange={(e) => setL2Trigger(Number(e.target.value))}
                className="w-full accent-amber-600"
              />
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSpeedLimitHalf((prev) => !prev)}
                aria-pressed={speedLimitHalf}
                className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                  speedLimitHalf
                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Botão Quadrado: Modo Manobra 50% ({speedLimitHalf ? 'Ativo' : 'Inativo'})
              </button>

              <button
                type="button"
                onClick={() => setEmergencyStop((prev) => !prev)}
                aria-pressed={emergencyStop}
                className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                  emergencyStop
                    ? 'bg-rose-700 border-rose-800 text-white'
                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                }`}
              >
                Botão Círculo: Emergência ({emergencyStop ? 'Ativa' : 'Livre'})
              </button>

              <button
                type="button"
                onClick={() => setBluetoothConnected((prev) => !prev)}
                aria-pressed={bluetoothConnected}
                className={`px-3 py-2 text-xs font-medium rounded-md border transition-colors ${
                  bluetoothConnected
                    ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                    : 'bg-slate-200 border-slate-400 text-slate-800'
                }`}
              >
                Link Bluetooth ({bluetoothConnected ? 'Conectado' : 'Desconectado'})
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 bg-slate-50 border border-slate-200 rounded-md p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <span className="text-xs font-medium text-slate-500">Estado da Ponte H</span>
              <span data-testid="ds4-status-label" className="text-xs font-semibold text-slate-900">
                {pwmState.statusLabel}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white border border-slate-200 rounded-sm p-3">
                <p className="text-[11px] text-slate-500">RPWM (GPIO 25)</p>
                <p data-testid="ds4-rpwm" className="text-xl font-bold font-mono tabular-nums text-blue-700 mt-1">
                  {pwmState.rpwm}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-sm p-3">
                <p className="text-[11px] text-slate-500">LPWM (GPIO 26)</p>
                <p data-testid="ds4-lpwm" className="text-xl font-bold font-mono tabular-nums text-amber-700 mt-1">
                  {pwmState.lpwm}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-sm p-3">
                <p className="text-[11px] text-slate-500">R_EN / L_EN</p>
                <p className="text-sm font-bold font-mono text-slate-900 mt-2">
                  {pwmState.rEnable ? 'HIGH' : 'LOW'} / {pwmState.lEnable ? 'HIGH' : 'LOW'}
                </p>
              </div>
              <div className="bg-white border border-slate-200 rounded-sm p-3">
                <p className="text-[11px] text-slate-500">Duty Efetivo</p>
                <p className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-1">
                  {pwmState.effectiveDutyPct}%
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
