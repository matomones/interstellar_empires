let hudTransition=null;
const show=(id,anim,fadeHudOut=false)=>{
  if(hudTransition){hudTransition.cancel();hudTransition=null}
  const hud=$("hud");
  for(const s of ["menu","system","galaxy","hud","testPlanets"])$(s).hidden=s!==id&&!(fadeHudOut&&s==="hud");
  playing=id==="hud";
  if(fadeHudOut){
    const transition=hud.animate([{opacity:1},{opacity:0}],{duration:450,easing:"ease-out"});
    hudTransition=transition;
    for(const el of [$("title"),$("card"),document.querySelector("#system .row")])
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
let selected=null,armed=0,sz=1,targetSz=1,focus=null,flying=false,landingTarget=null,returnZoom=1,clock=0,before=0,cameraFocusX=0,cameraFocusY=0;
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
const V=SETTINGS.systemView;
const el=(parent,css,first)=>{const d=document.createElement("div");d.style.cssText="position:absolute;pointer-events:none;"+css;parent[first?"prepend":"appendChild"](d);return d};
for(const o of planets)if(o.p.orbit){
  o.shadow=el($("orbits"),"transform-origin:0 50%;",true);
  o.ring=el($("orbits"),`translate:-50% -50%;border-radius:50%;border:1px solid rgba(160,190,255,${V.orbitAlpha});`,true);
  o.night=el(o.b,"left:50%;top:50%;translate:-50% -50%;border-radius:50%;");
}
function card(){
  const c=$("card");c.hidden=!focus||targetSz<=1;if(c.hidden)return;
  const info=SETTINGS.planets[focus.k],res=Object.keys(RES).filter(r=>info.resources[r]>0).map(r=>`<p><img class="mini" src="textures/${RES[r][1]}.png" alt=""> ${RES[r][0]}: ${info.resources[r]} %</p>`).join("")||"<p>keine</p>";
  c.innerHTML=`<h3>${focus.p.name}</h3><p>${info.type}</p><p>${info.size}</p><hr><p>Ressourcenwerte:</p>${res}`;
}
const orbitPosition=o=>{
  if(!o.p.orbit)return[0,0];
  const w=o.a+clock*.00004/o.p.orbit;
  return[Math.cos(w)*(50+o.p.orbit*.45*innerWidth),Math.sin(w)*(50+o.p.orbit*.34*innerHeight)];
};
function land(o){
  returnZoom=$("system").hidden?1:sz;
  pendingTerrainTiles.clear();S.planet=o.k;flying=false;landingTarget=null;buildBar();tool=null;camX=camY=.5;zoom=fit()*SETTINGS.camera.initialPlanetZoom;show("hud",1);ui();lock=Date.now()+300;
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
      focus=planets.reduce((a,o)=>Math.hypot(o.x-x,o.y-y)<Math.hypot(a.x-x,a.y-y)?o:a);select(focus);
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
function orbit(t){
  requestAnimationFrame(orbit);
  // Nur in der Gesamtansicht drehen sich die Planeten weiter
  const dt=Math.min(Math.max(t-before,0),50);
  if(sz<=1.05)clock+=dt;before=t;
  if($("system").hidden)return;
  // Höchstens ein Planet pro Bild, damit nichts ruckelt
  const next=planets.find(o=>o.dirty);if(next)next.dirty=!paintPlanet(next.b.firstChild,next.k);
  if(flying)zoomSystem(1.07,0,0,false);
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
  for(const o of planets){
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
for(const[name,x,y]of[["Sonnensystem",48,55],["Alpha Centauri",70,35],["Sirius",24,30],["Vega",78,72],["Kepler-452",20,74]]){
  const b=document.createElement("button"),home=name==="Sonnensystem";
  b.innerHTML=`<img src="textures/planeten/Sonne.png" width="${home?48:28}" alt=""><br>${name}`;
  b.style.cssText=`left:${x}%;top:${y}%`;if(!home)b.style.filter=`hue-rotate(${x*5}deg)`;
  b.onclick=()=>{if(home){sz=targetSz=1;focus=null;landingTarget=null;cameraFocusX=cameraFocusY=0;show("system",.3);card()}else $("gtitle").textContent=name+": nur mit dem Sternenschiff"};
  $("galaxy").appendChild(b);
}
$("play").onclick=()=>{sz=targetSz=1;focus=null;landingTarget=null;cameraFocusX=cameraFocusY=0;flying=false;show("system");card()};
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
setInterval(()=>{const now=Date.now();produce(Math.min((now-last)/1000,SETTINGS.gameplay.maxProductionCatchUpSeconds));last=now;if(playing)ui();if(++n%SETTINGS.gameplay.saveEveryTicks===0)save()},SETTINGS.gameplay.resourceTickMs);
addEventListener("pagehide",save);
draw();requestAnimationFrame(orbit);
