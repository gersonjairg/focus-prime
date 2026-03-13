import { google } from "googleapis";
import { Readable } from "stream";

export class DriveService {
  private drive;
  private auth;
  private mainFolderId: string | null = null;
  private photosFolderId: string | null = null;

  constructor(accessToken: string) {
    this.auth = new google.auth.OAuth2();
    this.auth.setCredentials({ access_token: accessToken });
    this.drive = google.drive({ version: "v3", auth: this.auth });
  }

  // Get or create the main PrimeMeals folder
  async getOrCreateMainFolder(): Promise<string> {
    if (this.mainFolderId) return this.mainFolderId;

    const folderName = "PrimeMeals";

    // Search for existing main folder
    const response = await this.drive.files.list({
      q: `name='${folderName}' and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (response.data.files && response.data.files.length > 0) {
      this.mainFolderId = response.data.files[0].id!;
      return this.mainFolderId;
    }

    // Create new main folder
    const folder = await this.drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
      },
      fields: "id",
    });

    this.mainFolderId = folder.data.id!;
    return this.mainFolderId;
  }

  // Get or create the Photos subfolder inside PrimeMeals
  async getOrCreateFolder(): Promise<string> {
    if (this.photosFolderId) return this.photosFolderId;

    const mainFolderId = await this.getOrCreateMainFolder();
    const folderName = "Photos";

    // Search for existing Photos subfolder
    const response = await this.drive.files.list({
      q: `name='${folderName}' and '${mainFolderId}' in parents and mimeType='application/vnd.google-apps.folder' and trashed=false`,
      fields: "files(id, name)",
      spaces: "drive",
    });

    if (response.data.files && response.data.files.length > 0) {
      this.photosFolderId = response.data.files[0].id!;
      return this.photosFolderId;
    }

    // Create new Photos subfolder inside PrimeMeals
    const folder = await this.drive.files.create({
      requestBody: {
        name: folderName,
        mimeType: "application/vnd.google-apps.folder",
        parents: [mainFolderId],
      },
      fields: "id",
    });

    this.photosFolderId = folder.data.id!;
    return this.photosFolderId;
  }

  async uploadPhoto(
    file: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    const folderId = await this.getOrCreateFolder();

    const fileMetadata = {
      name: fileName,
      parents: [folderId],
    };

    const media = {
      mimeType,
      body: Readable.from(file),
    };

    const uploadedFile = await this.drive.files.create({
      requestBody: fileMetadata,
      media: media,
      fields: "id, webViewLink, webContentLink",
    });

    const fileId = uploadedFile.data.id!;

    // Make file publicly viewable
    await this.drive.permissions.create({
      fileId: fileId,
      requestBody: {
        role: "reader",
        type: "anyone",
      },
    });

    // Wait for Google Drive to process the file
    // Increased delay to ensure file is fully processed
    await new Promise(resolve => setTimeout(resolve, 3000));

    // Return the correct URL format that Google Drive uses
    // This format is more reliable and loads faster
    return `https://drive.usercontent.google.com/download?id=${fileId}&export=view&authuser=0`;
  }

  async uploadMultiplePhotos(
    files: { buffer: Buffer; fileName: string; mimeType: string }[]
  ): Promise<string[]> {
    const uploadPromises = files.map((file) =>
      this.uploadPhoto(file.buffer, file.fileName, file.mimeType)
    );

    return Promise.all(uploadPromises);
  }

  async deleteFolder(): Promise<void> {
    try {
      const folderId = await this.getOrCreateFolder();

      // Delete the folder (this will delete all files inside)
      await this.drive.files.delete({
        fileId: folderId,
      });

      this.photosFolderId = null;
      this.mainFolderId = null;
    } catch (error) {
      console.error("Error deleting folder:", error);
      throw error;
    }
  }

  async deleteAllPhotos(): Promise<void> {
    try {
      const folderId = await this.getOrCreateFolder();

      // List all files in the folder
      const filesResponse = await this.drive.files.list({
        q: `'${folderId}' in parents and trashed=false`,
        fields: "files(id)",
      });

      if (filesResponse.data.files && filesResponse.data.files.length > 0) {
        // Delete all files
        const deletePromises = filesResponse.data.files.map((file) =>
          this.drive.files.delete({ fileId: file.id! })
        );
        await Promise.all(deletePromises);
      }

      console.log(`Deleted ${filesResponse.data.files?.length || 0} photos`);
    } catch (error) {
      console.error("Error deleting photos:", error);
      throw error;
    }
  }
}
