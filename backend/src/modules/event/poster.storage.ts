import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { Storage } from "@google-cloud/storage";

/**
 * Stockage des affiches d'événements. En production : bucket Google Cloud Storage privé (`POSTER_BUCKET`), lu et écrit
 * par le compte de service de Cloud Run ; l'API reste seule à servir les affiches. Sans `POSTER_BUCKET` (développement) :
 * dossier local `uploads/posters`.
 */
export interface PosterStorage {
  save(key: string, bytes: Buffer, contentType: string): Promise<void>;
  /** Contenu du fichier, ou null s'il n'existe pas. */
  read(key: string): Promise<Buffer | null>;
  /** Sans erreur si le fichier n'existe déjà plus. */
  remove(key: string): Promise<void>;
}

function gcsStorage(bucketName: string): PosterStorage {
  const bucket = new Storage().bucket(bucketName);
  return {
    save: (key, bytes, contentType) => bucket.file(key).save(bytes, { contentType, resumable: false }),
    async read(key) {
      try {
        const [bytes] = await bucket.file(key).download();
        return bytes;
      } catch (err) {
        if ((err as { code?: number }).code === 404) return null;
        throw err;
      }
    },
    async remove(key) {
      await bucket.file(key).delete({ ignoreNotFound: true });
    },
  };
}

function localStorage(root: string): PosterStorage {
  // La clé est générée par l'API ; on refuse quand même tout chemin qui sortirait du dossier.
  const pathOf = (key: string) => {
    const path = resolve(root, key);
    if (!path.startsWith(resolve(root) + "/")) throw new Error("invalid_key");
    return path;
  };
  return {
    async save(key, bytes) {
      await mkdir(dirname(pathOf(key)), { recursive: true });
      await writeFile(pathOf(key), bytes);
    },
    async read(key) {
      try {
        return await readFile(pathOf(key));
      } catch (err) {
        if ((err as NodeJS.ErrnoException).code === "ENOENT") return null;
        throw err;
      }
    },
    async remove(key) {
      await rm(pathOf(key), { force: true });
    },
  };
}

const bucket = process.env.POSTER_BUCKET;
/** Null en production sans bucket configuré : les envois d'affiche sont refusés plutôt que perdus. */
export const posterStorage: PosterStorage | null = bucket
  ? gcsStorage(bucket)
  : process.env.NODE_ENV === "production"
    ? null
    : localStorage(join(process.cwd(), "uploads", "posters"));
