// Cache local de imágenes usando IndexedDB para mostrar previews mientras Google Drive procesa
import { openDB, deleteDB, IDBPDatabase } from 'idb';

const DB_NAME = 'prime-meals-images-db';
const STORE_NAME = 'images';
const DB_VERSION = 1;
const CACHE_EXPIRY = 24 * 60 * 60 * 1000; // 24 horas

export interface CachedImage {
  id: string;
  data: string; // base64 data URL
  driveUrl?: string;
  timestamp: number;
}

/**
 * Abre (o crea si no existe) la base de datos IndexedDB
 */
async function openImageDB(): Promise<IDBPDatabase> {
  return openDB(DB_NAME, DB_VERSION, {
    upgrade(db) {
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    },
  });
}

export class ImageCache {
  /**
   * Guarda una imagen en IndexedDB
   */
  static async set(id: string, dataUrl: string, driveUrl?: string): Promise<void> {
    try {
      const db = await openImageDB();
      await db.put(STORE_NAME, {
        id,
        data: dataUrl,
        driveUrl,
        timestamp: Date.now()
      } as CachedImage);
    } catch (error) {
      console.error('Error saving to image cache:', error);
    }
  }

  /**
   * Obtiene una imagen desde IndexedDB por ID
   */
  static async get(id: string): Promise<CachedImage | null> {
    try {
      const db = await openImageDB();
      const result = await db.get(STORE_NAME, id);

      if (!result) return null;

      // Verificar si expiró
      if (Date.now() - result.timestamp > CACHE_EXPIRY) {
        await this.remove(id);
        return null;
      }

      return result;
    } catch (error) {
      console.error('Error reading from image cache:', error);
      return null;
    }
  }

  /**
   * Actualiza solo la URL de Drive cuando la imagen se carga exitosamente
   */
  static async updateDriveUrl(id: string, driveUrl: string): Promise<void> {
    try {
      const cached = await this.get(id);
      if (cached) {
        cached.driveUrl = driveUrl;
        const db = await openImageDB();
        await db.put(STORE_NAME, cached);
      }
    } catch (error) {
      console.error('Error updating drive URL:', error);
    }
  }

  /**
   * Elimina una imagen específica por ID
   */
  static async remove(id: string): Promise<void> {
    try {
      const db = await openImageDB();
      await db.delete(STORE_NAME, id);
    } catch (error) {
      console.error('Error removing from cache:', error);
    }
  }

  /**
   * Obtiene todas las imágenes del cache
   */
  static async getAll(): Promise<CachedImage[]> {
    try {
      const db = await openImageDB();
      return await db.getAll(STORE_NAME);
    } catch (error) {
      console.error('Error reading all from cache:', error);
      return [];
    }
  }

  /**
   * Limpia toda la store de imágenes
   */
  static async clear(): Promise<void> {
    try {
      const db = await openImageDB();
      const tx = db.transaction(STORE_NAME, 'readwrite');
      await tx.objectStore(STORE_NAME).clear();
      await tx.done;
    } catch (error) {
      console.error('Error clearing cache:', error);
    }
  }

  /**
   * Limpia imágenes expiradas (más de 24h) o que ya tienen driveUrl exitosa
   */
  static async cleanup(): Promise<void> {
    try {
      const db = await openImageDB();
      const all = await db.getAll(STORE_NAME);
      const now = Date.now();

      for (const item of all) {
        // Eliminar si expiró (>24h)
        if (now - item.timestamp > CACHE_EXPIRY) {
          await db.delete(STORE_NAME, item.id);
          console.log(`Eliminada imagen expirada del cache: ${item.id}`);
        }
      }
    } catch (error) {
      console.error('Error during cache cleanup:', error);
    }
  }

  /**
   * Elimina la imagen del cache cuando Drive carga exitosamente
   * (ya no necesitamos la copia local)
   */
  static async removeDriveLoaded(id: string): Promise<void> {
    try {
      await this.remove(id);
      console.log(`Imagen cargada desde Drive, cache local eliminado: ${id}`);
    } catch (error) {
      console.error('Error removing cached image after Drive load:', error);
    }
  }

  /**
   * Elimina completamente la base de datos
   */
  static async deleteDatabase(): Promise<void> {
    try {
      await deleteDB(DB_NAME);
    } catch (error) {
      console.error('Error deleting database:', error);
    }
  }
}
