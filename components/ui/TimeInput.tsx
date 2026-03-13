"use client";

import { useState, useEffect } from "react";

interface TimeInputProps {
  value: string; // Formato 24h (HH:mm)
  onChange: (value: string) => void; // Retorna formato 24h (HH:mm)
  required?: boolean;
}

export function TimeInput({ value, onChange, required }: TimeInputProps) {
  const [hour, setHour] = useState("12");
  const [minute, setMinute] = useState("00");
  const [period, setPeriod] = useState<"am" | "pm">("pm");

  // Convertir de 24h a componentes individuales cuando cambia el valor
  useEffect(() => {
    if (value && value.match(/^\d{2}:\d{2}$/)) {
      const [h, m] = value.split(":");
      const hour24 = parseInt(h);
      const hour12 = hour24 === 0 ? 12 : hour24 > 12 ? hour24 - 12 : hour24;
      const periodValue = hour24 >= 12 ? "pm" : "am";

      setHour(hour12.toString());
      setMinute(m);
      setPeriod(periodValue);
    }
  }, [value]);

  // Convertir de componentes individuales a formato 24h
  const updateTime = (newHour: string, newMinute: string, newPeriod: "am" | "pm") => {
    let hour24 = parseInt(newHour);

    if (newPeriod === "pm" && hour24 !== 12) {
      hour24 += 12;
    } else if (newPeriod === "am" && hour24 === 12) {
      hour24 = 0;
    }

    const time24 = `${hour24.toString().padStart(2, "0")}:${newMinute}`;
    onChange(time24);
  };

  const handleHourChange = (newHour: string) => {
    setHour(newHour);
    updateTime(newHour, minute, period);
  };

  const handleMinuteChange = (newMinute: string) => {
    setMinute(newMinute);
    updateTime(hour, newMinute, period);
  };

  const handlePeriodChange = (newPeriod: "am" | "pm") => {
    setPeriod(newPeriod);
    updateTime(hour, minute, newPeriod);
  };

  return (
    <div className="flex gap-2 items-center">
      {/* Hora */}
      <select
        value={hour}
        onChange={(e) => handleHourChange(e.target.value)}
        required={required}
        className="flex-1 px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none cursor-pointer"
      >
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>

      <span className="text-gray-400 text-lg">:</span>

      {/* Minutos */}
      <select
        value={minute}
        onChange={(e) => handleMinuteChange(e.target.value)}
        required={required}
        className="flex-1 px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none cursor-pointer"
      >
        {Array.from({ length: 60 }, (_, i) => i).map((m) => (
          <option key={m} value={m.toString().padStart(2, "0")}>
            {m.toString().padStart(2, "0")}
          </option>
        ))}
      </select>

      {/* AM/PM */}
      <select
        value={period}
        onChange={(e) => handlePeriodChange(e.target.value as "am" | "pm")}
        required={required}
        className="px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none cursor-pointer"
      >
        <option value="am">am</option>
        <option value="pm">pm</option>
      </select>
    </div>
  );
}
