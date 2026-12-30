import type { ProgressRepository } from "./repository";
import { IndexedDbProgressRepository } from "./indexeddb-repository";

export * from "./repository";
export { validateImportedData } from "./indexeddb-repository";

let repository: ProgressRepository | null = null;

/**
 * Single entry point for persistence. Swap this factory for a Supabase
 * implementation later without changing hooks or components.
 */
export function getProgressRepository(): ProgressRepository {
  if (!repository) {
    repository = new IndexedDbProgressRepository();
  }
  return repository;
}
