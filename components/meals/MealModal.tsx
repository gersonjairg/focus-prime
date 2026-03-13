"use client";

import { useState, useEffect } from "react";
import { Ingredient } from "@/types";
import { format } from "date-fns";
import { compressImage } from "@/lib/utils/imageCompression";
import { useToast } from "@/lib/hooks/useToast";
import { ImageCache } from "@/lib/utils/imageCache";
import { formatTo12Hour, formatTo24Hour } from "@/lib/utils/formatTime";

interface MealModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  selectedDate: Date;
  mealToEdit?: {
    id: string;
    photoUrl?: string;
    description?: string;
    ingredients: Ingredient[];
    date: string;
    time: string;
  };
}

export default function MealModal({
  isOpen,
  onClose,
  onSuccess,
  selectedDate,
  mealToEdit,
}: MealModalProps) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>(
    mealToEdit?.photoUrl || ""
  );
  const [description, setDescription] = useState(mealToEdit?.description || "");
  const [ingredients, setIngredients] = useState<Ingredient[]>(
    mealToEdit?.ingredients || [{ name: "", amount: 0, unit: "g" }]
  );
  const [time, setTime] = useState(
    mealToEdit?.time || new Date().toTimeString().slice(0, 5)
  );
  const [timeInput, setTimeInput] = useState(""); // Para mostrar en formato 12h
  const [loading, setLoading] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [usingCachedImage, setUsingCachedImage] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const { success, error, ToastComponent } = useToast();

  // Update form when mealToEdit changes
  useEffect(() => {
    const loadMealData = async () => {
      if (mealToEdit) {
        // Intentar cargar imagen desde caché primero
        const cached = await ImageCache.get(mealToEdit.id);

        if (cached && cached.data) {
          // Si hay imagen cacheada, usarla
          setPhotoPreview(cached.data);
          setUsingCachedImage(true);
          setImageLoaded(false);
          console.log('Usando imagen cacheada para edición:', mealToEdit.id);

          // Intentar cargar desde Drive en segundo plano
          if (cached.driveUrl) {
            const img = new Image();
            img.onload = async () => {
              setPhotoPreview(cached.driveUrl!);
              setUsingCachedImage(false);
              await ImageCache.remove(mealToEdit.id);
            };
            img.src = cached.driveUrl;
          }
        } else if (mealToEdit.photoUrl) {
          // Si no hay caché, usar la URL de Drive
          setPhotoPreview(mealToEdit.photoUrl);
          setUsingCachedImage(false);
          setImageLoaded(false);
        } else {
          setPhotoPreview("");
          setUsingCachedImage(false);
          setImageLoaded(false);
        }

        setDescription(mealToEdit.description || "");
        setIngredients(mealToEdit.ingredients);
        setTime(mealToEdit.time);
        setTimeInput(formatTo12Hour(mealToEdit.time));
        setPhoto(null);
      } else {
        // Reset form for new meal
        setPhotoPreview("");
        setDescription("");
        setIngredients([{ name: "", amount: 0, unit: "g" }]);
        const currentTime = new Date().toTimeString().slice(0, 5);
        setTime(currentTime);
        setTimeInput(formatTo12Hour(currentTime));
        setPhoto(null);
        setUsingCachedImage(false);
        setImageLoaded(false);
      }
      setHasChanges(false);
    };

    if (isOpen) {
      loadMealData();
    }
  }, [mealToEdit, isOpen]);

  // Track changes in form
  useEffect(() => {
    if (mealToEdit) {
      // For edit: check if any field has changed
      const photoChanged = photo !== null;
      const descChanged = description !== (mealToEdit.description || "");
      const timeChanged = time !== mealToEdit.time;
      const ingredientsChanged = JSON.stringify(ingredients) !== JSON.stringify(mealToEdit.ingredients);
      setHasChanges(photoChanged || descChanged || timeChanged || ingredientsChanged);
    } else {
      // For create: check if user has entered any data
      const hasData = photo !== null ||
                     description !== "" ||
                     time !== new Date().toTimeString().slice(0, 5) ||
                     ingredients.some(ing => ing.name !== "" || ing.amount > 0);
      setHasChanges(hasData);
    }
  }, [photo, description, ingredients, time, mealToEdit]);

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
          setUsingCachedImage(false); // Nueva foto subida, no es caché
          setImageLoaded(false);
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
          setImageLoaded(false);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const addIngredient = () => {
    setIngredients([...ingredients, { name: "", amount: 0, unit: "g" }]);
  };

  const removeIngredient = (index: number) => {
    setIngredients(ingredients.filter((_, i) => i !== index));
  };

  const updateIngredient = (
    index: number,
    field: keyof Ingredient,
    value: string | number
  ) => {
    const updated = [...ingredients];
    updated[index] = { ...updated[index], [field]: value };
    setIngredients(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (mealToEdit) {
      // Lógica para editar
      await handleEdit();
    } else {
      // Lógica para crear
      await handleCreate();
    }
  };

  const handleCreate = async () => {
    // Validate that at least description or ingredients are provided
    const hasValidData = description.trim() || ingredients.some(ing => ing.name.trim() && ing.amount > 0);

    if (!hasValidData) {
      error("Por favor ingresa al menos una descripción o ingredientes");
      return;
    }

    setLoading(true);

    // Crear una nueva fecha a partir de selectedDate para evitar problemas de referencia
    const localDate = new Date(selectedDate.getTime());
    const year = localDate.getFullYear();
    const month = String(localDate.getMonth() + 1).padStart(2, '0');
    const day = String(localDate.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    console.log('Guardando comida:', {
      selectedDate,
      localDate,
      dateString,
      time,
      ingredientsCount: ingredients.filter((ing) => ing.name && ing.amount > 0).length
    });

    const formData = new FormData();
    if (photo) {
      formData.append("photo", photo);
    }
    formData.append("description", description);
    formData.append(
      "ingredients",
      JSON.stringify(ingredients.filter((ing) => ing.name && ing.amount > 0))
    );
    formData.append("date", dateString);
    formData.append("time", time);

    try {
      const res = await fetch("/api/meals", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();

        // Si tenemos foto local, guardarla en caché junto con la URL de Drive
        if (photo && photoPreview && data.meal?.id) {
          await ImageCache.set(data.meal.id, photoPreview, data.photoUrl);
        }

        success("¡Comida registrada exitosamente!");
        onSuccess();
        onClose();
        resetForm();
      } else {
        error("Error al registrar la comida");
      }
    } catch (err) {
      console.error(err);
      error("Error al registrar la comida");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async () => {
    setLoading(true);

    // Usar la fecha seleccionada correctamente
    const year = selectedDate.getFullYear();
    const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
    const day = String(selectedDate.getDate()).padStart(2, '0');
    const dateString = `${year}-${month}-${day}`;

    const formData = new FormData();
    if (photo) {
      formData.append("photo", photo);
    } else if (mealToEdit?.photoUrl) {
      // Enviar la URL de la foto existente si la tiene
      formData.append("existingPhotoUrl", mealToEdit.photoUrl);
    }
    formData.append("description", description);
    formData.append(
      "ingredients",
      JSON.stringify(ingredients.filter((ing) => ing.name && ing.amount > 0))
    );
    formData.append("date", dateString);
    formData.append("time", time);
    formData.append("id", mealToEdit!.id);

    try {
      const res = await fetch(`/api/meals/${mealToEdit!.id}`, {
        method: "PUT",
        body: formData,
      });

      if (res.ok) {
        success("¡Comida actualizada exitosamente!");
        onSuccess();
        onClose();
      } else {
        error("Error al actualizar la comida");
      }
    } catch (err) {
      console.error(err);
      error("Error al actualizar la comida");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPhoto(null);
    setPhotoPreview("");
    setDescription("");
    setIngredients([{ name: "", amount: 0, unit: "g" }]);
    setTime(new Date().toTimeString().slice(0, 5));
  };

  const handleClose = () => {
    if (hasChanges) {
      const confirmMessage = mealToEdit
        ? "Tienes cambios sin guardar. ¿Deseas descartarlos?"
        : "Tienes datos ingresados. ¿Deseas descartarlos?";

      if (window.confirm(confirmMessage)) {
        onClose();
      }
    } else {
      onClose();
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
          <h2 className="text-xl font-bold">
            {mealToEdit ? "Editar comida" : "Registrar comida"}
          </h2>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Foto */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Foto de la comida (opcional)
            </label>
            <input
              type="file"
              accept="image/*"
              onChange={handlePhotoChange}
              className="hidden"
              id="photo-upload"
            />
            <label
              htmlFor="photo-upload"
              className="block w-full aspect-video rounded-xl overflow-hidden bg-[#232323] border-2 border-dashed border-[#2a2a2a] hover:border-[#10b981] cursor-pointer transition-colors relative"
            >
              {photoPreview ? (
                <>
                  <img
                    src={photoPreview}
                    alt="Preview"
                    className="w-full h-full object-cover"
                    onLoad={() => setImageLoaded(true)}
                  />
                  {/* Indicador de sincronización */}
                  {usingCachedImage && imageLoaded && (
                    <div className="absolute top-2 left-2 p-1 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                      <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                      </svg>
                    </div>
                  )}
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center text-gray-500">
                  <svg
                    className="w-12 h-12 mb-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  <span>Toca para subir foto</span>
                </div>
              )}
            </label>
          </div>

          {/* Descripción */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Descripción (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
              placeholder="Ej: Almuerzo post-entrenamiento"
            />
          </div>

          {/* Ingredientes */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Ingredientes
            </label>
            <div className="space-y-3">
              {ingredients.map((ingredient, index) => (
                <div key={index} className="flex gap-2 items-center">
                  <div className="flex-1 flex gap-2 min-w-0">
                    <input
                      type="text"
                      value={ingredient.name}
                      onChange={(e) =>
                        updateIngredient(index, "name", e.target.value)
                      }
                      className="flex-1 min-w-0 px-3 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                      placeholder="Nombre"
                    />
                    <input
                      type="number"
                      value={ingredient.amount || ""}
                      onChange={(e) =>
                        updateIngredient(index, "amount", parseFloat(e.target.value) || 0)
                      }
                      className="w-16 px-2 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white text-center"
                      placeholder="0"
                    />
                    <select
                      value={ingredient.unit}
                      onChange={(e) =>
                        updateIngredient(index, "unit", e.target.value)
                      }
                      className="w-16 px-1 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white appearance-none text-sm"
                      style={{ backgroundImage: 'none' }}
                    >
                      <option value="g" className="bg-[#232323] text-white">g</option>
                      <option value="ml" className="bg-[#232323] text-white">ml</option>
                      <option value="unit" className="bg-[#232323] text-white">un</option>
                      <option value="oz" className="bg-[#232323] text-white">oz</option>
                      <option value="cup" className="bg-[#232323] text-white">cup</option>
                    </select>
                  </div>
                  {ingredients.length > 1 && (
                    <button
                      type="button"
                      onClick={() => removeIngredient(index)}
                      className="flex-shrink-0 w-11 h-11 flex items-center justify-center bg-red-500/20 text-red-500 rounded-xl hover:bg-red-500/30 transition-colors text-xl font-bold"
                    >
                      ×
                    </button>
                  )}
                </div>
              ))}
              <button
                type="button"
                onClick={addIngredient}
                className="w-full py-3 bg-[#232323] border border-dashed border-[#2a2a2a] rounded-xl hover:border-[#10b981] text-gray-400 hover:text-white transition-colors"
              >
                + Agregar ingrediente
              </button>
            </div>
          </div>

          {/* Hora */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Hora
            </label>
            <div className="time-input-wrapper">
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

          {/* Botones */}
          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={handleClose}
              className="flex-1 px-6 py-3 bg-[#232323] text-white rounded-xl font-medium hover:bg-[#2a2a2a] transition-colors"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-6 py-3 bg-[#10b981] text-white rounded-xl font-medium hover:bg-[#34d399] disabled:bg-gray-600 transition-colors"
            >
              {loading
                ? "Guardando..."
                : mealToEdit
                ? "Actualizar"
                : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
      )}
    </>
  );
}
