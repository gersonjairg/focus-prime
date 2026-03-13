"use client";

import { useEffect, useState, useRef } from "react";
import { useSession } from "next-auth/react";
import { ProfileData } from "@/types";
import { compressImage } from "@/lib/utils/imageCompression";
import { useToast } from "@/lib/hooks/useToast";
import { ImageCache } from "@/lib/utils/imageCache";

export default function ProfileForm() {
  const { data: session } = useSession();
  const [profile, setProfile] = useState<ProfileData>({
    sex: "male",
    workoutsPerWeek: 0,
    height: 0,
    currentWeight: 0,
    goal: "maintenance",
  });
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [photoLoaded, setPhotoLoaded] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetType, setResetType] = useState<"all_data" | "photos" | "complete" | null>(null);
  const [resetting, setResetting] = useState(false);
  const hasFetchedRef = useRef(false);
  const { success, error, ToastComponent } = useToast();

  useEffect(() => {
    if (!hasFetchedRef.current) {
      hasFetchedRef.current = true;
      fetchProfile();
    }
  }, []);

  useEffect(() => {
    const loadProfilePhoto = async () => {
      // Intentar cargar desde caché primero
      const cached = await ImageCache.get('profile-photo');

      if (cached && cached.data) {
        setPhotoPreview(cached.data);
        setPhotoLoaded(true);

        // Intentar cargar desde Drive en segundo plano
        if (cached.driveUrl) {
          const img = new Image();
          img.onload = async () => {
            setPhotoPreview(cached.driveUrl!);
            // Eliminar del cache cuando Drive carga
            await ImageCache.remove('profile-photo');
          };
          img.src = cached.driveUrl;
        }
      } else {
        // Set Google profile photo as default if no custom photo
        if (!profile.photoUrl && session?.user?.image) {
          setPhotoPreview(session.user.image);
        } else if (profile.photoUrl) {
          setPhotoPreview(profile.photoUrl);
        }
      }
    };

    loadProfilePhoto();
  }, [profile.photoUrl, session?.user?.image]);

  const fetchProfile = async () => {
    try {
      const res = await fetch("/api/profile");
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setProfile(data);
        }
      }
    } catch (error) {
      console.error("Error fetching profile:", error);
    } finally {
      setLoadingData(false);
    }
  };

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        const compressedFile = await compressImage(file, 800, 0.75);
        setPhotoFile(compressedFile);

        // Convert to base64 instead of blob URL
        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result as string);
          setPhotoLoaded(false); // Reset loaded state for new image
        };
        reader.readAsDataURL(compressedFile);
      } catch (error) {
        console.error('Error comprimiendo imagen:', error);
        setPhotoFile(file);

        const reader = new FileReader();
        reader.onloadend = () => {
          setPhotoPreview(reader.result as string);
          setPhotoLoaded(false);
        };
        reader.readAsDataURL(file);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      let photoUrl = profile.photoUrl;

      // Upload photo if a new one was selected
      if (photoFile) {
        const formData = new FormData();
        formData.append("photo", photoFile);

        const uploadRes = await fetch("/api/profile/photo", {
          method: "POST",
          body: formData,
        });

        if (uploadRes.ok) {
          const { photoUrl: newPhotoUrl } = await uploadRes.json();
          photoUrl = newPhotoUrl;

          // Guardar foto de perfil en caché
          if (photoPreview && photoPreview.startsWith('data:')) {
            await ImageCache.set('profile-photo', photoPreview, photoUrl);
          }
        } else {
          error("Error al subir la foto");
          setLoading(false);
          return;
        }
      }

      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...profile, photoUrl }),
      });

      if (res.ok) {
        success("¡Perfil guardado exitosamente!");
        setProfile({ ...profile, photoUrl });
        setPhotoFile(null);
      } else {
        error("Error al guardar el perfil");
      }
    } catch (err) {
      console.error(err);
      error("Error al guardar el perfil");
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async () => {
    if (!resetType) return;

    setResetting(true);
    try {
      const res = await fetch("/api/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resetType }),
      });

      const data = await res.json();

      if (res.ok) {
        success("¡Datos restablecidos exitosamente!");

        // Limpiar cache de imágenes según el tipo de reset
        if (resetType === "all_data" || resetType === "complete") {
          // Limpiar todo el cache de imágenes
          await ImageCache.clear();
          console.log("Cache de imágenes limpiado");
        } else if (resetType === "photos") {
          // Para reset solo de fotos, también limpiar el cache
          await ImageCache.clear();
          console.log("Cache de imágenes limpiado (solo fotos)");
        }

        setShowResetModal(false);
        setResetType(null);
        // Reload page to reflect changes after showing toast
        setTimeout(() => window.location.reload(), 1500);
      } else {
        console.error("Error details:", data);
        error(`Error al restablecer datos: ${data.details || data.error}`);
      }
    } catch (err) {
      console.error("Reset error:", err);
      error("Error al restablecer datos. Revisa la consola para más detalles.");
    } finally {
      setResetting(false);
    }
  };

  if (loadingData) {
    return <div className="text-center py-8 text-gray-400">Cargando perfil...</div>;
  }

  return (
    <>
      {ToastComponent}
      {/* Reset Modal */}
      {showResetModal && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-[#1a1a1a] rounded-2xl max-w-md w-full p-6 border border-[#2a2a2a]">
            <h3 className="text-xl font-bold text-white mb-4">Restablecer datos</h3>
            <p className="text-gray-400 mb-6">
              Selecciona qué datos deseas eliminar. Esta acción no se puede deshacer.
            </p>

            <div className="space-y-3 mb-6">
              <button
                onClick={() => setResetType("all_data")}
                className={`w-full p-4 rounded-xl border-2 text-left transition-colors ${
                  resetType === "all_data"
                    ? "border-yellow-500 bg-yellow-500/10"
                    : "border-[#2a2a2a] hover:border-[#3a3a3a]"
                }`}
              >
                <div className="font-medium text-white">Limpiar datos (mantener fotos)</div>
                <div className="text-sm text-gray-400">Elimina comidas, checkups y perfil. Las fotos permanecen en Drive.</div>
              </button>

              <button
                onClick={() => setResetType("photos")}
                className={`w-full p-4 rounded-xl border-2 text-left transition-colors ${
                  resetType === "photos"
                    ? "border-orange-500 bg-orange-500/10"
                    : "border-[#2a2a2a] hover:border-[#3a3a3a]"
                }`}
              >
                <div className="font-medium text-white">Eliminar solo fotos</div>
                <div className="text-sm text-gray-400">Elimina todas las fotos de Drive. Los datos permanecen.</div>
              </button>

              <button
                onClick={() => setResetType("complete")}
                className={`w-full p-4 rounded-xl border-2 text-left transition-colors ${
                  resetType === "complete"
                    ? "border-red-500 bg-red-500/10"
                    : "border-[#2a2a2a] hover:border-[#3a3a3a]"
                }`}
              >
                <div className="font-medium text-white">Restablecer todo</div>
                <div className="text-sm text-gray-400">Elimina TODOS los datos y fotos. Empiezas desde cero.</div>
              </button>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => {
                  setShowResetModal(false);
                  setResetType(null);
                }}
                className="flex-1 px-6 py-3 bg-[#232323] text-white rounded-xl font-medium hover:bg-[#2a2a2a] transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleReset}
                disabled={!resetType || resetting}
                className={`flex-1 px-6 py-3 rounded-xl font-medium transition-colors ${
                  resetType === "complete"
                    ? "bg-red-500 hover:bg-red-600 text-white"
                    : resetType === "photos"
                    ? "bg-orange-500 hover:bg-orange-600 text-white"
                    : "bg-yellow-500 hover:bg-yellow-600 text-white"
                } disabled:bg-gray-600 disabled:cursor-not-allowed`}
              >
                {resetting ? "Eliminando..." : "Confirmar"}
              </button>
            </div>
          </div>
        </div>
      )}


    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Foto de perfil - Centrada en mobile, a la izquierda en desktop */}
      <div className="flex flex-col items-center md:items-start md:mb-8">
        <input
          type="file"
          accept="image/*"
          onChange={handlePhotoChange}
          className="hidden"
          id="profile-photo-upload"
        />
        <label
          htmlFor="profile-photo-upload"
          className="cursor-pointer group"
        >
          <div className="relative w-32 h-32">
            {!photoLoaded && photoPreview && (
              <div className="absolute inset-0 bg-[#232323] rounded-full animate-pulse flex items-center justify-center border-4 border-[#2a2a2a]">
                <svg className="w-12 h-12 text-gray-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
            )}
            <img
              src={photoPreview || "/default-avatar.png"}
              alt="Foto de perfil"
              className={`w-32 h-32 rounded-full object-cover border-4 border-[#2a2a2a] group-hover:border-[#10b981] transition-colors ${!photoLoaded && photoPreview ? 'opacity-0' : 'opacity-100'}`}
              onLoad={() => setPhotoLoaded(true)}
            />
            <div className="absolute inset-0 bg-black/50 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
              <svg
                className="w-8 h-8 text-white"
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
            </div>
          </div>
        </label>
        <p className="text-sm text-gray-400 mt-2">
          {photoFile ? "Nueva foto seleccionada" : "Click para cambiar foto"}
        </p>
      </div>

      {/* Grid de 2 columnas en desktop */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">Sexo</label>
          <select
            value={profile.sex}
            onChange={(e) =>
              setProfile({
                ...profile,
                sex: e.target.value as "male" | "female" | "other",
              })
            }
            className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
          >
            <option value="male">Masculino</option>
            <option value="female">Femenino</option>
            <option value="other">Otro</option>
          </select>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">
            Entrenamientos por semana
          </label>
          <input
            type="number"
            min="0"
            max="7"
            value={profile.workoutsPerWeek === 0 ? "" : profile.workoutsPerWeek}
            placeholder="Ej: 3"
            onChange={(e) => {
              const value = e.target.value === "" ? 0 : parseInt(e.target.value);
              if (value <= 7) {
                setProfile({
                  ...profile,
                  workoutsPerWeek: value,
                });
              }
            }}
            onBlur={(e) => {
              const value = parseInt(e.target.value);
              if (value > 7) {
                setProfile({
                  ...profile,
                  workoutsPerWeek: 7,
                });
              } else if (value < 0 || isNaN(value)) {
                setProfile({
                  ...profile,
                  workoutsPerWeek: 0,
                });
              }
            }}
            className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
          />
          <p className="text-xs text-gray-500 mt-1">Máximo 7 días</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">
            Estatura (cm)
          </label>
          <input
            type="number"
            min="100"
            max="250"
            value={profile.height === 0 ? "" : profile.height}
            placeholder="Ej: 170"
            onChange={(e) => {
              const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
              if (value <= 250) {
                setProfile({
                  ...profile,
                  height: value
                });
              }
            }}
            onBlur={(e) => {
              const value = parseFloat(e.target.value);
              if (value > 250) {
                setProfile({ ...profile, height: 250 });
              } else if (value > 0 && value < 100) {
                setProfile({ ...profile, height: 100 });
              } else if (isNaN(value)) {
                setProfile({ ...profile, height: 0 });
              }
            }}
            className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
          />
          <p className="text-xs text-gray-500 mt-1">Entre 100 y 250 cm</p>
        </div>

        <div>
          <label className="block text-sm font-medium mb-2 text-gray-300">
            Peso actual (kg)
          </label>
          <input
            type="number"
            min="30"
            max="300"
            step="0.1"
            value={profile.currentWeight === 0 ? "" : profile.currentWeight}
            placeholder="Ej: 70"
            onChange={(e) => {
              const value = e.target.value === "" ? 0 : parseFloat(e.target.value);
              if (value <= 300) {
                setProfile({
                  ...profile,
                  currentWeight: value,
                });
              }
            }}
            onBlur={(e) => {
              const value = parseFloat(e.target.value);
              if (value > 300) {
                setProfile({ ...profile, currentWeight: 300 });
              } else if (value > 0 && value < 30) {
                setProfile({ ...profile, currentWeight: 30 });
              } else if (isNaN(value)) {
                setProfile({ ...profile, currentWeight: 0 });
              }
            }}
            className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white placeholder:text-gray-600"
          />
          <p className="text-xs text-gray-500 mt-1">Entre 30 y 300 kg</p>
        </div>

        <div className="md:col-span-2">
          <label className="block text-sm font-medium mb-2 text-gray-300">Propósito</label>
          <select
            value={profile.goal}
            onChange={(e) =>
              setProfile({
                ...profile,
                goal: e.target.value as "deficit" | "maintenance" | "surplus",
              })
            }
            className="w-full px-4 py-3 bg-[#232323] border border-[#2a2a2a] rounded-xl focus:ring-2 focus:ring-[#10b981] focus:border-transparent outline-none text-white"
          >
            <option value="deficit">Déficit (perder peso)</option>
            <option value="maintenance">Mantenimiento</option>
            <option value="surplus">Superávit (ganar peso)</option>
          </select>
        </div>
      </div>

      <button
        type="submit"
        disabled={loading}
        className="w-full px-6 py-3 bg-[#10b981] text-white rounded-xl font-medium hover:bg-[#34d399] disabled:bg-gray-600 transition-colors"
      >
        {loading ? "Guardando..." : "Guardar perfil"}
      </button>

      {/* Reset button */}
      <div className="pt-6 border-t border-[#2a2a2a]">
        <button
          type="button"
          onClick={() => setShowResetModal(true)}
          className="w-full px-6 py-3 bg-red-500/20 text-red-500 rounded-xl font-medium hover:bg-red-500/30 transition-colors flex items-center justify-center gap-2"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
            />
          </svg>
          Restablecer datos
        </button>
        <p className="text-xs text-gray-500 text-center mt-2">
          Elimina comidas, checkups, fotos o todo
        </p>
      </div>
    </form>
    </>
  );
}
