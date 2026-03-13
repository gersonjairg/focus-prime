"use client";

import { useState, useEffect, useRef } from "react";
import { Workout } from "@/types";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { ImageCache } from "@/lib/utils/imageCache";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/lib/hooks/useToast";
import { formatTo12Hour } from "@/lib/utils/formatTime";
import { formatDuration } from "@/lib/utils/formatDuration";

interface WorkoutCardProps {
  workout: Workout;
  onEdit: (workout: Workout) => void;
  onDelete: (id: string) => void;
}

export default function WorkoutCard({ workout, onEdit, onDelete }: WorkoutCardProps) {
  const [imageUrl, setImageUrl] = useState(workout.photoUrl || "");
  const [imageError, setImageError] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [usingCachedImage, setUsingCachedImage] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);
  const { success, error: showError, ToastComponent } = useToast();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  // Intentar usar imagen en caché si está disponible
  useEffect(() => {
    const loadCachedImage = async () => {
      const cached = await ImageCache.get(workout.id);
      if (cached && cached.data) {
        // Si tenemos caché local, usarla primero
        setImageUrl(cached.data);
        setUsingCachedImage(true);
        setImageLoaded(true);

        // Intentar cargar la imagen de Drive en segundo plano
        if (cached.driveUrl) {
          const img = new Image();
          img.onload = async () => {
            // Cuando la imagen de Drive cargue exitosamente, cambiar a ella
            setImageUrl(cached.driveUrl!);
            setUsingCachedImage(false);
            // Eliminar del cache ya que Drive funciona
            await ImageCache.removeDriveLoaded(workout.id);
          };
          img.onerror = () => {
            // Si Drive falla, mantener la imagen cacheada
          };
          img.src = cached.driveUrl;
        }
      }
    };

    loadCachedImage();
  }, [workout.id, workout.photoUrl]);

  const handleImageError = () => {
    // Si estamos usando imagen cacheada, no hacer retry ni mostrar error
    if (usingCachedImage) {
      return;
    }

    // Retry up to 5 times with longer delays for Google Drive processing
    if (retryCount < 5 && workout.photoUrl) {
      const delay = (retryCount + 1) * 3000; // 3s, 6s, 9s, 12s, 15s

      const photoUrl = workout.photoUrl; // Save for closure
      setTimeout(() => {
        setRetryCount(prev => prev + 1);
        // Force image reload by adding cache-busting parameter and timestamp
        const timestamp = Date.now();
        setImageUrl(`${photoUrl}${photoUrl.includes('?') ? '&' : '?'}retry=${retryCount + 1}&t=${timestamp}`);
      }, delay);
    } else {
      setImageError(true);
    }
  };

  const handleDelete = async () => {
    setShowConfirm(false);
    setShowMenu(false);
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/workouts/${workout.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        success("Entrenamiento eliminado exitosamente");
        // Limpiar imagen del cache cuando se elimina el entrenamiento
        await ImageCache.remove(workout.id);
        onDelete(workout.id);
      } else {
        showError("Error al eliminar el entrenamiento");
      }
    } catch (error) {
      showError("Error al eliminar el entrenamiento");
    } finally {
      setIsDeleting(false);
    }
  };

  const getIntensityColor = (intensity: string) => {
    switch (intensity) {
      case "low":
        return "text-green-500 bg-green-500/10";
      case "medium":
        return "text-yellow-500 bg-yellow-500/10";
      case "high":
        return "text-red-500 bg-red-500/10";
      default:
        return "text-gray-500 bg-gray-500/10";
    }
  };

  const getIntensityLabel = (intensity: string) => {
    switch (intensity) {
      case "low":
        return "Baja";
      case "medium":
        return "Media";
      case "high":
        return "Alta";
      default:
        return intensity;
    }
  };

  return (
    <>
      {ToastComponent}
      <ConfirmModal
        isOpen={showConfirm}
        title="Eliminar entrenamiento"
        message="¿Estás seguro de que deseas eliminar este entrenamiento? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
        type="danger"
      />

      {/* Menu rendered with fixed positioning outside card container */}
      {showMenu && menuPosition && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setShowMenu(false)}
          />
          <div
            className="fixed w-48 bg-[#232323] rounded-xl border border-[#2a2a2a] shadow-xl z-50"
            style={{ top: `${menuPosition.top}px`, right: `${menuPosition.right}px` }}
          >
            <button
              onClick={() => {
                onEdit(workout);
                setShowMenu(false);
              }}
              className="w-full px-4 py-3 text-left text-white hover:bg-[#2a2a2a] transition-colors flex items-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              Editar
            </button>
            <button
              onClick={() => setShowConfirm(true)}
              disabled={isDeleting}
              className="w-full px-4 py-3 text-left text-red-500 hover:bg-[#2a2a2a] transition-colors flex items-center gap-2 disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
              </svg>
              {isDeleting ? "Eliminando..." : "Eliminar"}
            </button>
          </div>
        </>
      )}

      <div className="bg-[#1a1a1a] rounded-2xl overflow-hidden border border-[#2a2a2a] hover:border-[#3a3a3a] transition-colors">
      {/* Image Section - Solo mostrar si hay foto */}
      {workout.photoUrl && (
        <div className="relative h-48 bg-[#232323]">
          {!imageLoaded && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[#10b981] border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          <div className="relative h-full">
            <img
              src={imageUrl}
              alt={workout.description}
              className={`w-full h-full object-cover transition-opacity ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
              onLoad={() => setImageLoaded(true)}
              onError={handleImageError}
            />
            {usingCachedImage && imageLoaded && (
              <div className="absolute top-2 left-2 p-1 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </div>
            )}
            {imageError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-500 bg-[#232323]">
                <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
                <span className="text-xs">Imagen en procesamiento</span>
                <span className="text-xs mt-1">Intenta recargar más tarde</span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Content */}
      <div className="p-4">
        {/* Header with type icon and menu */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">
              {workout.type === "strength" ? "💪" : "🏃"}
            </span>
            <div>
              <div className="text-xs text-gray-500">
                {format(new Date(workout.date + "T00:00:00"), "d 'de' MMMM", { locale: es })}
              </div>
              <div className="text-sm text-gray-400">{formatTo12Hour(workout.time)}</div>
            </div>
          </div>

          {/* Menu button */}
          <button
            ref={menuButtonRef}
            onClick={() => {
              if (!showMenu && menuButtonRef.current) {
                const rect = menuButtonRef.current.getBoundingClientRect();
                setMenuPosition({
                  top: rect.bottom + 8,
                  right: window.innerWidth - rect.right
                });
              }
              setShowMenu(!showMenu);
            }}
            className="p-1 hover:bg-[#232323] rounded-lg transition-colors"
          >
            <svg className="w-5 h-5 text-gray-400" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
          </button>
        </div>

        {/* Description */}
        <p className="text-white font-medium mb-3 line-clamp-2">
          {workout.description}
        </p>

        {/* Stats */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Duración</span>
            <span className="text-white font-medium">{formatDuration(workout.duration)}</span>
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-400">Intensidad</span>
            <span className={`px-2 py-1 rounded-lg text-xs font-medium ${getIntensityColor(workout.intensity)}`}>
              {getIntensityLabel(workout.intensity)}
            </span>
          </div>

          {workout.calories && (
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-400">Calorías</span>
              <span className="text-white font-medium">{workout.calories} kcal</span>
            </div>
          )}
        </div>

        {/* Notes */}
        {workout.notes && (
          <div className="mt-3 pt-3 border-t border-[#2a2a2a]">
            <p className="text-sm text-gray-400 italic line-clamp-2">
              "{workout.notes}"
            </p>
          </div>
        )}
      </div>
    </div>
    </>
  );
}
