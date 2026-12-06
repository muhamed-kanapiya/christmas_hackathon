{
const $=id=>document.getElementById(id);
const wrap=$('game'),cv=$('cv');
const DBG=/[?&]debug/.test(location.search);
/* настройки игрока: сложность, музыка, громкость, подсказки, графика */
const SET=Object.assign({diff:'normal',mus:'orig',mv:0.8,sv:0.8,arrows:true,gfx:'auto',star:false},(()=>{try{return JSON.parse(localStorage.getItem('st_set'))||{}}catch(e){return{}}})());
function saveSet(){try{localStorage.setItem('st_set',JSON.stringify(SET))}catch(e){}}
if((SET.v||0)<2){SET.mus='orig';SET.v=2;saveSet()}/* студийная музыка Gemini стала основной */
const DIFF={easy:{rng:0.82,fov:0.9,chase:0.9,stam:4.2,dawn:70,lure:3,snow:4,king:0.88,dash:3,print:0.7},normal:{rng:1,fov:1,chase:1,stam:5.5,dawn:0,lure:2,snow:3,king:1,dash:0,print:1},
 hard:{rng:1.15,fov:1.12,chase:1.08,stam:7.5,dawn:-45,lure:1,snow:2,king:1.1,dash:-2,print:1.3}};
let DF=DIFF[SET.diff]||DIFF.normal;
const WX=20,WZ=12.5,RANGE=4.8,FOV=1.05,MAXP=700;let BX=WX,BZ=WZ;
const SP={walk:3.2,sneak:1.6,patrol:1.6,track:2.2,chase:2.9,king:2.2};
const bx=(x,z,w,d)=>[x-w/2,z-d/2,x+w/2,z+d/2];

/* ---------- дом: гостиная слева, кухня справа сверху, детская справа снизу ---------- */
const IWALLS=[[1.8,-12.5,2.2,-6.5],[1.8,-3.5,2.2,4],[1.8,7,2.2,12.5],[2,0.3,9,0.7],[12,0.3,20,0.7]];
const PROPS=[
 ['tv','cabinetTelevision',-9,0.8,3.0,1.0,0,1],['tvset','televisionModern',-9,0.8,2.2,0.5,0,0,'tv'],
 ['sofa','loungeSofa',-9,5.6,5.0,2.2,Math.PI,1],['ctable','tableCoffee',-9,3.1,2.4,1.3,0,1],['rug1','rugRectangle',-9,3.2,7,4.4,0,0],
 ['arm','loungeChair',-14.2,3.2,1.8,1.8,Math.PI/2,1],['book1','bookcaseClosedWide',-19.2,8.5,1.2,3.2,Math.PI/2,1],['lamp1','lampRoundFloor',-14.2,0.9,0.8,0.8,0,1],
 ['plant1','pottedPlant',0.6,-11.6,1.2,1.2,0,1],['bear','bear',-3.5,-10.8,1.0,1.0,0.3,0],
 ['k1','kitchenCabinet',5,-11.85,2,1.3,0,1],['k2','kitchenCabinetDrawer',7,-11.85,2,1.3,0,1],['k3','kitchenSink',9,-11.85,2,1.3,0,1],['k4','kitchenStove',11,-11.85,2,1.3,0,1],['k5','kitchenCabinet',13,-11.85,2,1.3,0,1],
 ['fridge','kitchenFridgeLarge',16.3,-11.7,2.2,1.5,0,1],['dtable','tableCloth',11,-5.5,4,2.4,0,1],
 ['c1','chair',9.8,-3.6,0.9,0.9,Math.PI,1],['c2','chair',12.2,-3.6,0.9,0.9,Math.PI,1],['c3','chair',9.8,-7.4,0.9,0.9,0,1],['c4','chair',12.2,-7.4,0.9,0.9,0,1],
 ['toaster','toaster',7,-11.85,0.6,0.4,0,0,'k2'],['coffee','kitchenCoffeeMachine',13,-11.85,0.6,0.5,0,0,'k5'],['trash','trashcan',19,-4,0.8,0.8,0,1],
 ['bed','bedDouble',17.3,4.2,4.4,3.2,-Math.PI/2,1],['desk','desk',5,1.6,2.6,1.2,0,1],['dchair','chairDesk',5,3.0,0.9,0.9,Math.PI,1],['screen','computerScreen',4.6,1.5,0.9,0.3,0,0,'desk'],
 ['box','cardboardBoxOpen',11,11.6,1.3,1.3,0.2,1],['rug2','rugRound',10.5,6.5,4.5,4.5,0,0],['book2','bookcaseOpenLow',19.3,9.5,1.0,2.6,-Math.PI/2,1]];
const HOUSE_OBS=[[-10.3,-9.8,-7.7,-7.2],[-19.95,-4.5,-19.2,-1.5],[-2.25,5.75,-0.75,7.25]].concat(IWALLS,PROPS.filter(p=>p[7]===1).map(p=>bx(p[2],p[3],p[4],p[5])));
const HOUSE_WARM={x:-18,z:-3,r:2.4},TREE={x:-9,z:-8.5};

/* ---------- двор пятиэтажки на Ерубаева ---------- */
const Y={sled:[-15.5,-9.6],start:[-16.5,-6],doors:[-9,8],
 firs:[[-12,-1.5,1],[9.5,-8.5,1.1],[16.5,2.5,1],[-2.5,6.5,0.9],[13.5,9.5,1.05],[-17,2.5,1.1],[-19,-11.3,0.8],[19.2,-0.5,0.8]],
 drifts:[[-4.5,-3],[15,-6.5],[5,10.5]],terr:[2,-5.2],wagon:[-7,5],snowman:[12,-3],fire:[6,4.5],
 benches:[[-13,-11.9],[3.5,-11.9]],lamps:[[-19.2,6],[19.3,7.5]]};
const YARD_OBS=[bx(Y.sled[0],Y.sled[1],2.6,1.2),bx(Y.terr[0],Y.terr[1],3.6,3.6),bx(Y.wagon[0],Y.wagon[1],2.8,1.6),bx(Y.snowman[0],Y.snowman[1],1,1),bx(Y.fire[0],Y.fire[1],1.1,1.1)]
 .concat(Y.firs.map(f=>bx(f[0],f[1],f[2]*2,f[2]*2)),Y.drifts.map(q=>bx(q[0],q[1],1.6,1.6)),Y.benches.map(q=>bx(q[0],q[1],2.2,0.7)),Y.lamps.map(q=>bx(q[0],q[1],0.4,0.4)));
const YARD_WARM={x:Y.fire[0],z:Y.fire[1],r:2.3};
let OBS=HOUSE_OBS,WARM=HOUSE_WARM;

/* ---------- шахта за терриконом: копёр, рельсы с вагонетками, угольные кучи ---------- */
const MN={start:[-17,10.5],kopyor:[2,-8],tracks:[[-2.5,2.6,-8],[6.5,-2.2,10]],heaps:[[-15,-8.5,1.6],[17.5,-5.5,1.5],[-8,11.4,1.3],[5,11.6,1.3]],
 coal:[[-11,-5,2.2],[11.5,-8.5,2.0],[-3,9.6,1.8],[8.5,1.8,2.0]],vent:[-4,-10.6],lamps:[[-15,2],[17.5,-10.5],[17,11.2]],barrels:[[-18.5,-1],[-18.5,0.2],[9,-12]]};
const MINE_OBS=[bx(MN.kopyor[0],MN.kopyor[1],3.6,3.6)].concat(MN.heaps.map(h=>bx(h[0],h[1],h[2]*2,h[2]*2)),MN.lamps.map(q=>bx(q[0]-0.9,q[1],0.4,0.4)),MN.barrels.map(q=>bx(q[0],q[1],0.9,0.9)));
const MINE_WARM={x:MN.vent[0],z:MN.vent[1],r:2.1};
/* ---------- ледовый городок на площади у Дворца горняков ---------- */
const SQ={start:[17.5,11.4],tree:[0,-8.6],irbis:[-12,-5],baiterek:[12,-6],miner:[-14,7],yurt:[13,6.6],
 glass:[[-6.5,-4.6,-2.2,-4.0],[2.2,-4.6,6.5,-4.0],[-9.5,5.8,-6.5,6.4],[6.5,9.2,9.8,9.8]],drifts:[[-17.5,-2],[18,-2.5],[-3,10.8]],lamps:[[-8,-11.9],[8,-11.9]]};
const SQUARE_OBS=[bx(SQ.tree[0],SQ.tree[1],3,3),bx(SQ.irbis[0],SQ.irbis[1],2.2,1.6),bx(SQ.baiterek[0],SQ.baiterek[1],1.8,1.8),bx(SQ.miner[0],SQ.miner[1],1.8,1.8),bx(SQ.yurt[0],SQ.yurt[1],4.2,4.2)]
 .concat(SQ.drifts.map(q=>bx(q[0],q[1],1.6,1.6)),SQ.lamps.map(q=>bx(q[0],q[1],0.4,0.4)));
const SQUARE_WARM={x:SQ.yurt[0],z:SQ.yurt[1]+3,r:1.9};
let GLASS=[],DYN=[];
/* ---------- Центральный парк: финальная карта, втрое больше остальных ---------- */
const PK={bx:30,bz:19,throne:[-24,-16],wheel:[17,-14.5],cages:[[-18.5,-16.8],[-26,-10.5],[-13.5,-17]],
 firs:[[-27,-3,1.1],[-27,8.5,1.2],[-18,16,1.1],[-12,-9,1],[-1,-11.5,1.1],[6,-9,1],[9,13,1.1],[2.5,9.5,0.9],[25,4,1.1],[13,2,0.95],[-16,9.5,1],[-20,-4,1],[24.5,-5.5,0.9],[-5,17,1],[28,15,0.9],[-28,-14,1],[-8,-16.5,0.9]],
 benches:[[-11,-3.6,0],[-4,-4,0],[-6,7.6,Math.PI],[-16.8,2.5,Math.PI/2]],lamps:[[-3,-15],[3,-15],[8,4],[-18,-7.5],[15,8],[-12,11]],snowmen:[[-6,-17.5],[6,-17.5]]};
const PARK_BASE=[bx(PK.throne[0],PK.throne[1],3.2,2.6),bx(PK.wheel[0],PK.wheel[1],6,2.4),bx(-3.6,-19.4,1.2,1.2),bx(3.6,-19.4,1.2,1.2)]
 .concat(PK.snowmen.map(q=>bx(q[0],q[1],1,1)),PK.cages.map(c=>bx(c[0],c[1],1.7,1.7)),
  PK.benches.map(b=>Math.abs(Math.sin(b[2]))>0.5?bx(b[0],b[1],0.7,2.2):bx(b[0],b[1],2.2,0.7)),PK.lamps.map(q=>bx(q[0],q[1],0.4,0.4)));
const PARK_OBS=PARK_BASE.concat(PK.firs.map(f=>bx(f[0],f[1],f[2]*2,f[2]*2)));
const PARK_WARM={x:999,z:999,r:0};
const PKP=[[-21,-9],[-10,-11.5],[-10.5,-14.6],[-16,-14.5],[-21,-13.5]];
const PKM=[[[-16,-1],[-14,-7],[-2,-6.5],[3,0],[0,9],[-12,9]],[[5,-2],[22,-2],[22,10],[5,10]],[[-28,4],[-18,13],[-8,13],[-16,4]],[[8,-8],[26,-8],[26,-17.5],[8,-17.5]]];


const MP=[[[-10,-5.2],[14,-5.2],[14,-10.8],[-10,-10.8]],[[-12,0.5],[10,0.5],[10,4.5],[-12,4.5]],[[-4,8.8],[15,8.8]],[[13,-0.5],[18.3,-0.5],[18.3,4.6],[13,4.6]]];
const QP=[[[-15,-7.5],[-5,-7.5],[-5,-11.2],[-15,-11.2]],[[5,-7.5],[16,-7.5],[16,-11.2],[5,-11.2]],[[-10.4,-2.4],[8.5,-2.4],[8.5,7.0],[-10.4,7.0]],[[-16,8.9],[-6,8.9],[-6,11.6],[-16,11.6]]];
const P0=[[-16,-5],[-4,-5],[-4,8.5],[-12,9.3],[-16.5,7.5],[-16.5,-1]],P1=[[4,-9],[15,-9],[15,-2],[4,-2]],P2=[[4,5],[13,5],[13,10.4],[4,10.4]];
const Y0=[[7,-10.5],[18,-10.5],[18,-4.6],[7,-4.6]],Y1=[[8,6.6],[18.4,6.6],[18.4,11.3],[8,11.3]],Y2=[[-17.5,7.5],[-4.8,7.5],[-4.8,11.2],[-17.5,11.2]],Y3=[[-8,-7.5],[-1,-7.5],[-1,1.2],[-8,1.2]];
const LEVELS=[
 {id:'wake',map:'house',bg:'start',dawn:240,music:'stealth',stealth:true,ice:[[16.5,-7,2.4,1.6]],sold:[[-18.3,-10.8],[18.8,-1.2],[18.8,11.6]],paths:[P0,P1,P2],start:[-2,10.5]},
 {id:'yard',map:'yard',bg:'yard',dawn:270,music:'stealth',stealth:true,ice:[[-10.5,-3.8,2,1.3],[11,1.4,2.2,1.3],[-11.5,9.2,2,1.2],[2.5,8.8,1.8,1.2]],sold:[],paths:[Y0,Y1,Y2,Y3],start:Y.start,
  gifts:[[16,-11.9],[16,11.9],[-18.8,11.8],[2,-1.8]],giftSets:[[[16,-11.9],[18.8,-6],[8.5,-11.9]],[[16,11.9],[10,3.5],[19,9.5]],[[-18.8,11.8],[-14,6],[-10,11.9]],[[2,-1.8],[-6,-11.9],[-2,2.5]]]},
 {id:'mine',map:'mine',bg:'mine',dawn:260,music:'stealth',stealth:true,ice:[],coal:MN.coal,sold:[],paths:MP,start:MN.start,lamps:MN.lamps},
 {id:'square',map:'square',bg:'square',dawn:270,music:'stealth',stealth:true,ice:[[0,2,6.5,3.1],[-14.5,-1,1.6,1.1],[14.5,0.8,1.6,1.1]],sold:[],paths:QP,start:SQ.start,
  shards:[[-17.5,-10.8],[17.5,-10.8],[0,2.2],[-17.5,11.2],[5,11.4]],shardSets:[[[-17.5,-10.8],[-9,-8.5]],[[17.5,-10.8],[9,-9.5]],[[0,2.2],[0,3.9],[-3.5,2]],[[-17.5,11.2],[-17.5,3]],[[5,11.4],[18,-0.5]]]},
 {id:'king',map:'park',bg:'boss',dawn:300,music:'boss',ice:[[-6,2,7.5,4.2]],trenchSets:[[[-14,-6.5],[-20,10],[-4,-10]],[[6,-4],[10,6.5],[16,-8]],[[-2,12],[6,13.5],[20,4]]],
  sold:[[20.8,14],[19.6,14],[18.4,14]],reserveSets:[[[27.5,-12],[27,2],[-27,16]],[[0,-16.6],[-9,-10],[11,-14.5]]],paths:[PKP],mpaths:PKM,maxMice:5,kingWait:25,kingSp:1.12,
  holes:[[-29.6,-1,0],[29.6,-2,1],[-29.6,6,2],[29.6,-13,3],[0,18.6,0]],king:[-21,-13.5],start:[22,14]}];
const tt=window.tr,LT=k=>tt('lv.'+L.id+'.'+k),LTi=(i,k)=>tt('lv.'+LEVELS[i].id+'.'+k),of=(a,b)=>tt('of',{a,b});
const HOW_IC=[['walk','prints','ice','eye','snow'],['gift','prints','ice','eye','snow'],['lamp','cart','prints','eye','snow'],['star','ice','eye','prints','snow'],['walk','trench','eye','cage','snow']];
/* находки: отсылки к Караганде и Казахстану */
const EGGS=[
 {id:'kilem',map:'house',x:-18.6,z:3.5,r:2.6,mk:[[-20.1,4.9,3.5]]},{id:'dombra',map:'house',x:-12.2,z:4.8,r:2.4,mk:[[-12,2.6,5]]},
 {id:'shai',map:'house',x:11,z:-5.5,r:3,mk:[[11,2.6,-5.5]]},{id:'kaska',map:'house',x:5.8,z:1.8,r:2.4,mk:[[6,2.6,1.4]]},
 {id:'terr',map:'house',x:-9,z:-11,r:2.2,alt:[9.5,-10.4],mk:[[-9,3.4,-12.1],[9.5,3.4,-12.1]]},
 {id:'gorka',map:'yard',x:2,z:-5.2,r:3.3,mk:[[2,3.8,-5.2]]},{id:'vagon',map:'yard',x:-7,z:5,r:3.4,mk:[[-7,2.6,5]]},
 {id:'tymak',map:'yard',x:12,z:-3,r:2.3,mk:[[12,3,-3]]},{id:'erub',map:'yard',x:-11,z:-10.8,r:2.4,mk:[[-11.4,3.1,-12.6]]},
 {id:'kopyor',map:'mine',x:2,z:-8,r:3.6,mk:[[2,7.4,-8]]},{id:'doska',map:'mine',x:-12,z:-11,r:2.5,mk:[[-12,4.1,-12.3]]},{id:'den',map:'mine',x:9,z:-11,r:2.6,mk:[[9,4.9,-12.2]]},
 {id:'irbis',map:'square',x:-12,z:-5,r:3,mk:[[-12,3.9,-5]]},{id:'baiterek',map:'square',x:12,z:-6,r:3,mk:[[12,7.3,-6]]},{id:'kiiz',map:'square',x:13,z:6.6,r:3.6,mk:[[13,4.6,6.6]]},
 {id:'minerst',map:'square',x:-14,z:7,r:3,mk:[[-14,5.3,7]]},{id:'dk',map:'square',x:-4,z:-11,r:2.8,mk:[[-4,4.6,-11.5]]},
 {id:'park',map:'park',x:0,z:-17.4,r:3.2,mk:[[0,7.3,-19]]},{id:'koleso',map:'park',x:17,z:-12.2,r:3,mk:[[17,6.2,-13.6]]}];
/* сугробы-укрытия: стоишь внутри — мыши не видят, там же лепятся снежки */
const HIDE={house:[[-7,-2.8,1.3],[6.5,-6,1.2],[16.3,8.3,1.1]],yard:[[-15,-3,1.3],[9,-1.5,1.3],[-1,10.6,1.3]],mine:[[-16,-3.5,1.3],[17,6.8,1.2],[-14.5,6.8,1.2]],
 square:[[-16,-4.5,1.3],[17.5,2.5,1.2],[-12,3.8,1.2]],park:[[-7.5,-15.5,1.3],[-22,4,1.4],[11,-11.5,1.3],[25,-1,1.2],[-10,16.5,1.3],[14,13.5,1.3]]};
const SNOW_MAX=3;
let parkFirs=[],LV=0,L=LEVELS[0],hides=[],cages=[],noises=[],switches=[],shards=[],trains=[],coalList=[],iceList=[],king=null,crumbs=[],balls=[],pops=[],bursts=[],trenches=[],gifts=[],delivered=0;
let eggFound={};try{eggFound=JSON.parse(localStorage.getItem('st_eggs'))||{}}catch(e){}

/* телефоны: текстуры вдвое меньше, без сглаживания; если видеопамять кончилась — безопасный режим после перезагрузки */
const SAFE=(()=>{try{return localStorage.getItem('st_safe')==='1'}catch(e){return false}})();
const LOWQ=SAFE||SET.gfx==='low'||(SET.gfx!=='high'&&(matchMedia('(pointer:coarse)').matches||/[?&]lowq/.test(location.search))),TQ=SAFE?0.35:LOWQ?0.5:1;
function glMsg(t,x){$('glErrT').textContent=t;$('glErrX').textContent=x||'';$('glReload').textContent=tt('gl.reload');$('glErr').hidden=false}
$('glReload').addEventListener('click',()=>location.reload());
addEventListener('error',e=>{if(e&&e.message)glMsg(tt('gl.err'),e.message)});
let renderer;try{renderer=new THREE.WebGLRenderer({canvas:cv,antialias:!LOWQ,powerPreference:'high-performance'})}catch(e){glMsg(tt('gl.fail'),String(e&&e.message||e));throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,SAFE?1:LOWQ?1.25:2));
cv.addEventListener('webglcontextlost',e=>{e.preventDefault();try{localStorage.setItem('st_safe','1')}catch(err){}glMsg(tt('gl.lost'));setTimeout(()=>location.reload(),2200)});
renderer.shadowMap.enabled=!SAFE;renderer.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x070d24);
const cam=new THREE.PerspectiveCamera(42,1,0.1,200);
const camDir=new THREE.Vector3(0,18,12).normalize();let camDist=24;const camT=new THREE.Vector3(0,0,0);
const hemi=new THREE.HemisphereLight(0xc4d4ff,0x2a2050,0.85);scene.add(hemi);
const moon=new THREE.DirectionalLight(0xd6e2ff,0.85);moon.position.set(-8,22,-12);moon.castShadow=true;
moon.shadow.mapSize.set(LOWQ?1024:2048,LOWQ?1024:2048);Object.assign(moon.shadow.camera,{left:-25,right:25,top:18,bottom:-18,near:1,far:70});scene.add(moon,moon.target);
const houseG=new THREE.Group(),yardG=new THREE.Group(),mineG=new THREE.Group(),squareG=new THREE.Group(),parkG=new THREE.Group();scene.add(houseG,yardG,mineG,squareG,parkG);yardG.visible=mineG.visible=squareG.visible=parkG.visible=false;
const MAPG={house:houseG,yard:yardG,mine:mineG,square:squareG,park:parkG};

const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75},o||{}));
const M={red:mat(0xd8343a),black:mat(0x1d1d24),gold:mat(0xf2c14e,{metalness:0.4,roughness:0.4}),skin:mat(0xf1c9a0),white:mat(0xf4f7ff),
 snow:mat(0xf2f6ff,{roughness:0.95}),mouse:mat(0x5d5a6e),wood:mat(0x7a4a24),dark:mat(0x2a1a10),green:mat(0x1f6b45),blue:mat(0x2f5fb3),frame:mat(0xece6d8,{roughness:0.6}),
 steel:mat(0x56657a,{metalness:0.55,roughness:0.45}),coal:mat(0x15151b,{roughness:0.35,metalness:0.25}),fur:mat(0x7a5332,{roughness:1}),
 star:new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.2}),
 bulb:new THREE.MeshBasicMaterial({color:0xffe6a8})};
