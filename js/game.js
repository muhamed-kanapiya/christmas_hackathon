{
const $=id=>document.getElementById(id);
const wrap=$('game'),cv=$('cv');
const WX=12.6,WZ=8.6,RANGE=4.6,FOV=1.05,MAXP=520;
const SP={walk:3.0,sneak:1.5,patrol:1.6,track:2.2,chase:2.8,king:2.1};
const OBS=[[-1.3,-5.8,1.3,-3.2],[-10.1,0.35,-4.9,2.65],[-9,3.75,-6,5.75],[7.5,-8.6,11.5,-6.9],[-12.8,-6,-12,-3],[3.25,3.25,4.75,4.75],[11,7,12.4,8.4],[10.8,3.6,12.4,5.2]];
const WARM={x:-10.4,z:-4.5,r:2.6};
const P0=[[-3,-1.5],[3.5,-1.5],[9.5,1.5],[8,6],[1,6.5],[-2.5,2.5]],P1=[[-3,-7],[-9,-6.8],[-11,-1.5],[-11,6.2],[-4,6.6],[-3.5,-0.5]];
const LEVELS=[
 {id:'wake',title:'Гостиная',k:'Ночь Щелкунчика · уровень 1 из 2',dawn:180,music:'stealth',ice:[[6,-1,2.8,1.8]],
  sold:[[-11.3,7.6],[11.3,-3.2],[-10.6,-7.9]],paths:[P0,P1],
  intro:'Мышиный король готовит набег. Прокрадись по заснеженной комнате и разбуди трёх солдатиков до рассвета. Каждый шаг оставляет след, а мыши идут по следам.',
  goal:'Разбуди солдатиков'},
 {id:'king',title:'Мышиный король',k:'Финал · уровень 2 из 2',dawn:150,music:'boss',ice:[[6,-1,2.4,1.6],[-6.5,-4.2,2.0,1.3],[0.4,2.4,2.0,1.2]],
  sold:[[9.4,-1.2],[-6.5,-6.3],[0.4,4.3]],paths:[],king:[-11.4,7.6],
  intro:'Солдатики проснулись, и явился сам Мышиный король. Он идёт точно по твоему пути. Проведи его через лёд с солдатиком в засаде: король поскользнётся, а солдатик собьёт с него корону. Три короны — и король повержен.',
  goal:'Заведи короля на лёд'}];
const HOW=[
 [['Иди','WASD или стрелки. На телефоне тяни пальцем по полю.','walk'],['Следы выдают','На снегу остаются следы. Мышь, увидевшая след, пойдёт по нему к тебе.','prints'],
  ['Обрывай след','На льду следов нет, у батареи они тают. Метель раз в 25 секунд заметает всё.','ice'],['Не попадайся','Жёлтый конус — взгляд мыши. Красться: Shift. Снеговик-приманка: E.','eye']],
 [['Король идёт по пути','Он повторяет каждый твой шаг. Если догонит — конец.','walk'],['Беги через лёд','Пробеги прямо через лужу льда с золотым кругом. Король пойдёт следом.','ice'],
  ['Засада','На льду король поскользнётся, а солдатик рядом закидает его снежками и собьёт корону.','eye'],['Три короны','Каждый лёд срабатывает один раз. Используй все три.','prints']]];
let LV=0,L=LEVELS[0],iceList=[],king=null,crumbs=[],balls=[],pops=[],howSeen={};

const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x070d24);
const cam=new THREE.PerspectiveCamera(42,1,0.1,200);
const camDir=new THREE.Vector3(0,18,13).normalize();
scene.add(new THREE.HemisphereLight(0xc4d4ff,0x2a2050,0.85));
const moon=new THREE.DirectionalLight(0xd6e2ff,0.85);moon.position.set(-6,18,-10);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-15,right:15,top:12,bottom:-12,near:1,far:60});scene.add(moon);

const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75},o||{}));
const M={red:mat(0xd8343a),black:mat(0x1d1d24),gold:mat(0xf2c14e,{metalness:0.4,roughness:0.4}),skin:mat(0xf1c9a0),white:mat(0xf4f7ff),
mouse:mat(0x5d5a6e),pink:mat(0xe79aaa),wood:mat(0x7a4a24),green:mat(0x1f7a4d),blue:mat(0x2f5fb3),orange:mat(0xf08a24),frame:mat(0xece6d8,{roughness:0.6}),
lamp:new THREE.MeshStandardMaterial({color:0xfff2a8,emissive:0xffd860,emissiveIntensity:1.4}),
star:new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.2})};
const mesh=(geo,m,x,y,z,sh)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;return o};
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
function canvasTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
 t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const rnd=(a,b)=>a+Math.random()*(b-a);

/* снег на полу */
const snowTex=canvasTex(1024,1024,(g,w,h)=>{g.fillStyle='#edf2fb';g.fillRect(0,0,w,h);
 for(let i=0;i<70;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(40,160),gr=g.createRadialGradient(x,y,0,x,y,r);
  const c=Math.random()<0.5?'255,255,255':'196,212,240';gr.addColorStop(0,'rgba('+c+',0.35)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 for(let i=0;i<9000;i++){g.fillStyle=Math.random()<0.5?'rgba(150,170,210,0.18)':'rgba(255,255,255,0.6)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,2.4),rnd(1,2.4))}
 for(let i=0;i<500;i++){g.fillStyle='rgba(255,255,255,0.95)';g.beginPath();g.arc(rnd(0,w),rnd(0,h),rnd(0.6,1.6),0,7);g.fill()}},3,2);
const floor=mesh(new THREE.PlaneGeometry(WX*2+0.8,WZ*2+0.8),mat(0xffffff,{map:snowTex,roughness:0.9}),0,0,0,false);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);

/* стены с обоями и орнаментом */
const wallTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1b2a5e';g.fillRect(0,0,w,h);
 for(let x=0;x<w;x+=64){g.fillStyle='rgba(255,255,255,0.035)';g.fillRect(x,0,32,h)}
 g.strokeStyle='rgba(242,193,78,0.55)';g.lineWidth=5;g.lineCap='round';
 const horn=(cx,cy,s)=>{g.beginPath();g.moveTo(cx,cy+s*0.9);g.lineTo(cx,cy);g.stroke();
  [-1,1].forEach(d=>{g.beginPath();g.moveTo(cx,cy);g.bezierCurveTo(cx+d*s*0.2,cy-s*0.8,cx+d*s*1.1,cy-s*0.8,cx+d*s*0.9,cy-s*0.1);
   g.bezierCurveTo(cx+d*s*0.75,cy+s*0.3,cx+d*s*0.4,cy+s*0.1,cx+d*s*0.5,cy-s*0.2);g.stroke()})};
 for(let y=0;y<2;y++)for(let x=0;x<2;x++)horn(128+x*256,150+y*256,46);
 g.fillStyle='rgba(242,193,78,0.35)';for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.beginPath();g.arc(x*256,y*256+20,6,0,7);g.fill()}},6,1.4);
