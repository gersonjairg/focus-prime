import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { SheetsService } from "@/lib/google/sheets";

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
