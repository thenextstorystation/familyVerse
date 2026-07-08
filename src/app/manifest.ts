import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "FamilyVerse — The Kaimal Family",
    short_name: "FamilyVerse",
    description: "The Kaimal family as a living, animated world — tree, events, polls and funds.",
    start_url: "/",
    display: "standalone",
    background_color: "#fff8ec",
    theme_color: "#14998c",
    orientation: "portrait-primary",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icon-maskable.svg", sizes: "any", type: "image/svg+xml", purpose: "maskable" },
    ],
  };
}
