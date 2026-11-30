import {spawn} from "node:child_process";
import {hubConfig} from "../config.mjs";
try{hubConfig()}catch{console.error("Hub startup refused: verify staging authentication configuration.");process.exit(1)}
const child=spawn(process.execPath,["node_modules/next/dist/bin/next","start","-H","0.0.0.0"],{stdio:"inherit",env:process.env});
for(const signal of ["SIGINT","SIGTERM"])process.once(signal,()=>child.kill(signal));
child.on("error",()=>{process.exitCode=1});
child.on("exit",(code)=>{process.exitCode=code??1});
