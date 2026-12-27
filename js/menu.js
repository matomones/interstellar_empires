const show=(id,anim)=>{
  for(const s of ["menu","system","galaxy","hud","testPlanets"])$(s).hidden=s!==id;playing=id==="hud";
  if(anim)for(const el of id==="hud"?[$(id)]:[$(id),cv])el.animate([{transform:`scale(${anim})`,opacity:0},{transform:"none",opacity:1}],{duration:350,easing:"ease-out"});
};
let lock=0;
const ready=()=>{if(Date.now()<lock)return false;lock=Date.now()+600;return true};
// sz = Zoom im Sonnensystem, focus = angeflogener Planet
let selected=null,armed=0,sz=1,focus=null,flying=false,clock=0,before=0;
const locked=p=>p.needsRocket&&!has(S,"rocket");
const small=()=>Math.min(innerWidth,innerHeight);
function select(o){
  selected=o.k;$("title").textContent=locked(o.p)?o.p.name+": Du brauchst eine Rakete":"Planet: "+o.p.name;
  $("land").disabled=locked(o.p);
  planets.forEach(q=>q.b.classList.toggle("sel",q===o));
}
const planets=Object.entries(PLANETS).map(([k,p],i)=>{
  const b=document.createElement("button");
  b.innerHTML=`<canvas></canvas><span>${p.name}</span>`;
  const o={k,b,p,a:i*2.1,x:0,y:0,dirty:true};
  b.onclick=()=>select(o);
  $("orbits").appendChild(b);return o;
});
const sun=new Image();sun.src="textures/planeten/Sonne.png";sun.alt="Sonne";sun.style.cssText="position:absolute;translate:-50% -50%";$("orbits").appendChild(sun);
function land(o){
  pendingTerrainTiles.clear();S.planet=o.k;flying=false;buildBar();tool=null;camX=camY=.5;zoom=fit()*.65;show("hud",1);ui();lock=Date.now()+300;
}
function leavePlanet(){
  if(!ready())return;
  pendingTerrainTiles.clear();save();focus=planets.find(o=>o.k===S.planet);sz=.5*small()/focus.p.size;select(focus);show("system");
}
function zoomSystem(f,x,y){
  if(f<1&&sz<=1){if(ready())show("galaxy",2);return}
  // Beim ersten Reinzoomen den Planeten unter dem Zeiger anvisieren
  if(f>1&&sz<=1.05){focus=planets.reduce((a,o)=>Math.hypot(o.x-x,o.y-y)<Math.hypot(a.x-x,a.y-y)?o:a);select(focus)}
  sz=Math.max(1,sz*f);
  if(sz===1)lock=Date.now()+350;
  if(!focus)return;
  const max=(locked(focus.p)?.4:.55)*small()/focus.p.size;
  if(sz>=max){sz=max;if(!locked(focus.p))land(focus)}
}
function orbit(t){
  requestAnimationFrame(orbit);
  // Nur in der Gesamtansicht drehen sich die Planeten weiter
  if(sz<=1.05)clock+=Math.min(t-before,50);before=t;
  if($("system").hidden)return;
  // Höchstens ein Planet pro Bild, damit nichts ruckelt
  const next=planets.find(o=>o.dirty);if(next)next.dirty=!paintPlanet(next.b.firstChild,next.k);
  if(flying)zoomSystem(1.07,0,0);
  const at=o=>{const w=o.a+clock*.00004/o.p.orbit;return[Math.cos(w)*o.p.orbit*.45*innerWidth,Math.sin(w)*o.p.orbit*.34*innerHeight]};
  const follow=focus?Math.min(1,(sz-1)/1.5):0,[fx,fy]=focus?at(focus):[0,0];
  const place=(el,px,py)=>{el.style.left=px+"px";el.style.top=py+"px"};
  const cx=innerWidth/2-fx*follow*sz,cy=innerHeight/2-fy*follow*sz;
  for(const o of planets){
    const[x,y]=at(o);o.x=cx+x*sz;o.y=cy+y*sz;
    place(o.b,o.x,o.y);const view=o.b.firstChild,r=o.p.radius,w=o.p.size*sz*planetExtent(o.k)/r;
    view.style.width=view.style.height=w+"px";
  }
  place(sun,cx,cy);sun.width=90*sz;
}
// Mausrad oder zwei Finger: Faktor über 1 heißt näher ran
function onZoom(el,cb){
  el.addEventListener("wheel",e=>{e.preventDefault();cb(e.deltaY<0?1.15:1/1.15,e.clientX,e.clientY)},{passive:false});
  let last=0;
  el.addEventListener("touchmove",e=>{
    if(e.touches.length!==2)return;const[a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(last)cb(d/last,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);last=d;
  });
  el.addEventListener("touchend",()=>last=0);
}
onZoom($("system"),zoomSystem);
onZoom($("galaxy"),f=>{if(f>1&&ready()){sz=1;show("system",.3)}});
for(const[name,x,y]of[["Sonnensystem",48,55],["Alpha Centauri",70,35],["Sirius",24,30],["Vega",78,72],["Kepler-452",20,74]]){
  const b=document.createElement("button"),home=name==="Sonnensystem";
  b.innerHTML=`<img src="textures/planeten/Sonne.png" width="${home?48:28}" alt=""><br>${name}`;
  b.style.cssText=`left:${x}%;top:${y}%`;if(!home)b.style.filter=`hue-rotate(${x*5}deg)`;
  b.onclick=()=>{if(home){sz=1;show("system",.3)}else $("gtitle").textContent=name+": nur mit dem Sternenschiff"};
  $("galaxy").appendChild(b);
}
$("play").onclick=()=>{sz=1;flying=false;show("system")};
$("testPlanetsOpen").onclick=()=>show("testPlanets");
$("testBack").onclick=()=>show("menu");
planets.forEach(o=>{
  const b=document.createElement("button");
  b.innerHTML=`<img src="textures/planeten/${o.p.img}.png" alt=""><span>${o.p.name}</span>`;
  b.onclick=()=>{focus=o;selected=o.k;land(o)};
  $("testChoices").appendChild(b);
});
$("back").onclick=()=>show("menu");
$("leave").onclick=leavePlanet;
$("land").onclick=()=>{focus=planets.find(o=>o.k===selected);flying=true};
$("wipe").onclick=()=>{
  const label=$("wipe").lastChild;
  if(Date.now()>armed){armed=Date.now()+3000;label.textContent="Nochmal tippen";return}
  armed=0;S=fresh();terrainRenderCache.clear();pendingTerrainTiles.clear();buildingMaps.clear();gridIndex.clear();buildingGroupsCache.clear();buildingTileCaches.clear();planets.forEach(o=>o.dirty=true);save();label.textContent="Gelöscht";
};
let last=Date.now(),n=0;
setInterval(()=>{const now=Date.now();produce(Math.min((now-last)/1000,2));last=now;if(playing)ui();if(++n%20===0)save()},250);
addEventListener("pagehide",save);
draw();requestAnimationFrame(orbit);