const wallM=mat(0xffffff,{map:wallTex,roughness:0.85});
const backW=box(WX*2+1.6,6,0.4,wallM,0,3,-WZ-0.6);backW.receiveShadow=true;scene.add(backW);
const leftTex=wallTex.clone();leftTex.needsUpdate=true;leftTex.repeat.set(4.2,1.4);
const leftW=box(0.4,6,WZ*2+1.2,mat(0xffffff,{map:leftTex,roughness:0.85}),-WX-0.6,3,0);leftW.receiveShadow=true;scene.add(leftW);
scene.add(box(WX*2+1.6,0.45,0.2,M.wood,0,0.22,-WZ-0.36));scene.add(box(0.2,0.45,WZ*2+1.2,M.wood,-WX-0.36,0.22,0));
scene.add(box(WX*2+1.6,0.18,0.25,M.gold,0,5.95,-WZ-0.34));scene.add(box(0.25,0.18,WZ*2+1.2,M.gold,-WX-0.34,5.95,0));
scene.add(box(WX*2+1.6,0.5,0.3,mat(0x141b3d),0,0.25,WZ+0.55));

/* окно с видом на Караганду */
const winGroup=new THREE.Group();winGroup.position.set(-0.5,3.3,-WZ-0.36);scene.add(winGroup);
const view=mesh(new THREE.PlaneGeometry(8.4,4.6),new THREE.MeshBasicMaterial({color:0x8c96b8}),0,0,0.01,false);winGroup.add(view);
new THREE.TextureLoader().load('assets/bg/window.webp',t=>{t.encoding=THREE.sRGBEncoding;view.material=new THREE.MeshBasicMaterial({map:t})});
[[0,2.4,8.9,0.3],[0,-2.4,8.9,0.3],[-4.3,0,0.3,5.1],[4.3,0,0.3,5.1],[0,0,0.16,4.6],[0,0.4,8.4,0.14]].forEach(f=>winGroup.add(box(f[2],f[3],0.24,M.frame,f[0],f[1],0.12)));
winGroup.add(box(9.4,0.22,0.7,M.frame,0,-2.62,0.3));winGroup.add(box(9.2,0.12,0.6,mat(0xffffff),0,-2.47,0.3));
const curtTex=canvasTex(256,64,(g,w,h)=>{for(let x=0;x<w;x++){const v=Math.sin(x/w*Math.PI*8);g.fillStyle='rgb('+Math.round(150+v*40)+','+Math.round(30+v*10)+','+Math.round(48+v*12)+')';g.fillRect(x,0,1,h)}
 g.fillStyle='rgba(242,193,78,0.8)';g.fillRect(0,h-6,w,6)});
const curtM=mat(0xffffff,{map:curtTex,roughness:0.9});
[-5.4,4.4].forEach(x=>winGroup.add(box(1.6,5.6,0.25,curtM,x,-0.1,0.4)));
const rod=mesh(new THREE.CylinderGeometry(0.07,0.07,11.6,10),M.gold,-0.5,2.95,0.5);rod.rotation.z=Math.PI/2;winGroup.add(rod);

const iceTex=canvasTex(512,512,(g,w,h)=>{const r=w/2,gr=g.createRadialGradient(r,r,0,r,r,r);
 gr.addColorStop(0,'#eafaff');gr.addColorStop(0.55,'#a9dcf5');gr.addColorStop(0.86,'#86c4ea');gr.addColorStop(0.93,'#ffffff');gr.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=gr;g.beginPath();g.arc(r,r,r,0,7);g.fill();
 g.save();g.beginPath();g.arc(r,r,r*0.9,0,7);g.clip();g.strokeStyle='rgba(255,255,255,0.55)';
 for(let i=0;i<6;i++){g.lineWidth=rnd(6,18);g.beginPath();const x=rnd(-100,w);g.moveTo(x,0);g.lineTo(x+220,h);g.stroke()}
 g.strokeStyle='rgba(255,255,255,0.7)';g.lineWidth=1.5;for(let i=0;i<10;i++){let x=r+rnd(-60,60),y=r+rnd(-60,60);g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd(-50,50);y+=rnd(-50,50);g.lineTo(x,y)}g.stroke()}g.restore();
 for(let i=0;i<260;i++){const a=rnd(0,7),d=r*rnd(0.88,1);g.fillStyle='rgba(255,255,255,0.9)';g.beginPath();g.arc(r+Math.cos(a)*d,r+Math.sin(a)*d,rnd(2,6),0,7);g.fill()}});
const iceGeo=new THREE.CircleGeometry(1,48);
function buildIce(){for(const i of iceList){scene.remove(i.m);if(i.trap)scene.remove(i.trap)}
 iceList=L.ice.map(d=>{const m=mesh(iceGeo,mat(0xffffff,{map:iceTex,roughness:0.12,metalness:0.25,transparent:true,emissive:0x1a3a5a,emissiveIntensity:0.25}),d[0],0.015,d[1],false);
  m.rotation.x=-Math.PI/2;m.scale.set(d[2],d[3],1);m.receiveShadow=true;scene.add(m);let trap=null;
  if(L.id==='king'){trap=mesh(new THREE.TorusGeometry(1,0.09,6,64),M.star.clone(),d[0],0.06,d[1],false);trap.rotation.x=Math.PI/2;trap.scale.set(d[2]+0.25,d[3]+0.25,1);scene.add(trap)}
  return{x:d[0],z:d[1],rx:d[2],rz:d[3],m,trap,broken:false}})}
function crack(i){i.broken=true;i.m.material.color.setHex(0xc9d3e6);i.m.material.roughness=0.9;i.m.material.metalness=0;i.m.material.emissiveIntensity=0;if(i.trap)i.trap.visible=false}
const warm=mesh(new THREE.CircleGeometry(WARM.r,40),new THREE.MeshStandardMaterial({color:0x9a6a3f,roughness:0.7,transparent:true,opacity:0.85}),WARM.x,0.014,WARM.z,false);warm.rotation.x=-Math.PI/2;scene.add(warm);
const rad=new THREE.Group();scene.add(rad);rad.position.set(-12.4,0,-4.5);
for(let i=0;i<7;i++)rad.add(box(0.5,1.3,0.32,mat(0xd8dce6,{metalness:0.4,roughness:0.35}),0,0.75,-1.4+i*0.47));
const warmLight=new THREE.PointLight(0xff8a3d,1.1,7);warmLight.position.set(-11,1.2,-4.5);scene.add(warmLight);

const sofa=new THREE.Group();scene.add(sofa);sofa.position.set(-7.5,0,1.5);
sofa.add(box(5,0.8,2.2,mat(0x8b2f3a),0,0.5,0));sofa.add(box(5,1.4,0.5,mat(0x8b2f3a),0,1.1,-0.85));
const table=new THREE.Group();scene.add(table);table.position.set(-7.5,0,4.75);table.add(box(3,0.18,2,M.wood,0,1.0,0));
const shelf=new THREE.Group();scene.add(shelf);shelf.position.set(9.5,0,-7.75);shelf.add(box(4,3.6,1.2,mat(0x5a3418),0,1.8,0));
[[3.7,0,4.3,0xd8343a],[4.4,0,3.7,0xf2c14e],[4,0.8,4,0x2f5fb3]].forEach(b=>scene.add(box(0.75,0.75,0.75,mat(b[3]),b[0],b[1]+0.38,b[2])));
const tree=new THREE.Group();scene.add(tree);tree.position.set(0,0,-4.5);tree.scale.setScalar(1.3);
[[1.3,1.4,1.1],[1.0,1.2,1.9],[0.7,1.0,2.6]].forEach(c=>tree.add(mesh(new THREE.ConeGeometry(c[0],c[1],9),M.green,0,c[2],0)));
const bulbs=[];{const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff];let i=0;
 for(let x=-12.4;x<=12.4;x+=0.9){const y=5.4-Math.abs(Math.sin(x*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),x,y,-WZ-0.3,false);scene.add(b);bulbs.push(b);i++}
 for(let z=-8.2;z<=8.2;z+=0.9){const y=5.4-Math.abs(Math.sin(z*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),-WX-0.3,y,z,false);scene.add(b);bulbs.push(b);i++}}
