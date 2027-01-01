(()=>{
 const photos=[
  "https://commons.wikimedia.org/wiki/Special:FilePath/Stadium_Narodna_armia_Sofia.gif?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska-Armija-Stadion.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armiya_CSKA.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_armiya_stadium,_sector_A.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Bulgarian_Army_Stadium_Gate.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armija_2017.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armija_2017-1.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/CSKA-Fans-Balgarska-Armia-Stadium.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/CSKA_Sofia,_31-10-2026.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/New_Bulgarian_Army_Stadium_31-10-2026.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/StadionBalgarskaArmia.jpg?width=1600",
  "https://commons.wikimedia.org/wiki/Special:FilePath/Substitutes'_bench,_%22Bulgarian_Army%22_Stadium,_Sofia,_Bulgaria.jpg?width=1600"
 ];
 const path=location.pathname.toLowerCase();
 const page=path.endsWith('/quiz.html')?'quiz':path.endsWith('/news.html')?'news':path.endsWith('/games.html')?'games':path.endsWith('/stadium.html')?'stadium':path.endsWith('/matchday.html')?'matchday':'home';
 document.body.dataset.radarPage=page;
 const main=document.querySelector('main');if(main)main.style.setProperty('background','transparent','important');
 // Each section, including tickets, has its own CSKA photo rotation.
 const pools={home:[8,10,7,9],stadium:[10,1,8],matchday:[7,5],quiz:[0,2],news:[3,4],games:[6,11]};
 const pool=pools[page]||[];
 let previous=-1;
 try{const saved=sessionStorage.getItem("radar:last-photo:"+page);previous=saved===null?-1:Number(saved);}catch(_){}
 const choices=pool.filter(n=>n!==previous);
 const first=choices[Math.floor(Math.random()*choices.length)]??pool[0];
 if(pool.length){try{sessionStorage.setItem("radar:last-photo:"+page,String(first));}catch(_){}}
 const sequence=pool.length?[first,...pool.filter(n=>n!==first)]:[];
 const makeRotator=host=>{
  if(!host||host.querySelector(':scope > .radar-photo-rotator')||!sequence.length)return;
  const old=host.querySelector(':scope > .slides');if(old)old.remove();
  host.style.position='relative';host.style.isolation='isolate';
  const layer=document.createElement('div');layer.className='radar-photo-rotator';layer.setAttribute('aria-hidden','true');layer.style.cssText='position:absolute;inset:0;z-index:0;overflow:hidden;pointer-events:none';
  sequence.forEach((index,i)=>{
   const img=document.createElement('img');img.src=photos[index];img.alt='';img.decoding='async';img.style.cssText='position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block';
   if(i===0){img.fetchPriority="high";img.loading="eager";}else if(i===1){img.fetchPriority="high";img.loading="eager";}else{img.loading="lazy";}
   img.style.setProperty('--photo-index',i);layer.append(img);
  });
  host.prepend(layer);
  // Only transition between frames that have actually loaded.
  const frames = Array.from(layer.children);
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let current;
  function show(frame) {
   frame.style.setProperty('opacity','1','important');
   if(current) current.style.setProperty('opacity','0','important');
   current = frame;
  }
  for(const frame of frames){
   frame.style.setProperty('animation','none','important');
   frame.style.setProperty('opacity','0','important');
   frame.style.transition='opacity 1.5s ease-in-out';
   frame.style.willChange='auto';
   frame.loading='eager';
   const ready=()=>{if(!current && frame.naturalWidth) show(frame)};
   if(frame.complete) ready(); else frame.addEventListener('load',ready,{once:true});
  }
  setInterval(()=>{
   if(document.hidden || motion.matches || navigator.connection?.saveData) return;
   const loaded=frames.filter(frame=>frame.complete && frame.naturalWidth);
   if(loaded.length>1) show(loaded[(loaded.indexOf(current)+1)%loaded.length]);
  },7500);
 };
 const hero=document.querySelector('header.hero,header.band.hero,header.ph,.hero');
 if(hero)makeRotator(hero);
 if(page!=="home")document.querySelectorAll('.slides').forEach(slides=>makeRotator(slides.parentElement));

 // Reuse the News blur reveal on cards and sections throughout the site.
 const targets=[...document.querySelectorAll('main .rv,main .story,main .game,main .stat,main .card,main .panel,main .photo,main .fan-card')];
 const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 targets.forEach((el,i)=>{el.classList.add('radar-story-reveal');el.style.setProperty('--story-order',Math.min(i,10));});
 if(reduce||!('IntersectionObserver'in window)){targets.forEach(el=>el.classList.add('is-visible'));}
 else{
  const io=new IntersectionObserver(entries=>entries.forEach(entry=>{
   if(entry.isIntersecting){entry.target.classList.add('is-visible');io.unobserve(entry.target);}
  }),{threshold:.1,rootMargin:'0px 0px -30px 0px'});
  targets.forEach(el=>io.observe(el));
 }
})();