const mesh=(geo,m,x,y,z,sh)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;return o};
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
function canvasTex(w,h,draw,rx,ry){const q=(w>=1024||h>=1024)?TQ:1,c=document.createElement('canvas');c.width=Math.round(w*q);c.height=Math.round(h*q);const cx=c.getContext('2d');if(q!==1)cx.scale(q,q);draw(cx,w,h);const t=new THREE.CanvasTexture(c);
 t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const texRep=(t,x,y)=>{const c=t.clone();c.needsUpdate=true;c.wrapS=c.wrapT=THREE.RepeatWrapping;c.repeat.set(x,y);return c};
function hornPath(g,cx,cy,s){g.beginPath();g.moveTo(cx,cy+s*0.9);g.lineTo(cx,cy);g.stroke();
 [-1,1].forEach(d=>{g.beginPath();g.moveTo(cx,cy);g.bezierCurveTo(cx+d*s*0.2,cy-s*0.8,cx+d*s*1.1,cy-s*0.8,cx+d*s*0.9,cy-s*0.1);
  g.bezierCurveTo(cx+d*s*0.75,cy+s*0.3,cx+d*s*0.4,cy+s*0.1,cx+d*s*0.5,cy-s*0.2);g.stroke()})}

/* ---------- текстуры пола ---------- */
const FW=WX*2+0.8,FD=WZ*2+0.8,PPU=2048/FW;
const fx=x=>(x+FW/2)*PPU,fz=z=>(z+FD/2)*PPU;
function paintSnow(g,w,h,base,shade,blobs){g.fillStyle=base;g.fillRect(0,0,w,h);
 for(let i=0;i<blobs;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(w*0.02,w*0.08),gr=g.createRadialGradient(x,y,0,x,y,r);
  const c=Math.random()<0.5?'255,255,255':shade;gr.addColorStop(0,'rgba('+c+',0.3)');gr.addColorStop(1,'rgba('+c+',0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
 const k=w*h/1048576;
 for(let i=0;i<9000*k;i++){g.fillStyle=Math.random()<0.5?'rgba(150,170,210,0.16)':'rgba(255,255,255,0.55)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,2.4),rnd(1,2.4))}
 for(let i=0;i<500*k;i++){g.fillStyle='rgba(255,255,255,0.95)';g.beginPath();g.arc(rnd(0,w),rnd(0,h),rnd(0.6,1.7),0,7);g.fill()}}
function erase(g,x,y,r,a){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(0,0,0,'+a+')');gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,2*r,2*r)}
/* дом: паркет, а поверх снег, который у стен тает и открывает доски */
const parqTex=canvasTex(512,512,(g,w,h)=>{const pw=128,ph=32;
 for(let y=0;y<h;y+=ph){const off=(y/ph%2)*pw/2;for(let x=-pw;x<w;x+=pw){const c=Math.random();g.fillStyle='hsl('+(22+c*8)+','+(40+c*14)+'%,'+(24+c*12)+'%)';g.fillRect(x+off,y,pw-2,ph-2);
  g.strokeStyle='rgba(0,0,0,0.13)';g.lineWidth=1;for(let k=0;k<4;k++){const yy=y+rnd(4,ph-6);g.beginPath();g.moveTo(x+off,yy);g.bezierCurveTo(x+off+pw*0.3,yy+rnd(-3,3),x+off+pw*0.6,yy+rnd(-3,3),x+off+pw-2,yy);g.stroke()}}}},10,6);
const parquet=mesh(new THREE.PlaneGeometry(FW,FD),mat(0xffffff,{map:parqTex,roughness:0.55,metalness:0.05}),0,-0.01,0,false);parquet.rotation.x=-Math.PI/2;parquet.receiveShadow=true;houseG.add(parquet);
const houseSnowTex=canvasTex(2048,Math.round(FD*PPU),(g,w,h)=>{paintSnow(g,w,h,'#edf2fb','196,212,240',90);
 g.globalCompositeOperation='destination-out';
 for(let i=0;i<900;i++){const s=i%4,d=Math.pow(Math.random(),2)*1.6*PPU;let x,y;
  if(s===0){x=rnd(0,w);y=d}else if(s===1){x=d;y=rnd(0,h)}else if(s===2){x=w-d;y=rnd(0,h)}else{x=rnd(0,w);y=h-d}erase(g,x,y,rnd(0.35,1.2)*PPU,0.9)}
 for(const wl of IWALLS){const n=Math.max(lenOf(wl)*5,6);for(let i=0;i<n;i++){const x=rnd(wl[0],wl[2]),z=rnd(wl[1],wl[3]);erase(g,fx(x+rnd(-0.6,0.6)),fz(z+rnd(-0.6,0.6)),rnd(0.3,0.9)*PPU,0.85)}}
 erase(g,fx(-18.6),fz(-3),2.6*PPU,0.95);
 g.globalCompositeOperation='source-over'});
function lenOf(w){return Math.max(w[2]-w[0],w[3]-w[1])}
const hSnow=mesh(new THREE.PlaneGeometry(FW,FD),mat(0xffffff,{map:houseSnowTex,roughness:0.9,transparent:true}),0,0,0,false);hSnow.rotation.x=-Math.PI/2;hSnow.receiveShadow=true;hSnow.renderOrder=-1;houseG.add(hSnow);

/* стены: синие обои с орнаментом «қошқар мүйіз» */
const wallTex=canvasTex(512,512,(g,w,h)=>{g.fillStyle='#1b2a5e';g.fillRect(0,0,w,h);
 for(let x=0;x<w;x+=64){g.fillStyle='rgba(255,255,255,0.035)';g.fillRect(x,0,32,h)}
 g.strokeStyle='rgba(242,193,78,0.55)';g.lineWidth=5;g.lineCap='round';
 for(let y=0;y<2;y++)for(let x=0;x<2;x++)hornPath(g,128+x*256,150+y*256,46);
 g.fillStyle='rgba(242,193,78,0.35)';for(let y=0;y<2;y++)for(let x=0;x<2;x++){g.beginPath();g.arc(x*256,y*256+20,6,0,7);g.fill()}});
const wallMat=(len,h)=>mat(0xffffff,{map:texRep(wallTex,len/4.3,h/4.3),roughness:0.85});
{const H=houseG;
 const backW=box(WX*2+1.6,6,0.4,wallMat(WX*2+1.6,6),0,3,-WZ-0.6);backW.receiveShadow=true;H.add(backW);
 const leftW=box(0.4,6,WZ*2+1.2,wallMat(WZ*2+1.2,6),-WX-0.6,3,0);leftW.receiveShadow=true;H.add(leftW);
 H.add(box(WX*2+1.6,0.45,0.2,M.wood,0,0.22,-WZ-0.36));H.add(box(0.2,0.45,WZ*2+1.2,M.wood,-WX-0.36,0.22,0));
 H.add(box(WX*2+1.6,0.18,0.25,M.gold,0,5.95,-WZ-0.34));H.add(box(0.25,0.18,WZ*2+1.2,M.gold,-WX-0.34,5.95,0));
 H.add(box(WX*2+1.6,0.5,0.3,mat(0x141b3d),0,0.25,WZ+0.55));H.add(box(0.3,0.5,WZ*2+1.2,mat(0x141b3d),WX+0.55,0.25,0));
 for(const w of IWALLS){const lx=w[2]-w[0],lz=w[3]-w[1],len=Math.max(lx,lz);const m=box(lx,1.6,lz,wallMat(len,1.6),(w[0]+w[2])/2,0.8,(w[1]+w[3])/2);m.receiveShadow=true;H.add(m);
  H.add(box(lx+0.06,0.12,lz+0.06,M.wood,(w[0]+w[2])/2,1.66,(w[1]+w[3])/2))}}

/* окна с видом на Караганду */
const winClones=[];const winTex=new THREE.TextureLoader().load('assets/bg/window.webp',t=>winClones.forEach(c=>{c.image=t.image;c.needsUpdate=true}));winTex.encoding=THREE.sRGBEncoding;
const curtTex=canvasTex(256,64,(g,w,h)=>{for(let x=0;x<w;x++){const v=Math.sin(x/w*Math.PI*8);g.fillStyle='rgb('+Math.round(150+v*40)+','+Math.round(30+v*10)+','+Math.round(48+v*12)+')';g.fillRect(x,0,1,h)}
 g.fillStyle='rgba(242,193,78,0.8)';g.fillRect(0,h-6,w,6)});
const curtM=mat(0xffffff,{map:curtTex,roughness:0.9});
function makeWindow(x,wd,ox){const g=new THREE.Group();g.position.set(x,3.3,-WZ-0.36);houseG.add(g);const t=winTex.clone();if(winTex.image)t.needsUpdate=true;else winClones.push(t);t.repeat.set(wd/8.4*0.7,0.7);t.offset.set(ox,0.15);
 g.add(mesh(new THREE.PlaneGeometry(wd,4.6),new THREE.MeshBasicMaterial({map:t}),0,0,0.01,false));
 [[0,2.4,wd+0.5,0.3],[0,-2.4,wd+0.5,0.3],[-wd/2-0.1,0,0.3,5.1],[wd/2+0.1,0,0.3,5.1],[0,0,0.16,4.6],[0,0.4,wd,0.14]].forEach(f=>g.add(box(f[2],f[3],0.24,M.frame,f[0],f[1],0.12)));
 g.add(box(wd+1,0.22,0.7,M.frame,0,-2.62,0.3));g.add(box(wd+0.8,0.12,0.6,M.white,0,-2.47,0.3));
 [-wd/2-0.9,wd/2+0.9].forEach(cx=>g.add(box(1.5,5.6,0.25,curtM,cx,-0.1,0.4)));
 const rod=mesh(new THREE.CylinderGeometry(0.07,0.07,wd+3.4,10),M.gold,0,2.95,0.5);rod.rotation.z=Math.PI/2;g.add(rod)}
makeWindow(-9,7.5,0.02);makeWindow(9.5,6,0.3);

/* ковёр на стене */
const kilemTex=canvasTex(640,416,(g,w,h)=>{g.fillStyle='#7d1520';g.fillRect(0,0,w,h);
 g.fillStyle='#1d2b66';g.fillRect(12,12,w-24,h-24);g.fillStyle='#8e1b26';g.fillRect(46,46,w-92,h-92);
 g.strokeStyle='#e0b04f';g.lineWidth=3;
 const zig=(x1,y1,x2,y2,a)=>{g.beginPath();const n=Math.round(Math.hypot(x2-x1,y2-y1)/14);for(let i=0;i<=n;i++){const u=i/n,o=(i%2?a:-a);g.lineTo(x1+(x2-x1)*u+(y1===y2?0:o),y1+(y2-y1)*u+(y1===y2?o:0))}g.stroke()};
 zig(24,29,w-24,29,7);zig(24,h-29,w-24,h-29,7);zig(29,24,29,h-24,7);zig(w-29,24,w-29,h-24,7);
 g.strokeStyle='#ead9b5';g.lineWidth=4;g.strokeRect(56,56,w-112,h-112);
 g.fillStyle='#ead9b5';for(let x=80;x<w-70;x+=40){g.beginPath();g.moveTo(x,64);g.lineTo(x+8,72);g.lineTo(x,80);g.lineTo(x-8,72);g.fill();g.beginPath();g.moveTo(x,h-64);g.lineTo(x+8,h-72);g.lineTo(x,h-80);g.lineTo(x-8,h-72);g.fill()}
 const oct=(cx,cy,r,f)=>{g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4;g.lineTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r)}g.closePath();g.fillStyle=f;g.fill();g.strokeStyle='#e0b04f';g.lineWidth=4;g.stroke()};
 [[w*0.25,70],[w*0.5,96],[w*0.75,70]].forEach(m=>{oct(m[0],h/2,m[1],'#1d2b66');oct(m[0],h/2,m[1]*0.6,'#b5302b');g.strokeStyle='#e0b04f';g.lineWidth=5;g.lineCap='round';hornPath(g,m[0],h/2+4,m[1]*0.32)});
 g.strokeStyle='rgba(234,217,181,0.6)';g.lineWidth=3;[[w*0.375,h/2],[w*0.625,h/2]].forEach(c=>hornPath(g,c[0],c[1],18))});
{const k=mesh(new THREE.PlaneGeometry(4.6,3.0),mat(0xffffff,{map:kilemTex,roughness:0.95}),-WX-0.38,3.4,3.5,false);k.rotation.y=Math.PI/2;houseG.add(k);
 for(let i=0;i<24;i++)houseG.add(box(0.02,0.18,0.05,mat(0xead9b5),-WX-0.37,1.82,1.3+i*0.19))}

/* домбра у дивана */
function dombra(){const g=new THREE.Group(),wd=mat(0xa0612f,{roughness:0.55}),dk=mat(0x4a2a14,{roughness:0.5});
 const pts=[[0,0],[0.2,0.03],[0.3,0.14],[0.32,0.3],[0.27,0.48],[0.17,0.62],[0.08,0.7],[0.05,0.74]].map(q=>new THREE.Vector2(q[0],q[1]));
 const body=mesh(new THREE.LatheGeometry(pts,20),wd,0,0,0);body.scale.z=0.45;g.add(body);
 g.add(box(0.1,1.05,0.06,dk,0,1.25,0.05));g.add(box(0.13,0.24,0.07,dk,0,1.88,0.05));
 [-1,1].forEach(s=>{g.add(mesh(new THREE.CylinderGeometry(0.02,0.02,0.16,6),M.frame,s*0.1,1.86,0.05).rotateZ(Math.PI/2));g.add(box(0.008,1.62,0.008,M.frame,s*0.018,1.0,0.16))});
 g.add(box(0.12,0.03,0.04,M.frame,0,0.14,0.15));g.add(mesh(new THREE.CircleGeometry(0.05,12),M.dark,0,0.5,0.15,false));return g}
{const d=dombra();d.position.set(-11.75,0,5.0);d.rotation.set(0,0.25,-0.18);houseG.add(d)}

/* стены дома: батарея, ёлка, гирлянды, подарки */
const rad=new THREE.Group();houseG.add(rad);rad.position.set(-19.6,0,HOUSE_WARM.z);
for(let i=0;i<7;i++)rad.add(box(0.5,1.3,0.32,mat(0xd8dce6,{metalness:0.4,roughness:0.35}),0,0.75,-1.4+i*0.47));
const warmLight=new THREE.PointLight(0xff8a3d,1.1,7);warmLight.position.set(-18.5,1.2,HOUSE_WARM.z);houseG.add(warmLight);
[[-1.8,6.8,0xd8343a],[-1.1,6.2,0xf2c14e],[-1.5,6.5,0x2f5fb3,0.75]].forEach(b=>houseG.add(box(0.75,0.75,0.75,mat(b[2]),b[0],(b[3]||0)+0.38,b[1])));
const tree=new THREE.Group();houseG.add(tree);tree.position.set(TREE.x,0,TREE.z);tree.scale.setScalar(1.3);
[[1.3,1.4,1.1],[1.0,1.2,1.9],[0.7,1.0,2.6]].forEach(c=>tree.add(mesh(new THREE.ConeGeometry(c[0],c[1],9),M.green,0,c[2],0)));
const bulbs=[];{const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff];let i=0;
 for(let x=-WX+0.2;x<=WX;x+=0.9){const y=5.4-Math.abs(Math.sin(x*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),x,y,-WZ-0.3,false);houseG.add(b);bulbs.push(b);i++}
 for(let z=-WZ+0.3;z<=WZ;z+=0.9){const y=5.4-Math.abs(Math.sin(z*0.7))*0.45;const b=mesh(new THREE.SphereGeometry(0.11,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),-WX-0.3,y,z,false);houseG.add(b);bulbs.push(b);i++}}
{const tl=new THREE.PointLight(0xffb46b,0.9,12);tl.position.set(TREE.x,3.5,TREE.z);houseG.add(tl);
 [[11,-5.5],[10.5,7]].forEach(q=>{const l=new THREE.PointLight(0xffd9a0,0.45,12);l.position.set(q[0],4,q[1]);houseG.add(l)})}
const warmH=mesh(new THREE.CircleGeometry(HOUSE_WARM.r,40),new THREE.MeshStandardMaterial({color:0x9a6a3f,roughness:0.7,transparent:true,opacity:0.55}),HOUSE_WARM.x,0.012,HOUSE_WARM.z,false);warmH.rotation.x=-Math.PI/2;houseG.add(warmH);

/* ---------- двор ---------- */
const yardSnowTex=canvasTex(2048,Math.round(FD*PPU),(g,w,h)=>{paintSnow(g,w,h,'#e6eefb','170,190,232',120);
 g.strokeStyle='rgba(150,170,215,0.14)';g.lineWidth=2;for(let i=0;i<260;i++){const x=rnd(0,w),y=rnd(0,h),l=rnd(30,120);g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l/2,y-rnd(4,10),x+l,y);g.stroke()}
 const lin=g.createLinearGradient(0,0,PPU*3,0);lin.addColorStop(0,'rgba(120,140,190,0.35)');lin.addColorStop(1,'rgba(120,140,190,0)');g.fillStyle=lin;g.fillRect(0,0,PPU*3,h);
 const top=g.createLinearGradient(0,0,0,PPU*1.6);top.addColorStop(0,'rgba(120,135,180,0.35)');top.addColorStop(1,'rgba(120,135,180,0)');g.fillStyle=top;g.fillRect(0,0,w,PPU*1.6);
 const trail=pts=>{g.strokeStyle='rgba(140,155,195,0.28)';g.lineCap='round';g.lineJoin='round';g.lineWidth=PPU*1.3;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(fx(q[0]),fz(q[1])):g.moveTo(fx(q[0]),fz(q[1])));g.stroke();
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i],n=Math.hypot(b[0]-a[0],b[1]-a[1])*2.2;for(let k=0;k<n;k++){const u=k/n,x=fx(a[0]+(b[0]-a[0])*u)+rnd(-PPU*0.4,PPU*0.4),y=fz(a[1]+(b[1]-a[1])*u)+rnd(-PPU*0.4,PPU*0.4);
   g.fillStyle='rgba(110,125,170,0.22)';g.beginPath();g.ellipse(x,y,PPU*0.09,PPU*0.15,rnd(0,3),0,7);g.fill()}}};
 trail([[-9,-12.4],[-9,-10],[-12,-8],[-15.5,-8.3]]);trail([[8,-12.4],[8,-9],[4,-3],[-1,2],[-8,9],[-14,12.5]]);
 const fire=g.createRadialGradient(fx(Y.fire[0]),fz(Y.fire[1]),0,fx(Y.fire[0]),fz(Y.fire[1]),PPU*2.4);fire.addColorStop(0,'rgba(90,70,60,0.75)');fire.addColorStop(0.6,'rgba(120,110,120,0.35)');fire.addColorStop(1,'rgba(150,160,200,0)');
 g.fillStyle=fire;g.beginPath();g.arc(fx(Y.fire[0]),fz(Y.fire[1]),PPU*2.4,0,7);g.fill();
 const coal=g.createRadialGradient(fx(Y.terr[0]),fz(Y.terr[1]),PPU*1.5,fx(Y.terr[0]),fz(Y.terr[1]),PPU*3);coal.addColorStop(0,'rgba(60,60,72,0.35)');coal.addColorStop(1,'rgba(60,60,72,0)');
 g.fillStyle=coal;g.fillRect(fx(Y.terr[0])-PPU*3,fz(Y.terr[1])-PPU*3,PPU*6,PPU*6)});
{const f=mesh(new THREE.PlaneGeometry(FW,FD),mat(0xffffff,{map:yardSnowTex,roughness:0.92}),0,0,0,false);f.rotation.x=-Math.PI/2;f.receiveShadow=true;yardG.add(f)}