const tl=new THREE.PointLight(0xffb46b,0.8,11);tl.position.set(0,3.5,-4.5);scene.add(tl);

function nutcracker(){const g=new THREE.Group();
 g.add(mesh(new THREE.CylinderGeometry(0.32,0.34,0.5,14),M.black,0,0.25,0));g.add(mesh(new THREE.CylinderGeometry(0.42,0.46,0.75,16),M.red,0,0.85,0));
 g.add(mesh(new THREE.SphereGeometry(0.32,16,12),M.skin,0,1.45,0));g.add(mesh(new THREE.CylinderGeometry(0.3,0.34,0.62,16),M.black,0,1.95,0));return g}
function soldierMesh(){const g=new THREE.Group(),b=new THREE.Group();g.add(b);
 b.add(mesh(new THREE.CylinderGeometry(0.34,0.36,1.1,14),M.blue,0,0.55,0));b.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.skin,0,1.27,0));
 b.add(mesh(new THREE.CylinderGeometry(0.22,0.25,0.6,14),M.red,0,1.7,0));return{g,b}}
function mouseMesh(){const g=new THREE.Group();const b=mesh(new THREE.SphereGeometry(0.5,16,12),M.mouse,0,0.38,0);b.scale.set(0.85,0.7,1.15);g.add(b);
 g.add(mesh(new THREE.SphereGeometry(0.3,14,10),M.mouse,0,0.5,0.6));return g}
function label(txt,col,y){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.arc(32,32,28,0,7);x.fill();
 x.fillStyle='#0b1430';x.font='bold 44px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,32,35);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(0.8,0.8,1);s.position.y=y||2.1;s.visible=false;return s}
const crownTex=canvasTex(128,128,(g)=>{g.fillStyle='#f2c14e';g.strokeStyle='#7a5200';g.lineWidth=5;g.beginPath();g.moveTo(14,100);g.lineTo(14,40);g.lineTo(40,70);g.lineTo(64,24);g.lineTo(88,70);g.lineTo(114,40);g.lineTo(114,100);g.closePath();g.fill();g.stroke();
 g.fillStyle='#d8343a';[40,64,88].forEach(x=>{g.beginPath();g.arc(x,88,8,0,7);g.fill()})});
function snowman(){if(HOL['snowman-hat'])return fitH(HOL['snowman-hat'].clone(),1.9);const g=new THREE.Group();
 g.add(mesh(new THREE.SphereGeometry(0.5,14,10),M.white,0,0.45,0));g.add(mesh(new THREE.SphereGeometry(0.36,14,10),M.white,0,1.1,0));g.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.white,0,1.6,0));return g}

/* модели */
const heroG=nutcracker();scene.add(heroG);
const MODELS={},MODEL_LIST={hero:['nutcracker',2.2],heroWalk:['nutcracker_walk',2.2],mouse:['mouse',1.6],mouseRun:['mouse_run',1.6],
 soldier:['soldier',1.9],sleep:['soldier_sleep',1.9],wake:['soldier_wake',1.9],tree:['tree',3.6],king:['mouse_king',3.0]};
let heroRigs=null;
function modelBox(obj){obj.updateMatrixWorld(true);const b=new THREE.Box3();let skinned=false;
 obj.traverse(o=>{if(o.isBone){skinned=true;const v=new THREE.Vector3();o.getWorldPosition(v);b.expandByPoint(v)}});
 if(!skinned)return new THREE.Box3().setFromObject(obj);b.max.y+=(b.max.y-b.min.y)*0.12;return b}
function fitModel(obj,h){const b=modelBox(obj),sz=new THREE.Vector3();b.getSize(sz);obj.scale.multiplyScalar(h/(sz.y||1));
 const b2=modelBox(obj),c=new THREE.Vector3();b2.getCenter(c);obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b2.min.y;
 obj.traverse(o=>{if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});const w=new THREE.Group();w.add(obj);return w}
const VNAT={};
function natSpeed(sc,clip){let foot=null;sc.traverse(o=>{if(!foot&&o.isBone&&/LeftFoot$/.test(o.name))foot=o});if(!foot)return 0;
 const mx=new THREE.AnimationMixer(sc);mx.clipAction(clip).play();let sum=0,pz=null;const v=new THREE.Vector3();
 for(let i=0;i<=120;i++){mx.setTime(clip.duration*i/120);sc.updateMatrixWorld(true);foot.getWorldPosition(v);if(pz!==null)sum+=Math.abs(v.z-pz);pz=v.z}
 mx.stopAllAction();mx.uncacheRoot(sc);return sum/(1.2*clip.duration)}
function makeRig(k){const g=MODELS[k];if(!g)return null;const sc=THREE.SkeletonUtils?THREE.SkeletonUtils.clone(g.scene):g.scene.clone();
 const w=fitModel(sc,MODEL_LIST[k][1]),clip=g.animations&&g.animations[0],rig={w,mixer:null,act:null,v:0,d:0};
 if(clip){if(VNAT[k]===undefined)VNAT[k]=natSpeed(sc,clip);rig.mixer=new THREE.AnimationMixer(sc);rig.act=rig.mixer.clipAction(clip);rig.act.play();rig.v=VNAT[k];rig.d=clip.duration}
 return rig}
const rate=(r,sp)=>r&&r.v>0.05?Math.max(0.5,Math.min(2.4,sp/r.v)):1;
function runRig(r,sp,dt){if(!r||!r.mixer)return;r.act.timeScale=sp>0.05?rate(r,sp):0;r.mixer.update(dt)}
const clearKids=o=>{while(o.children.length)o.remove(o.children[0])};
function loadModels(done){if(!THREE.GLTFLoader){done();return}const Ld=new THREE.GLTFLoader(),keys=Object.keys(MODEL_LIST);let left=keys.length;
 keys.forEach(k=>Ld.load('assets/models/'+MODEL_LIST[k][0]+'.glb',g=>{MODELS[k]=g;if(--left===0)done()},undefined,()=>{if(--left===0)done()}))}
function soldierLook(s,mode){s.mode=mode;s.t=0;const r=makeRig(mode==='sleep'?'sleep':mode==='wake'?'wake':'soldier');
 if(!r){s.b.rotation.z=mode==='sleep'?Math.PI/2:0;s.b.position.y=mode==='sleep'?0.3:0;return}
 clearKids(s.b);s.b.rotation.z=0;s.b.position.set(0,0,0);s.b.add(r.w);s.rig=r;
 if(r.act&&mode==='wake'){r.act.setLoop(THREE.LoopOnce,1);r.act.clampWhenFinished=true;r.act.timeScale=1.2}if(r.act&&mode==='sleep')r.act.timeScale=0.8}
const PROPS=[['loungeSofa',sofa,5.2,2.3],['tableCoffee',table,3.0,2.0],['bookcaseClosedWide',shelf,4.0,1.3],['pottedPlant',null,1.2,1.2,11.6,7.6]];
function loadProps(){const Ld=new THREE.GLTFLoader();
 for(const pr of PROPS)Ld.load('assets/models/kenney/'+pr[0]+'.glb',g=>{const o=g.scene;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);
  o.scale.multiplyScalar(Math.min(pr[2]/(sz.x||1),pr[3]/(sz.z||1)));o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);
  o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
  let host=pr[1];if(!host){host=new THREE.Group();host.position.set(pr[4],0,pr[5]);scene.add(host)}else clearKids(host);host.add(o)},undefined,()=>{})}
