import { categories, mediaPath, mediaUrl } from "./content.mjs";
import { groupSeries } from "./series.mjs";

const esc = value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr = (en,th)=>`<span data-copy-en="${esc(en||th)}" data-copy-th="${esc(th||en)}">${esc(en||th)}</span>`;
const field = (p,key)=>tr(p[key+"_en"],p[key+"_th"]);
const href = p=>"/"+p.route;
const label = p=>tr(...categories[p.category]);
const empty = ()=>`<p class="journal-muted">${tr("New stories are coming.","รอติดตามเรื่องราวใหม่ ๆ ได้เลย")}</p>`;
const notice = ()=>`<p class="preview-notice">${tr("Demo only · sample content","ตัวอย่างเท่านั้น · ยังไม่ใช่โพสต์จริง")}</p>`;

function inline(text){
  return String(text).split(/(!?\[[^\]\n]+\]\((?:\/uploads\/[^)\r\n]+|[^\s)]+)\)|\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map(t=>{
    if(t.startsWith("**")&&t.endsWith("**"))return "<strong>"+esc(t.slice(2,-2))+"</strong>";
    if(t.startsWith("`")&&t.endsWith("`"))return "<code>"+esc(t.slice(1,-1))+"</code>";
    const m=t.match(/^(!?)\[([^\]]+)\]\((\/uploads\/[^)\r\n]+|[^\s)]+)\)$/);
    if(m){const [,img,caption,url]=m;if(img&&mediaPath(url))return `<img class="article-image" src="${esc(mediaUrl(url))}" alt="${esc(caption)}" loading="lazy">`;if(!img&&(mediaPath(url)||/^https?:\/\//i.test(url)))return `<a href="${esc(mediaPath(url)?mediaUrl(url):url)}">${esc(caption)}</a>`;}
    return esc(t);
  }).join("");
}

export function markdown(text){
  return String(text||"").trim().split(/\r?\n\s*\r?\n/).filter(Boolean).map(block=>{
    const lines=block.split(/\r?\n/);
    if(/^#{1,4} /.test(block)&&lines.length===1)return "<h2>"+inline(block.replace(/^#{1,4} /,""))+"</h2>";
    if(lines.every(l=>/^[-*] /.test(l)))return "<ul>"+lines.map(l=>"<li>"+inline(l.slice(2))+"</li>").join("")+"</ul>";
    if(lines.every(l=>/^\d+\. /.test(l)))return "<ol>"+lines.map(l=>"<li>"+inline(l.replace(/^\d+\. /,""))+"</li>").join("")+"</ol>";
    if(lines.every(l=>/^> /.test(l)))return "<blockquote>"+lines.map(l=>inline(l.slice(2))).join("<br>")+"</blockquote>";
    return "<p>"+lines.map(inline).join("<br>")+"</p>";
  }).join("\n");
}

function nav(isHome=false){
  return `<nav class="site-navigation" aria-label="Main navigation"><a href="/"${isHome?' aria-current="page"':""}>${tr("Home","หน้าแรก")}</a><a href="/journal/"${isHome?"":' aria-current="page"'}>${tr("Journal","บันทึก")}</a></nav>`;
}

function cover(p){
  const image=p.cover_image||p.comic_image;
  const fit=p.thumbnail_fit || (p.category==="comics"&&!p.cover_image?"contain":"cover");
  return image?`<img class="journal-cover-image fit-${fit==="contain"?"contain":"cover"}" src="${esc(mediaUrl(image))}" alt="" loading="lazy" decoding="async">`:`<div class="cover-art" data-cover="${esc(p.category)}"><span class="cover-decoration" aria-hidden="true">${esc(p.symbol||(p.category==="comics"?"EP":"WE"))}</span><span class="cover-label">${esc(p.series||p.author)}</span><strong class="cover-big">${esc(p.symbol||(p.episode?"EP."+p.episode:"WE"))}</strong><span class="cover-sub">${field(p,"topic")}</span></div>`;
}

function card(p){
  const search=[p.title_en,p.title_th,p.topic_en,p.topic_th,p.summary_en,p.summary_th,p.author,...(p.tags||[])].filter(Boolean).join(" ");
  return `<a class="story-card" href="${href(p)}" data-category="${esc(p.category)}" data-episode="${p.episode||0}" data-search="${esc(search)}"><div class="story-card-cover">${cover(p)}</div><div class="story-card-copy"><span class="story-category">${label(p)}</span><strong class="story-card-title">${field(p,"title")}</strong><span class="story-card-excerpt">${field(p,"summary")}</span><span class="story-card-footer"><time datetime="${p.date}">${p.date}</time> · ${tr("Read more","อ่านต่อ")} ↗</span></div></a>`;
}

function feature(p){
  return p?`<a class="featured-story" href="${href(p)}"><div class="featured-cover">${cover(p)}</div><div class="featured-copy"><span class="story-category">${label(p)}</span><h3>${field(p,"title")}</h3><p>${field(p,"summary")}</p><span class="journal-link">${tr("Read story","อ่านเรื่องราว")} ↗</span></div></a>`:empty();
}

function shell(title,description,body,{preview=false}={}){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(description)}">${preview?'<meta name="robots" content="noindex, nofollow">':""}<title>${esc(title)} · WolvEden</title><link rel="icon" href="/Logo2.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&family=IBM+Plex+Sans+Thai:wght@400;500&display=swap" rel="stylesheet"><link rel="stylesheet" href="/css/journal.css"><script defer src="/js/site.js"></script></head><body class="journal-site" data-page="journal">${nav()}<div class="top"><button class="language-button" id="languageButton" type="button" aria-label="Switch language">ไทย</button></div><main>${body}</main><footer class="journal-footer"><div class="journal-container">© 2026 WolvEden Production <a href="/">${tr("Back to WolvEden","กลับหน้า WolvEden")}</a></div></footer></body></html>`;
}