/* пятиэтажка: фасад с окнами, подъездами, табличкой и растяжкой */
const facadeTex=canvasTex(2048,Math.round(2048*10/42),(g,w,h)=>{const u=w/42,X=x=>(x+21)*u,Yp=y=>h-y*u;
 g.fillStyle='#3a4258';g.fillRect(0,0,w,h);
 for(let i=0;i<4000;i++){g.fillStyle='rgba('+(Math.random()<0.5?'0,0,0':'255,255,255')+',0.05)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,3))}
 g.fillStyle='#262b3a';g.fillRect(0,Yp(0.8),w,0.8*u);
 g.strokeStyle='rgba(10,12,20,0.35)';g.lineWidth=2;for(let y=0.8;y<10;y+=1.84){g.beginPath();g.moveTo(0,Yp(y));g.lineTo(w,Yp(y));g.stroke()}
 for(let x=-21;x<21;x+=3.2){g.beginPath();g.moveTo(X(x),0);g.lineTo(X(x),Yp(0.8));g.stroke()}
 const doorAt=x=>Y.doors.some(d=>Math.abs(d-x)<1.4);
 for(let k=0;k<5;k++)for(let x=-19.4;x<20;x+=3.2){const yb=0.8+k*1.84+0.42,ww=1.3,wh=1.05;if(k===0&&doorAt(x))continue;
  const r=Math.random(),x0=X(x-ww/2),y0=Yp(yb+wh);
  if(k>0&&Math.random()<0.35){g.fillStyle='#2c3346';g.fillRect(X(x-0.95),Yp(yb+0.05),1.9*u,0.5*u);g.strokeStyle='#8c95ad';g.lineWidth=2;for(let q=-0.9;q<=0.9;q+=0.15){g.beginPath();g.moveTo(X(x+q),Yp(yb+0.05));g.lineTo(X(x+q),Yp(yb-0.45));g.stroke()}
   g.fillStyle='#eef3ff';g.fillRect(X(x-0.95),Yp(yb+0.08),1.9*u,0.07*u)}
  if(r<0.42){const gr=g.createLinearGradient(0,y0,0,y0+wh*u);gr.addColorStop(0,'#ffd98f');gr.addColorStop(1,'#e48d3a');g.fillStyle=gr}
  else if(r<0.52)g.fillStyle='#7fa2f0';else g.fillStyle='#141a2b';
  g.fillRect(x0,y0,ww*u,wh*u);
  if(r<0.42&&Math.random()<0.4){const cols=['#ff5a4a','#f2c14e','#5fd39a','#6aa8ff'];for(let q=0;q<9;q++){g.fillStyle=cols[q%4];g.beginPath();g.arc(x0+q*ww*u/8,y0+6+Math.sin(q)*4,2.6,0,7);g.fill()}}
  if(r<0.42&&Math.random()<0.5){g.fillStyle='rgba(120,50,40,0.55)';g.fillRect(x0,y0,ww*u*0.22,wh*u);g.fillRect(x0+ww*u*0.78,y0,ww*u*0.22,wh*u)}
  g.strokeStyle='#d8dce8';g.lineWidth=3;g.strokeRect(x0,y0,ww*u,wh*u);g.beginPath();g.moveTo(x0+ww*u/2,y0);g.lineTo(x0+ww*u/2,y0+wh*u);g.moveTo(x0,y0+wh*u*0.35);g.lineTo(x0+ww*u,y0+wh*u*0.35);g.stroke();
  g.fillStyle='#f4f7ff';g.fillRect(x0-3,y0+wh*u,ww*u+6,5)}
 Y.doors.forEach((d,i)=>{g.fillStyle='#4a3326';g.fillRect(X(d-0.75),Yp(2.1),1.5*u,2.1*u);g.strokeStyle='#2a1c14';g.lineWidth=3;g.strokeRect(X(d-0.75),Yp(2.1),1.5*u,2.1*u);
  g.fillStyle='#c9a24a';g.fillRect(X(d+0.45),Yp(1.1),6,14);g.fillStyle='#9aa3b5';g.fillRect(X(d+0.95),Yp(1.5),14,22);
  for(let s=0;s<3;s++){g.fillStyle=Math.random()<0.6?'#ffd98f':'#141a2b';g.fillRect(X(d-0.4),Yp(3.3+s*1.84),0.8*u,0.6*u)}
  g.fillStyle='#f4f7ff';g.fillRect(X(d-0.35),Yp(2.75),0.7*u,0.38*u);g.fillStyle='#1d4fa3';g.font='bold 15px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(i+2),X(d),Yp(2.56))})});
{const b=box(42,10,1,mat(0xffffff,{map:facadeTex,roughness:0.9}),0,5,-WZ-1.1);b.receiveShadow=true;yardG.add(b);
 yardG.add(box(42,0.25,1.4,M.snow,0,10.05,-WZ-1.1));
 Y.doors.forEach(d=>{yardG.add(box(2.6,0.14,1.4,M.steel,d,2.45,-WZ+0.1));yardG.add(box(2.7,0.18,1.45,M.snow,d,2.6,-WZ+0.1));
  yardG.add(mesh(new THREE.SphereGeometry(0.12,10,8),M.bulb,d,2.25,-WZ+0.3,false));const l=new THREE.PointLight(0xffc27a,0.9,9);l.position.set(d,2.1,-WZ+1);yardG.add(l);
  yardG.add(box(1.8,0.12,0.8,mat(0x6b7286),d,0.06,-WZ+0.35))});
 const sign=canvasTex(512,176,(g,w,h)=>{g.fillStyle='#1d4fa3';g.fillRect(0,0,w,h);g.strokeStyle='#f4f7ff';g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);g.fillStyle='#f4f7ff';
  g.textAlign='left';g.textBaseline='middle';g.font='bold 44px Arial,sans-serif';g.fillText('ЕРУБАЕВА',32,62);g.font='26px Arial,sans-serif';g.fillText('көшесі  улица',34,118);
  g.textAlign='right';g.font='bold 92px Arial,sans-serif';g.fillText('50',w-30,92)});
 yardG.add(mesh(new THREE.PlaneGeometry(1.9,0.66),mat(0xffffff,{map:sign,roughness:0.5}),-11.4,2.6,-WZ-0.59,false));
 const ban=canvasTex(1024,128,(g,w,h)=>{g.fillStyle='#b5302b';g.fillRect(0,0,w,h);g.fillStyle='#e0b04f';g.fillRect(0,6,w,5);g.fillRect(0,h-11,w,5);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff3d6';g.font='bold 54px Georgia,serif';g.fillText('Жаңа жылыңызбен!   С Новым годом!',w/2,h/2+3)});
 yardG.add(mesh(new THREE.PlaneGeometry(10,1.25),mat(0xffffff,{map:ban,roughness:0.8}),-0.5,4.15,-WZ-0.58,false))}

/* забор, сугробы по краям, ели */
{const pl=new THREE.InstancedMesh(new THREE.BoxGeometry(0.12,1.6,0.3),mat(0x6d4b33,{roughness:0.9}),72),cap=new THREE.InstancedMesh(new THREE.BoxGeometry(0.16,0.12,0.34),M.snow,72),d=new THREE.Object3D();
 for(let i=0;i<72;i++){const z=-WZ+i*0.355;d.position.set(-WX-0.6,0.8+Math.sin(i*1.7)*0.06,z);d.rotation.set(0,0,Math.sin(i*2.3)*0.03);d.updateMatrix();pl.setMatrixAt(i,d.matrix);d.position.y+=0.86;d.updateMatrix();cap.setMatrixAt(i,d.matrix)}
 pl.castShadow=true;yardG.add(pl,cap);[0.45,1.25].forEach(y=>yardG.add(box(0.1,0.12,WZ*2+1,mat(0x5a3c28),-WX-0.48,y,0)));
 const sb=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2);
 for(let x=-WX;x<=WX;x+=2.2){const m=mesh(sb,M.snow,x+rnd(-0.4,0.4),0,WZ+1.1,false);m.scale.set(rnd(1.4,1.9),rnd(0.55,0.9),1.2);m.receiveShadow=true;yardG.add(m)}
 for(let z=-WZ;z<=WZ;z+=2.2){const m=mesh(sb,M.snow,WX+1.1,0,z+rnd(-0.4,0.4),false);m.scale.set(1.2,rnd(0.55,0.9),rnd(1.4,1.9));m.receiveShadow=true;yardG.add(m)}
 for(const q of Y.drifts){const m=mesh(sb,M.snow,q[0],0,q[1]);m.scale.set(1.1,0.95,0.95);m.receiveShadow=true;yardG.add(m);const m2=mesh(sb,M.snow,q[0]+0.5,0,q[1]+0.3);m2.scale.set(0.7,0.6,0.6);yardG.add(m2)}}
function fir(s){const g=new THREE.Group(),gm=mat(0x1c5a3c,{roughness:0.9});g.add(mesh(new THREE.CylinderGeometry(0.12,0.16,0.7,8),M.dark,0,0.35,0));
 [[1.15,1.5,1.2],[0.9,1.3,2.0],[0.62,1.1,2.75]].forEach(c=>{g.add(mesh(new THREE.ConeGeometry(c[0],c[1],10),gm,0,c[2],0));g.add(mesh(new THREE.ConeGeometry(c[0]*0.72,c[1]*0.42,10),M.snow,0,c[2]+c[1]*0.3,0))});
 g.scale.setScalar(s);return g}
for(const f of Y.firs){const t=fir(f[2]*1.1);t.position.set(f[0],0,f[1]);t.rotation.y=rnd(0,6);yardG.add(t)}

/* горка-террикон, вагонетка, костёр, фонари */
const coalTex=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#2b2c35';g.fillRect(0,0,w,h);for(let i=0;i<2600;i++){const c=Math.random();g.fillStyle=c<0.5?'rgba(10,10,14,0.6)':c<0.8?'rgba(90,92,108,0.5)':'rgba(230,236,250,0.65)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,3))}},3,2);
const rustTex=canvasTex(256,128,(g,w,h)=>{g.fillStyle='#5b3322';g.fillRect(0,0,w,h);for(let i=0;i<500;i++){g.fillStyle=Math.random()<0.5?'rgba(150,80,40,0.45)':'rgba(30,18,12,0.5)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(4,20))}
 g.fillStyle='rgba(20,12,8,0.7)';[18,64,110].forEach(y=>g.fillRect(0,y,w,5))});
{const t=new THREE.Group();t.position.set(Y.terr[0],0,Y.terr[1]);yardG.add(t);
 t.add(mesh(new THREE.ConeGeometry(2.0,2.8,24,1),mat(0xffffff,{map:coalTex,roughness:0.95}),0,1.4,0));
 t.add(mesh(new THREE.ConeGeometry(1.18,1.6,24,1),mat(0xeaf2ff,{roughness:0.25,metalness:0.1}),0,2.0,0));
 for(let i=0;i<6;i++){const a=i*1.05;const s=mesh(new THREE.SphereGeometry(0.4,10,6,0,Math.PI*2,0,Math.PI/2),M.snow,Math.cos(a)*1.9,0,Math.sin(a)*1.9);s.scale.set(1,0.5,1);t.add(s)}
 t.add(box(0.04,0.8,0.04,M.dark,0,3.15,0));t.add(mesh(new THREE.PlaneGeometry(0.42,0.26),new THREE.MeshStandardMaterial({color:0xd8343a,side:THREE.DoubleSide}),0.22,3.4,0,false))}
{const v=new THREE.Group();v.position.set(Y.wagon[0],0,Y.wagon[1]);yardG.add(v);
 [-0.45,0.45].forEach(z=>v.add(box(4,0.08,0.1,M.steel,0,0.05,z)));for(let x=-1.8;x<=1.8;x+=0.6)v.add(box(0.2,0.06,1.3,M.wood,x,0.02,0));
 const b=mesh(new THREE.CylinderGeometry(1.0,0.72,0.95,4,1),mat(0xffffff,{map:rustTex,roughness:0.8,metalness:0.15}),0,0.95,0);b.rotation.y=Math.PI/4;b.scale.set(1.3,1,0.75);v.add(b);
 v.add(box(1.9,0.08,1.1,M.steel,0,1.43,0));
 [[-0.75,-0.5],[0.75,-0.5],[-0.75,0.5],[0.75,0.5]].forEach(q=>{const w=mesh(new THREE.CylinderGeometry(0.26,0.26,0.12,14),M.dark,q[0],0.3,q[1]);w.rotation.x=Math.PI/2;v.add(w)});
 for(let i=0;i<22;i++){const c=mesh(new THREE.DodecahedronGeometry(rnd(0.14,0.26)),M.coal,rnd(-0.75,0.75),1.4+rnd(0,0.3)*(1-Math.abs(i%7-3)/4),rnd(-0.38,0.38));c.rotation.set(rnd(0,3),rnd(0,3),0);v.add(c)}
 for(let i=0;i<10;i++){const s=mesh(new THREE.SphereGeometry(rnd(0.08,0.16),8,6),M.snow,rnd(-0.7,0.7),1.62+rnd(0,0.12),rnd(-0.3,0.3));s.scale.y=0.5;v.add(s)}}
const fireFx={flames:[],light:null,emb:null,ep:null};
{const f=new THREE.Group();f.position.set(Y.fire[0],0,Y.fire[1]);yardG.add(f);
 f.add(mesh(new THREE.CylinderGeometry(0.5,0.46,1.1,18),mat(0xffffff,{map:rustTex,roughness:0.85}),0,0.55,0));
 f.add(mesh(new THREE.CircleGeometry(0.44,18),new THREE.MeshBasicMaterial({color:0xff7a2a}),0,1.1,0,false).rotateX(-Math.PI/2));
 [[0xff7a2a,0.38,1.0],[0xffb347,0.28,0.85],[0xffe08a,0.16,0.6]].forEach((c,i)=>{const m=mesh(new THREE.ConeGeometry(c[1],c[2],8),new THREE.MeshBasicMaterial({color:c[0],transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false}),0,1.1+c[2]/2,0,false);f.add(m);fireFx.flames.push(m)});
 const l=new THREE.PointLight(0xff8a3d,1.5,10);l.position.set(0,1.9,0);f.add(l);fireFx.light=l;
 const n=40,pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=rnd(-0.3,0.3);pos[i*3+1]=1.2+rnd(0,2.5);pos[i*3+2]=rnd(-0.3,0.3)}
 const eg=new THREE.BufferGeometry();eg.setAttribute('position',new THREE.BufferAttribute(pos,3));fireFx.ep=pos;
 fireFx.emb=new THREE.Points(eg,new THREE.PointsMaterial({color:0xffb347,size:0.09,transparent:true,opacity:0.9,blending:THREE.AdditiveBlending,depthWrite:false}));f.add(fireFx.emb)}
for(const q of Y.lamps){const g=new THREE.Group();g.position.set(q[0],0,q[1]);yardG.add(g);g.add(mesh(new THREE.CylinderGeometry(0.07,0.1,3.6,8),M.steel,0,1.8,0));
 g.add(box(0.5,0.2,0.5,M.steel,0,3.65,0));g.add(mesh(new THREE.SphereGeometry(0.16,10,8),M.bulb,0,3.45,0,false));const l=new THREE.PointLight(0xffd9a0,0.7,9);l.position.set(0,3.2,0);g.add(l)}
const sledRing=mesh(new THREE.TorusGeometry(2.1,0.08,8,64),M.star.clone(),Y.sled[0],0.06,Y.sled[1],false);sledRing.rotation.x=Math.PI/2;yardG.add(sledRing);

/* ---------- шахта: здание с доской почёта, копёр, рельсы, угольные кучи, котельная, прожекторы ---------- */
const XH={},mineLamps=[],steams=[];
const ICE_M=new THREE.MeshStandardMaterial({color:0x9fd6ff,transparent:true,opacity:0.82,roughness:0.12,metalness:0.15,emissive:0x2a6ab0,emissiveIntensity:0.55});
const GLASS_M=new THREE.MeshStandardMaterial({color:0x7cc4ff,transparent:true,opacity:0.38,roughness:0.08,metalness:0.1,emissive:0x1d5aa0,emissiveIntensity:0.55,depthWrite:false});
function steamAt(G,x,y,z,n,size){const pos=new Float32Array(n*3);for(let i=0;i<n;i++){pos[i*3]=rnd(-0.5,0.5);pos[i*3+1]=rnd(0,3);pos[i*3+2]=rnd(-0.5,0.5)}
 const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(pos,3));
 const pts=new THREE.Points(sg,new THREE.PointsMaterial({color:0xe6ecf8,size:size||0.5,transparent:true,opacity:0.32,depthWrite:false}));pts.position.set(x,y,z);G.add(pts);steams.push({pos,pts,G})}
function edgeSnow(G,left,sm){sm=sm||M.snow;const sb=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2);
 for(let x=-WX;x<=WX;x+=2.2){const m=mesh(sb,sm,x+rnd(-0.4,0.4),0,WZ+1.1,false);m.scale.set(rnd(1.4,1.9),rnd(0.55,0.9),1.2);m.receiveShadow=true;G.add(m)}
 for(let z=-WZ;z<=WZ;z+=2.2){const m=mesh(sb,sm,WX+1.1,0,z+rnd(-0.4,0.4),false);m.scale.set(1.2,rnd(0.55,0.9),rnd(1.4,1.9));m.receiveShadow=true;G.add(m);
  if(left){const k=mesh(sb,sm,-WX-1.1,0,z+rnd(-0.4,0.4),false);k.scale.set(1.2,rnd(0.55,0.9),rnd(1.4,1.9));k.receiveShadow=true;G.add(k)}}}
{const G=mineG;
 const snow=canvasTex(2048,Math.round(FD*PPU),(g,w,h)=>{paintSnow(g,w,h,'#dfe6f4','150,165,205',110);
  for(let i=0;i<1400;i++){g.fillStyle='rgba(20,20,28,'+rnd(0.05,0.22)+')';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,4),rnd(1,3))}
  for(const c of MN.coal){const x=fx(c[0]),y=fz(c[1]),r=c[2]*PPU,gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,'rgba(18,18,24,0.96)');gr.addColorStop(0.72,'rgba(28,28,36,0.88)');gr.addColorStop(1,'rgba(40,40,50,0)');
   g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();for(let k=0;k<160;k++){const a=rnd(0,7),d=rnd(0,r*0.85);g.fillStyle='rgba(230,236,250,'+rnd(0.15,0.5)+')';g.fillRect(x+Math.cos(a)*d,y+Math.sin(a)*d,rnd(1,3),rnd(1,3))}}
  for(const tr of MN.tracks){const y=fz(tr[0]);g.fillStyle='rgba(70,62,64,0.4)';g.fillRect(0,y-PPU*0.95,w,PPU*1.9)}
  const vx=fx(MN.vent[0]),vy=fz(MN.vent[1]),v=g.createRadialGradient(vx,vy,0,vx,vy,PPU*2.3);v.addColorStop(0,'rgba(95,82,80,0.8)');v.addColorStop(1,'rgba(120,120,140,0)');g.fillStyle=v;g.fillRect(vx-PPU*2.4,vy-PPU*2.4,PPU*4.8,PPU*4.8)});
 const f=mesh(new THREE.PlaneGeometry(FW,FD),mat(0xffffff,{map:snow,roughness:0.92}),0,0,0,false);f.rotation.x=-Math.PI/2;f.receiveShadow=true;G.add(f);
 const fac=canvasTex(2048,Math.round(2048*10/42),(g,w,h)=>{const u=w/42,X=x=>(x+21)*u,Yp=y=>h-y*u;
  g.fillStyle='#4a241e';g.fillRect(0,0,w,h);
  for(let y=0;y<h;y+=12)for(let x=-((y/12)%2)*12;x<w;x+=24){const c=Math.random();g.fillStyle='rgb('+Math.round(100+c*45)+','+Math.round(42+c*18)+','+Math.round(34+c*14)+')';g.fillRect(x+1,y+1,22,10)}
  g.fillStyle='#2b2f3a';g.fillRect(0,Yp(0.9),w,0.9*u);
  for(let x=-18.5;x<20;x+=4.2){if(Math.abs(x+1)<2.4||Math.abs(x+12)<2)continue;const x0=X(x-1),y0=Yp(5.2),ww=2*u,wh=3.6*u;
   g.fillStyle=Math.random()<0.6?'#f0b860':'#1a1f2e';g.fillRect(x0,y0,ww,wh);g.strokeStyle='#2a1a14';g.lineWidth=4;
   for(let i=1;i<4;i++){g.beginPath();g.moveTo(x0+ww*i/4,y0);g.lineTo(x0+ww*i/4,y0+wh);g.stroke()}for(let i=1;i<5;i++){g.beginPath();g.moveTo(x0,y0+wh*i/5);g.lineTo(x0+ww,y0+wh*i/5);g.stroke()}
   g.strokeRect(x0,y0,ww,wh);g.fillStyle='#e8eef8';g.fillRect(x0-4,y0+wh,ww+8,6)}
  g.fillStyle='#3b3f4a';g.fillRect(X(-3),Yp(4.2),4*u,4.2*u);g.strokeStyle='#1d2028';g.lineWidth=6;for(let i=0;i<8;i++){g.beginPath();g.moveTo(X(-3),Yp(4.2)+i*0.55*u);g.lineTo(X(1),Yp(4.2)+i*0.55*u);g.stroke()}
  g.fillStyle='#1d4fa3';g.fillRect(X(-3.6),Yp(5.6),5.2*u,1.0*u);g.fillStyle='#f4f7ff';g.font='bold 40px Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('ШАХТА № 7',X(-1),Yp(5.1))});
 const b=box(42,10,1,mat(0xffffff,{map:fac,roughness:0.9}),0,5,-WZ-1.1);b.receiveShadow=true;G.add(b);G.add(box(42,0.25,1.4,M.snow,0,10.05,-WZ-1.1));
 const ban=canvasTex(1024,128,(g,w,h)=>{g.fillStyle='#b5302b';g.fillRect(0,0,w,h);g.fillStyle='#e0b04f';g.fillRect(0,6,w,5);g.fillRect(0,h-11,w,5);
  g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff3d6';g.font='bold 44px Georgia,serif';g.fillText('Кеншілер еңбегіне даңқ!   Слава шахтёрскому труду!',w/2,h/2+3)});
 G.add(mesh(new THREE.PlaneGeometry(10,1.25),mat(0xffffff,{map:ban,roughness:0.8}),9,5.9,-WZ-0.58,false));
 const dos=canvasTex(512,320,(g,w,h)=>{g.fillStyle='#7d1520';g.fillRect(0,0,w,h);g.strokeStyle='#e0b04f';g.lineWidth=10;g.strokeRect(6,6,w-12,h-12);
  g.fillStyle='#ffe3a3';g.textAlign='center';g.font='bold 30px Georgia,serif';g.fillText('ДОСКА ПОЧЁТА',w/2,46);g.font='20px Georgia,serif';g.fillText('ҚҰРМЕТ ТАҚТАСЫ',w/2,74);
  for(let r=0;r<2;r++)for(let c=0;c<5;c++){const x=36+c*90,y=94+r*108;g.fillStyle='#e8e2d0';g.fillRect(x,y,70,90);g.fillStyle='#3a3f4c';g.beginPath();g.arc(x+35,y+42,16,0,7);g.fill();g.fillRect(x+12,y+62,46,28);
   g.fillStyle='#e8a92a';g.beginPath();g.arc(x+35,y+34,18,Math.PI,0);g.fill();g.fillStyle='#fff7c0';g.beginPath();g.arc(x+35,y+24,4,0,7);g.fill()}});
 G.add(mesh(new THREE.PlaneGeometry(3.4,2.1),mat(0xffffff,{map:dos,roughness:0.7}),-12,2.7,-WZ-0.58,false));
 const kop=new THREE.Group();kop.position.set(MN.kopyor[0],0,MN.kopyor[1]);G.add(kop);XH.kopyor=kop;
 {const red=mat(0xb5302b,{roughness:0.6});[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(q=>kop.add(box(0.25,9,0.25,red,q[0],4.5,q[1])));
  for(let y=1.5;y<9;y+=1.6){kop.add(box(2.2,0.15,0.15,red,0,y,-1));kop.add(box(2.2,0.15,0.15,red,0,y,1));kop.add(box(0.15,0.15,2.2,red,-1,y,0));kop.add(box(0.15,0.15,2.2,red,1,y,0))}
  [-0.5,0.5].forEach(z=>kop.add(mesh(new THREE.TorusGeometry(0.9,0.08,6,24),M.dark,0,9.2,z)));kop.add(box(2.8,0.8,2.8,mat(0x6b2f25),0,0.4,0))}
 for(const h of MN.heaps){const c=mesh(new THREE.ConeGeometry(h[2]*1.15,h[2]*1.5,14),mat(0xffffff,{map:coalTex,roughness:0.85}),h[0],h[2]*0.75,h[1]);c.receiveShadow=true;G.add(c);
  G.add(mesh(new THREE.ConeGeometry(h[2]*0.5,h[2]*0.5,14),M.snow,h[0],h[2]*1.27,h[1]))}
 for(const tr of MN.tracks){const z=tr[0];[-0.5,0.5].forEach(o=>G.add(box(42,0.1,0.1,M.steel,0,0.08,z+o)));
  const sl=new THREE.InstancedMesh(new THREE.BoxGeometry(0.22,0.06,1.4),M.wood,60),d=new THREE.Object3D();for(let i=0;i<60;i++){d.position.set(-21+i*0.72,0.03,z);d.updateMatrix();sl.setMatrixAt(i,d.matrix)}sl.receiveShadow=true;G.add(sl)}
 for(const q of MN.barrels)G.add(mesh(new THREE.CylinderGeometry(0.42,0.42,1.0,14),mat(0xffffff,{map:rustTex,roughness:0.8}),q[0],0.5,q[1]));
 G.add(box(1.6,0.12,1.2,M.steel,MN.vent[0],0.06,MN.vent[1]));G.add(mesh(new THREE.CylinderGeometry(0.25,0.25,3,10),M.steel,MN.vent[0]+1.3,1.5,MN.vent[1]-0.9));
 steamAt(G,MN.vent[0],0.1,MN.vent[1],50,0.55);{const vl=new THREE.PointLight(0xff9a5a,0.7,6);vl.position.set(MN.vent[0],1,MN.vent[1]);G.add(vl)}
 {const gl=new THREE.PointLight(0xffc27a,0.8,10);gl.position.set(-1,2.6,-11.6);G.add(gl)}
 for(const q of MN.lamps){const g=new THREE.Group();g.position.set(q[0]-0.9,0,q[1]);G.add(g);g.add(mesh(new THREE.CylinderGeometry(0.08,0.12,4.6,8),M.steel,0,2.3,0));g.add(box(1.0,0.12,0.12,M.steel,0,4.5,0));
  const lens=new THREE.MeshStandardMaterial({color:0x333a48,emissive:0xfff2c0,emissiveIntensity:0});[-0.3,0.3].forEach(x=>{g.add(box(0.42,0.36,0.3,M.steel,x,4.75,0.05));g.add(mesh(new THREE.PlaneGeometry(0.34,0.28),lens,x,4.75,0.21,false))});
  const l=new THREE.PointLight(0xfff0c8,0,14);l.position.set(0.9,3.6,0.6);g.add(l);
  const beam=mesh(new THREE.ConeGeometry(2.6,4.6,24,1,true),new THREE.MeshBasicMaterial({color:0xfff0c0,transparent:true,opacity:0.1,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),0.9,2.4,0.6,false);beam.visible=false;g.add(beam);
  mineLamps.push({x:q[0],z:q[1],lens,l,beam})}
 G.add(box(0.5,2.2,WZ*2+1,mat(0x6f7584,{roughness:0.95}),-WX-0.7,1.1,0));G.add(box(0.6,0.15,WZ*2+1,M.snow,-WX-0.7,2.25,0));edgeSnow(G,false)}

/* ---------- площадь: Дворец горняков, ёлка, каток, ледяные скульптуры, юрта ---------- */
const sqBulbs=[];let sqStar=null;
{const G=squareG;
 const snow=canvasTex(2048,Math.round(FD*PPU),(g,w,h)=>{paintSnow(g,w,h,'#b7c6e4','110,130,185',130);
  const cx=fx(0),cy=fz(2);g.save();g.beginPath();g.ellipse(cx,cy,9.2*PPU,5.6*PPU,0,0,7);g.ellipse(cx,cy,6.7*PPU,3.3*PPU,0,0,7);g.clip('evenodd');
  for(let y=0;y<h;y+=PPU*0.5)for(let x=((y/(PPU*0.5))%2)*PPU*0.25;x<w;x+=PPU*0.5){g.fillStyle='rgba(58,70,110,'+rnd(0.45,0.7)+')';g.fillRect(x+2,y+2,PPU*0.5-4,PPU*0.5-4)}
  for(let i=0;i<3000;i++){g.fillStyle='rgba(230,238,255,'+rnd(0.25,0.6)+')';g.fillRect(rnd(0,w),rnd(0,h),rnd(2,6),rnd(2,5))}g.restore();
  const wv=g.createRadialGradient(fx(SQUARE_WARM.x),fz(SQUARE_WARM.z),0,fx(SQUARE_WARM.x),fz(SQUARE_WARM.z),PPU*2.1);wv.addColorStop(0,'rgba(120,90,70,0.6)');wv.addColorStop(1,'rgba(150,150,180,0)');g.fillStyle=wv;g.fillRect(0,0,w,h)});
 const f=mesh(new THREE.PlaneGeometry(FW,FD),mat(0xffffff,{map:snow,roughness:0.92}),0,0,0,false);f.rotation.x=-Math.PI/2;f.receiveShadow=true;G.add(f);
 const dk=canvasTex(2048,Math.round(2048*10/42),(g,w,h)=>{const u=w/42,X=x=>(x+21)*u,Yp=y=>h-y*u;g.fillStyle='#d8c49a';g.fillRect(0,0,w,h);
  for(let i=0;i<3000;i++){g.fillStyle='rgba(120,90,50,0.07)';g.fillRect(rnd(0,w),rnd(0,h),rnd(1,3),rnd(1,3))}
  g.fillStyle='#b9a37a';g.fillRect(0,Yp(1.2),w,1.2*u);g.fillRect(0,Yp(7.6),w,0.35*u);
  for(let x=-19;x<20;x+=3){if(Math.abs(x)<8.5)continue;const x0=X(x-0.7);g.fillStyle=Math.random()<0.7?'#ffd98f':'#2a3046';
   g.beginPath();g.moveTo(x0,Yp(5.6));g.arc(x0+0.7*u,Yp(5.6),0.7*u,Math.PI,0);g.lineTo(x0+1.4*u,Yp(2.2));g.lineTo(x0,Yp(2.2));g.closePath();g.fill();g.strokeStyle='#f4ecd8';g.lineWidth=5;g.stroke()}
  g.fillStyle='#ffcf7a';for(let x=-6;x<=6;x+=3)g.fillRect(X(x-0.6),Yp(5.4),1.2*u,3.6*u)});
 const b=box(42,10,1,mat(0xffffff,{map:dk,roughness:0.9}),0,5,-WZ-1.6);b.receiveShadow=true;G.add(b);G.add(box(42,0.25,1.4,M.snow,0,10.05,-WZ-1.6));
 const col=mat(0xf2ead8,{roughness:0.6});for(let x=-7;x<=7;x+=2)G.add(mesh(new THREE.CylinderGeometry(0.32,0.38,6,14),col,x,3,-WZ-0.4));
 G.add(box(16.4,0.35,1.4,col,0,0.17,-WZ-0.3));G.add(box(16.6,0.9,1.1,col,0,6.45,-WZ-0.45));
 const fr=canvasTex(1024,64,(g,w,h)=>{g.fillStyle='#efe6d2';g.fillRect(0,0,w,h);g.fillStyle='#6b5434';g.font='bold 30px Georgia,serif';g.textAlign='center';g.textBaseline='middle';g.fillText('КЕНШІЛЕР МӘДЕНИЕТ САРАЙЫ   ДВОРЕЦ КУЛЬТУРЫ ГОРНЯКОВ',w/2,h/2+2)});
 G.add(mesh(new THREE.PlaneGeometry(16,0.8),mat(0xffffff,{map:fr,roughness:0.7}),0,6.45,-WZ+0.11,false));
 {const sh=new THREE.Shape();sh.moveTo(-8.3,0);sh.lineTo(8.3,0);sh.lineTo(0,2.2);sh.closePath();G.add(mesh(new THREE.ShapeGeometry(sh),col,0,6.9,-WZ-0.45,false))}
 {const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff];for(let i=0,x=-WX;x<=WX;x+=0.8,i++){const bl=mesh(new THREE.SphereGeometry(0.1,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),x,1.6+Math.abs(Math.sin(x*0.6))*0.3,-WZ-0.95,false);G.add(bl);sqBulbs.push(bl)}}
 const tr=new THREE.Group();tr.position.set(SQ.tree[0],0,SQ.tree[1]);G.add(tr);XH.sqtree=tr;
 [[2.4,2.6,2],[1.9,2.2,3.6],[1.3,1.9,5]].forEach(c=>tr.add(mesh(new THREE.ConeGeometry(c[0],c[1],10),M.green,0,c[2],0)));
 {const s=new THREE.Shape();for(let i=0;i<10;i++){const a=Math.PI/2+i*Math.PI/5,r=i%2?0.38:0.9;s[i?'lineTo':'moveTo'](Math.cos(a)*r,Math.sin(a)*r)}s.closePath();
  sqStar=mesh(new THREE.ExtrudeGeometry(s,{depth:0.18,bevelEnabled:false}),new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.6}),SQ.tree[0],7.9,SQ.tree[1]+0.4,false);sqStar.visible=false;G.add(sqStar)}
 {const l=new THREE.PointLight(0xffc27a,1.2,14);l.position.set(SQ.tree[0],4,SQ.tree[1]+2);G.add(l);const r=new THREE.PointLight(0x5fb8ff,1.3,12);r.position.set(0,1.6,2);G.add(r)}
 {const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff,0xd06bff],top=[SQ.tree[0],6.6,SQ.tree[1]];
  [[-8,3.7,-11.9],[8,3.7,-11.9],[-12,2.6,-5],[12,2.6,-6],[-14,2.6,7],[13,3.2,6.6]].forEach((a,j)=>{for(let i=1;i<14;i++){const u=i/14,x=a[0]+(top[0]-a[0])*u,z=a[2]+(top[2]-a[2])*u,y=a[1]+(top[1]-a[1])*u-Math.sin(u*Math.PI)*1.1;
   const b=mesh(new THREE.SphereGeometry(0.09,8,6),new THREE.MeshBasicMaterial({color:cols[(i+j)%5]}),x,y,z,false);G.add(b);sqBulbs.push(b)}})}
 const ir=new THREE.Group();ir.position.set(SQ.irbis[0],0,SQ.irbis[1]);G.add(ir);XH.irbis=ir;ir.add(box(2.0,0.8,1.4,ICE_M,0,0.4,0));ir.add(mesh(new THREE.SphereGeometry(0.7,12,10),ICE_M,0,1.4,0));
 const mi=new THREE.Group();mi.position.set(SQ.miner[0],0,SQ.miner[1]);G.add(mi);XH.miner=mi;mi.add(box(1.4,1.6,1.4,mat(0x7d7f86),0,0.8,0));mi.add(mesh(new THREE.CylinderGeometry(0.35,0.4,1.8,10),mat(0x8a5a2b,{metalness:0.5,roughness:0.4}),0,2.5,0));
 const yu=new THREE.Group();yu.position.set(SQ.yurt[0],0,SQ.yurt[1]);G.add(yu);XH.yurt=yu;yu.add(mesh(new THREE.CylinderGeometry(2,2,1.6,24),M.white,0,0.8,0));yu.add(mesh(new THREE.ConeGeometry(2.1,1.4,24),M.white,0,2.3,0));
 {const l=new THREE.PointLight(0xffa860,0.9,8);l.position.set(SQ.yurt[0],1.4,SQ.yurt[1]+2.6);G.add(l)}steamAt(G,SQ.yurt[0],3.4,SQ.yurt[1],30,0.4);
 {const bt=new THREE.Group();bt.position.set(SQ.baiterek[0],0,SQ.baiterek[1]);G.add(bt);XH.baiterek=bt;bt.add(box(1.8,0.6,1.8,ICE_M,0,0.3,0));bt.add(mesh(new THREE.CylinderGeometry(0.28,0.42,4.4,10),ICE_M,0,2.8,0));
  for(let i=0;i<10;i++){const a=i/10*Math.PI*2,r=mesh(new THREE.CylinderGeometry(0.05,0.07,1.9,6),ICE_M,Math.cos(a)*0.45,5.4,Math.sin(a)*0.45);r.rotation.set(Math.sin(a)*0.45,0,-Math.cos(a)*0.45);bt.add(r)}
  const egg=mesh(new THREE.SphereGeometry(0.62,20,14),new THREE.MeshStandardMaterial({color:0xf2c14e,emissive:0xb07a10,emissiveIntensity:0.6,metalness:0.6,roughness:0.3}),0,5.9,0);egg.scale.y=1.1;bt.add(egg)}
 for(const w of SQ.glass){G.add(box(w[2]-w[0],1.5,w[3]-w[1],GLASS_M,(w[0]+w[2])/2,0.75,(w[1]+w[3])/2));G.add(box(w[2]-w[0]+0.06,0.12,w[3]-w[1]+0.06,M.snow,(w[0]+w[2])/2,1.56,(w[1]+w[3])/2))}
 const sb=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2);for(const q of SQ.drifts){const m=mesh(sb,M.snow,q[0],0,q[1]);m.scale.set(1.1,0.9,0.95);m.receiveShadow=true;G.add(m)}
 for(const q of SQ.lamps){const g=new THREE.Group();g.position.set(q[0],0,q[1]);G.add(g);g.add(mesh(new THREE.CylinderGeometry(0.07,0.1,3.8,8),M.steel,0,1.9,0));
  g.add(mesh(new THREE.SphereGeometry(0.28,12,10),M.bulb,0,3.9,0,false));const l=new THREE.PointLight(0xffe0b0,0.7,10);l.position.set(0,3.6,0.4);g.add(l)}
 edgeSnow(G,true,mat(0xb4c3e6,{roughness:0.95}))}

/* мелкие детали находок: чай, каска, тымак */
const glowTex=canvasTex(64,64,(g,w)=>{const r=w/2,gr=g.createRadialGradient(r,r,0,r,r,r);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(0.25,'rgba(242,193,78,0.8)');gr.addColorStop(1,'rgba(242,193,78,0)');g.fillStyle=gr;g.fillRect(0,0,w,w);
 g.fillStyle='rgba(255,250,230,0.95)';g.beginPath();g.moveTo(r,4);g.lineTo(r+4,r-4);g.lineTo(w-4,r);g.lineTo(r+4,r+4);g.lineTo(r,w-4);g.lineTo(r-4,r+4);g.lineTo(4,r);g.lineTo(r-4,r-4);g.closePath();g.fill()});
/* ---------- Центральный парк (финал): замёрзшее озеро, колесо обозрения, сырный трон и клетки ---------- */
const wheel={rot:null,cabins:[],R:5.2,H:6.2,ang:0},pkBulbs=[],pkBench=[],pkSnow=[];
let setParkFirs=()=>{};
function firForest(G,list,cap){const n=cap||list.length,d=new THREE.Object3D(),gm=mat(0x1c5a3c,{roughness:0.9}),ims=[];
 const parts=[[new THREE.CylinderGeometry(0.12,0.16,0.7,8),M.dark,0.35],[new THREE.ConeGeometry(1.15,1.5,10),gm,1.2],[new THREE.ConeGeometry(0.9,1.3,10),gm,2.0],[new THREE.ConeGeometry(0.62,1.1,10),gm,2.75],
  [new THREE.ConeGeometry(0.83,0.63,10),M.snow,1.65],[new THREE.ConeGeometry(0.65,0.55,10),M.snow,2.39],[new THREE.ConeGeometry(0.45,0.46,10),M.snow,3.08]];
 for(const pt of parts){const im=new THREE.InstancedMesh(pt[0],pt[1],n);im.castShadow=true;im.receiveShadow=true;G.add(im);ims.push([im,pt[2]])}
 const set=l=>ims.forEach(([im,y])=>{for(let i=0;i<n;i++){const f=l[i];if(f){const s=f[2]*1.1;d.position.set(f[0],y*s,f[1]);d.rotation.set(0,i*1.7,0);d.scale.setScalar(s)}else{d.position.set(0,-60,0);d.scale.setScalar(0.0001)}d.updateMatrix();im.setMatrixAt(i,d.matrix)}im.instanceMatrix.needsUpdate=true});
 set(list);return set}
/* случайные ели финала: не на тропах мышей, не у окопов, озера, колеса, трона и старта */
function genParkFirs(trs,res,hp){const segs=[];for(const P of PKM.concat([PKP]))for(let i=0;i<P.length;i++)segs.push([P[i],P[(i+1)%P.length]]);
 const dSeg=(x,z,a,b)=>{const vx=b[0]-a[0],vz=b[1]-a[1],L2=vx*vx+vz*vz,t=Math.max(0,Math.min(1,((x-a[0])*vx+(z-a[1])*vz)/L2));return Math.hypot(x-a[0]-vx*t,z-a[1]-vz*t)};
 const fixed=PK.lamps.concat(PK.benches.map(b=>[b[0],b[1]]),PK.snowmen),out=[];let tries=0;
 while(out.length<18&&tries<1500){tries++;const x=rnd(-28,28),z=rnd(-17.6,17.6),s=rnd(0.85,1.2),R=s*1.1+1.1;
  if(((x+6)/10.2)**2+((z-2)/6.8)**2<1)continue;if(Math.abs(x-17)<5.5&&z<-9.5)continue;if(x<-10.5&&z<-7)continue;if(Math.abs(x)<6.5&&z<-14)continue;if(Math.hypot(x-21,z-14)<7.5)continue;
  if(segs.some(g=>dSeg(x,z,g[0],g[1])<R))continue;if(trs.concat(res).some(q=>Math.hypot(q[0]-x,q[1]-z)<3.2))continue;if(hp.some(h=>Math.hypot(h[0]-x,h[1]-z)<h[2]+2.2))continue;
  if(fixed.some(q=>Math.hypot(q[0]-x,q[1]-z)<2.6))continue;if(out.some(f=>Math.hypot(f[0]-x,f[1]-z)<3.4))continue;out.push([x,z,s])}
 return out}
function beam(G,a,b,th,m){const v=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]),L=v.length(),o=box(th,L,th,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize());G.add(o);return o}
{const G=parkG,FWp=PK.bx*2+0.8,FDp=PK.bz*2+0.8,K=2048/FWp,kx=x=>(x+FWp/2)*K,kz=z=>(z+FDp/2)*K;
 const snow=canvasTex(2048,Math.round(FDp*K),(g,w,h)=>{paintSnow(g,w,h,'#9dadd2','92,108,162',170);
  const alley=(pts,wd)=>{g.strokeStyle='rgba(78,92,140,0.36)';g.lineCap='round';g.lineJoin='round';g.lineWidth=K*wd;g.beginPath();pts.forEach((q,i)=>i?g.lineTo(kx(q[0]),kz(q[1])):g.moveTo(kx(q[0]),kz(q[1])));g.stroke();
   for(let i=1;i<pts.length;i++){const A=pts[i-1],B=pts[i],n=Math.hypot(B[0]-A[0],B[1]-A[1])*1.8;for(let k=0;k<n;k++){const u=k/n;g.fillStyle='rgba(70,84,135,0.24)';g.beginPath();
    g.ellipse(kx(A[0]+(B[0]-A[0])*u)+rnd(-K*0.7,K*0.7),kz(A[1]+(B[1]-A[1])*u)+rnd(-K*0.7,K*0.7),K*0.09,K*0.15,rnd(0,3),0,7);g.fill()}}};
  alley([[0,-19.6],[0,-9.5]],2.6);alley([[0,-9.5],[10,-11],[17,-12]],2.2);alley([[0,-9.5],[-12,-12.5],[-21,-13.5]],2.2);
  alley([[3.6,2],[12,6],[22,14],[30.4,15]],2.2);alley([[-15.6,2],[-30.4,1]],2);alley([[-6,8.6],[-6,19.6]],2);
  g.strokeStyle='rgba(78,92,140,0.36)';g.lineWidth=K*2.2;g.beginPath();g.ellipse(kx(-6),kz(2),9.8*K,6.5*K,0,0,7);g.stroke();
  g.save();g.translate(kx(-6),kz(2));g.scale(1,4.2/7.5);const rg=g.createRadialGradient(0,0,7.5*K*0.92,0,0,7.5*K*1.2);rg.addColorStop(0,'rgba(60,80,135,0.6)');rg.addColorStop(1,'rgba(60,80,135,0)');
  g.fillStyle=rg;g.beginPath();g.arc(0,0,7.5*K*1.22,0,7);g.fill();g.restore();
  const tx=kx(PK.throne[0]),tz=kz(PK.throne[1]),tg=g.createRadialGradient(tx,tz,0,tx,tz,K*8);tg.addColorStop(0,'rgba(100,70,140,0.5)');tg.addColorStop(1,'rgba(100,70,140,0)');g.fillStyle=tg;g.fillRect(tx-K*8,tz-K*8,K*16,K*16);
  for(let i=0;i<160;i++){const a=rnd(0,7),d=rnd(1.8,7)*K;g.fillStyle='rgba(242,193,78,'+rnd(0.3,0.75)+')';g.fillRect(tx+Math.cos(a)*d,tz+Math.sin(a)*d,rnd(2,5),rnd(2,4))}
  g.fillStyle='rgba(92,102,140,0.42)';g.fillRect(kx(13.2),kz(-16.4),K*7.6,K*3.8)});
 const f=mesh(new THREE.PlaneGeometry(FWp,FDp),mat(0xffffff,{map:snow,roughness:0.92}),0,0,0,false);f.rotation.x=-Math.PI/2;f.receiveShadow=true;G.add(f);
 const out=mesh(new THREE.PlaneGeometry(220,160),mat(0x4f5d88,{roughness:1}),0,-0.03,0,false);out.rotation.x=-Math.PI/2;G.add(out);
 /* ели: внутри парка, ряд за оградой и по бокам */
 const outer=[];for(let x=-38;x<=38;x+=3.1)outer.push([x+rnd(-0.6,0.6),-21.6-rnd(0,2.2),rnd(1.05,1.45)]);
 for(let z=-18;z<=18;z+=3.4){outer.push([-32.6-rnd(0,1.5),z+rnd(-0.6,0.6),rnd(1,1.35)]);outer.push([32.6+rnd(0,1.5),z+rnd(-0.6,0.6),rnd(1,1.35)])}
 firForest(G,outer);setParkFirs=firForest(G,PK.firs,24);
 /* чугунная ограда с воротами */
 const iron=mat(0x232a3e,{metalness:0.5,roughness:0.5}),posts=[];
 for(let x=-PK.bx;x<=PK.bx;x+=0.5)if(Math.abs(x)>4.3)posts.push([x,-PK.bz-0.55]);for(let z=-PK.bz;z<=PK.bz;z+=0.5){posts.push([-PK.bx-0.55,z]);posts.push([PK.bx+0.55,z])}
 {const im=new THREE.InstancedMesh(new THREE.BoxGeometry(0.07,1.25,0.07),iron,posts.length),d=new THREE.Object3D();posts.forEach((q,i)=>{d.position.set(q[0],0.62,q[1]);d.updateMatrix();im.setMatrixAt(i,d.matrix)});G.add(im)}
 [0.25,1.15].forEach(y=>{[-1,1].forEach(s=>{G.add(box(PK.bx-4.3,0.07,0.07,iron,s*(PK.bx+4.3)/2,y,-PK.bz-0.55));G.add(box(0.07,0.07,PK.bz*2,iron,s*(PK.bx+0.55),y,0))})});
 G.add(box(PK.bx-4.3,0.1,0.18,M.snow,-(PK.bx+4.3)/2,1.28,-PK.bz-0.55));G.add(box(PK.bx-4.3,0.1,0.18,M.snow,(PK.bx+4.3)/2,1.28,-PK.bz-0.55));
 const gate=new THREE.Group();gate.position.set(0,0,-PK.bz-0.4);G.add(gate);const gm=mat(0xebe3cf,{roughness:0.6});
 [-3.6,3.6].forEach(x=>{gate.add(box(1.1,4.6,1.1,gm,x,2.3,0));gate.add(box(1.4,0.3,1.4,gm,x,4.75,0));gate.add(box(1.5,0.16,1.5,M.snow,x,4.98,0))});
 gate.add(mesh(new THREE.TorusGeometry(3.6,0.3,10,40,Math.PI),gm,0,4.75,0));
 const sign=canvasTex(1024,232,(g,w,h)=>{g.fillStyle='#1d4fa3';g.fillRect(0,0,w,h);g.strokeStyle='#f4f7ff';g.lineWidth=8;g.strokeRect(10,10,w-20,h-20);g.fillStyle='#f4f7ff';g.textAlign='center';g.textBaseline='middle';
  g.font='bold 78px Georgia,serif';g.fillText('ОРТАЛЫҚ САЯБАҚ',w/2,84);g.font='52px Georgia,serif';g.fillText('ЦЕНТРАЛЬНЫЙ ПАРК',w/2,166)});
 gate.add(mesh(new THREE.PlaneGeometry(5.6,1.27),mat(0xffffff,{map:sign,roughness:0.5}),0,6.05,0.32,false));gate.add(box(5.8,1.45,0.2,iron,0,6.05,0.2));
 {const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff];for(let i=0;i<=16;i++){const a=i/16*Math.PI,b=mesh(new THREE.SphereGeometry(0.1,8,6),new THREE.MeshBasicMaterial({color:cols[i%4]}),Math.cos(a)*3.6,4.75+Math.sin(a)*3.6,0.36,false);gate.add(b);pkBulbs.push(b)}}
 /* колесо обозрения */
 {const W=new THREE.Group();W.position.set(PK.wheel[0],0,PK.wheel[1]);G.add(W);const st=mat(0xd7deea,{metalness:0.5,roughness:0.4}),R=wheel.R,H=wheel.H;
  W.add(box(6,0.4,2.4,mat(0x6b7286),0,0.2,0));
  [[-2.8,0.9],[2.8,0.9],[-2.8,-0.9],[2.8,-0.9]].forEach(q=>beam(W,[q[0],0.3,q[1]],[0,H,Math.sign(q[1])*0.45],0.24,st));
  W.add(box(4,0.14,0.14,st,0,2.6,0.75));W.add(box(4,0.14,0.14,st,0,2.6,-0.75));
  const rot=new THREE.Group();rot.position.set(0,H,0);W.add(rot);wheel.rot=rot;
  [-0.32,0.32].forEach(z=>{rot.add(mesh(new THREE.TorusGeometry(R,0.1,6,64),st,0,0,z));rot.add(mesh(new THREE.TorusGeometry(R*0.5,0.06,6,40),st,0,0,z))});
  for(let i=0;i<12;i++){const a=i/12*Math.PI*2;[-0.32,0.32].forEach(z=>{const sp=box(0.07,R,0.07,st,Math.cos(a)*R/2,Math.sin(a)*R/2,z);sp.rotation.z=a-Math.PI/2;rot.add(sp)})}
  rot.add(mesh(new THREE.CylinderGeometry(0.5,0.5,1.0,18),mat(0xb5302b,{roughness:0.5}),0,0,0).rotateX(Math.PI/2));
  {const cols=[0xff5a4a,0xf2c14e,0x5fd39a,0x6aa8ff,0xd06bff];for(let i=0;i<36;i++){const a=i/36*Math.PI*2,b=mesh(new THREE.SphereGeometry(0.1,8,6),new THREE.MeshBasicMaterial({color:cols[i%5]}),Math.cos(a)*R,Math.sin(a)*R,0.42,false);rot.add(b);pkBulbs.push(b)}}
  const cc=[0xd8343a,0x2f5fb3,0xf2c14e,0x1f7a4d];
  for(let i=0;i<12;i++){const c=new THREE.Group();W.add(c);c.add(box(0.95,0.8,0.72,mat(cc[i%4],{roughness:0.5}),0,-0.35,0));c.add(box(1.1,0.12,0.86,M.white,0,0.1,0));c.add(box(0.06,0.5,0.06,st,0,0.35,0));
   c.add(mesh(new THREE.PlaneGeometry(0.6,0.3),new THREE.MeshBasicMaterial({color:0xffd98f}),0,-0.25,0.37,false));wheel.cabins.push(c)}
  const wl=new THREE.PointLight(0xffc27a,0.9,16);wl.position.set(0,H,2);W.add(wl)}
 /* сырный трон короля */
 {const T=new THREE.Group();T.position.set(PK.throne[0],0,PK.throne[1]);T.rotation.y=0.55;G.add(T);
  const ct=canvasTex(256,256,(g,w,h)=>{g.fillStyle='#f2c14e';g.fillRect(0,0,w,h);for(let i=0;i<24;i++){const x=rnd(0,w),y=rnd(0,h),r=rnd(7,20);g.fillStyle='#d9a334';g.beginPath();g.arc(x,y,r,0,7);g.fill();
   g.fillStyle='#b07c1e';g.beginPath();g.arc(x+r*0.15,y+r*0.15,r*0.72,0,7);g.fill()}});
  const cm=mat(0xffffff,{map:ct,roughness:0.55});
  T.add(box(3,1.1,2.2,cm,0,0.55,0));[-1.3,1.3].forEach(x=>T.add(box(0.5,0.6,2.1,cm,x,1.4,0.05)));
  const sh=new THREE.Shape();sh.moveTo(-1.6,0);sh.lineTo(1.6,0);sh.lineTo(0.95,2.7);sh.lineTo(-0.95,2.7);sh.closePath();T.add(mesh(new THREE.ExtrudeGeometry(sh,{depth:0.7,bevelEnabled:false}),cm,0,1.1,-1.15));
  [-0.6,0,0.6].forEach((x,i)=>T.add(mesh(new THREE.ConeGeometry(0.2,0.55,6),M.gold,x,4.1+(i===1?0.15:0),-0.8)));
  [-2.2,2.2].forEach(x=>{T.add(box(0.08,3.4,0.08,M.dark,x,1.7,-0.8));T.add(mesh(new THREE.PlaneGeometry(0.7,1.1),new THREE.MeshStandardMaterial({color:0x6a2c8f,side:THREE.DoubleSide,roughness:0.8}),x+(x<0?0.38:-0.38),2.75,-0.8,false))});
  const cr=mesh(new THREE.PlaneGeometry(1.7,4.4),mat(0x5a2a7a,{roughness:0.9}),0,0.02,3.1,false);cr.rotation.x=-Math.PI/2;cr.receiveShadow=true;T.add(cr);
  const tl=new THREE.PointLight(0xb48cff,1.2,11);tl.position.set(0,2.6,1.8);T.add(tl)}
 /* фонари, лавочки, снеговики у ворот, озеро в сугробах */
 PK.lamps.forEach((q,i)=>{const g=new THREE.Group();g.position.set(q[0],0,q[1]);G.add(g);g.add(mesh(new THREE.CylinderGeometry(0.07,0.11,3.8,8),iron,0,1.9,0));g.add(box(0.36,0.12,0.36,iron,0,3.76,0));
  g.add(mesh(new THREE.SphereGeometry(0.28,12,10),M.bulb,0,4.0,0,false));const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false}));sp.scale.set(1.5,1.5,1);sp.material.opacity=0.75;sp.position.y=4.0;g.add(sp);
  if(i===1||i===2||i===5){const l=new THREE.PointLight(0xffc98a,1.0,12);l.position.set(0,3.7,0.4);g.add(l)}});
 PK.benches.forEach(b=>{const h=new THREE.Group();h.position.set(b[0],0,b[1]);G.add(h);const r=b[2],bb=box(2.1,0.5,0.6,M.wood,0,0.25,0);bb.rotation.y=r;h.add(bb);pkBench.push({g:h,r})});
 PK.snowmen.forEach(q=>{const h=new THREE.Group();h.position.set(q[0],0,q[1]);G.add(h);[[0.5,0.45],[0.36,1.1],[0.26,1.6]].forEach(b=>h.add(mesh(new THREE.SphereGeometry(b[0],14,10),M.white,0,b[1],0)));pkSnow.push(h)});
 {const sb=new THREE.SphereGeometry(1,12,7,0,Math.PI*2,0,Math.PI/2),n=34,im=new THREE.InstancedMesh(sb,mat(0xc8d3ee,{roughness:0.95}),n),d=new THREE.Object3D();
  for(let i=0;i<n;i++){const a=i/n*Math.PI*2;d.position.set(-6+Math.cos(a)*7.5*1.1,0,2+Math.sin(a)*4.2*1.12);d.rotation.set(0,rnd(0,3),0);d.scale.set(rnd(0.5,0.8),rnd(0.2,0.32),rnd(0.5,0.8));d.updateMatrix();im.setMatrixAt(i,d.matrix)}
  im.receiveShadow=true;G.add(im);const ll=new THREE.PointLight(0x5fb8ff,1.0,15);ll.position.set(-6,1.6,2);G.add(ll)}
 {const sb=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),pts=[];for(let x=-PK.bx;x<=PK.bx;x+=2.2)pts.push([x+rnd(-0.4,0.4),PK.bz+1.1,1]);
  for(let z=-PK.bz+1;z<=PK.bz;z+=2.2){pts.push([-PK.bx-1.4,z+rnd(-0.4,0.4),0]);pts.push([PK.bx+1.4,z+rnd(-0.4,0.4),0])}
  const im=new THREE.InstancedMesh(sb,mat(0x8e9cc6,{roughness:0.95}),pts.length),d=new THREE.Object3D();
  pts.forEach((q,i)=>{d.position.set(q[0],0,q[1]);d.rotation.set(0,0,0);d.scale.set(q[2]?rnd(1.4,1.9):1.2,rnd(0.55,0.9),q[2]?1.2:rnd(1.4,1.9));d.updateMatrix();im.setMatrixAt(i,d.matrix)});im.receiveShadow=true;G.add(im)}}
