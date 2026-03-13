"use client";

import { useEffect, useState } from "react";
import { Meal } from "@/types";

export default function MealsList({ refresh }: { refresh?: number }) {
  const [meals, setMeals] = useState<Meal[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMeals();
  }, [refresh]);

  const fetchMeals = async () => {
    try {
      const res = await fetch("/api/meals");
      if (res.ok) {
        const data = await res.json();
        setMeals(data.reverse()); // Most recent first
      }
    } catch (error) {
      console.error("Error fetching meals:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="text-center py-8">Cargando comidas...</div>;
  }

  if (meals.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No hay comidas registradas aún
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {meals.map((meal) => (
        <div
          key={meal.id}
          className="bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition-shadow"
        >
          <img
            src={meal.photoUrl}
            alt="Meal"
            className="w-full h-48 object-cover"
          />
          <div className="p-4">
            <div className="text-sm text-gray-500 mb-2">
              {meal.date} • {meal.time}
            </div>
            {meal.description && (
              <p className="text-gray-700 mb-3">{meal.description}</p>
            )}
            <div className="space-y-1">
              <div className="text-sm font-medium text-gray-700">
                Ingredientes:
              </div>
              {meal.ingredients.map((ing, idx) => (
                <div key={idx} className="text-sm text-gray-600">
                  • {ing.name}: {ing.amount}{ing.unit}
                </div>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
