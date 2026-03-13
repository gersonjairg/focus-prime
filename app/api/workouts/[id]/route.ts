import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { R2Service } from "@/lib/cloudflare/r2";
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

    // Upload new photo to R2 if provided
    let photoUrl = existingPhotoUrl;
    if (photo) {
      const r2Service = new R2Service();
      const buffer = await photo.arrayBuffer();

      // Delete old photo if exists
      if (existingPhotoUrl) {
        try {
          await r2Service.deletePhoto(existingPhotoUrl);
        } catch (error) {
          console.error("Error deleting old photo:", error);
        }
      }

      photoUrl = await r2Service.uploadPhoto(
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

    await sheetsService.updateWorkout(spreadsheetId, updatedWorkout);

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

    // Get workout to find photo URL before deleting
    const workouts = await sheetsService.getWorkouts(spreadsheetId);
    const workout = workouts.find(w => w.id === id);

    // Delete photo from R2 if exists
    if (workout?.photoUrl) {
      try {
        const r2Service = new R2Service();
        await r2Service.deletePhoto(workout.photoUrl);
      } catch (error) {
        console.error("Error deleting photo from R2:", error);
      }
    }

    await sheetsService.deleteWorkout(spreadsheetId, id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting workout:", error);
    return NextResponse.json(
      { error: "Failed to delete workout" },
      { status: 500 }
    );
  }
}
