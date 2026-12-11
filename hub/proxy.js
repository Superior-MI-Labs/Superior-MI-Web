import {authkitProxy} from "@workos-inc/authkit-nextjs";
import {NextResponse} from "next/server";
import {rejectOffAccountIngress} from "./auth-boundary.mjs";
const accountProxy=authkitProxy();
export default function proxy(request){
 // Never establish SDK auth headers on anonymous/public routes.
 if(request.nextUrl.pathname==="/account")return accountProxy(request);
 return rejectOffAccountIngress(request)??NextResponse.next();
}
// All routes, not just the account page: Server Actions are reachable as POST
// requests. Public GETs remain free of session verification/provider traffic.
export const config={matcher:["/:path*"]};
