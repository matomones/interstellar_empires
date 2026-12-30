let hudTransition=null;
const show=(id,anim,fadeHudOut=false)=>{
  if(hudTransition){hudTransition.cancel();hudTransition=null}
  const hud=$("hud");
  for(const s of ["menu","system","galaxy","hud","testPlanets"])$(s).hidden=s!==id&&!(fadeHudOut&&s==="hud");
  playing=id==="hud";
  if(fadeHudOut){
    const transition=hud.animate([{opacity:1},{opacity:0}],{duration:450,easing:"ease-out"});
    hudTransition=transition;
    for(const el of [$("card"),document.querySelector("#system .row")])
      el.animate([{opacity:0},{opacity:1}],{duration:450,easing:"ease-out"});
    transition.onfinish=()=>{
      if(hudTransition!==transition)return;
      hud.hidden=true;hud.style.opacity="";hudTransition=null;
    };
  }else if(anim){
    for(const el of id==="hud"?[hud]:[$(id),cv]){
      const transition=el.animate([{transform:`scale(${anim})`,opacity:0},{transform:"none",opacity:1}],{duration:id==="hud"?550:350,easing:"ease-out"});
      if(el===hud){
        hudTransition=transition;
        transition.onfinish=()=>{if(hudTransition===transition)hudTransition=null};
      }
    }
  }
};
let lock=0;
const ready=()=>{if(Date.now()<lock)return false;lock=Date.now()+600;return true};
// sz = Zoom im Sonnensystem, focus = angeflogener Planet
let armed=0,sz=1,targetSz=1,focus=null,landingTarget=null,returnZoom=1,clock=0,before=0,cameraFocusX=0,cameraFocusY=0;
let currentSystem=Object.keys(SYSTEMS)[0];
const visible=()=>planets.filter(o=>o.p.system===currentSystem);
function openSystem(id){
  currentSystem=id;sz=targetSz=1;focus=landingTarget=null;cameraFocusX=cameraFocusY=0;
  for(const o of planets){const off=o.p.system!==id;for(const e of[o.b,o.ring,o.shadow])if(e)e.style.display=off?"none":""}
}
const locked=p=>!S.cheats.planets&&p.needsRocket&&!has(S,"rocket");
const small=()=>Math.min(innerWidth,innerHeight);
function select(o){
  planets.forEach(q=>q.b.classList.toggle("sel",q===o));
}
const planets=Object.entries(PLANETS).map(([k,p],i)=>{
  const b=document.createElement("button");
  b.innerHTML=`<canvas></canvas><span>${p.name}</span>`;
  const o={k,b,p,a:i*2.1,x:0,y:0,dirty:true};
  b.onclick=()=>select(o);
  $("orbits").appendChild(b);return o;
});
const V=SETTINGS.systemView;
const el=(parent,css,first)=>{const d=document.createElement("div");d.style.cssText="position:absolute;pointer-events:none;"+css;parent[first?"prepend":"appendChild"](d);return d};
for(const o of planets)if(o.p.orbit){
  o.shadow=el($("orbits"),"transform-origin:0 50%;",true);
  o.ring=el($("orbits"),`translate:-50% -50%;border-radius:50%;border:1px solid rgba(160,190,255,${V.orbitAlpha});`,true);
  o.night=el(o.b,"left:50%;top:50%;translate:-50% -50%;border-radius:50%;");
}
function card(){
  const c=$("card");c.hidden=!focus||targetSz<=1;if(c.hidden)return;
  const info=PLANETS[focus.k],res=Object.keys(RES).filter(r=>info.resources[r]>0).map(r=>`<p><img class="mini" src="textures/${RES[r][1]}.png" alt=""> ${RES[r][0]}: ${info.resources[r]} %</p>`).join("")||"<p>keine</p>";
  const temperatureColor=value=>{
    const c=value.replace(",", ".").replace("−","-").replace(/[^\d.-]/g,""),t=Number(c);
    if(!Number.isFinite(t))return "#fff";
    const mix=(a,b,f)=>"#"+[0,2,4].map(i=>Math.round(parseInt(a.slice(i+1,i+3),16)+(parseInt(b.slice(i+1,i+3),16)-parseInt(a.slice(i+1,i+3),16))*f).toString(16).padStart(2,"0")).join("");
    if(t<=-100)return mix("#91dcff","#91dcff",0);
    if(t<20)return mix("#91dcff","#78df72",(t+100)/120);
    if(t<40)return mix("#78df72","#ffad32",(t-20)/20);
    return "#ff4a3d";
  };
  const data=Object.entries(info.data||{}).map(([n,v])=>n==="Temperatur"?`<p>Temperatur: <span style="color:${temperatureColor(v)}">${v}</span></p>`:`<p>${n}: ${v}</p>`).join("");
  c.innerHTML=`<h3>${focus.p.name}</h3><p>${info.type}</p><hr><p>Ressourcenwerte:</p>${res}<hr><p>Größe: ${info.sizeClass||"?"}</p>${info.au?`<p>Abstand: ${info.au.toLocaleString("de-DE")} AE</p><p>Solarleistung: ${Math.round(sunFactor(focus.k)*100)} %</p>`:""}${data}`;
  c.prepend(planetImage(focus.k));
}
const orbitPosition=o=>{
  if(!o.p.orbit)return[0,0];
  const w=o.a+clock*.00004/o.p.orbit;
  return[Math.cos(w)*(50+o.p.orbit*.45*innerWidth),Math.sin(w)*(50+o.p.orbit*.34*innerHeight)];
};
function land(o){
  returnZoom=$("system").hidden?1:sz;
  if(o.p.system!==currentSystem)openSystem(o.p.system);
  pendingTerrainTiles.clear();S.planet=o.k;landingTarget=null;buildBar();tool=null;camX=camY=.5;zoom=fit()*SETTINGS.camera.initialPlanetZoom;show("hud",1);ui();lock=Date.now()+300;
}
function leavePlanet(){
  if(!ready())return;
  pendingTerrainTiles.clear();save();focus=planets.find(o=>o.k===S.planet);sz=targetSz=returnZoom;
  [cameraFocusX,cameraFocusY]=orbitPosition(focus);landingTarget=null;select(focus);show("system",null,true);card();
}
function planetAt(x,y){
  const element=document.elementFromPoint(x,y),button=element&&element.closest("#orbits button");
  return planets.find(o=>o.b===button)||null;
}
function zoomSystem(f,x,y,retarget=true){
  if(f<1&&sz<=1.05&&targetSz<=1.05){if(ready())show("galaxy",2);return}
  if(f>1&&retarget){
    const hovered=planetAt(x,y);
    if(hovered&&hovered!==focus){focus=hovered;select(focus)}
    else if(!hovered&&sz<=1.05&&targetSz<=1.05){
      focus=visible().reduce((a,o)=>Math.hypot(o.x-x,o.y-y)<Math.hypot(a.x-x,a.y-y)?o:a);select(focus);
    }
  }
  targetSz=Math.max(1,targetSz*f);
  card();
  if(targetSz===1)lock=Date.now()+350;
  if(!focus)return;
  const max=(locked(focus.p)?.4:.55)*small()/focus.p.size;
  if(targetSz>=max){
    targetSz=max;
    landingTarget=locked(focus.p)?null:focus;
  }else landingTarget=null;
}
let painted=0;
function orbit(t){
  requestAnimationFrame(orbit);
  // Nur in der Gesamtansicht drehen sich die Planeten weiter
  const dt=Math.min(Math.max(t-before,0),50);
  if(sz<=1.05)clock+=dt;before=t;
  if($("system").hidden)return;
  // Höchstens ein Planet pro Bild, damit nichts ruckelt
  // Reihum, damit ein noch ladender Planet die anderen nicht blockiert
  let next=null;
  for(let i=1;i<=planets.length&&!next;i++){const o=planets[(painted+i)%planets.length];if(o.dirty){next=o;painted=(painted+i)%planets.length}}
  if(next){
    const ready=paintPlanet(next.b.firstChild,next.k);
    next.dirty=false;
    if(!ready)setTimeout(()=>{next.dirty=true},pool.active?150:0);
  }
  const zoomEase=1-Math.exp(-dt/100);
  sz+=(targetSz-sz)*zoomEase;
  if(Math.abs(targetSz-sz)<.001)sz=targetSz;
  const at=orbitPosition;
  const [targetX,targetY]=focus?at(focus):[0,0],focusEase=1-Math.exp(-dt/120);
  cameraFocusX+=(targetX-cameraFocusX)*focusEase;cameraFocusY+=(targetY-cameraFocusY)*focusEase;
  const follow=focus?Math.min(1,Math.max(0,(sz-1)/1.5)):0;
  const place=(el,px,py)=>{el.style.left=px+"px";el.style.top=py+"px"};
  const cx=innerWidth/2-cameraFocusX*follow*sz,cy=innerHeight/2-cameraFocusY*follow*sz;
  const zoomedLabel=focus&&Math.max(sz,targetSz)>1.05?focus:null;
  for(const o of visible()){
    const inaccessible=locked(o.p);
    o.b.classList.toggle("locked",inaccessible);
    if(o.b.title)o.b.removeAttribute("title");
    const[x,y]=at(o);o.x=cx+x*sz;o.y=cy+y*sz;
    place(o.b,o.x,o.y);const view=o.b.firstChild,r=o.p.radius,w=o.p.size*sz*planetExtent(o.k)/r;
    view.style.width=view.style.height=w+"px";
    if(!o.p.orbit){o.b.style.zIndex=1000;view.style.filter=`drop-shadow(0 0 ${V.sunGlow*sz}px #ff9d1a)`;continue}
    // Tiefe: vorne größer, hinten kleiner; Schatten zeigt von der Sonne weg
    const ry=50+o.p.orbit*.34*innerHeight,depth=1+V.depthScale*(y/ry)*(1-follow),d=o.p.size*sz*depth,angle=Math.atan2(y,x);
    view.style.width=view.style.height=w*depth+"px";o.b.style.zIndex=1000+Math.round(y);
    o.night.style.width=o.night.style.height=d+"px";
    o.night.style.background=`linear-gradient(${angle+Math.PI/2}rad,transparent 35%,rgba(0,0,12,${V.nightAlpha}) 75%)`;
    place(o.shadow,o.x,o.y-d/2);o.shadow.style.width=d*V.shadowLength+"px";o.shadow.style.height=d+"px";o.shadow.style.transform=`rotate(${angle}rad)`;
    o.shadow.style.background=`linear-gradient(90deg,rgba(0,0,0,${V.shadowAlpha}),transparent)`;o.shadow.style.clipPath="polygon(0 8%,100% 30%,100% 70%,0 92%)";
    place(o.ring,cx,cy);o.ring.style.width=2*(50+o.p.orbit*.45*innerWidth)*sz+"px";o.ring.style.height=2*ry*sz+"px";
    o.b.classList.toggle("zoomed",o===zoomedLabel);
  }
  if(landingTarget&&sz>=targetSz*.85){const target=landingTarget;land(target);return}
}
// Mausrad oder zwei Finger: Faktor über 1 heißt näher ran
function onZoom(el,cb){
  el.addEventListener("wheel",e=>{e.preventDefault();cb(e.deltaY<0?SETTINGS.camera.systemWheelStep:1/SETTINGS.camera.systemWheelStep,e.clientX,e.clientY)},{passive:false});
  let last=0;
  el.addEventListener("touchmove",e=>{
    if(e.touches.length!==2)return;const[a,b]=e.touches,d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);
    if(last)cb(d/last,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2);last=d;
  });
  el.addEventListener("touchend",()=>last=0);
}
onZoom($("system"),zoomSystem);
onZoom($("galaxy"),f=>{if(f>1&&ready()){sz=targetSz=1;focus=null;landingTarget=null;cameraFocusX=cameraFocusY=0;show("system",.3);card()}});
for(const[id,sys]of Object.entries(SYSTEMS)){
  const b=document.createElement("button"),n=Object.keys(sys.planets).length;
  b.innerHTML=`<img src="textures/planeten_hd/Sonne.png" width="${n?48:28}" alt=""><br>${sys.name}`;
  b.style.cssText=`left:${sys.x}%;top:${sys.y}%`;if(!n)b.style.filter=`hue-rotate(${sys.x*5}deg)`;
  b.onclick=()=>{if(n){openSystem(id);show("system",.3);card()}else $("gtitle").textContent=sys.name+": noch keine Planeten"};
  $("galaxy").appendChild(b);
}
openSystem(currentSystem);
$("play").onclick=()=>{sz=targetSz=1;focus=null;landingTarget=null;cameraFocusX=cameraFocusY=0;show("system");card()};
$("testPlanetsOpen").onclick=()=>{devMenu();show("testPlanets")};
$("testBack").onclick=()=>show("menu");
planets.forEach(o=>{
  const b=document.createElement("button");
  b.innerHTML=`<span>${o.p.name}</span>`;
  b.dataset.k=o.k;
  b.onclick=()=>{focus=o;land(o)};
  $("testChoices").appendChild(b);
});
$("back").onclick=()=>show("menu");
$("wipe").onclick=()=>{
  const label=$("wipe").lastChild;
  if(Date.now()>armed){armed=Date.now()+3000;label.textContent="Nochmal tippen";return}
  armed=0;S=fresh();terrainRenderCache.clear();pendingTerrainTiles.clear();buildingMaps.clear();gridIndex.clear();buildingGroupsCache.clear();buildingTileCaches.clear();werkBlocks.clear();clearLayers();deckCache.clear();coverageCache.clear();werkCache.clear();supplyCache.clear();energyCache.clear();effects.length=0;terrains.clear();planets.forEach(o=>o.dirty=true);save();label.textContent="Gelöscht";
};
let last=Date.now(),n=0;
setInterval(()=>{const now=Date.now();produce(Math.min((now-last)/1000,SETTINGS.gameplay.maxProductionCatchUpSeconds));last=now;if(playing)ui();if(++n%SETTINGS.gameplay.saveEveryTicks===0)save()},SETTINGS.gameplay.resourceTickMs);
addEventListener("pagehide",saveNow);
document.addEventListener("visibilitychange",()=>{if(document.hidden)saveNow()});
// Planeten schon im Hauptmenü vorberechnen
if(pool.active)for(const o of visible())terrain(o.k);
draw();requestAnimationFrame(orbit);
