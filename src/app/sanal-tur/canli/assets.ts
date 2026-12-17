import manifest from "../../../lib/canli-tur/selvi-8ee10db5.json";
import { sceneVersion } from "../../../lib/canli-tur/document";
export function assetReader(signal: AbortSignal) {
  return async (file: string) => {
    const key = "public/selvi/" + file;
    if (!Object.hasOwn(manifest, key)) throw Error("Bilinmeyen sahne varlığı");
    const sha = manifest[key as keyof typeof manifest];
    const response = await fetch("/" + sceneVersion + "/" + file + "?sha256=" + sha, {
      signal,
    });
    if (!response.ok) throw Error("Sahne eksik");
    const bytes = await response.arrayBuffer();
    const digest = await crypto.subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("");
    if (hex !== sha) throw Error("Sahne uyuşmuyor");
    return new Response(bytes, {
      headers: {
        "Content-Type": file.endsWith(".webp") ? "image/webp" : "application/octet-stream",
      },
    });
  };
}
