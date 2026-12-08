import { categories, mediaPath } from "./content.mjs";

const esc = value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const tr = (en,th)=>`<span data-copy-en="${esc(en||th)}" data-copy-th="${esc(th||en)}">${esc(en||th)}</span>`;
const field = (p,key)=>tr(p[key+"_en"],p[key+"_th"]);
const href = p=>"/"+p.route;
const label = p=>tr(...categories[p.category]);
const empty = ()=>`<p class="journal-muted">${tr("New stories are coming.","รอติดตามเรื่องราวใหม่ ๆ ได้เลย")}</p>`;
const notice = ()=>`<p class="preview-notice">${tr("Demo only · sample content","ตัวอย่างเท่านั้น · ยังไม่ใช่โพสต์จริง")}</p>`;

function inline(text){
  return String(text).split(/(!?\[[^\]\n]+\]\([^\s)]+\)|\*\*[^*\n]+\*\*|`[^`\n]+`)/g).map(t=>{
    if(t.startsWith("**")&&t.endsWith("**"))return "<strong>"+esc(t.slice(2,-2))+"</strong>";
    if(t.startsWith("`")&&t.endsWith("`"))return "<code>"+esc(t.slice(1,-1))+"</code>";
    const m=t.match(/^(!?)\[([^\]]+)\]\(([^\s)]+)\)$/);
    if(m){const [,img,caption,url]=m;if(img&&mediaPath(url))return `<img class="article-image" src="${esc(url)}" alt="${esc(caption)}" loading="lazy">`;if(!img&&(mediaPath(url)||/^https?:\/\//i.test(url)))return `<a href="${esc(url)}">${esc(caption)}</a>`;}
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
  return image?`<img class="journal-cover-image" src="${esc(image)}" alt="" loading="lazy" decoding="async">`:`<div class="cover-art" data-cover="${esc(p.category)}"><span class="cover-decoration" aria-hidden="true">${esc(p.symbol||(p.category==="comics"?"EP":"WE"))}</span><span class="cover-label">${esc(p.series||p.author)}</span><strong class="cover-big">${esc(p.symbol||(p.episode?"EP."+p.episode:"WE"))}</strong><span class="cover-sub">${field(p,"topic")}</span></div>`;
}

function card(p){
  const search=[p.title_en,p.title_th,p.topic_en,p.topic_th,p.summary_en,p.summary_th,p.author,...(p.tags||[])].filter(Boolean).join(" ");
  return `<a class="story-card" href="${href(p)}" data-category="${esc(p.category)}" data-search="${esc(search)}"><div class="story-card-cover">${cover(p)}</div><div class="story-card-copy"><span class="story-category">${label(p)}</span><strong class="story-card-title">${field(p,"title")}</strong><span class="story-card-excerpt">${field(p,"summary")}</span><span class="story-card-footer"><time datetime="${p.date}">${p.date}</time> · ${tr("Read more","อ่านต่อ")} ↗</span></div></a>`;
}

function feature(p){
  return p?`<a class="featured-story" href="${href(p)}"><div class="featured-cover">${cover(p)}</div><div class="featured-copy"><span class="story-category">${label(p)}</span><h3>${field(p,"title")}</h3><p>${field(p,"summary")}</p><span class="journal-link">${tr("Read story","อ่านเรื่องราว")} ↗</span></div></a>`:empty();
}

function shell(title,description,body,{preview=false}={}){
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="description" content="${esc(description)}">${preview?'<meta name="robots" content="noindex, nofollow">':""}<title>${esc(title)} · WolvEden</title><link rel="icon" href="/Logo2.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link href="https://fonts.googleapis.com/css2?family=Chakra+Petch:wght@500;700&family=IBM+Plex+Sans+Thai:wght@400;500&display=swap" rel="stylesheet"><link rel="stylesheet" href="/css/journal.css"><script defer src="/js/site.js"></script></head><body class="journal-site" data-page="journal">${nav()}<div class="top"><button class="language-button" id="languageButton" type="button" aria-label="Switch language">ไทย</button></div><main>${body}</main><footer class="journal-footer"><div class="journal-container">© 2026 WolvEden Production <a href="/">${tr("Back to WolvEden","กลับหน้า WolvEden")}</a></div></footer></body></html>`;
}

