/**
 * EmbeddingCache — bounded LRU in-memory cache with optional disk persistence.
 *
 * Storage strategy:
 *   - Primary: in-memory Map (LRU, bounded at `maxEntries`)
 *   - Secondary: JSON file on disk, loaded at first `loadFromDisk()` call
 *     and flushed via `saveToDisk()` after each new cache MISS fill.
 *
 * Key format: "<modelIdentifier>::<normalizedText>"
 * Normalization: lowercase + collapse whitespace
 *
 * Mobile safety:
 *   - Hard cap of 200 entries (~600 kB at 768-dim float32)
 *   - Persisted cache is loaded lazily — never blocks startup
 *   - Disk writes are fire-and-forget (non-blocking)
 *   - Cache is invalidated (memory + disk) when the model path changes
 */
import * as FS from '@dr.pogodin/react-native-fs';
import { getEmbeddingsDir } from '../utils/filePaths';

/** Serialized shape stored on disk. */
interface CacheDiskEntry {
  key: string;
  values: number[];
}

export class EmbeddingCache {
  private store = new Map<string, number[]>();
  private diskPath: string;
  private diskLoaded = false;

  /**
   * @param maxEntries Hard upper bound on in-memory entries.
   */
  constructor(private maxEntries = 200) {
    this.diskPath = `${getEmbeddingsDir()}/embedding-cache.json`;
  }

  // --------------------------------------------------------------------------
  // Key building
  // --------------------------------------------------------------------------

  buildKey(model: string, text: string): string {
    const normalized = text.toLowerCase().replace(/\s+/g, ' ').trim();
    return `${model}::${normalized}`;
  }

  // --------------------------------------------------------------------------
  // Core operations
  // --------------------------------------------------------------------------

  /**
   * Returns the cached vector, or `undefined` on a miss.
   * Updates LRU order by re-inserting on hit.
   */
  get(key: string): number[] | undefined {
    if (!this.store.has(key)) {
      return undefined;
    }
    const value = this.store.get(key)!;
    // Refresh LRU position
    this.store.delete(key);
    this.store.set(key, value);
    return value;
  }

  /**
   * Stores a vector. Evicts oldest entry when at capacity.
   * Saves to disk asynchronously (fire-and-forget).
   */
  set(key: string, vector: number[]): void {
    if (this.store.has(key)) {
      this.store.delete(key);
    } else if (this.store.size >= this.maxEntries) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey !== undefined) {
        this.store.delete(oldestKey);
      }
    }
    this.store.set(key, vector);
    // Async disk flush — does not block the caller
    this.saveToDisk().catch(e =>
      console.warn('EmbeddingCache: Disk save failed (non-critical):', e),
    );
  }

  /**
   * Clears both in-memory and on-disk cache.
   * Called when the embedding model changes.
   */
  clear(): void {
    this.store.clear();
    this.diskLoaded = false;
    // Best-effort disk clear
    FS.writeFile(this.diskPath, '[]', 'utf8').catch(() => {});
  }

  // --------------------------------------------------------------------------
  // Persistence
  // --------------------------------------------------------------------------

  /**
   * Loads the persisted cache from disk into memory.
   * Called once per EmbeddingService lifecycle (lazy, on first embedding call).
   * Entries that would exceed `maxEntries` are silently ignored.
   */
  async loadFromDisk(): Promise<void> {
    if (this.diskLoaded) return;
    this.diskLoaded = true;

    try {
      const dir = getEmbeddingsDir();
      const dirExists = await FS.exists(dir);
      if (!dirExists) {
        await FS.mkdir(dir);
      }

      const exists = await FS.exists(this.diskPath);
      if (!exists) return;

      const raw = await FS.readFile(this.diskPath, 'utf8');
      
      let entries: CacheDiskEntry[] = [];
      try {
          entries = JSON.parse(raw);
          if (!Array.isArray(entries)) throw new Error('Invalid cache format');
      } catch (parseError) {
          console.warn('EmbeddingCache: Corrupted cache file detected. Resetting...', parseError);
          // Delete corrupted file
          await FS.unlink(this.diskPath).catch(() => {});
          return;
      }

      // Populate in-memory cache respecting LRU cap
      for (const entry of entries) {
        if (this.store.size < this.maxEntries) {
          this.store.set(entry.key, entry.values);
        } else {
          break;
        }
      }

      console.log(
        `EmbeddingCache: Loaded ${this.store.size} entries from disk.`,
      );
    } catch (e) {
      console.warn('EmbeddingCache: Failed to load from disk (non-critical):', e);
    }
  }

  /**
   * Serializes the current in-memory cache to disk as JSON.
   * Called after every cache MISS fill. Fire-and-forget by callers.
   */
  private async saveToDisk(): Promise<void> {
    try {
      const dir = getEmbeddingsDir();
      const dirExists = await FS.exists(dir);
      if (!dirExists) {
        await FS.mkdir(dir);
      }

      const entries: CacheDiskEntry[] = [];
      for (const [key, values] of this.store.entries()) {
        entries.push({ key, values });
      }

      await FS.writeFile(this.diskPath, JSON.stringify(entries), 'utf8');
    } catch (e) {
      // Non-fatal — cache is still valid in memory
      console.warn('EmbeddingCache: saveToDisk failed:', e);
    }
  }

  // --------------------------------------------------------------------------
  // Diagnostics
  // --------------------------------------------------------------------------

  get size(): number {
    return this.store.size;
  }

  get maxSize(): number {
    return this.maxEntries;
  }
}
