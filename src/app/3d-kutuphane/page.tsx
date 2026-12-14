import Library from "./library";

export const metadata = {
  title: "3D Kütüphane · MimarKatalog",
  description: "Blender ve Three.js için mimari modelleri, hazır odaları, malzemeleri ve aydınlatmaları inceleyin.",
  alternates: { canonical: "/3d-kutuphane" },
};

export default function Page() {
  return <Library />;
}
