import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";

const base = "https://todo7ov.github.io/armeyski-radar/";
const pages = ["", "stadium.html", "matchday.html", "quiz.html", "games.html", "scenarios.html", "widgets.html", "privacy.html", "terms.html"];
const viewports = [
  {name:"phone-360",width:360,height:800},
  {name:"phone-390",width:390,height:844},
  {name:"tablet-768",width:768,height:1024},
  {name:"desktop-1365",width:1365,height:900}
];
const evidence = "visual-audit";
fs.mkdirSync(evidence,{recursive:true});
const browser = await chromium.launch({headless:true});
const issues = [];
const report = [];

try {
  for (const route of pages) {
    for (const viewport of viewports) {
      const page = await browser.newPage({viewport:{width:viewport.width,height:viewport.height},deviceScaleFactor:1});
      const consoleErrors = [];
      page.on("pageerror",error=>consoleErrors.push(error.message));
      page.on("console",message=>{if(message.type()==="error"&&!/Failed to load resource|net::ERR_|ERR_BLOCKED_BY_CLIENT|favicon/i.test(message.text()))consoleErrors.push(message.text());});
      const url = base + route;
      let status = 0;
      try {
        const response = await page.goto(url,{waitUntil:"domcontentloaded",timeout:35000});
        status = response?.status() ?? 0;
        if (!response || !response.ok()) issues.push({route,viewport:viewport.name,type:"http",detail:"HTTP "+status});
        await page.evaluate(()=>Promise.race([document.fonts.ready.then(()=>true),new Promise(resolve=>setTimeout(()=>resolve(false),3000))]));
        await page.waitForFunction(()=>{const boot=document.getElementById("radar-boot");return !boot||boot.classList.contains("is-done");},{timeout:12000}).catch(()=>{});
        await page.waitForTimeout(700);
        const result = await page.evaluate(()=>{
          const visible = el => {
            const r=el.getBoundingClientRect(),s=getComputedStyle(el);
            return r.width>0&&r.height>0&&s.display!=="none"&&s.visibility!=="hidden"&&Number(s.opacity)!==0;
          };
          const selectors = "h1,h2,h3,p,button,.site-nav a,.status,.chip,.livechip,td,th,label";
          const textIssues=[];
          for (const el of document.querySelectorAll(selectors)) {
            if (!visible(el)) continue;
            const r=el.getBoundingClientRect(),s=getComputedStyle(el);
            const text=(el.innerText||el.getAttribute("aria-label")||"").trim().replace(/\s+/g," ").slice(0,90);
            if (r.left < -2 || r.right > innerWidth+2) {
              textIssues.push({kind:"text-outside-viewport",tag:el.tagName,cls:typeof el.className==="string"?el.className:"",text,left:Math.round(r.left),right:Math.round(r.right)});
            }
            if ((s.overflowX==="hidden"||s.overflowX==="clip") && el.scrollWidth>el.clientWidth+3) {
              textIssues.push({kind:"horizontal-text-clipping",tag:el.tagName,cls:typeof el.className==="string"?el.className:"",text,scrollWidth:el.scrollWidth,clientWidth:el.clientWidth});
            }
            if ((s.overflowY==="hidden"||s.overflowY==="clip") && el.scrollHeight>el.clientHeight+3) {
              textIssues.push({kind:"vertical-text-clipping",tag:el.tagName,cls:typeof el.className==="string"?el.className:"",text,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight});
            }
          }
          const nav=document.querySelector(".site-shell");
          const first=document.querySelector("header#top, body>main, body>header, .top");
          let navOverlap=null;
          if(nav&&first&&visible(nav)&&visible(first)){
            const a=nav.getBoundingClientRect(),b=first.getBoundingClientRect();
            if(b.top<a.bottom-2)navOverlap={navBottom:Math.round(a.bottom),contentTop:Math.round(b.top)};
          }
          return {
            viewportWidth:innerWidth,documentWidth:document.documentElement.scrollWidth,
            bodyWidth:document.body.scrollWidth,textIssues,navOverlap,
            missingImageAlt:[...document.images].filter(img=>!img.hasAttribute("alt")).map(img=>img.src),
            duplicateIds:(()=>{const ids=[...document.querySelectorAll("[id]")].map(e=>e.id);return [...new Set(ids.filter((id,i)=>ids.indexOf(id)!==i))]})()
          };
        });
        if (result.documentWidth>viewport.width+2 || result.bodyWidth>viewport.width+2) {
          issues.push({route,viewport:viewport.name,type:"horizontal-overflow",detail:{documentWidth:result.documentWidth,bodyWidth:result.bodyWidth,viewport:viewport.width}});
        }
        if(result.textIssues.length) issues.push({route,viewport:viewport.name,type:"text-layout",detail:result.textIssues});
        if(result.navOverlap) issues.push({route,viewport:viewport.name,type:"fixed-nav-overlap",detail:result.navOverlap});
        if(result.missingImageAlt.length) issues.push({route,viewport:viewport.name,type:"missing-image-alt",detail:result.missingImageAlt});
        if(result.duplicateIds.length) issues.push({route,viewport:viewport.name,type:"duplicate-ids",detail:result.duplicateIds});
        if(consoleErrors.length) issues.push({route,viewport:viewport.name,type:"browser-console",detail:consoleErrors.slice(0,8)});
        report.push({route,viewport:viewport.name,status,...result,consoleErrors});
        if(viewport.name==="phone-360"||viewport.name==="phone-390"||viewport.name==="desktop-1365"){
          const file=path.join(evidence,(route||"home").replace(/[^a-z0-9-]/gi,"_")+"-"+viewport.name+".png");
          await page.screenshot({path:file,fullPage:true,animations:"disabled",timeout:20000}).catch(()=>{});
        }
      } catch(error) {
        issues.push({route,viewport:viewport.name,type:"navigation-or-test-error",detail:error.message});
      } finally {
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
fs.writeFileSync(path.join(evidence,"report.json"),JSON.stringify({checkedAt:new Date().toISOString(),pages,viewports,issues,report},null,2));
console.log(JSON.stringify({pages:pages.length,viewports:viewports.length,checks:report.length,issueCount:issues.length,issues},null,2));
if(issues.length) process.exitCode=1;
