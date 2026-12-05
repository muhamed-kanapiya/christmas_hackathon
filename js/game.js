{
const $=id=>document.getElementById(id);
const wrap=$('game'),cv=$('cv');
const DBG=/[?&]debug/.test(location.search);
const WX=20,WZ=12.5,RANGE=4.8,FOV=1.05,MAXP=700;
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

const P0=[[-16,-5],[-4,-5],[-4,8.5],[-12,9.3],[-16.5,7.5],[-16.5,-1]],P1=[[4,-9],[15,-9],[15,-2],[4,-2]],P2=[[4,5],[13,5],[13,10.4],[4,10.4]];
const Y0=[[7,-10.5],[18,-10.5],[18,-4.6],[7,-4.6]],Y1=[[8,6.6],[18.4,6.6],[18.4,11.3],[8,11.3]],Y2=[[-17.5,7.5],[-4.8,7.5],[-4.8,11.2],[-17.5,11.2]],Y3=[[-8,-7.5],[-1,-7.5],[-1,1.2],[-8,1.2]];
const LEVELS=[
 {id:'wake',map:'house',chap:'Глава 1',title:'Ночь в доме',bg:'start',dawn:240,music:'stealth',stealth:true,ice:[[16.5,-7,2.4,1.6]],
  sold:[[-18.3,-10.8],[18.8,-1.2],[18.8,11.6]],paths:[P0,P1,P2],start:[-2,10.5],goal:'Разбуди солдатиков',goalL:'Солдатики',
  menu:'Гостиная, кухня и детская. Разбуди трёх солдатиков до рассвета.',
  intro:'Мышиный король готовит набег. Прокрадись через гостиную, кухню и детскую и разбуди трёх оловянных солдатиков. Каждый шаг оставляет след на снегу, а мыши идут по следам.'},
 {id:'yard',map:'yard',chap:'Глава 2',title:'Двор на Ерубаева',bg:'yard',dawn:270,music:'stealth',stealth:true,
  ice:[[-10.5,-3.8,2,1.3],[11,1.4,2.2,1.3],[-11.5,9.2,2,1.2],[2.5,8.8,1.8,1.2]],sold:[],paths:[Y0,Y1,Y2,Y3],start:Y.start,
  gifts:[[16,-11.9],[16,11.9],[-18.8,11.8],[2,-1.8]],goal:'Верни подарки в сани',goalL:'Подарки',
  menu:'Мыши утащили подарки во двор. Верни их в сани у подъезда.',
  intro:'Пока Щелкунчик будил армию, мыши вынесли подарки из-под ёлки во двор. Найди четыре подарка и отнеси их в сани у подъезда. С подарком в руках идёшь медленнее, а следы глубже и держатся дольше.'},
 {id:'king',map:'house',chap:'Финал',title:'Мышиный король',bg:'boss',dawn:210,music:'boss',ice:[],trench:[[-12.5,-3.5],[6.5,-6.5],[9.5,8]],
  sold:[[-3.2,10.5],[-4.4,10.5],[-5.6,10.5]],paths:[],king:[-16.5,11],start:[-2,10.5],goal:'Сбей три короны',goalL:'Короны короля',
  menu:'Король идёт по следам армии. Устрой засаду в снежных окопах.',
  intro:'Король вышел на охоту, армия идёт за тобой по следам. Проведи её мимо снежных окопов: последний солдатик спрыгнет в окоп, а когда король подойдёт, закидает его снежками. Сбей три короны.'}];
const HOW=[
 [['Иди','WASD или стрелки. На телефоне тяни пальцем по полю.','walk'],['Следы выдают','На снегу остаются следы. Мышь, увидевшая след, пойдёт по нему к тебе.','prints'],
  ['Обрывай след','На льду следов нет, у батареи они тают. Метель раз в 25 секунд заметает всё.','ice'],['Не попадайся','Жёлтый конус — взгляд мыши. Красться: Shift. Снеговик-приманка: E.','eye']],
 [['Подарок в руки','Подойди к подарку под золотым лучом, Щелкунчик возьмёт его. Неси к саням у подъезда.','gift'],['Глубокие следы','С подарком следы крупнее и держатся 40 секунд. Мыши найдут их быстрее.','prints'],
  ['Лужи и костёр','На замёрзших лужах следов нет, у костра они тают. Метель заметает всё.','ice'],['Обходи взгляды','Жёлтый конус — взгляд мыши. Красться: Shift. Снеговик-приманка: E.','eye']],
 [['Армия за тобой','Солдатики идут цепочкой по твоим следам. Король идёт за ними.','prints'],['Окоп','Пройди через золотой круг: последний солдатик спрыгнет в окоп.','trench'],
  ['Засада','Король подойдёт к окопу — солдатик собьёт с него корону снежком, но сам выбудет из строя.','eye'],['Три короны','Сбей три короны. Отставшего солдатика король утащит в плен.','walk']]];
/* находки: отсылки к Караганде и Казахстану */
const EGGS=[
 {id:'kilem',map:'house',x:-18.6,z:3.5,r:2.6,mk:[[-20.1,4.9,3.5]],t:'Ковёр на стене',d:'В карагандинских квартирах ковёр вешают на стену: и красиво, и от сквозняка спасает. Узор на нём — «қошқар мүйіз», бараньи рога.'},
 {id:'dombra',map:'house',x:-12.2,z:4.8,r:2.4,mk:[[-12,2.6,5]],t:'Домбра',d:'Две струны — и в комнате звучит вся степь. Её оставили у дивана после семейного вечера.'},
 {id:'shai',map:'house',x:11,z:-5.5,r:3,mk:[[11,2.6,-5.5]],t:'Чай с баурсаками',d:'Пиалы налиты наполовину: так чай не остывает, а хозяйка подливает гостю снова и снова.'},
 {id:'kaska',map:'house',x:5.8,z:1.8,r:2.4,mk:[[6,2.6,1.4]],t:'Каска шахтёра',d:'Караганда стоит на угле. Папа вернулся со смены и оставил каску с фонарём. Фонарь на кивере Щелкунчика — отсюда.'},
 {id:'terr',map:'house',x:-9,z:-11,r:2.2,alt:[9.5,-10.4],mk:[[-9,3.4,-12.1],[9.5,3.4,-12.1]],t:'Терриконы за окном',d:'Тёмные горы на горизонте — терриконы, отвалы породы из шахт. Символ Караганды, отсюда и название Terricon Valley.'},
 {id:'gorka',map:'yard',x:2,z:-5.2,r:3.3,mk:[[2,3.8,-5.2]],t:'Горка-террикон',d:'Дети слепили горку в форме террикона и залили её водой. Зимой это главное место во дворе.'},
 {id:'vagon',map:'yard',x:-7,z:5,r:3.4,mk:[[-7,2.6,5]],t:'Вагонетка с углём',d:'В такой вагонетке уголь ехал из забоя наверх. Теперь она стоит во дворе как памятник шахтёрам.'},
 {id:'tymak',map:'yard',x:12,z:-3,r:2.3,mk:[[12,3,-3]],t:'Снеговик в тымаке',d:'Тымақ — казахская меховая шапка с ушами. В карагандинский мороз в ней тепло даже снеговику.'},
 {id:'erub',map:'yard',x:-11,z:-10.8,r:2.4,mk:[[-11.4,3.1,-12.6]],t:'Улица Ерубаева',d:'Ерубаева — одна из главных улиц старой Караганды. «Көшесі» на табличке по-казахски значит «улица».'}];
let LV=0,L=LEVELS[0],iceList=[],king=null,crumbs=[],balls=[],pops=[],bursts=[],trenches=[],gifts=[],delivered=0;
let eggFound={};try{eggFound=JSON.parse(localStorage.getItem('st_eggs'))||{}}catch(e){}

const renderer=new THREE.WebGLRenderer({canvas:cv,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.shadowMap.enabled=true;renderer.outputEncoding=THREE.sRGBEncoding;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x070d24);
const cam=new THREE.PerspectiveCamera(42,1,0.1,200);
const camDir=new THREE.Vector3(0,18,12).normalize();let camDist=24;const camT=new THREE.Vector3(0,0,0);
scene.add(new THREE.HemisphereLight(0xc4d4ff,0x2a2050,0.85));
const moon=new THREE.DirectionalLight(0xd6e2ff,0.85);moon.position.set(-8,22,-12);moon.castShadow=true;
moon.shadow.mapSize.set(2048,2048);Object.assign(moon.shadow.camera,{left:-23,right:23,top:16,bottom:-16,near:1,far:70});scene.add(moon);
const houseG=new THREE.Group(),yardG=new THREE.Group();scene.add(houseG,yardG);yardG.visible=false;

const mat=(c,o)=>new THREE.MeshStandardMaterial(Object.assign({color:c,roughness:0.75},o||{}));
const M={red:mat(0xd8343a),black:mat(0x1d1d24),gold:mat(0xf2c14e,{metalness:0.4,roughness:0.4}),skin:mat(0xf1c9a0),white:mat(0xf4f7ff),
 snow:mat(0xf2f6ff,{roughness:0.95}),mouse:mat(0x5d5a6e),wood:mat(0x7a4a24),dark:mat(0x2a1a10),green:mat(0x1f6b45),blue:mat(0x2f5fb3),frame:mat(0xece6d8,{roughness:0.6}),
 steel:mat(0x56657a,{metalness:0.55,roughness:0.45}),coal:mat(0x15151b,{roughness:0.35,metalness:0.25}),fur:mat(0x7a5332,{roughness:1}),
 star:new THREE.MeshStandardMaterial({color:0xffe08a,emissive:0xf2c14e,emissiveIntensity:1.2}),
 bulb:new THREE.MeshBasicMaterial({color:0xffe6a8})};
const mesh=(geo,m,x,y,z,sh)=>{const o=new THREE.Mesh(geo,m);o.position.set(x||0,y||0,z||0);if(sh!==false)o.castShadow=true;return o};
const box=(w,h,d,m,x,y,z)=>mesh(new THREE.BoxGeometry(w,h,d),m,x,y,z);
function canvasTex(w,h,draw,rx,ry){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);
 t.encoding=THREE.sRGBEncoding;t.anisotropy=renderer.capabilities.getMaxAnisotropy();if(rx){t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(rx,ry)}return t}
const rnd=(a,b)=>a+Math.random()*(b-a);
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

/* мелкие детали находок: чай, каска, тымак */
const glowTex=canvasTex(64,64,(g,w)=>{const r=w/2,gr=g.createRadialGradient(r,r,0,r,r,r);gr.addColorStop(0,'rgba(255,236,170,1)');gr.addColorStop(0.25,'rgba(242,193,78,0.8)');gr.addColorStop(1,'rgba(242,193,78,0)');g.fillStyle=gr;g.fillRect(0,0,w,w);
 g.fillStyle='rgba(255,250,230,0.95)';g.beginPath();g.moveTo(r,4);g.lineTo(r+4,r-4);g.lineTo(w-4,r);g.lineTo(r+4,r+4);g.lineTo(r,w-4);g.lineTo(r-4,r+4);g.lineTo(4,r);g.lineTo(r-4,r-4);g.closePath();g.fill()});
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
function loadHoliday(){const Ld=new THREE.GLTFLoader(),files=[...new Set(DECOR.map(d=>d[0]).concat(YDECOR.map(d=>d[0]),GIFT_M,['snowman-hat','snowman','sled-long','train-locomotive','train-wagon']))];let left=files.length;
 files.forEach(f=>Ld.load('assets/models/holiday-kit/'+f+'.glb',g=>{HOL[f]=g.scene;if(--left===0)placeHoliday()},undefined,()=>{if(--left===0)placeHoliday()}))}
let sledHost=new THREE.Group();sledHost.position.set(Y.sled[0],0,Y.sled[1]);yardG.add(sledHost);sledHost.add(box(2.4,0.4,0.9,M.wood,0,0.2,0));
const smHost=new THREE.Group();smHost.position.set(Y.snowman[0],0,Y.snowman[1]);yardG.add(smHost);smHost.add(snowman());
function placeHoliday(){for(const d of DECOR){const g=HOL[d[0]];if(!g)continue;const w=fitH(g.clone(),d[4],d[5]);w.position.set(d[1],d[2],d[3]);houseG.add(w)}
 ['train-locomotive','train-wagon','train-wagon'].forEach(f=>{if(HOL[f]){const w=fitH(HOL[f].clone(),0.55,0);houseG.add(w);train.push(w)}});
 for(const d of YDECOR){const g=HOL[d[0]];if(!g||d[3]<0.05)continue;const w=fitH(g.clone(),d[3],d[4]);w.position.set(d[1],0,d[2]);yardG.add(w)}
 if(HOL['sled-long']){clearKids(sledHost);sledHost.add(fitH(HOL['sled-long'].clone(),0.75,Math.PI/2))}
 if(HOL.snowman){clearKids(smHost);smHost.add(fitH(HOL.snowman.clone(),1.9,-0.4));const t=tymak();t.position.set(0,1.74,0);t.rotation.set(-0.1,-0.4,0.06);smHost.add(t)}
 if(state==='menu'||state==='load')buildGifts()}
function pair(a,b){const A=makeRig(a),B=makeRig(b);if(!A&&!B)return null;const g=new THREE.Group();if(A)g.add(A.w);if(B)g.add(B.w);return{g,a:A,b:B}}
function applyModels(){if(THREE.GLTFLoader)loadProps(loadHoliday);
 const h=pair('hero','heroWalk');if(h){clearKids(heroG);heroG.add(h.g);heroRigs=h}
 const t=makeRig('tree');if(t){clearKids(tree);tree.add(t.w)}}

/* находки: маркеры-искры */
const eggMarks=[];
for(const e of EGGS)for(const q of e.mk){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,depthTest:false,transparent:true,blending:THREE.AdditiveBlending}));s.scale.set(1,1,1);s.position.set(q[0],q[1],q[2]);
 (e.map==='house'?houseG:yardG).add(s);eggMarks.push({s,e,ph:Math.random()*6})}
