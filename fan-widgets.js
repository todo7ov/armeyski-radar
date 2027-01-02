(function(){
 const el=id=>document.getElementById(id);
 if(!el("fan-widget"))return;
 let day=Math.floor(Date.now()/86400000),feed=null,gallery=[],index=0;
 function photo(){if(!gallery.length)return;const p=gallery[index];el("fanImage").src=p.path;el("fanImage").alt=p.title;el("fanImage").hidden=false;el("fanCaption").textContent=p.title;el("fanCaption").href="terms.html#photo-"+p.id;}
 function daily(){
  if(!feed)return;
  const fact=feed.facts[day%feed.facts.length];el("dailyFact").textContent=fact.text;el("factSource").href=fact.source;el("factSource").hidden=false;
  gallery=feed.gallery;index=day%gallery.length;photo();
 }
 el("fanPrev").onclick=()=>{if(gallery.length){index=(index+gallery.length-1)%gallery.length;photo()}};
 el("fanNext").onclick=()=>{if(gallery.length){index=(index+1)%gallery.length;photo()}};
async function loadFeed(){
  try{
    const r=await fetch("widget-feed.json");if(!r.ok)throw Error();
    const fresh=await r.json();if(!fresh.facts.length||!fresh.gallery.length)throw Error();
    feed=fresh;daily();
  }catch(e){el("dailyFact").textContent="Данните временно не се зареждат.";}
}

loadFeed();
 setInterval(()=>{const now=Math.floor(Date.now()/86400000);if(now!==day){day=now;daily();}},60000);
})();
