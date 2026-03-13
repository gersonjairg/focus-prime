"use client";

import { useState } from "react";
import { Ingredient } from "@/types";

export default function MealForm({ onSuccess }: { onSuccess?: () => void }) {
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [description, setDescription] = useState("");
  const [ingredients, setIngredients] = useState<Ingredient[]>([
    { name: "", amount: 0, unit: "g" },
  ]);
  const [date, setDate] = useState(
    new Date().toISOString().split("T")[0]
  );
  const [time, setTime] = useState(
    new Date().toTimeString().slice(0, 5)
  );
  const [loading, setLoading] = useState(false);

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPhoto(file);
      setPhotoPreview(URL.createObjectURL(file));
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
    field: "name" | "amount" | "unit",
    value: string | number
  ) => {
    const updated = [...ingredients];
    if (field === "amount") {
      updated[index][field] = typeof value === "number" ? value : parseFloat(value) || 0;
    } else if (field === "unit") {
      updated[index][field] = value as 'g' | 'ml' | 'unit' | 'oz' | 'cup';
    } else {
      updated[index][field] = value as string;
    }
    setIngredients(updated);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo) {
      alert("Por favor sube una foto de la comida");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    formData.append("photo", photo);
    formData.append("description", description);
    formData.append(
      "ingredients",
      JSON.stringify(ingredients.filter((ing) => ing.name))
    );
    formData.append("date", date);
    formData.append("time", time);

    try {
      const res = await fetch("/api/meals", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        alert("¡Comida registrada exitosamente!");
        // Reset form
        setPhoto(null);
        setPhotoPreview("");
        setDescription("");
        setIngredients([{ name: "", amount: 0, unit: "g" }]);
        setDate(new Date().toISOString().split("T")[0]);
        setTime(new Date().toTimeString().slice(0, 5));
        onSuccess?.();
      } else {
        alert("Error al registrar la comida");
      }
    } catch (error) {
      console.error(error);
      alert("Error al registrar la comida");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">
          Foto de la comida *
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          required
        />
        {photoPreview && (
          <img
            src={photoPreview}
            alt="Preview"
            className="mt-4 max-w-md rounded-lg"
          />
        )}
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Descripción (opcional)
        </label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder="Ej: Almuerzo post-entrenamiento"
        />
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">Ingredientes</label>
        {ingredients.map((ingredient, index) => (
          <div key={index} className="flex gap-2 mb-2">
            <input
              type="text"
              value={ingredient.name}
              onChange={(e) =>
                updateIngredient(index, "name", e.target.value)
              }
              className="flex-1 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Ej: Arroz"
            />
            <input
              type="number"
              value={ingredient.amount}
              onChange={(e) =>
                updateIngredient(index, "amount", parseFloat(e.target.value) || 0)
              }
              className="w-24 px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="80"
            />
            <select
              value={ingredient.unit}
              onChange={(e) =>
                updateIngredient(index, "unit", e.target.value)
              }
              className="w-20 px-2 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="g">g</option>
              <option value="ml">ml</option>
              <option value="unit">un</option>
              <option value="oz">oz</option>
              <option value="cup">cup</option>
            </select>
            {ingredients.length > 1 && (
              <button
                type="button"
                onClick={() => removeIngredient(index)}
                className="px-3 py-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          onClick={addIngredient}
          className="mt-2 px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
        >
          + Agregar ingrediente
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Fecha</label>
          <div className="date-input-wrapper">
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">Hora</label>
          <div className="time-input-wrapper">
            <input
              type="time"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
              required
            />
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400"
      >
        {loading ? "Guardando..." : "Registrar comida"}
      </button>
    </form>
  );
}
