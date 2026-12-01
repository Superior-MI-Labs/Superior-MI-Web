import {assertHubSessionBinding} from "../../session-binding.mjs";
import {rejectInternalAuthHeaders} from "../../auth-boundary.mjs";
import {handleAuth} from "@workos-inc/authkit-nextjs";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export async function GET(request){const denied=rejectInternalAuthHeaders(request);if(denied)return denied;const {origin}=hubConfig();return handleAuth({baseURL:origin,returnPathname:"/account",onSuccess:assertHubSessionBinding,onError:()=>Response.redirect(origin+"/sign-in-error",303)})(request);}
