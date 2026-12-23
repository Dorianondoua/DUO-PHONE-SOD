import path from "node:path";
import { Config } from "@remotion/cli/config";

// Resolve the "@/..." alias from tsconfig, so compositions can import the site's 3D engine.
Config.overrideWebpackConfig((config) => ({
  ...config,
  resolve: {
    ...config.resolve,
    alias: { ...(config.resolve?.alias ?? {}), "@": path.join(process.cwd(), "src") },
  },
}));

Config.setVideoImageFormat("jpeg");
Config.setConcurrency(1);
