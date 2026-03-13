import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { DriveService } from "@/lib/google/drive";
import { Workout } from "@/types";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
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
    const existingPhotoUrl = formData.get("existingPhotoUrl") as string;

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    // Find the workout row
    const response = await sheetsService.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A2:J",
    });

    const rows = response.data.values || [];
    const rowIndex = rows.findIndex((row) => row[0] === id);

    if (rowIndex === -1) {
      return NextResponse.json({ error: "Workout not found" }, { status: 404 });
    }

    // Upload new photo if provided
    let photoUrl = existingPhotoUrl;
    if (photo) {
      const driveService = new DriveService(session.accessToken);
      const buffer = await photo.arrayBuffer();
      photoUrl = await driveService.uploadPhoto(
        Buffer.from(buffer),
        `workout_${Date.now()}.jpg`,
        photo.type
      );
    }

    // Update the workout
    const updatedWorkout: Workout = {
      id: id,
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

    await sheetsService.sheets.spreadsheets.values.update({
      spreadsheetId,
      range: `Workouts!A${rowIndex + 2}:J${rowIndex + 2}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [
          [
            updatedWorkout.id,
            updatedWorkout.date,
            updatedWorkout.time,
            updatedWorkout.type,
            updatedWorkout.duration,
            updatedWorkout.intensity,
            updatedWorkout.description,
            updatedWorkout.photoUrl || "",
            updatedWorkout.calories || "",
            updatedWorkout.notes || "",
          ],
        ],
      },
    });

    return NextResponse.json(updatedWorkout);
  } catch (error) {
    console.error("Error updating workout:", error);
    return NextResponse.json(
      { error: "Failed to update workout" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();

  if (!session?.accessToken) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await params;
    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    // Find the workout row
    const response = await sheetsService.sheets.spreadsheets.values.get({
      spreadsheetId,
      range: "Workouts!A2:J",
    });

    const rows = response.data.values || [];
    const rowIndex = rows.findIndex((row) => row[0] === id);

    if (rowIndex === -1) {
      return NextResponse.json({ error: "Workout not found" }, { status: 404 });
    }

    // Delete the row
    const sheetId = await sheetsService.getSheetId(spreadsheetId, "Workouts");
    await sheetsService.sheets.spreadsheets.batchUpdate({
      spreadsheetId,
      requestBody: {
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: "ROWS",
                startIndex: rowIndex + 1,
                endIndex: rowIndex + 2,
              },
            },
          },
        ],
      },
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting workout:", error);
    return NextResponse.json(
      { error: "Failed to delete workout" },
      { status: 500 }
    );
  }
}