const HOL={};let train=[],trainA=0;
function fitH(o,h,rot){o.rotation.y=rot||0;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);o.scale.multiplyScalar(h/(sz.y||1));
 o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});const w=new THREE.Group();w.add(o);return w}
const DECOR=[['present-a-cube',-0.95,0,-3.45,0.55,0.3],['present-b-round',1.0,0,-3.5,0.5,0],['present-a-rectangle',0.15,0,-3.3,0.45,0.2],['present-b-cube',-1.0,0,-5.5,0.5,0.6],['present-a-cube',1.1,0,-5.4,0.4,-0.4],
 ['wreath-decorated',-8.2,3.5,-8.62,1.5,0],['wreath-decorated',7.2,3.5,-8.62,1.5,0],['sock-red-cane',-12.72,2.4,5.2,1.0,Math.PI/2],['sock-green',-12.72,2.4,6.4,1.0,Math.PI/2],
 ['reindeer',11.5,0,4.4,1.5,-Math.PI/2],['gingerbread-man',-7.0,0,4.75,0.5,0.4,'table'],['candy-cane-red',-4.4,0,0.2,0.9,0.5]];
function loadHoliday(){const Ld=new THREE.GLTFLoader(),files=[...new Set(DECOR.map(d=>d[0]).concat(['snowman-hat','train-locomotive','train-wagon']))];let left=files.length;
 files.forEach(f=>Ld.load('assets/models/holiday-kit/'+f+'.glb',g=>{HOL[f]=g.scene;if(--left===0)placeHoliday()},undefined,()=>{if(--left===0)placeHoliday()}))}
function placeHoliday(){for(const d of DECOR){const g=HOL[d[0]];if(!g)continue;const w=fitH(g.clone(),d[4],d[5]);let y=d[2];
  if(d[6]==='table')y=new THREE.Box3().setFromObject(table).max.y;w.position.set(d[1],y,d[3]);scene.add(w)}
 ['train-locomotive','train-wagon','train-wagon'].forEach(f=>{if(HOL[f]){const w=fitH(HOL[f].clone(),0.55,0);scene.add(w);train.push(w)}})}
function pair(a,b){const A=makeRig(a),B=makeRig(b);if(!A&&!B)return null;const g=new THREE.Group();if(A)g.add(A.w);if(B)g.add(B.w);return{g,a:A,b:B}}
function applyModels(){if(THREE.GLTFLoader){loadProps();loadHoliday()}
 const h=pair('hero','heroWalk');if(h){clearKids(heroG);heroG.add(h.g);heroRigs=h}
 const t=makeRig('tree');if(t){clearKids(tree);tree.add(t.w)}}

/* следы и снегопад */
const prMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(0.13,10),new THREE.MeshBasicMaterial({color:0x5c74b0,transparent:true,opacity:0.8}),MAXP);scene.add(prMesh);
const PR=[];for(let i=0;i<MAXP;i++)PR.push({x:0,z:0,h:0,born:-99,life:0,seq:-1});
const dummy=new THREE.Object3D();
const flN=700,flGeo=new THREE.BufferGeometry(),flPos=new Float32Array(flN*3);
for(let i=0;i<flN;i++){flPos[i*3]=(Math.random()-0.5)*28;flPos[i*3+1]=Math.random()*9;flPos[i*3+2]=(Math.random()-0.5)*20}
flGeo.setAttribute('position',new THREE.BufferAttribute(flPos,3));
const flMat=new THREE.PointsMaterial({color:0xffffff,size:0.12,transparent:true,opacity:0.55});scene.add(new THREE.Points(flGeo,flMat));

const soldiers=LEVELS[0].sold.map(p=>{const s=soldierMesh();scene.add(s.g);s.g.position.set(p[0],0,p[1]);
 const ring=mesh(new THREE.TorusGeometry(1.1,0.06,8,40),M.star,0,0.05,0,false);ring.rotation.x=Math.PI/2;s.g.add(ring);
 const prog=mesh(new THREE.RingGeometry(0.85,1.0,40,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;s.g.add(prog);
 const zz=label('z','#9fc2ff',2.3);s.g.add(zz);
 return{x:p[0],z:p[1],g:s.g,b:s.b,ring,prog,zz,p:0,awake:false,lp:-1,cheer:0,cd:0}});

let keys={},sneakT=false;const sneaking=()=>!!(keys.ShiftLeft||keys.ShiftRight||sneakT);
let state='menu',drag=null,clock=0,p,mice=[],lures=[],seq=0,stepAcc=0,crumbAcc=0,side=1,alert=0,timeLeft=0,metelNext=30,metel=0,
 lureN=2,spotted=0,hintT=0,warned=false,done={},ended=false,tPlay=0,lastSeen=false;

function hint(t,sec){const h=$('hint');h.textContent=t;h.classList.add('show');hintT=sec||5}
function once(k,t,sec){if(done[k])return;done[k]=1;hint(t,sec)}
function makeMouse(path,i){const pr=pair('mouse','mouseRun');const g=pr?pr.g:mouseMesh();scene.add(g);
 const cone=new THREE.Mesh(new THREE.CircleGeometry(RANGE,24,-FOV/2,FOV),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.3,depthWrite:false}));
 cone.rotation.x=-Math.PI/2;const cg=new THREE.Group();cg.rotation.y=-Math.PI/2;cg.position.y=0.04;cg.add(cone);g.add(cg);
 const ex=label('!','#e0433a'),qu=label('?','#f2c14e');g.add(ex);g.add(qu);
 return{x:path[0][0],z:path[0][1],h:0,r:0.45,path,wi:1,state:'patrol',t:0,cur:-1,lx:0,lz:0,lost:0,scan:i*0.07,g,cone,ex,qu,lure:null,ph:Math.random()*6,rigs:pr,vx:0,vz:0}}
function makeKing(x,z){const r=makeRig('king');let g;if(r)g=r.w;else{g=mouseMesh();g.scale.setScalar(1.9)}const host=new THREE.Group();host.add(g);scene.add(host);
 const ex=label('!','#e0433a',3.5);host.add(ex);
 return{x,z,h:Math.PI/2,r:0.8,g:host,body:g,rig:r,ex,state:'wait',t:2.5,ci:0,crowns:3,vx:0,vz:0,lure:null}}

function reset(){mice.forEach(m=>scene.remove(m.g));lures.forEach(l=>scene.remove(l.g));if(king)scene.remove(king.g);balls.forEach(b=>{if(b.m)scene.remove(b.m)});pops.forEach(b=>scene.remove(b.m));
 mice=[];lures=[];balls=[];pops=[];king=null;crumbs=[];L=LEVELS[LV];buildIce();
 p={x:0,z:7.6,vx:0,vz:0,h:Math.PI};PR.forEach(q=>{q.born=-99;q.seq=-1});seq=0;stepAcc=0;crumbAcc=0;alert=0;timeLeft=L.dawn;metelNext=30;metel=0;lureN=2;spotted=0;
 warned=false;done={};ended=false;tPlay=0;clock=0;sneakT=false;$('sneakBtn').classList.remove('on');
 soldiers.forEach((s,i)=>{const q=L.sold[i];s.x=q[0];s.z=q[1];s.g.position.set(q[0],0,q[1]);s.g.rotation.y=0;s.p=0;s.lp=-1;s.cheer=0;s.cd=0;
  if(L.id==='wake'){s.awake=false;s.ring.visible=true;s.prog.visible=true;s.zz.visible=true;soldierLook(s,'sleep')}
  else{s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;soldierLook(s,'stand')}});
 L.paths.forEach((path,i)=>mice.push(makeMouse(path,i)));
 if(L.king)king=makeKing(L.king[0],L.king[1]);
 const fin=L.id==='king';document.body.classList.toggle('finale',fin);
 $('hSoldL').textContent=fin?'Короны короля':'Солдатики';$('goal').textContent=L.goal}
