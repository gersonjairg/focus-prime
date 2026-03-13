"use client";

import { Checkup } from "@/types";
import { useState, useEffect } from "react";
import { ImageCache } from "@/lib/utils/imageCache";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/lib/hooks/useToast";

interface CheckupCardProps {
  checkup: Checkup;
  onClick: () => void;
  onEdit: (checkup: Checkup) => void;
  onDelete: (id: string) => void;
}

export default function CheckupCard({ checkup, onClick, onEdit, onDelete }: CheckupCardProps) {
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());
  const [errorImages, setErrorImages] = useState<Set<number>>(new Set());
  const [retryCount, setRetryCount] = useState<Record<number, number>>({});
  const [imageUrls, setImageUrls] = useState<string[]>(checkup.photos);
  const [cachedImages, setCachedImages] = useState<Set<number>>(new Set());
  const [showMenu, setShowMenu] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const { success, error: showError, ToastComponent } = useToast();

  // Cargar imágenes desde caché al montar
  useEffect(() => {
    const loadCachedImages = async () => {
      const newUrls = [...checkup.photos];
      const newCached = new Set<number>();

      for (let i = 0; i < checkup.photos.length; i++) {
        const photoId = `${checkup.id}-photo-${i}`;
        const cached = await ImageCache.get(photoId);

        if (cached && cached.data) {
          newUrls[i] = cached.data;
          newCached.add(i);
          setLoadedImages(prev => new Set(prev).add(i));

          // Intentar cargar desde Drive en segundo plano
          if (cached.driveUrl) {
            const img = new Image();
            img.onload = async () => {
              newUrls[i] = cached.driveUrl!;
              setImageUrls([...newUrls]);
              newCached.delete(i);
              setCachedImages(new Set(newCached));
              // Eliminar del cache cuando Drive carga
              await ImageCache.remove(photoId);
            };
            img.src = cached.driveUrl;
          }
        }
      }

      setImageUrls(newUrls);
      setCachedImages(newCached);
    };

    loadCachedImages();
  }, [checkup.id, checkup.photos]);

  const handleImageLoad = (idx: number) => {
    setLoadedImages(prev => new Set(prev).add(idx));
  };

  const handleImageError = (idx: number) => {
    const currentRetries = retryCount[idx] || 0;

    // Retry up to 5 times with longer delays for Google Drive processing
    if (currentRetries < 5) {
      const delay = (currentRetries + 1) * 3000; // 3s, 6s, 9s, 12s, 15s
      console.log(`Imagen ${idx} falló, reintentando en ${delay}ms... (intento ${currentRetries + 1}/5)`);

      setTimeout(() => {
        setRetryCount(prev => ({ ...prev, [idx]: currentRetries + 1 }));
        // Force image reload by updating URL with timestamp
        setImageUrls(prev => {
          const newUrls = [...prev];
          const timestamp = Date.now();
          newUrls[idx] = `${checkup.photos[idx]}${checkup.photos[idx].includes('?') ? '&' : '?'}retry=${currentRetries + 1}&t=${timestamp}`;
          return newUrls;
        });
      }, delay);
    } else {
      console.error(`Imagen ${idx} falló después de 5 intentos`);
      setErrorImages(prev => new Set(prev).add(idx));
    }
  };

  const handleDelete = async () => {
    setShowConfirm(false);
    setShowMenu(false);
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/checkups/${checkup.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        success("Checkup eliminado exitosamente");

        // Limpiar imágenes del cache
        for (let i = 0; i < checkup.photos.length; i++) {
          const photoId = `${checkup.id}-photo-${i}`;
          await ImageCache.remove(photoId);
        }

        onDelete(checkup.id);
      } else {
        showError("Error al eliminar el checkup");
      }
    } catch (err) {
      console.error(err);
      showError("Error al eliminar el checkup");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      {ToastComponent}
      <ConfirmModal
        isOpen={showConfirm}
        title="Eliminar checkup"
        message="¿Estás seguro de que deseas eliminar este checkup? Esta acción no se puede deshacer."
        confirmText="Eliminar"
        cancelText="Cancelar"
        onConfirm={handleDelete}
        onCancel={() => setShowConfirm(false)}
        type="danger"
      />
      <div className="bg-[#1a1a1a] rounded-2xl overflow-hidden border border-[#2a2a2a] hover:border-[#10b981] transition-all relative group">
        {/* Botón de menú */}
        <div className="absolute top-3 right-3 z-10">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setShowMenu(!showMenu);
            }}
            className="w-8 h-8 flex items-center justify-center rounded-full bg-black/50 backdrop-blur-sm hover:bg-black/70 transition-colors"
          >
            <svg className="w-5 h-5 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 8c1.1 0 2-.9 2-2s-.9-2-2-2-2 .9-2 2 .9 2 2 2zm0 2c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2zm0 6c-1.1 0-2 .9-2 2s.9 2 2 2 2-.9 2-2-.9-2-2-2z" />
            </svg>
          </button>

          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowMenu(false);
                }}
              />
              <div className="absolute right-0 mt-2 w-40 bg-[#232323] rounded-xl border border-[#2a2a2a] shadow-xl z-20 overflow-hidden">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onEdit(checkup);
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
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowConfirm(true);
                  }}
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
        </div>

        <div onClick={onClick} className="cursor-pointer">
      {/* Grid de fotos */}
      {checkup.photos.length > 0 && (
        <div className={`grid gap-1 ${checkup.photos.length === 1 ? 'grid-cols-1' : checkup.photos.length === 2 ? 'grid-cols-2' : checkup.photos.length === 3 ? 'grid-cols-3' : 'grid-cols-2'}`}>
          {checkup.photos.slice(0, 4).map((photo, idx) => (
            <div key={idx} className="relative aspect-square bg-[#232323]">
              {!loadedImages.has(idx) && !errorImages.has(idx) && (
                <div className="absolute inset-0 bg-[#232323] animate-pulse flex items-center justify-center">
                  <svg className="w-8 h-8 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                  </svg>
                </div>
              )}
              {errorImages.has(idx) && (
                <div className="absolute inset-0 bg-[#232323] flex items-center justify-center">
                  <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                </div>
              )}
              <img
                src={imageUrls[idx]}
                alt={`Progreso ${idx + 1}`}
                className={`w-full h-full object-cover ${!loadedImages.has(idx) ? 'opacity-0' : 'opacity-100'} transition-opacity`}
                onLoad={() => handleImageLoad(idx)}
                onError={() => handleImageError(idx)}
              />
              {/* Indicador de sincronización */}
              {cachedImages.has(idx) && loadedImages.has(idx) && (
                <div className="absolute top-1 left-1 p-0.5 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                  <svg className="w-2.5 h-2.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
              )}
              {idx === 3 && checkup.photos.length > 4 && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                  <span className="text-white text-2xl font-bold">
                    +{checkup.photos.length - 4}
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <div className="p-4 relative">
        {/* Click indicator */}
        <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
          <svg className="w-5 h-5 text-[#10b981]" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
          </svg>
        </div>

        {/* Fecha */}
        <div className="text-sm text-gray-400 mb-4">
          {(() => {
            // Parse as local date to avoid timezone issues
            const [year, month, day] = checkup.date.split('-').map(Number);
            const date = new Date(year, month - 1, day);
            return date.toLocaleDateString("es-ES", {
              weekday: "long",
              year: "numeric",
              month: "long",
              day: "numeric",
            });
          })()}
        </div>

        {/* Medidas */}
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-[#232323] p-3 rounded-xl text-center">
            <div className="text-xs text-gray-400 mb-1">Peso</div>
            <div className="text-lg font-bold text-[#10b981]">
              {checkup.weight} kg
            </div>
          </div>
          <div className="bg-[#232323] p-3 rounded-xl text-center">
            <div className="text-xs text-gray-400 mb-1">Cintura</div>
            <div className="text-lg font-bold text-[#34d399]">
              {checkup.waist} cm
            </div>
          </div>
          <div className="bg-[#232323] p-3 rounded-xl text-center">
            <div className="text-xs text-gray-400 mb-1">Cuello</div>
            <div className="text-lg font-bold text-[#4ade80]">
              {checkup.neck} cm
            </div>
          </div>
        </div>

        {/* Notas */}
        {checkup.notes && (
          <div className="mt-4 p-3 bg-[#232323] rounded-xl">
            <div className="text-xs font-medium text-gray-400 mb-1">Notas:</div>
            <div className="text-sm text-gray-300">{checkup.notes}</div>
          </div>
        )}
        </div>
      </div>
    </div>
    </>
  );
}
