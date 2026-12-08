import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

export const categories = {
  "comics": [
    "Comics",
    "การ์ตูน"
  ],
  "devlogs": [
    "Devlogs",
    "บันทึกพัฒนาเกม"
  ],
  "articles": [
    "Articles",
    "บทความ"
  ],
  "studio": [
    "Studio News",
    "ข่าวสตูดิโอ"
  ]
};

export function mediaPath(value) {
  if (typeof value !== "string" || !value.startsWith("/uploads/")) return false;
  const parts = value.slice("/uploads/".length).split("/");
  // Permit common CMS filenames (including Thai and spaces), not URL escapes or traversal.
  return parts.every(part => part !== "." && part !== ".." &&
    part.trim().length > 0 && /^[\p{L}\p{M}\p{N}_. -]+$/u.test(part)) &&
    /\.(webp|png|jpe?g|gif|avif)$/i.test(parts.at(-1));
}

export function mediaUrl(path) {
  if (!mediaPath(path)) throw Error("Invalid media path: " + path);
  return path.split("/").map(encodeURIComponent).join("/");
}

export function referencedMedia(p){
  const paths=[p.cover_image,p.comic_image,p.comic_image_en].filter(Boolean);
  for(const body of [p.body_th,p.body_en]){
    for(const m of String(body||"").matchAll(/\]\((\/uploads\/[^)\r\n]+)\)/g))paths.push(m[1]);
  }
  return [...new Set(paths)];
}

export function publishedPosts(entries,{demo=false,today=new Intl.DateTimeFormat("sv-SE",{timeZone:"Asia/Bangkok"}).format(new Date()),exists=()=>true}={}) {
  const posts=[], routes=new Set(), episodes=new Set();
  for(const {name,post:p} of entries){
    if(!["draft","published"].includes(p.status))throw Error(name+": invalid status");
    if(p.status==="draft")continue;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(p.date||"")||!Number.isFinite(Date.parse(p.date))||new Date(p.date).toISOString().slice(0,10)!==p.date)throw Error(name+": invalid date");
    if(p.date>today)continue;
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug||"")||name!==p.slug+".json"||!Object.hasOwn(categories,p.category))throw Error(name+": invalid slug/category/filename");
    for(const key of ["title_th","summary_th","author"])if(typeof p[key]!=="string"||!p[key].trim())throw Error(name+": "+key+" is required");
    for(const key of ["title_en","summary_en","topic_th","topic_en","body_th","body_en","alt_th","alt_en","series"])if(p[key]!=null&&typeof p[key]!=="string")throw Error(name+": invalid "+key);
    if(p.tags!=null&&(!Array.isArray(p.tags)||p.tags.some(t=>typeof t!=="string")))throw Error(name+": invalid tags");
    if(p.category==="comics"){
      if(!Number.isInteger(p.episode)||p.episode<1||(!p.series?.trim()&&!p.series_id?.trim()))throw Error(name+": comic requires series and episode");
      const key=(p.series_id||p.series)+":"+p.episode;
      if(episodes.has(key))throw Error(name+": duplicate episode");
      episodes.add(key);
      if(!demo&&(!p.comic_image||!p.alt_th?.trim()))throw Error(name+": comic image and Thai alt text required");
    }else if(!p.body_th?.trim()&&!p.body_en?.trim())throw Error(name+": article body required");
    if(p.series_id!=null && (typeof p.series_id!=="string" || (p.series_id && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.series_id))))throw Error(name+": invalid series ID");
    if(p.thumbnail_fit && !["contain","cover"].includes(p.thumbnail_fit))throw Error(name+": invalid thumbnail fit");
    for(const path of referencedMedia(p)){
      if(!mediaPath(path)||!exists(path))throw Error(name+": invalid or missing media: "+path);
    }
    const route="journal/"+p.category+"/"+p.slug+"/";
    if(routes.has(route))throw Error(name+": duplicate route");
    routes.add(route); posts.push({...p,route,demo});
  }
  return posts.sort((a,b)=>b.date.localeCompare(a.date)||(b.episode||0)-(a.episode||0)||a.slug.localeCompare(b.slug));
}

export function loadPosts({demo=false}={}) {
  const dir=demo?"content/examples":"content/posts";
  const entries=readdirSync(dir).filter(name=>name.endsWith(".json")).map(name=>({name,post:JSON.parse(readFileSync(resolve(dir,name),"utf8"))}));
  return publishedPosts(entries,{demo,exists:path=>existsSync(resolve("content/media",path.slice("/uploads/".length)))});
}
