{
const $=id=>document.getElementById(id);
const wrap=$('game'),cv=$('cv');
const WX=12.6,WZ=8.6,RANGE=4.6,FOV=1.05,DAWN=180,MAXP=520;
const SP={walk:3.0,sneak:1.5,patrol:1.6,track:2.2,chase:2.8,king:2.0};
const OBS=[[-1.3,-5.8,1.3,-3.2],[-10.1,0.35,-4.9,2.65],[-9,3.75,-6,5.75],[7.5,-8.6,11.5,-6.9],[-12.8,-6,-12,-3],[3.25,3.25,4.75,4.75],[11,7,12.4,8.4],[10.8,3.6,12.4,5.2]];
const WARM={x:-10.4,z:-4.5,r:2.6};

const P0=[[-3,-1.5],[3.5,-1.5],[9.5,1.5],[8,6],[1,6.5],[-2.5,2.5]],P1=[[-3,-7],[-9,-6.8],[-11,-1.5],[-11,6.2],[-4,6.6],[-3.5,-0.5]];
const LEVELS=[
 {id:'wake',title:'Гостиная',k:'Ночь Щелкунчика · уровень 1 из 2',dawn:180,music:'stealth',ice:[[6,-1,2.8,1.8]],
  sold:[[-11.3,7.6],[11.3,-3.2],[-10.6,-7.9]],paths:[P0,P1],
  intro:'Мышиный король готовит набег. Прокрадись по заснеженной комнате и разбуди трёх солдатиков до рассвета. Каждый шаг оставляет след, а мыши идут по следам.',
  hint:'Разбуди трёх солдатиков в золотых кругах. Иди: WASD или стрелки, на телефоне тяни пальцем.'},
 {id:'king',title:'Мышиный король',k:'Финал · уровень 2 из 2',dawn:150,music:'boss',ice:[[6,-1,2.4,1.6],[-6.5,-4.2,2.0,1.3],[0.4,2.4,2.0,1.2]],
  sold:[[9.4,-1.2],[-6.5,-6.3],[0.4,4.3]],paths:[P0],king:[-10.6,-7.6],
  intro:'Солдатики проснулись, и тут явился сам Мышиный король. Он идёт по твоим следам. Проведи след прямо через лёд: на льду следы обрываются, король по инерции выбежит на лёд и поскользнётся. Три падения — три короны долой.',
  hint:'Король идёт по твоим следам. Пройди прямо через лёд — король выбежит за тобой и поскользнётся.'}];
let LV=0,L=LEVELS[0],iceList=[],king=null;

const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x0b1430);
const cam=new THREE.PerspectiveCamera(42,1,0.1,200);
const camDir=new THREE.Vector3(0,18,13).normalize();
scene.add(new THREE.HemisphereLight(0xb4c8ff,0x2a2050,0.8));
const moon=new THREE.DirectionalLight(0xd6e2ff,0.8);moon.position.set(-6,18,-10);moon.castShadow=true;
moon.shadow.mapSize.set(1024,1024);Object.assign(moon.shadow.camera,{left:-15,right:15,top:12,bottom:-12,near:1,far:60});scene.add(moon);

const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75},o||{}));
const M={red:mat(0xd8343a),black:mat(0x1d1d24),gold:mat(0xf2c14e,{metalness:0.4,roughness:0.4}),skin:mat(0xf1c9a0),white:mat(0xf4f7ff),
mouse:mat(0x5d5a6e),pink:mat(0xe79aaa),wood:mat(0x7a4a24),green:mat(0x1f7a4d),blue:mat(0x2f5fb3),orange:mat(0xf08a24),
snow:mat(0xe9f0ff,{roughness:0.95}),lamp:new THREE.MeshStandardMaterial({color:0xfff2a8,emissive:0xffd860,emissiveIntensity:1.4}),
star:new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.2})};
const mesh=(geo,m,x,y,z,sh)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;return o};
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);

/* комната */
const floor=mesh(new THREE.PlaneGeometry(WX*2+0.8,WZ*2+0.8),M.snow,0,0,0,false);floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
scene.add(box(WX*2+1.6,6,0.4,mat(0x2b3566),0,3,-WZ-0.6));
scene.add(box(0.4,6,WZ*2+1.2,mat(0x26305e),-WX-0.6,3,0));
scene.add(box(WX*2+1.6,0.5,0.3,mat(0x1b2247),0,0.25,WZ+0.55));
const wc=document.createElement('canvas');wc.width=512;wc.height=300;const g2=wc.getContext('2d');
g2.fillStyle='#111a3d';g2.fillRect(0,0,512,300);g2.fillStyle='#f3f0d8';g2.beginPath();g2.arc(410,70,30,0,7);g2.fill();
[[60,300,150,140],[200,300,120,90],[330,300,170,160]].forEach(t=>{g2.fillStyle='#1e2850';g2.beginPath();g2.moveTo(t[0]-t[2],t[1]);g2.lineTo(t[0],t[1]-t[3]);g2.lineTo(t[0]+t[2],t[1]);g2.fill();
 g2.fillStyle='#e9f0ff';g2.beginPath();g2.moveTo(t[0]-t[2]*0.25,t[1]-t[3]*0.75);g2.lineTo(t[0],t[1]-t[3]);g2.lineTo(t[0]+t[2]*0.25,t[1]-t[3]*0.75);g2.fill()});
