(()=> {
 // Older installed copies can still contain the retired match strip.
 if (["stadium.html", "matchday.html"].includes(location.pathname.split("/").pop())) {
  const hideLegacyStrip = () => document.querySelectorAll('body > aside.radar-next').forEach(el => { el.style.setProperty('display','none','important'); });
  hideLegacyStrip();
  window.addEventListener('pageshow', hideLegacyStrip);
 }
 const links=[
  {href:"./",id:"home",label:"Билети",icon:'<path d="M3 9a2 2 0 0 0 0 6v3a1 1 0 0 0 1 1h16a1 1 0 0 0 1-1v-3a2 2 0 0 0 0-6V6a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1z"/><path d="M14 5v14" stroke-dasharray="2 2"/>'},
  {href:"stadium.html?v=51",id:"stadium",label:"Стадионът",icon:'<ellipse cx="12" cy="12" rx="10" ry="7"/><ellipse cx="12" cy="12" rx="5" ry="3"/><path d="M12 5v14"/>'},
  {href:"matchday.html?v=51",id:"matchday",label:"В деня на мача",icon:'<circle cx="12" cy="12" r="9"/><path d="m14.8 9.2-2 5.6-5.6 2 2-5.6 5.6-2Z"/><path d="M12 3v2M21 12h-2M12 21v-2M3 12h2"/>'},
  {href:"quiz.html",id:"quiz",label:"Въпрос на деня",icon:'<circle cx="12" cy="12" r="9"/><path d="M9.6 9a2.5 2.5 0 1 1 4.3 1.7c-1.1 1.1-1.9 1.4-1.9 3"/><path d="M12 17.5h.01"/>'},
  {href:"news.html",id:"news",label:"Новини",icon:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 7h8M8 11h8M8 15h4M16 15h.01"/>'},
  {href:"games.html",id:"games",label:"Игри",icon:'<path d="M7 8h10a4 4 0 0 1 3.8 5l-1 3a2 2 0 0 1-3.3.8L14 14H10l-2.5 2.8a2 2 0 0 1-3.3-.8l-1-3A4 4 0 0 1 7 8Z"/><path d="M7 11v4M5 13h4M16 12h.01M18 14h.01"/>'}
 ];
 const path=location.pathname.toLowerCase();
 const current=path.endsWith("/stadium.html")?"stadium":path.endsWith("/matchday.html")?"matchday":path.endsWith("/quiz.html")?"quiz":path.endsWith("/news.html")?"news":path.endsWith("/games.html")?"games":"home";
 document.querySelectorAll("nav.nav, nav.site-nav, header .site-nav, .site-shell").forEach(el=>el.remove());
 const oldNewsChip=document.querySelector('a.chip[href="news.html"]');if(oldNewsChip)oldNewsChip.remove();
 const shell=document.createElement("div");shell.className="radar-site-shell";
 const inner=document.createElement("div");inner.className="radar-site-shell-inner";
 const brand=document.createElement("a");brand.className="radar-site-brand";brand.href="./";brand.setAttribute("aria-label","Армейски радар – начало");
 const logo=document.createElement("img");logo.src="icon-192.png";logo.alt="";brand.append(logo);
 const nav=document.createElement("nav");nav.className="radar-site-nav";nav.setAttribute("aria-label","Основни раздели");
 links.forEach(item=>{
  const a=document.createElement("a");a.href=item.href;a.title=item.label;a.setAttribute("aria-label",item.label);
  a.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+item.icon+'</svg><span class="radar-sr">'+item.label+'</span>';
  if(item.id===current)a.setAttribute("aria-current","page");
  nav.append(a);
 });
 inner.append(brand,nav);shell.append(inner);document.body.prepend(shell);
})();
// Mark internal section changes so destination pages skip the cold-start screen.
document.addEventListener("click",e=>{const a=e.target.closest("a[href]");if(!a||a.target==="_blank"||e.defaultPrevented)return;try{const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname!==location.pathname)sessionStorage.setItem("radar:skipBoot","1")}catch(_){}},true);
// Sync only completion dates for this browser's existing push subscription.
(() => {
  const info=document.createElement("div");
  info.style.cssText="position:relative;text-align:center;padding:20px 14px calc(35px + env(safe-area-inset-bottom));background:#100d10;color:#eee;font:14px/1.8 system-ui;overflow-wrap:anywhere";
  info.innerHTML='Независим фенски проект без връзка с ПФК ЦСКА София<br><a style="color:inherit" href="privacy.html">Поверителност</a> · <a style="color:inherit" href="terms.html">Условия и снимки</a> · <a style="color:inherit" href="mailto:alexandar.photography.bg@gmail.com">Контакт</a>';
  document.body.append(info);
  if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
  const sofia = new Intl.DateTimeFormat("sv-SE", {timeZone:"Europe/Sofia",dateStyle:"short"});
  async function syncQuiz(event) {
    try {
      const choice=localStorage.getItem("radar:quiz-choice"); if(!choice)return;
      const today = sofia.format(new Date());
      const history = JSON.parse(localStorage.getItem("armyQuizHistory:v1") || "[]");
      const day = event?.detail === today ? today : history.map(item => item.date).sort().pop();
      if (!day || day > today || Date.parse(day) < Date.parse(today)-86400000) return;
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (!sub || sub.endpoint.slice(-24)!==choice || localStorage.getItem("radar:quiz-synced") === day + sub.endpoint.slice(-24)) return;
      const {endpoint,keys} = sub.toJSON();
      const res = await fetch("https://armeyski-radar-push.tatibatito.workers.dev/quiz-complete", {
        method:"POST", headers:{"Content-Type":"application/json"}, keepalive:true,
        body:JSON.stringify({endpoint,auth:keys.auth,day})
      });
      if (res.ok) localStorage.setItem("radar:quiz-synced",day + endpoint.slice(-24));
    } catch { /* Retry from the saved history when the app returns online. */ }
  }
  window.addEventListener("radar:quiz-finished",syncQuiz);
  window.addEventListener("radar:quiz-choice",syncQuiz);
  window.addEventListener("online",syncQuiz);
  window.addEventListener("pageshow",syncQuiz);
})();
