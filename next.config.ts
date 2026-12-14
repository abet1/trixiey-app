import type { NextConfig } from "next";
import { parseEnvironment } from "./config/environment";

parseEnvironment(process.env);

const config: NextConfig = {
  devIndicators: false,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
};

export default config;