function startLevel(i){LV=i;reset();state='play';stopAll();playM(L.music,0.45);if(L.id==='wake')playM('chase',0);cv.focus();
 hint(L.id==='wake'?'Разбуди трёх солдатиков в золотых кругах. Встань рядом и подожди секунду.':'Король сейчас проснётся. Отходи и веди его к ближайшему льду с золотым кругом.',6)}
function showIntro(i){LV=i;const d=LEVELS[i];setHeroBg(i?'boss':'start');$('sK').textContent=d.k;$('sTitle').textContent=d.title;$('sText').textContent=d.intro;$('playBtn').textContent=i?'В бой':'Играть';
 $('ovEnd').hidden=true;$('ovHow').hidden=true;$('ovStart').hidden=false;reset();state='menu';$('hint').classList.remove('show');stopAll();playM(i?'story':'menu',0.5)}
const ICONS={walk:'<path d="M14 30c3-8 9-8 12 0M10 16a4 4 0 1 0 0.1 0M30 12a4 4 0 1 0 0.1 0"/>',prints:'<ellipse cx="13" cy="28" rx="4" ry="6"/><ellipse cx="25" cy="18" rx="4" ry="6"/><ellipse cx="13" cy="9" rx="3" ry="4.5"/>',
 ice:'<path d="M20 4v32M6 12l28 16M34 12L6 28"/><circle cx="20" cy="20" r="5"/>',eye:'<path d="M4 20c6-10 26-10 32 0c-6 10-26 10-32 0z"/><circle cx="20" cy="20" r="5"/>'};
function showHow(i){const list=HOW[i];$('howTitle').textContent=i?'Как победить короля':'Как играть';
 $('howList').innerHTML=list.map(c=>'<li><svg viewBox="0 0 40 40" aria-hidden="true">'+ICONS[c[2]]+'</svg><b>'+c[0]+'</b><span>'+c[1]+'</span></li>').join('');
 $('ovStart').hidden=true;$('ovHow').hidden=false;state='how'}

const iceAt=(x,z)=>iceList.find(i=>!i.broken&&((x-i.x)/i.rx)**2+((z-i.z)/i.rz)**2<1)||null;
const inWarm=(x,z)=>Math.hypot(x-WARM.x,z-WARM.z)<WARM.r;
function collide(b,r){b.x=Math.max(-WX+r,Math.min(WX-r,b.x));b.z=Math.max(-WZ+r,Math.min(WZ-r,b.z));
 for(const o of OBS){const x1=o[0]-r,z1=o[1]-r,x2=o[2]+r,z2=o[3]+r;if(b.x>x1&&b.x<x2&&b.z>z1&&b.z<z2){
  const dl=b.x-x1,dr=x2-b.x,dt=b.z-z1,db=z2-b.z,mn=Math.min(dl,dr,dt,db);
  if(mn===dl){b.x=x1;if(b.vx>0)b.vx=0}else if(mn===dr){b.x=x2;if(b.vx<0)b.vx=0}else if(mn===dt){b.z=z1;if(b.vz>0)b.vz=0}else{b.z=z2;if(b.vz<0)b.vz=0}}}}
function segBox(x1,z1,x2,z2,o){let t0=0,t1=1;const ax=[[x1,x2-x1,o[0],o[2]],[z1,z2-z1,o[1],o[3]]];
 for(const a of ax){const q=a[0],d=a[1];if(Math.abs(d)<1e-9){if(q<a[2]||q>a[3])return false}else{let u=(a[2]-q)/d,v=(a[3]-q)/d;if(u>v){const w=u;u=v;v=w}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false}}return true}
const blocked=(x1,z1,x2,z2)=>OBS.some(o=>segBox(x1,z1,x2,z2,o));
function sees(m,x,z,rng){const dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);if(d<0.7)return true;if(d>rng)return false;
 let a=Math.atan2(dx,dz)-m.h;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<FOV/2&&!blocked(m.x,m.z,x,z)}
const alive=q=>q.seq>=0&&clock-q.born<q.life;
function prBySeq(s){const q=PR[s%MAXP];return q.seq===s&&alive(q)?q:null}
function nextPr(q){for(let k=1;k<4;k++){const n=prBySeq(q.seq+k);if(n&&Math.hypot(n.x-q.x,n.z-q.z)<2.4)return n}return null}
function findPr(m,rng){let best=null;for(const q of PR)if(alive(q)&&sees(m,q.x,q.z,rng)&&(!best||q.seq>best.seq))best=q;return best}
function turn(m,to,rate,dt){let a=to-m.h;a=Math.atan2(Math.sin(a),Math.cos(a));m.h+=Math.max(-rate*dt,Math.min(rate*dt,a))}
function go(m,tx,tz,sp,dt){const dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz);if(d>0.05){const s=Math.min(sp*dt,d);turn(m,Math.atan2(dx,dz),9,dt);let fa=Math.atan2(dx,dz)-m.h;fa=Math.abs(Math.atan2(Math.sin(fa),Math.cos(fa)));const f=fa>1.2?0.15:1;m.x+=dx/d*s*f;m.z+=dz/d*s*f;m.vx=m.vz=0;collide(m,m.r)}return d}

function placeLure(){if(state!=='play'||lureN<=0)return;lureN--;$('lureBtn').classList.remove('pulse');
 const s={x:p.x-Math.sin(p.h)*0.9,z:p.z-Math.cos(p.h)*0.9,vx:0,vz:0,life:14,g:snowman(),sc:0};collide(s,0.5);s.g.position.set(s.x,0,s.z);scene.add(s.g);lures.push(s);
 for(const m of mice)if(m.state!=='chase'&&Math.hypot(m.x-s.x,m.z-s.z)<9){m.state='lure';m.lure=s;m.t=3}
 if(king&&king.state==='chase'&&Math.hypot(king.x-s.x,king.z-s.z)<8){king.state='lure';king.lure=s;king.t=3}
 sfx.tone(520,0.15,'triangle',0.12,780);hint(L.id==='king'?'Снеговик задержит короля на пару секунд.':'Снеговик готов. Мыши поблизости пойдут его проверять.',3)}

function throwBalls(s,k){for(let i=0;i<3;i++)balls.push({m:null,sx:s.x,sz:s.z,t:-i*0.25,dur:0.55,hit:i===0,k});sfx.tone(700,0.1,'triangle',0.1,500)}
function popCrown(x,z){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:crownTex,depthTest:false,transparent:true}));sp.scale.set(1.1,1.1,1);sp.position.set(x,3.2,z);scene.add(sp);pops.push({m:sp,t:0})}

