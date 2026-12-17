import type { NextConfig } from "next";
import { parseEnvironment } from "./config/environment";

parseEnvironment(process.env);

const config: NextConfig = {
  poweredByHeader:false,
  logging: { incomingRequests: false },
  async headers() {
    return [{source:"/:path*",headers:[
      {key:"X-Robots-Tag",value:"noindex, nofollow, noarchive"},
      {key:"X-Frame-Options",value:"DENY"},
      {key:"X-Content-Type-Options",value:"nosniff"},
      {key:"Referrer-Policy",value:"no-referrer"},
      {key:"Content-Security-Policy",value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'; worker-src 'self'"},
      {key:"Cache-Control",value:"private, no-store"},
    ]},{
      source:"/sw.js",headers:[
        {key:"Cache-Control",value:"no-cache, no-store, must-revalidate"},
        {key:"Content-Type",value:"application/javascript; charset=utf-8"},
        {key:"Content-Security-Policy",value:"default-src 'self'; script-src 'self'; connect-src 'self'"},
      ],
    },...["/offline.html","/offline.css","/offline.js","/icons/:name"].map(source=>({
      source,headers:[
        {key:"X-Bloom-Public",value:"recovery"},
        {key:"Cache-Control",value:"public, max-age=0, must-revalidate"},
        {key:"Content-Security-Policy",value:"default-src 'self'; frame-ancestors 'none'; object-src 'none'; base-uri 'none'"},
      ],
    }))];
  },
  devIndicators: false,
  turbopack: { root: process.cwd() },
  outputFileTracingRoot: process.cwd(),
};

export default config;