for(let i=0;i<6;i++){const x=20+i*85,h=80+(i*53)%70;g2.fillStyle='#283368';g2.fillRect(x,300-h,60,h);g2.fillStyle='#ffcf7a';for(let r=0;r<h/22-1;r++)for(let c=0;c<3;c++)if((i+r+c)%3)g2.fillRect(x+8+c*17,300-h+10+r*22,9,10)}
const win=mesh(new THREE.PlaneGeometry(7,4.1),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(wc)}),-1,3.4,-WZ-0.38,false);scene.add(win);
scene.add(box(7.4,0.25,0.3,M.wood,-1,1.3,-WZ-0.3));scene.add(box(7.4,0.25,0.3,M.wood,-1,5.5,-WZ-0.3));scene.add(box(0.2,4.2,0.25,M.wood,-1,3.4,-WZ-0.3));

const iceGeo=new THREE.CircleGeometry(1,40);
function buildIce(){for(const i of iceList)scene.remove(i.m);iceList=L.ice.map(d=>{const m=mesh(iceGeo,mat(0xbfe6ff,{roughness:0.08,metalness:0.35,transparent:true,opacity:1}),d[0],0.012,d[1],false);
 m.rotation.x=-Math.PI/2;m.scale.set(d[2],d[3],1);scene.add(m);return{x:d[0],z:d[1],rx:d[2],rz:d[3],m,broken:false}})}
function crack(i){i.broken=true;i.m.material.color.setHex(0xdfe8f7);i.m.material.roughness=0.9;i.m.material.metalness=0;i.m.material.opacity=0.55}
const warm=mesh(new THREE.CircleGeometry(WARM.r,40),mat(0x8a5a33,{roughness:0.6}),WARM.x,0.014,WARM.z,false);warm.rotation.x=-Math.PI/2;scene.add(warm);
const rad=new THREE.Group();scene.add(rad);rad.position.set(-12.4,0,-4.5);
for(let i=0;i<7;i++)rad.add(box(0.5,1.3,0.32,mat(0xa3a8b6,{metalness:0.5,roughness:0.4}),0,0.75,-1.4+i*0.47));
const warmLight=new THREE.PointLight(0xff8a3d,1.1,7);warmLight.position.set(-11,1.2,-4.5);scene.add(warmLight);

const sofa=new THREE.Group();scene.add(sofa);sofa.position.set(-7.5,0,1.5);const sm=mat(0x8b2f3a);
sofa.add(box(5,0.8,2.2,sm,0,0.5,0));sofa.add(box(5,1.4,0.5,sm,0,1.1,-0.85));sofa.add(box(0.5,1.1,2.2,sm,-2.5,0.8,0));sofa.add(box(0.5,1.1,2.2,sm,2.5,0.8,0));
const table=new THREE.Group();scene.add(table);table.position.set(-7.5,0,4.75);
table.add(box(3.2,0.18,2.2,M.wood,0,1.1,0));[[-1.4,-0.9],[1.4,-0.9],[-1.4,0.9],[1.4,0.9]].forEach(l=>table.add(box(0.16,1.1,0.16,M.wood,l[0],0.55,l[1])));
table.add(box(0.6,0.3,0.6,M.orange,0.6,1.35,0.2));
const shelf=new THREE.Group();scene.add(shelf);shelf.position.set(9.5,0,-7.75);shelf.add(box(4,3.6,1.2,mat(0x5a3418),0,1.8,0));
[0x2f5fb3,0xd8343a,0xf2c14e,0x1f7a4d,0x6b4fb8].forEach((c,i)=>shelf.add(box(0.35,0.9,0.6,mat(c),-1.4+i*0.6,2.6,0.4)));
[[3.7,0,4.3,0xd8343a],[4.4,0,3.7,0xf2c14e],[4,0.8,4,0x2f5fb3]].forEach(b=>scene.add(box(0.75,0.75,0.75,mat(b[3]),b[0],b[1]+0.38,b[2])));
const tree=new THREE.Group();scene.add(tree);tree.position.set(0,0,-4.5);tree.scale.setScalar(1.3);
tree.add(mesh(new THREE.CylinderGeometry(0.25,0.3,0.6,10),mat(0x5a3418),0,0.3,0));
[[1.3,1.4,1.1],[1.0,1.2,1.9],[0.7,1.0,2.6]].forEach(c=>tree.add(mesh(new THREE.ConeGeometry(c[0],c[1],9),M.green,0,c[2],0)));
tree.add(mesh(new THREE.OctahedronGeometry(0.28),M.star,0,3.3,0));
const bulbs=[];{const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff];let i=0;
 for(let x=-12.4;x<=12.4;x+=0.9){const y=5.4-Math.abs(Math.sin(x*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),x,y,-WZ-0.32,false);scene.add(b);bulbs.push(b);i++}
 for(let z=-8.2;z<=8.2;z+=0.9){const y=5.4-Math.abs(Math.sin(z*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),-WX-0.32,y,z,false);scene.add(b);bulbs.push(b);i++}}
const tl=new THREE.PointLight(0xffb46b,0.7,10);tl.position.set(0,3.5,-4.5);scene.add(tl);

