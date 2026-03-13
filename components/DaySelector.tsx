"use client";

import { format, addDays, subDays, isSameDay } from "date-fns";
import { es } from "date-fns/locale";
import { useState, useEffect } from "react";

interface DaySelectorProps {
  selectedDate: Date;
  onSelectDate: (date: Date) => void;
  onRangeChange?: (startDate: Date, endDate: Date) => void;
  mealsData?: { date: string }[];
  workoutsData?: { date: string }[];
}

export default function DaySelector({
  selectedDate,
  onSelectDate,
  onRangeChange,
  mealsData = [],
  workoutsData = [],
}: DaySelectorProps) {
  // Offset de semanas: 0 = semana actual, 1 = semana anterior, 2 = 2 semanas atrás, etc.
  const [weekOffset, setWeekOffset] = useState(0);

  // Día de referencia (hoy)
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Calcular el día base según el offset de semanas
  const baseDay = subDays(today, weekOffset * 7);

  // Generar array de días: siempre 6 días centrados en baseDay
  // Si estamos en semana actual: 3 días atrás + hoy + 2 adelante
  // Si estamos en semanas pasadas: 3 días atrás del baseDay + baseDay + 2 adelante
  const startDay = subDays(baseDay, 3);
  const days = Array.from({ length: 6 }, (_, i) => addDays(startDay, i));

  const goToPreviousWeek = () => {
    setWeekOffset(prev => prev + 1); // Ir 1 semana hacia atrás
  };

  const goToNextWeek = () => {
    setWeekOffset(prev => Math.max(0, prev - 1)); // Ir 1 semana hacia adelante (mínimo 0)
  };

  // Notificar al padre cuando cambie el rango visible
  useEffect(() => {
    if (onRangeChange && days.length > 0) {
      const firstDay = days[0];
      const lastDay = days[days.length - 1];
      onRangeChange(firstDay, lastDay);
    }
  }, [weekOffset]); // Se ejecuta cuando cambia la semana

  return (
    <div className="relative">
      <div className="flex gap-2 overflow-x-auto pb-2 px-4 md:px-0 md:justify-center scrollbar-hide">
        {/* Botón para ir a la semana anterior */}
        <button
          onClick={goToPreviousWeek}
          className="flex-shrink-0 flex items-center justify-center w-12 h-20 rounded-xl bg-[#232323] text-gray-400 hover:bg-[#2a2a2a] transition-colors"
          title="Semana anterior"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
          </svg>
        </button>

        {days.map((day, index) => {
          const isSelected = isSameDay(day, selectedDate);
          const isToday = isSameDay(day, today);
          const isTomorrow = isSameDay(day, addDays(today, 1));
          const isYesterday = isSameDay(day, subDays(today, 1));
          const isFuture = day > today; // Día en el futuro

          // Mostrar mes si es diferente al mes actual
          const isDifferentMonth = day.getMonth() !== today.getMonth() || day.getFullYear() !== today.getFullYear();

          // Verificar si hay comidas y entrenamientos en este día
          const dayString = format(day, "yyyy-MM-dd");
          const hasMeals = mealsData.some(m => m.date === dayString);
          const hasWorkouts = workoutsData.some(w => w.date === dayString);

          return (
            <button
              key={index}
              onClick={() => !isFuture && onSelectDate(day)}
              disabled={isFuture}
              className={`flex-shrink-0 flex flex-col items-center justify-center w-16 h-20 rounded-xl transition-all relative ${
                isFuture
                  ? "bg-[#1a1a1a] border border-[#2a2a2a] cursor-not-allowed opacity-50"
                  : isSelected
                  ? "bg-[#10b981] text-white scale-105"
                  : "bg-[#1a1a1a] text-gray-400 hover:bg-[#232323]"
              }`}
            >
              <span className={`text-xs font-medium capitalize ${isFuture ? "text-gray-500" : ""}`}>
                {format(day, "EEE", { locale: es }).slice(0, 3)}.
              </span>
              <span
                className={`text-xl font-bold ${
                  isFuture
                    ? "text-gray-500"
                    : isSelected
                    ? "text-white"
                    : isToday
                    ? "text-white"
                    : ""
                }`}
              >
                {format(day, "d")}
              </span>
              {isToday && !isSelected && (
                <span className="text-[10px] text-[#10b981]">hoy</span>
              )}
              {isTomorrow && !isSelected && (
                <span className="text-[10px] text-gray-600">mañana</span>
              )}
              {isYesterday && !isSelected && (
                <span className="text-[10px] text-gray-500">ayer</span>
              )}
              {isDifferentMonth && !isToday && !isTomorrow && !isYesterday && (
                <span className="text-[10px] text-gray-500 capitalize">
                  {format(day, "MMM", { locale: es })}
                </span>
              )}

              {/* Indicador de actividad - barra inferior */}
              {!isFuture && (hasMeals || hasWorkouts) && (
                <div className="absolute bottom-0 left-0 right-0 h-1 rounded-b-xl overflow-hidden">
                  {hasMeals && hasWorkouts ? (
                    // Ambos: barra verde
                    <div className="w-full h-full bg-[#10b981]"></div>
                  ) : (
                    // Solo uno: barra naranja
                    <div className="w-full h-full bg-orange-500"></div>
                  )}
                </div>
              )}
            </button>
          );
        })}

        {/* Botón para ir a la semana siguiente (solo si estamos viendo semanas pasadas) */}
        {weekOffset > 0 && (
          <button
            onClick={goToNextWeek}
            className="flex-shrink-0 flex items-center justify-center w-12 h-20 rounded-xl bg-[#10b981] text-white hover:bg-[#34d399] transition-colors"
            title="Semana siguiente"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}