/* клетки для пленных у трона */
function makeCage(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const im=mat(0x2a3044,{metalness:0.6,roughness:0.4});
 g.add(box(1.7,0.18,1.7,im,0,0.09,0));g.add(box(1.7,0.14,1.7,im,0,2.3,0));const roof=mesh(new THREE.ConeGeometry(1.25,0.7,4),im,0,2.72,0);roof.rotation.y=Math.PI/4;g.add(roof);
 const cap=mesh(new THREE.ConeGeometry(1.0,0.42,4),M.snow,0,2.98,0);cap.rotation.y=Math.PI/4;g.add(cap);
 const bar=new THREE.CylinderGeometry(0.035,0.035,2.2,6);
 for(const s of [-1,1])for(let k=-2;k<=2;k++){g.add(mesh(bar,im,s*0.8,1.2,k*0.38));if(s<0)g.add(mesh(bar,im,k*0.38,1.2,-0.8))}
 const door=new THREE.Group();door.position.set(-0.8,0,0.8);g.add(door);for(let k=0;k<5;k++)door.add(mesh(bar,im,0.04+k*0.38,1.2,0));door.add(box(1.6,0.08,0.08,im,0.8,0.5,0));door.add(box(1.6,0.08,0.08,im,0.8,1.9,0));
 door.add(box(0.2,0.26,0.12,M.gold,1.35,1.2,0.06));
 const ring=mesh(new THREE.TorusGeometry(1.75,0.06,8,44),M.star.clone(),0,0.05,0,false);ring.rotation.x=Math.PI/2;g.add(ring);
 const prog=mesh(new THREE.RingGeometry(1.45,1.62,44,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;g.add(prog);
 return{x,z,g,door,ring,prog,p:0,lp:-1,list:[],open:0}}

function teaSet(){const g=new THREE.Group(),por=mat(0xf6f8ff,{roughness:0.3}),blu=mat(0x2f5fb3,{roughness:0.3}),tea=mat(0x9a4a18,{roughness:0.15});
 const pot=mesh(new THREE.SphereGeometry(0.22,16,12),por,-0.45,0.19,0.1);pot.scale.y=0.85;g.add(pot);g.add(mesh(new THREE.TorusGeometry(0.2,0.025,6,20),blu,-0.45,0.22,0.1).rotateX(Math.PI/2));
 g.add(mesh(new THREE.CylinderGeometry(0.03,0.05,0.26,8),por,-0.22,0.25,0.1).rotateZ(-0.9));g.add(mesh(new THREE.SphereGeometry(0.05,8,6),blu,-0.45,0.4,0.1));
 [[0.35,-0.35],[0.65,0.2],[-0.1,0.45]].forEach(q=>{g.add(mesh(new THREE.CylinderGeometry(0.12,0.07,0.1,16),por,q[0],0.05,q[1]));g.add(mesh(new THREE.TorusGeometry(0.115,0.012,6,20),blu,q[0],0.1,q[1]).rotateX(Math.PI/2));
  g.add(mesh(new THREE.CircleGeometry(0.1,16),tea,q[0],0.07,q[1],false).rotateX(-Math.PI/2))});
 g.add(mesh(new THREE.CylinderGeometry(0.34,0.28,0.03,24),por,0.15,0.015,-0.05));const bm=mat(0xc98a3c,{roughness:0.6});
 for(let i=0;i<11;i++){const a=i*2.4,r=i<1?0:0.08+0.18*Math.sqrt(i/11);const b=mesh(new THREE.SphereGeometry(0.075,8,6),bm,0.15+Math.cos(a)*r,0.08+(i<4?0.06:0),-0.05+Math.sin(a)*r);b.scale.set(1.1,0.8,0.9);g.add(b)}
 return g}
function helmet(){const g=new THREE.Group(),y=mat(0xe8a92a,{roughness:0.4});g.add(mesh(new THREE.SphereGeometry(0.28,18,10,0,Math.PI*2,0,Math.PI/2),y,0,0.03,0));
 const br=mesh(new THREE.CylinderGeometry(0.36,0.36,0.03,22),y,0,0.03,0.04);g.add(br);g.add(box(0.05,0.1,0.38,y,0,0.27,0));
 const lamp=mesh(new THREE.CylinderGeometry(0.07,0.08,0.09,14),M.steel,0,0.18,0.27);lamp.rotation.x=Math.PI/2;g.add(lamp);
 g.add(mesh(new THREE.CircleGeometry(0.06,14),M.bulb,0,0.18,0.318,false));return g}
function tymak(){const g=new THREE.Group(),red=mat(0xb5302b,{roughness:0.6});
 g.add(mesh(new THREE.CylinderGeometry(0.22,0.3,0.3,14),M.fur,0,0.15,0));g.add(mesh(new THREE.ConeGeometry(0.22,0.3,14),red,0,0.44,0));
 g.add(mesh(new THREE.TorusGeometry(0.29,0.08,8,18),M.fur,0,0.02,0).rotateX(Math.PI/2));g.add(mesh(new THREE.TorusGeometry(0.2,0.02,6,16),M.gold,0,0.3,0).rotateX(Math.PI/2));
 [-1,1].forEach(s=>{const e=box(0.09,0.42,0.3,M.fur,s*0.32,-0.12,0.02);e.rotation.z=s*0.18;g.add(e)});const bk=box(0.5,0.3,0.09,M.fur,0,-0.08,-0.3);bk.rotation.x=0.2;g.add(bk);return g}

/* ---------- персонажи ---------- */
function nutcracker(){const g=new THREE.Group();
 g.add(mesh(new THREE.CylinderGeometry(0.32,0.34,0.5,14),M.black,0,0.25,0));g.add(mesh(new THREE.CylinderGeometry(0.42,0.46,0.75,16),M.red,0,0.85,0));
 g.add(mesh(new THREE.SphereGeometry(0.32,16,12),M.skin,0,1.45,0));g.add(mesh(new THREE.CylinderGeometry(0.3,0.34,0.62,16),M.black,0,1.95,0));return g}
function soldierMesh(){const g=new THREE.Group(),b=new THREE.Group();g.add(b);
 b.add(mesh(new THREE.CylinderGeometry(0.34,0.36,1.1,14),M.blue,0,0.55,0));b.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.skin,0,1.27,0));
 b.add(mesh(new THREE.CylinderGeometry(0.22,0.25,0.6,14),M.red,0,1.7,0));return{g,b}}
function mouseMesh(){const g=new THREE.Group();const b=mesh(new THREE.SphereGeometry(0.5,16,12),M.mouse,0,0.38,0);b.scale.set(0.85,0.7,1.15);g.add(b);
 g.add(mesh(new THREE.SphereGeometry(0.3,14,10),M.mouse,0,0.5,0.6));return g}
function label(txt,col,y){const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle=col;x.beginPath();x.arc(32,32,28,0,7);x.fill();
 x.fillStyle='#0b1430';x.font='bold 44px Arial,sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText(txt,32,35);
 const s=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(c),depthTest:false}));s.scale.set(0.8,0.8,1);s.position.y=y||2.1;s.visible=false;return s}
const crownTex=canvasTex(128,128,(g)=>{g.fillStyle='#f2c14e';g.strokeStyle='#7a5200';g.lineWidth=5;g.beginPath();g.moveTo(14,100);g.lineTo(14,40);g.lineTo(40,70);g.lineTo(64,24);g.lineTo(88,70);g.lineTo(114,40);g.lineTo(114,100);g.closePath();g.fill();g.stroke();
 g.fillStyle='#d8343a';[40,64,88].forEach(x=>{g.beginPath();g.arc(x,88,8,0,7);g.fill()})});
function snowman(){if(HOL['snowman-hat'])return fitH(HOL['snowman-hat'].clone(),1.9);const g=new THREE.Group();
 g.add(mesh(new THREE.SphereGeometry(0.5,14,10),M.white,0,0.45,0));g.add(mesh(new THREE.SphereGeometry(0.36,14,10),M.white,0,1.1,0));g.add(mesh(new THREE.SphereGeometry(0.26,14,10),M.white,0,1.6,0));return g}

const heroG=nutcracker();scene.add(heroG);
const heroStar=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(64,64,g=>{const gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'rgba(255,230,150,.9)');gr.addColorStop(1,'rgba(255,200,80,0)');g.fillStyle=gr;g.fillRect(0,0,64,64);
 g.fillStyle='#ffd36b';g.strokeStyle='#a8741a';g.lineWidth=2;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?8:19;g.lineTo(32+Math.cos(a)*r,32+Math.sin(a)*r)}g.closePath();g.fill();g.stroke()}),depthTest:false,transparent:true}));
heroStar.scale.set(0.9,0.9,1);scene.add(heroStar);
const MODELS={},MODEL_LIST={hero:['nutcracker',2.2],heroWalk:['nutcracker_walk',2.2],mouse:['mouse',1.6],mouseRun:['mouse_run',1.6],
 soldier:['soldier',1.9],soldierWalk:['soldier_walk',1.9],soldierThrow:['soldier_throw',1.9],soldierFall:['soldier_fall',1.9],
 sleep:['soldier_sleep',1.9],wake:['soldier_wake',1.9],tree:['tree',3.6],king:['mouse_king',3.0],kingFall:['king_fall',3.0]};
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
function oneShot(r,ts,loop){if(!r||!r.act)return;r.act.reset();r.act.setLoop(loop||THREE.LoopOnce,loop?2:1);r.act.clampWhenFinished=true;r.act.timeScale=ts;r.act.play()}
const clearKids=o=>{while(o.children.length)o.remove(o.children[0])};
function loadModels(done){if(!THREE.GLTFLoader){done();return}const Ld=new THREE.GLTFLoader(),keys=Object.keys(MODEL_LIST);let left=keys.length;
 keys.forEach(k=>Ld.load('assets/models/'+MODEL_LIST[k][0]+'.glb',g=>{MODELS[k]=g;if(--left===0)done()},undefined,()=>{if(--left===0)done()}))}
function soldierLook(s,mode){s.mode=mode;s.t=0;s.pr=null;s.rig=null;
 if(mode==='stand'){const pr=pair('soldier','soldierWalk');if(pr){clearKids(s.b);s.b.rotation.z=0;s.b.position.set(0,0,0);s.b.add(pr.g);s.pr=pr;return}}
 const r=makeRig({sleep:'sleep',wake:'wake',stand:'soldier',throw:'soldierThrow',fall:'soldierFall'}[mode]);
 if(!r){s.b.rotation.z=mode==='sleep'||mode==='fall'?Math.PI/2:0;s.b.position.y=mode==='sleep'?0.3:0;return}
 clearKids(s.b);s.b.rotation.z=0;s.b.position.set(0,0,0);s.b.add(r.w);s.rig=r;
 if(mode==='wake')oneShot(r,1.2);if(mode==='throw')oneShot(r,1.7);if(mode==='fall')oneShot(r,1.25);if(r.act&&mode==='sleep')r.act.timeScale=0.8}

/* мебель Kenney: пока грузится — простые коробки на её месте */
const propHost={};
for(const pr of PROPS){const h=new THREE.Group();h.position.set(pr[2],0,pr[3]);houseG.add(h);propHost[pr[0]]=h;
 if(pr[7]===1)h.add(box(pr[4],0.9,pr[5],mat(0x6b5a8a),0,0.45,0))}
const topOf=k=>propHost[k]?new THREE.Box3().setFromObject(propHost[k]).max.y:0;
function fitBox(o,w,d,rot){o.rotation.y=rot||0;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);
 o.scale.multiplyScalar(Math.min(w/(sz.x||1),d/(sz.z||1)));o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);
 o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});return o}
const onTable=[];
function loadProps(done){const Ld=new THREE.GLTFLoader(),files=[...new Set(PROPS.map(p=>p[1]))],cache={};let left=files.length;
 const place=()=>{for(const pr of PROPS){const src=cache[pr[1]];if(!src)continue;const h=propHost[pr[0]];clearKids(h);h.add(fitBox(src.clone(),pr[4],pr[5],pr[6]))}
  for(const pr of PROPS)if(pr[8]&&propHost[pr[8]])propHost[pr[0]].position.y=topOf(pr[8]);
  onTable.forEach(o=>o.g.position.y=topOf(o.on));done()};
 files.forEach(f=>Ld.load('assets/models/kenney/'+f+'.glb',g=>{cache[f]=g.scene;if(--left===0)place()},undefined,()=>{if(--left===0)place()}))}
{const t=teaSet();t.position.set(11,0.9,-5.5);houseG.add(t);onTable.push({g:t,on:'dtable'});
 const h=helmet();h.position.set(5.9,0.9,1.7);h.rotation.y=-0.5;houseG.add(h);onTable.push({g:h,on:'desk'})}
const HOL={};let train=[],trainA=0;
function fitH(o,h,rot){o.rotation.y=rot||0;o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);o.scale.multiplyScalar(h/(sz.y||1));
 o.updateMatrixWorld(true);const b2=new THREE.Box3().setFromObject(o),c=new THREE.Vector3();b2.getCenter(c);o.position.x-=c.x;o.position.z-=c.z;o.position.y-=b2.min.y;
 o.traverse(m=>{if(m.isMesh){m.castShadow=true;m.receiveShadow=true}});const w=new THREE.Group();w.add(o);return w}
const T=TREE;
const DECOR=[['present-a-cube',T.x-0.95,0,T.z+1.05,0.55,0.3],['present-b-round',T.x+1.0,0,T.z+1.0,0.5,0],['present-a-rectangle',T.x+0.15,0,T.z+1.2,0.45,0.2],['present-b-cube',T.x-1.0,0,T.z-1.0,0.5,0.6],['present-a-cube',T.x+1.1,0,T.z-0.9,0.4,-0.4],
 ['wreath-decorated',-15.5,3.5,-12.62,1.5,0],['wreath-decorated',-2.5,3.5,-12.62,1.5,0],['wreath-decorated',15.5,3.5,-12.62,1.4,0],
 ['sock-red-cane',-20.72,2.4,-9,1.0,Math.PI/2],['sock-green',-20.72,2.4,-7.8,1.0,Math.PI/2],['sock-red-cane',-20.72,2.4,-6.6,1.0,Math.PI/2],
 ['reindeer',7.5,0,9.5,1.4,0.6],['gingerbread-man',14.2,0,10.6,0.6,0.4],['gingerbread-woman',15,0,10.9,0.6,-0.3],
 ['candy-cane-red',-4.4,0,0.2,0.9,0.5],['candy-cane-green',0.8,0,9.5,0.9,-0.4],['lantern',-0.6,0,-11.4,0.9,0]];
const YDECOR=[['bench',Y.benches[0][0],Y.benches[0][1],0.9,0],['bench',Y.benches[1][0],Y.benches[1][1],0.9,0],['rocks-medium',18.6,-11.6,0.5,0.4],['rocks-medium',-19.3,11.8,0.5,1.4],['lantern-hanging',-15.6,-8.4,0.01,0]];
const GIFT_M=['present-a-cube','present-b-round','present-a-rectangle','present-b-cube'];
function loadHoliday(){const Ld=new THREE.GLTFLoader(),files=[...new Set(DECOR.map(d=>d[0]).concat(YDECOR.map(d=>d[0]),GIFT_M,['snowman-hat','snowman','sled-long','bench']))];let left=files.length;
 files.forEach(f=>Ld.load('assets/models/holiday-kit/'+f+'.glb',g=>{HOL[f]=g.scene;if(--left===0)placeHoliday()},undefined,()=>{if(--left===0)placeHoliday()}))}
let sledHost=new THREE.Group();sledHost.position.set(Y.sled[0],0,Y.sled[1]);yardG.add(sledHost);sledHost.add(box(2.4,0.4,0.9,M.wood,0,0.2,0));
const smHost=new THREE.Group();smHost.position.set(Y.snowman[0],0,Y.snowman[1]);yardG.add(smHost);smHost.add(snowman());
function placeHoliday(){for(const d of DECOR){const g=HOL[d[0]];if(!g)continue;const w=fitH(g.clone(),d[4],d[5]);w.position.set(d[1],d[2],d[3]);houseG.add(w)}
 for(const d of YDECOR){const g=HOL[d[0]];if(!g||d[3]<0.05)continue;const w=fitH(g.clone(),d[3],d[4]);w.position.set(d[1],0,d[2]);yardG.add(w)}
 if(HOL['sled-long']){clearKids(sledHost);sledHost.add(fitH(HOL['sled-long'].clone(),0.75,Math.PI/2))}
 if(HOL.bench)for(const b of pkBench){clearKids(b.g);b.g.add(fitH(HOL.bench.clone(),0.9,b.r))}
 if(HOL.snowman)for(const h of pkSnow){clearKids(h);h.add(fitH(HOL.snowman.clone(),1.9,0.2))}
 if(HOL.snowman){clearKids(smHost);smHost.add(fitH(HOL.snowman.clone(),1.9,-0.4));const t=tymak();t.position.set(0,1.74,0);t.rotation.set(-0.1,-0.4,0.06);smHost.add(t)}
 if(state==='menu'||state==='load')buildGifts();loadExtras()}
/* сгенерированные модели для шахты и площади; пока не загрузились — простые заглушки */
const EXTRA={kopyor:9.6,irbis:3.2,miner:4.6,yurt:3.7,baiterek:6.6};
function loadExtras(){const Ld=new THREE.GLTFLoader();for(const k in EXTRA)Ld.load('assets/models/props/'+k+'.glb',g=>{const h=XH[k];if(!h)return;clearKids(h);const w=fitH(g.scene,EXTRA[k],k==='yurt'?-0.5:k==='irbis'?0.5:0);
  if(k==='irbis')w.traverse(o=>{if(o.isMesh)o.material=ICE_M});h.add(w)},undefined,()=>{});
 ['loco','cart'].forEach(k=>Ld.load('assets/models/props/'+k+'.glb',g=>{P3D[k]=g.scene;g.scene.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}})},undefined,()=>{}));
 if(MODELS.tree){const t=makeRig('tree');if(t){clearKids(XH.sqtree);t.w.scale.setScalar(2.05);XH.sqtree.add(t.w)}}}
function pair(a,b){const A=makeRig(a),B=makeRig(b);if(!A&&!B)return null;const g=new THREE.Group();if(A)g.add(A.w);if(B)g.add(B.w);return{g,a:A,b:B}}
function applyModels(){if(THREE.GLTFLoader)loadProps(loadHoliday);
 const h=pair('hero','heroWalk');if(h){clearKids(heroG);heroG.add(h.g);heroRigs=h}
 const t=makeRig('tree');if(t){clearKids(tree);tree.add(t.w)}}

/* находки: маркеры-искры */
const eggMarks=[];
for(const e of EGGS)for(const q of e.mk){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,depthTest:false,transparent:true,blending:THREE.AdditiveBlending}));s.scale.set(1,1,1);s.position.set(q[0],q[1],q[2]);
 MAPG[e.map].add(s);eggMarks.push({s,e,ph:Math.random()*6})}
const eggsOn=m=>EGGS.filter(e=>e.map===m);

/* следы и снегопад */
const prMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(0.13,10),new THREE.MeshBasicMaterial({color:0x5c74b0,transparent:true,opacity:0.8}),MAXP);scene.add(prMesh);
const PR=[];for(let i=0;i<MAXP;i++)PR.push({x:0,z:0,h:0,born:-99,life:0,seq:-1});
const dummy=new THREE.Object3D();
const flN=900,flGeo=new THREE.BufferGeometry(),flPos=new Float32Array(flN*3);
for(let i=0;i<flN;i++){flPos[i*3]=(Math.random()-0.5)*44;flPos[i*3+1]=Math.random()*9;flPos[i*3+2]=(Math.random()-0.5)*28}
flGeo.setAttribute('position',new THREE.BufferAttribute(flPos,3));
const flMat=new THREE.PointsMaterial({color:0xffffff,size:0.12,transparent:true,opacity:0.55}),flPts=new THREE.Points(flGeo,flMat);scene.add(flPts);

const soldiers=[0,1,2,3,4].map(()=>{const s=soldierMesh();scene.add(s.g);
 const ring=mesh(new THREE.TorusGeometry(1.1,0.06,8,40),M.star,0,0.05,0,false);ring.rotation.x=Math.PI/2;s.g.add(ring);
 const prog=mesh(new THREE.RingGeometry(0.85,1.0,40,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;s.g.add(prog);
 const zz=label('z','#9fc2ff',2.3);s.g.add(zz);
 return{x:0,z:0,h:0,r:0.4,vx:0,vz:0,g:s.g,b:s.b,ring,prog,zz,p:0,awake:false,lp:-1,cheer:0,st:'follow',yo:0,yT:0,moving:false,spd:0,fade:1}});

let keys={},sneakT=false;const sneaking=()=>!!(keys.ShiftLeft||keys.ShiftRight||sneakT);
let state='menu',drag=null,clock=0,p,mice=[],lures=[],seq=0,stepAcc=0,crumbAcc=0,side=1,timeLeft=0,metelNext=30,metel=0,
 lureN=2,snowN=SNOW_MAX,hidden=false,inDrift=null,refillT=0,armyGoneT=3,heroSink=0,spotted=0,hintT=0,camFly=0,camZoom=0,outroWin=false,warned=false,done={},ended=false,tPlay=0,lastSeen=false,shakeT=0,shakeD=1,shakeA=0,caughtT=0,caughtWhy='',eggT=0;

function hint(t,sec){const h=$('hint');h.textContent=t;h.classList.add('show');hintT=sec||5}
function once(k,t,sec){if(done[k])return;done[k]=1;hint(t,sec)}
function shufflePath(path,start){let q=path.slice();if(q.length>2&&Math.random()<0.5)q.reverse();const ok=q.map((w,i)=>i).filter(i=>!start||Math.hypot(q[i][0]-start[0],q[i][1]-start[1])>7.5);
 const k=ok.length?pick(ok):0;return q.slice(k).concat(q.slice(0,k))}
function makeMouse(path,i){const pr=pair('mouse','mouseRun');const g=pr?pr.g:mouseMesh();scene.add(g);
 const cone=new THREE.Mesh(new THREE.CircleGeometry(RANGE*DF.rng,24,-FOV*DF.fov/2,FOV*DF.fov),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.3,depthWrite:false}));
 cone.rotation.x=-Math.PI/2;const cg=new THREE.Group();cg.rotation.y=-Math.PI/2;cg.position.y=0.04;cg.add(cone);g.add(cg);
 const ex=label('!','#e0433a'),qu=label('?','#f2c14e');g.add(ex);g.add(qu);const stars=starSprite(1.7);g.add(stars);const sweat=new THREE.Sprite(new THREE.SpriteMaterial({map:sweatTex,depthTest:false,transparent:true}));sweat.scale.set(0.7,0.7,1);sweat.position.set(0.5,1.5,0);sweat.visible=false;g.add(sweat);
 return{x:path[0][0],z:path[0][1],h:0,r:0.45,path,wi:1,state:'patrol',t:0,cur:-1,lx:0,lz:0,lost:0,scan:i*0.07,g,cone,ex,qu,stars,sweat,stam:1,lure:null,ph:Math.random()*6,rigs:pr,vx:0,vz:0}}
const starsTex=canvasTex(128,64,g=>{g.fillStyle='#ffe08a';g.strokeStyle='#7a5200';g.lineWidth=3;[[24,36,14],[64,24,17],[104,36,14]].forEach(q=>{g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?q[2]*0.45:q[2];g.lineTo(q[0]+Math.cos(a)*r,q[1]+Math.sin(a)*r)}g.closePath();g.fill();g.stroke()})});
const sweatTex=canvasTex(64,64,g=>{g.fillStyle='#8fd0ff';g.strokeStyle='#1d4f8a';g.lineWidth=3;[[22,20,9],[44,38,7]].forEach(q=>{g.beginPath();g.moveTo(q[0],q[1]-q[2]*1.6);g.quadraticCurveTo(q[0]+q[2],q[1]-q[2]*0.2,q[0]+q[2]*0.9,q[1]+q[2]*0.4);g.arc(q[0],q[1]+q[2]*0.35,q[2]*0.9,0,Math.PI);g.quadraticCurveTo(q[0]-q[2],q[1]-q[2]*0.2,q[0],q[1]-q[2]*1.6);g.fill();g.stroke()})});
function starSprite(y){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:starsTex,depthTest:false,transparent:true}));s.scale.set(1.2,0.6,1);s.position.y=y;s.visible=false;return s}
function makeKing(x,z){const pr=pair('king','kingFall');let g;if(pr)g=pr.g;else{g=mouseMesh();g.scale.setScalar(1.9)}const host=new THREE.Group();host.add(g);scene.add(host);
 const ex=label('!','#e0433a',3.5);host.add(ex);const stars=starSprite(3.7);host.add(stars);
 const aim=new THREE.Group(),am=mesh(new THREE.PlaneGeometry(1.1,7.5),new THREE.MeshBasicMaterial({map:aimTex,transparent:true,depthWrite:false}),0,0.05,4.2,false);am.rotation.x=-Math.PI/2;aim.add(am);aim.visible=false;host.add(aim);
 return{x,z,h:Math.PI/2,r:0.5,g:host,body:g,pr,ex,stars,state:'wait',t:3,ci:0,crowns:3,vx:0,vz:0,lure:null,tr:null,cd:11,aim,dir:0,sx:x,sz:z,stT:0,det:0,dside:1}}
const aimTex=canvasTex(64,256,(g,w,h)=>{const gr=g.createLinearGradient(0,h,0,0);gr.addColorStop(0,'rgba(224,67,58,0.05)');gr.addColorStop(1,'rgba(224,67,58,0.75)');g.fillStyle=gr;g.fillRect(14,30,36,h-30);
 g.fillStyle='rgba(224,67,58,0.85)';g.beginPath();g.moveTo(w/2,0);g.lineTo(w,44);g.lineTo(0,44);g.closePath();g.fill()});
const HOLES=[[-19.6,-6.5,0],[19.6,-9,1],[19.6,8.5,2],[-19.6,10.8,0]];
function summonMice(n){const P=L.mpaths||[P0,P1,P2],HL=L.holes||HOLES;for(let i=0;i<n&&mice.length<(L.maxMice||4);i++){const h=HL.filter(q=>Math.hypot(q[0]-p.x,q[1]-p.z)>8);const q=pick(h.length?h:HL);
  const m=makeMouse(shufflePath(P[q[2]],[p.x,p.z]),mice.length);m.x=q[0];m.z=q[1];m.wi=0;mice.push(m);burst(q[0],0.6,q[1],0x8a8aa0,30,3);shock(q[0],q[1],0xb48cff)}
 if(n>0){hint(tt('h.mice'),4);sfx.tone(220,0.4,'sawtooth',0.1,330)}}