function nutcracker(){const g=new THREE.Group();
 g.add(mesh(new THREE.CylinderGeometry(0.32,0.34,0.5,14),M.black,0,0.25,0));
 g.add(mesh(new THREE.CylinderGeometry(0.42,0.46,0.75,16),M.red,0,0.85,0));
 g.add(mesh(new THREE.CylinderGeometry(0.47,0.47,0.1,16),M.gold,0,0.62,0));
 g.add(mesh(new THREE.SphereGeometry(0.32,16,12),M.skin,0,1.45,0));
 g.add(box(0.42,0.22,0.14,M.white,0,1.3,0.26));
 g.add(mesh(new THREE.CylinderGeometry(0.3,0.34,0.62,16),M.black,0,1.95,0));
 g.add(mesh(new THREE.CylinderGeometry(0.35,0.35,0.08,16),M.gold,0,1.72,0));
 g.add(mesh(new THREE.SphereGeometry(0.1,10,8),M.lamp,0,1.9,0.33));
 return g}
function soldierMesh(){const g=new THREE.Group(),b=new THREE.Group();g.add(b);
 b.add(mesh(new THREE.CylinderGeometry(0.26,0.28,0.45,12),M.black,0,0.22,0));
 b.add(mesh(new THREE.CylinderGeometry(0.34,0.36,0.65,14),M.blue,0,0.77,0));
 b.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.skin,0,1.27,0));
 b.add(mesh(new THREE.CylinderGeometry(0.22,0.25,0.6,14),M.red,0,1.7,0));
 b.add(mesh(new THREE.CylinderGeometry(0.03,0.03,1.3,6),M.gold,0.42,0.9,0));
 return{g,b}}
function mouseMesh(){const g=new THREE.Group();
 const b=mesh(new THREE.SphereGeometry(0.5,16,12),M.mouse,0,0.38,0);b.scale.set(0.85,0.7,1.15);g.add(b);
 g.add(mesh(new THREE.SphereGeometry(0.3,14,10),M.mouse,0,0.5,0.6));
 g.add(mesh(new THREE.SphereGeometry(0.07,8,6),M.pink,0,0.48,0.9));
 [-1,1].forEach(s=>{const e=mesh(new THREE.CylinderGeometry(0.17,0.17,0.04,14),M.pink,s*0.2,0.78,0.5);e.rotation.x=Math.PI/2;g.add(e);
  g.add(mesh(new THREE.SphereGeometry(0.05,6,6),M.black,s*0.12,0.58,0.83))});
 const t=mesh(new THREE.CylinderGeometry(0.03,0.02,0.9,6),M.pink,0,0.3,-0.95);t.rotation.x=Math.PI/2-0.4;g.add(t);
 return g}
function label(txt,col){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.arc(32,32,28,0,7);x.fill();
 x.fillStyle='#0b1430';x.font='bold 44px Rubik,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,32,35);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(0.8,0.8,1);s.position.y=1.6;s.visible=false;return s}
function snowman(){if(HOL['snowman-hat']){const o=HOL['snowman-hat'].clone();return fitH(o,1.9)}const g=new THREE.Group();
 g.add(mesh(new THREE.SphereGeometry(0.5,14,10),M.white,0,0.45,0));g.add(mesh(new THREE.SphereGeometry(0.36,14,10),M.white,0,1.1,0));
 g.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.white,0,1.6,0));
 const n=mesh(new THREE.ConeGeometry(0.06,0.3,8),M.orange,0,1.6,0.3);n.rotation.x=Math.PI/2;g.add(n);
 g.add(mesh(new THREE.CylinderGeometry(0.2,0.22,0.3,12),M.black,0,1.92,0));return g}

const heroG=nutcracker();scene.add(heroG);
const MODELS={},MODEL_LIST={hero:['nutcracker',2.2],heroWalk:['nutcracker_walk',2.2],mouse:['mouse',1.6],mouseRun:['mouse_run',1.6],
 soldier:['soldier',1.9],sleep:['soldier_sleep',1.9],wake:['soldier_wake',1.9],tree:['tree',3.6],king:['mouse_king',3.0]};
const CLIPS={hero:{sneak:'hero',walk:'heroWalk'},mouse:{walk:'mouse',run:'mouseRun'},sleep:{doze:'sleep'},wake:{wake:'wake'},king:{walk:'king'}};
let heroRig=null;
function modelBox(obj){obj.updateMatrixWorld(true);const b=new THREE.Box3();let skinned=false;
 obj.traverse(o=>{if(o.isBone){skinned=true;const v=new THREE.Vector3();o.getWorldPosition(v);b.expandByPoint(v)}});
 if(!skinned)return new THREE.Box3().setFromObject(obj);b.max.y+=(b.max.y-b.min.y)*0.12;return b}
function fitModel(obj,h,flip){const b=modelBox(obj),sz=new THREE.Vector3();b.getSize(sz);obj.scale.multiplyScalar(h/(sz.y||1));
 const b2=modelBox(obj),c=new THREE.Vector3();b2.getCenter(c);obj.position.x-=c.x;obj.position.z-=c.z;obj.position.y-=b2.min.y;
 let rig=false;obj.traverse(o=>{if(o.isBone)rig=true;if(o.isMesh){o.castShadow=true;o.frustumCulled=false}});
 const w=new THREE.Group(),r=new THREE.Group();r.rotation.y=rig&&flip!==false?Math.PI:0;r.add(obj);w.add(r);return w}
const VNAT={};
function natSpeed(sc,clip){let foot=null;sc.traverse(o=>{if(!foot&&o.isBone&&/LeftFoot$/.test(o.name))foot=o});if(!foot)return 0;
 const mx=new THREE.AnimationMixer(sc);mx.clipAction(clip).play();let sum=0,pz=null;const v=new THREE.Vector3();
 for(let i=0;i<=120;i++){mx.setTime(clip.duration*i/120);sc.updateMatrixWorld(true);foot.getWorldPosition(v);if(pz!==null)sum+=Math.abs(v.z-pz);pz=v.z}
 mx.stopAllAction();mx.uncacheRoot(sc);return sum/(1.2*clip.duration)}