function journalPage(posts,demo,preview){
  const filters=[["all","All","ทั้งหมด"],...Object.entries(categories).map(([key,v])=>[key,...v])];
  return shell("Journal","Stories, comics and game development notes",`<header class="journal-page-hero"><div class="journal-container journal-hero-layout"><div><span class="journal-kicker">STORIES / FROM OUR DEN</span><h1 class="journal-heading">Journal<span class="accent">.</span></h1><p class="journal-intro">${tr("Comics, game development notes, and small stories from the people behind WolvEden.","รวมการ์ตูน บันทึกพัฒนาเกม และเรื่องราวเล็ก ๆ จากทีม WolvEden")}</p>${demo?notice():""}</div><div class="journal-orbit" aria-hidden="true"><span>WE</span></div></div></header><div class="journal-container journal-body"><section><h2>${tr("Featured story","เรื่องแนะนำ")}</h2>${feature(posts.find(p=>p.featured)||posts[0])}</section><section class="archive-section"><a class="journal-link" href="/journal/comics/">${tr("Explore Woona Comics","ดู Woona Comics ทุกตอน")} ↗</a><div class="journal-filter-bar"><h2>${tr("Explore the journal","สำรวจเรื่องราว")}</h2><input class="journal-search" id="journalSearch" type="search" aria-label="Search journal" data-label-en="Search journal" data-label-th="ค้นหาโพสต์" placeholder="Search stories…" data-placeholder-en="Search stories…" data-placeholder-th="ค้นหาเรื่องราว…"></div><div class="category-filters">${filters.map(([key,en,th])=>`<button type="button" data-filter="${key}" aria-pressed="${key==="all"}">${tr(en,th)}</button>`).join("")}</div><p id="resultsCount" class="filter-results" aria-live="polite"></p><div id="archiveGrid" class="story-grid">${posts.map(card).join("")}</div><p id="archiveEmpty" class="empty-state"${posts.length?" hidden":""}>${tr("No matching stories.","ไม่พบเรื่องที่ตรงกับคำค้น")}</p></section></div>`,{preview});
}

function comicsPage(posts,demo,preview){
  const comics=posts.filter(p=>p.category==="comics");
  return shell("Woona Comics","GameDevMew comic series",`<div class="journal-container"><header class="series-head"><div><div class="breadcrumbs"><a href="/journal/">Journal</a> / GameDevMew Comics</div><span class="journal-kicker">SERIES / FOUR PANELS</span><h1 class="journal-heading">Woona <span class="accent">Comics.</span></h1><p class="journal-intro">${tr("A four-panel series about the small surprises of making games.","การ์ตูนสี่ช่องว่าด้วยเรื่องที่คนทำเกมเจอในแต่ละวัน")}</p>${demo?notice():""}</div><div class="series-visual">${comics.length?cover(comics[0]):'<div class="cover-art"><strong class="cover-big">WE</strong></div>'}</div></header><section class="journal-body"><h2>${tr("Episodes","ตอนทั้งหมด")} · ${comics.length}</h2><div class="story-grid">${comics.map(card).join("")||empty()}</div></section></div>`,{preview});
}

function bodies(p){
  return `<div data-content-lang="en" lang="${p.body_en?"en":"th"}">${!p.body_en&&p.body_th?'<p class="journal-muted">Available in Thai.</p>':""}${markdown(p.body_en||p.body_th)}</div><div data-content-lang="th" lang="${p.body_th?"th":"en"}" hidden>${markdown(p.body_th||p.body_en)}</div>`;
}

