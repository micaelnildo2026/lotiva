import { useEffect, useState } from 'react';
import {
  BOM_ITEMS,
  CONSTRUCTION_PHASES,
  DIAGNOSTICS_MATRIX,
  BomItem,
} from '../data/locomotiveData';
import { BlueprintSection } from './BlueprintSection';
import { BlueprintConfig } from '../utils/locomotiveBlueprint';

type BomFilter = 'all' | BomItem['category'];

const STORAGE_KEY = 'locomotiva_t12_checklist_v1';

const BOM_CATEGORIES: Array<{ id: BomFilter; label: string }> = [
  { id: 'all', label: 'Todos os Itens' },
  { id: 'Estrutura & Mecânica', label: 'Estrutura & Mecânica' },
  { id: 'Tração & Transmissão', label: 'Tração & Transmissão' },
  { id: 'Eletrônica & Potência', label: 'Eletrônica & Potência' },
  { id: 'Fixação & Consumíveis', label: 'Fixação & Consumíveis' },
];

interface ConstructionSectionProps {
  blueprintConfig?: BlueprintConfig;
  onChangeBlueprintConfig?: (next: BlueprintConfig) => void;
}

export function ConstructionSection({
  blueprintConfig,
  onChangeBlueprintConfig,
}: ConstructionSectionProps) {
  const [bomFilter, setBomFilter] = useState<BomFilter>('all');
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as Record<string, boolean>) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(completedSteps));
    } catch {
      // ignora erro de armazenamento restrito
    }
  }, [completedSteps]);

  const totalChecklistItems = CONSTRUCTION_PHASES.reduce(
    (sum, phase) => sum + phase.checklist.length,
    0,
  );
  const completedCount = CONSTRUCTION_PHASES.reduce(
    (sum, phase) =>
      sum +
      phase.checklist.filter((_, idx) => Boolean(completedSteps[`${phase.id}-${idx}`])).length,
    0,
  );
  const progressPct = Math.round((completedCount / totalChecklistItems) * 100);

  const filteredBom =
    bomFilter === 'all' ? BOM_ITEMS : BOM_ITEMS.filter((item) => item.category === bomFilter);

  const toggleStep = (key: string) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  return (
    <div className="space-y-10">
      {/* Planta de Construção Executiva: Base MDF com Encaixes + Carenagem 3D Avião / Trem-Bala */}
      <BlueprintSection config={blueprintConfig} onChangeConfig={onChangeBlueprintConfig} />

      {/* Roteiro Passo a Passo com Progresso Persistente */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h2 className="text-xl lg:text-2xl font-bold text-slate-900">
              Processo Completo de Construção e Montagem (8 Fases)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Marque as verificações conforme avança na oficina. O progresso fica salvo automaticamente no navegador.
            </p>
          </div>

          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="text-xs text-slate-500">Progresso da Montagem</p>
              <p
                data-testid="construction-progress"
                className="text-lg font-bold font-mono tabular-nums text-slate-900"
              >
                {completedCount}/{totalChecklistItems} ({progressPct}%)
              </p>
            </div>
            {completedCount > 0 && (
              <button
                type="button"
                onClick={() => setCompletedSteps({})}
                className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
              >
                Zerar Checklist
              </button>
            )}
          </div>
        </div>

        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-blue-700 transition-all duration-200"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {CONSTRUCTION_PHASES.map((phase) => (
            <article
              key={phase.id}
              className="bg-slate-50 border border-slate-200 rounded-md p-5 flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div>
                  <p className="text-xs font-mono font-semibold text-blue-700">
                    Fase 0{phase.phase}
                  </p>
                  <h2 className="text-base font-bold text-slate-900 mt-0.5">{phase.title}</h2>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">{phase.summary}</p>
                </div>

                <ul className="space-y-2 pt-2 border-t border-slate-200">
                  {phase.checklist.map((stepText, idx) => {
                    const key = `${phase.id}-${idx}`;
                    const checked = Boolean(completedSteps[key]);
                    return (
                      <li key={key}>
                        <label className="flex items-start gap-2.5 cursor-pointer text-xs text-slate-700">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStep(key)}
                            className="mt-0.5 w-4 h-4 accent-blue-700 rounded border-slate-300 shrink-0"
                          />
                          <span className={checked ? 'line-through text-slate-400' : 'text-slate-800'}>
                            {stepText}
                          </span>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <p className="text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-sm px-3 py-2">
                Tolerância crítica: {phase.criticalTolerance}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Lista de Materiais (BOM) */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              Lista de Materiais e Componentes (BOM)
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Especificações técnicas de todos os elementos mecânicos, elétricos e consumíveis do projeto.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar lista de materiais"
            className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg"
          >
            {BOM_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setBomFilter(cat.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  bomFilter === cat.id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Componente</th>
                <th className="py-3 px-4 font-semibold">Subsistema</th>
                <th className="py-3 px-4 font-semibold">Especificação</th>
                <th className="py-3 px-4 font-semibold">Qtd.</th>
                <th className="py-3 px-4 font-semibold">Notas de Oficina</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200" data-testid="bom-table-body">
              {filteredBom.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-semibold text-slate-900">{item.name}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">{item.category}</td>
                  <td className="py-2.5 px-4 text-xs text-slate-700">{item.specification}</td>
                  <td className="py-2.5 px-4 font-mono tabular-nums text-xs text-slate-900 whitespace-nowrap">
                    {item.qty}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600">{item.notes}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Matriz de Diagnóstico de Falhas */}
      <section className="bg-white border border-slate-200 rounded-lg p-6 lg:p-8 space-y-5">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Matriz de Diagnóstico e Solução de Problemas em Bancada
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            Guia rápido de identificação de anomalias elétricas, térmicas e de comunicação Bluetooth.
          </p>
        </div>

        <div className="overflow-x-auto border border-slate-200 rounded-md">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-3 px-4 font-semibold">Sintoma Observado</th>
                <th className="py-3 px-4 font-semibold">Severidade</th>
                <th className="py-3 px-4 font-semibold">Causa Provável</th>
                <th className="py-3 px-4 font-semibold">Ação Corretiva</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {DIAGNOSTICS_MATRIX.map((diag) => (
                <tr key={diag.symptom} className="hover:bg-slate-50">
                  <td className="py-3 px-4 font-medium text-slate-900">{diag.symptom}</td>
                  <td className="py-3 px-4 text-xs font-semibold whitespace-nowrap">
                    <span
                      className={
                        diag.severity === 'Crítico'
                          ? 'text-rose-700'
                          : diag.severity === 'Atenção'
                            ? 'text-amber-700'
                            : 'text-slate-700'
                      }
                    >
                      {diag.severity === 'Crítico' ? '✖ Crítico' : diag.severity === 'Atenção' ? '▲ Atenção' : '● Operacional'}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-xs text-slate-600">{diag.cause}</td>
                  <td className="py-3 px-4 text-xs text-slate-700">{diag.solution}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