const eggsOn=m=>EGGS.filter(e=>e.map===m);

/* следы и снегопад */
const prMesh=new THREE.InstancedMesh(new THREE.CircleGeometry(0.13,10),new THREE.MeshBasicMaterial({color:0x5c74b0,transparent:true,opacity:0.8}),MAXP);scene.add(prMesh);
const PR=[];for(let i=0;i<MAXP;i++)PR.push({x:0,z:0,h:0,born:-99,life:0,seq:-1});
const dummy=new THREE.Object3D();
const flN=900,flGeo=new THREE.BufferGeometry(),flPos=new Float32Array(flN*3);
for(let i=0;i<flN;i++){flPos[i*3]=(Math.random()-0.5)*44;flPos[i*3+1]=Math.random()*9;flPos[i*3+2]=(Math.random()-0.5)*28}
flGeo.setAttribute('position',new THREE.BufferAttribute(flPos,3));
const flMat=new THREE.PointsMaterial({color:0xffffff,size:0.12,transparent:true,opacity:0.55});scene.add(new THREE.Points(flGeo,flMat));

const soldiers=[0,1,2].map(()=>{const s=soldierMesh();scene.add(s.g);
 const ring=mesh(new THREE.TorusGeometry(1.1,0.06,8,40),M.star,0,0.05,0,false);ring.rotation.x=Math.PI/2;s.g.add(ring);
 const prog=mesh(new THREE.RingGeometry(0.85,1.0,40,1,0,0.001),new THREE.MeshBasicMaterial({color:0xf2c14e,side:THREE.DoubleSide}),0,0.06,0,false);prog.rotation.x=-Math.PI/2;s.g.add(prog);
 const zz=label('z','#9fc2ff',2.3);s.g.add(zz);
 return{x:0,z:0,h:0,r:0.4,vx:0,vz:0,g:s.g,b:s.b,ring,prog,zz,p:0,awake:false,lp:-1,cheer:0,st:'follow',yo:0,yT:0,moving:false,spd:0,fade:1}});

let keys={},sneakT=false;const sneaking=()=>!!(keys.ShiftLeft||keys.ShiftRight||sneakT);
let state='menu',drag=null,clock=0,p,mice=[],lures=[],seq=0,stepAcc=0,crumbAcc=0,side=1,timeLeft=0,metelNext=30,metel=0,
 lureN=2,spotted=0,hintT=0,warned=false,done={},ended=false,tPlay=0,lastSeen=false,shakeT=0,shakeD=1,shakeA=0,caughtT=0,caughtWhy='',eggT=0;

