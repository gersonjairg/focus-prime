"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import { useState, useEffect, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { format, isSameDay } from "date-fns";
import MealModal from "@/components/meals/MealModal";
import MealCard from "@/components/meals/MealCard";
import ProfileForm from "@/components/profile/ProfileForm";
import CheckupModal from "@/components/checkups/CheckupModal";
import CheckupsList from "@/components/checkups/CheckupsList";
import WorkoutModal from "@/components/workouts/WorkoutModal";
import WorkoutsList from "@/components/workouts/WorkoutsList";
import DaySelector from "@/components/DaySelector";
import ExportModal, { ExportOptions } from "@/components/ExportModal";
import { Meal, Checkup, Workout } from "@/types";
import { useAuthFetch } from "@/lib/hooks/useAuthFetch";
import { ImageCache } from "@/lib/utils/imageCache";
import { generateMealsPDF } from "@/lib/utils/pdfGenerator";

function HomeContent() {
  const { data: session, status } = useSession();
  const router = useRouter();
  const searchParams = useSearchParams();
  const hasFetchedRef = useRef(false);
  const authFetch = useAuthFetch();

  const [activeTab, setActiveTab] = useState<"home" | "workouts" | "checkups" | "profile">(() => {
    const tab = searchParams.get("tab");
    return (tab === "checkups" || tab === "profile" || tab === "home" || tab === "workouts") ? tab : "home";
  });
  const [selectedDate, setSelectedDate] = useState(() => {
    const now = new Date();
    console.log('Fecha actual del sistema:', now.toISOString());
    console.log('Año:', now.getFullYear());
    console.log('Mes:', now.getMonth() + 1);
    console.log('Día:', now.getDate());
    return now;
  });
  const [meals, setMeals] = useState<Meal[]>([]);
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [streak, setStreak] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isCheckupModalOpen, setIsCheckupModalOpen] = useState(false);
  const [isWorkoutModalOpen, setIsWorkoutModalOpen] = useState(false);
  const [mealToEdit, setMealToEdit] = useState<Meal | undefined>();
  const [checkupToEdit, setCheckupToEdit] = useState<any | undefined>();
  const [workoutToEdit, setWorkoutToEdit] = useState<Workout | undefined>();
  const [loading, setLoading] = useState(true);
  const [checkupsRefresh, setCheckupsRefresh] = useState(0);
  const [workoutsRefresh, setWorkoutsRefresh] = useState(0);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [exportLoading, setExportLoading] = useState(false);
  const now = new Date();
  const [startOfRange, setStartOfRange] = useState(now);
  const [endOfRange, setEndOfRange] = useState(now);
  const [showSessionExpired, setShowSessionExpired] = useState(false);

  useEffect(() => {
    if (session && !hasFetchedRef.current) {
      // Check if there's a token refresh error
      if (session.error === "RefreshAccessTokenError") {
        console.error("Token refresh failed, signing out...");
        setShowSessionExpired(true);
        return;
      }

      hasFetchedRef.current = true;
      fetchMeals();
      // Limpiar caché de imágenes expiradas al iniciar
      ImageCache.cleanup().catch(err => console.error('Error cleaning cache:', err));
    }
  }, [session]);

  // Monitor session status and errors
  useEffect(() => {
    if (status === "unauthenticated") {
      console.warn("Sesión no autenticada, redirigiendo...");
      router.push("/");
    }

    if (session?.error === "RefreshAccessTokenError") {
      console.error("Token refresh failed, signing out...");
      setShowSessionExpired(true);
    }
  }, [status, session]);

  // Update URL when tab changes
  useEffect(() => {
    const currentTab = searchParams.get("tab");
    if (currentTab !== activeTab) {
      router.push(`/?tab=${activeTab}`, { scroll: false });
    }
  }, [activeTab]);

  const fetchMeals = async (startDate?: Date, endDate?: Date) => {
    try {
      let url = "/api/meals";

      // Si se proporciona rango de fechas, usarlo
      if (startDate && endDate) {
        const formatDate = (date: Date) => {
          const year = date.getFullYear();
          const month = String(date.getMonth() + 1).padStart(2, '0');
          const day = String(date.getDate()).padStart(2, '0');
          return `${year}-${month}-${day}`;
        };

        url = `/api/meals?startDate=${formatDate(startDate)}&endDate=${formatDate(endDate)}`;
      }

      const res = await authFetch(url);
      if (res.ok) {
        const data = await res.json();
        setMeals(data);
        calculateStreak(data); // Calculate streak with fetched data
      } else if (res.status === 401) {
        // Token expired, authFetch will handle redirect
        return;
      }
    } catch (error) {
      console.error("Error fetching meals:", error);
    } finally {
      setLoading(false);
    }
  };

  // Update range when selectedDate changes
  useEffect(() => {
    setStartOfRange(selectedDate);
    setEndOfRange(selectedDate);
  }, [selectedDate]);

  const fetchWorkoutsForRange = async (startDate: Date, endDate: Date) => {
    try {
      const formatDate = (date: Date) => {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      };

      const url = `/api/workouts?startDate=${formatDate(startDate)}&endDate=${formatDate(endDate)}`;
      const res = await authFetch(url);
      if (res.ok) {
        const data = await res.json();
        setWorkouts(data);
      }
    } catch (error) {
      console.error("Error fetching workouts:", error);
    }
  };

  const handleRangeChange = (startDate: Date, endDate: Date) => {
    // Guardar el rango para usar en workouts
    setStartOfRange(startDate);
    setEndOfRange(endDate);

    // Agregar un margen de 7 días antes y después para tener más contexto
    const expandedStart = new Date(startDate);
    expandedStart.setDate(expandedStart.getDate() - 7);

    const expandedEnd = new Date(endDate);
    expandedEnd.setDate(expandedEnd.getDate() + 7);

    fetchMeals(expandedStart, expandedEnd);
    fetchWorkoutsForRange(expandedStart, expandedEnd);
  };

  const calculateStreak = (mealsData: Meal[]) => {
    // Lógica simple de racha: contar días consecutivos con comidas
    const dates = [...new Set(mealsData.map((m) => m.date))].sort().reverse();

    let currentStreak = 0;
    let lastDate = new Date();
    lastDate.setHours(0, 0, 0, 0);

    for (const dateStr of dates) {
      // Parse dateStr as local date (YYYY-MM-DD format)
      const [year, month, day] = dateStr.split('-').map(Number);
      const mealDate = new Date(year, month - 1, day);
      mealDate.setHours(0, 0, 0, 0);

      const diffDays = Math.floor(
        (lastDate.getTime() - mealDate.getTime()) / (1000 * 60 * 60 * 24)
      );

      if (diffDays === 0 || diffDays === 1) {
        currentStreak++;
        lastDate = mealDate;
      } else {
        break;
      }
    }

    setStreak(currentStreak);
  };

  const filteredMeals = meals.filter((meal) => {
    // Parse meal.date as local date (YYYY-MM-DD format)
    const [year, month, day] = meal.date.split('-').map(Number);
    const mealDate = new Date(year, month - 1, day);
    return isSameDay(mealDate, selectedDate);
  });

  const handleMealSuccess = () => {
    fetchMeals();
    setIsModalOpen(false);
    setMealToEdit(undefined);
  };

  const handleEditMeal = (meal: Meal) => {
    setMealToEdit(meal);
    setIsModalOpen(true);
  };

  const handleDeleteMeal = (id: string) => {
    const updatedMeals = meals.filter((m) => m.id !== id);
    setMeals(updatedMeals);
    calculateStreak(updatedMeals);
  };

  const handleCheckupSuccess = () => {
    setCheckupsRefresh(prev => prev + 1);
    setIsCheckupModalOpen(false);
    setCheckupToEdit(undefined);
  };

  const handleEditCheckup = (checkup: any) => {
    setCheckupToEdit(checkup);
    setIsCheckupModalOpen(true);
  };

  const handleWorkoutSuccess = () => {
    setWorkoutsRefresh(prev => prev + 1);
    setIsWorkoutModalOpen(false);
    setWorkoutToEdit(undefined);
  };

  const handleEditWorkout = (workout: Workout) => {
    setWorkoutToEdit(workout);
    setIsWorkoutModalOpen(true);
  };

  const handleExport = async (options: ExportOptions) => {
    setExportLoading(true);
    setIsExportModalOpen(false);

    try {
      // Fetch meals in date range
      let mealsToExport: Meal[] = [];
      if (options.includeMeals) {
        const res = await authFetch(`/api/meals?startDate=${options.startDate}&endDate=${options.endDate}`);
        if (res.ok) {
          mealsToExport = await res.json();
        }
      }

      // Fetch checkups in date range
      let checkupsToExport: Checkup[] = [];
      if (options.includeCheckups) {
        const res = await authFetch("/api/checkups");
        if (res.ok) {
          const allCheckups: Checkup[] = await res.json();
          // Filter checkups by date range
          checkupsToExport = allCheckups.filter(checkup => {
            return checkup.date >= options.startDate && checkup.date <= options.endDate;
          });
        }
      }

      // Fetch workouts in date range
      let workoutsToExport: Workout[] = [];
      if (options.includeWorkouts) {
        const res = await authFetch(`/api/workouts?startDate=${options.startDate}&endDate=${options.endDate}`);
        if (res.ok) {
          workoutsToExport = await res.json();
        }
      }

      // Generate PDF
      await generateMealsPDF(mealsToExport, checkupsToExport, workoutsToExport, options);
    } catch (error) {
      console.error("Error generating PDF:", error);
      alert("Error al generar el PDF. Por favor intenta de nuevo.");
    } finally {
      setExportLoading(false);
    }
  };

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f]">
        <div className="text-xl text-white">Cargando...</div>
      </div>
    );
  }

  if (!session) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0f0f0f] px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <div className="inline-block p-4 bg-[#10b981] rounded-2xl mb-4">
              <svg
                className="w-12 h-12 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <h1 className="text-4xl font-bold text-white mb-2">Prime Meals</h1>
            <p className="text-gray-400">
              Registra tus comidas y monitorea tu progreso
            </p>
          </div>

          <button
            onClick={() => signIn("google")}
            className="w-full bg-white text-black px-6 py-4 rounded-xl font-semibold hover:bg-gray-100 transition-colors flex items-center justify-center gap-3 shadow-lg"
          >
            <svg className="w-6 h-6" viewBox="0 0 24 24">
              <path
                fill="#4285F4"
                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
              />
              <path
                fill="#34A853"
                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
              />
              <path
                fill="#FBBC05"
                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
              />
              <path
                fill="#EA4335"
                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
              />
            </svg>
            Continuar con Google
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0f0f] md:flex md:h-screen md:overflow-hidden">
      {/* Sidebar Navigation - Desktop Only */}
      <aside className="hidden md:flex md:flex-col md:w-64 md:border-r md:border-[#2a2a2a] md:bg-[#1a1a1a] md:h-screen md:sticky md:top-0">
        <div className="p-6">
          <div className="flex items-center gap-3 mb-8">
            <div className="w-10 h-10 bg-[#10b981] rounded-xl flex items-center justify-center">
              <svg
                className="w-6 h-6 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                />
              </svg>
            </div>
            <h1 className="text-xl font-bold text-white">Prime Meals</h1>
          </div>

          <nav className="space-y-2">
            <button
              onClick={() => setActiveTab("home")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                activeTab === "home"
                  ? "bg-[#10b981] text-white"
                  : "text-gray-400 hover:text-white hover:bg-[#232323]"
              }`}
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
                  d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
                />
              </svg>
              <span className="font-medium">Inicio</span>
            </button>

            <button
              onClick={() => setActiveTab("workouts")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                activeTab === "workouts"
                  ? "bg-[#10b981] text-white"
                  : "text-gray-400 hover:text-white hover:bg-[#232323]"
              }`}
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
                  d="M13 10V3L4 14h7v7l9-11h-7z"
                />
              </svg>
              <span className="font-medium">Entrenamientos</span>
            </button>

            <button
              onClick={() => setActiveTab("checkups")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                activeTab === "checkups"
                  ? "bg-[#10b981] text-white"
                  : "text-gray-400 hover:text-white hover:bg-[#232323]"
              }`}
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
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
              <span className="font-medium">Checkeos</span>
            </button>

            <button
              onClick={() => setActiveTab("profile")}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                activeTab === "profile"
                  ? "bg-[#10b981] text-white"
                  : "text-gray-400 hover:text-white hover:bg-[#232323]"
              }`}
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
                  d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
                />
              </svg>
              <span className="font-medium">Perfil</span>
            </button>
          </nav>
        </div>

        <div className="mt-auto p-6 space-y-4">
          {/* Contador de racha */}
          <div className="bg-[#232323] rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-400">Racha actual</span>
              <span className="text-2xl">🔥</span>
            </div>
            <div className="text-2xl font-bold text-white mb-2">{streak} días</div>
            <button
              onClick={() => setIsExportModalOpen(true)}
              disabled={exportLoading}
              className="text-xs text-[#10b981] underline hover:text-[#34d399] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {exportLoading ? "Generando..." : "Exportar PDF"}
            </button>
          </div>

          <button
            onClick={() => signOut()}
            className="w-full px-4 py-3 bg-[#232323] text-white rounded-xl hover:bg-[#2a2a2a] transition-colors font-medium"
          >
            Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 md:flex md:flex-col pb-20 md:pb-0 md:h-screen md:overflow-y-auto">
        {/* Header - Mobile Only */}
        <header className="md:hidden bg-[#1a1a1a] border-b border-[#2a2a2a] px-4 py-4 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-[#10b981] rounded-xl flex items-center justify-center">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
                  />
                </svg>
              </div>
              <h1 className="text-xl font-bold text-white">Prime Meals</h1>
            </div>

            <div className="flex items-center gap-4">
              {/* Contador de racha con exportar */}
              <div className="flex flex-col items-center gap-1">
                <div className="flex items-center gap-2 bg-[#232323] px-3 py-2 rounded-xl">
                  <span className="text-2xl">🔥</span>
                  <span className="text-white font-bold">{streak}</span>
                </div>
                <button
                  onClick={() => setIsExportModalOpen(true)}
                  disabled={exportLoading}
                  className="text-xs text-[#10b981] underline hover:text-[#34d399] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {exportLoading ? "Generando..." : "Exportar PDF"}
                </button>
              </div>
            </div>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 w-full md:p-6">
        {activeTab === "home" && (
          <div className="space-y-6">
            {/* Selector de días */}
            <div className="md:pt-0 pt-6">
              <DaySelector
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onRangeChange={handleRangeChange}
                mealsData={meals}
                workoutsData={workouts}
              />
            </div>

            {/* Lista de comidas o placeholder */}
            <div className="px-4 md:px-0">
              {loading ? (
                <div className="text-center py-12 text-gray-400">
                  Cargando comidas...
                </div>
              ) : filteredMeals.length === 0 ? (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="w-full bg-[#1a1a1a] border-2 border-dashed border-[#2a2a2a] rounded-2xl py-12 md:py-20 hover:border-[#10b981] transition-colors group"
                >
                  <div className="flex flex-col items-center gap-3">
                    <div className="w-16 h-16 bg-[#232323] rounded-full flex items-center justify-center group-hover:bg-[#10b981] transition-colors">
                      <svg
                        className="w-8 h-8 text-gray-400 group-hover:text-white"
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
                    </div>
                    <p className="text-gray-400 font-medium">
                      {filteredMeals.length === 0 ? "Añade tu primera comida del día" : "Toca para añadir una comida"}
                    </p>
                  </div>
                </button>
              ) : (
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                  {filteredMeals.map((meal) => (
                    <MealCard
                      key={meal.id}
                      meal={meal}
                      onEdit={handleEditMeal}
                      onDelete={handleDeleteMeal}
                    />
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "workouts" && (
          <div className="space-y-6">
            {/* Selector de días */}
            <div className="md:pt-0 pt-6">
              <DaySelector
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onRangeChange={handleRangeChange}
                mealsData={meals}
                workoutsData={workouts}
              />
            </div>

            {/* Lista de entrenamientos o placeholder */}
            <div className="px-4 md:px-0">
              <WorkoutsList
                refresh={workoutsRefresh}
                onEdit={handleEditWorkout}
                onAddWorkout={() => setIsWorkoutModalOpen(true)}
                startDate={format(startOfRange, "yyyy-MM-dd")}
                endDate={format(endOfRange, "yyyy-MM-dd")}
              />
            </div>
          </div>
        )}

        {activeTab === "checkups" && (
          <div className="p-4 md:p-0 space-y-6">
            {/* Botón para agregar checkeo */}
            <button
              onClick={() => setIsCheckupModalOpen(true)}
              className="w-full bg-[#1a1a1a] border-2 border-dashed border-[#2a2a2a] rounded-2xl py-8 md:py-12 hover:border-[#10b981] transition-colors group"
            >
              <div className="flex flex-col items-center gap-3">
                <div className="w-14 h-14 bg-[#232323] rounded-full flex items-center justify-center group-hover:bg-[#10b981] transition-colors">
                  <svg
                    className="w-7 h-7 text-gray-400 group-hover:text-white"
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
                </div>
                <p className="text-gray-400 font-medium">
                  Registrar nuevo checkeo
                </p>
              </div>
            </button>

            {/* Lista de checkeos */}
            <div>
              <h2 className="text-lg font-semibold mb-4 text-white">
                Historial
              </h2>
              <CheckupsList refresh={checkupsRefresh} onEdit={handleEditCheckup} />
            </div>
          </div>
        )}

        {activeTab === "profile" && (
          <div className="p-4 md:p-0">
            <div className="bg-[#1a1a1a] rounded-2xl p-6 border border-[#2a2a2a]">
              <h2 className="text-xl font-semibold mb-4 text-white">
                Datos personales
              </h2>
              <ProfileForm />
            </div>

            {/* Botón de cerrar sesión (móvil) */}
            <div className="mt-6 md:hidden">
              <button
                onClick={() => signOut()}
                className="w-full px-6 py-3 bg-red-500/20 text-red-500 rounded-xl hover:bg-red-500/30 transition-colors font-medium"
              >
                Cerrar sesión
              </button>
            </div>
          </div>
        )}
        </main>

        {/* Bottom Navigation - Mobile */}
        <nav className="fixed bottom-0 left-0 right-0 bg-[#1a1a1a] border-t border-[#2a2a2a] md:hidden">
        <div className="grid grid-cols-5 h-16">
          <button
            onClick={() => setActiveTab("home")}
            className={`flex flex-col items-center justify-center gap-1 ${
              activeTab === "home" ? "text-[#10b981]" : "text-gray-500"
            }`}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"
              />
            </svg>
            <span className="text-xs font-medium">Inicio</span>
          </button>

          <button
            onClick={() => setActiveTab("workouts")}
            className={`flex flex-col items-center justify-center gap-1 ${
              activeTab === "workouts" ? "text-[#10b981]" : "text-gray-500"
            }`}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 10V3L4 14h7v7l9-11h-7z"
              />
            </svg>
            <span className="text-xs font-medium">Entrenos</span>
          </button>

          <button
            onClick={() => setActiveTab("checkups")}
            className={`flex flex-col items-center justify-center gap-1 ${
              activeTab === "checkups" ? "text-[#10b981]" : "text-gray-500"
            }`}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
              />
            </svg>
            <span className="text-xs font-medium">Checkeos</span>
          </button>

          <button
            onClick={() => setActiveTab("profile")}
            className={`flex flex-col items-center justify-center gap-1 ${
              activeTab === "profile" ? "text-[#10b981]" : "text-gray-500"
            }`}
          >
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
              />
            </svg>
            <span className="text-xs font-medium">Perfil</span>
          </button>

          <button
            onClick={() => {
              if (activeTab === "home") {
                setMealToEdit(undefined);
                setIsModalOpen(true);
              } else if (activeTab === "workouts") {
                setWorkoutToEdit(undefined);
                setIsWorkoutModalOpen(true);
              } else if (activeTab === "checkups") {
                setIsCheckupModalOpen(true);
              }
            }}
            disabled={activeTab === "profile"}
            className={`flex flex-col items-center justify-center gap-1 ${
              activeTab === "profile"
                ? "text-gray-700 cursor-not-allowed"
                : "text-[#10b981]"
            }`}
          >
            <div
              className={`w-12 h-12 -mt-6 rounded-full flex items-center justify-center shadow-lg transition-colors ${
                activeTab === "profile"
                  ? "bg-gray-700"
                  : "bg-[#10b981]"
              }`}
            >
              <svg
                className="w-6 h-6 text-white"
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
            </div>
          </button>
        </div>
      </nav>
      </div>

      {/* Modals */}
      <MealModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setMealToEdit(undefined);
        }}
        onSuccess={handleMealSuccess}
        selectedDate={selectedDate}
        mealToEdit={mealToEdit}
      />

      <WorkoutModal
        isOpen={isWorkoutModalOpen}
        onClose={() => {
          setIsWorkoutModalOpen(false);
          setWorkoutToEdit(undefined);
        }}
        onSuccess={handleWorkoutSuccess}
        selectedDate={selectedDate}
        workoutToEdit={workoutToEdit}
      />

      <CheckupModal
        isOpen={isCheckupModalOpen}
        onClose={() => {
          setIsCheckupModalOpen(false);
          setCheckupToEdit(undefined);
        }}
        onSuccess={handleCheckupSuccess}
        checkupToEdit={checkupToEdit}
      />

      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        onExport={handleExport}
      />

      {/* Session Expired Modal */}
      {showSessionExpired && (
        <div className="fixed inset-0 bg-black/80 z-[60] flex items-end md:items-center justify-center p-0 md:p-4">
          <div className="bg-[#1a1a1a] w-full md:max-w-md md:rounded-2xl rounded-t-2xl p-6 border border-[#2a2a2a] animate-slideUp">
            {/* Icon */}
            <div className="flex justify-center mb-4">
              <svg className="w-12 h-12 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>

            {/* Title */}
            <h3 className="text-xl font-bold text-white text-center mb-2">
              Sesión Expirada
            </h3>

            {/* Message */}
            <p className="text-gray-400 text-center mb-6">
              Tu sesión ha expirado. Por favor, inicia sesión nuevamente para continuar.
            </p>

            {/* Button */}
            <button
              onClick={() => {
                setShowSessionExpired(false);
                signOut({ callbackUrl: "/" });
              }}
              className="w-full px-6 py-3 bg-[#10b981] hover:bg-[#059669] text-white rounded-xl font-medium transition-colors"
            >
              Entendido
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function Home() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#0a0a0a] flex items-center justify-center"><div className="text-white">Cargando...</div></div>}>
      <HomeContent />
    </Suspense>
  );
}
