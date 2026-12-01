import {resolve} from "node:path";

export default {
 // Share only repository-local source; keep Hub dependencies and deployment independent.
 turbopack:{root:resolve(import.meta.dirname,"..")},
 poweredByHeader:false,
 async headers(){return [{source:"/:path*",headers:[
  {key:"Cache-Control",value:"private, no-store"},
  {key:"Referrer-Policy",value:"no-referrer"},
  {key:"X-Content-Type-Options",value:"nosniff"},
  {key:"X-Frame-Options",value:"DENY"},
  {key:"Permissions-Policy",value:"camera=(), microphone=(), geolocation=()"}
 ]}]}
};
