import { S3Client, PutObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";

export class R2Service {
  private s3Client: S3Client;
  private bucketName: string;
  private publicUrl: string;

  constructor() {
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
    const accessKeyId = process.env.CLOUDFLARE_R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.CLOUDFLARE_R2_SECRET_ACCESS_KEY;
    const bucketName = process.env.CLOUDFLARE_R2_BUCKET_NAME;
    const publicUrl = process.env.CLOUDFLARE_R2_PUBLIC_URL;

    if (!accountId || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
      throw new Error("Missing Cloudflare R2 configuration");
    }

    this.bucketName = bucketName;
    this.publicUrl = publicUrl;

    this.s3Client = new S3Client({
      region: "auto",
      endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  async uploadPhoto(
    file: Buffer,
    fileName: string,
    mimeType: string
  ): Promise<string> {
    const key = `photos/${Date.now()}-${fileName}`;

    await this.s3Client.send(
      new PutObjectCommand({
        Bucket: this.bucketName,
        Key: key,
        Body: file,
        ContentType: mimeType,
      })
    );

    return `${this.publicUrl}/${key}`;
  }

  async uploadMultiplePhotos(
    files: { buffer: Buffer; fileName: string; mimeType: string }[]
  ): Promise<string[]> {
    const uploadPromises = files.map((file) =>
      this.uploadPhoto(file.buffer, file.fileName, file.mimeType)
    );

    return Promise.all(uploadPromises);
  }

  async deletePhoto(url: string): Promise<void> {
    try {
      // Extract key from URL
      const key = url.replace(`${this.publicUrl}/`, "");

      await this.s3Client.send(
        new DeleteObjectCommand({
          Bucket: this.bucketName,
          Key: key,
        })
      );
    } catch (error) {
      console.error("Error deleting photo from R2:", error);
      throw error;
    }
  }

  async deleteMultiplePhotos(urls: string[]): Promise<void> {
    const deletePromises = urls.map((url) => this.deletePhoto(url));
    await Promise.all(deletePromises);
  }
}
