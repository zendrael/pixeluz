import { openDB, type DBSchema, type IDBPDatabase } from "idb";
import { deserializeProject, serializeProject, type LoadedProject } from "../io/project-json";

export interface ProjectSummary {
  id: string;
  name: string;
  updatedAt: number;
}

interface ProjectRow {
  id: string;
  name: string;
  updatedAt: number;
  json: string;
}

export type RecoveryView = {
  frameIndex: number;
  layerId: string;
  onionBefore: number;
  onionAfter: number;
  onionCurrentLayerOnly: boolean;
};

interface RecoveryRow {
  updatedAt: number;
  activeIndex: number;
  projects: string[];
  views?: RecoveryView[];
}

interface PixeluzDb extends DBSchema {
  projects: {
    key: string;
    value: ProjectRow;
  };
  recovery: {
    key: string;
    value: RecoveryRow;
  };
}

let databasePromise: Promise<IDBPDatabase<PixeluzDb>> | null = null;

function database(): Promise<IDBPDatabase<PixeluzDb>> {
  if (!databasePromise) {
    databasePromise = openDB<PixeluzDb>("pixeluz", 2, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("projects")) db.createObjectStore("projects", { keyPath: "id" });
        if (!db.objectStoreNames.contains("recovery")) db.createObjectStore("recovery");
      },
    }).catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function saveProject(project: LoadedProject, json = serializeProject(project)): Promise<void> {
  const db = await database();
  await db.put("projects", {
    id: project.sprite.id,
    name: project.sprite.name,
    updatedAt: Date.now(),
    json,
  });
}

export async function listProjects(): Promise<ProjectSummary[]> {
  const db = await database();
  const rows = await db.getAll("projects");
  return rows
    .map((row) => ({ id: row.id, name: row.name, updatedAt: row.updatedAt }))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function loadProject(id: string): Promise<LoadedProject> {
  const db = await database();
  const row = await db.get("projects", id);
  if (!row) throw new Error("Projeto não encontrado");
  return deserializeProject(row.json);
}

export async function deleteProject(id: string): Promise<void> {
  const db = await database();
  await db.delete("projects", id);
}

export async function saveRecovery(
  projects: ReadonlyArray<LoadedProject | string>,
  activeIndex: number,
  views?: RecoveryView[],
): Promise<void> {
  const db = await database();
  const row: RecoveryRow = {
    updatedAt: Date.now(),
    activeIndex,
    projects: projects.map((project) => (typeof project === "string" ? project : serializeProject(project))),
  };
  if (views) row.views = views;
  await db.put("recovery", row, "workspace");
}

export async function loadRecovery(): Promise<{
  projects: LoadedProject[];
  activeIndex: number;
  views?: RecoveryView[];
} | null> {
  const db = await database();
  const row = await db.get("recovery", "workspace");
  if (!row || row.projects.length === 0) return null;
  const loaded: {
    projects: LoadedProject[];
    activeIndex: number;
    views?: RecoveryView[];
  } = {
    activeIndex: Math.max(0, Math.min(row.activeIndex, row.projects.length - 1)),
    projects: row.projects.map((json) => deserializeProject(json)),
  };
  if (row.views) loaded.views = row.views;
  return loaded;
}

/** Closes the cached connection and deletes the database. Only for tests. */
export async function resetDatabaseForTests(): Promise<void> {
  if (databasePromise) {
    const db = await databasePromise.catch(() => null);
    db?.close();
    databasePromise = null;
  }
  await new Promise<void>((resolve, reject) => {
    const request = indexedDB.deleteDatabase("pixeluz");
    request.onsuccess = () => resolve();
    request.onerror = () => reject(request.error ?? new Error("deleteDatabase failed"));
    request.onblocked = () => resolve();
  });
}
