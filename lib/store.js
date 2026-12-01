// Low-level JSON file storage. One write happens at a time, so two customers
// ordering at the same moment can never overwrite each other.
import { promises as fs } from "fs";
import path from "path";

export const DATA_DIR = process.env.DATA_DIR || path.join(process.cwd(), "data");
export const UPLOAD_DIR = path.join(DATA_DIR, "uploads");

// Kept on globalThis because Next.js may load this module more than once.
const shared = (globalThis.__moyiStore ??= { queue: Promise.resolve() });

export function serialize(fn) {
  const run = shared.queue.then(fn, fn);
  shared.queue = run.catch(() => {});
  return run;
}

export async function readJson(name, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, `${name}.json`), "utf8"));
  } catch (err) {
    if (err.code === "ENOENT") return structuredClone(fallback);
    throw err;
  }
}

export async function writeJson(name, data) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const file = path.join(DATA_DIR, `${name}.json`);
  const tmp = `${file}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(data, null, 2));
  // Windows can briefly lock a file that is being read, so retry a few times.
  for (let attempt = 0; ; attempt++) {
    try {
      return await fs.rename(tmp, file);
    } catch (err) {
      if (attempt >= 8 || !["EPERM", "EBUSY", "EACCES"].includes(err.code)) throw err;
      await new Promise((r) => setTimeout(r, 25 * (attempt + 1)));
    }
  }
}
