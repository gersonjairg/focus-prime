"use client";

import { Meal } from "@/types";
import { useState, useRef } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/lib/hooks/useToast";

interface MealCardProps {
  meal: Meal;
  onEdit: (meal: Meal) => void;
  onDelete: (id: string) => void;
}

export default function MealCard({ meal, onEdit, onDelete }: MealCardProps) {
  const [showMenu, setShowMenu] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [retryCount, setRetryCount] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [menuPosition, setMenuPosition] = useState<{ top: number; right: number } | null>(null);
  const { success, error: showError, ToastComponent } = useToast();
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const handleDelete = async () => {
    setShowConfirm(false);
    setShowMenu(false);
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/meals/${meal.id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        success("Comida eliminada exitosamente");
        onDelete(meal.id);
      } else {
        showError("Error al eliminar la comida");
      }
    } catch (err) {
      console.error(err);
      showError("Error al eliminar la comida");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleImageError = () => {
    // Retry up to 3 times with short delays
    if (retryCount < 3) {
      const delay = 1000; // 1 second

      setTimeout(() => {
        setRetryCount(prev => prev + 1);
        // Force image reload by adding timestamp
        const timestamp = Date.now();
        setImageLoaded(false);
      }, delay);
    } else {
      setImageError(true);
    }
  };

  return (
    <>
      {ToastComponent}
      <ConfirmModal
        isOpen={showConfirm}
        title="Eliminar comida"
        message="¿Estás seguro de que deseas eliminar esta comida? Esta acción no se puede deshacer."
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
                onEdit(meal);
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
      {meal.photoUrl && (
        <div className="relative h-48 bg-[#232323]">
          {!imageLoaded && !imageError && (
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-8 h-8 border-2 border-[#10b981] border-t-transparent rounded-full animate-spin"></div>
            </div>
          )}
          <div className="relative h-full">
            <img
              src={meal.photoUrl}
              alt={meal.description || "Meal"}
              className={`w-full h-full object-cover transition-opacity ${
                imageLoaded ? "opacity-100" : "opacity-0"
              }`}
              onLoad={() => setImageLoaded(true)}
              onError={handleImageError}
            />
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
        {/* Header with icon, date/time and menu */}
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-2xl">
              🍽️
            </span>
            <div>
              <div className="text-xs text-gray-500">
                {format(new Date(meal.date + "T00:00:00"), "d 'de' MMMM", { locale: es })}
              </div>
              <div className="text-sm text-gray-400">
                {(() => {
                  const [hours, minutes] = meal.time.split(':');
                  const hour = parseInt(hours);
                  const period = hour >= 12 ? 'pm' : 'am';
                  const hour12 = hour % 12 || 12;
                  return `${hour12}:${minutes} ${period}`;
                })()}
              </div>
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
        {meal.description && (
          <p className="text-white font-medium mb-3 line-clamp-2">
            {meal.description}
          </p>
        )}

        {/* Ingredients */}
        <div className="space-y-2">
          <div className="text-xs text-gray-500 font-medium mb-1">Ingredientes</div>
          {meal.ingredients.map((ing, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between text-sm"
            >
              <span className="text-gray-300">{ing.name}</span>
              <span className="text-gray-500">
                {ing.amount} {ing.unit}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
    </>
  );
}
