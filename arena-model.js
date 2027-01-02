// Coordinates in metres, +X towards sector В, -Z towards sector Г.
// Plan and photos establish the layout, not the survey dimensions or individual seat numbers.
export function createArena(T){
 const scene=new T.Scene(),roof=new T.Group();
 scene.add(roof);
 const {PI,sin,cos,abs,min,max,floor}=Math;
 const V=T.Vector3,white=0xfafaf5,steel=0x8b9296,concrete=0xbeb9b3,black=0x20232b;
 let seed=1948;
 function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 scene.background=new T.Color(0xa6cdec);
 scene.fog=new T.FogExp2(0xdce9ee,.00115);
 scene.add(new T.HemisphereLight(0xfffcf8,0xb6b8c5,2.12));
 const sun=new T.DirectionalLight(0xfff3db,1.77);
 sun.position.set(-80,120,54);
 scene.add(sun);

 // Batch by geometry, not by seat or row. No individual scene node per spectator.
 const solid=new T.MeshLambertMaterial(),cube=new T.BoxGeometry();
 const batches=[];
 function batch(geom=cube,parent=scene,material=solid){
  const item={geom,parent,material,matrices:[],colors:[]};
  batches.push(item);
  return item;
 }
 const building=batch(),cover=batch(cube,roof);
 const glass=batch(cube,scene,new T.MeshLambertMaterial({transparent:true,opacity:.18,depthWrite:false}));
 const temp=new T.Object3D(),tint=new T.Color(),up=new V(0,1,0);
 function put(list,color){
  temp.updateMatrix();
  temp.matrix.toArray(list.matrices,list.matrices.length);
  tint.set(color).toArray(list.colors,list.colors.length);
 }
 function box(x,y,z,w,h,d,color,angle=0,list=building){
  temp.position.set(x,y,z);
  temp.scale.set(w,h,d);
  temp.rotation.set(0,angle,0);
  put(list,color);
 }
 function beam(a,b,size,color=steel,list=building){
  const dir=new V().subVectors(b,a);
  temp.position.lerpVectors(a,b,.5);
  temp.scale.set(size,dir.length(),size);
  temp.quaternion.setFromUnitVectors(up,dir.normalize());
  put(list,color);
 }
 // Continuous tapered panels on the curved parts of the bowl and roof.
 function sheets(parent,opacity=1){
  const points=[],colors=[];
  const geom=new T.BufferGeometry();
  const mat=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true,transparent:opacity<1,opacity,depthWrite:opacity===1});
  parent.add(new T.Mesh(geom,mat));
  return {
   quad(a,b,c,d,color){
    tint.set(color);
    for(const v of [a,b,c,a,c,d]){
     points.push(v.x,v.y,v.z);
     colors.push(tint.r,tint.g,tint.b);
    }
   },
   finish(){
    geom.setAttribute('position',new T.Float32BufferAttribute(points,3));
    geom.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    geom.computeVertexNormals();
   }
  };
 }
 const tiers=sheets(scene),canopy=sheets(roof),skylight=sheets(roof,.72);
 function texture(w,h,paint){
  const cv=document.createElement('canvas');
  cv.width=w;cv.height=h;
  paint(cv.getContext('2d'),w,h);
  const map=new T.CanvasTexture(cv);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=4;
  return map;
 }
 function plane(parent,w,h,map,x,y,z,angle=0,flat=false){
  const surface=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}));
  surface.position.set(x,y,z);
  surface.rotation.set(flat?-PI/2:0,angle,0);
  parent.add(surface);
  return surface;
 }
 const signs=new Map();
 function sign(text,w,h,x,y,z,a,bg='#b10b25',fg='#ffffff',parent=scene){
  const key=text+bg+fg+w+'/'+h;
  if(!signs.has(key))signs.set(key,texture(min(2048,Math.round(96*w/h)),96,(ctx,W,H)=>{
   ctx.fillStyle=bg;ctx.fillRect(0,0,W,H);
   ctx.font='bold 70px Arial';ctx.textAlign='center';ctx.textBaseline='middle';
   ctx.fillStyle=fg;ctx.fillText(text,W/2,H*.54,W*.94);
  }));
  plane(parent,w,h,signs.get(key),x,y,z,a);
 }

 const sky=texture(16,256,(ctx,w,h)=>{
  const g=ctx.createLinearGradient(0,0,0,h);
  g.addColorStop(0,'#4276b3');g.addColorStop(.33,'#70a7df');g.addColorStop(.48,'#d4e4ee');g.addColorStop(1,'#e1e9ee');
  ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
 });
 scene.add(new T.Mesh(new T.SphereGeometry(640,32,24),new T.MeshBasicMaterial({side:T.BackSide,map:sky,fog:false})));

 // One pitch texture keeps the markings flush even in the aerial view.
 const pitch=texture(1536,2048,(ctx,W,H)=>{
  ctx.scale(W/80,H/118);ctx.translate(40,59);
  ctx.fillStyle='#336d34';ctx.fillRect(-40,-59,80,118);
  for(let i=0;i<20;i++)for(let j=0;j<14;j++){
   ctx.fillStyle=['#63952f','#50822a','#568e2d','#487827'][i%2*2+j%2];
   ctx.fillRect(-34+j*68/14,-52.5+i*5.25,68/14+.012,5.27);
  }
  for(let i=0;i<95000;i++){
   ctx.fillStyle=i%2?'#ffffff0d':'#08190012';
   ctx.fillRect(random()*80-40,random()*118-59,.04+random()*.13,.09);
  }
  ctx.strokeStyle='#f6faf1';ctx.lineWidth=.135;
  function arc(x,y,r,start=0,end=2*PI){ctx.beginPath();ctx.arc(x,y,r,start,end);ctx.stroke()}
  ctx.strokeRect(-34,-52.5,68,105);ctx.fillStyle=ctx.strokeStyle;
  ctx.fillRect(-34,-.065,68,.13);arc(0,0,9.15);arc(0,0,.1);
  for(const s of [-1,1]){
   ctx.save();ctx.scale(1,s);ctx.translate(0,-52.5);
   ctx.strokeRect(-20.16,0,40.32,16.5);ctx.strokeRect(-9.16,0,18.32,5.5);
   arc(0,11,.1);const t=Math.asin(5.5/9.15);arc(0,11,9.15,t,PI-t);
   arc(-34,0,1,0,PI/2);arc(34,0,1,PI/2,PI);
   ctx.setLineDash([.68,.56]);ctx.strokeRect(-37.92,29.3,2.88,19);
   ctx.restore();
  }
  // Diffuse falloff near the boards.
  const g=ctx.createLinearGradient(-40,0,40,0);
  g.addColorStop(0,'#05180377');g.addColorStop(.17,'#05180300');g.addColorStop(.9,'#05180300');g.addColorStop(1,'#05180366');
  ctx.fillStyle=g;ctx.fillRect(-40,-59,80,118);
 });
 plane(scene,80,118,pitch,0,0,0,0,true);
 const shade=texture(512,512,(ctx,w,h)=>{
  ctx.fillStyle='#ffffff';ctx.fillRect(0,0,w,h);
  ctx.fillStyle='#979da5';ctx.fillRect(0,0,66,h);
  ctx.fillStyle='#717881';ctx.fillRect(0,0,39,h);
  ctx.fillStyle='#566064';ctx.fillRect(0,0,66,8);
  for(let i=0;i<h;i+=25){ctx.fillStyle='#777b7e';ctx.fillRect(39,i,27,1)}
  ctx.fillStyle='#80868e';ctx.fillRect(66,0,w-66,8);
 });
 const shadow=plane(roof,80,118,shade,0,.006,0,0,true);
 shadow.material.polygonOffset=true;
 shadow.material.polygonOffsetUnits=-2;
 shadow.material.blending=T.MultiplyBlending;
 shadow.material.transparent=true;shadow.material.depthWrite=false;
 // Goals, netting, corner flags and perimeter.
 for(const side of [-1,1]){
  box(side*40.68,-.08,0,1.35,.15,120,0xcac6b9);
  box(0,-.08,side*59.35,80,.15,.68,0xb7b7ad);
 }
 const net=[];
 function thread(x1,y1,z1,x2,y2,z2){net.push(x1,y1,z1,x2,y2,z2)}
 for(const s of [-1,1]){
  const front=s*52.5,rear=s*54.55;
  box(0,2.5,front,7.56,.12,.12,white);
  for(const j of [-1,1]){
   const x=j*3.72;
   box(x,1.22,front,.12,2.44,.12,white);
   box(j*4.12,1.41,s*54.85,.065,2.82,.065,steel);
   thread(x,2.44,rear,j*4.12,2.82,s*54.85);
   for(let i=0;i<=12;i++){
    const z=front+s*i*2.05/12;
    thread(x,0,z,x,2.44,z);
    thread(x,i*2.44/12,front,x,i*2.44/12,rear);
    if(j===1){
     thread(-3.72,i*2.44/12,rear,3.72,i*2.44/12,rear);
     thread(-3.72,2.44,z,3.72,2.44,z);
    }
   }
   box(j*34,.78,front,.04,1.56,.04,white);
   box(j*34.21,1.4,front,.42,.3,.025,0xe6222f);
  }
  for(let i=-20;i<=20;i++){
   const x=i*3.72/20;
   thread(x,2.44,front,x,2.44,rear);thread(x,2.44,rear,x,0,rear);
  }
  box(0,.43,s*57,74,.86,.14,black);
  if(s>0)box(38,.43,0,.14,.86,110,black);
  box(-38,.43,s*39,.14,.86,32,black);
  for(let i=-2;i<=2;i++){
   sign(i%2?'ЦСКА':'БЪЛГАРСКА АРМИЯ',8,.76,13*i,.45,s*56.91,s===1?PI:0,'#22232b');
   if(s>0||abs(i)===2)sign('ЦСКА   •   1948',8,.76,s*37.91,.45,21*i,-s*PI/2,'#242630');
  }
 }
 const netGeometry=new T.BufferGeometry();
 netGeometry.setAttribute('position',new T.Float32BufferAttribute(net,3));
 scene.add(new T.LineSegments(netGeometry,new T.LineBasicMaterial({color:white,transparent:true,opacity:.38})));

 // The seat profile faces local -Z. Fold-up backs and safety bars are used at the ends.
 function chair(fold){
  const vertices=[],colors=[],faces=[],uv=[];
  const profile=fold?[[.15,.17,.46],[.08,.24,.63],[.08,.54,.91],[.17,.77,1],[.22,.82,.89],[.25,.78,.6]]:
   [[-.22,.34,.31],[-.225,.4,.77],[.133,.39,.39],[.184,.73,.84],[.221,.78,1],[.246,.76,.66],[.206,.39,.42]];
  for(let i=0;i<profile.length;i++){
   const [z,y,c]=profile[i];
   for(const j of [-1,0,1]){
    const edge=abs(j),w=(!fold&&i===4) ? .19 : .224;
    vertices.push(j*w,y-edge*(i===4 ? .025 : .007),z-edge*(i>1 ? .066 : .018));
    colors.push(c,c,c);
    if(fold)uv.push((j+1)/2,y);
    const k=vertices.length/3-1;
    if(i>0&&j>-1)faces.push(k-4,k-3,k,k-4,k,k-1);
   }
  }
  // The seat shell is fixed to a central bracket on the precast step.
  const k=vertices.length/3,seatY=fold ? .29 : .38;
  for(const z of [.10,.19])for(const x of [-.045,.045]){
   vertices.push(x,0,z,x,seatY,z);
   colors.push(.23,.18,.18,.31,.24,.25);
   if(fold)uv.push(0,0,0,0);
  }
  faces.push(k,k+1,k+3,k,k+3,k+2,k+4,k+5,k+7,k+4,k+7,k+6);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(faces);geo.computeVertexNormals();
  const material=new T.MeshLambertMaterial({side:T.DoubleSide,vertexColors:true});
  if(fold){
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   material.map=texture(128,256,ctx=>{
    ctx.fillStyle='#fff';ctx.fillRect(0,0,128,256);
    ctx.globalCompositeOperation='destination-out';
    for(let i=12;i<=116;i+=13)for(let y=74;y<192;y+=13){
     ctx.beginPath();ctx.arc(i,y,3.8,0,PI*2);ctx.fill();
    }
   });
   material.alphaTest=.5;
  }
  return batch(geo,scene,material);
 }
 const seats=chair(false),folded=chair(true);
 const seatRed=[0xc82030,0xcb1b2b,0xc11827,0xd0222e,0xb9091e];
 function lettering(u,j){
  // Separate fields of white seats between the five access stairs in sector В.
  if(j<3||j>20||abs(u)>=36)return false;
  const i=floor((u+36)/18);
  const x=(u+27-18*i)/.51,y=20-j;
  if(i===0)return (y<=15&&(abs(x+9.5)<2.6||abs(x-8.5)<2.6))||
   (y>=13&&y<=15&&abs(x)<12)||(y>=14&&x>=8&&x<=12);
  if(i===1){
   if(y>15||x>10)return false;
   const d=Math.hypot((x-1)*.71,y-7.5);
   return d<8.6&&d>5&&(x<5||abs(y-7.5)>4.4);
  }
  if(i===2)return y<16&&(abs(x+10)<2.6||
   abs(x+8-abs(y-7)*2.24)<3.68);
  return y<16&&(abs(abs(x)-1-y*.665)<2.65||(y>=9&&y<=11&&abs(x)<8));
 }
 const rake=.44,tread=.81;
 const rise=j=>1.48+rake*j;
 const stands={
  A:{a:-PI/2,r:42,count:16,half:50,aisles:[-41,-30,-16,0,16,30,41]},
  V:{a:PI/2,r:42,count:24,half:50,aisles:[-36,-18,0,18,36]},
  G:{a:PI,r:60,count:27,half:32,aisles:[-26,-9,9,26]},
  B:{a:0,r:60,count:27,half:32,aisles:[-26,-9,9,26]}
 };
 // u increases from left to right as seen from the pitch.
 function point(a,r,y,u){return new V(sin(a)*r-cos(a)*u,y,cos(a)*r+sin(a)*u)}
 function part(a,r,y,u,w,h,d,color,list=building){
  box(sin(a)*r-cos(a)*u,y,cos(a)*r+sin(a)*u,w,h,d,color,a,list);
 }
 function railing(p,q,height,interval=2){
  const n=Math.ceil(p.distanceTo(q)/interval),offset=new V(0,height,0);
  beam(p.clone().add(offset),q.clone().add(offset),.045,0xd7d8d9);
  for(let j=0;j<=n;j++){
   const foot=new V().lerpVectors(p,q,j/n);
   beam(foot,foot.clone().add(offset),.041,0xc7c8c9);
  }
 }
 function port(a,r,u,number){
  const floorY=rise(6),depth=4.2;
  const xyz=point(a,r-.07,floorY+2.88,u);
  part(a,r+.06,floorY+1.24,u,2.7,2.52,.1,0x15151b);
  part(a,r+.04,floorY+2.85,u,3.8,.78,.12,0xbd132b);
  sign(number,3.35,.67,xyz.x,xyz.y,xyz.z,PI+a);
  for(const s of [-1,1]){
   part(a,r-depth/2,floorY+.47,u+s*1.35,.17,.94,depth,concrete);
   railing(point(a,r-depth,floorY+.95,u+s*1.35),point(a,r,floorY+.95,u+s*1.35),.24);
  }
  part(a,r-depth/2,floorY,u,2.56,.14,depth,0x8e8881);
 }
 for(const [id,{a,r,count,half,aisles}] of Object.entries(stands)){
  const end=id==='G'||id==='B';
  const base=(radius,y,u,w,h,d,color)=>part(a,radius,y,u,w,h,d,color);
  if(id==='A'){
   for(const side of [-1,1])base(r-.66,.71,side*(half+2.5)/2,half-2.5,1.5,.52,concrete);
  }else base(r-.66,.71,0,half*2,1.5,.52,concrete);
  for(let j=0;j<count;j++){
   const y=rise(j),radius=r+j*tread;
   const cut=j>=6&&j<=11;
   // Break the precast treads at the access tunnels.
   if(id==='A'){
    for(const s of [-1,1]){
     base(radius,(y-rake)/2,s*(half-.13),.24,y-rake,tread,0x959393);
     if(j<7)base(radius,(y-rake)/2,s*2.56,.18,y-rake,tread,concrete);
    }
   }
   let start=-half;
   for(const u of aisles){
    const tunnel=id==='A'&&u===0&&j<7;
    const opening=cut&&!tunnel&&!(id==='A'&&u===0);
    const w=tunnel?2.45:opening?1.62:.77;
    base(radius,y-rake/2,(start+u-w)/2,u-w-start,rake,tread,0xaaa6a0);
    if(!tunnel&&!opening){
     base(radius-.2,y-rake*.75,u,w*2,rake/2,.412,0xdcd6d0);
     base(radius+.205,y-rake/2,u,w*2,rake,.402,0xe6e0d9);
    }
    start=u+w;
   }
   base(radius,y-rake/2,(start+half)/2,half-start,rake,tread,0xaaa6a0);
   const countSeats=floor(half*2/.51);
   for(let k=0;k<countSeats;k++){
    const u=(k+.5-countSeats/2)*.51;
    if(aisles.some(p=>abs(u-p)<(cut?1.95:1.04))||(id==='A'&&j<7&&abs(u)<2.68))continue;
    const col=id==='V'&&lettering(u,j)?white:seatRed[floor(random()*seatRed.length)];
    // The upper rows and the western touchline sit in the shade of the roof.
    const light=id==='A' ? .59 : id==='V'?1:.86;
    const gain=light*(1-.44*max(0,(j-count+8)/7))*(.96+.04*cos(u*.78));
    part(a,radius,y,u,1,1,1,tint.set(col).multiplyScalar(gain),end?folded:seats);
   }
   let left=-half;
   for(const right of [...aisles,half]){
    const w=right-left-(cut?4:2.2);
    const mid=(left+right)/2;
    base(radius+.14,y+.25,mid,w,.16,.12,0x4a2228);
    if(end)railing(point(a,radius+.24,y,mid-w/2),point(a,radius+.24,y,mid+w/2),1.01,2.1);
    left=right;
   }
  }
  const entryNumbers={V:['В16','В15','В14','В13','В12'],A:['А5','А4','А3','','А3','А2','А1'],B:['Б10','Б9','Б8','Б7'],G:['Г21','Г20','Г19','Г18']};
  aisles.forEach((u,i)=>{
   if(id==='A'&&u===0)return;
   port(a,r+11.55*tread,u,entryNumbers[id][i]);
  });
  const rear=r+count*tread;
  base(rear,rise(count)*.5,0,half*2,rise(count),.7,0x928d89);
  if(id!=='A'){
   base(rear+1.5,rise(count)-.41,0,half*2,.38,3.2,0xa5a29b);
   railing(point(a,rear+2.7,rise(count),-half),point(a,rear+2.7,rise(count),half),1.2);
  }
 }
 // Radial seating joining the end stands. Leave the west service passages clear.
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const center=(r,y,t)=>new V(sx*(32+r*cos(t)),y,sz*(50+r*sin(t)));
  const parts=20,theta=PI/2/parts;
  const start=sx<0?6:0;
  for(let j=0;j<27;j++){
   const y=rise(j),r=10+j*tread;
   const low=r-tread/2,high=low+tread;
   for(let k=start;k<parts;k++){
    const a=k*theta,b=a+theta;
    if(sx>0&&j>=24&&k<6)continue;
    tiers.quad(center(low,y,a),center(low,y,b),center(high,y,b),center(high,y,a),0xbab5b0);
    tiers.quad(center(low,y,a),center(low,y,b),center(low,j?y-rake:0,b),center(low,j?y-rake:0,a),0xaba8a6);
    if((sx<0&&k===start)||(sx>0&&k===6&&j>=24))tiers.quad(center(low,y,a),center(high,y,a),center(high,0,a),center(low,0,a),0xbdb9b3);
    if(k===10)continue;
    if(k%2===0&&k+2<=parts){
     railing(center(r+.22,y,a),center(r+.22,y,a+theta*2),1.02,3);
    }
   }
   const n=floor(r*PI/2/.52);
   for(let i=0;i<n;i++){
    const t=(i+.5)*PI/(2*n);
    if(t<start*theta||(sx>0&&j>=24&&t<6*theta)||abs(t-PI/4)*r<1.02)continue;
    const p=center(r,y,t);
    box(p.x,y,p.z,1,1,1,seatRed[j%5],Math.atan2(sx*cos(t),sz*sin(t)),folded);
   }
  }
 }
 // Visitor partition on the south stand and mesh supports behind the goals.
 for(let j=0;j<27;j++){
  const z=60+j*tread,y=rise(j);
  box(-16.5,y+2,z,.06,4,tread,0xcbe4f3,0,glass);
  if(j%3===0)box(-16.5,y+2,z,.07,4,.07,steel);
 }
 beam(new V(-16.5,5.48,60),new V(-16.5,rise(26)+4,60+26*tread),.09);
 for(const s of [-1,1]){
  for(let i=-6;i<=6;i++){
   box(i*5,3.1,s*58.4,.065,6.2,.065,steel);
   box(i*5,1.8,s*58.4,5,3.6,.03,0xb6ccd4,0,glass);
  }
  box(0,6.2,s*58.4,60,.045,.045,steel);
 }

 // West stand: pitch entrance, dugouts, stepped hospitality levels and loggias.
 box(-63,9.3,0,4,18.6,100,0x262932);
 box(-50.5,2.1,0,8,4,5,0x201c24);
 box(-46.5,1.42,0,.2,2.84,4.7,0x160d17);
 box(-43,.08,0,7,.13,4.5,0x951a29);
 for(const side of [-1,1]){
  box(-44.6,1.42,side*2.35,3.7,2.84,.17,0xe4ddca);
  box(-41,.7,side*2.35,3.6,1.35,.2,0xdfdcd1);
  box(-40.2,.7,side*13.4,1.95,1.55,18,0x242737);
  box(-39.6,1.57,side*13.4,2.93,.11,18.3,0x8c9498);
  box(-38.1,1.59,side*13.4,.09,.16,18.35,white);
  for(let i=0;i<9;i++)box(-39.6,1.64,side*(4.45+2.24*i),2.95,.036,.055,0x535e6c);
  for(let i=0;i<24;i++){
   const z=side*(5.2+i*.71);
   box(-39,.57,z,.29,1.18,.59,0xa8061c);
   box(-38.77,.54,z,.32,.67,.53,white);
   box(-38.7,.58,z,.21,.58,.31,0xb70d26);
   box(-38.77,.97,z,.16,.34,.43,0xc11124);
   box(-38.68,.22,z,.46,.17,.59,0xcd1d2c);
  }
 }
 box(-44.6,2.89,0,3.74,.13,4.94,0x44464c);
 box(-42.73,2.84,0,.08,.23,5.1,white);
 box(-42.78,2.74,0,.09,.07,5,0xa20e25);
 for(const [x,y,w,n] of [[-57.5,8.6,98,28],[-59,12,95,20],[-60.5,15.55,59,8]]){
  box(x-.5,y,0,7.3,.32,w,0xe7e9e9);
  box(x-.5,y+3.1,0,7.3,.23,w,0x414349);
  for(let i=0;i<n;i++){
   const z=w*((i+.5)/n-.5);
   box(x+.092,y+2.5,z,.03,.69,w/n-.18,0x627889);
   box(x+.1,y+.59,z,.035,.89,w/n-.16,0x344452);
   box(x+.13,y+1.6,z,.11,3.04,.05,0x1e2932);
   box(x+.02,y+1.57,z,.11,2.98,w/n-.12,i%3?0x49627a:0x536e81);
   box(x+.12,y+1.54,z-w/(2*n),.15,3.06,.15,0x232839);
   box(x+3,y+.55,z,.11,1,w/n-.04,0x97b1bc,0,glass);
   box(x+3,y+1.04,z,.08,.08,w/n,0xd3dbdf);
   box(x+3,y+.5,z-w/(2*n),.07,1,.07,0x76828b);
  }
  for(let k=-w/2+1;k<w/2;k+=.64)part(-PI/2,-x-1.6,y+.15,k,1.18,1.1,1,0x8e1229,seats);
 }
 // Facade, roof and clear inner strip share the same perimeter divisions.
 const bays=[];
 const radius=(a,i,t)=>{
  const x=38+12*t,z=58.8+10.2*t,r=7.4+20.4*t;
  const c=Math.round(cos(a)),s=Math.round(sin(a));
  const h=c?x:z;
  return new V(s*((s?x:z)+r)+c*h*i,19.7+t*.85,c*((c?z:x)+r)-s*h*i);
 };
 for(let i=0;i<4;i++){
  const a=i*PI/2,N=i%2?18:12;
  for(let n=0;n<N;n++)bays.push(t=>radius(a,2*n/N-1,t));
  const cx=Math.round(sin(a)+cos(a)),cz=Math.round(cos(a)-sin(a));
  for(let k=0;k<8;k++){
   const t0=a+k*PI/16;
   bays.push(t=>new V(cx*(38+12*t)+(7.4+20.4*t)*sin(t0),19.7+t*.85,cz*(58.8+10.2*t)+(7.4+20.4*t)*cos(t0)));
  }
 }
 const lift=(p,h)=>new V(p.x,p.y+h,p.z);
 const frontShade=[0x948975,0x8d846f,0xaca18d,0xafa288,0xa69b82,0x868378,0xb7af97];
 for(let i=0;i<bays.length;i++){
  const a=bays[i],b=bays[(i+1)%bays.length];
  const west=a(1).x<-77&&b(1).x<-77;
  const facade=west&&abs((a(1).z+b(1).z)/2)<49;
  canopy.quad(a(.31),b(.31),b(1),a(1),i%2?0xd7d5c9:0xe6e1d2);
  skylight.quad(a(0),b(0),b(.31),a(.31),0x739ab8);
  for(const t of [0,.08,.16,.23,.31,.47,.63,.79,1]){
   beam(lift(a(t),-.18),lift(b(t),-.18),t===0 ? .34 : .17,steel,cover);
  }
  beam(lift(a(0),-.35),lift(a(1),-.35),.45,0x85888b,cover);
  beam(a(0),a(1),.29,white,cover);
  // Cross-bracing is visible through the translucent panels.
  if(i%4===0){
   beam(lift(a(0),-.27),lift(b(.31),-.27),.095,steel,cover);
   beam(lift(b(0),-.27),lift(a(.31),-.27),.095,steel,cover);
  }
  beam(lift(a(0),-1.02),lift(a(.96),-1.02),.16,0x666771,cover);
  for(let k=0;k<10;k++)beam(lift(a(k*.096),k%2?-.4:-1),lift(a((k+1)*.096),k%2?-1:-.4),.088,0x666970,cover);
  const post=west ? .72 : .97;
  beam(a(post),lift(a(post),4.45),.33,steel,cover);
  beam(lift(a(post),4.45),a(.29),.13,0x656972,cover);
  beam(lift(a(post),4.45),lift(b(post),4.45),.18,0x626873,cover);
  beam(lift(a(post),4.45),lift(b(post),2.16),.14,0x78838a,cover);
  if(west)beam(lift(a(post),4.45),a(.99),.16,steel,cover);
  const fixture=a(.05),angle=Math.atan2(a(0).z-b(0).z,b(0).x-a(0).x);
  box(fixture.x,18.42,fixture.z,1.98,.49,.59,black,angle,cover);
  for(const dx of [-.61,0,.61]){
   box(fixture.x+dx*cos(angle),18.15,fixture.z-dx*sin(angle),.54,.12,.52,0xfef5dc,angle,cover);
  }
  // 34 clusters, each with a bass enclosure and two cabinets.
  if(floor((i+1)*34/bays.length)!==floor(i*34/bays.length)){
   const speaker=a(.14);
   box(speaker.x,18.37,speaker.z,.88,.69,.76,0x151619,angle,cover);
   for(let j=0;j<2;j++)box(speaker.x,17.74-.47*j,speaker.z,.75,.44,.74,0x23252a,angle,cover);
  }
  if(!west){
   const f=a(.57),g=b(.57);
   canopy.quad(lift(f,-2.62),lift(g,-2.62),lift(g,-4.47),lift(f,-4.47),0x17181c);
   beam(lift(f,-2.62),lift(g,-2.62),.068,steel,cover);
   beam(lift(f,-4.48),lift(g,-4.48),.068,0x373a41,cover);
  }
  const p=a(1),q=b(1);
  if(!west){
   const f=a(.63);
   beam(lift(f,-7.9),lift(f,-.2),.48,0xb4ac9d,cover);
  }
  beam(lift(p,-21),p,.39,0x424547);
  if(facade)continue;
  const foot=lift(p,-16),end=lift(q,-16);
  beam(foot,q,.19,0x44484c);
  beam(end,p,.19,0x44484c);
  beam(foot,end,.36,black);
  for(let k=0;k<54;k++){
   const top=lift(p,-k*.294),next=lift(q,-k*.294);
   const count=max(1,Math.round(p.distanceTo(q)/2.44));
   for(let j=0;j<count;j++){
    const l=top.clone().lerp(next,j/count),r=top.clone().lerp(next,(j+.99)/count);
    tiers.quad(l,r,lift(r,-.19),lift(l,-.19),frontShade[floor(random()*frontShade.length)]);
   }
  }
  const r=a(.96),s=b(.96);
  tiers.quad(lift(r,-20.56),lift(s,-20.56),lift(s,-7.1),lift(r,-7.1),0x353639);
  for(let j=0;j<8;j++){
   const v=p.clone().lerp(q,j/8);
   box(v.x,2.23,v.z,.052,4.45,.052,steel);
  }
 }
 // The glazed entrance and service equipment are unique to the west facade.
 box(-76,10,0,3.4,20,94,0x1e2830);
 for(let i=-21;i<=21;i++){
  for(let j=0;j<6;j++){
   box(-77.79,1.15+j*2.34,i*2.15,.095,2.26,2.09,[0x233640,0x334950,0x406078,0x5c829b,0x759eb5,0x7493ad][j]);
  }
 }
 for(let i=0;i<23;i++)box(-77.95,14+i*.294,0,.3,.19,94,frontShade[i%7]);
 for(const [z,name] of [[-32,'RESTAURANT THE ARMY'],[-10,'FAN SHOP / MUSEUM'],[11,'SILVER / GOLD / PLATINUM'],[31,'MEDIA']]){
  box(-78,1.75,z,.39,3.5,6.6,0x192631);
  for(let k=0;k<4;k++)box(-78.23,1.62,z+1.55*k-2.33,.12,3.2,1.46,0x385265);
  sign(name,10,.89,-78.26,4.1,z,-PI/2,'#192631');
 }
 const crest=texture(256,256,ctx=>{
  function star(x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();
   for(let i=0;i<10;i++){
    const a=PI*i/5,r1=i%2?r*.41:r;
    ctx.lineTo(x+r1*sin(a),y-r1*cos(a));
   }
   ctx.closePath();ctx.fill();
  }
  for(const [r,c] of [[95,'#a20a1b'],[91,'#fff8e6']]){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(128,150,r,0,PI*2);ctx.fill();
  }
  for(const s of [-1,1])for(let i=0;i<13;i++){
   const a=s*(.11+i*.144);
   ctx.beginPath();ctx.ellipse(128+sin(a)*76,150-cos(a)*76,7,10,a-.63*s,0,2*PI);
   ctx.fillStyle='#e7c066';ctx.fill();
  }
  star(128,146,69,'#bd0c29');
  for(const i of [-1,0,1])star(128+61*i,23+abs(i)*17,22,'#f5c549');
  ctx.beginPath();ctx.arc(128,150,72,.72,PI-.72);ctx.lineWidth=22;ctx.strokeStyle='#b30a28';ctx.stroke();
  ctx.font='bold 21px Arial';ctx.textAlign='center';ctx.fillStyle='#ffffff';
  for(let i=0;i<4;i++){
   const a=(1.5-i)*.266;
   ctx.save();ctx.translate(128,150);ctx.rotate(a);ctx.fillText('ЦСКА'[i],0,79);ctx.restore();
  }
  ctx.fillStyle='#262223';ctx.font='bold 9px Arial';ctx.fillText('1948',128,241);
 });
 const badge=plane(scene,6,6,crest,-78.32,8.65,0,-PI/2);
 badge.material.alphaTest=.5;
 for(let i=-6;i<=6;i++){
  box(-72,21.04,7*i,5.2,1.35,6.2,0x989d9a,0,cover);
  for(let k=-1;k<=1;k++)for(const r of [-1,1]){
   box(-72+r*1.14,21.76,7*i+1.87*k,1.65,.1,1.62,0x41484a,0,cover);
  }
 }
 box(0,10.8,-97.1,13,7.4,.4,black);
 const screenDesign=texture(512,288,ctx=>{
  ctx.fillStyle='#da0b20';ctx.fillRect(0,0,512,288);
  ctx.drawImage(crest.image,146,32,220,220);
 });
 plane(scene,12.6,7,screenDesign,0,10.8,-97.36,PI);
 // Suspended boards at opposite corners, with an open support frame behind each.
 for(const s of [-1,1]){
  const a=s>0?PI/4:-3*PI/4;
  const x=s*44,z=s*63.3;
  const frame=(u,y,v,w,h,d,c)=>box(x+cos(a)*u+sin(a)*v,y,z-sin(a)*u+cos(a)*v,w,h,d,c,a,cover);
  frame(0,16.18,0,9.82,5.59,.42,black);
  plane(roof,9.57,5.38,screenDesign,x-sin(a)*.23,16.18,z-cos(a)*.23,PI+a);
  for(let i=-5;i<=5;i++)frame(i*.96,16.65,.33,.105,6.48,.18,0x464849);
  for(let i=0;i<=6;i++)frame(0,13.43+i*.89,.42,9.71,.08,.08,steel);
 }

 // The park and footpaths give the outer facade scale and a backdrop.
 const crowns=batch(new T.IcosahedronGeometry(1,0));
 for(const z of [-44,-25,-6,6,25,44]){
  box(-86.5,3.33,z,.13,6.65,.13,0x303435);
  box(-86.1,6.63,z,.9,.09,.19,0x343b43);
  box(-85.8,6.57,z,.47,.04,.16,white);
 }
 const ground=texture(1024,1024,(ctx,w,h)=>{
  ctx.scale(w/440,h/440);ctx.translate(220,220);
  ctx.fillStyle='#455a34';ctx.fillRect(-220,-220,440,440);
  ctx.fillStyle='#b8b2a5';ctx.fillRect(-220,-11,140,22);
  ctx.fillRect(-9,-220,18,440);ctx.fillRect(85,-5,135,10);
  ctx.beginPath();ctx.roundRect(-103,-110,194,220,43);ctx.fill();
  for(const z of [-41,-22,13,32]){
   ctx.beginPath();ctx.roundRect(-90,z,4,12,2);ctx.fillStyle='#647243';ctx.fill();
  }
  ctx.strokeStyle='#e2d9c8';ctx.lineWidth=.48;
  ctx.beginPath();ctx.roundRect(-94,-104,179,208,37);ctx.stroke();
  ctx.shadowColor='#17202bd0';ctx.shadowBlur=22;
  ctx.beginPath();ctx.roundRect(-77,-97,166,188,30);ctx.fillStyle='#4b4c45';ctx.fill();
  ctx.shadowBlur=0;ctx.fillStyle='#918d84';ctx.fillRect(-48,-65,96,130);
  for(let i=0;i<4200;i++){
   const x=random()*466-233,z=random()*466-233;
   if((x>-110&&x<99&&abs(z)<117)||abs(z)<(x<0?15:9)||abs(x)<13)continue;
   const r=2.9+random()*4.6,y=4+random()*11;
   ctx.fillStyle='#0f222452';ctx.beginPath();ctx.ellipse(x+y*.38,z-y*.2,r*1.6,r,0,0,2*PI);ctx.fill();
   box(x,y/2,z,.36,y,.37,0x423e31);
   const tone=[0x395633,0x364932,0x3d552b,0x547039,0x273b28,0x435931,0x536732][i%7];
   box(x,y,z,r,r*1.24,r*1.13,tone,random()*PI,crowns);
   box(x-r*.57,y*.93,z+r*.55,r*.74,r*.93,r*.82,tone,random()*PI,crowns);
  }
 });
 plane(scene,440,440,ground,0,-.17,0,0,true);
 for(let i=0;i<750;i++){
  const t=i*2.4,r=225+random()*170;
  box(r*cos(t),1,r*sin(t),22,9+random()*11,25,i%2?0x3e5538:0x3f502e,t,crowns);
 }
 box(0,-.85,0,1600,.6,1600,0x405336);

 // shortcut: These are representative positions until a surveyed seating plan is available.
 const lateral=[null,36,23,6,-23,-36,null,23,3.55,-3.55,-20,null,42,24,3,-24,-42,null,20,3.55,-3.55,-20,null];
 function eye(number,level){
  const id=number<=5?'A':number<=11?'B':number<=16?'V':'G';
  const {a,r}=stands[id];
  const end=id==='B'||id==='G';
  const j=(end?[3,13,24]:id==='A'?[2,8,13]:[2,12,22])[level];
  const height=rise(j)+(end?1.64:1.21);
  const u=number===3&&level===2?2.8:lateral[number];
  if(u!==null)return point(a,r+j*tread-.08,height,u);
  const west=number===6||number===22;
  const t=west?1.31:.346,d=10+min(j,23)*tread;
  return new V((west?-1:1)*(32+d*cos(t)),rise(min(j,23))+1.64,(id==='B'?1:-1)*(50+d*sin(t)));
 }
 for(const s of [tiers,canopy,skylight])s.finish();
 for(const {geom,parent,material,matrices,colors} of batches){
  const count=matrices.length/16;
  if(!count)continue;
  const mesh=new T.InstancedMesh(geom,material,count);
  mesh.instanceMatrix.array.set(matrices);
  mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(colors),3);
  parent.add(mesh);
  matrices.length=colors.length=0;
 }
 return {scene,roof,eye};
}
