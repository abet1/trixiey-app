import type { NextConfig } from "next";
import { parseEnvironment } from "./config/environment";

parseEnvironment(process.env);

const config: NextConfig = {
  logging: { incomingRequests: false },
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Frame-Options",value:"DENY"},
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'"},
      {key:"Cache-Control",value:"private, no-store"},
    ]}];
  },
  devIndicators: false,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
};

export default config;
