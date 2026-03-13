export interface Ingredient {
  name: string;
  amount: number;
  unit: 'g' | 'ml' | 'unit' | 'oz' | 'cup' | 'scoop'; // g=gramos, ml=mililitros, unit=unidades, scoop=cucharadas medidoras
}

export interface Meal {
  id: string;
  photoUrl?: string;
  description?: string;
  ingredients: Ingredient[];
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
}

export interface ProfileData {
  sex: 'male' | 'female' | 'other';
  workoutsPerWeek: number;
  height: number; // cm
  currentWeight: number; // kg
  goal: 'deficit' | 'maintenance' | 'surplus';
  photoUrl?: string; // Google Drive URL
}

export interface Checkup {
  id: string;
  date: string;
  weight: number;
  waist: number; // cm
  neck: number; // cm
  photos: string[]; // Google Drive URLs
  notes?: string;
}

export interface DayStreak {
  currentStreak: number;
  lastLoggedDate: string;
}

export interface Workout {
  id: string;
  type: 'strength' | 'cardio'; // Entreno de fuerza o cardio
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  duration: number; // minutos
  intensity: 'low' | 'medium' | 'high';
  description: string;
  photoUrl?: string; // Google Drive URL (opcional)
  calories?: number; // Calorías estimadas (opcional)
  notes?: string; // Notas adicionales (opcional)
}