function update(dt){
 clock+=dt;tPlay+=dt;const fin=L.id==='king';
 let ix=0,iz=0;
 if(drag){ix=drag.dx;iz=drag.dz}else{ix=((keys.ArrowRight||keys.KeyD)?1:0)-((keys.ArrowLeft||keys.KeyA)?1:0);iz=((keys.ArrowDown||keys.KeyS)?1:0)-((keys.ArrowUp||keys.KeyW)?1:0)}
 const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
 const ic=!!iceAt(p.x,p.z),acc=ic?2.6:22,sn=!fin&&sneaking();const ws=sn?SP.sneak:SP.walk;
 p.vx+=(ix*ws-p.vx)*Math.min(1,acc*dt);p.vz+=(iz*ws-p.vz)*Math.min(1,acc*dt);
 if(ic&&il<0.1){p.vx*=0.995;p.vz*=0.995}
 p.x+=p.vx*dt;p.z+=p.vz*dt;collide(p,0.5);
 const spd=Math.hypot(p.vx,p.vz);if(spd>0.4)turn(p,Math.atan2(p.vx,p.vz),18,dt);
 if(!fin&&ic)once('ice','Лёд: следов не остаётся, но тебя заносит. Так можно оборвать след.',4);
 if(!fin&&inWarm(p.x,p.z))once('warm','Батарея: здесь следы тают за секунду.',4);
 if(spd>0.3){crumbAcc+=spd*dt;if(crumbAcc>0.4){crumbAcc=0;crumbs.push({x:p.x,z:p.z});if(crumbs.length>400){crumbs.shift();if(king)king.ci=Math.max(0,king.ci-1)}}}
 if(!ic&&spd>0.5){stepAcc+=spd*dt;if(stepAcc>0.55){stepAcc=0;side=-side;const q=PR[seq%MAXP];
  q.x=p.x+Math.cos(p.h)*0.14*side;q.z=p.z-Math.sin(p.h)*0.14*side;q.h=p.h;q.born=clock;q.life=inWarm(p.x,p.z)?1.2:sn?9:28;q.k=sn?0.65:1;q.seq=seq++;
  sfx.noise(0.05,0.035,1800);
  if(!fin&&seq===8)hint('Видишь? За тобой остаются следы. Мыши идут по следам, а не только смотрят.',5);
  if(!fin&&seq===40)once('sneak','Зажми Shift или кнопку «Красться»: медленнее, зато следы мельче и тают за 9 секунд.',6)}}

 if(!fin){
  metelNext-=dt;if(metelNext<4&&!warned){warned=true;hint('Метель через 3 секунды: заметёт все следы и ослепит мышей.',3)}
  if(metelNext<=0){metel=3;metelNext=25;warned=false;PR.forEach(q=>q.seq=-1);if(!playM('blizzard',0.6))sfx.noise(2.2,0.18,700);
   for(const m of mice)if(m.state==='track'){m.state='lost';m.t=2}}
  metel=Math.max(0,metel-dt)}
 const rng=RANGE*(metel>0?0.5:1);
 let seen=false;
 for(const m of mice){
  const v=sees(m,p.x,p.z,rng);
  if(v){if(m.state!=='chase'){m.state='chase';spotted++;sfx.tone(440,0.18,'square',0.15,880);once('seen','Тебя заметили! Уйди из жёлтого конуса, пока не заполнилась тревога.',4)}
   m.lx=p.x;m.lz=p.z;m.lost=0;seen=true}
  if(m.state==='patrol'){const w=m.path[m.wi];if(go(m,w[0],w[1],SP.patrol,dt)<0.3)m.wi=(m.wi+1)%m.path.length;
   m.scan-=dt;if(m.scan<=0){m.scan=0.15;const q=findPr(m,rng);if(q){m.state='track';m.cur=q.seq;sfx.tone(180,0.3,'triangle',0.12,240);
    once('track','Мышь нашла твой след и идёт по нему! Сверни на лёд или к батарее, чтобы оборвать след.',5)}}}
  else if(m.state==='track'){const q=prBySeq(m.cur);if(!q){m.state='lost';m.t=2}
   else if(go(m,q.x,q.z,SP.track,dt)<0.35){const n=nextPr(q);if(n)m.cur=n.seq;else{m.state='lost';m.t=2}}}
  else if(m.state==='chase'){if(!v)m.lost+=dt;const d=go(m,m.lx,m.lz,SP.chase,dt);if(!v&&(d<0.4||m.lost>3)){m.state='lost';m.t=2}}
  else if(m.state==='lure'){const s=m.lure;if(!s||s.life<=0){m.state='lost';m.t=1}else if(go(m,s.x,s.z,SP.track,dt)<1.3){m.t-=dt;turn(m,m.h+1,2,dt);if(m.t<=0)m.state='patrol'}}
  else if(m.state==='lost'){m.t-=dt;m.h+=dt*2.6;if(m.t<=0)m.state='patrol'}
  if(Math.hypot(m.x-p.x,m.z-p.z)<0.85)return finish(false,'Мышь схватила Щелкунчика. Обходи конусы обзора сзади.')}
 if(seen&&!lastSeen)$('flash').classList.add('on');if(!seen&&lastSeen)$('flash').classList.remove('on');lastSeen=seen;
 alert=Math.max(0,Math.min(1,alert+(seen?dt*0.7:-dt*0.45)));
 if(alert>=1)return finish(false,'Мыши подняли тревогу. Двигайся вне конусов и обрывай следы.');

 if(king){const k=king,ksp=SP.king+(3-k.crowns)*0.25;
  if(k.state==='wait'){k.t-=dt;turn(k,Math.atan2(p.x-k.x,p.z-k.z),3,dt);if(k.t<=0){k.state='chase';k.ci=0;sfx.tone(140,0.6,'sawtooth',0.15,90);hint('Король идёт по твоему пути! Веди его на лёд с золотым кругом.',4)}}
  else if(k.state==='slip'){k.t-=dt;k.x+=k.vx*dt;k.z+=k.vz*dt;k.vx*=0.96;k.vz*=0.96;k.h+=dt*7;collide(k,k.r);
   if(k.t<=0){if(k.crowns<=0)return finish(true);k.state='chase';let bi=crumbs.length-1,bd=1e9;for(let i=0;i<crumbs.length;i++){const d=Math.hypot(crumbs[i].x-k.x,crumbs[i].z-k.z);if(d<bd){bd=d;bi=i}}k.ci=bi}}
  else if(k.state==='lure'){const s=k.lure;if(!s||s.life<=0)k.state='chase';else if(go(k,s.x,s.z,ksp,dt)<1.4){k.t-=dt;turn(k,k.h+1,3,dt);if(k.t<=0)k.state='chase'}}
  else{if(crumbs.length-k.ci>45)k.ci=crumbs.length-45;
   let tx=p.x,tz=p.z;if(k.ci<crumbs.length){tx=crumbs[k.ci].x;tz=crumbs[k.ci].z;if(Math.hypot(tx-k.x,tz-k.z)<0.5){k.ci++}}
   go(k,tx,tz,ksp,dt);
   const ip=iceAt(k.x,k.z);if(ip){crack(ip);k.state='slip';k.t=2.4;k.vx=Math.sin(k.h)*4;k.vz=Math.cos(k.h)*4;k.crowns--;sfx.noise(0.5,0.25,500);
    let ns=soldiers[0],nd=1e9;for(const s of soldiers){const d=Math.hypot(s.x-ip.x,s.z-ip.z);if(d<nd){nd=d;ns=s}}ns.cheer=1;throwBalls(ns,k);
    hint(k.crowns>0?'Попался! Солдатик сбил корону. Осталось '+k.crowns+'. Этот лёд треснул — веди короля к следующему.':'Последняя корона! Король повержен!',4)}}
  if(k.state!=='slip'&&Math.hypot(k.x-p.x,k.z-p.z)<k.r+0.45)return finish(false,'Мышиный король догнал Щелкунчика. Держи дистанцию и сразу веди его к льду с золотым кругом.')}
 for(const b of balls){b.t+=dt;if(b.t>=b.dur&&!b.done){b.done=true;if(b.hit){popCrown(b.k.x,b.k.z);sfx.tone(1200,0.2,'square',0.12,600)}}}

 for(const s of soldiers){if(s.awake||fin)continue;
  if(Math.hypot(s.x-p.x,s.z-p.z)<1.4)s.p+=dt/1.1;else s.p=Math.max(0,s.p-dt*0.8);
  if(s.p>=1){s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;soldierLook(s,'wake');[523,659,784].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.25,'triangle',0.12),i*110));
   const n=soldiers.filter(x=>x.awake).length;
   if(n===1){hint('Солдатик проснулся! Если мыши мешают, слепи снеговика-приманку: E или кнопка.',5);$('lureBtn').classList.add('pulse')}
   else if(n<3)hint('Проснулись '+n+' из 3.',3)}}
 if(!fin&&soldiers.every(s=>s.awake))return finish(true);
 for(const l of lures)l.life-=dt;
 lures=lures.filter(l=>{if(l.life<=-0.6){scene.remove(l.g);return false}return true});
 timeLeft-=dt;if(timeLeft<=0)return finish(false,fin?'Наступил рассвет, и Мышиный король сбежал. Попробуй ещё раз.':'Наступил рассвет, а солдатики так и не проснулись.');
 if(hintT<90){hintT-=dt;if(hintT<=0)$('hint').classList.remove('show')}
}