function journalPage(posts,demo,preview,groups){
  const filters=[["all","All","ทั้งหมด"],...Object.entries(categories).map(([key,v])=>[key,...v])];
  return shell("Journal","Stories, comics and game development notes",`<header class="journal-page-hero"><div class="journal-container journal-hero-layout"><div><span class="journal-kicker">STORIES / FROM OUR DEN</span><h1 class="journal-heading">Journal<span class="accent">.</span></h1><p class="journal-intro">${tr("Comics, game development notes, and small stories from the people behind WolvEden.","รวมการ์ตูน บันทึกพัฒนาเกม และเรื่องราวเล็ก ๆ จากทีม WolvEden")}</p>${demo?notice():""}</div><div class="journal-orbit" aria-hidden="true"><span>WE</span></div></div></header><div class="journal-container journal-body"><section><h2>${tr("Featured story","เรื่องแนะนำ")}</h2>${feature(posts.find(p=>p.featured)||posts[0])}</section><section class="archive-section"><a class="journal-link" href="/journal/comics/">${groups.length===1?tr("Explore "+groups[0].name,"ดู "+groups[0].name+" ทุกตอน"):tr("Explore Comics","ดูคลังการ์ตูน")} ↗</a><div class="journal-filter-bar"><h2>${tr("Explore the journal","สำรวจเรื่องราว")}</h2><input class="journal-search" id="journalSearch" type="search" aria-label="Search journal" data-label-en="Search journal" data-label-th="ค้นหาโพสต์" placeholder="Search stories…" data-placeholder-en="Search stories…" data-placeholder-th="ค้นหาเรื่องราว…"></div><div class="category-filters">${filters.map(([key,en,th])=>`<button type="button" data-filter="${key}" aria-pressed="${key==="all"}">${tr(en,th)}</button>`).join("")}</div><p id="resultsCount" class="filter-results" aria-live="polite"></p><div id="archiveGrid" class="story-grid">${posts.map(card).join("")}</div><p id="archiveEmpty" class="empty-state"${posts.length?" hidden":""}>${tr("No matching stories.","ไม่พบเรื่องที่ตรงกับคำค้น")}</p></section></div>`,{preview});
}

function seriesVisual(s){
  if(s.cover_image)return `<img class="journal-cover-image fit-contain" src="${esc(mediaUrl(s.cover_image))}" alt="${esc(s.name)}">`;
  return `<div class="series-identity"><span class="series-identity-label">${esc(s.author)}</span><span class="series-identity-title">${esc(s.heading||s.name)}</span>${s.accent?`<span class="series-identity-accent">${esc(s.accent)}</span>`:""}<span class="series-identity-rule"></span></div>`;
}

