import type { MetadataRoute } from "next"

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Sabaq",
    short_name: "Sabaq",
    start_url: "/student",
    scope: "/student/",
    display: "standalone",
    background_color: "#F6F7FB",
    theme_color: "#F6F7FB",
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
    ],
  }
}
