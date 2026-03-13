export interface Ingredient {
  name: string;
  amount: number;
  unit: 'g' | 'ml' | 'unit' | 'oz' | 'cup'; // g=gramos, ml=mililitros, unit=unidades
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