function seriesPage(s,demo,preview){
  const comics=[...s.posts].sort((a,b)=>b.episode-a.episode);
  const subtitle=tr(s.subtitle_en||"Explore the episodes in this comic series.",s.subtitle_th||"อ่านการ์ตูนทุกตอนในซีรีส์นี้");
  return shell(s.name,s.subtitle_en||s.subtitle_th||s.name,`<div class="journal-container"><header class="series-head"><div><div class="breadcrumbs"><a href="/journal/">Journal</a> / <a href="/journal/comics/">${tr("Comics","การ์ตูน")}</a> / ${esc(s.name)}</div><span class="journal-kicker">COMIC SERIES</span><h1 class="journal-heading">${esc(s.heading||s.name)}${s.accent?` <span class="accent">${esc(s.accent)}</span>`:""}</h1><p class="journal-intro">${subtitle}</p>${demo?notice():""}</div><div class="series-visual">${seriesVisual(s)}</div></header><section class="journal-body"><div class="episode-toolbar"><h2>${tr("Episodes","ตอนทั้งหมด")} · ${comics.length}</h2><label class="episode-sort-label" for="episodeSort">${tr("Sort","เรียงตาม")}<select id="episodeSort" class="episode-sort"><option value="desc" data-option-en="Latest episode" data-option-th="ตอนล่าสุด">Latest episode</option><option value="asc" data-option-en="First episode" data-option-th="ตอนแรก">First episode</option></select></label></div><div class="story-grid episode-grid" id="episodeGrid">${comics.map(card).join("")||empty()}</div></section></div>`,{preview});
}

function comicsPage(groups,demo,preview){
  if(groups.length===1)return seriesPage(groups[0],demo,preview);
  return shell("Comics","Comic series from WolvEden",`<div class="journal-container"><header class="series-head series-directory-head"><div><div class="breadcrumbs"><a href="/journal/">Journal</a> / ${tr("Comics","การ์ตูน")}</div><span class="journal-kicker">COMIC LIBRARY</span><h1 class="journal-heading">Comics<span class="accent">.</span></h1><p class="journal-intro">${tr("Explore our comic series.","เลือกอ่านการ์ตูนจากซีรีส์ของเรา")}</p>${demo?notice():""}</div></header><section class="journal-body"><h2>${tr("All series","ซีรีส์ทั้งหมด")}</h2><div class="story-grid">${groups.map(s=>`<a class="story-card" href="/${s.route}"><div class="story-card-cover">${seriesVisual(s)}</div><div class="story-card-copy"><strong class="story-card-title">${esc(s.name)}</strong><span class="story-card-excerpt">${tr(s.subtitle_en||s.name,s.subtitle_th||s.name)}</span><span class="story-card-footer">${s.posts.length} ${tr("episodes","ตอน")} · ${tr("Explore","อ่านทั้งหมด")} ↗</span></div></a>`).join("")||empty()}</div></section></div>`,{preview});
}

function bodies(p){
  return `<div data-content-lang="en" lang="${p.body_en?"en":"th"}">${!p.body_en&&p.body_th?'<p class="journal-muted">Available in Thai.</p>':""}${markdown(p.body_en||p.body_th)}</div><div data-content-lang="th" lang="${p.body_th?"th":"en"}" hidden>${markdown(p.body_th||p.body_en)}</div>`;
}

