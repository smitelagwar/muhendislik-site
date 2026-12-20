import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { cache } from "react";
import { parseManifest } from "./manifest";

export const getErbulutManifest = cache(async () => {
  try {
    const raw = await readFile(join(process.cwd(), "public", "ihsan-erbulut", "manifest.json"), "utf8");
    return parseManifest(JSON.parse(raw));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
});