/* снежные окопы финала */
function makeTrench(x,z){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const hole=mesh(new THREE.CircleGeometry(0.95,28),new THREE.MeshBasicMaterial({color:0x18213d}),0,0.014,0,false);hole.rotation.x=-Math.PI/2;g.add(hole);
 const rim=mesh(new THREE.TorusGeometry(1.08,0.34,8,28),M.snow,0,0.02,0);rim.rotation.x=Math.PI/2;rim.scale.z=0.6;rim.receiveShadow=true;g.add(rim);
 for(let i=0;i<7;i++){const a=i*0.9+rnd(0,0.4),s=mesh(new THREE.SphereGeometry(rnd(0.18,0.3),8,6),M.snow,Math.cos(a)*1.25,0.12,Math.sin(a)*1.25);s.scale.y=0.7;g.add(s)}
 const ring=mesh(new THREE.TorusGeometry(1.7,0.07,6,48),M.star.clone(),0,0.05,0,false);ring.rotation.x=Math.PI/2;g.add(ring);
 const flag=new THREE.Group();flag.add(box(0.04,1.4,0.04,M.dark,0,0.7,0));flag.add(mesh(new THREE.PlaneGeometry(0.5,0.32),new THREE.MeshStandardMaterial({color:0xd8343a,side:THREE.DoubleSide}),0.26,1.22,0,false));
 flag.position.set(0.9,0,-0.6);flag.visible=false;g.add(flag);
 return{x,z,g,rim,ring,flag,st:'empty',s:null,t:0,thrown:false}}

/* подарки двора */
function buildGifts(){for(const q of gifts)if(q.g.parent)q.g.parent.remove(q.g);gifts=[];if(!L.gifts)return;
 (L.giftSets?L.giftSets.map(pick):L.gifts).forEach((q,i)=>{const g=new THREE.Group();g.position.set(q[0],0,q[1]);scene.add(g);const src=HOL[GIFT_M[i%4]];
  const body=src?fitH(src.clone(),0.62,i):(()=>{const b=new THREE.Group();b.add(box(0.6,0.5,0.6,mat([0xd8343a,0x2f5fb3,0xf2c14e,0x1f7a4d][i]),0,0.25,0));b.add(box(0.62,0.08,0.14,M.gold,0,0.5,0));return b})();
  g.add(body);const beam=mesh(new THREE.CylinderGeometry(0.42,0.42,7,18,1,true),new THREE.MeshBasicMaterial({color:0xf2c14e,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),0,3.5,0,false);g.add(beam);
  const ring=mesh(new THREE.TorusGeometry(0.75,0.05,6,32),M.star,0,0.04,0,false);ring.rotation.x=Math.PI/2;g.add(ring);
  gifts.push({x:q[0],z:q[1],g,body,beam,ring,st:'lie'})})}

/* эффекты столкновений: снежные брызги, ударная волна, тряска камеры */
const shocks=[];
function burst(x,y,z,col,n,sp){const g=new THREE.BufferGeometry(),pos=new Float32Array(n*3),v=new Float32Array(n*3);
 for(let i=0;i<n;i++){pos[i*3]=x;pos[i*3+1]=y;pos[i*3+2]=z;const a=rnd(0,7),e=rnd(0.15,1.3),s=rnd(0.35,1)*sp;v[i*3]=Math.cos(a)*Math.cos(e)*s;v[i*3+1]=Math.sin(e)*s+sp*0.3;v[i*3+2]=Math.sin(a)*Math.cos(e)*s}
 g.setAttribute('position',new THREE.BufferAttribute(pos,3));const m=new THREE.Points(g,new THREE.PointsMaterial({color:col,size:0.2,transparent:true,depthWrite:false}));scene.add(m);bursts.push({m,pos,v,n,t:0})}
function shock(x,z,col){const m=mesh(new THREE.RingGeometry(0.6,0.85,40),new THREE.MeshBasicMaterial({color:col,transparent:true,side:THREE.DoubleSide,depthWrite:false}),x,0.06,z,false);m.rotation.x=-Math.PI/2;scene.add(m);shocks.push({m,t:0})}
function shake(a,d){shakeA=Math.max(shakeA*(shakeT>0?1:0),a);shakeT=shakeD=d}
function flashHit(){const f=$('flash');f.classList.remove('hit');void f.offsetWidth;f.classList.add('hit')}

const soldiersOn=()=>soldiers.filter(s=>s.g.visible);
const fol=()=>soldiers.filter(s=>s.st==='follow');
const armyTotal=()=>L.sold.length+(L.reserveSets?2:0);
const aliveArmy=()=>soldiers.filter(s=>s.st==='follow'||s.st==='toTrench'||s.st==='hide'||s.st==='throw').length;
const MAPS={house:{obs:HOUSE_OBS,warm:HOUSE_WARM,bg:0x070d24,hemi:0.85},yard:{obs:YARD_OBS,warm:YARD_WARM,bg:0x0a1430,hemi:0.85},mine:{obs:MINE_OBS,warm:MINE_WARM,bg:0x05091a,hemi:0.55,moon:0.65,glass:[]},square:{obs:SQUARE_OBS,warm:SQUARE_WARM,bg:0x081230,hemi:0.42,moon:0.45,glass:SQ.glass},park:{obs:PARK_OBS,warm:PARK_WARM,bg:0x060c22,hemi:0.36,moon:0.42,glass:[],b:[PK.bx,PK.bz]}};
function setMap(m){for(const k in MAPG)MAPG[k].visible=k===m;const d=MAPS[m];OBS=d.obs;WARM=d.warm;GLASS=d.glass||[];DYN=[];BX=d.b?d.b[0]:WX;BZ=d.b?d.b[1]:WZ;scene.background.setHex(d.bg);hemi.intensity=d.hemi;moon.intensity=d.moon||0.85;moon.color.setHex(m==='square'||m==='park'?0xa9bfff:0xd6e2ff)}
function makeDrift(x,z,r){const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const sb=new THREE.SphereGeometry(1,14,8,0,Math.PI*2,0,Math.PI/2),n=10;
 for(let i=0;i<n;i++){const a=i/n*Math.PI*2+rnd(-0.2,0.2),d=r*rnd(0.74,0.95),m=mesh(sb,M.snow,Math.cos(a)*d,0,Math.sin(a)*d);const back=Math.sin(a)<0?1.25:0.85;m.scale.set(r*rnd(0.42,0.56),rnd(0.6,0.95)*back,r*rnd(0.42,0.56));m.receiveShadow=true;g.add(m)}
 const c=mesh(sb,M.snow,0,-0.04,0,false);c.scale.set(r*0.72,0.34,r*0.72);c.receiveShadow=true;g.add(c);
 const ring=mesh(new THREE.RingGeometry(r+0.08,r+0.24,48),new THREE.MeshBasicMaterial({color:0x9fd0ff,transparent:true,opacity:0.3,depthWrite:false,side:THREE.DoubleSide}),0,0.03,0,false);ring.rotation.x=-Math.PI/2;g.add(ring);
 return{x,z,r,g,ring}}
const driftAt=(x,z)=>hides.find(h=>Math.hypot(x-h.x,z-h.z)<h.r)||null;
/* прожекторы шахты, осколки звезды, вагонетки */
const P3D={};
function cartMesh(loco){const src=P3D[loco?'loco':'cart'];
 if(src){const o=src.clone(),b=new THREE.Box3().setFromObject(o),sz=new THREE.Vector3();b.getSize(sz);const g=new THREE.Group();g.add(fitBox(o,2.2,1.25,sz.z>sz.x?Math.PI/2:0));g.userData.wh=[];return g}
 const g=new THREE.Group();
 if(loco){g.add(box(1.9,0.9,1.1,mat(0x2f5fb3,{roughness:0.5}),0,0.75,0));g.add(box(0.9,0.8,1.0,mat(0x223f80),-0.45,1.55,0));g.add(box(1.0,0.08,1.15,M.snow,-0.45,1.98,0));
  g.add(mesh(new THREE.CircleGeometry(0.16,12),M.bulb,0.96,0.95,0,false).rotateY(Math.PI/2))}
 else{const b=mesh(new THREE.CylinderGeometry(1.0,0.72,0.95,4,1),mat(0xffffff,{map:rustTex,roughness:0.8,metalness:0.15}),0,0.85,0);b.rotation.y=Math.PI/4;b.scale.set(1.25,1,0.72);g.add(b);
  for(let i=0;i<9;i++){const c=mesh(new THREE.DodecahedronGeometry(rnd(0.16,0.26)),M.coal,rnd(-0.6,0.6),1.35+rnd(0,0.18),rnd(-0.3,0.3));g.add(c)}}
 const wh=[];[[-0.6,-0.5],[0.6,-0.5],[-0.6,0.5],[0.6,0.5]].forEach(q=>{const w=mesh(new THREE.CylinderGeometry(0.24,0.24,0.1,12),M.dark,q[0],0.24,q[1]);w.rotation.x=Math.PI/2;g.add(w);wh.push(w)});
 g.userData.wh=wh;return g}
function buildLevelBits(){
 mineLamps.forEach(m=>{m.l.intensity=0;m.lens.emissiveIntensity=0;m.beam.visible=false});
 if(L.lamps)switches=L.lamps.map(q=>{const g=new THREE.Group();g.position.set(q[0],0,q[1]);scene.add(g);
  const ring=mesh(new THREE.TorusGeometry(1.1,0.06,8,40),M.star,0,0.05,0,false);ring.rotation.x=Math.PI/2;g.add(ring);
  const prog=mesh(new THREE.RingGeometry(0.85,1.0,40,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;g.add(prog);
  return{x:q[0],z:q[1],g,ring,prog,p:0,lp:-1,on:false,lamp:mineLamps.find(m=>m.x===q[0]&&m.z===q[1])}});
 if(L.shards)shards=(L.shardSets?L.shardSets.map(pick):L.shards).map((q,i)=>{const g=new THREE.Group();g.position.set(q[0],0,q[1]);scene.add(g);
  const s=mesh(new THREE.OctahedronGeometry(0.32),new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.4,metalness:0.4,roughness:0.3}),0,1.0,0,false);s.scale.y=1.7;g.add(s);
  const beam=mesh(new THREE.CylinderGeometry(0.42,0.42,7,18,1,true),new THREE.MeshBasicMaterial({color:0xf2c14e,transparent:true,opacity:0.16,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}),0,3.5,0,false);g.add(beam);
  const ring=mesh(new THREE.TorusGeometry(0.75,0.05,6,32),M.star,0,0.04,0,false);ring.rotation.x=Math.PI/2;g.add(ring);return{x:q[0],z:q[1],g,s,beam,got:false,ph:i}});
 if(sqStar)sqStar.visible=false;
 if(L.map==='mine')trains=MN.tracks.map(tr=>{const v=tr[1]*rnd(0.85,1.2),x0=tr[2]+rnd(-8,8);return{z:tr[0],v,cars:[0,1,2].map(i=>{const g=cartMesh(i===0);g.rotation.y=v>0?0:Math.PI;scene.add(g);return{x:x0-Math.sign(v)*i*2.5,g}}),clack:0}});
 coalList=L.coal||[]}
function reset(){mice.forEach(m=>scene.remove(m.g));hides.forEach(h=>scene.remove(h.g));cages.forEach(c=>scene.remove(c.g));hides=[];cages=[];noises=[];lures.forEach(l=>scene.remove(l.g));if(king)scene.remove(king.g);balls.forEach(b=>{if(b.m)scene.remove(b.m)});pops.forEach(b=>scene.remove(b.m));
 bursts.forEach(b=>scene.remove(b.m));shocks.forEach(b=>scene.remove(b.m));trenches.forEach(t=>scene.remove(t.g));switches.forEach(w=>scene.remove(w.g));shards.forEach(q=>scene.remove(q.g));trains.forEach(t=>t.cars.forEach(c=>scene.remove(c.g)));
 mice=[];lures=[];balls=[];pops=[];bursts=[];trenches=[];switches=[];shards=[];trains=[];king=null;crumbs=[];L=LEVELS[LV];setMap(L.map);buildIce();buildGifts();buildLevelBits();delivered=0;
 p={x:L.start[0],z:L.start[1],vx:0,vz:0,h:Math.PI,carry:null};PR.forEach(q=>{q.born=-99;q.seq=-1});seq=0;stepAcc=0;crumbAcc=0;DF=DIFF[SET.diff]||DIFF.normal;timeLeft=L.dawn+DF.dawn;metelNext=rnd(24,32);metel=0;lureN=DF.lure;snowN=DF.snow;hidden=false;inDrift=null;refillT=0;armyGoneT=3;heroSink=0;$('frost').classList.remove('on');spotted=0;
 warned=false;done={};ended=false;tPlay=0;clock=0;sneakT=false;shakeT=0;camZoom=0;camFly=0;eggT=0;$('eggCard').classList.remove('show');$('flash').classList.remove('on');lastSeen=false;$('sneakBtn').classList.remove('on');heroG.rotation.z=0;
 for(let i=0;i<15;i++)crumbs.push({x:p.x-5.6+i*0.4,z:p.z});
 const res=L.reserveSets?pick(L.reserveSets).slice().sort(()=>Math.random()-0.5).slice(0,2):[],SOLD=L.sold.concat(res);
 soldiers.forEach((s,i)=>{const q=SOLD[i];s.g.visible=!!q;s.cheer=0;s.yo=s.yT=0;s.fade=1;s.st=q?'follow':'off';s.tr=null;s.moving=false;if(!q)return;
  s.x=q[0];s.z=q[1];s.h=Math.PI/2;s.g.position.set(q[0],0,q[1]);s.g.rotation.y=0;s.p=0;s.lp=-1;
  if(i>=L.sold.length){s.st='sleep';s.awake=false;s.h=rnd(0,6);s.ring.visible=true;s.prog.visible=true;s.zz.visible=true;soldierLook(s,'sleep')}
  else if(L.id==='wake'){s.awake=false;s.ring.visible=true;s.prog.visible=true;s.zz.visible=true;soldierLook(s,'sleep')}
  else{s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;s.g.rotation.y=Math.PI/2;soldierLook(s,'stand')}});
 L.paths.forEach((path,i)=>mice.push(makeMouse(shufflePath(path,L.start),i)));
 if(L.king){king=makeKing(L.king[0],L.king[1]);if(L.kingWait)king.t=L.kingWait;king.cd=11+DF.dash}
 let hp=HIDE[L.map]||[],tp=L.trenchSets?L.trenchSets.map(pick):[];
 if(L.map==='park'){hp=hp.slice().sort(()=>Math.random()-0.5).slice(0,5).map(q=>[q[0]+rnd(-0.6,0.6),q[1]+rnd(-0.6,0.6),q[2]]);tp=tp.map(q=>[q[0]+rnd(-0.8,0.8),q[1]+rnd(-0.8,0.8)]);
  const fr=genParkFirs(tp,SOLD.slice(L.sold.length),hp);setParkFirs(fr);OBS=PARK_BASE.concat(fr.map(f=>bx(f[0],f[1],f[2]*2,f[2]*2)));parkFirs=fr;cages=PK.cages.map(q=>makeCage(q[0],q[1]))}
 hides=hp.map(q=>makeDrift(q[0],q[1],q[2]));trenches=tp.map(q=>makeTrench(q[0],q[1]));
 document.body.dataset.lv=L.id;
 applyLevelText();updateHud();updateCam(0,true)}
const iceGeo=new THREE.CircleGeometry(1,48);
const iceTex=canvasTex(512,512,(g,w,h)=>{const r=w/2,gr=g.createRadialGradient(r,r,0,r,r,r);
 gr.addColorStop(0,'#eafaff');gr.addColorStop(0.55,'#a9dcf5');gr.addColorStop(0.86,'#86c4ea');gr.addColorStop(0.93,'#ffffff');gr.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=gr;g.beginPath();g.arc(r,r,r,0,7);g.fill();
 g.save();g.beginPath();g.arc(r,r,r*0.9,0,7);g.clip();g.strokeStyle='rgba(255,255,255,0.55)';
 for(let i=0;i<6;i++){g.lineWidth=rnd(6,18);g.beginPath();const x=rnd(-100,w);g.moveTo(x,0);g.lineTo(x+220,h);g.stroke()}
 g.strokeStyle='rgba(255,255,255,0.7)';g.lineWidth=1.5;for(let i=0;i<10;i++){let x=r+rnd(-60,60),y=r+rnd(-60,60);g.beginPath();g.moveTo(x,y);for(let k=0;k<5;k++){x+=rnd(-50,50);y+=rnd(-50,50);g.lineTo(x,y)}g.stroke()}g.restore();
 for(let i=0;i<260;i++){const a=rnd(0,7),d=r*rnd(0.88,1);g.fillStyle='rgba(255,255,255,0.9)';g.beginPath();g.arc(r+Math.cos(a)*d,r+Math.sin(a)*d,rnd(2,6),0,7);g.fill()}});
function buildIce(){for(const i of iceList)scene.remove(i.m);
 iceList=L.ice.map(d=>{const m=mesh(iceGeo,mat(0xffffff,{map:iceTex,roughness:0.12,metalness:0.25,transparent:true,emissive:0x1a3a5a,emissiveIntensity:0.25}),d[0],0.015,d[1],false);
  m.rotation.x=-Math.PI/2;m.scale.set(d[2],d[3],1);m.receiveShadow=true;scene.add(m);return{x:d[0],z:d[1],rx:d[2],rz:d[3],m}})}
const chevTex=canvasTex(128,128,g=>{g.lineCap='round';g.lineJoin='round';const ch=()=>{g.beginPath();g.moveTo(24,40);g.lineTo(64,86);g.lineTo(104,40);g.stroke()};g.strokeStyle='rgba(14,22,52,0.75)';g.lineWidth=30;ch();g.strokeStyle='#f2b93a';g.lineWidth=17;ch();g.strokeStyle='#ffe9a8';g.lineWidth=6;ch()});
const guide=new THREE.Group();scene.add(guide);guide.visible=false;
const chevs=[0,1,2].map(i=>{const m=mesh(new THREE.PlaneGeometry(1.15,1.15),new THREE.MeshBasicMaterial({map:chevTex,transparent:true,depthWrite:false}),0,0.08,1.45+i*0.8,false);m.rotation.x=-Math.PI/2;m.renderOrder=2;guide.add(m);return m});
function guideTarget(){const near=a=>{let b=null,bd=1e9;for(const q of a){const d=Math.hypot(q[0]-p.x,q[1]-p.z);if(d<bd){bd=d;b=q}}return b};
 if(L.id==='wake')return near(soldiersOn().filter(s=>!s.awake).map(s=>[s.x,s.z]));
 if(L.id==='yard')return p.carry?Y.sled:near(gifts.filter(g=>g.st==='lie').map(g=>[g.x,g.z]));
 if(L.id==='mine')return near(switches.filter(w=>!w.on).map(w=>[w.x,w.z]));
 if(L.id==='square')return near(shards.filter(q=>!q.got).map(q=>[q.x,q.z]));
 if(L.id==='king'){const em=trenches.filter(t=>t.st==='empty'),mn=trenches.filter(t=>t.st==='manned');if(fol().length&&em.length)return near(em.map(t=>[t.x,t.z]));
  if(mn.length)return near(mn.map(t=>[t.x,t.z]));const jc=cages.filter(c=>c.list.length);if(jc.length)return near(jc.map(c=>[c.x,c.z]));
  const sl=soldiers.filter(s=>s.st==='sleep');if(sl.length)return near(sl.map(s=>[s.x,s.z]))}
 return null}
let objT=0;
function showObjective(){$('objK').textContent=LT('chap')+'. '+LT('title');$('objT').textContent=LT('goal');$('objX').textContent=tt('h.start_'+L.id);$('objA').textContent=tt('arrowTip');$('objCard').classList.add('show');objT=7}
function hideObjective(){objT=0;$('objCard').classList.remove('show')}
function startLevel(i,skipReset,fly){LV=i;if(!skipReset)reset();state='play';camFly=fly?1:0;updateCam(0,true);stopAll();if(L.stealth){nextStealth(false);playM(curSt,0.45);playM('chase',0)}else playM(L.music,0.45);cv.focus();last=performance.now();hideObjective();openModal('obj')}
function openModal(kind,e){const ov=$('ovModal');ov.classList.toggle('egg',kind==='egg');
 if(kind==='obj'){$('mdK').textContent=LT('chap')+'. '+LT('title');$('mdT').textContent=LT('goal');$('mdX').textContent=tt('h.start_'+L.id);$('mdA').textContent=SET.arrows?tt('arrowTip'):'';$('mdGoL').textContent=tt('go')}
 else{const et=tt('egg.'+e.id),all=eggsOn(L.map),n=all.filter(q=>eggFound[q.id]).length;$('mdK').textContent=tt('find',{n,m:all.length});$('mdT').textContent=et[0];$('mdX').textContent=et[1];$('mdA').textContent='';$('mdGoL').textContent=tt('cont')}
 state='modal';keys={};endDrag();ov.hidden=false;setTimeout(()=>{if(state==='modal')$('mdGo').focus()},80)}
function closeModal(){if(state!=='modal')return;$('ovModal').hidden=true;state='play';last=performance.now();acc=0;cv.focus()}

const iceAt=(x,z)=>iceList.find(i=>((x-i.x)/i.rx)**2+((z-i.z)/i.rz)**2<1)||null;
const inWarm=(x,z)=>Math.hypot(x-WARM.x,z-WARM.z)<WARM.r;
function collide(b,r){b.x=Math.max(-BX+r,Math.min(BX-r,b.x));b.z=Math.max(-BZ+r,Math.min(BZ-r,b.z));
 for(const o of allObs()){const x1=o[0]-r,z1=o[1]-r,x2=o[2]+r,z2=o[3]+r;if(b.x>x1&&b.x<x2&&b.z>z1&&b.z<z2){
  const dl=b.x-x1,dr=x2-b.x,dt=b.z-z1,db=z2-b.z,mn=Math.min(dl,dr,dt,db);
  if(mn===dl){b.x=x1;if(b.vx>0)b.vx=0}else if(mn===dr){b.x=x2;if(b.vx<0)b.vx=0}else if(mn===dt){b.z=z1;if(b.vz>0)b.vz=0}else{b.z=z2;if(b.vz<0)b.vz=0}}}}
function segBox(x1,z1,x2,z2,o){let t0=0,t1=1;const ax=[[x1,x2-x1,o[0],o[2]],[z1,z2-z1,o[1],o[3]]];
 for(const a of ax){const q=a[0],d=a[1];if(Math.abs(d)<1e-9){if(q<a[2]||q>a[3])return false}else{let u=(a[2]-q)/d,v=(a[3]-q)/d;if(u>v){const w=u;u=v;v=w}t0=Math.max(t0,u);t1=Math.min(t1,v);if(t0>t1)return false}}return true}
const blocked=(x1,z1,x2,z2)=>OBS.some(o=>segBox(x1,z1,x2,z2,o))||DYN.some(o=>segBox(x1,z1,x2,z2,o));
function allObs(){return GLASS.length||DYN.length?OBS.concat(GLASS,DYN):OBS}
function sees(m,x,z,rng){const dx=x-m.x,dz=z-m.z,d=Math.hypot(dx,dz);if(d<0.7)return true;if(d>rng)return false;
 let a=Math.atan2(dx,dz)-m.h;a=Math.atan2(Math.sin(a),Math.cos(a));return Math.abs(a)<FOV*DF.fov/2&&!blocked(m.x,m.z,x,z)}
const alive=q=>q.seq>=0&&clock-q.born<q.life;
function prBySeq(s){const q=PR[s%MAXP];return q.seq===s&&alive(q)?q:null}
function nextPr(q){for(let k=1;k<4;k++){const n=prBySeq(q.seq+k);if(n&&Math.hypot(n.x-q.x,n.z-q.z)<2.4)return n}return null}
function findPr(m,rng){let best=null;for(const q of PR)if(alive(q)&&sees(m,q.x,q.z,rng)&&(!best||q.seq>best.seq))best=q;return best}
function turn(m,to,rate,dt){let a=to-m.h;a=Math.atan2(Math.sin(a),Math.cos(a));m.h+=Math.max(-rate*dt,Math.min(rate*dt,a))}
function go(m,tx,tz,sp,dt){const dx=tx-m.x,dz=tz-m.z,d=Math.hypot(dx,dz);if(d>0.05){const s=Math.min(sp*dt,d);turn(m,Math.atan2(dx,dz),9,dt);let fa=Math.atan2(dx,dz)-m.h;fa=Math.abs(Math.atan2(Math.sin(fa),Math.cos(fa)));const f=fa>1.2?0.15:1;m.x+=dx/d*s*f;m.z+=dz/d*s*f;m.vx=m.vz=0;collide(m,m.r)}return d}

function placeLure(){if(state!=='play'||lureN<=0)return;lureN--;$('lureBtn').classList.remove('pulse');
 const s={x:p.x-Math.sin(p.h)*0.9,z:p.z-Math.cos(p.h)*0.9,vx:0,vz:0,life:14,g:snowman(),sc:0};collide(s,0.5);s.g.position.set(s.x,0,s.z);scene.add(s.g);lures.push(s);
 for(const m of mice)if(m.state!=='chase'&&m.state!=='stun'&&m.state!=='tired'&&Math.hypot(m.x-s.x,m.z-s.z)<9){m.state='lure';m.lure=s;m.t=3}
 if(king&&king.state==='chase'&&Math.hypot(king.x-s.x,king.z-s.z)<9){king.state='lure';king.lure=s;king.t=3}
 sfx.tone(520,0.15,'triangle',0.12,780);hint(tt(L.id==='king'?'h.lureKing':'h.lure'),3)}
/* снежок: попал в мышь — оглушил, в короля — сбил с толку, промах шумит и отвлекает */
function throwSnow(aim){if(state!=='play')return;if(snowN<=0){hint(tt('h.noSnow'),3);sfx.tone(180,0.12,'square',0.05);return}snowN--;
 let best=null,bd=1e9;const cand=king?mice.concat([king]):mice;
 if(aim){/* бросок мышью: герой разворачивается к курсору, снежок липнет к ближайшей цели рядом с прицелом */
  if(Math.hypot(aim.x-p.x,aim.z-p.z)>0.2)p.h=Math.atan2(aim.x-p.x,aim.z-p.z);
  for(const m of cand){if(m.state==='stun'||m.state==='fall')continue;const d=Math.hypot(m.x-p.x,m.z-p.z),r=Math.hypot(m.x-aim.x,m.z-aim.z);
   if(d>10||d<0.3||r>(m===king?2.2:1.8)||blocked(p.x,p.z,m.x,m.z))continue;if(r<bd){bd=r;best=m}}}
 else for(const m of cand){if(m.state==='stun'||m.state==='fall')continue;const dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz);if(d>8.5||d<0.3)continue;
  let a=Math.atan2(dx,dz)-p.h;a=Math.abs(Math.atan2(Math.sin(a),Math.cos(a)));if(a>0.8||blocked(p.x,p.z,m.x,m.z))continue;const sc=d+a*5;if(sc<bd){bd=sc;best=m}}
 let tx,tz;if(best){tx=best.x;tz=best.z}else{const sx=Math.sin(p.h),sz=Math.cos(p.h),max=aim?Math.max(0.8,Math.min(9,Math.hypot(aim.x-p.x,aim.z-p.z))):6.5;let d=max;
  for(let k=0.5;k<=max;k+=0.5)if(blocked(p.x,p.z,p.x+sx*k,p.z+sz*k)){d=Math.max(0.8,k-0.5);break}
  tx=Math.max(-BX+0.3,Math.min(BX-0.3,p.x+sx*d));tz=Math.max(-BZ+0.3,Math.min(BZ-0.3,p.z+sz*d))}
 const to=best||{x:tx,z:tz},dur=Math.max(0.28,Math.hypot(tx-p.x,tz-p.z)/13);
 balls.push({sx:p.x+Math.sin(p.h)*0.45,sy:1.5,sz:p.z+Math.cos(p.h)*0.45,to,ey:best?(best===king?2.2:0.75):0.12,t:0,dur,hit:()=>snowHit(best,to)});
 sfx.noise(0.12,0.09,2600);once('snow',tt('h.snow'),5);updateHud()}
function snowHit(m,to){if(state!=='play')return;
 if(m&&m===king){const k=king;burst(k.x,2.2,k.z,0xffffff,30,3.5);sfx.noise(0.15,0.14,1600);
  if(k.state==='wait'){k.t=0;return}
  if(k.state==='chase'||k.state==='lure'||k.state==='aim'||k.state==='dash'){if(k.state==='dash'||k.state==='aim')k.cd=Math.max(k.cd,4);k.state='stun';k.t=1.3;k.aim.visible=false;hint(tt('h.kingStun'),3)}return}
 if(m&&mice.includes(m)){m.state='stun';m.t=3.5;m.lure=null;burst(m.x,0.8,m.z,0xffffff,28,3);shock(m.x,m.z,0xbfd8ff);sfx.tone(660,0.12,'triangle',0.1,330);sfx.noise(0.15,0.12,1800);hint(tt('h.snowHit'),3);return}
 const x=to.x,z=to.z;burst(x,0.25,z,0xffffff,24,2.6);shock(x,z,0xbfd8ff);sfx.noise(0.18,0.12,900);const q={x,z,life:4};noises.push(q);let n=0;
 for(const k of mice)if(k.state!=='chase'&&k.state!=='stun'&&k.state!=='tired'&&Math.hypot(k.x-x,k.z-z)<7){k.state='lure';k.lure=q;k.t=2.2;n++}
 if(n)hint(tt('h.snowNoise'),3)}
/* клетки финала: пойманных солдатиков запирают у трона, герой может их выпустить */
function toJail(s){if(s.tr&&s.tr.st==='coming'){s.tr.st='empty';s.tr.s=null}s.tr=null;burst(s.x,1,s.z,0xb48cff,24,3);
 const c=cages.slice().sort((a,b)=>a.list.length-b.list.length)[0];if(!c){s.st='cap';s.g.visible=false;return}
 c.list.push(s);s.st='jail';s.g.visible=true;s.moving=false;s.yo=s.yT=0;s.h=0;soldierLook(s,'stand');
 const n=c.list.length;c.list.forEach((q,i)=>{q.x=c.x+(n===1?0:(i/(n-1)-0.5)*0.7);q.z=c.z+(i%2?-0.22:0.12)});burst(c.x,1.3,c.z,0xb48cff,30,3);shock(c.x,c.z,0xb48cff)}
function popCrown(x,z){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:crownTex,depthTest:false,transparent:true}));sp.scale.set(1.1,1.1,1);sp.position.set(x,3.2,z);scene.add(sp);pops.push({m:sp,t:0})}
function caught(why,x,z){if(state!=='play')return;state='caught';caughtT=1.1;caughtWhy=why;burst((p.x+x)/2,1.1,(p.z+z)/2,0xffffff,46,5);burst(p.x,1.4,p.z,0xffd36b,16,4);shock(p.x,p.z,0xff6a5a);
 shake(0.55,0.6);$('flash').classList.add('on');sfx.noise(0.35,0.3,900);sfx.tone(300,0.5,'sawtooth',0.14,90)}
function findEgg(e){eggFound[e.id]=1;try{localStorage.setItem('st_eggs',JSON.stringify(eggFound))}catch(err){}
 for(const m of eggMarks)if(m.e===e){m.s.visible=false;burst(m.s.position.x,m.s.position.y,m.s.position.z,0xf2c14e,24,3)}
 const all=eggsOn(L.map),n=all.filter(q=>eggFound[q.id]).length;
 openModal('egg',e);
 [784,988,1175].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.22,'sine',0.09),i*90));updateHud()}
