(()=>{
const get=id=>document.getElementById(id);
const plan=document.querySelector('.plan-view');
get('zoomPlan').onclick=e=>{e.target.textContent=plan.classList.toggle('zoom')?'Намали':'Увеличи'};
for(const b of document.querySelectorAll('#planTools [data-sector]'))b.onclick=()=>{
 const sector=plan.querySelector('[data-s="'+b.dataset.sector+'"]');
 sector.dispatchEvent(new MouseEvent('click',{bubbles:true}));
 if(innerWidth<901)get('panel').scrollIntoView({block:'center'});
};
const open=get('armyOpen'),panel=get('arena');
function fallback(){get('arenaHint').prepend('3D изгледът не се зареди. Отвори панорамата от връзката. ');panel.querySelector('canvas').style.display='none';panel.querySelector('.tools').remove()}
open.onclick=()=>{
 panel.hidden=!panel.hidden;open.setAttribute('aria-expanded',String(!panel.hidden));
 if(panel.hidden||panel.dataset.loaded)return;
 panel.dataset.loaded='1';
 const script=document.createElement('script');script.src='three.min.js';
 script.onerror=fallback;script.onload=()=>{try{build(window.THREE)}catch(e){console.error(e);fallback()}};
 document.head.append(script);
};
function build(T){
const canvas=panel.querySelector('canvas'),renderer=new T.WebGLRenderer({canvas,antialias:true});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.1,1200);
scene.background=new T.Color(0xbdd5e3);
scene.fog=new T.FogExp2(0xc3d6e0,.00095);
scene.add(new T.HemisphereLight(0xfffaff,0x939998,1.85));
const sun=new T.DirectionalLight(0xfff3dc,2.1);sun.position.set(-80,120,54);scene.add(sun);
const roof=new T.Group();scene.add(roof);
const matrix=new T.Object3D(),boxes=[],covers=[];
function box(x,y,z,w,h,d,color,angle=0,list=boxes){
 matrix.position.set(x,y,z);matrix.scale.set(w,h,d);matrix.rotation.y=angle;matrix.updateMatrix();
 list.push([matrix.matrix.clone(),new T.Color(color)]);
}
function batch(list,group,geometry=new T.BoxGeometry()){
 const mesh=new T.InstancedMesh(geometry,new T.MeshLambertMaterial(),list.length);
 list.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,c)});group.add(mesh);
}
box(0,-1,0,1200,1,1200,0x43583b);
box(0,-.4,0,159,.3,195,0x908e84);
box(0,-.2,0,82,.35,119,0x276839);
for(let i=0;i<20;i++)box(0,0,-49.875+i*5.25,68,.05,5.25,i%2?0x489545:0x539f49);
const white=0xffffff;
box(0,.05,0,68,.04,.18,white);
for(let i=0;i<80;i++){let a=i*Math.PI/40;box(9.15*Math.sin(a),.05,9.15*Math.cos(a),.76,.04,.17,white,a)}
for(const sign of [-1,1]){
 box(34*sign,.05,0,.18,.04,105,white);
 for(const [w,d] of [[68,0],[40.32,16.5],[18.32,5.5]]){
 box(0,.05,sign*(52.5-d),w,.04,.18,white);
 if(d)for(const j of [-1,1])box(j*w/2,.05,sign*(52.5-d/2),.18,.04,d,white);
 }
 box(0,.06,sign*41.5,.35,.04,.35,white);
 for(const j of [-1,1])box(j*3.66,1.22,sign*52.5,.15,2.44,.15,white);
 box(0,2.44,sign*52.5,7.47,.15,.15,white);
 for(let j=-18;j<=18;j++)box(j*.2,1.2,sign*54,.025,2.4,.025,white);
 for(let j=0;j<13;j++)box(0,j*.2,sign*54,7.32,.025,.025,white);
}
// Rounded rectangular bowl. Coordinates in metres, north at negative Z.
const edges=[];
for(let i=0;i<4;i++){
 const a=i*Math.PI/2,c=Math.cos(a),s=Math.sin(a),len=i%2?100:64;
 edges.push([s*32,c*50,a,len,false]);
 for(let j=0;j<14;j++)edges.push([(s+c)*32,(c-s)*50,a+(j+.5)*Math.PI/28,0,true]);
}
const letters=['100101110100100110','100101000101001001','100101000110001001','100101000110001111','100101000101001001','111101110100101001','000100000000000000'];
for(const [x,z,a,len,curve] of edges){
 const s=Math.sin(a),c=Math.cos(a);
 function strip(r,y,h,d,col,list=boxes){
 box(x+s*r,y,z+c*r,curve?2*(r+d/2)*Math.tan(Math.PI/56):len,h,d,col,a,list);
 }
 if(!(curve&&x<0&&z<0))for(let j=0;j<29;j++){
 const r=9+j*.81,y=.8+j*.455,n=curve?Math.round(r*.112/.52):Math.floor(len/.52);
 strip(r,y,.46,.83,0x726968);
 for(let k=0;k<n;k++){
 const u=(k-(n-1)/2)*.52;
 if(!curve&&k%24<2)continue;
 if(x<0&&!curve&&j>18)continue;
 if(!curve&&j>9&&j<16&&Math.abs(u%12)<1.25)continue;
 const row=letters[Math.floor((21-j)/2)],col=Math.floor((-u+14.4)/1.6);
 const light=x>0&&!curve&&row?.[col]==='1';
 box(x+s*r+c*u,y+.53,z+c*r-s*u,.47,.59,.39,light?white:j%3?0xc91026:0xb90920,a);
 }
 }
 strip(33,9,18,1,0x353639);
 for(let j=0;j<37;j++)strip(34,3+j*.46,.31,.7,[0x896e53,0xab9170,0x715c49,0x9a836b][j%4]);
 strip(22,20,.55,26,0xc1c6c9,covers);strip(9,20,.85,.5,0xe5e8e8,covers);
 strip(9,19.5,.22,.38,white,covers);
 const count=curve?1:Math.round(len/5);
 for(let i=0;i<count;i++){
 const u=((i+.5)/count-.5)*len;
 box(x+34.5*s+u*c,10,z+34.5*c-u*s,.28,20,.35,0x464344,a);
 box(x+22*s+u*c,20.45,z+22*c-u*s,.28,.5,26,0x888e91,a,covers);
 }
}
for(const side of [-1])for(let i=0;i<3;i++){
 const x=side<0?-67:58,y=3.3+i*4.4;
 box(x,y,0,3,4.35,side<0?49:99,0x35383c);
 for(let j=-7;j<=7;j++)box(x+(side<0?-1.55:1.55),y,j*3, .15,3.35,2.8,0x67818b);
}
for(let j=-15;j<=15;j++)box(-57,12.6,j*3,.5,4,2.86,0x475362);
for(let j=-15;j<=15;j++)box(-56.8,15,j*3,1,.35,3,0xe4e2dc);
box(0,15,-81,14,7,.6,0x151b26);
const trees=[];
for(let i=0;i<540;i++){
 const a=i*2.4,r=1.1+(i%43)/55,x=91*r*Math.sin(a),z=111*r*Math.cos(a),h=5+i%8;
 if(x<0&&Math.abs(z)<18)continue;
 box(x,h*.4,z,.7,h,.7,0x58422e);
 box(x,h,z,4+i%3,6,4+i%3,[0x305537,0x52713a,0x254735,0x597743][i%4],0,trees);
}
batch(trees,scene,new T.IcosahedronGeometry(1,1));batch(boxes,scene);batch(covers,roof);
let yaw=-1.05,angle=.72,dist=298,inside=false;
function draw(){
 if(!canvas.clientWidth)return;
 const d=dist/Math.min(1,camera.aspect);
 if(inside){camera.position.set(0,1.8,0);camera.lookAt(Math.sin(yaw),1.8+Math.tan(angle),Math.cos(yaw))}
 else{camera.position.set(d*Math.cos(angle)*Math.sin(yaw),d*Math.sin(angle)+7,d*Math.cos(angle)*Math.cos(yaw));camera.lookAt(0,7,0)}
 renderer.render(scene,camera);
}
new ResizeObserver(()=>{if(!canvas.clientWidth)return;camera.aspect=canvas.clientWidth/canvas.clientHeight;camera.updateProjectionMatrix();renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);draw()}).observe(canvas);
let drag;
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId)};
canvas.onlostpointercapture=()=>drag=null;
canvas.onpointermove=e=>{if(!drag)return;yaw+=(drag[0]-e.clientX)*.009;angle=T.MathUtils.clamp(angle+(e.clientY-drag[1])*.006,inside?-.45:.06,inside?.95:1.57);drag=[e.clientX,e.clientY];draw()};
const buttons=panel.querySelectorAll('button');
buttons.forEach((b,i)=>b.onclick=()=>{
 if(i<3){inside=i===2;angle=[.45,1.57,.14][i];yaw=[-1.23,0,1.57][i];dist=298;camera.fov=inside?82:42}
 if(i===3){roof.visible=!roof.visible;b.textContent=roof.visible?'Без козирка':'С козирка'}
 if(i===4||i===5)yaw+=(i===4?-.35:.35);
 if(i>=6)camera.fov=T.MathUtils.clamp(camera.fov+(i===6?-8:8),16,100);
 camera.updateProjectionMatrix();draw();
});
}
})();