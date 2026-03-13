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
    const photos = formData.getAll("photos") as File[];
    const date = formData.get("date") as string;
    const weight = parseFloat(formData.get("weight") as string);
    const waist = parseFloat(formData.get("waist") as string);
    const neck = parseFloat(formData.get("neck") as string);
    const notes = formData.get("notes") as string;

    // Upload photos to Google Drive
    const driveService = new DriveService(session.accessToken);
    const photoFiles = await Promise.all(
      photos.map(async (photo, index) => ({
        buffer: Buffer.from(await photo.arrayBuffer()),
        fileName: `checkup-${Date.now()}-${index}.jpg`,
        mimeType: photo.type,
      }))
    );

    const photoUrls = await driveService.uploadMultiplePhotos(photoFiles);

    // Save checkup to Google Sheets
    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    const checkupId = Date.now().toString();
    const checkup = {
      id: checkupId,
      date,
      weight,
      waist,
      neck,
      photos: photoUrls,
      notes,
    };

    await sheetsService.addCheckup(spreadsheetId, checkup);

    return NextResponse.json({
      success: true,
      photoUrls,
      checkup
    });
  } catch (error) {
    console.error("Error adding checkup:", error);
    return NextResponse.json(
      { error: "Failed to add checkup" },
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

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();
    const checkups = await sheetsService.getCheckups(spreadsheetId);

    return NextResponse.json(checkups);
  } catch (error) {
    console.error("Error fetching checkups:", error);
    return NextResponse.json(
      { error: "Failed to fetch checkups" },
      { status: 500 }
    );
  }
}
