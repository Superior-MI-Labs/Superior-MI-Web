// Routes outside the AuthKit proxy must not accept its internal request headers.
// The account route uses the SDK proxy's own header sanitization.
export function rejectInternalAuthHeaders(request){
 for(const name of request.headers.keys()){
  if(name.startsWith("x-workos-")||["x-url","x-redirect-uri","x-sign-up-paths"].includes(name)){
   return Response.json({error:"invalid_request"},{status:400,headers:{"cache-control":"no-store"}});
  }
 }
 return null;
}

// The Hub currently owns only account-page POST actions. Public routes,
// assets and auth initiation/callback are read/navigation only. An eventual
// new mutation route must receive an explicit, reviewed ingress policy.
export function rejectOffAccountIngress(request){
 const denied=rejectInternalAuthHeaders(request);
 if(denied)return denied;
 if(!["GET","HEAD","OPTIONS"].includes(request.method)||request.headers.has("next-action")){
  return Response.json({error:"invalid_request"},{status:405,headers:{"cache-control":"no-store","allow":"GET, HEAD, OPTIONS"}});
 }
 return null;
}
