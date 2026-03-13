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

    const { resetType } = await req.json();
    console.log("Reset type requested:", resetType);

    const sheetsService = new SheetsService(session.accessToken);
    const driveService = new DriveService(session.accessToken);

    switch (resetType) {
      case "all_data":
        console.log("Clearing all data from spreadsheet...");
        const spreadsheetId = await sheetsService.getOrCreateSpreadsheet();
        await sheetsService.deleteAllData(spreadsheetId);
        console.log("Data cleared successfully");
        break;

      case "photos":
        console.log("Deleting all photos from Drive...");
        await driveService.deleteAllPhotos();
        console.log("Photos deleted successfully");
        break;

      case "complete":
        console.log("Deleting everything...");
        const sheetId = await sheetsService.getOrCreateSpreadsheet();
        await sheetsService.deleteSpreadsheet(sheetId);
        console.log("Spreadsheet deleted");
        await driveService.deleteFolder();
        console.log("Folder deleted");
        break;

      default:
        return NextResponse.json(
          { error: "Invalid reset type" },
          { status: 400 }
        );
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error("Error resetting data:", error);
    console.error("Error details:", error.message, error.stack);
    return NextResponse.json(
      { error: "Failed to reset data", details: error.message },
      { status: 500 }
    );
  }
}
