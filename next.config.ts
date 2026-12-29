import type { NextConfig } from "next";

const config: NextConfig = {
  // Kept by the browser, so starting the microphone does not wait for the network.
  headers: async () => [{ source: "/table-mic.js", headers: [{ key: "Cache-Control", value: "public, max-age=86400" }] }],
};

export default config;