function kingRecover(k){k.state='chase';let bi=crumbs.length-1,bd=1e9;for(let i=0;i<crumbs.length;i++){const d=Math.hypot(crumbs[i].x-k.x,crumbs[i].z-k.z);if(d<bd&&!blocked(k.x,k.z,crumbs[i].x,crumbs[i].z)){bd=d;bi=i}}k.ci=bi}

const coalAt=(x,z)=>coalList.some(c=>Math.hypot(x-c[0],z-c[1])<c[2]*0.85);
function moveTrains(dt){DYN=[];for(const t of trains){t.clack-=dt;for(const c of t.cars){c.x+=t.v*dt;if(t.v>0&&c.x>27)c.x-=54;if(t.v<0&&c.x<-27)c.x+=54;
  DYN.push(bx(c.x,t.z,2.1,1.25));
  for(const q of PR)if(q.seq>=0&&Math.abs(q.z-t.z)<0.85&&Math.abs(q.x-c.x)<1.15)q.seq=-1}
 if(Math.abs(p.z-t.z)<2.6)once('rails',tt('h.rails'),5);
 const near=t.cars.some(c=>Math.abs(c.x-p.x)<9)&&Math.abs(t.z-p.z)<7;if(near&&t.clack<=0){t.clack=0.42;sfx.tone(110,0.06,'square',0.025)}
 for(const c of t.cars)if(Math.abs(c.x-p.x)<1.05+0.5&&Math.abs(t.z-p.z)<0.62+0.5&&!t.hit){t.hit=1.2;shake(0.3,0.3);burst(p.x,0.8,p.z,0xffffff,24,3.5);sfx.noise(0.2,0.15,500);hint(tt('h.bump'),3);p.vx+=t.v*1.6;p.vz+=(p.z>t.z?1:-1)*3}
 if(t.hit)t.hit=Math.max(0,t.hit-dt)}}
function update(dt){
 clock+=dt;tPlay+=dt;const fin=L.id==='king',yard=L.id==='yard';

 let ix=0,iz=0;
 if(drag){ix=drag.dx;iz=drag.dz}else{ix=((keys.ArrowRight||keys.KeyD)?1:0)-((keys.ArrowLeft||keys.KeyA)?1:0);iz=((keys.ArrowDown||keys.KeyS)?1:0)-((keys.ArrowUp||keys.KeyW)?1:0)}
 const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
 const ic=!!iceAt(p.x,p.z),acc=ic?2.6:22,sn=L.stealth&&sneaking();inDrift=driftAt(p.x,p.z);const ws=(sn?SP.sneak:SP.walk)*(p.carry?0.8:1)*(inDrift?0.78:1);
 p.vx+=(ix*ws-p.vx)*Math.min(1,acc*dt);p.vz+=(iz*ws-p.vz)*Math.min(1,acc*dt);
 if(ic&&il<0.1){p.vx*=0.995;p.vz*=0.995}
 if(trains.length)moveTrains(dt);
 p.x+=p.vx*dt;p.z+=p.vz*dt;collide(p,0.5);
 const spd=Math.hypot(p.vx,p.vz);if(spd>0.4)turn(p,Math.atan2(p.vx,p.vz),18,dt);
 const wasHidden=hidden;hidden=!!inDrift&&spd<0.45&&!p.carry;if(hidden!==wasHidden){$('frost').classList.toggle('on',hidden);if(hidden){burst(p.x,0.6,p.z,0xffffff,14,1.6);sfx.noise(0.12,0.06,2200)}}
 if(inDrift){once('hide',tt('h.hide'),5);if(snowN<DF.snow){refillT+=dt;if(refillT>=1.3){refillT=0;snowN++;sfx.tone(880,0.08,'sine',0.06,1175);const b=$('snowBtn');b.classList.remove('got');void b.offsetWidth;b.classList.add('got');hint(tt('h.refill',{n:snowN,m:DF.snow}),2)}}}else refillT=0;
 if(L.stealth&&ic)once('ice',tt('h.ice'),4);
 if(L.stealth&&inWarm(p.x,p.z))once('warm',tt('h.warm_'+L.map),4);
 if(L.stealth&&coalAt(p.x,p.z))once('coal',tt('h.coal'),4);
 if(spd>0.3){crumbAcc+=spd*dt;if(crumbAcc>0.4){crumbAcc=0;crumbs.push({x:p.x,z:p.z});if(crumbs.length>500){crumbs.shift();if(king)king.ci=Math.max(0,king.ci-1)}}}
 if(!ic&&!coalAt(p.x,p.z)&&spd>0.5){stepAcc+=spd*dt;if(stepAcc>0.55){stepAcc=0;side=-side;const q=PR[seq%MAXP];
  q.x=p.x+Math.cos(p.h)*0.14*side;q.z=p.z-Math.sin(p.h)*0.14*side;q.h=p.h;q.born=clock;q.life=inWarm(p.x,p.z)||inDrift?1.2:(p.carry?40:sn?9:28)*DF.print;q.k=p.carry?1.35:sn?0.65:1;q.seq=seq++;
  sfx.noise(0.05,0.035,1800);
  if(L.id==='wake'&&seq===8)hint(tt('h.prints'),5);
  if(L.stealth&&seq===40)once('sneak',tt('h.sneak'),6)}}

 if(L.stealth){
  metelNext-=dt;if(metelNext<4&&!warned){warned=true;hint(tt('h.metel'),3)}
  if(metelNext<=0){metel=3;metelNext=rnd(20,30);warned=false;PR.forEach(q=>q.seq=-1);if(!playM('blizzard',0.6))sfx.noise(2.2,0.18,700);
   for(const m of mice)if(m.state==='track'){m.state='lost';m.t=2}}
  metel=Math.max(0,metel-dt)}
 const rng=RANGE*DF.rng*(metel>0?0.5:1);
 let seen=false;
 for(const q of noises)q.life-=dt;noises=noises.filter(q=>q.life>0);
 for(const m of mice){
  if(m.state!=='chase')m.stam=Math.min(1,m.stam+dt/7);
  const v=m.state!=='stun'&&m.state!=='tired'&&(!hidden||Math.hypot(m.x-p.x,m.z-p.z)<0.9)&&sees(m,p.x,p.z,rng);
  if(v){if(m.state!=='chase'){m.state='chase';spotted++;sfx.tone(440,0.18,'square',0.15,880);once('seen',tt('h.seen'),5)}
   m.lx=p.x;m.lz=p.z;m.lost=0;seen=true}
  if(m.state==='patrol'){const w=m.path[m.wi];if(go(m,w[0],w[1],SP.patrol,dt)<0.3)m.wi=(m.wi+1)%m.path.length;
   m.scan-=dt;if(m.scan<=0){m.scan=0.15;const q=findPr(m,rng);if(q){m.state='track';m.cur=q.seq;sfx.tone(180,0.3,'triangle',0.12,240);
    once('track',tt('h.track_'+L.map),5)}}}
  else if(m.state==='track'){const q=prBySeq(m.cur);if(!q){m.state='lost';m.t=2}
   else if(go(m,q.x,q.z,SP.track,dt)<0.35){const n=nextPr(q);if(n)m.cur=n.seq;else{m.state='lost';m.t=2}}}
  else if(m.state==='chase'){m.stam=Math.max(0,m.stam-dt/DF.stam);if(!v)m.lost+=dt;let gx=m.lx,gz=m.lz;if(m.det>0){m.det-=dt;const a=Math.atan2(gx-m.x,gz-m.z)+m.dside*1.3;gx=m.x+Math.sin(a)*2;gz=m.z+Math.cos(a)*2}
   const d=go(m,gx,gz,SP.chase*DF.chase*(0.6+0.4*m.stam)*(p.carry?0.92:1),dt);
   if(m.stam<=0){m.state='tired';m.t=3.4;sfx.tone(330,0.35,'triangle',0.06,200);once('tired',tt('h.tired'),5)}
   else if(!v&&(d<0.4||m.lost>3||(hidden&&Math.hypot(m.x-p.x,m.z-p.z)<1.8))){m.state='lost';m.t=2.5}}
  else if(m.state==='tired'){m.t-=dt;m.stam=Math.min(1,m.stam+dt/6);if(m.t<=0){m.state='lost';m.t=1.5}}
  else if(m.state==='stun'){m.t-=dt;if(m.t<=0){m.state='lost';m.t=1}}
  else if(m.state==='lure'){const s=m.lure;if(!s||s.life<=0){m.state='lost';m.t=1}else if(go(m,s.x,s.z,SP.track,dt)<1.3){m.t-=dt;turn(m,m.h+1,2,dt);if(m.t<=0)m.state='patrol'}}
  else if(m.state==='lost'){m.t-=dt;m.h+=dt*2.6;if(m.t<=0)m.state='patrol'}
  m.stT=(m.stT||0)+dt;if(m.stT>1.2){const mv=Math.hypot(m.x-(m.sx||0),m.z-(m.sz||0));m.sx=m.x;m.sz=m.z;m.stT=0;
   if(mv<0.3&&(m.state==='patrol'||m.state==='track'||m.state==='chase'||m.state==='lure')){m.stuck=(m.stuck||0)+1;m.unst=(m.unst||0)+1;
    if(m.state==='patrol')m.wi=(m.wi+1)%m.path.length;else if(m.state==='chase'&&m.stuck<2){m.det=0.9;m.dside=Math.random()<0.5?1:-1}else{m.state='lost';m.t=1.2}}else m.stuck=0}
  if(m.state!=='stun'&&m.state!=='tired'&&Math.hypot(m.x-p.x,m.z-p.z)<0.72)return caught(tt('why.mouse'),m.x,m.z)}
 if(seen&&!lastSeen)$('flash').classList.add('on');if(!seen&&lastSeen)$('flash').classList.remove('on');lastSeen=seen;

 for(const e of eggsOn(L.map))if(!eggFound[e.id]&&(Math.hypot(e.x-p.x,e.z-p.z)<e.r||(e.alt&&Math.hypot(e.alt[0]-p.x,e.alt[1]-p.z)<1.9))){findEgg(e);break}

 if(yard){
  if(!p.carry){for(const g of gifts)if(g.st==='lie'&&Math.hypot(g.x-p.x,g.z-p.z)<1.15){g.st='carry';p.carry=g;g.beam.visible=false;g.ring.visible=false;sfx.tone(660,0.16,'triangle',0.12,990);
    once('carry',tt('h.carry'),5);break}}
  else if(Math.hypot(Y.sled[0]-p.x,Y.sled[1]-p.z)<2.4){const g=p.carry;p.carry=null;g.st='done';delivered++;
   const k=delivered-1;g.g.position.set(Y.sled[0]-0.55+(k%2)*1.1,0.62+Math.floor(k/2)*0.55,Y.sled[1]);g.g.rotation.set(0,k*0.7,0);
   burst(Y.sled[0],1.2,Y.sled[1],0xf2c14e,30,3.5);shock(Y.sled[0],Y.sled[1],0xf2c14e);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.2,'triangle',0.1),i*80));
   if(delivered>=gifts.length)return finish(true);hint(tt('h.delivered',{n:gifts.length-delivered}),3)}}

 if(switches.length){let on=0;for(const w of switches){if(w.on){on++;continue}
   if(Math.hypot(w.x-p.x,w.z-p.z)<1.5)w.p+=dt/1.2;else w.p=Math.max(0,w.p-dt*0.8);
   if(w.p>=1){w.on=true;on++;w.ring.visible=w.prog.visible=false;if(w.lamp){w.lamp.l.intensity=1.6;w.lamp.lens.emissiveIntensity=1.6;w.lamp.beam.visible=true}
    burst(w.x-0.9,4.6,w.z,0xfff0c0,30,3);shock(w.x,w.z,0xf2c14e);[392,523,659,784].forEach((f,k)=>setTimeout(()=>sfx.tone(f,0.22,'triangle',0.1),k*90));
    if(switches.every(q=>q.on))return finish(true);hint(tt('h.lampOn',{n:switches.filter(q=>!q.on).length}),3)}}}
 if(shards.length){for(const q of shards)if(!q.got&&Math.hypot(q.x-p.x,q.z-p.z)<1.15){q.got=true;q.g.visible=false;burst(q.x,1.2,q.z,0xf2c14e,34,4);shock(q.x,q.z,0xf2c14e);
   [659,880,1175].forEach((f,k)=>setTimeout(()=>sfx.tone(f,0.2,'sine',0.1),k*80));const left=shards.filter(x=>!x.got).length;
   if(!left){if(sqStar){sqStar.visible=true;burst(SQ.tree[0],7.6,SQ.tree[1],0xffe08a,60,5)}return finish(true)}hint(tt('h.shard',{n:left}),3)}}
 if(fin){
  for(const s of soldiers){if(s.st!=='sleep')continue;if(Math.hypot(s.x-p.x,s.z-p.z)<1.5)s.p+=dt/1.0;else s.p=Math.max(0,s.p-dt*0.8);
   if(s.p>=1){s.st='follow';s.awake=true;s.ring.visible=s.prog.visible=s.zz.visible=false;soldierLook(s,'wake');burst(s.x,1.2,s.z,0xf2c14e,20,2.5);[523,659,784].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.25,'triangle',0.12),i*110));hint(tt('h.reserve'),4)}}
  for(const c of cages){if(!c.list.length){c.p=0;continue}
   if(Math.hypot(p.x-c.x,p.z-c.z)<2.4){c.p+=dt/1.3;once('cageTry',tt('h.jailed'),4)}else c.p=Math.max(0,c.p-dt*0.8);
   if(c.p>=1){c.p=0;c.open=1;const n=c.list.length;c.list.forEach((s,i)=>{s.st='follow';s.x=c.x+(i-(n-1)/2)*0.7;s.z=c.z+1.5;s.cheer=1.2;soldierLook(s,'stand')});c.list=[];
    burst(c.x,1.4,c.z,0xf2c14e,40,4);shock(c.x,c.z,0xf2c14e);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.2,'triangle',0.1),i*80));hint(tt('h.freed',{n:aliveArmy()}),4)}}
  if(!aliveArmy()&&!trenches.some(t=>t.st==='manned'||t.st==='fire')){armyGoneT-=dt;if(armyGoneT<=0){armyGoneT=14;hint(tt('h.armyGone'),5)}}else armyGoneT=3;
  const F=fol();F.forEach((s,i)=>{const idx=crumbs.length-1-(i+1)*3;if(idx<0||s.mode==='wake')return;const c=crumbs[idx];const d=Math.hypot(c.x-s.x,c.z-s.z);
   s.moving=d>0.3;s.spd=Math.min(5,1+d*2.5);if(d>0.15)go(s,c.x,c.z,s.spd,dt)});
  for(const t of trenches){
   if(t.st==='empty'&&F.length&&Math.hypot(p.x-t.x,p.z-t.z)<1.7){const s=F[F.length-1];s.st='toTrench';s.tr=t;t.st='coming';t.s=s;
    hint(tt(F.length>1?'h.trench':'h.trenchLast'),4)}
   else if(t.st==='coming'){const s=t.s;s.moving=true;s.spd=4.2;if(go(s,t.x,t.z,4.2,dt)<0.2){s.x=t.x;s.z=t.z;s.st='hide';s.moving=false;s.yT=-1.25;t.st='manned';t.ring.visible=false;t.flag.visible=true;
     burst(t.x,0.4,t.z,0xffffff,18,2.2);sfx.noise(0.2,0.12,1200)}}
   else if(t.st==='manned'&&king&&king.state==='chase'&&Math.hypot(king.x-t.x,king.z-t.z)<3.7){const s=t.s;t.st='fire';t.t=0;t.thrown=false;s.st='throw';s.yT=-0.3;
    s.h=Math.atan2(king.x-s.x,king.z-s.z);soldierLook(s,'throw');king.state='startle';king.t=3;king.tr=t;sfx.tone(880,0.12,'square',0.1,660);hint(tt('h.ambush'),3)}
   else if(t.st==='fire'){t.t+=dt;const s=t.s;if(king)s.h=Math.atan2(king.x-s.x,king.z-s.z);
    if(!t.thrown&&t.t>1.05){t.thrown=true;const hx=s.x+Math.sin(s.h)*0.3,hz=s.z+Math.cos(s.h)*0.3;
     balls.push({sx:hx,sy:1.6,sz:hz,to:king,t:0,dur:0.38,hit:()=>kingHit(t)});sfx.noise(0.12,0.1,2200)}}}
  if(king){const k=king,ksp=SP.king*DF.king*(L.kingSp||1)+(3-k.crowns)*0.35;k.cd-=dt;
   if(k.state==='chase'&&k.cd<=0){const d=Math.hypot(p.x-k.x,p.z-k.z);if(d<8.5&&d>2.4&&!blocked(k.x,k.z,p.x,p.z)){k.state='aim';k.t=0.95;k.dir=Math.atan2(p.x-k.x,p.z-k.z);k.aim.visible=true;sfx.tone(120,0.5,'sawtooth',0.12,240);once('dash',tt('h.dash'),4)}}
   if(k.state==='wait'){k.t-=dt;if(L.kingWait&&Math.hypot(p.x-k.x,p.z-k.z)<14)k.t=Math.min(k.t,0);turn(k,Math.atan2(p.x-k.x,p.z-k.z),3,dt);if(k.t<=0){kingRecover(k);sfx.tone(140,0.6,'sawtooth',0.15,90);hint(tt('h.kingWakes'),5)}}
   else if(k.state==='stun'){k.t-=dt;if(k.t<=0)kingRecover(k)}
   else if(k.state==='aim'){k.t-=dt;turn(k,k.dir,10,dt);if(k.t<=0){k.state='dash';k.t=1.15;k.aim.visible=false;sfx.noise(0.4,0.2,300)}}
   else if(k.state==='dash'){k.t-=dt;const ox=k.x,oz=k.z;k.x+=Math.sin(k.dir)*7.8*dt;k.z+=Math.cos(k.dir)*7.8*dt;collide(k,k.r);if(Math.hypot(k.x-ox,k.z-oz)<7.8*dt*0.4)k.t=0;
    if(Math.random()<0.5)burst(k.x,0.3,k.z,0xffffff,4,1.5);
    for(const s of soldiers)if((s.st==='follow'||s.st==='toTrench')&&Math.hypot(k.x-s.x,k.z-s.z)<1.05){toJail(s);hint(tt('h.captured',{n:aliveArmy()}),4)}
    if(Math.hypot(k.x-p.x,k.z-p.z)<1.1)return caught(tt('why.dash'),k.x,k.z);
    if(k.t<=0){k.cd=rnd(8,12)+DF.dash;kingRecover(k);shake(0.2,0.2)}}
   else if(k.state==='startle'){k.t-=dt;if(k.tr)turn(k,Math.atan2(k.tr.x-k.x,k.tr.z-k.z),4,dt);if(k.t<=0)kingRecover(k)}
   else if(k.state==='fall'){k.t-=dt;if(k.t<=0){if(k.crowns<=0)return finish(true);
     const t=k.tr;if(t&&t.s){const s=t.s;s.st='die';s.t=0;soldierLook(s,'fall');s.h=Math.atan2(k.x-s.x,k.z-s.z)+Math.PI;burst(s.x,0.8,s.z,0xffffff,40,4.5);shock(s.x,s.z,0xffffff);shake(0.3,0.35);
      sfx.noise(0.4,0.22,600);t.st='done';t.flag.visible=false;t.rim.scale.set(0.8,0.8,0.35);
      const n=aliveArmy();hint(n?tt('h.trenchDone',{n:k.crowns}):tt('h.trenchLastDone'),5)}
     kingRecover(k);k.cd=Math.max(k.cd,4);summonMice(3-k.crowns)}}
   else if(k.state==='lure'){const s=k.lure;if(!s||s.life<=0)k.state='chase';else if(go(k,s.x,s.z,ksp,dt)<1.4){k.t-=dt;turn(k,k.h+1,3,dt);if(k.t<=0)k.state='chase'}}
   else{if(crumbs.length-k.ci>60){const j=crumbs.length-60;if(!blocked(k.x,k.z,crumbs[j].x,crumbs[j].z))k.ci=j}
    let tx=p.x,tz=p.z;if(k.ci<crumbs.length){tx=crumbs[k.ci].x;tz=crumbs[k.ci].z;if(Math.hypot(tx-k.x,tz-k.z)<0.5)k.ci++}
    k.stT+=dt;if(k.stT>1){const mv=Math.hypot(k.x-k.sx,k.z-k.sz);k.sx=k.x;k.sz=k.z;k.stT=0;if(mv<0.45){k.ci=Math.max(k.ci,crumbs.length-1);k.det=0.9;k.dside=Math.random()<0.5?1:-1}}
    if(k.det>0){k.det-=dt;const a=Math.atan2(tx-k.x,tz-k.z)+k.dside*1.25;go(k,k.x+Math.sin(a)*2,k.z+Math.cos(a)*2,ksp,dt)}else go(k,tx,tz,ksp,dt)}
   if(k.state==='chase'){for(const s of soldiers)if((s.st==='follow'||s.st==='toTrench')&&Math.hypot(k.x-s.x,k.z-s.z)<0.95){
     toJail(s);sfx.tone(300,0.5,'sawtooth',0.12,120);hint(tt('h.captured',{n:aliveArmy()}),4)}}
   if((k.state==='chase'||k.state==='lure')&&Math.hypot(k.x-p.x,k.z-p.z)<1.05)return caught(tt('why.king'),k.x,k.z)}}
 for(const b of balls){b.t+=dt;if(b.t>=b.dur&&!b.done){b.done=true;if(b.hit)b.hit()}}

 if(L.id==='wake')for(const s of soldiers){if(s.awake||!s.g.visible)continue;
  if(Math.hypot(s.x-p.x,s.z-p.z)<1.4)s.p+=dt/1.1;else s.p=Math.max(0,s.p-dt*0.8);
  if(s.p>=1){s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;soldierLook(s,'wake');burst(s.x,1.2,s.z,0xf2c14e,20,2.5);[523,659,784].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.25,'triangle',0.12),i*110));
   const n=soldiersOn().filter(x=>x.awake).length;
   if(n===1){hint(tt('h.woke1'),5);$('lureBtn').classList.add('pulse')}
   else if(n<3)hint(tt('h.wokeN',{n}),3)}}
 if(L.id==='wake'&&soldiersOn().every(s=>s.awake))return finish(true);
 for(const l of lures)l.life-=dt;
 lures=lures.filter(l=>{if(l.life<=-0.6){scene.remove(l.g);return false}return true});
 timeLeft-=dt;if(timeLeft<=0)return finish(false,tt('why.dawn_'+L.id));
 if(hintT<90){hintT-=dt;if(hintT<=0)$('hint').classList.remove('show')}
}
function kingHit(t){const k=king;if(!k)return;k.crowns--;k.state='fall';k.tr=t;burst(k.x,2.2,k.z,0xffffff,60,5.5);burst(k.x,3,k.z,0xf2c14e,14,3);shock(k.x,k.z,0xffffff);shake(0.6,0.55);flashHit();popCrown(k.x,k.z);
 sfx.noise(0.3,0.25,1400);sfx.tone(1200,0.2,'square',0.12,600);
 if(k.pr&&k.pr.b){oneShot(k.pr.b,2.4,THREE.LoopPingPong);k.t=2*k.pr.b.d/2.4+0.2}else k.t=2.2;
 hint(k.crowns>0?tt('h.hit',{n:k.crowns}):tt('h.hitLast'),4)}

function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function getRecord(id){try{return JSON.parse(localStorage.getItem('st_rec_'+id))||{}}catch(e){return{}}}
function saveRecord(id,t,st){const r=getRecord(id);if(!r.t||t<r.t)r.t=t;r.s=Math.max(r.s||0,st);try{localStorage.setItem('st_rec_'+id,JSON.stringify(r))}catch(e){}}
let nextLv=0,endWin=false;
const eggCount=m=>{const all=m?eggsOn(m):EGGS;return of(all.filter(e=>eggFound[e.id]).length,all.length)};
function finish(win,why){if(ended)return;ended=true;state='outro';stopAll();$('flash').classList.remove('on');endWin=win;outroWin=win;
 const fin=L.id==='king',stars=!win?0:fin?(tPlay<160?3:tPlay<230?2:1):(spotted===0?3:spotted<=2?2:1);
 if(win)saveRecord(L.id,tPlay,stars);const rec=getRecord(L.id);
 $('eK').textContent=LT('chap')+'. '+LT('title');
 $('eTitle').textContent=win?tt('win_'+L.id):tt('lost');
 $('eStars').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);
 $('eTime').textContent=fmt(tPlay);$('eSeenL').textContent=tt(fin?'army':'seen');$('eSeen').textContent=fin?of(aliveArmy(),armyTotal()):spotted;$('eBest').textContent=rec.t?fmt(rec.t):'—';
 $('eEgg').textContent=eggCount(L.map);$('eText').textContent=win?tt('txt_'+L.id):why;
 nextLv=!win?LV:fin?-1:LV+1;$('againBtn').textContent=!win?tt('again'):fin?tt('menu'):tt('next',{t:LTi(LV+1,'title')});$('endMenuBtn').hidden=win&&fin;
 $('eBg').style.backgroundImage='url(assets/bg/'+(!win?'lose':fin?'win':LEVELS[LV+1].bg)+'.webp)';
 $('hint').classList.remove('show');$('eggCard').classList.remove('show');$('frost').classList.remove('on');
 if(win){burst(p.x,1.8,p.z,0xf2c14e,50,4.5);burst(p.x,1.2,p.z,0xffffff,30,3);if(!playM('win',0.7))[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.3,'triangle',0.12),i*140))}
 else if(!playM('lose',0.7))sfx.tone(260,0.8,'sawtooth',0.1,90);
 hideObjective();const sp=screenPos(p.x,1.2,p.z);
 if(win&&fin){setTimeout(()=>wipeTo(()=>showCredits(),sp,false),RM?0:1500);return}
 setTimeout(()=>wipeTo(()=>{$('ovEnd').hidden=false;state='end';placeSecrets('end');$('againBtn').focus()},sp,!win),RM?0:win?1300:350)}
/* финальные титры: победа, итоги, команда, благодарности */
const CR_IMG=['win','start','yard','mine','square','boss','window'];let crTimer=0,crIdx=0,crLayer=0;
function crBgNext(){const el=$(crLayer?'crB':'crA'),o=$(crLayer?'crA':'crB');crLayer^=1;el.style.backgroundImage='url(assets/bg/'+CR_IMG[crIdx++%CR_IMG.length]+'.webp)';el.classList.remove('on');void el.offsetWidth;el.classList.add('on');o.classList.remove('on')}
function showCredits(){state='credits';['ovStart','ovEnd','ovPause','ovIntro','ovLoad'].forEach(k=>$(k).hidden=true);$('hint').classList.remove('show');$('eggCard').classList.remove('show');
 let st=0;LEVELS.forEach(d=>{st+=getRecord(d.id).s||0});const sec=(h,b)=>'<section class="crSec"><h3>'+h+'</h3>'+b+'</section>';
 const r=$('crRoll');r.innerHTML='<div class="crWin"><svg viewBox="0 0 40 40" aria-hidden="true"><use href="#horn"/></svg><h2>'+tt('cr.win')+'</h2><p>'+tt('cr.winSub')+'</p><div class="crStats"><div><span>'+tt('cr.time')+'</span><b>'+fmt(tPlay)+'</b></div><div><span>'+tt('cr.stars')+'</span><b>'+of(st,15)+'</b></div><div><span>'+tt('cr.finds')+'</span><b>'+eggCount()+'</b></div></div></div>'+
  '<h1 class="crLogo">'+tt('title')+'</h1>'+sec(tt('cr.team'),'<p><b>Мухамед-Канапия</b><span>'+tt('cr.roleM')+'</span></p><p><b>Алмаз Бисенбаев</b><span>'+tt('cr.roleA')+'</span></p>')+
  sec(tt('cr.based'),'<p>'+tt('cr.basedText')+'</p>')+sec(tt('cr.music'),'<p>'+tt('cr.musicText')+'</p>')+sec(tt('cr.tools'),'<p>'+tt('cr.toolsText')+'</p>')+sec(tt('cr.made'),'<p>'+tt('cr.madeText')+'</p>')+
  '<p class="crThanks">'+tt('cr.thanks')+'<small>'+tt('cr.thanks2')+'</small></p>';
 $('crEndBox').hidden=true;$('crSkip').hidden=false;$('ovCredits').hidden=false;r.hidden=false;r.classList.remove('go');void r.offsetWidth;r.style.setProperty('--dur',(RM?2:46)+'s');r.classList.add('go');r.onanimationend=crFinish;
 crIdx=0;crLayer=0;crBgNext();clearInterval(crTimer);crTimer=setInterval(crBgNext,6500);stopAll();playM('win',0.6);$('crSkip').focus()}
function crFinish(){if(state!=='credits')return;const r=$('crRoll');r.classList.remove('go');r.hidden=true;$('crEndT').textContent=tt('cr.end');$('crEndBox').hidden=false;$('crSkip').hidden=true;placeSecrets('credits');$('crMenu').focus()}
function crExit(){if(state!=='credits')return;state='wipe';clearInterval(crTimer);wipeTo(()=>{$('ovCredits').hidden=true;showMenu(0)})}
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
function screenPos(x,y,z){const v=new THREE.Vector3(x,y,z).project(cam);return[Math.round((v.x+1)*50),Math.round((1-v.y)*50)]}
/* переход между экранами: снежная шторка раскрывается из точки и уходит */
function wipeTo(cb,pos,dark){const w=$('wipe');w.classList.toggle('dark',!!dark);w.style.setProperty('--x',(pos?pos[0]:50)+'%');w.style.setProperty('--y',(pos?pos[1]:50)+'%');
 w.classList.add('on');setTimeout(()=>{if(cb)cb();setTimeout(()=>w.classList.remove('on'),RM?0:180)},RM?0:820)}

function showPair(pr,useB){if(!pr)return null;if(pr.a)pr.a.w.visible=!useB||!pr.b;if(pr.b)pr.b.w.visible=useB||!pr.a;return useB&&pr.b?pr.b:pr.a||pr.b}
function updateCam(dt,snap){if(!p)return;const halfW=Math.tan(cam.fov*Math.PI/360)*camDist*cam.aspect;const mx=Math.max(0,BX+1.5-halfW*0.92);
 const zo=cam.aspect<0.8?2.2:0,tx=Math.max(-mx,Math.min(mx,p.x)),tz=Math.max(-BZ+9,Math.min(BZ-8.3+zo,p.z+zo));
 const k=snap?1:Math.min(1,dt*3);camT.x+=(tx-camT.x)*k;camT.z+=(tz-camT.z)*k;
 const ef=camFly*camFly*(3-2*camFly),d=camDist*(1+ef*0.9)*(1-camZoom*camZoom*0.42);
 if(camZoom>0){camT.x+=(p.x-camT.x)*Math.min(1,dt*2.5);camT.z+=(p.z-camT.z)*Math.min(1,dt*2.5)}
 cam.position.set(camT.x+camDir.x*d-ef*14,camDir.y*d,camT.z+camDir.z*d);
 if(shakeT>0){shakeT-=dt;const a=shakeA*Math.max(0,shakeT/shakeD);cam.position.x+=rnd(-a,a);cam.position.y+=rnd(-a,a)*0.6;cam.position.z+=rnd(-a,a)}
 cam.lookAt(camT.x,0,camT.z-0.5);moon.position.set(camT.x-8,22,camT.z-12);moon.target.position.set(camT.x,0,camT.z);flPts.position.set(camT.x,0,camT.z)}
