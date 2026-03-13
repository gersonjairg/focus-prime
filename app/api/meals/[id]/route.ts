import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { DriveService } from "@/lib/google/drive";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const photo = formData.get("photo") as File | null;
    const description = formData.get("description") as string;
    const ingredients = JSON.parse(formData.get("ingredients") as string);
    const date = formData.get("date") as string;
    const time = formData.get("time") as string;

    let photoUrl = formData.get("existingPhotoUrl") as string;

    // Si hay nueva foto, subirla
    if (photo) {
      const driveService = new DriveService(session.accessToken);
      const photoBuffer = Buffer.from(await photo.arrayBuffer());
      photoUrl = await driveService.uploadPhoto(
        photoBuffer,
        `meal-${Date.now()}.jpg`,
        photo.type
      );
    }

    // Actualizar en Google Sheets
    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    await sheetsService.updateMeal(spreadsheetId, {
      id,
      photoUrl,
      description,
      ingredients,
      date,
      time,
    });

    return NextResponse.json({ success: true, photoUrl });
  } catch (error) {
    console.error("Error updating meal:", error);
    return NextResponse.json(
      { error: "Failed to update meal" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    await sheetsService.deleteMeal(spreadsheetId, id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting meal:", error);
    return NextResponse.json(
      { error: "Failed to delete meal" },
      { status: 500 }
    );
  }
}
