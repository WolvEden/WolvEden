import {cpSync,mkdirSync,writeFileSync} from "node:fs";
import {resolve,dirname} from "node:path";
import {loadSeries} from "../src/lib/series.mjs";
import {referencedMedia,loadPosts} from "../src/lib/content.mjs";

// Preserve all current public routes and binary files, without copying repository metadata.
export const legacyPaths=["Logo.png","Logo2.png","EveryDayisNight.mp3","404.html","CNAME","checkluckydraw","minigame","test-unity-build"];
export function copyLegacy(output,posts,{preview=false,seriesSettings=[]}={}){
  for(const path of legacyPaths)cpSync(path,resolve(output,path),{recursive:true});
  // Only export media referenced by published posts, never all draft uploads.
  for(const path of new Set([...posts.flatMap(referencedMedia),...seriesSettings.map(s=>s.cover_image).filter(Boolean)])){
    const relative=path.slice("/uploads/".length);
    const target=resolve(output,"uploads",relative);
    mkdirSync(dirname(target),{recursive:true});
    cpSync(resolve("content/media",relative),target);
  }
  if(preview){
    writeFileSync(resolve(output,"robots.txt"),"User-agent: *\nDisallow: /\n");
    writeFileSync(resolve(output,"_headers"),"/*\n  X-Robots-Tag: noindex, nofollow\n");
  }
}
if(process.argv[1]&&resolve(process.argv[1])===resolve("scripts/copy-legacy.mjs")){
  const demo=process.env.JOURNAL_DEMO==="1";
  copyLegacy("dist",loadPosts({demo}),{preview:demo||process.env.JOURNAL_PREVIEW==="1",seriesSettings:loadSeries()});
}
