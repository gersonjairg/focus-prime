"use client";

import { useState } from "react";

export default function CheckupForm({ onSuccess }: { onSuccess?: () => void }) {
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [neck, setNeck] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  const handlePhotosChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setPhotos(files);
    setPhotoPreviews(files.map((file) => URL.createObjectURL(file)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (photos.length === 0) {
      alert("Por favor sube al menos una foto");
      return;
    }

    setLoading(true);

    const formData = new FormData();
    photos.forEach((photo) => {
      formData.append("photos", photo);
    });
    formData.append("date", date);
    formData.append("weight", weight);
    formData.append("waist", waist);
    formData.append("neck", neck);
    formData.append("notes", notes);

    try {
      const res = await fetch("/api/checkups", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        alert("¡Checkeo registrado exitosamente!");
        // Reset form
        setPhotos([]);
        setPhotoPreviews([]);
        setDate(new Date().toISOString().split("T")[0]);
        setWeight("");
        setWaist("");
        setNeck("");
        setNotes("");
        onSuccess?.();
      } else {
        alert("Error al registrar el checkeo");
      }
    } catch (error) {
      console.error(error);
      alert("Error al registrar el checkeo");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div>
        <label className="block text-sm font-medium mb-2">
          Fotos de progreso *
        </label>
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={handlePhotosChange}
          className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded file:border-0 file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          required
        />
        {photoPreviews.length > 0 && (
          <div className="mt-4 grid grid-cols-2 gap-4">
            {photoPreviews.map((preview, idx) => (
              <img
                key={idx}
                src={preview}
                alt={`Preview ${idx + 1}`}
                className="w-full rounded-lg"
              />
            ))}
          </div>
        )}
      </div>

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

      <div className="grid grid-cols-3 gap-4">
        <div>
          <label className="block text-sm font-medium mb-2">Peso (kg) *</label>
          <input
            type="number"
            step="0.1"
            value={weight}
            onChange={(e) => setWeight(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">
            Cintura (cm) *
          </label>
          <input
            type="number"
            step="0.1"
            value={waist}
            onChange={(e) => setWaist(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
        <div>
          <label className="block text-sm font-medium mb-2">
            Cuello (cm) *
          </label>
          <input
            type="number"
            step="0.1"
            value={neck}
            onChange={(e) => setNeck(e.target.value)}
            className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
            required
          />
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium mb-2">
          Notas (opcional)
        </label>
        <textarea
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          className="w-full px-3 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
          rows={3}
          placeholder="Cómo te sientes, cambios notados, etc."
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-400"
      >
        {loading ? "Guardando..." : "Registrar checkeo"}
      </button>
    </form>
  );
}