function makeRig(k){const g=MODELS[k];if(!g)return null;const sc=THREE.SkeletonUtils?THREE.SkeletonUtils.clone(g.scene):g.scene.clone();
 const w=fitModel(sc,MODEL_LIST[k][1],!(k==='mouse'||k==='king')),rig={w,mixer:null,actions:{},cur:null};const list=CLIPS[k];if(!list)return rig;
 for(const name in list){const src=MODELS[list[name]];const clip=src&&src.animations&&src.animations[0];if(!clip)continue;
  const key=k+'.'+name;if(VNAT[key]===undefined)VNAT[key]=natSpeed(sc,clip);
  if(!rig.mixer)rig.mixer=new THREE.AnimationMixer(sc);rig.actions[name]={a:rig.mixer.clipAction(clip),v:VNAT[key],d:clip.duration}}
 return rig}
function setAnim(r,name,ts,once){if(!r||!r.mixer)return;const A=r.actions[name]||Object.values(r.actions)[0];if(!A)return;
 if(r.cur!==A){if(r.cur)r.cur.a.fadeOut(0.2);A.a.reset();if(once){A.a.setLoop(THREE.LoopOnce,1);A.a.clampWhenFinished=true}A.a.fadeIn(0.2).play();r.cur=A}A.a.timeScale=ts}
const ANIM_K=1;
const rateOf=(r,name,sp)=>{const A=r&&r.actions[name];return A&&A.v>0.05?Math.max(0.6,Math.min(2.4,sp/(A.v*ANIM_K))):1};
const clearKids=o=>{while(o.children.length)o.remove(o.children[0])};
function loadModels(done){if(!THREE.GLTFLoader){done();return}const L=new THREE.GLTFLoader(),keys=Object.keys(MODEL_LIST);let left=keys.length;
 keys.forEach(k=>L.load('assets/models/'+MODEL_LIST[k][0]+'.glb',g=>{MODELS[k]=g;if(--left===0)done()},undefined,()=>{if(--left===0)done()}))}
function soldierLook(s,mode){s.mode=mode;s.t=0;const k=mode==='sleep'?'sleep':mode==='wake'?'wake':'soldier';const r=makeRig(k);
 if(!r){if(mode==='sleep'){s.b.rotation.z=Math.PI/2;s.b.position.set(0,0.3,0)}return}
 clearKids(s.b);s.b.rotation.z=0;s.b.position.set(0,0,0);s.b.add(r.w);s.rig=r;
 if(mode==='sleep')setAnim(r,'doze',0.8);if(mode==='wake')setAnim(r,'wake',1.2,true)}
const PROPS=[['loungeSofa',sofa,5.2,2.3,0],['tableCoffee',table,3.0,2.0,0],['bookcaseClosedWide',shelf,4.0,1.3,0],['pottedPlant',null,1.2,1.2,0,11.6,7.6]];
function loadProps(){if(!THREE.GLTFLoader)return;const L=new THREE.GLTFLoader();
 for(const pr of PROPS)L.load('assets/models/kenney/'+pr[0]+'.glb',g=>{const o=g.scene;o.rotation.y=pr[4];o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);
  const k=Math.min(pr[2]/(sz.x||1),pr[3]/(sz.z||1));o.scale.multiplyScalar(k);o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);
  o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});
  let host=pr[1];if(!host){host=new THREE.Group();host.position.set(pr[5],0,pr[6]);scene.add(host)}else clearKids(host);host.add(o)},undefined,()=>{})}
const HOL={},TRAIN_ROT=0;let train=[],trainA=0;
function fitH(o,h,rot){o.rotation.y=rot||0;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);o.scale.multiplyScalar(h/(sz.y||1));
 o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});const w=new THREE.Group();w.add(o);return w}
const DECOR=[['present-a-cube',-0.95,0,-3.45,0.55,0.3],['present-b-round',1.0,0,-3.5,0.5,0],['present-a-rectangle',0.15,0,-3.3,0.45,0.2],['present-b-cube',-1.0,0,-5.5,0.5,0.6],['present-a-cube',1.1,0,-5.4,0.4,-0.4],
 ['wreath-decorated',-7,3.3,-8.62,1.5,0],['wreath-decorated',6.2,3.3,-8.62,1.5,0],['sock-red-cane',-12.72,2.4,5.2,1.0,Math.PI/2],['sock-green',-12.72,2.4,6.4,1.0,Math.PI/2],
 ['reindeer',11.5,0,4.4,1.5,-Math.PI/2],
 ['gingerbread-man',-7.0,0,4.75,0.5,0.4,'table'],['candy-cane-red',-4.4,0,0.2,0.9,0.5]];
function loadHoliday(){if(!THREE.GLTFLoader)return;const L=new THREE.GLTFLoader(),files=[...new Set(DECOR.map(d=>d[0]).concat(['snowman-hat','train-locomotive','train-wagon']))];let left=files.length;
 files.forEach(f=>L.load('assets/models/holiday-kit/'+f+'.glb',g=>{HOL[f]=g.scene;if(--left===0)placeHoliday()},undefined,()=>{if(--left===0)placeHoliday()}))}