function draw(dt){
 const fin=L.id==='king';
 heroStar.visible=SET.star&&secretsAll()&&!!p;if(heroStar.visible){heroStar.position.set(p.x,2.9+heroSink+Math.sin(clock*2.5)*0.12,p.z);heroStar.material.rotation=Math.sin(clock*1.7)*0.3}
 if(p){const hs=state==='play'?Math.hypot(p.vx,p.vz):0;heroSink+=((inDrift?(hidden?-0.85:-0.4):0)-heroSink)*Math.min(1,dt*7);heroG.position.set(p.x,heroSink+(heroRigs?0:Math.abs(Math.sin(clock*10))*0.06*Math.min(1,hs)),p.z);heroG.rotation.y=p.h;
  if(state==='caught')heroG.rotation.z=Math.min(1.2,heroG.rotation.z+dt*3);
  if(heroRigs){const r=showPair(heroRigs,!(L.stealth&&sneaking()));runRig(r,hs,dt)}
  if(p.carry){const g=p.carry.g;g.position.set(p.x+Math.sin(p.h)*0.55,1.0,p.z+Math.cos(p.h)*0.55);g.rotation.y=p.h}}
 if((state==='play'||state==='modal')&&camFly>0)camFly=Math.max(0,camFly-dt/1.9);if(state==='outro'&&outroWin)camZoom=Math.min(1,camZoom+dt*0.9);
 updateCam(dt,false);
 for(const m of mice){m.g.position.set(m.x,m.rigs?0:Math.abs(Math.sin(clock*11+m.ph))*0.06,m.z);m.g.rotation.y=m.h;
  if(m.rigs){const ch=m.state==='chase',ms=state!=='play'?0:ch?SP.chase*DF.chase*(0.6+0.4*m.stam):m.state==='track'?SP.track:m.state==='patrol'?SP.patrol:m.state==='lure'&&m.t>=3?SP.track:0;runRig(showPair(m.rigs,ch),ms,dt)}
  const ch=m.state==='chase';m.cone.material.color.setHex(ch?0xff5a4a:m.state==='track'?0xffb347:0xffe27a);m.cone.material.opacity=ch?0.42:0.3;
  m.cone.scale.setScalar(metel>0?0.5:1);m.ex.visible=ch;m.qu.visible=m.state==='track'||m.state==='lost'||m.state==='lure';
  const st=m.state==='stun',tr=m.state==='tired';m.cone.visible=!st&&!tr;m.stars.visible=st;m.g.rotation.z=st?0.3:0;m.sweat.visible=tr||(ch&&m.stam<0.45);if(m.sweat.visible)m.sweat.position.y=1.5+Math.abs(Math.sin(clock*6))*0.12;m.g.scale.y=tr?1+Math.sin(clock*11)*0.05:1;if(st){m.stars.material.rotation=Math.sin(clock*5)*0.35;m.stars.position.x=Math.sin(clock*4)*0.12}}
 if(king){const k=king;k.g.position.set(k.x,0,k.z);k.g.rotation.y=k.h;k.ex.visible=k.state==='chase'||k.state==='startle'||k.state==='aim';k.stars.visible=k.state==='stun';if(k.stars.visible)k.stars.material.rotation=Math.sin(clock*5)*0.35;if(k.aim.visible){k.aim.rotation.y=k.dir-k.h;k.aim.children[0].material.opacity=0.55+Math.sin(clock*24)*0.4}
  if(k.pr){if(k.state==='fall'){showPair(k.pr,true);if(k.pr.b&&k.pr.b.mixer)k.pr.b.mixer.update(dt)}
   else{const ks=state!=='play'||k.state==='wait'||k.state==='startle'||k.state==='aim'||k.state==='stun'||(k.state==='lure'&&k.t<3)?0:k.state==='dash'?7.8:SP.king*DF.king*(L.kingSp||1)+(3-k.crowns)*0.35;runRig(showPair(k.pr,false),ks,dt)}}
  else k.body.rotation.z=k.state==='fall'?Math.min(1.4,k.body.rotation.z+dt*4):0}
 for(const b of balls){if(!b.m){b.m=mesh(new THREE.SphereGeometry(0.2,10,8),M.white,0,0,0,false);scene.add(b.m)}
  const u=Math.max(0,Math.min(1,b.t/b.dur)),tx=b.to.x,tz=b.to.z;b.m.visible=b.t<b.dur;b.m.position.set(b.sx+(tx-b.sx)*u,b.sy+Math.sin(u*Math.PI)*1.2+((b.ey!=null?b.ey:2.2)-b.sy)*u,b.sz+(tz-b.sz)*u)}
 balls=balls.filter(b=>{if(b.t>b.dur+0.1){if(b.m)scene.remove(b.m);return false}return true});
 for(const c of pops){c.t+=dt;c.m.position.y+=dt*2.2;c.m.material.opacity=Math.max(0,1-c.t/1.6);c.m.material.rotation+=dt*3}
 pops=pops.filter(c=>{if(c.t>1.6){scene.remove(c.m);return false}return true});
 for(const b of bursts){b.t+=dt;for(let i=0;i<b.n;i++){b.v[i*3+1]-=9*dt;b.pos[i*3]+=b.v[i*3]*dt;b.pos[i*3+1]=Math.max(0.03,b.pos[i*3+1]+b.v[i*3+1]*dt);b.pos[i*3+2]+=b.v[i*3+2]*dt}
  b.m.geometry.attributes.position.needsUpdate=true;b.m.material.opacity=Math.max(0,1-b.t/1.1)}
 bursts=bursts.filter(b=>{if(b.t>1.1){scene.remove(b.m);b.m.geometry.dispose();return false}return true});
 for(const s of shocks){s.t+=dt;s.m.scale.setScalar(1+s.t*9);s.m.material.opacity=Math.max(0,0.9-s.t*1.8)}
 shocks.splice(0,shocks.length,...shocks.filter(s=>{if(s.t>0.5){scene.remove(s.m);return false}return true}));
 if(houseG.visible){bulbs.forEach((b,i)=>b.visible=Math.sin(clock*2+i*1.7)>-0.6);
}
 if(yardG.visible){fireFx.flames.forEach((f,i)=>{f.scale.set(1+Math.sin(clock*13+i)*0.12,1+Math.sin(clock*9+i*2)*0.25,1+Math.cos(clock*11+i)*0.12);f.rotation.y+=dt*(i+1)});
  fireFx.light.intensity=1.3+Math.sin(clock*17)*0.15+Math.sin(clock*7.3)*0.15;const ep=fireFx.ep;
  for(let i=0;i<ep.length;i+=3){ep[i+1]+=dt*(1.2+(i%5)*0.2);ep[i]+=Math.sin(clock*3+i)*dt*0.2;if(ep[i+1]>4){ep[i+1]=1.2;ep[i]=rnd(-0.3,0.3);ep[i+2]=rnd(-0.3,0.3)}}
  fireFx.emb.geometry.attributes.position.needsUpdate=true;
  sledRing.visible=!!(p&&p.carry);sledRing.material.emissiveIntensity=1+Math.sin(clock*5)*0.6;
  for(const g of gifts)if(g.st==='lie'){g.beam.material.opacity=0.12+Math.sin(clock*3+g.x)*0.06;g.body.rotation.y+=dt*0.6}}
 for(const t of trenches)if(t.st==='empty')t.ring.material.emissiveIntensity=1+Math.sin(clock*4)*0.6;
 if(p&&state==='play'&&SET.arrows){const t=guideTarget(),d=t?Math.hypot(t[0]-p.x,t[1]-p.z):0;guide.visible=!!t&&d>2.6;
  if(guide.visible){guide.position.set(p.x,0,p.z);guide.rotation.y=Math.atan2(t[0]-p.x,t[1]-p.z);chevs.forEach((c,i)=>{c.material.opacity=0.35+0.65*Math.max(0,Math.sin(clock*3.2-i*0.9))})}}else guide.visible=false;
 for(const h of hides){const on=hidden&&inDrift===h;h.ring.material.opacity=on?0.8:0.22+Math.sin(clock*2.5+h.x)*0.08;h.ring.material.color.setHex(on?0xffffff:0x9fd0ff)}
 for(const c of cages){const busy=c.list.length>0;c.ring.visible=busy;c.prog.visible=busy;if(busy){c.ring.material.emissiveIntensity=1+Math.sin(clock*4)*0.6;if(Math.abs(c.p-c.lp)>0.01){c.lp=c.p;c.prog.geometry.dispose();c.prog.geometry=new THREE.RingGeometry(1.45,1.62,44,1,0,Math.max(0.001,c.p*Math.PI*2))}}
  if(c.open>0){c.open=Math.max(0,c.open-dt*0.25)}c.door.rotation.y=-Math.min(1,c.open*2.5)*1.7}
 if(parkG.visible){wheel.ang+=dt*0.12;wheel.rot.rotation.z=wheel.ang;wheel.cabins.forEach((c,i)=>{const a=i/12*Math.PI*2+wheel.ang;c.position.set(Math.cos(a)*wheel.R,wheel.H+Math.sin(a)*wheel.R-0.55,0);c.rotation.z=Math.sin(clock*1.3+i)*0.05});
  pkBulbs.forEach((b,i)=>b.visible=Math.sin(clock*2.2+i*0.9)>-0.5)}
 for(const t of trains)for(const c of t.cars){c.g.position.set(c.x,0,t.z);for(const w of c.g.userData.wh)w.rotation.y+=t.v*dt*4}
 for(const w of switches)if(!w.on){w.ring.scale.setScalar(1+Math.sin(clock*3)*0.06);if(Math.abs(w.p-w.lp)>0.01){w.lp=w.p;w.prog.geometry.dispose();w.prog.geometry=new THREE.RingGeometry(0.85,1.0,40,1,0,Math.max(0.001,w.p*Math.PI*2))}}
 for(const q of shards)if(!q.got){q.s.rotation.y+=dt*2;q.s.position.y=1.0+Math.sin(clock*2.5+q.ph)*0.15;q.beam.material.opacity=0.12+Math.sin(clock*3+q.ph)*0.06}
 for(const st of steams)if(st.G.visible){const a=st.pos;for(let i=0;i<a.length;i+=3){a[i+1]+=dt*(0.8+(i%7)*0.1);a[i]+=Math.sin(clock*2+i)*dt*0.15;if(a[i+1]>3.2){a[i+1]=0;a[i]=rnd(-0.5,0.5);a[i+2]=rnd(-0.5,0.5)}}st.pts.geometry.attributes.position.needsUpdate=true}
 if(squareG.visible){sqBulbs.forEach((b,i)=>b.visible=Math.sin(clock*2+i*1.3)>-0.5);if(sqStar&&sqStar.visible)sqStar.rotation.y+=dt*1.5}
 for(const m of eggMarks)if(m.s.visible){const s=0.75+Math.sin(clock*3+m.ph)*0.2;m.s.scale.set(s,s,1);m.s.material.opacity=0.65+Math.sin(clock*3+m.ph)*0.3}
 for(let i=0;i<MAXP;i++){const q=PR[i],a=q.seq<0?1:(clock-q.born)/q.life,s=q.seq<0||a>=1?0:Math.min(1,(1-a)*1.6);
  dummy.position.set(q.x,0.02,q.z);dummy.rotation.set(-Math.PI/2,0,-q.h);dummy.scale.set(s*(q.k||1),s*1.7*(q.k||1),s);dummy.updateMatrix();prMesh.setMatrixAt(i,dummy.matrix)}
 prMesh.instanceMatrix.needsUpdate=true;
 for(const s of soldiers){if(!s.g.visible)continue;let y=0;if(s.cheer>0){s.cheer-=dt;y=Math.abs(Math.sin(s.cheer*12))*0.4}
  s.yo+=(s.yT-s.yo)*Math.min(1,dt*7);s.g.position.set(s.x,y+s.yo,s.z);if(fin)s.g.rotation.y=s.h;
  if(s.pr){const r=showPair(s.pr,s.moving&&state==='play');runRig(r,s.moving?s.spd:0,dt)}else if(s.rig&&s.rig.mixer)s.rig.mixer.update(dt);
  if(s.mode==='wake'){s.t+=dt;if(!s.rig||!s.rig.act||s.t>s.rig.d/1.2+0.3)soldierLook(s,'stand')}
  if(s.st==='die'){s.t+=dt;if(s.t>1.9){s.yT=-2.4;if(s.t>2.8){if(cages.length){toJail(s);hint(tt('h.jailed'),5)}else{s.st='dead';s.g.visible=false}}}}
  if((!s.awake&&L.id==='wake')||s.st==='sleep'){s.ring.scale.setScalar(1+Math.sin(clock*3)*0.06);s.zz.position.y=2.2+Math.sin(clock*2)*0.15;
   if(Math.abs(s.p-s.lp)>0.01){s.lp=s.p;s.prog.geometry.dispose();s.prog.geometry=new THREE.RingGeometry(0.85,1.0,40,1,0,Math.max(0.001,s.p*Math.PI*2))}}}
 for(const l of lures){l.sc=Math.min(1,l.sc+dt*4);l.g.scale.setScalar(l.life<0?Math.max(0.01,1+l.life*1.6):l.sc)}
 const fs=metel>0?7:1.1,wind=metel>0?5:0.3;
 for(let i=0;i<flN;i++){flPos[i*3+1]-=dt*fs;flPos[i*3]+=dt*wind*(0.6+Math.sin(i)*0.4);if(flPos[i*3+1]<0){flPos[i*3+1]=9;flPos[i*3]=(Math.random()-0.5)*44}if(flPos[i*3]>22)flPos[i*3]-=44}
 flGeo.attributes.position.needsUpdate=true;flMat.size=metel>0?0.17:0.11;flMat.opacity=metel>0?0.8:0.5;
 if(eggT>0){eggT-=dt;if(eggT<=0)$('eggCard').classList.remove('show')}
 if(state==='play')updateHud()}
function applyLevelText(){$('hGoalL').textContent=LT('goalL');$('goal').textContent=LT('goal')}
function updateHud(){const fin=L.id==='king';
 const n=fin?(king?king.crowns:3):L.id==='yard'?delivered:L.id==='mine'?switches.filter(w=>w.on).length:L.id==='square'?shards.filter(q=>q.got).length:soldiersOn().filter(s=>s.awake).length,
  tot=L.id==='yard'?gifts.length:L.id==='square'?shards.length:3;
 $('hGoal').textContent=of(n,tot);$('goalN').textContent=fin?tt('crowns',{n}):of(n,tot);
 $('hArmy').textContent=of(aliveArmy(),armyTotal());$('snowN').textContent=snowN;$('snowBtn').classList.toggle('empty',snowN<=0);$('hEgg').textContent=eggCount(L.map);
 $('hTime').textContent=fmt(timeLeft);$('pTime').classList.toggle('warn',timeLeft<20);
 $('hMetel').textContent=metel>0?tt('now'):tt('sec',{n:Math.ceil(metelNext)});$('pMetel').classList.toggle('warn',metel>0||metelNext<4);
 $('hLure').textContent=lureN}

function resize(){const w=wrap.clientWidth,h=wrap.clientHeight,a=w/h;renderer.setSize(w,h,false);cam.aspect=a;camDist=a>1.2?31:Math.min(50,31*1.3/a);cam.updateProjectionMatrix();updateCam(0,true)}
const ro=new ResizeObserver(resize);ro.observe(wrap);

const sfx={ac:null,out:null,on:true,
 init(){if(this.ac)return;try{this.ac=new(window.AudioContext||window.webkitAudioContext)();this.out=this.ac.createGain();this.out.gain.value=0.6*SET.sv;this.out.connect(this.ac.destination)}catch(e){this.ac=null}},
 tone(f,d,type,v,f2){const ac=this.ac;if(!ac||!this.on)return;const t=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type=type||'triangle';o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(v||0.1,t);g.gain.exponentialRampToValueAtTime(0.0008,t+d);o.connect(g);g.connect(this.out);o.start(t);o.stop(t+d+0.03)},
 noise(d,v,fr){const ac=this.ac;if(!ac||!this.on)return;const n=Math.floor(ac.sampleRate*d),b=ac.createBuffer(1,n,ac.sampleRate),c=b.getChannelData(0);for(let i=0;i<n;i++)c[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=fr||1000;g.gain.value=v;s.connect(f);f.connect(g);g.connect(this.out);s.start()}};

let last=performance.now(),acc=0,musT=0,note=0;
const STEALTH=['stealth','stealth_2','stealth_3','night_bells','sneak_carol','jingle_minor'];let curSt='stealth',stIdx=-1;
const STSET={mix:STEALTH,orig:['stealth','stealth_2','stealth_3'],carols:['night_bells','sneak_carol','jingle_minor']};
const MUS={};['menu','chase','blizzard','win','lose','boss','story','pause'].concat(STEALTH).forEach(k=>{const a=new Audio('assets/audio/'+k+'.mp3');a.preload=(STEALTH.includes(k)&&k!=='stealth')||k==='pause'?'metadata':'auto';a.loop=['menu','chase','boss','story','pause'].includes(k);a.volume=0;a.addEventListener('error',()=>{a.bad=true});
 if(STEALTH.includes(k))a.addEventListener('ended',()=>{if(state==='play'&&L.stealth&&k===curSt)nextStealth(true)});MUS[k]=a});
function nextStealth(play){let av=(STSET[SET.mus]||STEALTH).filter(k=>!MUS[k].bad);if(!av.length)av=STEALTH.filter(k=>!MUS[k].bad);if(!av.length){curSt='stealth';return}stIdx=(stIdx+1)%av.length;curSt=av[stIdx];if(play)playM(curSt,mice.some(m=>m.state==='chase')?0.08:0.45)}
const ok=k=>MUS[k]&&!MUS[k].bad;
function playM(k,v){const a=MUS[k];if(!ok(k)||!sfx.on)return false;a.volume=Math.min(1,v*SET.mv);try{a.currentTime=0;const pr=a.play();if(pr)pr.catch(()=>{})}catch(e){}return true}
function stopAll(){for(const k in MUS)MUS[k].pause()}
function fade(k,to,dt){const a=MUS[k];if(!ok(k))return;to*=SET.mv;a.volume=Math.max(0,Math.min(1,a.volume+(to-a.volume)*Math.min(1,dt*3)))}
function startMenuMusic(){if(state==='menu'&&MUS.menu.paused){playM('menu',0.5);setTimeout(menuMusicCheck,300)}}
function menuMusicCheck(){const h=$('musicHint');if(state!=='menu'||!sfx.on||!ok('menu')){h.hidden=true;return}const a=MUS.menu;if(!a.paused){h.hidden=true;return}
 a.volume=0.5*SET.mv;try{const pr=a.play();if(pr&&pr.then)pr.then(()=>{h.hidden=true}).catch(()=>{h.hidden=false});else h.hidden=a.paused}catch(e){h.hidden=false}}
addEventListener('pointerdown',startMenuMusic);addEventListener('keydown',startMenuMusic);
const tune=[440,0,523,0,494,440,0,392,440,0,330,0,392,349,330,0];
function frame(now){requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(state==='play'){acc+=dt;while(acc>=1/60&&state==='play'){update(1/60);acc-=1/60}
  if(L.stealth){const chasing=mice.some(m=>m.state==='chase');fade(curSt,chasing?0.08:0.45,dt);fade('chase',chasing?0.55:0,dt)}
  if(!ok(L.stealth?curSt:L.music)){musT-=dt;if(musT<=0){const f=tune[note++%tune.length];if(f){sfx.tone(f,0.6,'sine',0.04);if(note%4===1)sfx.tone(f/2,1.2,'triangle',0.035)}musT=0.42}}}
 else{clock+=dt;if(state==='caught'){caughtT-=dt;if(caughtT<=0)finish(false,caughtWhy)}}
 const sv=state==='menu'||state==='intro'||state==='credits';if(sv!==snowVis||(sv&&snowAt!==state)){snowVis=sv;$('snowfx').classList.toggle('off',!sv);if(sv)snowUnder(state)}
 const cover=state==='menu'||state==='load'||state==='intro'||state==='credits'||state==='end';if(cover!==uiOff){uiOff=cover;wrap.classList.toggle('uiOff',cover)}
 if(state!==gState){gState=state;$('gBack').hidden=state!=='load';$('gSnd').hidden=!(state==='load'||state==='intro'||state==='end'||state==='credits')}
 if(cover)return;if(state==='pause'){pauseFr=(pauseFr+1)%20;if(pauseFr)return}
 draw(dt);renderer.render(scene,cam)}
let uiOff=false,pauseFr=0,gState='';
let snowVis=true,snowAt='';
/* снег рисуется под интерфейсом экрана, а не поверх кнопок и текста */
function snowUnder(st){const sf=$('snowfx'),ov=$(st==='menu'?'ovStart':st==='intro'?'ovIntro':'ovCredits'),ref=ov.querySelector(st==='menu'?'.mTop':st==='intro'?'.grain':'.crView');if(ref&&sf.nextSibling!==ref)ov.insertBefore(sf,ref);sf.style.zIndex='0';snowAt=st}

/* ---------- меню, история, загрузочный экран, пауза ---------- */
const ICONS={walk:'<path d="M14 30c3-8 9-8 12 0M10 16a4 4 0 1 0 0.1 0M30 12a4 4 0 1 0 0.1 0"/>',prints:'<ellipse cx="13" cy="28" rx="4" ry="6"/><ellipse cx="25" cy="18" rx="4" ry="6"/><ellipse cx="13" cy="9" rx="3" ry="4.5"/>',
 ice:'<path d="M20 4v32M6 12l28 16M34 12L6 28"/><circle cx="20" cy="20" r="5"/>',eye:'<path d="M4 20c6-10 26-10 32 0c-6 10-26 10-32 0z"/><circle cx="20" cy="20" r="5"/>',
 gift:'<rect x="7" y="16" width="26" height="18" rx="2"/><path d="M5 11h30v5H5zM20 11v23M20 11c-4-7-11-5-8 0M20 11c4-7 11-5 8 0"/>',
 trench:'<path d="M4 28c4-8 28-8 32 0"/><path d="M10 27c3-4 17-4 20 0"/><path d="M26 22V8l7 3-7 3"/>',
 lamp:'<path d="M20 36V14M12 8h16v7H12zM10 21l-5 6M30 21l5 6M20 22v6"/>',cart:'<path d="M6 14h28l-4 14H10z"/><circle cx="13" cy="32" r="3"/><circle cx="27" cy="32" r="3"/><path d="M3 36h34"/>',
 star:'<path d="M20 4l4.5 10 10.5 1-8 7 2.5 11-9.5-6-9.5 6 2.5-11-8-7 10.5-1z"/>',
 snow:'<circle cx="12.5" cy="27.5" r="7"/><circle cx="27.5" cy="27.5" r="7"/><circle cx="20" cy="14.5" r="7"/><path d="M16.8 12.4c.9-1.5 2.3-2.3 4-2.4M9.3 25.4c.9-1.5 2.3-2.3 4-2.4M24.3 25.4c.9-1.5 2.3-2.3 4-2.4"/>',cage:'<path d="M8 13h24v22H8zM8 13c0-5 5-8.5 12-8.5S32 8 32 13"/><path d="M14 13v22M20 13v22M26 13v22"/>'};
const howHTML=i=>tt('tips.'+LEVELS[i].id).map((c,k)=>'<li><svg viewBox="0 0 40 40" aria-hidden="true">'+ICONS[HOW_IC[i][k]]+'</svg><b>'+c[0]+'</b><span>'+c[1]+'</span></li>').join('');
function setHeroBg(n){$('sBg').style.backgroundImage='url(assets/bg/'+n+'.webp)';const v=$('sVid');v.classList.remove('on');
 v.onloadeddata=()=>{v.classList.add('on');try{const pr=v.play();if(pr)pr.catch(()=>{})}catch(e){}};v.onerror=()=>v.classList.remove('on');
 if(n!=='start'&&n!=='boss'){v.removeAttribute('src');v.load();return}v.src='assets/bg/'+n+'.mp4'}
function renderTickets(){$('tickets').innerHTML=LEVELS.map((d,i)=>{const r=getRecord(d.id);
 return '<button class="ticket'+(i===LV?' on':'')+'" data-l="'+i+'" type="button" title="'+LTi(i,'title')+'" aria-pressed="'+(i===LV)+'"><span class="tn">'+(i+1)+'</span><span class="tt"><b>'+LTi(i,'title')+'</b><em>'+
  (r.t?'★'.repeat(r.s||0)+'☆'.repeat(3-(r.s||0))+'  '+tt('rec',{t:fmt(r.t)}):tt('notPassed'))+'</em></span></button>'}).join('');$('sdK').textContent=LTi(LV,'chap')+'. '+LTi(LV,'title');$('sdT').textContent=LTi(LV,'menu')}
let drawerTab=null;
let howTab='basics';
const SOC=[['https://instagram.com/kanapiya.kz','Instagram @kanapiya.kz','<rect x="4" y="4" width="16" height="16" rx="4.5"/><circle cx="12" cy="12" r="3.8"/><circle cx="16.9" cy="7.1" r=".7"/>'],
 ['https://t.me/muhamed_kanapiya','Telegram @muhamed_kanapiya','<path d="M21 4 3 11.4l6.4 2.3L18 7.6l-6.4 7.3.3 5.1 3.3-3.7 4.2 3.2z"/>']];
const HOW_BASE=['prints','eye','ice','walk','snow','star'];
function setHTML(){const seg=(k,opts)=>'<div class="seg" role="group">'+opts.map(v=>'<button type="button" data-set="'+k+'" data-v="'+v+'" class="'+(SET[k]===v?'on':'')+'" aria-pressed="'+(SET[k]===v)+'">'+tt('set.'+v)+'</button>').join('')+'</div>';
 const all=secretsAll(),rng=k=>'<label class="rangeRow"><span>'+tt('set.'+k)+'</span><input type="range" min="0" max="1" step="0.05" data-set="'+k+'" value="'+SET[k]+'"><b>'+Math.round(SET[k]*100)+'</b></label>';
 return '<div class="set"><h4>'+tt('set.diff')+'</h4>'+seg('diff',['easy','normal','hard'])+'<p class="setNote">'+tt('set.d'+SET.diff[0].toUpperCase()+SET.diff.slice(1))+' '+tt('set.applyNext')+'</p>'+
  '<h4>'+tt('set.mus')+'</h4>'+seg('mus',['orig','mix','carols'])+'<p class="setNote">'+tt('set.musNote')+'</p><h4>'+tt('set.listen')+'</h4>'+trkHTML()+'<h4>'+tt('set.vol')+'</h4>'+rng('mv')+rng('sv')+
  '<h4>'+tt('set.hints')+'</h4><label class="tog"><input type="checkbox" data-set="arrows"'+(SET.arrows?' checked':'')+'>'+tt('set.arrows')+'</label>'+
  '<label class="tog"><input type="checkbox" data-set="star"'+(SET.star&&all?' checked':'')+(all?'':' disabled')+'>'+tt('set.star')+'</label>'+(all?'':'<p class="setNote">'+tt('set.starLock')+'</p>')+
  '<h4>'+tt('set.gfx')+'</h4>'+seg('gfx',['auto','high','low'])+'<p class="setNote">'+tt('set.gfxNote')+'</p><button class="btn setReset" type="button" id="setReload">'+tt('set.reload')+'</button></div>'}
/* плеер в настройках: можно послушать любой трек игры */
const TRK=[['menu',1],['story',1],['stealth',1],['stealth_2',1],['stealth_3',1],['chase',1],['blizzard',1],['boss',1],['win',1],['lose',1],['pause',0],['night_bells',0],['sneak_carol',0],['jingle_minor',0]];
const PRV=new Audio();PRV.preload='none';let prvK=null,menuHeld=false;
const mmss=t=>isFinite(t)?Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0'):'0:00';
function trkHTML(){return '<div class="trkList">'+TRK.filter(q=>MUS[q[0]]).map(([k,g])=>{const on=prvK===k&&!PRV.paused;
 return '<button type="button" class="trk'+(on?' on':'')+'" data-trk="'+k+'" aria-pressed="'+on+'"><span class="trkI" aria-hidden="true"><svg viewBox="0 0 24 24"><path class="pl" d="M8 5.5v13l10.5-6.5z"/><path class="st" d="M7 6h3.6v12H7zM13.4 6H17v12h-3.6z"/></svg></span>'+
  '<span class="trkN">'+tt('trk.'+k)+'</span><span class="trkT">'+(on?mmss(PRV.currentTime)+' / '+mmss(PRV.duration):'')+'</span><span class="trkG'+(g?' gem':'')+'">'+tt(g?'set.tagG':'set.tagS')+'</span><i class="trkP"><i style="width:'+(on&&PRV.duration?PRV.currentTime/PRV.duration*100:0)+'%"></i></i></button>'}).join('')+'</div>'}
function trkPaint(){document.querySelectorAll('.trk').forEach(b=>{const on=b.dataset.trk===prvK&&!PRV.paused;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);
 b.querySelector('.trkT').textContent=on?mmss(PRV.currentTime)+' / '+mmss(PRV.duration):'';b.querySelector('.trkP i').style.width=(on&&PRV.duration?PRV.currentTime/PRV.duration*100:0)+'%'})}
function playTrk(k){sfx.init();if(prvK===k&&!PRV.paused){stopTrk();return}
 if(!MUS.menu.paused){MUS.menu.pause();menuHeld=true}prvK=k;PRV.src='assets/audio/'+k+'.mp3';PRV.volume=Math.min(1,0.7*Math.max(0.2,SET.mv));
 const pr=PRV.play();if(pr&&pr.catch)pr.catch(()=>{});trkPaint()}
function stopTrk(){PRV.pause();prvK=null;trkPaint();if(menuHeld){menuHeld=false;if(state==='menu'&&sfx.on&&ok('menu')){MUS.menu.volume=0.5*SET.mv;const pr=MUS.menu.play();if(pr&&pr.catch)pr.catch(()=>{})}}}
PRV.addEventListener('timeupdate',trkPaint);PRV.addEventListener('ended',stopTrk);PRV.addEventListener('error',()=>{if(prvK)stopTrk()});
new MutationObserver(()=>{if($('drawer').hidden&&prvK)stopTrk()}).observe($('drawer'),{attributes:true,attributeFilter:['hidden']});
function drawer(tab){drawerTab=tab;const P=$('drawerBody');$('drawerTitle').textContent=tab==='records'?tt('recTitle'):tt(tab);
 if(tab==='how'){const tabs=[['basics',tt('basicsTab')]].concat(LEVELS.map((d,i)=>[String(i),tt('node.'+d.id)]));
  let h='<div class="tabs" role="tablist">'+tabs.map(t=>'<button type="button" role="tab" data-how="'+t[0]+'" class="'+(howTab===t[0]?'on':'')+'" aria-selected="'+(howTab===t[0])+'">'+t[1]+'</button>').join('')+'</div>';
  if(howTab==='basics'){const hd=tt('ctlHead');h+='<table class="ctlTable"><thead><tr><th>'+hd[0]+'</th><th>'+hd[1]+'</th><th>'+hd[2]+'</th></tr></thead><tbody>'+tt('ctl').map(r=>'<tr><td>'+r[0]+'</td><td>'+r[1]+'</td><td>'+r[2]+'</td></tr>').join('')+'</tbody></table>'+
   '<ul class="howList mini">'+tt('basics').map((c,k)=>'<li><svg viewBox="0 0 40 40" aria-hidden="true">'+ICONS[HOW_BASE[k]]+'</svg><b>'+c[0]+'</b><span>'+c[1]+'</span></li>').join('')+'</ul>'}
  else{const i=+howTab;h+='<p class="howIntro"><b>'+LTi(i,'chap')+'. '+LTi(i,'title')+'</b><br>'+LTi(i,'menu')+'</p><ul class="howList mini">'+howHTML(i)+'</ul>'}
  P.innerHTML=h}
 else if(tab==='records'){const n=SECRETS.filter(q=>secFound[q[0]]).length;P.innerHTML='<table class="rec"><thead><tr><th>'+tt('thLevel')+'</th><th>'+tt('thStars')+'</th><th>'+tt('thBest')+'</th></tr></thead><tbody>'+LEVELS.map((d,i)=>{const r=getRecord(d.id);return '<tr><td>'+LTi(i,'title')+'</td><td class="st">'+(r.s?'★'.repeat(r.s)+'☆'.repeat(3-r.s):'—')+'</td><td>'+(r.t?fmt(r.t):'—')+'</td></tr>'}).join('')+'</tbody></table>'+
  '<h4>'+tt('scrt.title')+': '+of(n,SECRETS.length)+'</h4><div class="secGrid">'+SECRETS.map(q=>'<span class="'+(secFound[q[0]]?'got':'')+'">'+SEC_IC[q[1]]+'</span>').join('')+'</div><p class="note">'+tt('scrt.hint')+'</p>'+
  '<h4>'+tt('finds')+': '+eggCount()+'</h4><ul class="eggList">'+EGGS.map(e=>{const et=tt('egg.'+e.id);return eggFound[e.id]?'<li class="got"><b>'+et[0]+'</b><span>'+et[1]+'</span></li>':'<li><b>'+tt('notFound')+'</b><span>'+tt('where.'+e.map)+'</span></li>'}).join('')+'</ul><p class="note">'+tt('note')+'</p>'}
 else if(tab==='settings')P.innerHTML=setHTML();
 else P.innerHTML=tt('aboutText').map(q=>'<p class="about">'+q.replace('{n}',EGGS.length)+'</p>').join('')+'<h4>'+tt('author')+'</h4><p class="about">'+tt('authorText')+'</p><div class="soc">'+
  SOC.map(q=>'<a href="'+q[0]+'" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true">'+q[2]+'</svg>'+q[1]+'</a>').join('')+'</div>';
 const dr=$('drawer');dr.hidden=false;dr.style.top=innerWidth>900?Math.round(document.querySelector('.mRight').getBoundingClientRect().bottom+10)+'px':'';if(tab==='how'||tab==='records'||tab==='about')placeSecrets(tab)}