function hint(t,sec){const h=$('hint');h.textContent=t;h.classList.add('show');hintT=sec||5}
function once(k,t,sec){if(done[k])return;done[k]=1;hint(t,sec)}
function makeMouse(path,i){const pr=pair('mouse','mouseRun');const g=pr?pr.g:mouseMesh();scene.add(g);
 const cone=new THREE.Mesh(new THREE.CircleGeometry(RANGE,24,-FOV/2,FOV),new THREE.MeshBasicMaterial({color:0xffe27a,transparent:true,opacity:0.3,depthWrite:false}));
 cone.rotation.x=-Math.PI/2;const cg=new THREE.Group();cg.rotation.y=-Math.PI/2;cg.position.y=0.04;cg.add(cone);g.add(cg);
 const ex=label('!','#e0433a'),qu=label('?','#f2c14e');g.add(ex);g.add(qu);
 return{x:path[0][0],z:path[0][1],h:0,r:0.45,path,wi:1,state:'patrol',t:0,cur:-1,lx:0,lz:0,lost:0,scan:i*0.07,g,cone,ex,qu,lure:null,ph:Math.random()*6,rigs:pr,vx:0,vz:0}}
function makeKing(x,z){const pr=pair('king','kingFall');let g;if(pr)g=pr.g;else{g=mouseMesh();g.scale.setScalar(1.9)}const host=new THREE.Group();host.add(g);scene.add(host);
 const ex=label('!','#e0433a',3.5);host.add(ex);
 return{x,z,h:Math.PI/2,r:0.5,g:host,body:g,pr,ex,state:'wait',t:3,ci:0,crowns:3,vx:0,vz:0,lure:null,tr:null}}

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
 L.gifts.forEach((q,i)=>{const g=new THREE.Group();g.position.set(q[0],0,q[1]);scene.add(g);const src=HOL[GIFT_M[i%4]];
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
const aliveArmy=()=>soldiers.filter(s=>s.st==='follow'||s.st==='toTrench'||s.st==='hide'||s.st==='throw').length;
function setMap(m){houseG.visible=m==='house';yardG.visible=m==='yard';OBS=m==='yard'?YARD_OBS:HOUSE_OBS;WARM=m==='yard'?YARD_WARM:HOUSE_WARM;scene.background.setHex(m==='yard'?0x0a1430:0x070d24)}
function reset(){mice.forEach(m=>scene.remove(m.g));lures.forEach(l=>scene.remove(l.g));if(king)scene.remove(king.g);balls.forEach(b=>{if(b.m)scene.remove(b.m)});pops.forEach(b=>scene.remove(b.m));
 bursts.forEach(b=>scene.remove(b.m));shocks.forEach(b=>scene.remove(b.m));trenches.forEach(t=>scene.remove(t.g));
 mice=[];lures=[];balls=[];pops=[];bursts=[];trenches=[];king=null;crumbs=[];L=LEVELS[LV];setMap(L.map);buildIce();buildGifts();delivered=0;
 p={x:L.start[0],z:L.start[1],vx:0,vz:0,h:Math.PI,carry:null};PR.forEach(q=>{q.born=-99;q.seq=-1});seq=0;stepAcc=0;crumbAcc=0;timeLeft=L.dawn;metelNext=30;metel=0;lureN=2;spotted=0;
 warned=false;done={};ended=false;tPlay=0;clock=0;sneakT=false;shakeT=0;eggT=0;$('eggCard').classList.remove('show');$('flash').classList.remove('on');lastSeen=false;$('sneakBtn').classList.remove('on');heroG.rotation.z=0;
 for(let i=0;i<15;i++)crumbs.push({x:p.x-5.6+i*0.4,z:p.z});
 soldiers.forEach((s,i)=>{const q=L.sold[i];s.g.visible=!!q;s.cheer=0;s.yo=s.yT=0;s.fade=1;s.st='follow';s.tr=null;s.moving=false;if(!q)return;
  s.x=q[0];s.z=q[1];s.h=Math.PI/2;s.g.position.set(q[0],0,q[1]);s.g.rotation.y=0;s.p=0;s.lp=-1;
  if(L.id==='wake'){s.awake=false;s.ring.visible=true;s.prog.visible=true;s.zz.visible=true;soldierLook(s,'sleep')}
  else{s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;s.g.rotation.y=Math.PI/2;soldierLook(s,'stand')}});
 L.paths.forEach((path,i)=>mice.push(makeMouse(path,i)));
 if(L.king)king=makeKing(L.king[0],L.king[1]);
 if(L.trench)trenches=L.trench.map(q=>makeTrench(q[0],q[1]));
 document.body.dataset.lv=L.id;
 $('hGoalL').textContent=L.goalL;$('goal').textContent=L.goal;updateHud();updateCam(0,true)}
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
function startLevel(i,skipReset){LV=i;if(!skipReset)reset();state='play';stopAll();playM(L.music,0.45);if(L.stealth)playM('chase',0);cv.focus();last=performance.now();
 hint(L.id==='wake'?'Разбуди трёх солдатиков: они спят в гостиной, на кухне и в детской. Встань рядом и подожди секунду.':
  L.id==='yard'?'Подарки светятся золотыми лучами. Возьми подарок и отнеси в сани у подъезда — они рядом, слева.':
  'Армия встала за тобой. Король сейчас проснётся — веди всех через золотой круг окопа.',6)}

const iceAt=(x,z)=>iceList.find(i=>((x-i.x)/i.rx)**2+((z-i.z)/i.rz)**2<1)||null;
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
 if(king&&king.state==='chase'&&Math.hypot(king.x-s.x,king.z-s.z)<9){king.state='lure';king.lure=s;king.t=3}
 sfx.tone(520,0.15,'triangle',0.12,780);hint(L.id==='king'?'Снеговик задержит короля на пару секунд.':'Снеговик готов. Мыши поблизости пойдут его проверять.',3)}
function popCrown(x,z){const sp=new THREE.Sprite(new THREE.SpriteMaterial({map:crownTex,depthTest:false,transparent:true}));sp.scale.set(1.1,1.1,1);sp.position.set(x,3.2,z);scene.add(sp);pops.push({m:sp,t:0})}
function caught(why,x,z){if(state!=='play')return;state='caught';caughtT=1.1;caughtWhy=why;burst((p.x+x)/2,1.1,(p.z+z)/2,0xffffff,46,5);burst(p.x,1.4,p.z,0xffd36b,16,4);shock(p.x,p.z,0xff6a5a);
 shake(0.55,0.6);$('flash').classList.add('on');sfx.noise(0.35,0.3,900);sfx.tone(300,0.5,'sawtooth',0.14,90)}
function findEgg(e){eggFound[e.id]=1;try{localStorage.setItem('st_eggs',JSON.stringify(eggFound))}catch(err){}
 for(const m of eggMarks)if(m.e===e){m.s.visible=false;burst(m.s.position.x,m.s.position.y,m.s.position.z,0xf2c14e,24,3)}
 const all=eggsOn(L.map),n=all.filter(q=>eggFound[q.id]).length;
 $('eggK').textContent='Находка '+n+' из '+all.length;$('eggT').textContent=e.t;$('eggX').textContent=e.d;const c=$('eggCard');c.classList.remove('show');void c.offsetWidth;c.classList.add('show');eggT=7.5;
 [784,988,1175].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.22,'sine',0.09),i*90));updateHud()}
function kingRecover(k){k.state='chase';let bi=crumbs.length-1,bd=1e9;for(let i=0;i<crumbs.length;i++){const d=Math.hypot(crumbs[i].x-k.x,crumbs[i].z-k.z);if(d<bd&&!blocked(k.x,k.z,crumbs[i].x,crumbs[i].z)){bd=d;bi=i}}k.ci=bi}

