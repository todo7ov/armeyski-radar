(()=>{
 const get=id=>document.getElementById(id);
 const plan=document.querySelector('.plan-view'),open=get('armyOpen'),panel=get('arena');
 const canvas=panel.querySelector('canvas'),block=get('standBlock'),level=get('standLevel');
 const roofButton=panel.querySelector('[data-action="roof"]');
 const buttons=panel.querySelectorAll('[data-view]');
 const views={outside:'Отвън',top:'Отгоре',field:'Терен'};
 // Block ranges from the stadium's site and seat map. B6 and B7 have a separate entrance.
 const stands={
  A:['А',1,5,3],B:['Б',8,11,9],V:['В',12,16,14],G:['Г',17,22,20],AW:['Б',6,7,7]
 };
 let view='outside',viewer,loading;
 get('zoomPlan').onclick=e=>{e.target.textContent=plan.classList.toggle('zoom')?'Намали':'Увеличи'};
 for(const b of document.querySelectorAll('#planTools [data-sector]'))b.onclick=()=>{
  plan.querySelector('[data-s="'+b.dataset.sector+'"]').dispatchEvent(new MouseEvent('click',{bubbles:true}));
  if(innerWidth<901)get('panel').scrollIntoView({block:'center'});
 };
 get('panel').addEventListener('click',e=>{
  const visit=e.target.closest('[data-visit]');
  if(visit)show(visit.dataset.visit);
 });
 function load(){
  const engine=new Promise((resolve,reject)=>{
   const script=document.createElement('script');
   script.src='three.min.js';
   script.onload=()=>resolve(window.THREE);
   script.onerror=reject;
   document.head.append(script);
  });
  return Promise.all([engine,import('./arena-model.js?v=stands1')]).then(([T,model])=>{
   viewer=createViewer(T,model.createArena);
   applyView();
  }).catch(error=>{
   console.error(error);
   get('arenaControls').hidden=true;
   get('arenaHint').textContent='3D изгледът не се зареди на устройството. Избери трибуна от схемата по-долу.';
  });
 }
 function show(target){
  panel.hidden=false;
  open.setAttribute('aria-expanded','true');
  open.textContent='Скрий 3D изгледа';
  if(target)select(target);
  loading??=load();
  if(target)panel.focus({preventScroll:true});
  open.scrollIntoView({block:'start'});
 }
 open.onclick=()=>{
  if(panel.hidden)return show();
  panel.hidden=true;
  open.setAttribute('aria-expanded','false');
  open.textContent='Виж Армията · 3D';
 };
 function select(target){
  view=target;
  const stand=stands[view];
  get('seatOptions').hidden=!stand;
  if(stand){
   const [letter,first,last,center]=stand;
   block.replaceChildren();
   for(let i=first;i<=last;i++)block.add(new Option(letter+i,String(i)));
   block.value=String(center);
  }
  applyView();
 }
 function applyView(){
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.view===view));
  if(!viewer)return;
  get('where3d').textContent=views[view]||((view==='AW'?'Гости':'Сектор '+stands[view][0])+' · '+block.selectedOptions[0].text+' · '+level.selectedOptions[0].text);
  viewer.move(view,Number(block.value),Number(level.value));
 }
 for(const b of buttons)b.onclick=()=>select(b.dataset.view);
 level.onchange=block.onchange=applyView;
 for(const b of panel.querySelectorAll('[data-action]'))b.onclick=()=>viewer?.action(b.dataset.action);
 if(location.hash==='#arena')show();

 function createViewer(T,createArena){
  const renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
  const {scene,roof,eye}=createArena(T);
  const camera=new T.PerspectiveCamera(42,1,.08,1100);
  const clamp=T.MathUtils.clamp;
  let yaw,pitch,zoom,inside,frame,position;
  function draw(){
   frame=0;
   if(panel.hidden||!canvas.clientWidth)return;
   const aspect=camera.aspect;
   camera.near=inside ? .12 : 2;
   if(inside){
    camera.position.copy(position);
    camera.lookAt(position.x+Math.sin(yaw),position.y+Math.tan(pitch),position.z+Math.cos(yaw));
    const field=view==='field';
    camera.fov=2*Math.atan(Math.min(field ? .67 : .79,(field ? .82 : 1.04)/aspect)/zoom)*180/Math.PI;
   }else{
    const distance=(view==='top'?Math.max(236,184/aspect):Math.max(222,239/aspect+45))/zoom;
    camera.position.set(distance*Math.cos(pitch)*Math.sin(yaw),distance*Math.sin(pitch)+9,distance*Math.cos(pitch)*Math.cos(yaw));
    camera.lookAt(0,9,0);
    camera.fov=51;
   }
   camera.updateProjectionMatrix();
   renderer.render(scene,camera);
  }
  function invalidate(){if(!frame)frame=requestAnimationFrame(draw)}
  new ResizeObserver(()=>{
   if(!canvas.clientWidth||!canvas.clientHeight)return;
   camera.aspect=canvas.clientWidth/canvas.clientHeight;
   renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
   invalidate();
  }).observe(canvas);
  canvas.addEventListener('webglcontextrestored',invalidate);
  function move(id,n,h){
   zoom=1;
   inside=id==='field'||!!stands[id];
   if(inside){
    position=id==='field'?new T.Vector3(-23,1.7,0):eye(n,h);
    console.assert(Number.isFinite(position.lengthSq())&&position.y>0,'Невалидна позиция',id,n,h);
    yaw=Math.atan2(-position.x,-position.z);
    pitch=id==='field' ? .097 : -Math.atan2(position.y,Math.hypot(position.x,position.z))-.024;
   }else{
    yaw=id==='top'?0:-1.22;
    pitch=id==='top'?Math.PI/2-.0001:.77;
   }
   invalidate();
  }
  function scale(factor){zoom=clamp(zoom*factor,.78,inside?4:1.75);invalidate()}
  function rotate(dx,dy){
   yaw+=dx;
   pitch=clamp(pitch+dy,inside?-1.35:.045,inside?1.35:Math.PI/2-.0001);
   invalidate();
  }
  function action(key){
   if(key==='roof'){
    roof.visible=!roof.visible;
    roofButton.textContent=roof.visible?'Скрий покрива':'Покажи покрива';
    roofButton.setAttribute('aria-pressed',String(!roof.visible));
    invalidate();
   }else if(key==='in'||key==='out')scale(key==='in'?1.22:1/1.22);
   else rotate(({left:1,right:-1}[key]||0)*(inside?1:-1)*.32/zoom,({up:1,down:-1}[key]||0)*.15/zoom);
  }
  const pointers=new Map();
  const gap=()=>{const [a,b]=pointers.values();return Math.hypot(a.x-b.x,a.y-b.y)};
  canvas.onpointerdown=e=>{
   if(pointers.size>=2)return;
   canvas.setPointerCapture(e.pointerId);
   pointers.set(e.pointerId,e);
  };
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>pointers.delete(e.pointerId);
  canvas.onpointermove=e=>{
   const prev=pointers.get(e.pointerId);
   if(!prev)return;
   const before=pointers.size===2?gap():0;
   pointers.set(e.pointerId,e);
   if(pointers.size===2){
    if(before>0)scale(gap()/before);
   }else{
    const speed=2.4/(canvas.clientWidth*zoom);
    rotate((e.x-prev.x)*speed*(inside?1:-1),(e.y-prev.y)*speed);
   }
  };
  canvas.onkeydown=e=>{
   const key={ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down','+':'in','=':'in','-':'out'}[e.key];
   if(key){e.preventDefault();action(key)}
  };
  return {move,action};
 }
})();