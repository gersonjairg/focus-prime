import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";
import { DriveService } from "@/lib/google/drive";
import { Checkup } from "@/types";

export async function PUT(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const formData = await req.formData();

    const date = formData.get("date") as string;
    const weight = formData.get("weight") as string;
    const waist = formData.get("waist") as string;
    const neck = formData.get("neck") as string;
    const notes = formData.get("notes") as string;
    const existingPhotos = formData.get("existingPhotos") as string;
    const newPhotos = formData.getAll("photos") as File[];

    console.log('PUT /api/checkups - existingPhotos:', existingPhotos);
    console.log('PUT /api/checkups - newPhotos count:', newPhotos.length);
    console.log('PUT /api/checkups - newPhotos:', newPhotos.map(p => ({ name: p.name, size: p.size, type: p.type })));

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    // Procesar fotos existentes
    let photoUrls: string[] = [];
    if (existingPhotos) {
      photoUrls = JSON.parse(existingPhotos);
      console.log('Existing photo URLs:', photoUrls);
    }

    // Subir nuevas fotos si las hay
    if (newPhotos.length > 0) {
      const driveService = new DriveService(session.accessToken);

      for (const photo of newPhotos) {
        const buffer = await photo.arrayBuffer();
        const photoUrl = await driveService.uploadPhoto(
          Buffer.from(buffer),
          `checkup_${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`,
          photo.type
        );
        console.log('Nueva foto subida:', photoUrl);
        photoUrls.push(photoUrl);
      }
    }

    console.log('Total photoUrls después de procesar:', photoUrls);

    // Actualizar el checkup
    const updatedCheckup: Checkup = {
      id,
      date,
      weight: parseFloat(weight),
      waist: parseFloat(waist),
      neck: parseFloat(neck),
      photos: photoUrls,
      notes: notes || "",
    };

    await sheetsService.updateCheckup(spreadsheetId, updatedCheckup);

    return NextResponse.json({ checkup: updatedCheckup });
  } catch (error) {
    console.error("Error updating checkup:", error);
    return NextResponse.json(
      { error: "Failed to update checkup" },
      { status: 500 }
    );
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;

    const sheetsService = new SheetsService(session.accessToken);
    const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();

    await sheetsService.deleteCheckup(spreadsheetId, id);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error deleting checkup:", error);
    return NextResponse.json(
      { error: "Failed to delete checkup" },
      { status: 500 }
    );
  }
}
