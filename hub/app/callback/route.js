import {handleAuth} from "@workos-inc/authkit-nextjs";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export async function GET(request){const {origin}=hubConfig();return handleAuth({baseURL:origin,returnPathname:"/account"})(request);}