function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
let nextLv=0;
function finish(win,why){if(ended)return;ended=true;state='end';stopAll();$('flash').classList.remove('on');
 const fin=L.id==='king',stars=!win?0:fin?(timeLeft>60?3:timeLeft>30?2:1):(spotted===0?3:spotted<=2?2:1);let best=null;const key='st_best_'+L.id;
 if(win){try{best=+localStorage.getItem(key)||0;if(!best||tPlay<best){best=tPlay;localStorage.setItem(key,tPlay)}}catch(e){best=tPlay}}
 $('eK').textContent=L.k;$('eTitle').textContent=!win?'Не вышло':fin?'Король повержен!':'Армия проснулась';
 $('eStars').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);
 $('eTime').textContent=fmt(tPlay);$('eSeen').textContent=spotted;$('eBest').textContent=best?fmt(best):'—';
 $('eText').textContent=!win?why:fin?'Семь корон покатились по снегу, мыши разбежались по норкам. Рождество спасено, а Караганда спит спокойно.':'Солдатики на ногах. Но из-под ёлки уже доносится топот: идёт сам Мышиный король.';
 nextLv=!win?LV:fin?0:1;$('againBtn').textContent=!win?'Заново':fin?'Играть сначала':'Финал →';
 $('eBg').style.backgroundImage='url(assets/bg/'+(!win?'lose':fin?'win':'boss')+'.webp)';
 $('ovEnd').hidden=false;$('hint').classList.remove('show');
 if(win){if(!playM('win',0.7))[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.3,'triangle',0.12),i*140))}else if(!playM('lose',0.7))sfx.tone(260,0.8,'sawtooth',0.1,90)}

function showPair(pr,useB){if(!pr)return null;if(pr.a)pr.a.w.visible=!useB||!pr.b;if(pr.b)pr.b.w.visible=useB||!pr.a;return useB&&pr.b?pr.b:pr.a||pr.b}
function draw(dt){
 if(p){const hs=Math.hypot(p.vx,p.vz);heroG.position.set(p.x,heroRigs?0:Math.abs(Math.sin(clock*10))*0.06*Math.min(1,hs),p.z);heroG.rotation.y=p.h;
  if(heroRigs){const r=showPair(heroRigs,!(L.id==='wake'&&sneaking()));runRig(r,hs,dt)}}
 for(const m of mice){m.g.position.set(m.x,m.rigs?0:Math.abs(Math.sin(clock*11+m.ph))*0.06,m.z);m.g.rotation.y=m.h;
  if(m.rigs){const ch=m.state==='chase',ms=ch?SP.chase:m.state==='track'?SP.track:m.state==='patrol'?SP.patrol:m.state==='lure'&&m.t>=3?SP.track:0;runRig(showPair(m.rigs,ch),ms,dt)}
  const ch=m.state==='chase';m.cone.material.color.setHex(ch?0xff5a4a:m.state==='track'?0xffb347:0xffe27a);m.cone.material.opacity=ch?0.42:0.3;
  m.cone.scale.setScalar(metel>0?0.5:1);m.ex.visible=ch;m.qu.visible=m.state==='track'||m.state==='lost'||m.state==='lure'}
 if(king){const k=king;k.g.position.set(k.x,0,k.z);k.g.rotation.y=k.h;k.body.rotation.z=k.state==='slip'?Math.sin(clock*18)*0.3:0;
  const ks=k.state==='slip'||k.state==='wait'||(k.state==='lure'&&k.t<3)?0:SP.king+(3-k.crowns)*0.25;runRig(k.rig,ks,dt);k.ex.visible=k.state==='chase'}
 for(const b of balls){if(!b.m){b.m=mesh(new THREE.SphereGeometry(0.16,10,8),M.white,0,0,0,false);scene.add(b.m)}
  const u=Math.max(0,Math.min(1,b.t/b.dur));b.m.visible=b.t>0&&b.t<b.dur;b.m.position.set(b.sx+(b.k.x-b.sx)*u,1.4+Math.sin(u*Math.PI)*2.2+0.4*u,b.sz+(b.k.z-b.sz)*u)}
 balls=balls.filter(b=>{if(b.t>b.dur+0.1){if(b.m)scene.remove(b.m);return false}return true});
 for(const c of pops){c.t+=dt;c.m.position.y+=dt*2.2;c.m.material.opacity=Math.max(0,1-c.t/1.6);c.m.material.rotation+=dt*3}
 pops=pops.filter(c=>{if(c.t>1.6){scene.remove(c.m);return false}return true});
 bulbs.forEach((b,i)=>b.visible=Math.sin(clock*2+i*1.7)>-0.6);
 trainA+=dt*0.32;train.forEach((w,i)=>{const a=trainA-i*0.36;w.position.set(Math.cos(a)*2.25,0,-4.5+Math.sin(a)*2.25);w.rotation.y=-a});
 for(const i of iceList)if(i.trap&&!i.broken)i.trap.material.emissiveIntensity=1+Math.sin(clock*4)*0.6;
 for(let i=0;i<MAXP;i++){const q=PR[i],a=q.seq<0?1:(clock-q.born)/q.life,s=q.seq<0||a>=1?0:Math.min(1,(1-a)*1.6);
  dummy.position.set(q.x,0.02,q.z);dummy.rotation.set(-Math.PI/2,0,-q.h);dummy.scale.set(s*(q.k||1),s*1.7*(q.k||1),s);dummy.updateMatrix();prMesh.setMatrixAt(i,dummy.matrix)}
 prMesh.instanceMatrix.needsUpdate=true;
 for(const s of soldiers){if(s.cheer>0){s.cheer-=dt;s.g.position.y=Math.abs(Math.sin(s.cheer*12))*0.4}else s.g.position.y=0;
  if(L.id==='king'&&king)s.g.rotation.y=Math.atan2(king.x-s.x,king.z-s.z);
  if(s.rig&&s.rig.mixer)s.rig.mixer.update(dt);if(s.mode==='wake'){s.t+=dt;if(!s.rig||!s.rig.act||s.t>s.rig.d/1.2+0.3)soldierLook(s,'stand')}
  if(!s.awake){s.ring.scale.setScalar(1+Math.sin(clock*3)*0.06);s.zz.position.y=2.2+Math.sin(clock*2)*0.15;
   if(Math.abs(s.p-s.lp)>0.01){s.lp=s.p;s.prog.geometry.dispose();s.prog.geometry=new THREE.RingGeometry(0.85,1.0,40,1,0,Math.max(0.001,s.p*Math.PI*2))}}}
 for(const l of lures){l.sc=Math.min(1,l.sc+dt*4);l.g.scale.setScalar(l.life<0?Math.max(0.01,1+l.life*1.6):l.sc)}
 const fs=metel>0?7:1.1,wind=metel>0?5:0.3;
 for(let i=0;i<flN;i++){flPos[i*3+1]-=dt*fs;flPos[i*3]+=dt*wind*(0.6+Math.sin(i)*0.4);if(flPos[i*3+1]<0){flPos[i*3+1]=9;flPos[i*3]=(Math.random()-0.5)*28}if(flPos[i*3]>14)flPos[i*3]-=28}
 flGeo.attributes.position.needsUpdate=true;flMat.size=metel>0?0.22:0.12;flMat.opacity=metel>0?0.95:0.55;
 if(state==='play'){const fin=L.id==='king';
  const n=fin?(king?king.crowns:0):soldiers.filter(s=>s.awake).length;$('hSold').textContent=n+' из 3';$('goalN').textContent=fin?'корон: '+n:n+' из 3';
  $('hTime').textContent=fmt(timeLeft);$('pTime').classList.toggle('warn',timeLeft<20);
  $('hMetel').textContent=metel>0?'сейчас':Math.ceil(metelNext)+' с';$('pMetel').classList.toggle('warn',metel>0||metelNext<4);
  $('hLure').textContent=lureN;$('hAlert').style.width=(alert*100).toFixed(0)+'%'}
}

