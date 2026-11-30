export const dynamic="force-dynamic";
export function GET(){return Response.json({status:"ok",mode:"enabled"},{headers:{"cache-control":"no-store"}});}
