import {rejectInternalAuthHeaders} from "../../auth-boundary.mjs";
import {getSignUpUrl} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export async function GET(request){const denied=rejectInternalAuthHeaders(request);if(denied)return denied;hubConfig();redirect(await getSignUpUrl());}
