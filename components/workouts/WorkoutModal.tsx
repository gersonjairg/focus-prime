"use client";

import { useState, useEffect } from "react";
import { Workout } from "@/types";
import { format } from "date-fns";
import { compressImage } from "@/lib/utils/imageCompression";
import { useToast } from "@/lib/hooks/useToast";
import { ImageCache } from "@/lib/utils/imageCache";
import { formatTo12Hour, formatTo24Hour } from "@/lib/utils/formatTime";

interface WorkoutModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  selectedDate: Date;
  workoutToEdit?: Workout;
}

export default function WorkoutModal({
  isOpen,
  onClose,
  onSuccess,
  selectedDate,
  workoutToEdit,
}: WorkoutModalProps) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [type, setType] = useState<'strength' | 'cardio'>("strength");
  const [duration, setDuration] = useState(0);
  const [intensity, setIntensity] = useState<'low' | 'medium' | 'high'>("medium");
  const [description, setDescription] = useState("");
  const [calories, setCalories] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState("");
  const [time, setTime] = useState(new Date().toTimeString().slice(0, 5)); // Formato 24h internamente
  const [timeInput, setTimeInput] = useState(""); // Para mostrar en formato 12h
  const [loading, setLoading] = useState(false);
  const [usingCachedImage, setUsingCachedImage] = useState(false);
  const { success, error, ToastComponent } = useToast();

  useEffect(() => {
    const loadWorkoutData = async () => {
      if (workoutToEdit) {
        setType(workoutToEdit.type);
        setDuration(workoutToEdit.duration);
        setIntensity(workoutToEdit.intensity);
        setDescription(workoutToEdit.description);
        setCalories(workoutToEdit.calories);
        setNotes(workoutToEdit.notes || "");
        setTime(workoutToEdit.time);
        setTimeInput(formatTo12Hour(workoutToEdit.time));

        if (workoutToEdit.photoUrl) {
          const cached = await ImageCache.get(workoutToEdit.id);
          if (cached && cached.data) {
            setPhotoPreview(cached.data);
            setUsingCachedImage(true);

            if (cached.driveUrl) {
              const img = new Image();
              img.onload = async () => {
                setPhotoPreview(cached.driveUrl!);
                setUsingCachedImage(false);
                await ImageCache.remove(workoutToEdit.id);
              };
              img.src = cached.driveUrl;
            }
          } else {
            setPhotoPreview(workoutToEdit.photoUrl);
            setUsingCachedImage(false);
          }
        }
      } else {
        setType("strength");
        setDuration(0);
        setIntensity("medium");
        setDescription("");
        setCalories(undefined);
        setNotes("");
        const currentTime = new Date().toTimeString().slice(0, 5);
        setTime(currentTime);
        setTimeInput(formatTo12Hour(currentTime));
        setPhoto(null);
        setPhotoPreview("");
        setUsingCachedImage(false);
      }
    };

    if (isOpen) {
      loadWorkoutData();
    }
  }, [workoutToEdit, isOpen]);

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        // Compress image before preview
        const compressedFile = await compressImage(file, 1200, 0.7);
        setPhoto(compressedFile);

        // Convert to base64 for persistent preview (not blob URL)
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result as string);
          setUsingCachedImage(false);
        };
        reader.readAsDataURL(compressedFile);
      } catch (error) {
        console.error('Error comprimiendo imagen:', error);
        // Fallback to original file if compression fails
        setPhoto(file);

        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result as string);
          setUsingCachedImage(false);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (duration <= 0) {
      error("La duración debe ser mayor a 0");
      return;
    }

    if (!description.trim()) {
      error("Por favor agrega una descripción");
      return;
    }

    setLoading(true);

    try {
      const formData = new FormData();

      if (photo) {
        const compressedPhoto = await compressImage(photo);
        formData.append("photo", compressedPhoto);
      }

      formData.append("type", type);
      formData.append("duration", duration.toString());
      formData.append("intensity", intensity);
      formData.append("description", description);
      formData.append("date", format(selectedDate, "yyyy-MM-dd"));
      formData.append("time", time);
      if (calories) formData.append("calories", calories.toString());
      if (notes) formData.append("notes", notes);

      if (workoutToEdit) {
        formData.append("existingPhotoUrl", workoutToEdit.photoUrl || "");
      }

      const url = workoutToEdit
        ? `/api/workouts/${workoutToEdit.id}`
        : "/api/workouts";
      const method = workoutToEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      if (res.ok) {
        const savedWorkout = await res.json();

        // Cache photo if new
        if (photo && photoPreview && savedWorkout.id && savedWorkout.photoUrl) {
          await ImageCache.set(savedWorkout.id, photoPreview, savedWorkout.photoUrl);
        }

        success(workoutToEdit ? "¡Entrenamiento actualizado!" : "¡Entrenamiento registrado!");
        onSuccess();
        onClose();
      } else {
        error("Error al guardar el entrenamiento");
      }
    } catch (err) {
      console.error(err);
      error("Error al guardar el entrenamiento");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      {ToastComponent}
      {!isOpen ? null : (
      <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
        <div className="bg-[#1a1a1a] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#2a2a2a] px-6 py-4 flex items-center justify-between">
            <h2 className="text-xl font-bold text-white">
              {workoutToEdit ? "Editar Entrenamiento" : "Nuevo Entrenamiento"}
            </h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-white transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Tipo de entrenamiento */}
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Tipo de entrenamiento
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setType("strength")}
                  className={`p-4 rounded-xl border-2 transition-colors ${
                    type === "strength"
                      ? "border-[#10b981] bg-[#10b981]/10 text-white"
                      : "border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]"
                  }`}
                >
                  <div className="text-2xl mb-1">💪</div>
                  <div className="font-medium">Fuerza</div>
                </button>
                <button
                  type="button"
                  onClick={() => setType("cardio")}
                  className={`p-4 rounded-xl border-2 transition-colors ${
                    type === "cardio"
                      ? "border-[#10b981] bg-[#10b981]/10 text-white"
                      : "border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]"
                  }`}
                >
                  <div className="text-2xl mb-1">🏃</div>
                  <div className="font-medium">Cardio</div>
                </button>
              </div>
            </div>

            {/* Foto (opcional) */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Foto <span className="text-gray-500">(opcional)</span>
              </label>
              <input
                type="file"
                accept="image/*"
                onChange={handlePhotoChange}
                className="hidden"
                id="workout-photo-upload"
              />
              <label
                htmlFor="workout-photo-upload"
                className="block w-full p-4 border-2 border-dashed border-[#2a2a2a] rounded-xl hover:border-[#10b981] transition-colors cursor-pointer"
              >
                {photoPreview ? (
                  <div className="relative">
                    <img
                      src={photoPreview}
                      alt="Preview"
                      className="w-full h-48 object-cover rounded-lg"
                    />
                    {usingCachedImage && (
                      <div className="absolute top-2 left-2 p-1 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                        <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-gray-400">
                    <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <span className="text-sm">Click para subir una foto</span>
                  </div>
                )}
              </label>
            </div>

            {/* Grid de campos */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Duración */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Duración (minutos)
                </label>
                <input
                  type="number"
                  min="1"
                  max="300"
                  value={duration === 0 ? "" : duration}
                  placeholder="Ej: 60"
                  onChange={(e) => setDuration(parseInt(e.target.value) || 0)}
                  className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
                  required
                />
              </div>

              {/* Hora */}
              <div>
                <label className="block text-sm font-medium mb-2 text-gray-300">
                  Hora
                </label>
                <input
                  type="text"
                  value={timeInput}
                  onChange={(e) => {
                    const value = e.target.value;
                    setTimeInput(value);
                    // Intentar convertir a formato 24h
                    const time24 = formatTo24Hour(value);
                    if (time24.match(/^\d{2}:\d{2}$/)) {
                      setTime(time24);
                    }
                  }}
                  onBlur={(e) => {
                    // Al perder foco, formatear correctamente
                    const time24 = formatTo24Hour(e.target.value);
                    if (time24.match(/^\d{2}:\d{2}$/)) {
                      setTime(time24);
                      setTimeInput(formatTo12Hour(time24));
                    }
                  }}
                  placeholder="Ej: 2:30 pm"
                  className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
                  required
                />
              </div>
            </div>

            {/* Intensidad */}
            <div>
              <label className="block text-sm font-medium mb-3 text-gray-300">
                Intensidad
              </label>
              <div className="grid grid-cols-3 gap-3">
                <button
                  type="button"
                  onClick={() => setIntensity("low")}
                  className={`p-3 rounded-xl border-2 transition-colors ${
                    intensity === "low"
                      ? "border-green-500 bg-green-500/10 text-white"
                      : "border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]"
                  }`}
                >
                  Baja
                </button>
                <button
                  type="button"
                  onClick={() => setIntensity("medium")}
                  className={`p-3 rounded-xl border-2 transition-colors ${
                    intensity === "medium"
                      ? "border-yellow-500 bg-yellow-500/10 text-white"
                      : "border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]"
                  }`}
                >
                  Media
                </button>
                <button
                  type="button"
                  onClick={() => setIntensity("high")}
                  className={`p-3 rounded-xl border-2 transition-colors ${
                    intensity === "high"
                      ? "border-red-500 bg-red-500/10 text-white"
                      : "border-[#2a2a2a] text-gray-400 hover:border-[#3a3a3a]"
                  }`}
                >
                  Alta
                </button>
              </div>
            </div>

            {/* Descripción */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Descripción
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ej: Día de piernas - Sentadillas, peso muerto..."
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white resize-none placeholder:text-gray-600"
                rows={3}
                required
              />
            </div>

            {/* Calorías (opcional) */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Calorías quemadas <span className="text-gray-500">(opcional)</span>
              </label>
              <input
                type="number"
                min="0"
                max="2000"
                value={calories || ""}
                placeholder="Ej: 350"
                onChange={(e) => setCalories(e.target.value ? parseInt(e.target.value) : undefined)}
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
              />
            </div>

            {/* Notas (opcional) */}
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Notas adicionales <span className="text-gray-500">(opcional)</span>
              </label>
              <textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ej: Me sentí con buena energía, peso incrementado..."
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white resize-none placeholder:text-gray-600"
                rows={2}
              />
            </div>

            {/* Botones */}
            <div className="flex gap-3 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="flex-1 px-6 py-3 bg-[#232323] text-white rounded-xl font-medium hover:bg-[#2a2a2a] transition-colors"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={loading}
                className="flex-1 px-6 py-3 bg-[#10b981] text-white rounded-xl font-medium hover:bg-[#34d399] disabled:bg-gray-600 transition-colors"
              >
                {loading ? "Guardando..." : workoutToEdit ? "Actualizar" : "Guardar"}
              </button>
            </div>
          </form>
        </div>
      </div>
      )}
    </>
  );
}
