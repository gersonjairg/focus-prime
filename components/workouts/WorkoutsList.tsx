"use client";

import { useEffect, useState, useRef } from "react";
import { Workout } from "@/types";
import WorkoutCard from "./WorkoutCard";

export default function WorkoutsList({
  refresh,
  onEdit,
  startDate,
  endDate,
  onAddWorkout,
}: {
  refresh?: number;
  onEdit: (workout: Workout) => void;
  startDate?: string;
  endDate?: string;
  onAddWorkout?: () => void;
}) {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const fetchingRef = useRef(false);

  useEffect(() => {
    fetchWorkouts();
  }, [refresh, startDate, endDate]);

  const fetchWorkouts = async () => {
    if (fetchingRef.current) return;

    fetchingRef.current = true;
    try {
      let url = "/api/workouts";
      if (startDate && endDate) {
        url += `?startDate=${startDate}&endDate=${endDate}`;
      }

      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setWorkouts(data.reverse()); // Most recent first
      }
    } catch (error) {
      console.error("Error fetching workouts:", error);
    } finally {
      setLoading(false);
      fetchingRef.current = false;
    }
  };

  const handleDelete = (id: string) => {
    setWorkouts(workouts.filter(w => w.id !== id));
  };

  if (loading) {
    return (
      <div className="text-center py-12 text-gray-400">
        Cargando entrenamientos...
      </div>
    );
  }

  if (workouts.length === 0) {
    return (
      <button
        onClick={onAddWorkout}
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
            Añade tu primer entrenamiento del día
          </p>
        </div>
      </button>
    );
  }

  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {workouts.map((workout) => (
        <WorkoutCard
          key={workout.id}
          workout={workout}
          onEdit={onEdit}
          onDelete={handleDelete}
        />
      ))}
    </div>
  );
}