function applySet(k){if(k==='diff')DF=DIFF[SET.diff]||DIFF.normal;if(k==='mv'){for(const n in MUS)if(!MUS[n].paused)MUS[n].volume=Math.min(1,(n==='menu'?0.5:0.45)*SET.mv);PRV.volume=Math.min(1,0.7*Math.max(0.2,SET.mv))}
 if(k==='sv'&&sfx.out)sfx.out.gain.value=0.6*SET.sv;if(k==='star')heroStar.visible=SET.star&&secretsAll()}
/* секретики: орешки, звёздочки и конфеты прячутся по экранам интерфейса */
const SECRETS=[['nut1','nut','menu'],['star1','star','menu'],['candy1','candy','menu'],['nut2','nut','load'],['candy2','candy','load'],['star2','star','pause'],
 ['nut3','nut','end'],['candy3','candy','end'],['star3','star','how'],['nut4','nut','records'],['candy4','candy','about'],['star4','star','credits']];
const SEC_IC={nut:'<svg viewBox="0 0 24 24"><path d="M12 2.5c4.3 0 7.3 3.8 7.3 9S16.3 21.5 12 21.5 4.7 16.7 4.7 11.5 7.7 2.5 12 2.5z" fill="#c07b3a" stroke="#6e3f17" stroke-width="1.2"/><path d="M12 3.5v17M8.6 6.5c1.6 2.8 1.6 8.2 0 11M15.4 6.5c-1.6 2.8-1.6 8.2 0 11" fill="none" stroke="#6e3f17" stroke-width="1.1"/></svg>',
 star:'<svg viewBox="0 0 24 24"><path d="M12 2.2l2.8 6.1 6.6.7-5 4.5 1.4 6.6L12 16.8 6.2 20.1l1.4-6.6-5-4.5 6.6-.7z" fill="#ffd36b" stroke="#a8741a" stroke-width="1.1" stroke-linejoin="round"/></svg>',
 candy:'<svg viewBox="0 0 24 24"><path d="M9 21.5V8.5a4.2 4.2 0 0 1 8.4 0v1.6" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/><path d="M9 21.5V8.5a4.2 4.2 0 0 1 8.4 0v1.6" fill="none" stroke="#d8343a" stroke-width="3.6" stroke-dasharray="2.6 2.6"/></svg>'};
let secFound={};try{secFound=JSON.parse(localStorage.getItem('st_sec'))||{}}catch(e){}
const secretsAll=()=>SECRETS.every(q=>secFound[q[0]]);
function placeSecrets(scr){document.querySelectorAll('.secret[data-scr="'+scr+'"]').forEach(e=>e.remove());
 const drw=scr==='how'||scr==='records'||scr==='about',host=drw?$('drawerBody'):$({menu:'ovStart',load:'ovLoad',pause:'ovPause',end:'ovEnd',credits:'crEndBox'}[scr]);if(!host)return;
 const cand=SECRETS.filter(q=>q[2]===scr&&!secFound[q[0]]);if(!cand.length||Math.random()>0.65)return;
 for(const q of [pick(cand)]){const b=document.createElement('button');b.type='button';b.className='secret';b.dataset.s=q[0];b.dataset.scr=scr;b.setAttribute('aria-label',tt('scrt.'+q[1]));b.innerHTML=SEC_IC[q[1]];
  if(!drw){const side=Math.random()<0.5;b.style.left=(side?rnd(2,13):rnd(85,95))+'%';b.style.top=rnd(scr==='menu'?40:18,84)+'%'}b.style.animationDelay=(-Math.random()*3)+'s';host.appendChild(b)}}
let toastT=0;function toast(t){const el=$('toast');el.textContent=t;el.classList.add('show');clearTimeout(toastT);toastT=setTimeout(()=>el.classList.remove('show'),3400)}
function collectSecret(b){const id=b.dataset.s,q=SECRETS.find(x=>x[0]===id);if(!q||secFound[id])return;secFound[id]=1;try{localStorage.setItem('st_sec',JSON.stringify(secFound))}catch(e){}
 b.classList.add('got');setTimeout(()=>b.remove(),650);sfx.init();[988,1319,1568].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.16,'sine',0.08),i*70));
 const n=SECRETS.filter(x=>secFound[x[0]]).length;if(n===SECRETS.length){SET.star=true;saveSet();heroStar.visible=true}toast(n===SECRETS.length?tt('scrt.all'):tt('scrt.found',{name:tt('scrt.'+q[1]),n,m:SECRETS.length}));
 if(drawerTab==='records'&&!$('drawer').hidden)setTimeout(()=>drawer('records'),700)}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('.secret');if(b){e.stopPropagation();e.preventDefault();collectSecret(b)}},true);
$('drawerBody').addEventListener('click',e=>{const h=e.target.closest('[data-how]');if(h){howTab=h.dataset.how;drawer('how');return}
 const tk=e.target.closest('[data-trk]');if(tk){playTrk(tk.dataset.trk);return}
 const b=e.target.closest('button[data-set]');if(b){SET[b.dataset.set]=b.dataset.v;saveSet();applySet(b.dataset.set);drawer('settings');return}if(e.target.id==='setReload')location.reload()});
$('drawerBody').addEventListener('input',e=>{const t=e.target;if(t.type==='range'&&t.dataset.set){SET[t.dataset.set]=+t.value;t.nextElementSibling.textContent=Math.round(t.value*100);saveSet();applySet(t.dataset.set)}});
$('drawerBody').addEventListener('change',e=>{const t=e.target;if(t.type==='checkbox'&&t.dataset.set){SET[t.dataset.set]=t.checked;saveSet();applySet(t.dataset.set)}});
function selectLevel(i){LV=i;setHeroBg(LEVELS[i].bg);renderTickets();if(!$('playBtn').disabled)$('playLbl').textContent=tt(LEVELS[i].id==='king'?'fight':'play')}
function showMenu(i){['ovEnd','ovLoad','ovPause','ovIntro'].forEach(k=>$(k).hidden=true);$('drawer').hidden=true;$('ovStart').hidden=false;selectLevel(i);LV=i;L=LEVELS[i];setMap(L.map);state='menu';
 $('hint').classList.remove('show');$('eggCard').classList.remove('show');$('ovModal').hidden=true;stopAll();playM('menu',0.5);placeSecrets('menu');setTimeout(menuMusicCheck,400)}
let loadTok=0;
/* карта пути: фигурка Щелкунчика идёт к следующей главе, в конце ждёт Мышиный король */
const NODES=[[90,128],[300,72],[510,130],[720,74],[915,112]],HERO_FACE=[1530,520,210],KING_FACE=[1215,480,185];
const NODE_IC={wake:'<path d="M-11 3 0-8 11 3M-8 1v10h16V1M-2 11V5h4v6"/>',yard:'<path d="M0-12 8 0H3l7 9H-10l7-9h-5z"/>',mine:'<path d="M-7 11-4-9h8l3 20M-5-2h10M-6 5h12"/><circle cx="0" cy="-9" r="3.5"/>',square:'<path d="M0-11 3.2-3.5 11-3.2 5 1.8 7 9.5 0 5.2-7 9.5-5 1.8-11-3.2-3.2-3.5z"/>'};
const segPath=(a,b)=>{const mx=(a[0]+b[0])/2;return 'M'+a[0]+' '+a[1]+' C'+mx+' '+a[1]+' '+mx+' '+b[1]+' '+b[0]+' '+b[1]};
function portrait(img,W,H,f,r,cp){const k=r/f[2];return '<image href="assets/bg/'+img+'.webp" x="'+(-f[0]*k).toFixed(1)+'" y="'+(-f[1]*k).toFixed(1)+'" width="'+(W*k).toFixed(1)+'" height="'+(H*k).toFixed(1)+'" clip-path="url(#'+cp+')" preserveAspectRatio="none"/>'}
function roadSVG(cur){const from=NODES[Math.max(0,cur-1)];let s='<svg viewBox="0 0 1000 200" class="road" role="img" aria-label="'+tt('road')+'"><defs><clipPath id="cpN"><circle r="27"/></clipPath><clipPath id="cpK"><circle r="38"/></clipPath>'+
 '<linearGradient id="hg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#040916" stop-opacity=".6"/><stop offset="1" stop-color="#040916" stop-opacity="0"/></linearGradient><radialGradient id="kg"><stop offset="0" stop-color="#9b5cff" stop-opacity=".75"/><stop offset="1" stop-color="#9b5cff" stop-opacity="0"/></radialGradient></defs>'+
 '<path class="hills" fill="url(#hg)" d="M0 200 L60 156 L120 174 L200 122 L290 178 L380 152 L470 182 L560 142 L650 176 L760 130 L850 172 L930 150 L1000 170 L1000 200Z"/>';
 for(let i=0;i<4;i++)s+='<path class="seg'+(i<cur-1?' done':'')+'" id="seg'+i+'" d="'+segPath(NODES[i],NODES[i+1])+'"/>';
 NODES.forEach((n,i)=>{const id=LEVELS[i].id,last=i===4;s+='<g class="node'+(i<cur?' done':i===cur?' cur':'')+(last?' king':'')+'" id="node'+i+'" transform="translate('+n[0]+' '+n[1]+')">';
  if(last)s+='<circle r="62" fill="url(#kg)"/><circle r="40" class="disc"/>'+portrait('boss',1920,869,KING_FACE,38,'cpK');
  else s+='<circle r="27" class="disc"/>'+(i<cur?'<path class="ic" d="M-9 0-2 7 10-7"/>':'<g class="ic">'+NODE_IC[id]+'</g>');
  s+='<text y="'+(last?64:50)+'">'+tt('node.'+id)+'</text></g>'});
 return s+'<g id="rPrints"></g><g id="token" transform="translate('+from[0]+' '+from[1]+')"><g class="tokIn"><circle r="30" class="tokRing"/>'+portrait('start',1920,1072,HERO_FACE,26,'cpN')+'</g></g></svg>'}
let roadRaf=0;
function animateRoad(cur){cancelAnimationFrame(roadRaf);const tok=document.getElementById('token'),pr=document.getElementById('rPrints');if(!tok)return;
 const end=NODES[cur].slice();if(cur===4)end[0]-=58;
 if(cur===0||RM){tok.setAttribute('transform','translate('+end[0]+' '+end[1]+')');document.getElementById('node'+cur).classList.add('arrived');return}
 const path=document.getElementById('seg'+(cur-1)),len=path.getTotalLength(),t0=performance.now(),D=1900;let nextPrint=0,side=1;
 const step=now=>{const u=Math.min(1,(now-t0)/D),e=u<0.5?2*u*u:1-Math.pow(-2*u+2,2)/2,pt=path.getPointAtLength(len*e),q=path.getPointAtLength(Math.min(len,len*e+1));
  let x=pt.x,y=pt.y;if(cur===4){x-=58*e}const hop=Math.abs(Math.sin(u*Math.PI*7))*6*(1-u);tok.setAttribute('transform','translate('+x.toFixed(1)+' '+(y-hop).toFixed(1)+')');
  if(e>=nextPrint&&u<1){nextPrint+=0.055;side=-side;const a=Math.atan2(q.y-pt.y,q.x-pt.x),ox=-Math.sin(a)*6*side,oy=Math.cos(a)*6*side;
   pr.insertAdjacentHTML('beforeend','<ellipse cx="'+(x+ox).toFixed(1)+'" cy="'+(y+oy).toFixed(1)+'" rx="4.5" ry="2.6" transform="rotate('+(a*57.3).toFixed(0)+' '+(x+ox).toFixed(1)+' '+(y+oy).toFixed(1)+')"/>')}
  if(u<1)roadRaf=requestAnimationFrame(step);else{path.classList.add('done');document.getElementById('node'+cur).classList.add('arrived');sfx.tone(784,0.18,'triangle',0.08)}};
 roadRaf=requestAnimationFrame(step)}
function fillLoader(){$('lBg').style.backgroundImage='url(assets/bg/'+L.bg+'.webp)';$('lChap').textContent=LT('chap');$('lTitle').textContent=LT('title');$('lStory').textContent=LT('intro');$('lTips').innerHTML=howHTML(LV);$('lRoad').innerHTML=roadSVG(LV)}
function showLoader(i){const tok=++loadTok;LV=i;L=LEVELS[i];state='load';stopAll();['ovStart','ovEnd','ovPause','ovIntro','ovModal'].forEach(k=>$(k).hidden=true);placeSecrets('load');
 fillLoader();setTimeout(()=>animateRoad(LV),350);$('lSteps').classList.remove('walk');const go=$('lGo'),steps=[...document.querySelectorAll('#lSteps i')];steps.forEach(s=>s.classList.remove('on'));go.disabled=true;go.textContent=tt('prep');$('lHint').hidden=true;$('ovLoad').hidden=false;
 playM('story',0.35);let k=0;
 const tick=()=>{if(tok!==loadTok||state!=='load')return;if(k<steps.length){steps[k++].classList.add('on');setTimeout(tick,150)}else{go.disabled=false;go.textContent=tt('start');$('lHint').hidden=false;$('lSteps').classList.add('walk');go.focus()}};
 setTimeout(()=>{if(tok!==loadTok)return;reset();try{renderer.compile(scene,cam)}catch(e){}tick()},60)}
function backFromLoader(){if(state!=='load')return;loadTok++;showMenu(LV)}
function beginFromLoader(){if(state!=='load'||$('lGo').disabled)return;state='wipe';$('lGo').disabled=true;wipeTo(()=>{$('ovLoad').hidden=true;startLevel(LV,true,true)})}

/* вступление как в кино: леттербокс, смена кадров с медленным наездом, фразы проявляются по словам и уходят вверх */
const SHOTS=[{img:'window',o:'50% 62%',s0:1.2,s1:1.02,big:1},{img:'window',o:'50% 24%',s0:1.0,s1:1.3},{img:'start',o:'34% 64%',s0:1.28,s1:1.06},{img:'boss',o:'62% 40%',s0:1.04,s1:1.34},
 {img:'start',o:'80% 42%',s0:1.12,s1:1.55},{img:'yard',o:'50% 58%',s0:1.1,s1:1.0},{img:'start',o:'50% 50%',s0:1.16,s1:1.04,title:1}];
let introBack=false,introTimers=[];
function introT(f,ms){introTimers.push(setTimeout(()=>{if(state==='intro')f()},ms))}
function showIntro(back){introBack=!!back;state='intro';stopAll();playM('story',0.55);['ovStart','ovEnd','ovPause','ovLoad'].forEach(k=>$(k).hidden=true);
 const ov=$('ovIntro'),lines=tt('intro');ov.hidden=false;ov.classList.remove('go');$('shotA').className='shot';$('shotB').className='shot';$('cap').className='cap';$('cap').innerHTML='';
 requestAnimationFrame(()=>ov.classList.add('go'));let k=0,layer=0;
 const next=()=>{if(k>=SHOTS.length){endIntro();return}const sh=SHOTS[k],el=$(layer?'shotB':'shotA'),other=$(layer?'shotA':'shotB');layer^=1;
  const text=sh.title?'':lines[k]||'',dur=sh.title?6200:sh.big?6200:Math.min(9200,Math.max(5600,2800+text.length*48));
  el.style.backgroundImage='url(assets/bg/'+sh.img+'.webp)';el.style.setProperty('--o',sh.o);el.style.setProperty('--s0',sh.s0);el.style.setProperty('--s1',sh.s1);el.style.setProperty('--d',((dur+1800)/1000)+'s');
  el.classList.remove('on');void el.offsetWidth;el.classList.add('on');other.classList.remove('on');
  const cap=$('cap');cap.className='cap'+(sh.big?' big':'')+(sh.title?' title':'');
  cap.innerHTML=sh.title?'<span class="w logoT">'+tt('title')+'</span><span class="w subT">'+tt('sub')+'</span>':text.split(' ').map((w,i)=>'<span class="w" style="transition-delay:'+(i*55)+'ms">'+w+'</span>').join(' ');
  introT(()=>cap.classList.add('in'),RM?0:650);if(!sh.title)introT(()=>{cap.classList.remove('in');cap.classList.add('out')},dur-1300);introT(next,dur);k++};
 introT(next,RM?0:700)}
function endIntro(){if(state!=='intro')return;introTimers.forEach(clearTimeout);introTimers=[];try{localStorage.setItem('st_intro','1')}catch(e){}state='wipe';
 wipeTo(()=>{$('ovIntro').hidden=true;$('ovIntro').classList.remove('go');if(introBack)showMenu(0);else showLoader(0)})}
$('ovIntro').addEventListener('click',endIntro);

$('tickets').addEventListener('click',e=>{const b=e.target.closest('.ticket');if(!b)return;selectLevel(+b.dataset.l);L=LEVELS[LV];setMap(L.map)});
document.querySelector('.mLinks').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(!b)return;if(b.dataset.t==='story'){wipeTo(()=>showIntro(true));return}drawer(b.dataset.t)});
document.querySelector('.langs').addEventListener('click',e=>{const b=e.target.closest('button[data-lang]');if(b)setLang(b.dataset.lang)});
$('drawerX').addEventListener('click',()=>{$('drawer').hidden=true;drawerTab=null});
$('playBtn').disabled=true;$('playLbl').textContent=tt('loading');selectLevel(0);
loadModels(()=>{applyModels();reset();state='menu';$('playBtn').disabled=false;selectLevel(LV)});
let seenIntro=false;try{seenIntro=!!localStorage.getItem('st_intro')}catch(e){}
$('playBtn').addEventListener('click',()=>{sfx.init();try{sfx.ac&&sfx.ac.resume()}catch(e){}state='wipe';
 if(LV===0&&!seenIntro){seenIntro=true;wipeTo(()=>showIntro(false))}else wipeTo(()=>showLoader(LV))});
$('lGo').addEventListener('click',beginFromLoader);$('musicHint').addEventListener('click',e=>{e.stopPropagation();sfx.init();try{sfx.ac&&sfx.ac.resume()}catch(err){}if(!sfx.on)toggleSound();playM('menu',0.5);setTimeout(menuMusicCheck,300)});$('mdGo').addEventListener('click',closeModal);$('crSkip').addEventListener('click',crFinish);$('crMenu').addEventListener('click',crExit);
$('againBtn').addEventListener('click',()=>{if(state!=='end')return;state='wipe';
 if(!endWin)wipeTo(()=>{$('ovEnd').hidden=true;startLevel(LV,false,true)});else if(nextLv<0)wipeTo(()=>showMenu(0));else wipeTo(()=>showLoader(nextLv))});
$('endMenuBtn').addEventListener('click',()=>{if(state!=='end')return;state='wipe';wipeTo(()=>showMenu(LV))});
$('menuBtn').addEventListener('click',pause);
$('lureBtn').addEventListener('click',placeLure);
$('sneakBtn').addEventListener('click',()=>{sneakT=!sneakT;$('sneakBtn').classList.toggle('on',sneakT);$('sneakBtn').setAttribute('aria-pressed',sneakT)});
function pause(){if(state!=='play')return;state='pause';keys={};endDrag();for(const k in MUS)if(k!=='pause'&&!MUS[k].paused){MUS[k].pause();MUS[k].wasOn=true}playM('pause',0.4);placeSecrets('pause');$('ovPause').hidden=false;$('resumeBtn').focus()}
function resume(){if(state!=='pause')return;$('ovPause').hidden=true;state='play';last=performance.now();MUS.pause.pause();for(const k in MUS)if(MUS[k].wasOn){MUS[k].wasOn=false;if(sfx.on){const pr=MUS[k].play();if(pr)pr.catch(()=>{})}}cv.focus()}
$('resumeBtn').addEventListener('click',resume);$('restartBtn').addEventListener('click',()=>{$('ovPause').hidden=true;MUS.pause.pause();startLevel(LV)});$('toMenuBtn').addEventListener('click',()=>{state='wipe';wipeTo(()=>showMenu(LV))});
function soundLabels(){const s='<svg aria-hidden="true"><use href="#i-'+(sfx.on?'snd':'mute')+'"/></svg><span>'+tt(sfx.on?'soundOn':'soundOff')+'</span>';$('muteBtn').innerHTML=s;$('menuSound').innerHTML=s;$('gSnd').innerHTML=s;$('gSnd').classList.toggle('off',!sfx.on);$('gSnd').setAttribute('aria-pressed',!sfx.on);const ps=$('pauseSound');ps.innerHTML='<span class="pIc"><svg aria-hidden="true"><use href="#i-'+(sfx.on?'snd':'mute')+'"/></svg></span><b>'+tt(sfx.on?'soundOn':'soundOff')+'</b><kbd>M</kbd>';ps.classList.toggle('off',!sfx.on);$('muteBtn').setAttribute('aria-pressed',!sfx.on);$('menuSound').classList.toggle('off',!sfx.on)}
function toggleSound(){sfx.on=!sfx.on;soundLabels();if(!sfx.on)stopAll();else if(state==='play'){playM(L.stealth?curSt:L.music,0.45);if(L.stealth)playM('chase',0)}else if(state==='credits')playM('win',0.6);else if(state==='end')playM(nextLv===LV?'lose':'win',0.6);else if(state==='pause')playM('pause',0.4);else if(state==='menu')playM('menu',0.5);else if(state==='load'||state==='intro')playM('story',0.35)}
$('muteBtn').addEventListener('click',toggleSound);$('menuSound').addEventListener('click',toggleSound);$('pauseSound').addEventListener('click',toggleSound);$('gSnd').addEventListener('click',toggleSound);$('gBack').addEventListener('click',backFromLoader);$('snowBtn').addEventListener('click',()=>throwSnow());
addEventListener('langchange',()=>{soundLabels();renderTickets();if(!$('playBtn').disabled)$('playLbl').textContent=tt(LEVELS[LV].id==='king'?'fight':'play');else $('playLbl').textContent=tt('loading');
 if(drawerTab&&!$('drawer').hidden)drawer(drawerTab);if(state==='load'){fillLoader();animateRoad(LV);$('lGo').textContent=tt($('lGo').disabled?'prep':'start')}applyLevelText();updateHud()});
addEventListener('keydown',e=>{if(state==='intro'&&(e.code==='Enter'||e.code==='Space'||e.code==='Escape')){endIntro();e.preventDefault();return}
 if(state==='modal'&&(e.code==='Enter'||e.code==='Space'||e.code==='Escape')){closeModal();e.preventDefault();return}
 if(state==='credits'&&(e.code==='Enter'||e.code==='Space'||e.code==='Escape')){if(!$('crEndBox').hidden)crExit();else crFinish();e.preventDefault();return}
 if(state==='play'&&objT>0&&(e.code==='Enter'||e.code==='Space')){hideObjective();e.preventDefault();return}
 if(state==='load'&&(e.code==='Enter'||e.code==='Space')){beginFromLoader();e.preventDefault();return}
 if(state==='load'&&e.code==='Escape'){backFromLoader();e.preventDefault();return}
 if(state==='menu'&&e.code==='Escape'){$('drawer').hidden=true;drawerTab=null;return}
 if(e.code==='KeyM'&&state!=='intro'&&!e.repeat){toggleSound();e.preventDefault();return}
 if(state==='pause'&&(e.code==='Escape'||e.code==='KeyP')){resume();e.preventDefault();return}
 if(state==='pause'&&e.code==='KeyR'){$('restartBtn').click();e.preventDefault();return}
 if(state!=='play')return;if(e.code==='Escape'||e.code==='KeyP'){pause();e.preventDefault();return}if(e.code==='KeyE'){placeLure();e.preventDefault();return}if((e.code==='KeyQ'||e.code==='KeyF')&&!e.repeat){throwSnow();e.preventDefault();return}
 if(/^(Arrow|Key[WASD]|Shift)/.test(e.code)){keys[e.code]=true;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{keys={}});

/* сенсорный джойстик: появляется там, где коснулся пальцем */
const joy=$('joy'),knob=$('joyKnob'),JR=46;
/* мышь на компьютере: клик по полю — бросок снежка в точку под курсором */
const aimRay=new THREE.Raycaster(),aimPlane=new THREE.Plane(new THREE.Vector3(0,1,0),0),aimV=new THREE.Vector2(),aimHit=new THREE.Vector3();
function groundAt(cx,cy){const r=cv.getBoundingClientRect();aimV.set((cx-r.left)/r.width*2-1,-(cy-r.top)/r.height*2+1);aimRay.setFromCamera(aimV,cam);return aimRay.ray.intersectPlane(aimPlane,aimHit)?{x:aimHit.x,z:aimHit.z}:null}
cv.addEventListener('contextmenu',e=>{if(state==='play')e.preventDefault()});
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;
 if(e.pointerType==='mouse'){if(e.button===0||e.button===2){const a=groundAt(e.clientX,e.clientY);if(a)throwSnow(a)}return}
 drag={x:e.clientX,y:e.clientY,dx:0,dz:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}
 const r=wrap.getBoundingClientRect();joy.style.left=(e.clientX-r.left)+'px';joy.style.top=(e.clientY-r.top)+'px';knob.style.transform='';joy.classList.add('on')});
cv.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;const d=Math.hypot(dx,dy);if(d>JR){dx*=JR/d;dy*=JR/d}
 knob.style.transform='translate('+dx+'px,'+dy+'px)';const m=Math.hypot(dx,dy)/JR;drag.dx=m<0.15?0:dx/JR;drag.dz=m<0.15?0:dy/JR});
function endDrag(){drag=null;joy.classList.remove('on');knob.style.transform=''}
cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);

if(DBG)window.__g={sim(dir,n){keys={};if(dir)(Array.isArray(dir)?dir:[dir]).forEach(d=>keys[d]=true);for(let i=0;i<n&&state==='play';i++)update(1/60);keys={};return state},
 tp(x,z,h){p.x=x;p.z=z;p.vx=p.vz=0;if(h!=null)p.h=h},mouseAt(i,x,z,h,st){const m=mice[i];Object.assign(m,{x,z,h,state:st||'patrol',t:2});return m.state},kingAt(x,z,st){Object.assign(king,{x,z,state:st||'chase',t:2,ci:crumbs.length-1})},
 trs(){return trenches.map(t=>[t.x,t.z,t.st])},gather(){crumbs.length=0;for(let i=0;i<20;i++)crumbs.push({x:p.x-4+i*0.2,z:p.z});fol().forEach((s,i)=>{s.x=p.x-1-(i+1)*1.1;s.z=p.z})},kingT(t){king.t=t},res(){return soldiers.map(s=>[+s.x.toFixed(1),+s.z.toFixed(1),s.st])},st(){return{state,p:{x:+p.x.toFixed(2),z:+p.z.toFixed(2)},king:king&&{x:+king.x.toFixed(1),z:+king.z.toFixed(1),st:king.state,cr:king.crowns},
  sold:soldiers.map(s=>s.st),tr:trenches.map(t=>t.st),gifts:gifts.map(g=>g.st),delivered,lamps:switches.map(w=>w.on),shards:shards.map(q=>q.got),eggs:Object.keys(eggFound).length,mice:mice.map(m=>m.state)}},
 snow(){throwSnow()},prv(){return{k:prvK,paused:PRV.paused,err:PRV.error&&PRV.error.code,rs:PRV.readyState,t:PRV.currentTime,menu:MUS.menu.paused,bad:Object.keys(MUS).filter(k=>MUS[k].bad)}},ground(cx,cy){return groundAt(cx,cy)},blk(a,b,c,d){return blocked(a,b,c,d)},heading(){return p.h},aimAt(x,z){const v=new THREE.Vector3(x,0,z).project(cam),r=cv.getBoundingClientRect();return {cx:r.left+(v.x+1)/2*r.width,cy:r.top+(1-v.y)/2*r.height}},modal(){return state==='modal'},close(){closeModal()},firs(){return parkFirs.length},stuck(){return mice.map(m=>m.unst||0)},summon(n){summonMice(n)},secrets(){return Object.keys(secFound).length},hideAt(x,z){p.x=x;p.z=z;p.vx=p.vz=0},credits(){tPlay=123;showCredits()},crEnd(){crFinish()},guide(){return guideTarget()},obj(){return {on:$('objCard').classList.contains('show'),t:objT}},music(){return curSt},stam(){return mice.map(m=>[m.state,+m.stam.toFixed(2)])},hid(){return{hidden,snowN,drift:!!inDrift}},cages(){return cages.map(c=>c.list.length)},jail(i){toJail(soldiers[i])},king(){return king&&{st:king.state,t:+king.t.toFixed(2),x:king.x,z:king.z,cd:king.cd}},mice(){return mice.map(m=>({st:m.state,x:+m.x.toFixed(1),z:+m.z.toFixed(1),h:+m.h.toFixed(2)}))},stunAll(){mice.forEach(m=>{m.state='stun';m.t=99})},
 frames(n){for(let i=0;i<n;i++){clock+=1/60;draw(1/60)}renderer.render(scene,cam)},lv(i){showLoader(i)},items(){return{gifts:gifts.map(g=>[g.x,g.z]),shards:shards.map(q=>[q.x,q.z]),lamps:switches.map(w=>[w.x,w.z])}},start(){beginFromLoader()},intro(){showIntro(false)},obs:()=>OBS,clearEggs(){eggFound={};eggMarks.forEach(m=>m.s.visible=true)}};
for(const m of eggMarks)if(eggFound[m.e.id])m.s.visible=false;
setLang(getLang());
/* на телефоне: плашка, что игра сделана под компьютер (закрывается навсегда) */
{let seen=false;try{seen=localStorage.getItem('st_mob')==='1'}catch(e){}if(matchMedia('(pointer:coarse)').matches&&!seen)$('mobNote').hidden=false;
 $('mobOk').addEventListener('click',()=>{$('mobNote').hidden=true;try{localStorage.setItem('st_mob','1')}catch(e){}})}
reset();state='menu';resize();requestAnimationFrame(frame);placeSecrets('menu');setTimeout(menuMusicCheck,1200);
}
