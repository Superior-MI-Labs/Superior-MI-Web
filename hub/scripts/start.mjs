import {spawn} from "node:child_process";
import {createServer} from "node:http";
import {hubConfig,hostedMode,safeConfigDiagnostic} from "../config.mjs";
let mode;
try{mode=hostedMode();if(mode==="enabled")hubConfig()}catch(error){console.error("Hub startup refused: "+safeConfigDiagnostic(error));process.exit(1)}
if(mode==="bootstrap"){
 const port=Number(process.env.PORT);
 if(!Number.isInteger(port)||port<1||port>65535)throw Error("Invalid port");
 const server=createServer({requestTimeout:5000,headersTimeout:5000,maxHeaderSize:8192},(req,res)=>{
  const health=req.method==="GET"&&req.url==="/healthz";
  res.writeHead(health?200:503,{"content-type":"application/json","cache-control":"no-store","x-content-type-options":"nosniff","connection":"close"});
  res.end(JSON.stringify(health?{status:"ok",mode:"bootstrap"}:{error:"hub_not_configured"}));
 });
 server.maxConnections=32;server.listen(port,"0.0.0.0",()=>console.log("Superior MI Hub staging: bootstrap"));
 for(const signal of ["SIGINT","SIGTERM"])process.once(signal,()=>server.close());
}else{
 const child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","0.0.0.0"],{stdio:"inherit",env:process.env});
 for(const signal of ["SIGINT","SIGTERM"])process.once(signal,()=>child.kill(signal));
 child.on("error",()=>{process.exitCode=1});
 child.on("exit",(code)=>{process.exitCode=code??1});
}
