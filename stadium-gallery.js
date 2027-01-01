(()=>{
 const photos=["https://commons.wikimedia.org/wiki/Special:FilePath/Stadium_Narodna_armia_Sofia.gif?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska-Armija-Stadion.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armiya_CSKA.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_armiya_stadium,_sector_A.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Bulgarian_Army_Stadium_Gate.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armija_2017.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Balgarska_Armija_2017-1.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/CSKA-Fans-Balgarska-Armia-Stadium.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/CSKA_Sofia,_31-10-2026.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/New_Bulgarian_Army_Stadium_31-10-2026.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/StadionBalgarskaArmia.jpg?width=1600","https://commons.wikimedia.org/wiki/Special:FilePath/Substitutes'_bench,_\"Bulgarian_Army\"_Stadium,_Sofia,_Bulgaria.jpg?width=1600"];
 const path=location.pathname.toLowerCase();
 const page=path.endsWith('/quiz.html')?'quiz':path.endsWith('/news.html')?'news':path.endsWith('/games.html')?'games':path.endsWith('/stadium.html')?'stadium':path.endsWith('/matchday.html')?'matchday':'home';
 document.body.dataset.radarPage=page;
 const orders={
  home:[8,7,9,10,5,6,1,2,3,4,0,11],
  stadium:[10,8,7,9,5,6,1,2,3,4,0,11],
  matchday:[7,8,9,5,6,10,1,2,3,4,0,11],
  quiz:[0,1,2,3,4,5,6,7,8,9,10,11],
  news:[8,7,10,9,5,6,1,2,3,4,0,11],
  games:[7,5,8,9,10,6,1,2,3,4,0,11]
 };
 const sequence=orders[page]||orders.home;
 const makeRotator=(host)=>{
  if(!host||host.querySelector(':scope > .radar-photo-rotator'))return;
  const old=host.querySelector(':scope > .slides');if(old)old.remove();
  const layer=document.createElement('div');layer.className='radar-photo-rotator';layer.setAttribute('aria-hidden','true');
  sequence.forEach((index,i)=>{const img=document.createElement('img');img.src=photos[index];img.alt='';img.decoding='async';if(i>1)img.loading='lazy';img.style.setProperty('--photo-index',i);layer.append(img)});
  host.prepend(layer);
 };
 const hero=document.querySelector('header.hero,header.band.hero,header.ph,.hero');
 if(hero)makeRotator(hero);
 document.querySelectorAll('.slides').forEach(slides=>makeRotator(slides.parentElement));
 if(page==='news'){
  const cards=[...document.querySelectorAll('.story')];
  cards.forEach((card,i)=>{card.classList.add('radar-story-reveal');card.style.setProperty('--story-order',i)});
  if('IntersectionObserver' in window){const io=new IntersectionObserver(entries=>entries.forEach(entry=>{if(entry.isIntersecting){entry.target.classList.add('is-visible');io.unobserve(entry.target)}}),{threshold:.12,rootMargin:'0px 0px -35px 0px'});cards.forEach(card=>io.observe(card));}
  else cards.forEach(card=>card.classList.add('is-visible'));
 }
})();