function resize(){const w=wrap.clientWidth,h=wrap.clientHeight,a=w/h;renderer.setSize(w,h,false);cam.aspect=a;
 const dist=Math.max(29,39/a);cam.position.copy(camDir).multiplyScalar(dist);cam.lookAt(0,0,0.6);cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(wrap);resize();

const sfx={ac:null,out:null,on:true,
 init(){if(this.ac)return;try{this.ac=new(window.AudioContext||window.webkitAudioContext)();this.out=this.ac.createGain();this.out.gain.value=0.6;this.out.connect(this.ac.destination)}catch(e){this.ac=null}},
 tone(f,d,type,v,f2){const ac=this.ac;if(!ac||!this.on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||0.1,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+d+0.03)},
 noise(d,v,fr){const ac=this.ac;if(!ac||!this.on)return;const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=fr||1000;g.gain.value=v;s.connect(f);f.connect(g);g.connect(this.out);s.start()}};

let last=performance.now(),acc=0,musT=0,note=0;
const MUS={};['menu','stealth','chase','blizzard','win','lose','boss','story'].forEach(k=>{const a=new Audio('assets/audio/'+k+'.mp3');a.preload='auto';a.loop=['menu','stealth','chase','boss','story'].includes(k);a.volume=0;a.addEventListener('error',()=>{a.bad=true});MUS[k]=a});
const ok=k=>MUS[k]&&!MUS[k].bad;
function playM(k,v){const a=MUS[k];if(!ok(k)||!sfx.on)return false;a.volume=v;try{a.currentTime=0;const pr=a.play();if(pr)pr.catch(()=>{})}catch(e){}return true}
function stopAll(){for(const k in MUS)MUS[k].pause()}
function fade(k,to,dt){const a=MUS[k];if(!ok(k))return;a.volume=Math.max(0,Math.min(1,a.volume+(to-a.volume)*Math.min(1,dt*3)))}
function startMenuMusic(){if(state==='menu'&&LV===0&&MUS.menu.paused)playM('menu',0.5)}
addEventListener('pointerdown',startMenuMusic);addEventListener('keydown',startMenuMusic);
const tune=[440,0,523,0,494,440,0,392,440,0,330,0,392,349,330,0];
function frame(now){requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(state==='play'){acc+=dt;while(acc>=1/60&&state==='play'){update(1/60);acc-=1/60}
  if(L.id==='wake'){const chasing=mice.some(m=>m.state==='chase');fade('stealth',chasing?0.08:0.45,dt);fade('chase',chasing?0.55:0,dt)}
  if(!ok(L.music)){musT-=dt;if(musT<=0){const f=tune[note++%tune.length];if(f){sfx.tone(f,0.6,'sine',0.04);if(note%4===1)sfx.tone(f/2,1.2,'triangle',0.035)}musT=0.42}}}
 else clock+=dt;
 draw(dt);renderer.render(scene,cam)}
requestAnimationFrame(frame);

function setHeroBg(n){$('sBg').style.backgroundImage='url(assets/bg/'+n+'.webp)';const v=$('sVid');v.classList.remove('on');
 v.onloadeddata=()=>{v.classList.add('on');try{const pr=v.play();if(pr)pr.catch(()=>{})}catch(e){}};v.onerror=()=>v.classList.remove('on');v.src='assets/bg/'+n+'.mp4'}
$('playBtn').textContent='Загрузка…';setHeroBg('start');
loadModels(()=>{applyModels();reset();state='menu';$('playBtn').textContent=LV?'В бой':'Играть'});
$('playBtn').addEventListener('click',()=>{sfx.init();try{sfx.ac&&sfx.ac.resume()}catch(e){}if(!howSeen[LV]){howSeen[LV]=1;showHow(LV)}else{$('ovStart').hidden=true;startLevel(LV)}});
$('howBtn').addEventListener('click',()=>{$('ovHow').hidden=true;startLevel(LV)});
$('againBtn').addEventListener('click',()=>{if(nextLv!==LV||L.id==='king'&&nextLv===0)showIntro(nextLv);else{$('ovEnd').hidden=true;startLevel(LV)}});
$('lureBtn').addEventListener('click',placeLure);
$('sneakBtn').addEventListener('click',()=>{sneakT=!sneakT;$('sneakBtn').classList.toggle('on',sneakT);$('sneakBtn').setAttribute('aria-pressed',sneakT)});
$('muteBtn').addEventListener('click',()=>{sfx.on=!sfx.on;$('muteBtn').textContent='Звук: '+(sfx.on?'вкл':'выкл');if(!sfx.on)stopAll();else if(state==='play'){playM(L.music,0.45);if(L.id==='wake')playM('chase',0)}});
addEventListener('keydown',e=>{if(state==='how'&&(e.code==='Enter'||e.code==='Space')){$('howBtn').click();e.preventDefault();return}
 if(state!=='play')return;if(e.code==='KeyE'){placeLure();e.preventDefault();return}
 if(/^(Arrow|Key[WASD]|Shift)/.test(e.code)){keys[e.code]=true;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{keys={}});
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;drag={x:e.clientX,y:e.clientY,dx:0,dz:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}});
cv.addEventListener('pointermove',e=>{if(!drag)return;const c=v=>Math.max(-1,Math.min(1,v));drag.dx=c((e.clientX-drag.x)/60);drag.dz=c((e.clientY-drag.y)/60)});
const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
reset();state='menu';
}