function placeHoliday(){for(const d of DECOR){const g=HOL[d[0]];if(!g)continue;const w=fitH(g.clone(),d[4],d[5]);let y=d[2];
  if(d[6]==='table'){const tb=new THREE.Box3().setFromObject(table);y=tb.max.y}w.position.set(d[1],y,d[3]);scene.add(w)}
 ['train-locomotive','train-wagon','train-wagon'].forEach(f=>{if(HOL[f]){const w=fitH(HOL[f].clone(),0.55,0);scene.add(w);train.push(w)}})}
function applyModels(){loadProps();loadHoliday();const h=makeRig('hero');if(h){clearKids(heroG);heroG.add(h.w);heroRig=h}
 const t=makeRig('tree');if(t){clearKids(tree);tree.add(t.w)}}
const prMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(0.13,10),new THREE.MeshBasicMaterial({color:0x5c74b0}),MAXP);scene.add(prMesh);
const PR=[];for(let i=0;i<MAXP;i++)PR.push({x:0,z:0,h:0,born:-99,life:0,seq:-1});
const dummy=new THREE.Object3D();
const flN=700,flGeo=new THREE.BufferGeometry(),flPos=new Float32Array(flN*3);
for(let i=0;i<flN;i++){flPos[i*3]=(Math.random()-0.5)*28;flPos[i*3+1]=Math.random()*9;flPos[i*3+2]=(Math.random()-0.5)*20}
flGeo.setAttribute('position',new THREE.BufferAttribute(flPos,3));
const flMat=new THREE.PointsMaterial({color:0xffffff,size:0.12,transparent:true,opacity:0.55});scene.add(new THREE.Points(flGeo,flMat));

