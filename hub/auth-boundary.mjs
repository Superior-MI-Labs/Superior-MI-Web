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