function update(dt){
 clock+=dt;tPlay+=dt;const fin=L.id==='king',yard=L.id==='yard';
 let ix=0,iz=0;
 if(drag){ix=drag.dx;iz=drag.dz}else{ix=((keys.ArrowRight||keys.KeyD)?1:0)-((keys.ArrowLeft||keys.KeyA)?1:0);iz=((keys.ArrowDown||keys.KeyS)?1:0)-((keys.ArrowUp||keys.KeyW)?1:0)}
 const il=Math.hypot(ix,iz);if(il>1){ix/=il;iz/=il}
 const ic=!!iceAt(p.x,p.z),acc=ic?2.6:22,sn=L.stealth&&sneaking();const ws=(sn?SP.sneak:SP.walk)*(p.carry?0.8:1);
 p.vx+=(ix*ws-p.vx)*Math.min(1,acc*dt);p.vz+=(iz*ws-p.vz)*Math.min(1,acc*dt);
 if(ic&&il<0.1){p.vx*=0.995;p.vz*=0.995}
 p.x+=p.vx*dt;p.z+=p.vz*dt;collide(p,0.5);
 const spd=Math.hypot(p.vx,p.vz);if(spd>0.4)turn(p,Math.atan2(p.vx,p.vz),18,dt);
 if(L.stealth&&ic)once('ice','Лёд: следов не остаётся, но тебя заносит. Так можно оборвать след.',4);
 if(L.stealth&&inWarm(p.x,p.z))once('warm',yard?'Костёр: здесь следы тают за секунду.':'Батарея: здесь следы тают за секунду.',4);
 if(spd>0.3){crumbAcc+=spd*dt;if(crumbAcc>0.4){crumbAcc=0;crumbs.push({x:p.x,z:p.z});if(crumbs.length>500){crumbs.shift();if(king)king.ci=Math.max(0,king.ci-1)}}}
 if(!ic&&spd>0.5){stepAcc+=spd*dt;if(stepAcc>0.55){stepAcc=0;side=-side;const q=PR[seq%MAXP];
  q.x=p.x+Math.cos(p.h)*0.14*side;q.z=p.z-Math.sin(p.h)*0.14*side;q.h=p.h;q.born=clock;q.life=inWarm(p.x,p.z)?1.2:p.carry?40:sn?9:28;q.k=p.carry?1.35:sn?0.65:1;q.seq=seq++;
  sfx.noise(0.05,0.035,1800);
  if(L.id==='wake'&&seq===8)hint('Видишь? За тобой остаются следы. Мыши идут по следам, а не только смотрят.',5);
  if(L.stealth&&seq===40)once('sneak','Зажми Shift или кнопку «Красться»: медленнее, зато следы мельче и тают за 9 секунд.',6)}}

 if(L.stealth){
  metelNext-=dt;if(metelNext<4&&!warned){warned=true;hint('Метель через 3 секунды: заметёт все следы и ослепит мышей.',3)}
  if(metelNext<=0){metel=3;metelNext=25;warned=false;PR.forEach(q=>q.seq=-1);if(!playM('blizzard',0.6))sfx.noise(2.2,0.18,700);
   for(const m of mice)if(m.state==='track'){m.state='lost';m.t=2}}
  metel=Math.max(0,metel-dt)}
 const rng=RANGE*(metel>0?0.5:1);
 let seen=false;
 for(const m of mice){
  const v=sees(m,p.x,p.z,rng);
  if(v){if(m.state!=='chase'){m.state='chase';spotted++;sfx.tone(440,0.18,'square',0.15,880);once('seen','Тебя заметили! Мышь бежит к тебе — убегай: ты быстрее. Сверни на лёд, чтобы она потеряла след.',5)}
   m.lx=p.x;m.lz=p.z;m.lost=0;seen=true}
  if(m.state==='patrol'){const w=m.path[m.wi];if(go(m,w[0],w[1],SP.patrol,dt)<0.3)m.wi=(m.wi+1)%m.path.length;
   m.scan-=dt;if(m.scan<=0){m.scan=0.15;const q=findPr(m,rng);if(q){m.state='track';m.cur=q.seq;sfx.tone(180,0.3,'triangle',0.12,240);
    once('track','Мышь нашла твой след и идёт по нему! Сверни на лёд или к '+(yard?'костру':'батарее')+', чтобы оборвать след.',5)}}}
  else if(m.state==='track'){const q=prBySeq(m.cur);if(!q){m.state='lost';m.t=2}
   else if(go(m,q.x,q.z,SP.track,dt)<0.35){const n=nextPr(q);if(n)m.cur=n.seq;else{m.state='lost';m.t=2}}}
  else if(m.state==='chase'){if(!v)m.lost+=dt;const d=go(m,m.lx,m.lz,SP.chase*(p.carry?0.92:1),dt);if(!v&&(d<0.4||m.lost>3)){m.state='lost';m.t=2}}
  else if(m.state==='lure'){const s=m.lure;if(!s||s.life<=0){m.state='lost';m.t=1}else if(go(m,s.x,s.z,SP.track,dt)<1.3){m.t-=dt;turn(m,m.h+1,2,dt);if(m.t<=0)m.state='patrol'}}
  else if(m.state==='lost'){m.t-=dt;m.h+=dt*2.6;if(m.t<=0)m.state='patrol'}
  if(Math.hypot(m.x-p.x,m.z-p.z)<0.72)return caught('Мышь схватила Щелкунчика. Обходи конусы обзора сзади.',m.x,m.z)}
 if(seen&&!lastSeen)$('flash').classList.add('on');if(!seen&&lastSeen)$('flash').classList.remove('on');lastSeen=seen;

 for(const e of eggsOn(L.map))if(!eggFound[e.id]&&(Math.hypot(e.x-p.x,e.z-p.z)<e.r||(e.alt&&Math.hypot(e.alt[0]-p.x,e.alt[1]-p.z)<1.9))){findEgg(e);break}

 if(yard){
  if(!p.carry){for(const g of gifts)if(g.st==='lie'&&Math.hypot(g.x-p.x,g.z-p.z)<1.15){g.st='carry';p.carry=g;g.beam.visible=false;g.ring.visible=false;sfx.tone(660,0.16,'triangle',0.12,990);
    once('carry','Подарок у тебя! Неси к саням у подъезда. С ношей идёшь медленнее, а следы глубже.',5);break}}
  else if(Math.hypot(Y.sled[0]-p.x,Y.sled[1]-p.z)<2.4){const g=p.carry;p.carry=null;g.st='done';delivered++;
   const k=delivered-1;g.g.position.set(Y.sled[0]-0.55+(k%2)*1.1,0.62+Math.floor(k/2)*0.55,Y.sled[1]);g.g.rotation.set(0,k*0.7,0);
   burst(Y.sled[0],1.2,Y.sled[1],0xf2c14e,30,3.5);shock(Y.sled[0],Y.sled[1],0xf2c14e);[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.2,'triangle',0.1),i*80));
   if(delivered>=gifts.length)return finish(true);hint('Подарок в санях! Осталось '+(gifts.length-delivered)+'.',3)}}

 if(fin){
  const F=fol();F.forEach((s,i)=>{const idx=crumbs.length-1-(i+1)*3;if(idx<0)return;const c=crumbs[idx];const d=Math.hypot(c.x-s.x,c.z-s.z);
   s.moving=d>0.3;s.spd=Math.min(5,1+d*2.5);if(d>0.15)go(s,c.x,c.z,s.spd,dt)});
  for(const t of trenches){
   if(t.st==='empty'&&F.length&&Math.hypot(p.x-t.x,p.z-t.z)<1.7){const s=F[F.length-1];s.st='toTrench';s.tr=t;t.st='coming';t.s=s;
    hint(F.length>1?'Солдатик прыгает в окоп! Веди короля сюда и не останавливайся.':'Последний солдатик в окопе. Веди короля к нему!',4)}
   else if(t.st==='coming'){const s=t.s;s.moving=true;s.spd=4.2;if(go(s,t.x,t.z,4.2,dt)<0.2){s.x=t.x;s.z=t.z;s.st='hide';s.moving=false;s.yT=-1.25;t.st='manned';t.ring.visible=false;t.flag.visible=true;
     burst(t.x,0.4,t.z,0xffffff,18,2.2);sfx.noise(0.2,0.12,1200)}}
   else if(t.st==='manned'&&king&&king.state==='chase'&&Math.hypot(king.x-t.x,king.z-t.z)<3.7){const s=t.s;t.st='fire';t.t=0;t.thrown=false;s.st='throw';s.yT=-0.3;
    s.h=Math.atan2(king.x-s.x,king.z-s.z);soldierLook(s,'throw');king.state='startle';king.t=3;king.tr=t;sfx.tone(880,0.12,'square',0.1,660);hint('Засада! Солдатик целится в короля…',3)}
   else if(t.st==='fire'){t.t+=dt;const s=t.s;if(king)s.h=Math.atan2(king.x-s.x,king.z-s.z);
    if(!t.thrown&&t.t>1.05){t.thrown=true;const hx=s.x+Math.sin(s.h)*0.3,hz=s.z+Math.cos(s.h)*0.3;
     balls.push({sx:hx,sy:1.6,sz:hz,to:king,t:0,dur:0.38,hit:()=>kingHit(t)});sfx.noise(0.12,0.1,2200)}}}
  if(king){const k=king,ksp=SP.king+(3-k.crowns)*0.25;
   if(k.state==='wait'){k.t-=dt;turn(k,Math.atan2(p.x-k.x,p.z-k.z),3,dt);if(k.t<=0){k.state='chase';k.ci=0;sfx.tone(140,0.6,'sawtooth',0.15,90);hint('Король идёт по следам армии! Веди всех через золотой круг окопа и не останавливайся.',5)}}
   else if(k.state==='startle'){k.t-=dt;if(k.tr)turn(k,Math.atan2(k.tr.x-k.x,k.tr.z-k.z),4,dt);if(k.t<=0)kingRecover(k)}
   else if(k.state==='fall'){k.t-=dt;if(k.t<=0){if(k.crowns<=0)return finish(true);
     const t=k.tr;if(t&&t.s){const s=t.s;s.st='die';s.t=0;soldierLook(s,'fall');s.h=Math.atan2(k.x-s.x,k.z-s.z)+Math.PI;burst(s.x,0.8,s.z,0xffffff,40,4.5);shock(s.x,s.z,0xffffff);shake(0.3,0.35);
      sfx.noise(0.4,0.22,600);t.st='done';t.flag.visible=false;t.rim.scale.set(0.8,0.8,0.35);
      const n=aliveArmy();hint(n?'Король разметал окоп, солдатик выбыл из строя. Корон осталось: '+k.crowns+'. Веди армию к следующему окопу!':'Король разметал последний окоп…',5)}
     kingRecover(k);if(!aliveArmy())return finish(false,'Армия закончилась раньше, чем короны. Не давай королю ловить отставших.')}}
   else if(k.state==='lure'){const s=k.lure;if(!s||s.life<=0)k.state='chase';else if(go(k,s.x,s.z,ksp,dt)<1.4){k.t-=dt;turn(k,k.h+1,3,dt);if(k.t<=0)k.state='chase'}}
   else{if(crumbs.length-k.ci>60){const j=crumbs.length-60;if(!blocked(k.x,k.z,crumbs[j].x,crumbs[j].z))k.ci=j}
    let tx=p.x,tz=p.z;if(k.ci<crumbs.length){tx=crumbs[k.ci].x;tz=crumbs[k.ci].z;if(Math.hypot(tx-k.x,tz-k.z)<0.5)k.ci++}
    go(k,tx,tz,ksp,dt)}
   if(k.state==='chase'){for(const s of soldiers)if((s.st==='follow'||s.st==='toTrench')&&Math.hypot(k.x-s.x,k.z-s.z)<0.95){
     if(s.tr&&s.tr.st==='coming'){s.tr.st='empty';s.tr.s=null}s.st='cap';s.g.visible=false;burst(s.x,1,s.z,0xb48cff,24,3);sfx.tone(300,0.5,'sawtooth',0.12,120);
     const n=aliveArmy();if(!n)return finish(false,'Мышиный король утащил в плен всю армию. Не останавливайся, когда король близко.');
     hint('Король утащил солдатика в плен! В армии осталось '+n+'. Не останавливайся!',4)}}
   if((k.state==='chase'||k.state==='lure')&&Math.hypot(k.x-p.x,k.z-p.z)<1.05)return caught('Мышиный король догнал Щелкунчика. Держи дистанцию и веди его к окопам.',k.x,k.z)}}
 for(const b of balls){b.t+=dt;if(b.t>=b.dur&&!b.done){b.done=true;if(b.hit)b.hit()}}

 if(L.id==='wake')for(const s of soldiers){if(s.awake)continue;
  if(Math.hypot(s.x-p.x,s.z-p.z)<1.4)s.p+=dt/1.1;else s.p=Math.max(0,s.p-dt*0.8);
  if(s.p>=1){s.awake=true;s.ring.visible=false;s.prog.visible=false;s.zz.visible=false;soldierLook(s,'wake');burst(s.x,1.2,s.z,0xf2c14e,20,2.5);[523,659,784].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.25,'triangle',0.12),i*110));
   const n=soldiers.filter(x=>x.awake).length;
   if(n===1){hint('Солдатик проснулся! Если мыши мешают, слепи снеговика-приманку: E или кнопка.',5);$('lureBtn').classList.add('pulse')}
   else if(n<3)hint('Проснулись '+n+' из 3.',3)}}
 if(L.id==='wake'&&soldiers.every(s=>s.awake))return finish(true);
 for(const l of lures)l.life-=dt;
 lures=lures.filter(l=>{if(l.life<=-0.6){scene.remove(l.g);return false}return true});
 timeLeft-=dt;if(timeLeft<=0)return finish(false,fin?'Наступил рассвет, и Мышиный король сбежал. Попробуй ещё раз.':yard?'Рассвело, а подарки так и остались у мышей.':'Наступил рассвет, а солдатики так и не проснулись.');
 if(hintT<90){hintT-=dt;if(hintT<=0)$('hint').classList.remove('show')}
}
function kingHit(t){const k=king;if(!k)return;k.crowns--;k.state='fall';k.tr=t;burst(k.x,2.2,k.z,0xffffff,60,5.5);burst(k.x,3,k.z,0xf2c14e,14,3);shock(k.x,k.z,0xffffff);shake(0.6,0.55);flashHit();popCrown(k.x,k.z);
 sfx.noise(0.3,0.25,1400);sfx.tone(1200,0.2,'square',0.12,600);
 if(k.pr&&k.pr.b){oneShot(k.pr.b,2.4,THREE.LoopPingPong);k.t=2*k.pr.b.d/2.4+0.2}else k.t=2.2;
 hint(k.crowns>0?'Попадание! Король рухнул в снег и потерял корону. Осталось '+k.crowns+'.':'Последняя корона! Король повержен!',4)}

