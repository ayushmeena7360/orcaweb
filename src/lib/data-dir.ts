import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";

/**
 * Where everything edited in /admin is stored on the server's disk (no database needed).
 * Defaults to ./data in the project folder; set ORCA_DATA_DIR to keep it somewhere that
 * survives redeploys. The folder is git-ignored.
 */
// runtime-only location: keep the bundler from tracing the whole project into the output
export const DATA_DIR = path.resolve(/*turbopackIgnore: true*/ process.env.ORCA_DATA_DIR || path.join(/*turbopackIgnore: true*/ process.cwd(), "data"));

/** Parsed JSON file, or `undefined` when it doesn't exist yet (or can't be read). */
export async function readJson<T>(file: string): Promise<T | undefined> {
  try {
    return JSON.parse(await readFile(path.join(DATA_DIR, file), "utf8")) as T;
  } catch {
    return undefined;
  }
}

// one write at a time, and write-then-rename so a crash never leaves a half-written file
let queue: Promise<unknown> = Promise.resolve();

/** Read → change → write a JSON file as one step, safe against concurrent admin saves. */
export function updateJson<T, R>(file: string, fallback: () => T, fn: (data: T) => Promise<R> | R): Promise<R> {
  const run = queue.then(async () => {
    const data = (await readJson<T>(file)) ?? fallback();
    const result = await fn(data);
    await mkdir(DATA_DIR, { recursive: true });
    const target = path.join(DATA_DIR, file);
    const tmp = `${target}.${process.pid}.tmp`;
    await writeFile(tmp, JSON.stringify(data, null, 2), "utf8");
    await rename(tmp, target);
    return result;
  });
  queue = run.catch(() => {});
  return run;
}
