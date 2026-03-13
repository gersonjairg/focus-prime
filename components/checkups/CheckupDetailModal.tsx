"use client";

import { useState, useEffect } from "react";
import { Checkup } from "@/types";
import { ImageCache } from "@/lib/utils/imageCache";

interface CheckupDetailModalProps {
  checkup: Checkup | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function CheckupDetailModal({
  checkup,
  isOpen,
  onClose,
}: CheckupDetailModalProps) {
  const [currentPhotoIndex, setCurrentPhotoIndex] = useState(0);
  const [imageUrls, setImageUrls] = useState<string[]>([]);
  const [cachedImages, setCachedImages] = useState<Set<number>>(new Set());
  const [loadedImages, setLoadedImages] = useState<Set<number>>(new Set());

  // Cargar imágenes desde caché al abrir el modal
  useEffect(() => {
    const loadCachedImages = async () => {
      if (!checkup) return;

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
              await ImageCache.remove(photoId);
            };
            img.src = cached.driveUrl;
          }
        }
      }

      setImageUrls(newUrls);
      setCachedImages(newCached);
    };

    if (isOpen && checkup) {
      loadCachedImages();
    }
  }, [checkup, isOpen]);

  const handleImageLoad = (idx: number) => {
    setLoadedImages(prev => new Set(prev).add(idx));
  };

  if (!isOpen || !checkup) return null;

  const nextPhoto = () => {
    setCurrentPhotoIndex((prev) =>
      prev === checkup.photos.length - 1 ? 0 : prev + 1
    );
  };

  const prevPhoto = () => {
    setCurrentPhotoIndex((prev) =>
      prev === 0 ? checkup.photos.length - 1 : prev - 1
    );
  };

  // Parse date as local date
  const [year, month, day] = checkup.date.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  const formattedDate = date.toLocaleDateString("es-ES", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="fixed inset-0 bg-black/95 z-[70] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-[#2a2a2a]">
        <div>
          <h2 className="text-lg font-bold text-white">Checkup</h2>
          <p className="text-sm text-gray-400 capitalize">{formattedDate}</p>
        </div>
        <button
          onClick={onClose}
          className="w-10 h-10 flex items-center justify-center rounded-full bg-[#232323] hover:bg-[#2a2a2a] transition-colors"
        >
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      {/* Photo Gallery */}
      <div className="flex-1 flex items-center justify-center relative p-4">
        {checkup.photos.length > 0 && (
          <>
            <div className="relative">
              <img
                src={imageUrls[currentPhotoIndex] || checkup.photos[currentPhotoIndex]}
                alt={`Progreso ${currentPhotoIndex + 1}`}
                className="max-w-full max-h-full object-contain rounded-xl"
                onLoad={() => handleImageLoad(currentPhotoIndex)}
              />

              {/* Indicador de sincronización */}
              {cachedImages.has(currentPhotoIndex) && loadedImages.has(currentPhotoIndex) && (
                <div className="absolute top-2 left-2 p-1 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                  <svg className="w-3 h-3 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                  </svg>
                </div>
              )}
            </div>

            {/* Navigation arrows */}
            {checkup.photos.length > 1 && (
              <>
                <button
                  onClick={prevPhoto}
                  className="absolute left-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                  </svg>
                </button>

                <button
                  onClick={nextPhoto}
                  className="absolute right-4 top-1/2 -translate-y-1/2 w-12 h-12 flex items-center justify-center rounded-full bg-black/50 hover:bg-black/70 backdrop-blur-sm transition-colors"
                >
                  <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>

                {/* Photo counter */}
                <div className="absolute top-4 left-1/2 -translate-x-1/2 px-3 py-1 bg-black/50 backdrop-blur-sm rounded-full text-white text-sm">
                  {currentPhotoIndex + 1} / {checkup.photos.length}
                </div>
              </>
            )}

            {/* Thumbnail strip */}
            {checkup.photos.length > 1 && (
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex gap-2 overflow-x-auto max-w-[90%] px-2 py-2 bg-black/50 backdrop-blur-sm rounded-xl scrollbar-hide">
                {checkup.photos.map((photo, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentPhotoIndex(idx)}
                    className={`flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-all relative ${
                      idx === currentPhotoIndex
                        ? "border-[#10b981] scale-110"
                        : "border-transparent opacity-60 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={imageUrls[idx] || photo}
                      alt={`Thumbnail ${idx + 1}`}
                      className="w-full h-full object-cover"
                      onLoad={() => handleImageLoad(idx)}
                    />
                    {/* Indicador de sincronización en thumbnails */}
                    {cachedImages.has(idx) && loadedImages.has(idx) && (
                      <div className="absolute top-0.5 left-0.5 p-0.5 bg-black/50 backdrop-blur-sm rounded-full border border-white/60">
                        <svg className="w-2 h-2 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Info Panel */}
      <div className="p-4 border-t border-[#2a2a2a] bg-[#0f0f0f]">
        <div className="grid grid-cols-3 gap-3 mb-4">
          <div className="bg-[#1a1a1a] p-3 rounded-xl text-center border border-[#2a2a2a]">
            <div className="text-xs text-gray-400 mb-1">Peso</div>
            <div className="text-lg font-bold text-[#10b981]">
              {checkup.weight} kg
            </div>
          </div>
          <div className="bg-[#1a1a1a] p-3 rounded-xl text-center border border-[#2a2a2a]">
            <div className="text-xs text-gray-400 mb-1">Cintura</div>
            <div className="text-lg font-bold text-[#34d399]">
              {checkup.waist} cm
            </div>
          </div>
          <div className="bg-[#1a1a1a] p-3 rounded-xl text-center border border-[#2a2a2a]">
            <div className="text-xs text-gray-400 mb-1">Cuello</div>
            <div className="text-lg font-bold text-[#4ade80]">
              {checkup.neck} cm
            </div>
          </div>
        </div>

        {checkup.notes && (
          <div className="bg-[#1a1a1a] p-4 rounded-xl border border-[#2a2a2a]">
            <div className="text-xs font-medium text-gray-400 mb-2">Notas:</div>
            <div className="text-sm text-gray-300">{checkup.notes}</div>
          </div>
        )}
      </div>
    </div>
  );
}
