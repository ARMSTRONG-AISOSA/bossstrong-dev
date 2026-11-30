import type { MetadataRoute } from "next";
import { DEFAULT_TITLE, DEVELOPER_NAME } from "@/lib/site-config";

// seo-specification.md §4/§12.8. theme_color is the light palette's
// --color-accent; background_color (the install splash) is the dark palette's
// --color-background, since dark is the default theme (design spec §2.3).
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: DEFAULT_TITLE,
    short_name: DEVELOPER_NAME,
    icons: [
      { src: "/icon.png", sizes: "512x512", type: "image/png" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
    theme_color: "#12b886",
    background_color: "#0a0f0d",
    display: "standalone",
  };
}
