import {cpSync,mkdirSync,rmSync,writeFileSync,readFileSync} from "node:fs";
import {resolve} from "node:path";
import {loadPublication} from "../src/lib/content.mjs";
import {loadSeries} from "../src/lib/series.mjs";
import {buildPages} from "../src/lib/render.mjs";
import {copyLegacy} from "./copy-legacy.mjs";

// Zero-dependency static build; use this for the first Cloudflare preview.
const localDemo=process.argv.includes("--demo");
const demo=localDemo||process.env.JOURNAL_DEMO==="1";
const preview=demo||process.env.JOURNAL_PREVIEW==="1"||process.env.CF_PAGES_BRANCH==="develop";
const {posts,manifest}=loadPublication({demo});
const seriesSettings=loadSeries();
const pages=buildPages(readFileSync("index.html","utf8"),posts,{demo,preview,seriesSettings});
const output=resolve(localDemo?"preview-dist":"dist");
rmSync(output,{recursive:true,force:true});mkdirSync(output,{recursive:true});
cpSync("public",output,{recursive:true});
copyLegacy(output,posts,{preview,seriesSettings});
for(const page of pages){const dir=resolve(output,page.route);mkdirSync(dir,{recursive:true});writeFileSync(resolve(dir,"index.html"),page.html);}
// Publish only the next release time, not unpublished titles, routes or images.
writeFileSync(resolve(output,"journal/schedule.json"),JSON.stringify(manifest)+"\n");
console.log("Generated "+pages.length+" pages in "+output);