const soldiers=LEVELS[0].sold.map(p=>{const s=soldierMesh();scene.add(s.g);s.g.position.set(p[0],0,p[1]);
 const ring=mesh(new THREE.TorusGeometry(1.1,0.06,8,40),M.star,0,0.05,0,false);ring.rotation.x=Math.PI/2;s.g.add(ring);
 const prog=mesh(new THREE.RingGeometry(0.85,1.0,40,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;s.g.add(prog);
 return{x:p[0],z:p[1],g:s.g,b:s.b,ring,prog,p:0,awake:false,lp:-1}});

let sneakT=false;const sneaking=()=>!!(keys.ShiftLeft||keys.ShiftRight||sneakT);
let state='menu',keys={},drag=null,clock=0,p,mice=[],lures=[],seq=0,stepAcc=0,side=1,alert=0,timeLeft=DAWN,metelNext=30,metel=0,
 lureN=2,spotted=0,hintT=0,warned=false,done={},ended=false,tPlay=0,lastSeen=false;

function hint(t,sec){const h=$('hint');h.textContent=t;h.classList.add('show');hintT=sec||5}
function once(k,t,sec){if(done[k])return;done[k]=1;hint(t,sec)}
function makeMouse(path,i,big){const mm=makeRig(big?'king':'mouse');let g;
 if(mm)g=mm.w;else{g=mouseMesh();if(big){g.scale.setScalar(1.9);g.add(mesh(new THREE.CylinderGeometry(0.3,0.36,0.3,8),M.gold,0,1.05,0.55))}}scene.add(g);
 const R2=big?RANGE*0.85:RANGE,cone=new THREE.Mesh(new THREE.CircleGeometry(R2,24,-FOV/2,FOV),new THREE.MeshBasicMaterial({color:big?0xc48cff:0xffe27a,transparent:true,opacity:0.3,depthWrite:false}));
 cone.rotation.x=-Math.PI/2;const cg=new THREE.Group();cg.rotation.y=-Math.PI/2;cg.position.y=0.04;cg.add(cone);g.add(cg);
 const ex=label('!','#e0433a'),qu=label('?','#f2c14e');if(big){ex.position.y=qu.position.y=3.4}g.add(ex);g.add(qu);
 return{x:path[0][0],z:path[0][1],h:0,r:big?0.9:0.45,path,wi:1,state:big?'sniff':'patrol',t:0,cur:-1,lx:0,lz:0,lost:0,scan:i*0.07,g,cone,ex,qu,lure:null,ph:Math.random()*6,rig:mm,vx:0,vz:0,crowns:3,imm:0,big}}
function reset(){mice.forEach(m=>scene.remove(m.g));lures.forEach(l=>scene.remove(l.g));if(king)scene.remove(king.g);mice=[];lures=[];king=null;L=LEVELS[LV];buildIce();
 p={x:0,z:7.6,vx:0,vz:0,h:Math.PI};PR.forEach(q=>{q.born=-99;q.seq=-1});seq=0;stepAcc=0;alert=0;timeLeft=L.dawn;metelNext=30;metel=0;lureN=2;spotted=0;
 warned=false;done={};ended=false;tPlay=0;clock=0;
 soldiers.forEach((s,i)=>{const q=L.sold[i];s.x=q[0];s.z=q[1];s.g.position.set(q[0],0,q[1]);s.p=0;s.lp=-1;s.cheer=0;
  if(L.id==='wake'){s.awake=false;s.ring.visible=true;s.prog.visible=true;soldierLook(s,'sleep')}else{s.awake=true;s.ring.visible=false;s.prog.visible=false;soldierLook(s,'stand')}});
 L.paths.forEach((path,i)=>mice.push(makeMouse(path,i,false)));
 if(L.king)king=makeMouse([L.king],9,true);
 $('hSoldL').textContent=L.id==='king'?'Короны короля':'Солдатики';
 hint(L.hint,7)}
function startLevel(i){LV=i;reset();state='play';stopAll();playM(L.music,0.45);if(L.id==='wake')playM('chase',0);cv.focus()}
function showIntro(i){LV=i;const d=LEVELS[i];setHeroBg(i?'boss':'start');$('sK').textContent=d.k;$('sTitle').textContent=d.title;$('sText').textContent=d.intro;$('playBtn').textContent=i?'В бой':'Играть';
 $('ovEnd').hidden=true;$('ovStart').hidden=false;reset();state='menu';$('hint').classList.remove('show');stopAll();playM(i?'story':'menu',0.5)}

const iceAt=(x,z)=>iceList.find(i=>!i.broken&&((x-i.x)/i.rx)**2+((z-i.z)/i.rz)**2<1)||null;
const onIce=(x,z)=>!!iceAt(x,z);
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
 sfx.tone(520,0.15,'triangle',0.12,780);hint('Снеговик готов. Мыши поблизости пойдут его проверять.',3)}

function update(dt){
 clock+=dt;tPlay+=dt;
 let ix=0,iz=0;
 if(drag){ix=drag.dx;iz=drag.dz}else{ix=((keys.ArrowRight||keys.KeyD)?1:0)-((keys.ArrowLeft||keys.KeyA)?1:0);iz=((keys.ArrowDown||keys.KeyS)?1:0)-((keys.ArrowUp||keys.KeyW)?1:0)}
 const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
 const ic=onIce(p.x,p.z),acc=ic?2.6:22,sn=sneaking();const ws=sn?SP.sneak:SP.walk;
 p.vx+=(ix*ws-p.vx)*Math.min(1,acc*dt);p.vz+=(iz*ws-p.vz)*Math.min(1,acc*dt);
 if(ic&&il<0.1){p.vx*=0.995;p.vz*=0.995}
 p.x+=p.vx*dt;p.z+=p.vz*dt;collide(p,0.5);
 const spd=Math.hypot(p.vx,p.vz);if(spd>0.4)turn(p,Math.atan2(p.vx,p.vz),18,dt);
 if(ic)once('ice','Лёд: следов не остаётся, но тебя заносит. Хорошо, чтобы оборвать след.',4);
 if(inWarm(p.x,p.z))once('warm','Батарея: здесь следы тают за секунду.',4);
 if(!ic&&spd>0.5){stepAcc+=spd*dt;if(stepAcc>0.55){stepAcc=0;side=-side;const q=PR[seq%MAXP];
  q.x=p.x+Math.cos(p.h)*0.14*side;q.z=p.z-Math.sin(p.h)*0.14*side;q.h=p.h;q.born=clock;q.life=inWarm(p.x,p.z)?1.2:sn?9:28;q.k=sn?0.65:1;q.seq=seq++;
  sfx.noise(0.05,0.035,1800);
  if(seq===40)once('sneak','Зажми Shift или кнопку «Красться»: идёшь медленнее, зато следы мельче и тают за 9 секунд.',6);
  if(seq===8&&L.id==='wake')hint('Видишь? За тобой остаются следы. Мыши идут по следам, а не только смотрят.',5)}}

 metelNext-=dt;if(metelNext<4&&!warned){warned=true;hint('Метель через 3 секунды: заметёт все следы и ослепит мышей.',3)}
 if(metelNext<=0){metel=3;metelNext=25;warned=false;PR.forEach(q=>q.seq=-1);if(!playM('blizzard',0.6))sfx.noise(2.2,0.18,700);
  for(const m of mice)if(m.state==='track'){m.state='lost';m.t=2}}
 metel=Math.max(0,metel-dt);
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

 if(king){const k=king;k.imm=Math.max(0,k.imm-dt);
  if(k.state==='slip'){k.t-=dt;k.x+=k.vx*dt;k.z+=k.vz*dt;k.vx*=0.965;k.vz*=0.965;k.h+=dt*6;collide(k,k.r);if(k.t<=0){k.state='sniff';k.cur=-1;k.imm=2.5}}
  else{const kv=sees(k,p.x,p.z,RANGE*0.85*(metel>0?0.5:1));
   if(kv){if(k.state!=='charge'){spotted++;sfx.tone(160,0.4,'sawtooth',0.15,320)}k.state='charge';k.lx=p.x;k.lz=p.z;k.lost=0}
   if(k.state==='charge'){if(!kv)k.lost+=dt;const d=go(k,k.lx,k.lz,SP.king*1.3,dt);if(!kv&&(d<0.4||k.lost>2)){k.state='rush';k.t=1.2}}
   else if(k.state==='track'){const q=prBySeq(k.cur);if(!q){k.state='rush';k.t=1.6}else if(go(k,q.x,q.z,SP.king,dt)<0.45){const n=nextPr(q);if(n)k.cur=n.seq;else{k.state='rush';k.t=1.8}}}
   else if(k.state==='rush'){k.t-=dt;k.x+=Math.sin(k.h)*SP.king*1.2*dt;k.z+=Math.cos(k.h)*SP.king*1.2*dt;collide(k,k.r);if(k.t<=0){k.state='sniff';k.cur=-1}}
   else{let best=null,bd=1e9;for(const q of PR)if(alive(q)){const d=Math.hypot(q.x-k.x,q.z-k.z);if(d<9&&q.seq<bd){bd=q.seq;best=q}}
    if(best){k.state='track';k.cur=best.seq;once('ktrack','Король учуял твой след! Веди его через лёд.',4)}else go(k,p.x,p.z,SP.king*0.4,dt)}
   const ip=iceAt(k.x,k.z);if(ip&&k.imm<=0){crack(ip);k.state='slip';k.t=2.6;k.vx=Math.sin(k.h)*4.5;k.vz=Math.cos(k.h)*4.5;k.crowns--;
    sfx.tone(900,0.15,'square',0.15,200);sfx.noise(0.5,0.25,500);soldiers.forEach(s=>s.cheer=0.8);
    if(k.crowns<=0)return finish(true);hint('Король поскользнулся! Минус корона. Осталось '+k.crowns+'. Этот лёд треснул — веди его на другой.',4)}}
  if(Math.hypot(k.x-p.x,k.z-p.z)<k.r+0.45)return finish(false,'Мышиный король схватил Щелкунчика. Держи дистанцию и не крадись, когда он близко: он быстрее.')}
 for(const s of soldiers){if(s.awake||L.id!=='wake')continue;
  if(Math.hypot(s.x-p.x,s.z-p.z)<1.4)s.p+=dt/1.1;else s.p=Math.max(0,s.p-dt*0.8);
  if(s.p>=1){s.awake=true;s.ring.visible=false;s.prog.visible=false;soldierLook(s,'wake');[523,659,784].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.25,'triangle',0.12),i*110));
   const n=soldiers.filter(x=>x.awake).length;
   if(n===1){hint('Солдатик проснулся! Если мыши мешают, слепи снеговика-приманку: E или кнопка.',5);$('lureBtn').classList.add('pulse')}
   else if(n<3)hint('Проснулись '+n+' из 3.',3)}}
 if(L.id==='wake'&&soldiers.every(s=>s.awake))return finish(true);
 for(const l of lures)l.life-=dt;
 lures=lures.filter(l=>{if(l.life<=-0.6){scene.remove(l.g);return false}return true});
 timeLeft-=dt;if(timeLeft<=0)return finish(false,L.id==='wake'?'Наступил рассвет, а солдатики так и не проснулись.':'Наступил рассвет, и Мышиный король сбежал. Попробуй ещё раз.');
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

