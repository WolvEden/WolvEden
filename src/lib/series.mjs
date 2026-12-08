import { readdirSync, readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { mediaPath } from "./content.mjs";

export function validateSeries(entries,{exists=()=>true}={}){
  const ids=new Set(),names=new Map();
  return entries.map(({name,series:s})=>{
    if(!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s.id||"")||name!==s.id+".json"||ids.has(s.id))throw Error(name+": invalid or duplicate series ID");
    ids.add(s.id);
    for(const key of ["name","heading","author"])if(typeof s[key]!=="string"||!s[key].trim())throw Error(name+": "+key+" required");
    for(const key of ["accent","subtitle_th","subtitle_en","cover_image"])if(s[key]!=null&&typeof s[key]!=="string")throw Error(name+": invalid "+key);
    if(s.aliases!=null&&(!Array.isArray(s.aliases)||s.aliases.some(a=>typeof a!=="string"||!a.trim())))throw Error(name+": invalid aliases");
    for(const alias of new Set([s.name,...(s.aliases||[])])){
      if(names.has(alias)&&names.get(alias)!==s.id)throw Error(name+": duplicate series name or alias: "+alias);
      names.set(alias,s.id);
    }
    if(s.cover_image&&(!mediaPath(s.cover_image)||!exists(s.cover_image)))throw Error(name+": invalid or missing series cover "+s.cover_image);
    return {...s};
  });
}

export function seriesRoute(id){return "journal/comics/series/"+id+"/";}

export function groupSeries(posts,settings=[]){
  const groups=new Map(), aliases=new Map();
  for(const s of settings){
    groups.set(s.id,{...s,route:seriesRoute(s.id),posts:[]});
    for(const name of [s.name,...(s.aliases||[])])aliases.set(name,s.id);
  }
  const episodes=new Set();
  const normalized=posts.map(p=>{
    if(p.category!=="comics")return p;
    let id=p.series_id||aliases.get(p.series);
    if(p.series_id&&!groups.has(id))throw Error(p.slug+": unknown series ID "+id);
    if(!id){
      // Older posts remain readable even if no series settings were created yet.
      const name=p.series||"Comics";
      id="legacy-"+Array.from(name).reduce((h,ch)=>Math.imul(h^ch.codePointAt(0),16777619)>>>0,2166136261).toString(36);
      if(!groups.has(id))groups.set(id,{id,name,heading:name,accent:"",author:p.author,route:seriesRoute(id),posts:[]});
      else if(groups.get(id).name!==name)throw Error("Legacy series ID collision: "+name);
    }
    const group=groups.get(id);
    const key=id+":"+p.episode;
    if(episodes.has(key))throw Error(p.slug+": duplicate episode within series "+id);
    episodes.add(key);
    const normalizedPost={...p,series:group.name,series_id:id,series_route:group.route};
    group.posts.push(normalizedPost);
    return normalizedPost;
  });
  return {posts:normalized,groups:[...groups.values()]};
}

export function loadSeries(){
  const dir="content/series";
  return validateSeries(readdirSync(dir).filter(name=>name.endsWith(".json")).map(name=>({name,series:JSON.parse(readFileSync(resolve(dir,name),"utf8"))})),{exists:path=>existsSync(resolve("content/media",path.slice("/uploads/".length)))});
}
