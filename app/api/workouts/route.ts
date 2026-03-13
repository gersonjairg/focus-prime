import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { DriveService } from "@/lib/google/drive";
import { Workout } from "@/types";

export async function GET(req: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    // Get or create Workouts sheet
    await sheetsService.getOrCreateSheet(spreadsheetId, "Workouts");

    // Fetch workouts data
    const response = await sheetsService.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A2:J",
    });

    const rows = response.data.values || [];
    const workouts: Workout[] = rows.map((row) => ({
      id: row[0],
      date: row[1],
      time: row[2],
      type: row[3] as 'strength' | 'cardio',
      duration: parseInt(row[4]) || 0,
      intensity: row[5] as 'low' | 'medium' | 'high',
      description: row[6] || "",
      photoUrl: row[7] || undefined,
      calories: row[8] ? parseInt(row[8]) : undefined,
      notes: row[9] || undefined,
    }));

    // Filter by date range if provided
    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    let filteredWorkouts = workouts;
    if (startDate && endDate) {
      filteredWorkouts = workouts.filter(
        (workout) => workout.date >= startDate && workout.date <= endDate
      );
    }

    return NextResponse.json(filteredWorkouts);
  } catch (error) {
    console.error("Error fetching workouts:", error);
    return NextResponse.json(
      { error: "Failed to fetch workouts" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const photo = formData.get("photo") as File | null;
    const type = formData.get("type") as string;
    const duration = formData.get("duration") as string;
    const intensity = formData.get("intensity") as string;
    const description = formData.get("description") as string;
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;
    const calories = formData.get("calories") as string;
    const notes = formData.get("notes") as string;

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    // Ensure Workouts sheet exists
    await sheetsService.getOrCreateSheet(spreadsheetId, "Workouts");

    // Upload photo if provided
    let photoUrl = "";
    if (photo) {
      const driveService = new DriveService(session.accessToken);
      const buffer = await photo.arrayBuffer();
      photoUrl = await driveService.uploadPhoto(
        Buffer.from(buffer),
        `workout_${Date.now()}.jpg`,
        photo.type
      );
    }

    // Create workout object
    const workout: Workout = {
      id: Date.now().toString(),
      date,
      time,
      type: type as 'strength' | 'cardio',
      duration: parseInt(duration),
      intensity: intensity as 'low' | 'medium' | 'high',
      description,
      photoUrl: photoUrl || undefined,
      calories: calories ? parseInt(calories) : undefined,
      notes: notes || undefined,
    };

    // Append to sheet
    await sheetsService.sheets.spreadsheets.values.append({
      spreadsheetId,
      range: "Workouts!A:J",
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            workout.id,
            workout.date,
            workout.time,
            workout.type,
            workout.duration,
            workout.intensity,
            workout.description,
            workout.photoUrl || "",
            workout.calories || "",
            workout.notes || "",
          ],
        ],
      },
    });

    return NextResponse.json(workout);
  } catch (error) {
    console.error("Error creating workout:", error);
    return NextResponse.json(
      { error: "Failed to create workout" },
      { status: 500 }
    );
  }
}
