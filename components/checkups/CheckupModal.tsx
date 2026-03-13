"use client";

import { useState, useEffect } from "react";
import { compressImage } from "@/lib/utils/imageCompression";
import { ImageCache } from "@/lib/utils/imageCache";
import { Checkup } from "@/types";

interface CheckupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  checkupToEdit?: Checkup;
}

export default function CheckupModal({
  isOpen,
  onClose,
  onSuccess,
  checkupToEdit,
}: CheckupModalProps) {
  const [photos, setPhotos] = useState<File[]>([]);
  const [photoPreviews, setPhotoPreviews] = useState<string[]>([]);
  const [originalDriveUrls, setOriginalDriveUrls] = useState<string[]>([]); // URLs originales de Drive
  const [cachedImages, setCachedImages] = useState<Set<number>>(new Set());
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());
  const [date, setDate] = useState(() => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  });
  const [weight, setWeight] = useState("");
  const [waist, setWaist] = useState("");
  const [neck, setNeck] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);

  // Cargar datos del checkup al editar, incluyendo imágenes cacheadas
  useEffect(() => {
    const loadCheckupData = async () => {
      if (checkupToEdit) {
        // Guardar las URLs originales de Drive
        setOriginalDriveUrls(checkupToEdit.photos);

        // Cargar imágenes desde caché primero
        const cachedPreviews: string[] = [];
        const newCached = new Set<number>();

        for (let i = 0; i < checkupToEdit.photos.length; i++) {
          const photoId = `${checkupToEdit.id}-photo-${i}`;
          const cached = await ImageCache.get(photoId);

          if (cached && cached.data) {
            // Si hay imagen cacheada, usarla
            cachedPreviews.push(cached.data);
            newCached.add(i);
            console.log(`Usando imagen cacheada para edición de checkup: ${photoId}`);

            // Intentar cargar desde Drive en segundo plano
            if (cached.driveUrl) {
              const img = new Image();
              img.onload = async () => {
                const updatedPreviews = [...cachedPreviews];
                updatedPreviews[i] = cached.driveUrl!;
                setPhotoPreviews(updatedPreviews);
                newCached.delete(i);
                setCachedImages(new Set(newCached));
                await ImageCache.remove(photoId);
              };
              img.src = cached.driveUrl;
            }
          } else if (checkupToEdit.photos[i]) {
            // Si no hay caché, usar la URL de Drive
            cachedPreviews.push(checkupToEdit.photos[i]);
          }
        }

        setPhotoPreviews(cachedPreviews);
        setCachedImages(newCached);
        setDate(checkupToEdit.date);
        setWeight(checkupToEdit.weight.toString());
        setWaist(checkupToEdit.waist.toString());
        setNeck(checkupToEdit.neck.toString());
        setNotes(checkupToEdit.notes || "");
        setPhotos([]); // No hay archivos File al editar, solo previews
      } else {
        // Reset form para nuevo checkup
        resetForm();
      }
    };

    if (isOpen) {
      loadCheckupData();
    }
  }, [checkupToEdit, isOpen]);

  const handlePhotosChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    try {
      // Compress all images
      const compressionPromises = files.map(file => compressImage(file, 1200, 0.7));
      const compressedFiles = await Promise.all(compressionPromises);

      // Convert to base64 instead of blob URLs
      const base64Promises = compressedFiles.map(file => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      const base64Previews = await Promise.all(base64Promises);

      // Add new photos to existing ones
      setPhotos([...photos, ...compressedFiles]);
      setPhotoPreviews([...photoPreviews, ...base64Previews]);
      // Las nuevas fotos no son cacheadas
      // No necesitamos actualizar cachedImages ya que solo afecta las nuevas posiciones
    } catch (error) {
      console.error('Error comprimiendo imágenes:', error);
      // Fallback to original files with base64
      const base64Promises = files.map(file => {
        return new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(file);
        });
      });

      const base64Previews = await Promise.all(base64Promises);
      setPhotos([...photos, ...files]);
      setPhotoPreviews([...photoPreviews, ...base64Previews]);
    }

    // Reset input so the same file can be selected again
    e.target.value = "";
  };

  const removePhoto = (index: number) => {
    // Remover del preview siempre
    const removedPreview = photoPreviews[index];
    setPhotoPreviews(photoPreviews.filter((_, i) => i !== index));

    // Si estamos en modo edición, verificar si es una foto original o nueva
    if (checkupToEdit) {
      const numOriginalPhotos = originalDriveUrls.length;

      if (index < numOriginalPhotos) {
        // Es una foto original, removerla de originalDriveUrls
        setOriginalDriveUrls(originalDriveUrls.filter((_, i) => i !== index));
      } else {
        // Es una foto nueva, removerla de photos
        const photoIndex = index - numOriginalPhotos;
        setPhotos(photos.filter((_, i) => i !== photoIndex));
      }
    } else {
      // Modo creación: solo remover de photos
      setPhotos(photos.filter((_, i) => i !== index));
    }

    // Actualizar los sets de imágenes cacheadas y cargadas
    const newCached = new Set<number>();
    const newLoaded = new Set<number>();

    cachedImages.forEach(idx => {
      if (idx < index) newCached.add(idx);
      else if (idx > index) newCached.add(idx - 1);
    });

    loadedImages.forEach(idx => {
      if (idx < index) newLoaded.add(idx);
      else if (idx > index) newLoaded.add(idx - 1);
    });

    setCachedImages(newCached);
    setLoadedImages(newLoaded);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Validación: al crear debe tener al menos una foto, al editar puede no tener nuevas fotos
    if (!checkupToEdit && photos.length === 0 && photoPreviews.length === 0) {
      alert("Por favor sube al menos una foto");
      return;
    }

    setLoading(true);

    const formData = new FormData();

    console.log('CheckupModal submit - photos (File objects):', photos.length);
    console.log('CheckupModal submit - photoPreviews:', photoPreviews.length);
    console.log('CheckupModal submit - photoPreviews URLs:', photoPreviews);

    // Agregar fotos nuevas
    photos.forEach((photo, index) => {
      console.log(`Agregando foto ${index}:`, photo.name, photo.size, photo.type);
      formData.append("photos", photo);
    });

    formData.append("date", date);
    formData.append("weight", weight);
    formData.append("waist", waist);
    formData.append("neck", neck);
    formData.append("notes", notes);

    // Si estamos editando, enviar las fotos existentes que no son nuevas
    if (checkupToEdit) {
      // Usar las URLs originales de Drive que se mantuvieron
      // Solo incluir las que no fueron eliminadas (verificando que el índice aún existe en photoPreviews)
      const existingPhotoUrls = originalDriveUrls.slice(0, photoPreviews.length - photos.length);
      console.log('originalDriveUrls:', originalDriveUrls);
      console.log('existingPhotoUrls para enviar:', existingPhotoUrls);
      formData.append("existingPhotos", JSON.stringify(existingPhotoUrls));
    }

    try {
      const url = checkupToEdit
        ? `/api/checkups/${checkupToEdit.id}`
        : "/api/checkups";
      const method = checkupToEdit ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();

        // Guardar cada foto en caché con su URL de Drive correspondiente
        if (data.checkup && photoPreviews.length > 0) {
          const checkupId = data.checkup.id;

          // Guardar cada foto con un ID único (checkupId + índice)
          for (let i = 0; i < photoPreviews.length; i++) {
            const photoId = `${checkupId}-photo-${i}`;
            const driveUrl = data.checkup.photos[i];
            await ImageCache.set(photoId, photoPreviews[i], driveUrl);
          }
        }

        onSuccess();
        onClose();
        resetForm();
      } else {
        alert(checkupToEdit ? "Error al actualizar el checkeo" : "Error al registrar el checkeo");
      }
    } catch (error) {
      console.error(error);
      alert(checkupToEdit ? "Error al actualizar el checkeo" : "Error al registrar el checkeo");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setPhotos([]);
    setPhotoPreviews([]);
    setOriginalDriveUrls([]);
    setCachedImages(new Set());
    setLoadedImages(new Set());
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    setDate(`${year}-${month}-${day}`);
    setWeight("");
    setWaist("");
    setNeck("");
    setNotes("");
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/80 z-50 flex items-end md:items-center justify-center p-0 md:p-4">
      <div className="bg-[#1a1a1a] w-full md:max-w-2xl md:rounded-2xl rounded-t-2xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="sticky top-0 bg-[#1a1a1a] border-b border-[#2a2a2a] px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-bold text-white">
            {checkupToEdit ? "Editar checkeo" : "Registrar checkeo"}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-white text-2xl"
          >
            ×
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Fotos */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Fotos de progreso *
            </label>
            <input
              type="file"
              accept="image/*"
              multiple
              onChange={handlePhotosChange}
              className="hidden"
              id="photos-upload"
            />

            {/* Photo grid with horizontal scroll */}
            <div className="relative">
              <div className="flex gap-3 overflow-x-auto pb-2 pt-3 px-1 scrollbar-hide -mx-1">
                {photoPreviews.map((preview, idx) => (
                  <div key={idx} className="relative flex-shrink-0">
                    <img
                      src={preview}
                      alt={`Preview ${idx + 1}`}
                      className="w-32 h-32 object-cover rounded-xl border-2 border-[#2a2a2a]"
                      onLoad={() => setLoadedImages(prev => new Set(prev).add(idx))}
                    />
                    {/* Indicador de sincronización */}
                    {cachedImages.has(idx) && loadedImages.has(idx) && (
                      <div className="absolute top-1 left-1 p-0.5 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                        <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </div>
                    )}
                    <button
                      type="button"
                      onClick={() => removePhoto(idx)}
                      className="absolute -top-2 -right-2 w-8 h-8 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors text-lg font-bold shadow-lg z-10"
                    >
                      ×
                    </button>
                  </div>
                ))}

                {/* Add photo button */}
                <label
                  htmlFor="photos-upload"
                  className="flex-shrink-0 w-32 h-32 bg-[#232323] border-2 border-dashed border-[#2a2a2a] hover:border-[#10b981] rounded-xl cursor-pointer transition-colors flex flex-col items-center justify-center gap-2"
                >
                  <svg
                    className="w-8 h-8 text-gray-400"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  <span className="text-xs text-gray-400">Añadir foto</span>
                </label>
              </div>
            </div>

            {photoPreviews.length === 0 && (
              <p className="text-sm text-red-400 mt-2">* Debes subir al menos una foto</p>
            )}
          </div>

          {/* Fecha */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Fecha
            </label>
            <div className="date-input-wrapper">
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                required
              />
            </div>
          </div>

          {/* Medidas */}
          <div className="grid grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Peso (kg) *
              </label>
              <input
                type="number"
                step="0.1"
                value={weight}
                onChange={(e) => setWeight(e.target.value)}
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                required
                placeholder="70.5"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Cintura (cm) *
              </label>
              <input
                type="number"
                step="0.1"
                value={waist}
                onChange={(e) => setWaist(e.target.value)}
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                required
                placeholder="85"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-2 text-gray-300">
                Cuello (cm) *
              </label>
              <input
                type="number"
                step="0.1"
                value={neck}
                onChange={(e) => setNeck(e.target.value)}
                className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
                required
                placeholder="38"
              />
            </div>
          </div>

          {/* Notas */}
          <div>
            <label className="block text-sm font-medium mb-2 text-gray-300">
              Notas (opcional)
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
              rows={3}
              placeholder="Cómo te sientes, cambios notados, etc."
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
              {loading ? "Guardando..." : checkupToEdit ? "Actualizar" : "Guardar"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
