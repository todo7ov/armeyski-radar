(function(){
 const el=id=>document.getElementById(id);
 if(!el("fan-widget"))return;
 let day=Math.floor(Date.now()/86400000),feed=null,gallery=[],index=0;
 function photo(){if(!gallery.length)return;const p=gallery[index];el("fanImage").src=p.path;el("fanImage").alt=p.title;el("fanImage").hidden=false;el("fanCaption").textContent=p.title;}
 function daily(){
  if(!feed)return;
  const fact=feed.facts[day%feed.facts.length];el("dailyFact").textContent=fact.text;el("factSource").href=fact.source;el("factSource").hidden=false;
  gallery=feed.gallery;index=day%gallery.length;photo();
 }
 el("fanPrev").onclick=()=>{if(gallery.length){index=(index+gallery.length-1)%gallery.length;photo()}};
 el("fanNext").onclick=()=>{if(gallery.length){index=(index+1)%gallery.length;photo()}};
 async function update(){
  try{
   const [feedResponse,dataResponse]=await Promise.all([
    fetch("widget-feed.json",{cache:"no-cache"}),
    fetch("data.json",{cache:"no-cache"})
   ]);
   if(!feedResponse.ok||!dataResponse.ok)throw Error();
   const [fresh,d]=await Promise.all([feedResponse.json(),dataResponse.json()]);
   if(!fresh.facts.length||!fresh.gallery.length)throw Error();
   if(!feed||JSON.stringify(feed)!==JSON.stringify(fresh)){feed=fresh;daily();}
   const m=d.match||{};
   const home=/цска/i.test(m.home||"")&&/българска армия/i.test(m.venue||"")&&!m.postponed&&Date.parse(m.kick)>Date.now();
   const cap=/лига на конференциите|уефа|шампионска лига|лига европа/i.test(m.comp||"")?feed.capacity.uefa:feed.capacity.league;
   const n=Number(d.estSold)||0;
   el("fanFill").style.width="0%";
   if(home&&n>0){const pct=Math.min(100,Math.round(n/cap*100));el("fanOccupancy").textContent=pct+"% · оценка за продадени билети ("+n.toLocaleString("bg-BG")+" от "+cap.toLocaleString("bg-BG")+")";el("fanFill").style.width=pct+"%";}
   else if(home){el("fanOccupancy").textContent="Домакинство · няма потвърдена бройка билети.";}
   else{el("fanOccupancy").textContent="Няма насрочено домакинство на „Българска армия“ с данни за запълване.";}
  }catch(e){if(!feed)el("dailyFact").textContent="Данните временно не се зареждат.";el("fanOccupancy").textContent="Няма връзка с актуалните данни.";}
 }
 update();
 setInterval(()=>{const now=Math.floor(Date.now()/86400000);if(now!==day){day=now;daily();}update();},60000);
})();