function fmt(s){s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function getRecord(id){try{return JSON.parse(localStorage.getItem('st_rec_'+id))||{}}catch(e){return{}}}
function saveRecord(id,t,st){const r=getRecord(id);if(!r.t||t<r.t)r.t=t;r.s=Math.max(r.s||0,st);try{localStorage.setItem('st_rec_'+id,JSON.stringify(r))}catch(e){}}
let nextLv=0,endWin=false;
const eggCount=m=>{const all=m?eggsOn(m):EGGS;return all.filter(e=>eggFound[e.id]).length+' из '+all.length};
function finish(win,why){if(ended)return;ended=true;state='end';stopAll();$('flash').classList.remove('on');endWin=win;
 const fin=L.id==='king',stars=!win?0:fin?(tPlay<100?3:tPlay<150?2:1):(spotted===0?3:spotted<=2?2:1);
 if(win)saveRecord(L.id,tPlay,stars);const rec=getRecord(L.id);
 $('eK').textContent=L.chap+': '+L.title;
 $('eTitle').textContent=!win?'Не вышло':fin?'Король повержен!':L.id==='yard'?'Подарки спасены':'Армия проснулась';
 $('eStars').textContent='★'.repeat(stars)+'☆'.repeat(3-stars);
 $('eTime').textContent=fmt(tPlay);$('eSeenL').textContent=fin?'Армия':'Замечен';$('eSeen').textContent=fin?aliveArmy()+' из 3':spotted;$('eBest').textContent=rec.t?fmt(rec.t):'—';
 $('eEgg').textContent=eggCount(L.map);
 $('eText').textContent=!win?why:fin?'Семь корон покатились по снегу, мыши разбежались по норкам. Рождество спасено, а Караганда спит спокойно.':
  L.id==='yard'?'Все подарки в санях. Но из-под ёлки уже доносится топот: идёт сам Мышиный король.':'Солдатики на ногах. Но мыши успели утащить подарки во двор — нужно их вернуть.';
 nextLv=!win?LV:fin?-1:LV+1;$('againBtn').textContent=!win?'Заново':fin?'В меню':LV===0?'Дальше: двор':'Дальше: финал';
 $('eBg').style.backgroundImage='url(assets/bg/'+(!win?'lose':fin?'win':LEVELS[LV+1].bg)+'.webp)';
 $('ovEnd').hidden=false;$('hint').classList.remove('show');$('eggCard').classList.remove('show');
 if(win){if(!playM('win',0.7))[523,659,784,1047].forEach((f,i)=>setTimeout(()=>sfx.tone(f,0.3,'triangle',0.12),i*140))}else if(!playM('lose',0.7))sfx.tone(260,0.8,'sawtooth',0.1,90)}

function showPair(pr,useB){if(!pr)return null;if(pr.a)pr.a.w.visible=!useB||!pr.b;if(pr.b)pr.b.w.visible=useB||!pr.a;return useB&&pr.b?pr.b:pr.a||pr.b}
function updateCam(dt,snap){if(!p)return;const halfW=Math.tan(cam.fov*Math.PI/360)*camDist*cam.aspect;const mx=Math.max(0,WX+1.5-halfW*0.92);
 const tx=Math.max(-mx,Math.min(mx,p.x)),tz=Math.max(-3.5,Math.min(4.2,p.z));
 const k=snap?1:Math.min(1,dt*3);camT.x+=(tx-camT.x)*k;camT.z+=(tz-camT.z)*k;
 cam.position.set(camT.x+camDir.x*camDist,camDir.y*camDist,camT.z+camDir.z*camDist);
 if(shakeT>0){shakeT-=dt;const a=shakeA*Math.max(0,shakeT/shakeD);cam.position.x+=rnd(-a,a);cam.position.y+=rnd(-a,a)*0.6;cam.position.z+=rnd(-a,a)}
 cam.lookAt(camT.x,0,camT.z-0.5)}
function draw(dt){
 const fin=L.id==='king';
 if(p){const hs=state==='play'?Math.hypot(p.vx,p.vz):0;heroG.position.set(p.x,heroRigs?0:Math.abs(Math.sin(clock*10))*0.06*Math.min(1,hs),p.z);heroG.rotation.y=p.h;
  if(state==='caught')heroG.rotation.z=Math.min(1.2,heroG.rotation.z+dt*3);
  if(heroRigs){const r=showPair(heroRigs,!(L.stealth&&sneaking()));runRig(r,hs,dt)}
  if(p.carry){const g=p.carry.g;g.position.set(p.x+Math.sin(p.h)*0.55,1.0,p.z+Math.cos(p.h)*0.55);g.rotation.y=p.h}}
 updateCam(dt,false);
 for(const m of mice){m.g.position.set(m.x,m.rigs?0:Math.abs(Math.sin(clock*11+m.ph))*0.06,m.z);m.g.rotation.y=m.h;
  if(m.rigs){const ch=m.state==='chase',ms=state!=='play'?0:ch?SP.chase:m.state==='track'?SP.track:m.state==='patrol'?SP.patrol:m.state==='lure'&&m.t>=3?SP.track:0;runRig(showPair(m.rigs,ch),ms,dt)}
  const ch=m.state==='chase';m.cone.material.color.setHex(ch?0xff5a4a:m.state==='track'?0xffb347:0xffe27a);m.cone.material.opacity=ch?0.42:0.3;
  m.cone.scale.setScalar(metel>0?0.5:1);m.ex.visible=ch;m.qu.visible=m.state==='track'||m.state==='lost'||m.state==='lure'}
 if(king){const k=king;k.g.position.set(k.x,0,k.z);k.g.rotation.y=k.h;k.ex.visible=k.state==='chase'||k.state==='startle';
  if(k.pr){if(k.state==='fall'){showPair(k.pr,true);if(k.pr.b&&k.pr.b.mixer)k.pr.b.mixer.update(dt)}
   else{const ks=state!=='play'||k.state==='wait'||k.state==='startle'||(k.state==='lure'&&k.t<3)?0:SP.king+(3-k.crowns)*0.25;runRig(showPair(k.pr,false),ks,dt)}}
  else k.body.rotation.z=k.state==='fall'?Math.min(1.4,k.body.rotation.z+dt*4):0}
 for(const b of balls){if(!b.m){b.m=mesh(new THREE.SphereGeometry(0.2,10,8),M.white,0,0,0,false);scene.add(b.m)}
  const u=Math.max(0,Math.min(1,b.t/b.dur)),tx=b.to.x,tz=b.to.z;b.m.visible=b.t<b.dur;b.m.position.set(b.sx+(tx-b.sx)*u,b.sy+Math.sin(u*Math.PI)*1.2+(2.2-b.sy)*u,b.sz+(tz-b.sz)*u)}
 balls=balls.filter(b=>{if(b.t>b.dur+0.1){if(b.m)scene.remove(b.m);return false}return true});
 for(const c of pops){c.t+=dt;c.m.position.y+=dt*2.2;c.m.material.opacity=Math.max(0,1-c.t/1.6);c.m.material.rotation+=dt*3}
 pops=pops.filter(c=>{if(c.t>1.6){scene.remove(c.m);return false}return true});
 for(const b of bursts){b.t+=dt;for(let i=0;i<b.n;i++){b.v[i*3+1]-=9*dt;b.pos[i*3]+=b.v[i*3]*dt;b.pos[i*3+1]=Math.max(0.03,b.pos[i*3+1]+b.v[i*3+1]*dt);b.pos[i*3+2]+=b.v[i*3+2]*dt}
  b.m.geometry.attributes.position.needsUpdate=true;b.m.material.opacity=Math.max(0,1-b.t/1.1)}
 bursts=bursts.filter(b=>{if(b.t>1.1){scene.remove(b.m);b.m.geometry.dispose();return false}return true});
 for(const s of shocks){s.t+=dt;s.m.scale.setScalar(1+s.t*9);s.m.material.opacity=Math.max(0,0.9-s.t*1.8)}
 shocks.splice(0,shocks.length,...shocks.filter(s=>{if(s.t>0.5){scene.remove(s.m);return false}return true}));
 if(houseG.visible){bulbs.forEach((b,i)=>b.visible=Math.sin(clock*2+i*1.7)>-0.6);
  trainA+=dt*0.32;train.forEach((w,i)=>{const a=trainA-i*0.36;w.position.set(T.x+Math.cos(a)*2.25,0,T.z+Math.sin(a)*2.25);w.rotation.y=-a})}
 if(yardG.visible){fireFx.flames.forEach((f,i)=>{f.scale.set(1+Math.sin(clock*13+i)*0.12,1+Math.sin(clock*9+i*2)*0.25,1+Math.cos(clock*11+i)*0.12);f.rotation.y+=dt*(i+1)});
  fireFx.light.intensity=1.3+Math.sin(clock*17)*0.15+Math.sin(clock*7.3)*0.15;const ep=fireFx.ep;
  for(let i=0;i<ep.length;i+=3){ep[i+1]+=dt*(1.2+(i%5)*0.2);ep[i]+=Math.sin(clock*3+i)*dt*0.2;if(ep[i+1]>4){ep[i+1]=1.2;ep[i]=rnd(-0.3,0.3);ep[i+2]=rnd(-0.3,0.3)}}
  fireFx.emb.geometry.attributes.position.needsUpdate=true;
  sledRing.visible=!!(p&&p.carry);sledRing.material.emissiveIntensity=1+Math.sin(clock*5)*0.6;
  for(const g of gifts)if(g.st==='lie'){g.beam.material.opacity=0.12+Math.sin(clock*3+g.x)*0.06;g.body.rotation.y+=dt*0.6}}
 for(const t of trenches)if(t.st==='empty')t.ring.material.emissiveIntensity=1+Math.sin(clock*4)*0.6;
 for(const m of eggMarks)if(m.s.visible){const s=0.75+Math.sin(clock*3+m.ph)*0.2;m.s.scale.set(s,s,1);m.s.material.opacity=0.65+Math.sin(clock*3+m.ph)*0.3}
 for(let i=0;i<MAXP;i++){const q=PR[i],a=q.seq<0?1:(clock-q.born)/q.life,s=q.seq<0||a>=1?0:Math.min(1,(1-a)*1.6);
  dummy.position.set(q.x,0.02,q.z);dummy.rotation.set(-Math.PI/2,0,-q.h);dummy.scale.set(s*(q.k||1),s*1.7*(q.k||1),s);dummy.updateMatrix();prMesh.setMatrixAt(i,dummy.matrix)}
 prMesh.instanceMatrix.needsUpdate=true;
 for(const s of soldiers){if(!s.g.visible)continue;let y=0;if(s.cheer>0){s.cheer-=dt;y=Math.abs(Math.sin(s.cheer*12))*0.4}
  s.yo+=(s.yT-s.yo)*Math.min(1,dt*7);s.g.position.set(s.x,y+s.yo,s.z);if(fin)s.g.rotation.y=s.h;
  if(s.pr){const r=showPair(s.pr,s.moving&&state==='play');runRig(r,s.moving?s.spd:0,dt)}else if(s.rig&&s.rig.mixer)s.rig.mixer.update(dt);
  if(s.mode==='wake'){s.t+=dt;if(!s.rig||!s.rig.act||s.t>s.rig.d/1.2+0.3)soldierLook(s,'stand')}
  if(s.st==='die'){s.t+=dt;if(s.t>1.9){s.yT=-2.4;if(s.t>2.8){s.st='dead';s.g.visible=false}}}
  if(!s.awake&&L.id==='wake'){s.ring.scale.setScalar(1+Math.sin(clock*3)*0.06);s.zz.position.y=2.2+Math.sin(clock*2)*0.15;
   if(Math.abs(s.p-s.lp)>0.01){s.lp=s.p;s.prog.geometry.dispose();s.prog.geometry=new THREE.RingGeometry(0.85,1.0,40,1,0,Math.max(0.001,s.p*Math.PI*2))}}}
 for(const l of lures){l.sc=Math.min(1,l.sc+dt*4);l.g.scale.setScalar(l.life<0?Math.max(0.01,1+l.life*1.6):l.sc)}
 const fs=metel>0?7:1.1,wind=metel>0?5:0.3;
 for(let i=0;i<flN;i++){flPos[i*3+1]-=dt*fs;flPos[i*3]+=dt*wind*(0.6+Math.sin(i)*0.4);if(flPos[i*3+1]<0){flPos[i*3+1]=9;flPos[i*3]=(Math.random()-0.5)*44}if(flPos[i*3]>22)flPos[i*3]-=44}
 flGeo.attributes.position.needsUpdate=true;flMat.size=metel>0?0.22:0.12;flMat.opacity=metel>0?0.95:0.55;
 if(eggT>0){eggT-=dt;if(eggT<=0)$('eggCard').classList.remove('show')}
 if(state==='play')updateHud()}
function updateHud(){const fin=L.id==='king';
 const n=fin?(king?king.crowns:3):L.id==='yard'?delivered:soldiers.filter(s=>s.awake).length,tot=L.id==='yard'?(L.gifts||[]).length:3;
 $('hGoal').textContent=fin?n+' из 3':n+' из '+tot;$('goalN').textContent=fin?'корон: '+n:n+' из '+tot;
 $('hArmy').textContent=aliveArmy()+' из 3';$('hEgg').textContent=eggCount(L.map);
 $('hTime').textContent=fmt(timeLeft);$('pTime').classList.toggle('warn',timeLeft<20);
 $('hMetel').textContent=metel>0?'сейчас':Math.ceil(metelNext)+' с';$('pMetel').classList.toggle('warn',metel>0||metelNext<4);
 $('hLure').textContent=lureN}

function resize(){const w=wrap.clientWidth,h=wrap.clientHeight,a=w/h;renderer.setSize(w,h,false);cam.aspect=a;camDist=a>1.2?31:Math.min(50,31*1.3/a);cam.updateProjectionMatrix();updateCam(0,true)}
const ro=new ResizeObserver(resize);ro.observe(wrap);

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
function startMenuMusic(){if(state==='menu'&&MUS.menu.paused)playM('menu',0.5)}
addEventListener('pointerdown',startMenuMusic);addEventListener('keydown',startMenuMusic);
const tune=[440,0,523,0,494,440,0,392,440,0,330,0,392,349,330,0];
function frame(now){requestAnimationFrame(frame);const dt=Math.min(0.05,(now-last)/1000);last=now;
 if(state==='play'){acc+=dt;while(acc>=1/60&&state==='play'){update(1/60);acc-=1/60}
  if(L.stealth){const chasing=mice.some(m=>m.state==='chase');fade('stealth',chasing?0.08:0.45,dt);fade('chase',chasing?0.55:0,dt)}
  if(!ok(L.music)){musT-=dt;if(musT<=0){const f=tune[note++%tune.length];if(f){sfx.tone(f,0.6,'sine',0.04);if(note%4===1)sfx.tone(f/2,1.2,'triangle',0.035)}musT=0.42}}}
 else{clock+=dt;if(state==='caught'){caughtT-=dt;if(caughtT<=0)finish(false,caughtWhy)}}
 draw(dt);renderer.render(scene,cam)}

/* ---------- меню, загрузочный экран, пауза ---------- */
const ICONS={walk:'<path d="M14 30c3-8 9-8 12 0M10 16a4 4 0 1 0 0.1 0M30 12a4 4 0 1 0 0.1 0"/>',prints:'<ellipse cx="13" cy="28" rx="4" ry="6"/><ellipse cx="25" cy="18" rx="4" ry="6"/><ellipse cx="13" cy="9" rx="3" ry="4.5"/>',
 ice:'<path d="M20 4v32M6 12l28 16M34 12L6 28"/><circle cx="20" cy="20" r="5"/>',eye:'<path d="M4 20c6-10 26-10 32 0c-6 10-26 10-32 0z"/><circle cx="20" cy="20" r="5"/>',
 gift:'<rect x="7" y="16" width="26" height="18" rx="2"/><path d="M5 11h30v5H5zM20 11v23M20 11c-4-7-11-5-8 0M20 11c4-7 11-5 8 0"/>',
 trench:'<path d="M4 28c4-8 28-8 32 0"/><path d="M10 27c3-4 17-4 20 0"/><path d="M26 22V8l7 3-7 3"/>'};
const howHTML=i=>HOW[i].map(c=>'<li><svg viewBox="0 0 40 40" aria-hidden="true">'+ICONS[c[2]]+'</svg><b>'+c[0]+'</b><span>'+c[1]+'</span></li>').join('');
function setHeroBg(n){$('sBg').style.backgroundImage='url(assets/bg/'+n+'.webp)';const v=$('sVid');v.classList.remove('on');
 v.onloadeddata=()=>{v.classList.add('on');try{const pr=v.play();if(pr)pr.catch(()=>{})}catch(e){}};v.onerror=()=>v.classList.remove('on');
 if(n==='yard'){v.removeAttribute('src');v.load();return}v.src='assets/bg/'+n+'.mp4'}
function renderTickets(){$('tickets').innerHTML=LEVELS.map((d,i)=>{const r=getRecord(d.id);
 return '<button class="ticket'+(i===LV?' on':'')+'" data-l="'+i+'" type="button" aria-pressed="'+(i===LV)+'"><span class="tn">'+(i+1)+'</span><span class="tt"><b>'+d.title+'</b><span class="td">'+d.menu+'</span><em>'+
  (r.t?'★'.repeat(r.s||0)+'☆'.repeat(3-(r.s||0))+'  рекорд '+fmt(r.t):'ещё не пройден')+'</em></span></button>'}).join('')}
function drawer(t){const P=$('drawerBody');$('drawerTitle').textContent={how:'Как играть',records:'Рекорды и находки',about:'Об игре'}[t];
 if(t==='how')P.innerHTML=LEVELS.map((d,i)=>'<h4>'+d.chap+'. '+d.title+'</h4><ul class="howList mini">'+howHTML(i)+'</ul>').join('');
 else if(t==='records')P.innerHTML='<table class="rec"><thead><tr><th>Уровень</th><th>Звёзды</th><th>Лучшее время</th></tr></thead><tbody>'+LEVELS.map(d=>{const r=getRecord(d.id);return '<tr><td>'+d.title+'</td><td class="st">'+(r.s?'★'.repeat(r.s)+'☆'.repeat(3-r.s):'—')+'</td><td>'+(r.t?fmt(r.t):'—')+'</td></tr>'}).join('')+'</tbody></table>'+
  '<h4>Находки: '+eggCount()+'</h4><ul class="eggList">'+EGGS.map(e=>eggFound[e.id]?'<li class="got"><b>'+e.t+'</b><span>'+e.d+'</span></li>':'<li><b>Не найдено</b><span>'+(e.map==='house'?'Где-то в доме':'Где-то во дворе')+'. Ищи золотые искры.</span></li>').join('')+'</ul><p class="note">Рекорды и находки хранятся в этом браузере.</p>';
 else P.innerHTML='<p class="about">«Следы на снегу» — рождественский стелс по мотивам сказки Гофмана «Щелкунчик и Мышиный король». Зимняя ночь в Караганде: за окном терриконы, во дворе пятиэтажки на Ерубаева горка-террикон и вагонетка с углём.</p><p class="about"><b>Тема:</b> Щелкунчик и Мышиный король. <b>Твист:</b> всё решает снег. Следы выдают героя, лёд их обрывает, у батареи и костра они тают, метель заметает всё, а в финале солдатики сидят в снежных окопах.</p><p class="about">В игре спрятано '+EGGS.length+' находок о Караганде и Казахстане. Ищи золотые искры.</p><p class="about">Сделано за 56 часов на Рождественском геймдев-хакатоне Terricon Valley, 2026. Модели Kenney (CC0) и собственные, полный список источников в README.</p>';
 $('drawer').hidden=false;$('drawerX').focus()}
function selectLevel(i){LV=i;const d=LEVELS[i];setHeroBg(d.bg);renderTickets();$('playBtn').textContent=i===2?'В бой':'Играть'}
function showMenu(i){['ovEnd','ovLoad','ovPause'].forEach(k=>$(k).hidden=true);$('drawer').hidden=true;$('ovStart').hidden=false;selectLevel(i);LV=i;L=LEVELS[i];setMap(L.map);state='menu';
 $('hint').classList.remove('show');$('eggCard').classList.remove('show');stopAll();playM('menu',0.5)}
let loadTok=0;
function showLoader(i){const tok=++loadTok;LV=i;L=LEVELS[i];state='load';stopAll();['ovStart','ovEnd','ovPause'].forEach(k=>$(k).hidden=true);
 $('lBg').style.backgroundImage='url(assets/bg/'+L.bg+'.webp)';$('lChap').textContent=L.chap;$('lTitle').textContent=L.title;$('lStory').textContent=L.intro;$('lTips').innerHTML=howHTML(i);
 const go=$('lGo'),steps=[...document.querySelectorAll('#lSteps i')];steps.forEach(s=>s.classList.remove('on'));go.disabled=true;go.textContent='Готовлю уровень…';$('lHint').hidden=true;$('ovLoad').hidden=false;
 playM('story',0.35);let k=0;
 const tick=()=>{if(tok!==loadTok||state!=='load')return;if(k<steps.length){steps[k++].classList.add('on');setTimeout(tick,150)}else{go.disabled=false;go.textContent='Начать';$('lHint').hidden=false;go.focus()}};
 setTimeout(()=>{if(tok!==loadTok)return;reset();try{renderer.compile(scene,cam)}catch(e){}tick()},60)}
function beginFromLoader(){if(state!=='load'||$('lGo').disabled)return;$('ovLoad').hidden=true;startLevel(LV,true)}
$('tickets').addEventListener('click',e=>{const b=e.target.closest('.ticket');if(!b)return;selectLevel(+b.dataset.l);L=LEVELS[LV];setMap(L.map)});
document.querySelector('.mLinks').addEventListener('click',e=>{const b=e.target.closest('button[data-t]');if(b)drawer(b.dataset.t)});
$('drawerX').addEventListener('click',()=>{$('drawer').hidden=true});
$('playBtn').textContent='Загрузка…';$('playBtn').disabled=true;selectLevel(0);
loadModels(()=>{applyModels();reset();state='menu';$('playBtn').disabled=false;selectLevel(LV)});
$('playBtn').addEventListener('click',()=>{sfx.init();try{sfx.ac&&sfx.ac.resume()}catch(e){}showLoader(LV)});
$('lGo').addEventListener('click',beginFromLoader);
$('againBtn').addEventListener('click',()=>{if(!endWin){$('ovEnd').hidden=true;startLevel(LV)}else if(nextLv<0)showMenu(0);else showLoader(nextLv)});
$('endMenuBtn').addEventListener('click',()=>showMenu(LV));
$('menuBtn').addEventListener('click',pause);
$('lureBtn').addEventListener('click',placeLure);
$('sneakBtn').addEventListener('click',()=>{sneakT=!sneakT;$('sneakBtn').classList.toggle('on',sneakT);$('sneakBtn').setAttribute('aria-pressed',sneakT)});
function pause(){if(state!=='play')return;state='pause';keys={};drag=null;for(const k in MUS)if(!MUS[k].paused){MUS[k].pause();MUS[k].wasOn=true}$('ovPause').hidden=false;$('resumeBtn').focus()}
function resume(){if(state!=='pause')return;$('ovPause').hidden=true;state='play';last=performance.now();for(const k in MUS)if(MUS[k].wasOn){MUS[k].wasOn=false;if(sfx.on){const pr=MUS[k].play();if(pr)pr.catch(()=>{})}}cv.focus()}
$('resumeBtn').addEventListener('click',resume);$('restartBtn').addEventListener('click',()=>{$('ovPause').hidden=true;startLevel(LV)});$('toMenuBtn').addEventListener('click',()=>showMenu(LV));
function toggleSound(){sfx.on=!sfx.on;const t='Звук: '+(sfx.on?'вкл':'выкл');$('muteBtn').textContent=t;$('menuSound').textContent=t;if(!sfx.on)stopAll();else if(state==='play'){playM(L.music,0.45);if(L.stealth)playM('chase',0)}else if(state==='menu')playM('menu',0.5);else if(state==='load')playM('story',0.35)}
$('muteBtn').addEventListener('click',toggleSound);$('menuSound').addEventListener('click',toggleSound);
addEventListener('keydown',e=>{if(state==='load'&&(e.code==='Enter'||e.code==='Space')){beginFromLoader();e.preventDefault();return}
 if(state==='menu'&&e.code==='Escape'){$('drawer').hidden=true;return}
 if(state==='pause'&&(e.code==='Escape'||e.code==='KeyP')){resume();e.preventDefault();return}
 if(state!=='play')return;if(e.code==='Escape'||e.code==='KeyP'){pause();e.preventDefault();return}if(e.code==='KeyE'){placeLure();e.preventDefault();return}
 if(/^(Arrow|Key[WASD]|Shift)/.test(e.code)){keys[e.code]=true;e.preventDefault()}});
addEventListener('keyup',e=>{keys[e.code]=false});
addEventListener('blur',()=>{keys={}});
cv.addEventListener('pointerdown',e=>{if(state!=='play')return;drag={x:e.clientX,y:e.clientY,dx:0,dz:0};try{cv.setPointerCapture(e.pointerId)}catch(err){}});
cv.addEventListener('pointermove',e=>{if(!drag)return;const c=v=>Math.max(-1,Math.min(1,v));drag.dx=c((e.clientX-drag.x)/60);drag.dz=c((e.clientY-drag.y)/60)});
const endDrag=()=>{drag=null};cv.addEventListener('pointerup',endDrag);cv.addEventListener('pointercancel',endDrag);
if(DBG)window.__g={sim(dir,n){keys={};if(dir)(Array.isArray(dir)?dir:[dir]).forEach(d=>keys[d]=true);for(let i=0;i<n&&state==='play';i++)update(1/60);keys={};return state},
 tp(x,z){p.x=x;p.z=z;p.vx=p.vz=0},st(){return{state,p:{x:+p.x.toFixed(2),z:+p.z.toFixed(2)},king:king&&{x:+king.x.toFixed(1),z:+king.z.toFixed(1),st:king.state,cr:king.crowns},
  sold:soldiers.map(s=>s.st),tr:trenches.map(t=>t.st),gifts:gifts.map(g=>g.st),delivered,eggs:Object.keys(eggFound).length,mice:mice.map(m=>m.state)}},
 frames(n){for(let i=0;i<n;i++){clock+=1/60;draw(1/60)}renderer.render(scene,cam)},lv(i){showLoader(i)},start(){beginFromLoader()},obs:()=>OBS,clearEggs(){eggFound={};eggMarks.forEach(m=>m.s.visible=true)}};
for(const m of eggMarks)if(eggFound[m.e.id])m.s.visible=false;
reset();state='menu';resize();requestAnimationFrame(frame);
}