function postPage(p,posts,preview){
  const comic=p.category==="comics";
  const series=posts.filter(x=>x.category==="comics"&&x.series_id===p.series_id).sort((a,b)=>a.episode-b.episode);
  const i=series.findIndex(x=>x.route===p.route);
  const step=(x,en,th)=>x?`<a class="reader-btn" href="${href(x)}">${tr(en,th)} · EP.${x.episode}</a>`:"<span></span>";
  const image=(url,alt)=>`<a href="${esc(mediaUrl(url))}"><img class="comic-real-image" src="${esc(mediaUrl(url))}" alt="${esc(alt)}"></a>`;
  const art=p.comic_image?`<div data-content-lang="th" hidden>${image(p.comic_image,p.alt_th)}</div><div data-content-lang="en">${image(p.comic_image_en||p.comic_image,p.alt_en||p.alt_th)}${!p.comic_image_en?'<p class="journal-muted">Original Thai artwork</p>':""}</div>`:`<div class="comic-paper">${[1,2,3,4].map(n=>`<div class="comic-panel"><small>0${n}</small>${tr("Artwork placeholder","พื้นที่ภาพตัวอย่าง")}</div>`).join("")}</div>`;
  return shell(p.title_en||p.title_th,p.summary_en||p.summary_th,`<header class="reader-header journal-container"><div class="breadcrumbs"><a href="/journal/">Journal</a>${comic?` / <a href="/${p.series_route}">${esc(p.series)}</a>`:""}</div><span class="journal-kicker">${esc(p.series||p.author)}</span><h1 class="journal-heading">${field(p,"title")}</h1><p class="journal-intro">${p.topic_en||p.topic_th?field(p,"topic"):field(p,"summary")}</p><p class="reader-info">${label(p)} · ${esc(p.author)} · <time datetime="${p.date}">${p.date}</time>${(p.tags||[]).map(t=>" · "+esc(t)).join("")}</p>${p.demo?notice():""}</header><div class="reader-container">${comic?art:`<div class="article-cover">${cover(p)}</div>`}<article class="article-body">${bodies(p)}</article>${comic?`<nav class="reader-actions" aria-label="Episode navigation">${step(series[i-1],"← Previous","← ตอนก่อนหน้า")}<a class="reader-btn" href="/${p.series_route}">${tr("All episodes","ทุกตอน")}</a>${step(series[i+1],"Next →","ตอนถัดไป →")}</nav>`:`<a class="journal-link" href="/journal/">← ${tr("Back to Journal","กลับไปหน้า Journal")}</a>`}</div>`,{preview});
}

export function integrateHome(html,posts,demo,preview){
  const contact='<section class="section contact-section" id="contact">';
  if(!html.includes(contact)||!html.includes("</head>")||!html.includes('<body data-scene="hero">'))throw Error("Homepage integration anchors changed; review index.html");
  const section=`<section id="latest" class="section latest-section"><div class="wrap"><div class="latest-header"><div><span class="journal-kicker">WOLVEDEN JOURNAL</span><h2>${tr("Latest from the Den","เรื่องล่าสุดจากสตูดิโอ")}</h2><p>${tr("A few things we are making, learning, and sharing.","เรื่องราวเล็ก ๆ จากสิ่งที่เราสร้าง เรียนรู้ และแบ่งปัน")}</p></div><a class="journal-link" href="/journal/">${tr("All stories","อ่านทั้งหมด")} ↗</a></div><div class="story-grid">${posts.slice(0,3).map(card).join("")||empty()}</div>${demo?notice():""}</div></section>`;
  return html.replace('src="https://wolveden.com/Logo2.png"','src="/Logo2.png"').replace("</head>",()=>`<link rel="stylesheet" href="/css/journal.css"><script defer src="/js/site.js"></script>${preview?'<meta name="robots" content="noindex, nofollow">':""}</head>`).replace('<body data-scene="hero">',()=>'<body data-scene="hero" data-page="home">'+nav(true)).replace(contact,()=>section+contact);
}

export function buildPages(home,posts,{demo=false,preview=false,seriesSettings=[]}={}){
  preview=preview||demo;
  const catalog=groupSeries(posts,seriesSettings);
  const pages=[
    {route:"",html:integrateHome(home,catalog.posts,demo,preview)},
    {route:"journal/",html:journalPage(catalog.posts,demo,preview,catalog.groups)},
    {route:"journal/comics/",html:comicsPage(catalog.groups,demo,preview)},
    ...catalog.groups.map(s=>({route:s.route,html:seriesPage(s,demo,preview)})),
    ...catalog.posts.map(p=>({route:p.route,html:postPage(p,catalog.posts,preview)}))
  ];
  if(new Set(pages.map(p=>p.route)).size!==pages.length)throw Error("Duplicate page route");
  return pages;
}
