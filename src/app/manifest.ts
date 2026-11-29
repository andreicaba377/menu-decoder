import type { MetadataRoute } from "next";

/** Makes the app installable ("Add to Home Screen") and open full-screen like a native app. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Menu Decoder",
    short_name: "Menu Decoder",
    description: "Photograph a menu abroad: translation, ingredients, allergens and what locals order.",
    start_url: "/scan",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#0e0d0b",
    theme_color: "#0e0d0b",
    categories: ["food", "travel", "utilities"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
