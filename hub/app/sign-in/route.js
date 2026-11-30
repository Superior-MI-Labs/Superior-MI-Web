import {getSignInUrl} from "@workos-inc/authkit-nextjs";
import {redirect} from "next/navigation";
import {hubConfig} from "../../config.mjs";
export const dynamic="force-dynamic";
export async function GET(){hubConfig();redirect(await getSignInUrl());}
