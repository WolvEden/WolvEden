/* Shared Journal interactions; Home owns its original language switcher. */
(function siteClient(){
  const key="wdp_lang", home=document.body.dataset.page==="home", button=document.getElementById("languageButton");
  function apply(lang){
    document.querySelectorAll("[data-copy-en][data-copy-th]").forEach(n=>n.textContent=n.dataset[lang==="th"?"copyTh":"copyEn"]);
    document.querySelectorAll("[data-content-lang]").forEach(n=>n.hidden=n.dataset.contentLang!==lang);
    document.querySelectorAll("[data-placeholder-en]").forEach(n=>{n.placeholder=n.dataset[lang==="th"?"placeholderTh":"placeholderEn"];n.setAttribute("aria-label",n.dataset[lang==="th"?"labelTh":"labelEn"]);});
    document.querySelectorAll("[data-option-en]").forEach(n=>n.textContent=n.dataset[lang==="th"?"optionTh":"optionEn"]);
    filter();
  }
  const grid=document.getElementById("archiveGrid"),search=document.getElementById("journalSearch"),count=document.getElementById("resultsCount"),empty=document.getElementById("archiveEmpty");
  const buttons=[...document.querySelectorAll("[data-filter]")],cards=grid?[...grid.querySelectorAll("[data-category]")]:[];
  let category="all";
  function filter(){
    if(!grid)return;
    const needle=(search?.value||"").trim().toLocaleLowerCase();
    let shown=0;
    for(const c of cards){c.hidden=!(category==="all"||c.dataset.category===category)||!((c.dataset.search+" "+c.textContent).toLocaleLowerCase().includes(needle));if(!c.hidden)shown++;}
    if(count)count.textContent=document.documentElement.lang==="th"?`แสดง ${shown} จาก ${cards.length} โพสต์`:`Showing ${shown} of ${cards.length} posts`;
    if(empty)empty.hidden=shown>0;
  }
  buttons.forEach(b=>b.addEventListener("click",()=>{category=b.dataset.filter;buttons.forEach(x=>x.setAttribute("aria-pressed",String(x===b)));filter();}));
  search?.addEventListener("input",filter);
  const episodeSort=document.getElementById("episodeSort");
  const episodeGrid=document.getElementById("episodeGrid");
  episodeSort?.addEventListener("change",()=>{
    if(!episodeGrid)return;
    const direction=episodeSort.value==="asc"?1:-1;
    const episodes=[...episodeGrid.querySelectorAll("[data-episode]")];
    episodes.sort((a,b)=>direction*(Number(a.dataset.episode)-Number(b.dataset.episode)));
    episodes.forEach(episode=>episodeGrid.append(episode));
  });
  if(home){
    apply(document.documentElement.lang);
    document.addEventListener("wolveden:languagechange",e=>apply(e.detail?.language||document.documentElement.lang));
  }else{
    function setLanguage(lang){
      document.documentElement.lang=lang;
      if(button){button.textContent=lang==="th"?"EN":"ไทย";button.setAttribute("aria-label",lang==="th"?"Switch to English":"เปลี่ยนเป็นภาษาไทย");}
      try{localStorage.setItem(key,lang);}catch{}
      apply(lang);
    }
    let lang="en";try{if(localStorage.getItem(key)==="th")lang="th";}catch{}
    setLanguage(lang);
    button?.addEventListener("click",()=>setLanguage(document.documentElement.lang==="th"?"en":"th"));
  }
})();
