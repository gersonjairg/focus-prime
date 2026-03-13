"use client";

import { useState } from "react";
import { format, subDays, startOfWeek, endOfWeek, startOfMonth, endOfMonth } from "date-fns";
import { es } from "date-fns/locale";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onExport: (options: ExportOptions) => void;
}

export interface ExportOptions {
  startDate: string;
  endDate: string;
  includeMeals: boolean;
  includeCheckups: boolean;
  includeWorkouts: boolean;
  includePhotos: boolean;
  includeIngredients: boolean;
}

export default function ExportModal({ isOpen, onClose, onExport }: ExportModalProps) {
  const today = new Date();

  const [rangeType, setRangeType] = useState<"today" | "week" | "month" | "custom">("today");
  const [startDate, setStartDate] = useState(format(today, "yyyy-MM-dd"));
  const [endDate, setEndDate] = useState(format(today, "yyyy-MM-dd"));
  const [includeMeals, setIncludeMeals] = useState(true);
  const [includeCheckups, setIncludeCheckups] = useState(true);
  const [includeWorkouts, setIncludeWorkouts] = useState(true);
  const [includePhotos, setIncludePhotos] = useState(true);
  const [includeIngredients, setIncludeIngredients] = useState(true);

  const handleRangeTypeChange = (type: typeof rangeType) => {
    setRangeType(type);

    switch (type) {
      case "today":
        setStartDate(format(today, "yyyy-MM-dd"));
        setEndDate(format(today, "yyyy-MM-dd"));
        break;
      case "week":
        setStartDate(format(startOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd"));
        setEndDate(format(endOfWeek(today, { weekStartsOn: 1 }), "yyyy-MM-dd"));
        break;
      case "month":
        setStartDate(format(startOfMonth(today), "yyyy-MM-dd"));
        setEndDate(format(endOfMonth(today), "yyyy-MM-dd"));
        break;
      case "custom":
        // Keep current dates
        break;
    }
  };

  const handleExport = () => {
    onExport({
      startDate,
      endDate,
      includeMeals,
      includeCheckups,
      includeWorkouts,
      includePhotos,
      includeIngredients,
    });
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="bg-[#1a1a1a] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#2a2a2a] px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">Exportar a PDF</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Rango de fechas */}
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">
              Rango de fechas
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-4">
              <button
                onClick={() => handleRangeTypeChange("today")}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  rangeType === "today"
                    ? "bg-[#10b981] text-white"
                    : "bg-[#232323] text-gray-300 hover:bg-[#2a2a2a]"
                }`}
              >
                Hoy
              </button>
              <button
                onClick={() => handleRangeTypeChange("week")}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  rangeType === "week"
                    ? "bg-[#10b981] text-white"
                    : "bg-[#232323] text-gray-300 hover:bg-[#2a2a2a]"
                }`}
              >
                Esta semana
              </button>
              <button
                onClick={() => handleRangeTypeChange("month")}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  rangeType === "month"
                    ? "bg-[#10b981] text-white"
                    : "bg-[#232323] text-gray-300 hover:bg-[#2a2a2a]"
                }`}
              >
                Este mes
              </button>
              <button
                onClick={() => handleRangeTypeChange("custom")}
                className={`px-4 py-2 rounded-xl font-medium transition-colors ${
                  rangeType === "custom"
                    ? "bg-[#10b981] text-white"
                    : "bg-[#232323] text-gray-300 hover:bg-[#2a2a2a]"
                }`}
              >
                Personalizado
              </button>
            </div>

            {rangeType === "custom" && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-400 mb-2">Desde</label>
                  <div className="date-input-wrapper">
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs text-gray-400 mb-2">Hasta</label>
                  <div className="date-input-wrapper">
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Opciones de contenido */}
          <div>
            <label className="block text-sm font-medium mb-3 text-gray-300">
              Incluir en el PDF
            </label>
            <div className="space-y-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeMeals}
                  onChange={(e) => setIncludeMeals(e.target.checked)}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#232323] text-[#10b981] focus:ring-2 focus:ring-[#10b981] focus:ring-offset-0"
                />
                <span className="text-white">Comidas</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeCheckups}
                  onChange={(e) => setIncludeCheckups(e.target.checked)}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#232323] text-[#10b981] focus:ring-2 focus:ring-[#10b981] focus:ring-offset-0"
                />
                <span className="text-white">Checkups</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeWorkouts}
                  onChange={(e) => setIncludeWorkouts(e.target.checked)}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#232323] text-[#10b981] focus:ring-2 focus:ring-[#10b981] focus:ring-offset-0"
                />
                <span className="text-white">Entrenamientos</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includePhotos}
                  onChange={(e) => setIncludePhotos(e.target.checked)}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#232323] text-[#10b981] focus:ring-2 focus:ring-[#10b981] focus:ring-offset-0"
                />
                <span className="text-white">Fotos</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeIngredients}
                  onChange={(e) => setIncludeIngredients(e.target.checked)}
                  className="w-5 h-5 rounded border-[#2a2a2a] bg-[#232323] text-[#10b981] focus:ring-2 focus:ring-[#10b981] focus:ring-offset-0"
                />
                <span className="text-white">Ingredientes detallados</span>
              </label>
            </div>
          </div>

          {/* Preview info */}
          <div className="bg-[#232323] p-4 rounded-xl border border-[#2a2a2a]">
            <div className="text-sm text-gray-400">
              <p className="mb-2">
                <span className="font-medium text-white">Período:</span>{" "}
                {format(new Date(startDate), "d 'de' MMMM, yyyy", { locale: es })} -{" "}
                {format(new Date(endDate), "d 'de' MMMM, yyyy", { locale: es })}
              </p>
              <p className="text-xs text-gray-500">
                El PDF incluirá todos los datos del período seleccionado con el formato que hayas elegido.
              </p>
            </div>
          </div>

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <button
              onClick={onClose}
              className="flex-1 px-6 py-3 bg-[#232323] text-white rounded-xl font-medium hover:bg-[#2a2a2a] transition-colors"
            >
              Cancelar
            </button>
            <button
              onClick={handleExport}
              disabled={!includeMeals && !includeCheckups && !includeWorkouts}
              className="flex-1 px-6 py-3 bg-[#10b981] text-white rounded-xl font-medium hover:bg-[#34d399] disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Generar PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
