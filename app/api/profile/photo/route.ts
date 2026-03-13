import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { R2Service } from "@/lib/cloudflare/r2";

export async function POST(req: NextRequest) {
  try {
    const session = await auth();

    if (!session?.accessToken) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const formData = await req.formData();
    const photo = formData.get("photo") as File;

    if (!photo) {
      return NextResponse.json({ error: "No photo provided" }, { status: 400 });
    }

    // Upload photo to Cloudflare R2
    const r2Service = new R2Service();
    const photoBuffer = Buffer.from(await photo.arrayBuffer());
    const photoUrl = await r2Service.uploadPhoto(
      photoBuffer,
      `profile-${Date.now()}.jpg`,
      photo.type
    );

    return NextResponse.json({ photoUrl });
  } catch (error) {
    console.error("Error uploading profile photo:", error);
    return NextResponse.json(
      { error: "Failed to upload photo" },
      { status: 500 }
    );
  }
}