function draw(dt){
 if(p){const hs=Math.hypot(p.vx,p.vz);heroG.position.set(p.x,heroRig?0:Math.abs(Math.sin(clock*10))*0.06*Math.min(1,hs),p.z);heroG.rotation.y=p.h;
  if(heroRig&&heroRig.mixer){if(hs>0.3){const n=sneaking()?'sneak':'walk';setAnim(heroRig,n,rateOf(heroRig,n,hs))}else if(heroRig.cur)heroRig.cur.a.timeScale=0;heroRig.mixer.update(dt)}}
 for(const m of mice){m.g.position.set(m.x,m.rig?0:Math.abs(Math.sin(clock*11+m.ph))*0.06,m.z);m.g.rotation.y=m.h;
  if(m.rig&&m.rig.mixer){const ms=m.state==='chase'?SP.chase:m.state==='track'?SP.track:m.state==='patrol'?SP.patrol:m.state==='lure'&&m.t>=3?SP.track:0,n=m.state==='chase'?'run':'walk';setAnim(m.rig,n,ms?rateOf(m.rig,n,ms):0.05);m.rig.mixer.update(dt)}
  const ch=m.state==='chase';m.cone.material.color.setHex(ch?0xff5a4a:m.state==='track'?0xffb347:0xffe27a);m.cone.material.opacity=ch?0.42:0.3;
  m.cone.scale.setScalar(metel>0?0.5:1);m.ex.visible=ch;m.qu.visible=m.state==='track'||m.state==='lost'||m.state==='lure'}
 if(king){const k=king;k.g.position.set(k.x,0,k.z);k.g.rotation.y=k.h;k.g.rotation.z=k.state==='slip'?Math.sin(clock*18)*0.25:0;
  if(k.rig&&k.rig.mixer){const ks=k.state==='slip'?0:k.state==='charge'?SP.king*1.3:k.state==='rush'?SP.king*1.2:k.state==='track'?SP.king:SP.king*0.4;setAnim(k.rig,'walk',ks?rateOf(k.rig,'walk',ks):0);k.rig.mixer.update(dt)}
  k.cone.material.opacity=k.state==='charge'?0.42:0.26;k.cone.scale.setScalar(metel>0?0.5:1);k.ex.visible=k.state==='charge';k.qu.visible=k.state==='rush'||k.state==='slip'}
 bulbs.forEach((b,i)=>b.visible=Math.sin(clock*2+i*1.7)>-0.6);
 trainA+=dt*0.32;train.forEach((w,i)=>{const a=trainA-i*0.36;w.position.set(Math.cos(a)*2.25,0,-4.5+Math.sin(a)*2.25);w.rotation.y=-a+TRAIN_ROT});
 for(let i=0;i<MAXP;i++){const q=PR[i],a=q.seq<0?1:(clock-q.born)/q.life,s=q.seq<0||a>=1?0:Math.min(1,(1-a)*1.6);
  dummy.position.set(q.x,0.02,q.z);dummy.rotation.set(-Math.PI/2,0,-q.h);dummy.scale.set(s*(q.k||1),s*1.7*(q.k||1),s);dummy.updateMatrix();prMesh.setMatrixAt(i,dummy.matrix)}
 prMesh.instanceMatrix.needsUpdate=true;
 for(const s of soldiers){if(s.cheer>0){s.cheer-=dt;s.g.position.y=Math.abs(Math.sin(s.cheer*12))*0.5}else s.g.position.y=0;if(s.rig&&s.rig.mixer)s.rig.mixer.update(dt);if(s.mode==='wake'){s.t+=dt;const A=s.rig&&s.rig.actions.wake;if(!A||s.t>A.d/1.2+0.3)soldierLook(s,'stand')}
  if(s.awake){if(!s.rig){s.b.rotation.z*=0.88;s.b.position.y*=0.88}}else{s.ring.scale.setScalar(1+Math.sin(clock*3)*0.06);
  if(Math.abs(s.p-s.lp)>0.01){s.lp=s.p;s.prog.geometry.dispose();s.prog.geometry=new THREE.RingGeometry(0.85,1.0,40,1,0,Math.max(0.001,s.p*Math.PI*2))}}}
 for(const l of lures){l.sc=Math.min(1,l.sc+dt*4);l.g.scale.setScalar(l.life<0?Math.max(0.01,1+l.life*1.6):l.sc)}
 const fs=metel>0?7:1.1,wind=metel>0?5:0.3;
 for(let i=0;i<flN;i++){flPos[i*3+1]-=dt*fs;flPos[i*3]+=dt*wind*(0.6+Math.sin(i)*0.4);if(flPos[i*3+1]<0){flPos[i*3+1]=9;flPos[i*3]=(Math.random()-0.5)*28}if(flPos[i*3]>14)flPos[i*3]-=28}
 flGeo.attributes.position.needsUpdate=true;flMat.size=metel>0?0.22:0.12;flMat.opacity=metel>0?0.95:0.55;
 if(state==='play'){
  $('hSold').textContent=L.id==='king'?(king?king.crowns:0)+' из 3':soldiers.filter(s=>s.awake).length+' из 3';$('hTime').textContent=fmt(timeLeft);$('pTime').classList.toggle('warn',timeLeft<20);
  $('hMetel').textContent=metel>0?'сейчас':Math.ceil(metelNext)+' с';$('pMetel').classList.toggle('warn',metel>0||metelNext<4);
  $('hLure').textContent=lureN;$('hAlert').style.width=(alert*100).toFixed(0)+'%'}
}

