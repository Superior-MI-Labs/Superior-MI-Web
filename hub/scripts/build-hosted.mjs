import {spawnSync} from "node:child_process";
import {hubConfig,hostedMode,safeConfigDiagnostic} from "../config.mjs";
try{
 const mode=hostedMode();
 if(mode==="bootstrap"){console.log("Hub bootstrap build: authentication disabled.");}
 else{
  hubConfig();
  const result=spawnSync(process.execPath,["node_modules/next/dist/bin/next","build"],{stdio:"inherit",env:process.env});
  process.exitCode=result.status??1;
 }
}catch(error){console.error("Hub build refused: "+safeConfigDiagnostic(error));process.exitCode=1}
