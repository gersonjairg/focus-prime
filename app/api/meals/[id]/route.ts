import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { R2Service } from "@/lib/cloudflare/r2";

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

    // Si hay nueva foto, subirla a R2
    if (photo) {
      const r2Service = new R2Service();
      const photoBuffer = Buffer.from(await photo.arrayBuffer());

      // Delete old photo if exists
      if (photoUrl) {
        try {
          await r2Service.deletePhoto(photoUrl);
        } catch (error) {
          console.error("Error deleting old photo:", error);
        }
      }

      photoUrl = await r2Service.uploadPhoto(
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

    // Get meal to find photo URL before deleting
    const meals = await sheetsService.getMeals(spreadsheetId);
    const meal = meals.find(m => m.id === id);

    // Delete photo from R2 if exists
    if (meal?.photoUrl) {
      try {
        const r2Service = new R2Service();
        await r2Service.deletePhoto(meal.photoUrl);
      } catch (error) {
        console.error("Error deleting photo from R2:", error);
      }
    }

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