function resize(){const w=wrap.clientWidth,h=wrap.clientHeight,a=w/h;renderer.setSize(w,h,false);cam.aspect=a;
 const dist=Math.max(31,41/a);cam.position.copy(camDir).multiplyScalar(dist);cam.lookAt(0,0,0.3);cam.updateProjectionMatrix()}
const ro=new ResizeObserver(resize);ro.observe(wrap);resize();

const sfx={ac:null,out:null,on:true,
 init(){if(this.ac)return;try{this.ac=new(window.AudioContext||window.webkitAudioContext)();this.out=this.ac.createGain();this.out.gain.value=0.6;this.out.connect(this.ac.destination)}catch(e){this.ac=null}},
 tone(f,d,type,v,f2){const ac=this.ac;if(!ac||!this.on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||0.1,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+d+0.03)},
 noise(d,v,fr){const ac=this.ac;if(!ac||!this.on)return;const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=fr||1000;g.gain.value=v;s.connect(f);f.connect(g);g.connect(this.out);s.start()}};

let last=performance.now(),acc=0,musT=0,note=0;
const MUS={};['menu','stealth','chase','blizzard','win','lose','boss','story'].forEach(k=>{const a=new Audio('assets/audio/'+k+'.mp3');a.preload='auto';a.loop=k==='menu'||k==='stealth'||k==='chase'||k==='boss'||k==='story';a.volume=0;a.addEventListener('error',()=>{a.bad=true});MUS[k]=a});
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
loadModels(()=>{applyModels();reset();state='menu';$('hint').classList.remove('show');$('playBtn').textContent='Играть'});
$('playBtn').addEventListener('click',()=>{sfx.init();try{sfx.ac&&sfx.ac.resume()}catch(e){}$('ovStart').hidden=true;startLevel(LV)});
$('againBtn').addEventListener('click',()=>{if(nextLv!==LV||nextLv===0&&L.id==='king')showIntro(nextLv);else{$('ovEnd').hidden=true;startLevel(LV)}});
$('lureBtn').addEventListener('click',placeLure);
$('sneakBtn').addEventListener('click',()=>{sneakT=!sneakT;$('sneakBtn').classList.toggle('on',sneakT);$('sneakBtn').setAttribute('aria-pressed',sneakT)});
$('muteBtn').addEventListener('click',()=>{sfx.on=!sfx.on;$('muteBtn').textContent='Звук: '+(sfx.on?'вкл':'выкл');if(!sfx.on)stopAll();else if(state==='play'){playM(L.music,0.45);if(L.id==='wake')playM('chase',0)}});
addEventListener('keydown',e=>{if(state!=='play')return;if(e.code==='KeyE'){placeLure();e.preventDefault();return}
 if(/^(Arrow|Key[WASD]|Shift)/.test(e.code)){keys[e.code]=true;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{keys={}});
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;drag={x:e.clientX,y:e.clientY,dx:0,dz:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}});
cv.addEventListener('pointermove',e=>{if(!drag)return;const c=v=>Math.max(-1,Math.min(1,v));drag.dx=c((e.clientX-drag.x)/60);drag.dz=c((e.clientY-drag.y)/60)});
const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
reset();state='menu';$('hint').classList.remove('show');
}
