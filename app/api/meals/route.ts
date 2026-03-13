import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { DriveService } from "@/lib/google/drive";

export async function POST(req: NextRequest) {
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

    console.log('API recibió:', { description, ingredients, date, time, hasPhoto: !!photo, ingredientsCount: ingredients.length });

    // Upload photo to Google Drive if provided
    let photoUrl = "";
    if (photo) {
      const driveService = new DriveService(session.accessToken);
      const photoBuffer = Buffer.from(await photo.arrayBuffer());
      photoUrl = await driveService.uploadPhoto(
        photoBuffer,
        `meal-${Date.now()}.jpg`,
        photo.type
      );
    }

    // Save meal to Google Sheets
    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    const mealId = Date.now().toString();
    await sheetsService.addMeal(spreadsheetId, {
      id: mealId,
      photoUrl,
      description,
      ingredients,
      date,
      time,
    });

    return NextResponse.json({
      success: true,
      photoUrl,
      meal: {
        id: mealId,
        photoUrl,
        description,
        ingredients,
        date,
        time,
      }
    });
  } catch (error) {
    console.error("Error adding meal:", error);
    return NextResponse.json(
      { error: "Failed to add meal" },
      { status: 500 }
    );
  }
}

export async function GET(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const startDate = searchParams.get("startDate"); // YYYY-MM-DD
    const endDate = searchParams.get("endDate"); // YYYY-MM-DD

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();
    let meals = await sheetsService.getMeals(spreadsheetId);

    // Filter by date range if specified
    if (startDate && endDate) {
      const [startYear, startMonth, startDay] = startDate.split('-').map(Number);
      const [endYear, endMonth, endDay] = endDate.split('-').map(Number);
      const start = new Date(startYear, startMonth - 1, startDay);
      const end = new Date(endYear, endMonth - 1, endDay);

      meals = meals.filter(meal => {
        const [year, month, day] = meal.date.split('-').map(Number);
        const mealDate = new Date(year, month - 1, day);
        return mealDate >= start && mealDate <= end;
      });
    }

    return NextResponse.json(meals);
  } catch (error) {
    console.error("Error fetching meals:", error);
    return NextResponse.json(
      { error: "Failed to fetch meals" },
      { status: 500 }
    );
  }
}
