{
const cv=document.getElementById('snowfx'),c=cv.getContext('2d');
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
let W=0,H=0,flakes=[],next=12,burst=0;
function size(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;c.setTransform(d,0,0,d,0,0)}
addEventListener('resize',size);size();
function flake(top){const r=1+Math.random()*3.2;return{x:Math.random()*W,y:top?-10:Math.random()*H,r,vy:12+r*9,ph:Math.random()*6,sw:8+Math.random()*16,a:0.35+Math.random()*0.5}}
for(let i=0;i<40;i++)flakes.push(flake(false));
let last=performance.now();
function tick(now){requestAnimationFrame(tick);const dt=Math.min(0.05,(now-last)/1000);last=now;
 next-=dt;if(next<=0){burst=6;next=25+Math.random()*20}
 if(burst>0){burst-=dt;if(flakes.length<220&&Math.random()<0.9)for(let i=0;i<3;i++)flakes.push(flake(true))}
 c.clearRect(0,0,W,H);
 for(const f of flakes){f.y+=f.vy*dt;f.ph+=dt;const x=f.x+Math.sin(f.ph)*f.sw;
  c.globalAlpha=f.a;c.fillStyle='#fff';c.beginPath();c.arc(x,f.y,f.r,0,6.283);c.fill()}
 flakes=flakes.filter(f=>f.y<H+10||(burst<=0&&false));
 while(flakes.length<40)flakes.push(flake(true))}
if(!still)requestAnimationFrame(tick);
}
