"use client";

import { useState, useEffect } from "react";

interface DurationInputProps {
  value: number; // Duración en minutos
  onChange: (minutes: number) => void;
  required?: boolean;
}

export function DurationInput({ value, onChange, required }: DurationInputProps) {
  const [hours, setHours] = useState(0);
  const [minutes, setMinutes] = useState(0);

  // Convertir minutos totales a horas y minutos
  useEffect(() => {
    const h = Math.floor(value / 60);
    const m = value % 60;
    setHours(h);
    setMinutes(m);
  }, [value]);

  // Actualizar cuando cambian horas o minutos
  const updateDuration = (newHours: number, newMinutes: number) => {
    const totalMinutes = newHours * 60 + newMinutes;
    onChange(totalMinutes);
  };

  const handleHoursChange = (newHours: number) => {
    setHours(newHours);
    updateDuration(newHours, minutes);
  };

  const handleMinutesChange = (newMinutes: number) => {
    setMinutes(newMinutes);
    updateDuration(hours, newMinutes);
  };

  return (
    <div className="flex gap-2 items-center">
      {/* Horas */}
      <div className="flex-1">
        <select
          value={hours}
          onChange={(e) => handleHoursChange(parseInt(e.target.value))}
          className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none cursor-pointer"
        >
          {Array.from({ length: 6 }, (_, i) => i).map((h) => (
            <option key={h} value={h}>
              {h} {h === 1 ? "hora" : "horas"}
            </option>
          ))}
        </select>
      </div>

      {/* Minutos */}
      <div className="flex-1">
        <select
          value={minutes}
          onChange={(e) => handleMinutesChange(parseInt(e.target.value))}
          required={required && hours === 0}
          className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none cursor-pointer"
        >
          {Array.from({ length: 60 }, (_, i) => i).map((m) => (
            <option key={m} value={m}>
              {m} min
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