function postPage(p,posts,preview){
  const comic=p.category==="comics";
  const series=posts.filter(x=>x.category==="comics"&&x.series===p.series).sort((a,b)=>a.episode-b.episode);
  const i=series.findIndex(x=>x.route===p.route);
  const step=(x,en,th)=>x?`<a class="reader-btn" href="${href(x)}">${tr(en,th)} · EP.${x.episode}</a>`:"<span></span>";
  const image=(url,alt)=>`<a href="${esc(url)}"><img class="comic-real-image" src="${esc(url)}" alt="${esc(alt)}"></a>`;
  const art=p.comic_image?`<div data-content-lang="th" hidden>${image(p.comic_image,p.alt_th)}</div><div data-content-lang="en">${image(p.comic_image_en||p.comic_image,p.alt_en||p.alt_th)}${!p.comic_image_en?'<p class="journal-muted">Original Thai artwork</p>':""}</div>`:`<div class="comic-paper">${[1,2,3,4].map(n=>`<div class="comic-panel"><small>0${n}</small>${tr("Artwork placeholder","พื้นที่ภาพตัวอย่าง")}</div>`).join("")}</div>`;
  return shell(p.title_en||p.title_th,p.summary_en||p.summary_th,`<header class="reader-header journal-container"><div class="breadcrumbs"><a href="/journal/">Journal</a>${comic?` / <a href="/journal/comics/">${esc(p.series)}</a>`:""}</div><span class="journal-kicker">${esc(p.series||p.author)}</span><h1 class="journal-heading">${field(p,"title")}</h1><p class="journal-intro">${p.topic_en||p.topic_th?field(p,"topic"):field(p,"summary")}</p><p class="reader-info">${label(p)} · ${esc(p.author)} · <time datetime="${p.date}">${p.date}</time>${(p.tags||[]).map(t=>" · "+esc(t)).join("")}</p>${p.demo?notice():""}</header><div class="reader-container">${comic?art:`<div class="article-cover">${cover(p)}</div>`}<article class="article-body">${bodies(p)}</article>${comic?`<nav class="reader-actions" aria-label="Episode navigation">${step(series[i-1],"← Previous","← ตอนก่อนหน้า")}<a class="reader-btn" href="/journal/comics/">${tr("All comics","ทุกตอน")}</a>${step(series[i+1],"Next →","ตอนถัดไป →")}</nav>`:`<a class="journal-link" href="/journal/">← ${tr("Back to Journal","กลับไปหน้า Journal")}</a>`}</div>`,{preview});
}

export function integrateHome(html,posts,demo,preview){
  const contact='<section class="section contact-section" id="contact">';
  if(!html.includes(contact)||!html.includes("</head>")||!html.includes('<body data-scene="hero">'))throw Error("Homepage integration anchors changed; review index.html");
  const section=`<section id="latest" class="section latest-section"><div class="wrap"><div class="latest-header"><div><span class="journal-kicker">WOLVEDEN JOURNAL</span><h2>${tr("Latest from the Den","เรื่องล่าสุดจากสตูดิโอ")}</h2><p>${tr("A few things we are making, learning, and sharing.","เรื่องราวเล็ก ๆ จากสิ่งที่เราสร้าง เรียนรู้ และแบ่งปัน")}</p></div><a class="journal-link" href="/journal/">${tr("All stories","อ่านทั้งหมด")} ↗</a></div><div class="story-grid">${posts.slice(0,3).map(card).join("")||empty()}</div>${demo?notice():""}</div></section>`;
  return html.replace('src="https://wolveden.com/Logo2.png"','src="/Logo2.png"').replace("</head>",()=>`<link rel="stylesheet" href="/css/journal.css"><script defer src="/js/site.js"></script>${preview?'<meta name="robots" content="noindex, nofollow">':""}</head>`).replace('<body data-scene="hero">',()=>'<body data-scene="hero" data-page="home">'+nav(true)).replace(contact,()=>section+contact);
}

export function buildPages(home,posts,{demo=false,preview=false}={}){
  preview=preview||demo;
  return [{route:"",html:integrateHome(home,posts,demo,preview)},{route:"journal/",html:journalPage(posts,demo,preview)},{route:"journal/comics/",html:comicsPage(posts,demo,preview)},...posts.map(p=>({route:p.route,html:postPage(p,posts,preview)}))];
}
