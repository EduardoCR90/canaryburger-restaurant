import { defineConfig } from "astro/config";

export default defineConfig({
  site: "https://canaryburger.codecanario.com/",
  base: "/",
  output: "static",
  trailingSlash: "always",
  prefetch: { prefetchAll: false, defaultStrategy: "hover" },
});
