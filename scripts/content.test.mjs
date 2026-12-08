import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {loadPosts,publishedPosts,referencedMedia,mediaPath,mediaUrl} from "../src/lib/content.mjs";
import {publicationInstant,nextPublication} from "../src/lib/publication.mjs";
import {loadSeries,validateSeries,groupSeries} from "../src/lib/series.mjs";
import {buildPages,markdown} from "../src/lib/render.mjs";
const home=readFileSync("index.html","utf8");
const sample={slug:"test",category:"comics",status:"published",date:"2026-01-01",title_th:"test",summary_th:"summary",author:"test",series:"GameDevMew Comics",episode:1,comic_image:"/uploads/test.webp",alt_th:"description"};
const entry=post=>({name:post.slug+".json",post});
test("draft and future posts never create routes",()=>{assert.equal(publishedPosts([entry({...sample,status:"draft"}),entry({...sample,date:"2030-01-01"})],{today:"2026-12-08"}).length,0);});
test("missing media and invalid paths fail before deployment",()=>{assert.throws(()=>publishedPosts([entry(sample)],{exists:()=>false}));assert.throws(()=>publishedPosts([entry({...sample,comic_image:"/uploads/../x.webp"})]));});
test("new published episode updates Home, Journal, Comics and reader navigation",()=>{const p2={...sample,slug:"test-2",episode:2};const posts=publishedPosts([entry(sample),entry(p2)]);const pages=buildPages(home,posts);assert.equal(pages.length,6);for(const page of pages.slice(0,3))assert.ok(page.html.includes("/journal/comics/test-2/"));assert.ok(pages.find(p=>p.route==="journal/comics/test/").html.includes("Next"));});
test("demo separated, Home scripts and logo preserved",()=>{const posts=loadPosts({demo:true});const pages=buildPages(home,posts,{demo:true,seriesSettings:loadSeries()});assert.equal(pages.length,10);assert.ok(pages[0].html.includes("data:audio/mpeg;base64,"));assert.ok(pages[0].html.includes('src="/Logo2.png"'));assert.ok(pages.every(p=>p.html.includes("noindex")));assert.ok(pages.every(p=>!p.html.includes("/journal/comics/woona-019/")));});
test("Markdown does not execute raw HTML",()=>{assert.ok(markdown("<script>alert(1)</script>").includes("&lt;script&gt;"));assert.ok(!markdown("[bad](javascript:alert)").includes("href="));assert.deepEqual(referencedMedia({...sample,body_th:"![image](/uploads/second.webp)"}),["/uploads/test.webp","/uploads/second.webp"]);});

test("CMS media filenames support spaces and Thai without traversal",()=>{
  const raw="/uploads/4-Koma 001 New.jpg";
  assert.ok(mediaPath(raw));
  assert.ok(mediaPath("/uploads/การ์ตูน/ตอนที่ 1.webp"));
  assert.equal(mediaUrl(raw),"/uploads/4-Koma%20001%20New.jpg");
  for(const p of ["/uploads/../x.jpg","/uploads/%2e%2e/x.jpg","/uploads/a.jpg?x=1","/uploads/a.jpg#x","/uploads/a\\x.jpg","/uploads//a.jpg"])assert.equal(mediaPath(p),false);
  assert.ok(markdown("![comic]("+raw+")").includes(mediaUrl(raw)));
  assert.ok(referencedMedia({...sample,body_th:"![comic]("+raw+")"}).includes(raw));
  const pages=buildPages(home,publishedPosts([entry({...sample,comic_image:raw})]));
  assert.ok(pages[0].html.includes(mediaUrl(raw)));
  assert.ok(pages[0].html.includes("fit-contain"));
});
test("configured series rename preserves existing episode URL and links",()=>{
  const settings=loadSeries();
  const posts=publishedPosts([entry({...sample,series_id:settings[0].id})]);
  const renamed={...settings[0],name:"New name",heading:"New heading"};
  const pages=buildPages(home,posts,{seriesSettings:[renamed]});
  assert.ok(pages.find(p=>p.route==="journal/comics/").html.includes("New heading"));
  assert.ok(pages.find(p=>p.route==="journal/comics/test/").html.includes("/journal/comics/series/"+renamed.id+"/"));
  assert.ok(pages.some(p=>p.route==="journal/comics/series/"+renamed.id+"/"));
  assert.ok(pages.find(p=>p.route==="journal/comics/").html.includes("episodeSort"));
});
test("multiple series, legacy aliases and isolated episode navigation",()=>{
  const first=loadSeries()[0];
  const second={id:"other",name:"Other series",heading:"Other",author:"WolvEden"};
  const p2={...sample,slug:"other-1",series:"Other series",series_id:"other"};
  const posts=publishedPosts([entry(sample),entry(p2)]);
  const pages=buildPages(home,posts,{seriesSettings:[first,second]});
  assert.ok(pages.find(p=>p.route==="journal/comics/").html.includes("Other series"));
  assert.ok(pages.find(p=>p.route==="journal/comics/series/"+first.id+"/").html.includes("/journal/comics/test/"));
  assert.ok(!pages.find(p=>p.route==="journal/comics/test/").html.includes("/journal/comics/other-1/"));
  assert.throws(()=>groupSeries(publishedPosts([entry({...sample,series_id:"missing"})]),[first]));
  assert.throws(()=>validateSeries([{name:"x.json",series:{...second,id:"x",cover_image:"/uploads/../x.jpg"}}]));
});
test("actual published content and series configuration build together",()=>{
  const posts=loadPosts(),settings=loadSeries();
  const pages=buildPages(home,posts,{seriesSettings:settings});
  assert.equal(new Set(pages.map(p=>p.route)).size,pages.length);
  for(const p of posts)assert.ok(pages.some(page=>page.route===p.route));
});

test("scheduled release uses Bangkok local time and exact boundary",()=>{
  const post={...sample,status:"scheduled",date:"2030-01-02",publish_time:"18:00"};
  const due=Date.parse("2030-01-02T11:00:00Z");
  assert.equal(publicationInstant(post),due);
  assert.equal(publishedPosts([entry(post)],{now:due-1}).length,0);
  assert.equal(publishedPosts([entry(post)],{now:due}).length,1);
  assert.equal(nextPublication([entry(post)],due-1),"2030-01-02T11:00:00.000Z");
  assert.equal(nextPublication([entry(post)],due),null);
  const pages=buildPages(home,publishedPosts([entry(post)],{now:due-1}));
  assert.ok(!pages.some(p=>p.route==="journal/comics/test/"));
  assert.ok(pages.every(p=>!p.html.includes("/uploads/test.webp")));
});
test("legacy published posts release at Bangkok midnight; drafts never release",()=>{
  const p={...sample,date:"2030-01-02"};
  assert.equal(publicationInstant(p),Date.parse("2030-01-01T17:00:00Z"));
  assert.equal(nextPublication([entry({...p,status:"draft"})],0),null);
  for(const time of ["","24:00","18:60","6:00",undefined])assert.throws(()=>publicationInstant({...p,status:"scheduled",publish_time:time}));
  assert.throws(()=>publicationInstant({...p,date:"2030-02-30"}));
  assert.throws(()=>publishedPosts([entry({...p,status:"scheduled",publish_time:"18:00"})],{now:0,exists:()=>false}));
});
