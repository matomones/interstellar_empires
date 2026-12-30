const KEY="interstellar-empires-v3";
const $=id=>document.getElementById(id),cv=$("c"),g=cv.getContext("2d");
const BUILD_GRID_MAX=9;
const GRID_VERSION=5;
// Jeder Planet hat sein eigenes Inventar; alte Spielstände: Vorrat geht an die Erde
function normalize(d){
  if(Object.values(d.res).some(v=>typeof v==="number"))d.res={erde:d.res};
  d.cheats={res:false,storage:false,planets:false,instant:false,speed:1,...d.cheats};
  d.transports=d.transports||[];
  d.limits=d.limits||{};
  d.research={done:[],active:null,progress:{},...d.research};
  for(const k in PLANETS){
    const inv=d.res[k]=d.res[k]||{},all=d.b[k]=d.b[k]||{};
    d.limits[k]=d.limits[k]||{};
    for(const r in RES)inv[r]=inv[r]||0;
    for(const[key,have]of Object.entries(all))if(!BUILDINGS[have.k])delete all[key];
  }
  return d;
}
const fresh=()=>{
  const b={};for(const k in PLANETS)b[k]={};
  const res={};for(const k in PLANETS)res[k]={...SETTINGS.startResources[k]};
  return normalize({planet:"erde",seed:Math.random()*1e9|0,res,b,quest:0,gridVersion:GRID_VERSION});
};
let S=fresh(),tool=null,msg="",msgUntil=0,playing=false;
try{const d=JSON.parse(localStorage.getItem(KEY));if(d&&d.res)S=d}catch(e){}
normalize(S);
const inv=()=>S.res[S.planet];
const limitOf=(planet,r)=>S.limits[planet]?.[r]??Infinity;
// Steht still, wenn alle Erzeugnisse ihr Limit erreicht haben
const atLimit=(planet,d)=>!!d.make&&Object.keys(d.make).every(r=>S.res[planet][r]>=limitOf(planet,r)-1e-9);
const capacity=k=>S.cheats.storage?Infinity:Object.values(S.b[k]).reduce((a,h)=>a+(h.done?0:(BUILDINGS[h.k].storage||0)*bonus("storage")),SETTINGS.baseStorage);
const totalResources=stock=>Object.keys(RES).reduce((total,r)=>total+(stock[r]||0),0);
// Speichern wird gebündelt: beim Ziehen vieler Gebäude nur einmal statt pro Feld
let saveTimer=0;
const saveNow=()=>{clearTimeout(saveTimer);saveTimer=0;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
const save=()=>{if(!saveTimer)saveTimer=setTimeout(saveNow,600)};
// Alte Spielstände auf das feine Raster umrechnen
if(S.gridVersion!==GRID_VERSION){
  const old=S.gridVersion||0;
  for(const planet of Object.values(S.b)){
    const moved={};
    for(const[key,have]of Object.entries(planet)){
      let[x,y]=key.split(",").map(Number);
      if(old===0||old===3){x*=9;y*=9;have.level=0}
      else if(old===1&&have.level===undefined){x-=4;y-=4;have.level=0}
      const half=Math.floor(9/3**(have.level||0)/2);x+=half;y+=half;have.level=2;
      moved[x+","+y]=have;
    }
    for(const key of Object.keys(planet))delete planet[key];
    Object.assign(planet,moved);
  }
  S.gridVersion=GRID_VERSION;save();
}
let uiQueued=false;
const uiSoon=()=>{if(uiQueued)return;uiQueued=true;requestAnimationFrame(()=>{uiQueued=false;ui()})};
const say=t=>{msg=t;msgUntil=Date.now()+SETTINGS.gameplay.notificationDurationMs;uiSoon()};
const price=(k,tier)=>Object.entries(BUILDINGS[k].cost).map(([r,v])=>[r,Math.ceil(v*tier*bonus("buildCost"))]);
const text=p=>p.map(([r,v])=>v+" "+RES[r][0]).join(", ");
const seed=()=>seedOf(S.planet);
const NEAR=[[1,0],[-1,0],[0,1],[0,-1]];
const baseCell=x=>Math.floor(x/BUILD_GRID_MAX);
function tileAtBuildCell(x,y,level){
  const divisions=3**level,step=BUILD_GRID_MAX/divisions,bx=baseCell(x),by=baseCell(y);
  const sx=Math.floor((x-bx*BUILD_GRID_MAX)/step),sy=Math.floor((y-by*BUILD_GRID_MAX)/step);
  return tileAt(bx*divisions+sx,by*divisions+sy,S.planet,seed(),divisions);
}
const inSpace=(x,y,level=buildLevel())=>!!tileAtBuildCell(x,y,level).space;
function paintTerrainTile(ctx,t,x,y,size,baseX,baseY,zoomLevel=buildLevel(),tileX=baseX,tileY=baseY){
  let visible=false;
  const image=t.texture&&(zoomLevel>=2||t.space)?img(t.texture):null;
  if(t.sx!==undefined&&image){ctx.drawImage(image,t.sx,t.sy,16,16,x,y,size,size);visible=true}
  else if(image){ctx.drawImage(image,x,y,size,size);visible=true}
  if(t.color){
    ctx.fillStyle=t.color;ctx.fillRect(x,y,size,size);
    if(zoomLevel>=2){
      const grain=img("boden/korn");
      if(grain)ctx.drawImage(grain,(hash(baseX,baseY,6)*4|0)*16,0,16,16,x,y,size,size);
    }
  }else if(!visible&&!t.space){
    const row=(t.sy||0)/16|0,palette=PLANETS[S.planet].colors||EARTH_TERRAIN_COLORS;
    ctx.fillStyle=t.mapColor||(t.water?"#276bb2":palette[Math.min(palette.length-1,row)]);
    ctx.fillRect(x,y,size,size);
  }
  if(t.shade&&!(zoomLevel>=2&&image&&!t.space)){
    ctx.fillStyle=t.shade>0?`rgba(0,0,0,${t.shade})`:`rgba(255,255,255,${-t.shade})`;
    ctx.fillRect(x,y,size,size);
  }
  if(zoomLevel<2&&!t.space){
    const rand=hash(tileX,tileY,seed()+37);
    for(let i=0;i<3;i++){
      const rx=hash(tileX+i,tileY,seed()+41),ry=hash(tileX,tileY+i,seed()+43);
      ctx.fillStyle=i===1?"#ffffff30":"#00000028";
      ctx.fillRect(x+rx*size,y+ry*size,Math.max(1,size/8),Math.max(1,size/32));
    }
    if(!t.water&&rand>.58&&S.planet==="erde"&&[5,6].includes((t.sy||0)/16|0)){
      const px=x+hash(tileX,tileY,seed()+47)*size,py=y+hash(tileX,tileY,seed()+53)*size;
      ctx.fillStyle="#315f36";ctx.fillRect(px+size*.46,py+size*.28,size*.09,size*.45);
      ctx.fillRect(px+size*.22,py+size*.34,size*.28,size*.08);
      ctx.fillRect(px+size*.5,py+size*.48,size*.28,size*.08);
    }else if(!t.water&&rand>.72&&((PLANETS[S.planet].pebbles)||
      S.planet==="erde"&&((t.sy||0)/16|0)>=8)){
      const px=x+hash(tileX,tileY,seed()+59)*size,py=y+hash(tileX,tileY,seed()+61)*size;
      ctx.fillStyle="#65696c";ctx.beginPath();
      ctx.moveTo(px+size*.08,py+size*.88);ctx.lineTo(px+size*.45,py+size*.18);
      ctx.lineTo(px+size*.84,py+size*.88);ctx.closePath();ctx.fill();
    }
  }
}
const terrainRenderCache=new Map(),pendingTerrainTiles=new Map();
function terrainCacheLimit(level){
  const visible=(Math.ceil(W/zoom)+4)*(Math.ceil(H/zoom)+4),pixels=16*3**level;
  const memoryLimit=Math.floor(64*1024*1024/(pixels*pixels*4));
  return Math.min(visible*2,memoryLimit);
}
function renderTerrainTile(key,baseX,baseY,level){
  const divisions=3**level,step=BUILD_GRID_MAX/divisions,cellPixels=16;
  const canvas=document.createElement("canvas");canvas.width=canvas.height=divisions*cellPixels;
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
  const water=[];
  for(let sy=0;sy<divisions;sy++)for(let sx=0;sx<divisions;sx++){
    const x=baseX*BUILD_GRID_MAX+sx*step,y=baseY*BUILD_GRID_MAX+sy*step;
    const tile=tileAtBuildCell(x,y,level);
    paintTerrainTile(ctx,tile,sx*cellPixels,sy*cellPixels,cellPixels,baseX,baseY,level,baseX*divisions+sx,baseY*divisions+sy);
    if(tile.water)water.push([sx,sy]);
  }
  const entry={canvas,water,version:terrainVersionFor(S.planet)};
  terrainRenderCache.set(key,entry);
  while(terrainRenderCache.size>terrainCacheLimit(level))terrainRenderCache.delete(terrainRenderCache.keys().next().value);
}
function renderedTerrainTile(baseX,baseY,level){
  const key=S.planet+":"+seed()+":"+level+":"+baseX+","+baseY,version=terrainVersionFor(S.planet),cached=terrainRenderCache.get(key);
  if(cached&&cached.version===version){
    terrainRenderCache.delete(key);terrainRenderCache.set(key,cached);return cached;
  }
  if(!pendingTerrainTiles.has(key)){
    pendingTerrainTiles.set(key,{key,baseX,baseY,level,planet:S.planet,seed:seed()});
    while(pendingTerrainTiles.size>terrainCacheLimit(level))pendingTerrainTiles.delete(pendingTerrainTiles.keys().next().value);
  }
  return null;
}
function processTerrainQueue(){
  const start=performance.now();let built=0;
  while(pendingTerrainTiles.size&&built<SETTINGS.rendering.terrainTilesPerFrame&&performance.now()-start<SETTINGS.rendering.terrainBuildBudgetMs){
    const[key,request]=pendingTerrainTiles.entries().next().value;
    pendingTerrainTiles.delete(key);
    if(request.planet!==S.planet||request.seed!==seed()||request.level!==buildLevel())continue;
    const cached=terrainRenderCache.get(key);
    if(cached&&cached.version===terrainVersionFor(request.planet))continue;
    renderTerrainTile(key,request.baseX,request.baseY,request.level);built++;
  }
}
const buildingSize=have=>BUILD_GRID_MAX/3**(have.level||0);
// Grundfläche in Bauzellen: eigene Maße (2x2, 2x1), sonst quadratisch nach Ebene
const footprint=have=>{const s=buildingSize(have);return[have.w||s,have.h||s]};
const sizeOf=(k,level)=>{const s=BUILD_GRID_MAX/3**level,[w,h]=BUILDINGS[k].size||[1,1];return[w*s,h*s]};
const gridIndex=new Map();
function markCells(map,all){
  for(const[key,have]of Object.entries(all)){
    const[x,y]=key.split(",").map(Number),[w,h]=footprint(have);
    for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)map.set((x+dx)+","+(y+dy),key);
  }
  return map;
}
function cellsOf(k){
  if(!gridIndex.has(k))gridIndex.set(k,markCells(new Map(),S.b[k]||{}));
  return gridIndex.get(k);
}
// Alle Felder direkt neben einem Block
function around(x,y,w,h){
  const list=[];
  for(let j=0;j<h;j++)list.push((x-1)+","+(y+j),(x+w)+","+(y+j));
  for(let i=0;i<w;i++)list.push((x+i)+","+(y-1),(x+i)+","+(y+h));
  return list;
}
function buildingAt(all,x,y){
  const key=cellsOf(S.planet).get(x+","+y);
  return key?{key,have:all[key]}:null;
}
function touchesPlanet(x,y,w,h,level=buildLevel()){
  const s=BUILD_GRID_MAX/3**level;
  for(let i=0;i<w;i+=s)if(!inSpace(x+i,y-s,level)||!inSpace(x+i,y+h,level))return true;
  for(let j=0;j<h;j+=s)if(!inSpace(x-s,y+j,level)||!inSpace(x+w,y+j,level))return true;
  return false;
}
const hasAdjacentBuilding=(x,y,w,h)=>around(x,y,w,h).some(c=>cellsOf(S.planet).has(c));
function overlapsBuilding(x,y,w,h){
  const map=cellsOf(S.planet);
  for(let dy=0;dy<h;dy++)for(let dx=0;dx<w;dx++)if(map.has((x+dx)+","+(y+dy)))return true;
  return false;
}
// Alle Gebäude müssen über Nachbarn mit dem Planeten verbunden bleiben
function connected(all){
  const cells=Object.entries(all).map(([key,have])=>{
    const[x,y]=key.split(",").map(Number),[w,h]=footprint(have);
    return{key,x,y,w,h};
  });
  const todo=cells.filter(({key,x,y,w,h})=>{
    const level=all[key].level||0;
    return!inSpace(x+Math.floor(w/2),y+Math.floor(h/2),level)||touchesPlanet(x,y,w,h,level);
  });
  const seen=new Set(todo.map(({key})=>key));
  const map=markCells(new Map(),all),byKey=new Map(cells.map(b=>[b.key,b]));
  while(todo.length){
    const{x,y,w,h}=todo.pop();
    for(const c of around(x,y,w,h)){const key=map.get(c);if(key&&!seen.has(key)){seen.add(key);todo.push(byKey.get(key))}}
  }
  return seen.size===cells.length;
}
// Richtung zum Wasser neben einem Feld: 0 unten, 1 oben, 2 links, 3 rechts, -1 keins
const DIRS=[[0,1],[0,-1],[-1,0],[1,0]];
function waterDir(x,y,s){
  for(let n=1;n<=SETTINGS.energy.waterReach;n++){
    const i=DIRS.findIndex(([a,b])=>waterAt((x+s/2+a*s*n)/BUILD_GRID_MAX,(y+s/2+b*s*n)/BUILD_GRID_MAX,S.planet,seed()));
    if(i>=0)return i;
  }
  return -1;
}
// Gelände unter einer Grundfläche: Meldung oder null
function groundProblem(x,y,w,h,s){
  for(let j=0;j<h;j+=s)for(let i=0;i<w;i+=s){
    if(waterAt((x+i+s/2)/BUILD_GRID_MAX,(y+j+s/2)/BUILD_GRID_MAX,S.planet,seed()))return "Auf Wasser kann man nicht bauen.";
    if(cliffBlocks(x+i,y+j,s))return "An Klippen kann man nicht bauen.";
  }
  return null;
}
// Warum hier nicht gebaut werden kann (null = Bauen geht)
function blocker(x,y){
  const d=BUILDINGS[tool],all=S.b[S.planet],level=buildLevel(),s=BUILD_GRID_MAX/3**level,[w,h]=sizeOf(tool,level);
  if(lockedBuilding(tool))return "Erst erforschen (Taste T).";
  if(PLANETS[S.planet].noBuild)return "Auf einem Stern kann man nicht bauen.";
  if(overlapsBuilding(x,y,w,h))return "Hier steht schon ein Gebäude.";
  const ground=groundProblem(x,y,w,h,s);
  if(ground)return ground;
  if(d.needsWater&&waterDir(x,y,s)<0)return "Das Wasserrad muss direkt am Wasser stehen.";
  if(inSpace(x,y,level)&&!touchesPlanet(x,y,w,h,level)&&!hasAdjacentBuilding(x,y,w,h))return "Im Weltraum musst du an den Planeten oder ein Gebäude anbauen.";
  if(d.single&&Object.values(all).some(b=>b.k===tool))return "Davon brauchst du nur einen.";
  const cost=price(tool,1);
  if(!S.cheats.res&&cost.some(([r,v])=>inv()[r]<v))return "Nicht genug: "+text(cost);
  return null;
}

function click(x,y,drag){
  if(tool==="info")return;
  const hit=buildingAt(S.b[S.planet],x,y);
  if(tool!=="remove"&&!drag&&hit?.have.k==="transport")return openTransport(hit.key);
  if(tool!=="remove"&&!drag&&hit?.have.k==="lab"&&!hit.have.done)return openResearch();
  if(tool!=="remove"&&!drag&&hit?.have.k==="rocket"&&!hit.have.done&&SETTINGS.rocket.padLaunch)return launchPad(hit.key);
  if(tool!=="remove"&&!drag&&hit&&BUILDINGS[hit.have.k].storage&&!hit.have.done)return openStorage();
  if(tool&&buildLevel()<2)return say("Zum Bauen und Abreißen näher heranzoomen.");
  const all=S.b[S.planet],existing=buildingAt(all,x,y),key=existing?existing.key:x+","+y,have=existing?existing.have:null;
  if(tool==="remove"){
    if(!have)return;
    for(const[r,v]of price(have.k,1))inv()[r]+=v/2;
    const ok=connected(all);delete all[key];
    if(ok&&!connected(all)){all[key]=have;for(const[r,v]of price(have.k,1))inv()[r]-=v/2;return say("Daran hängen noch andere Gebäude.")}
    gridIndex.delete(S.planet);werkCache.delete(S.planet);invalidateBuildingMap(S.planet);save();return say("Abgerissen, die Hälfte ist zurück.");
  }
  if(!tool){if(have)say(BUILDINGS[have.k].name);return}
  if(drag&&have)return;
  const d=BUILDINGS[tool];
  const problem=blocker(x,y);
  if(problem)return say(problem);
  const level=buildLevel(),[w,h]=sizeOf(tool,level),cost=price(tool,1);
  if(!S.cheats.res)for(const[r,v]of cost)inv()[r]-=v;
  const b=all[key]={k:tool,tier:1,level};
  if(d.size){b.w=w;b.h=h}
  if(d.needsWater)b.dir=waterDir(+x,+y,w);
  if(!S.cheats.build){b.dur=SETTINGS.build.seconds*1000*bonus("buildTime");b.done=Date.now()+b.dur}
  markCells(cellsOf(S.planet),{[key]:b});invalidateBuildingMap(S.planet);save();
  if(!S.cheats.res)spendEffect(+x,+y,w,h,cost);
  say(d.name+(S.cheats.build?" gebaut":" wird gebaut"));
}

// Produktion und Bedarf pro Sekunde, nach Gebäudeart
function allFlows(){
  const sum={},planet=S.planet;
  for(const[key,{k,done}]of Object.entries(S.b[planet])){
    if(done||BUILDINGS[k].make&&!supplied(planet).has(key)||atLimit(planet,BUILDINGS[k]))continue;
    const d=BUILDINGS[k],power=powerOf(planet,key)*bonus("production"),speed=outputFactor(planet,d)*power;
    if(!power)continue;
    for(const[list,sign]of[[d.make,1],[d.use,-1]])for(const r in list||{}){
      const s=sum[r]||(sum[r]={}),factor=sign>0?resourceFactor(planet,r)*power*bonus(k+"Production"):speed;
      s[k]=(s[k]||0)+sign*list[r]*factor;
    }
  }
  return sum;
}
let openRes=null,lastRes="";
const num=v=>(v>0?"+":"−")+Math.abs(v).toFixed(1);
const tag=v=>`<span class="${v>0?"plus":"minus"}">${num(v)}</span>`;
$("res").onpointerdown=e=>{const li=e.target.closest("li[data-r]");if(li){openRes=openRes===li.dataset.r?null:li.dataset.r;ui()}};
function ui(){
  const stockTotal=totalResources(inv()),storageCapacity=capacity(S.planet);
  const storageRatio=storageCapacity>0?Math.min(1,Math.max(0,stockTotal/storageCapacity)):0;
  const storageColor=`rgb(255,${Math.round(255*(1-storageRatio))},${Math.round(255*(1-storageRatio))})`;
  const flows=allFlows();let html=Object.entries(RES).map(([r,[n,i]])=>{
    const f=Object.entries(flows[r]||{}),plus=f.reduce((a,[,v])=>a+Math.max(v,0),0),minus=f.reduce((a,[,v])=>a+Math.min(v,0),0);
    const more=openRes===r?`<div>${n}: ${f.length?f.map(([k,v])=>`<br>${BUILDINGS[k].name} ${tag(v)}`).join(""):"noch nichts"}</div>`:"";
    return`<li data-r="${r}"><p><img src="textures/${i}.png" alt="${n}"><b>${S.cheats.res?"∞":Math.floor(inv()[r])}</b>${plus?tag(plus):""}${minus?tag(minus):""}</p>${more}</li>`;
  }).join("")+`<li class="storage"><span style="color:${storageColor}">Lager: ${Math.floor(stockTotal)}/${S.cheats.storage?"∞":storageCapacity}</span><div class="storage-meter" role="progressbar" aria-label="Lagerfüllstand" aria-valuemin="0" aria-valuemax="${storageCapacity}" aria-valuenow="${Math.min(stockTotal,storageCapacity)}"><div style="width:${storageRatio*100}%"></div></div></li>`;
  const power=energyTotals(S.planet),low=power.use>power.make||power.off;
  const powerHtml=`<li class="storage"><span class="${low?"minus":"plus"}"><img class="mini" src="textures/icons/Energie.png" alt=""> Strom: ${power.use}/${+power.make.toFixed(1)}</span>${power.off?`<div class="minus">${power.off} ohne Strom</div>`:""}</li>`;
  html+=powerHtml;
  if(html!==lastRes)$("res").innerHTML=lastRes=html;
  researchUi();
  for(const e of $("bar").querySelectorAll("[data-r]"))e.classList.toggle("minus",inv()[e.dataset.r]<+e.dataset.v);
  const q=QUESTS[S.quest];
  $("quest").textContent=q?"Auftrag: "+q[0]:"Alle Aufträge erledigt!";
  const d=BUILDINGS[tool];
  const powerHint=d?d.energy?`. Braucht ${d.energy} Strom`:d.power?`. Erzeugt ${+powerMade(S.planet,tool).toFixed(1)} Strom, muss ${d.chain?"direkt oder über andere Panels an":"in"} einem Mastbereich stehen`:d.mast?`. Versorgt ${d.mast.supply*2+1}x${d.mast.supply*2+1}, Kabel bis ${d.mast.link} Felder`:"":"";
  const gridHint=buildLevel()<2?" Zum Bauen näher heranzoomen.":"";
  $("info").textContent=Date.now()<msgUntil?msg:tool==="info"?"Zeige auf ein Gebäude, um seine Werte zu sehen.":tool==="remove"?"Tippe auf ein Gebäude, um es abzureißen.":
    d?`${d.name}: ${text(price(tool,1))}${d.use?". Verbraucht "+Object.keys(d.use).map(r=>RES[r][0]).join(" und "):""}${powerHint}${gridHint}`:PLANETS[S.planet].name+": Wähle ein Gebäude.";
}
const icon=r=>`<img class="mini" src="textures/${RES[r][1]}.png" alt="${RES[r][0]}">`;
const rates=(o,sign,cls,factor)=>Object.entries(o||{}).map(([r,v])=>`<span class="${cls}">${sign}${+(v*factor(r)).toFixed(2)}${icon(r)}/s</span>`).join("");
function produce(dt){
  finishBuildings();
  autoTransport();
  for(let i=0;i<(S.cheats.speed||1);i++)produceStep(dt);
  deliver();
}
function produceStep(dt){
  for(const[planet,all]of Object.entries(S.b)){
    if(!PLANETS[planet])continue;
    const stock=S.res[planet],cap=capacity(planet);
    for(const[key,{k,done}]of Object.entries(all)){
      if(done||BUILDINGS[k].make&&!supplied(planet).has(key))continue;
      const d=BUILDINGS[k],power=powerOf(planet,key)*bonus("production"),speed=outputFactor(planet,d)*power,out=Object.keys(d.make||{}),use=Object.entries(d.use||{});
      const afterUse=totalResources(stock)-use.reduce((total,[,v])=>total+v*dt*speed,0);
      // Stillstand ohne Ertrag, bei vollem Lager oder fehlendem Material
      if(!speed||!out.length||atLimit(planet,d)||afterUse>=cap||!S.cheats.res&&use.some(([r,v])=>stock[r]<v*dt*speed))continue;
      if(!S.cheats.res)for(const[r,v]of use)stock[r]-=v*dt*speed;
      for(const r of out){
        const amount=d.make[r]*dt*resourceFactor(planet,r)*power*bonus(k+"Production"),room=Math.max(0,cap-totalResources(stock));
        stock[r]+=Math.max(0,Math.min(amount,room,limitOf(planet,r)-stock[r]));
      }
    }
  }
  researchStep(dt);
  while(QUESTS[S.quest]&&QUESTS[S.quest][1](S))S.quest++;
}

let W=0,H=0,zoom=16,camX=.5,camY=.5;
const MAP_COLOR=Object.fromEntries(Object.entries(BUILDINGS).map(([k,d])=>[k,d.color||"#fff"]));
const MAP_TYPES=Object.keys(MAP_COLOR);
const EARTH_TERRAIN_COLORS=["#0d1a7f","#1026af","#1748cf","#2679e0","#e7d17a","#6dc24a","#4da838","#2c7e26","#82848b","#a5a9b1"];
const fit=()=>Math.min(innerWidth,innerHeight)/(PLANETS[S.planet].radius*2.3);
const buildLevel=()=>zoom>=SETTINGS.camera.detailZoom2?2:zoom>=SETTINGS.camera.detailZoom1?1:0;
const terrainLayers=()=>[[buildLevel(),1]];
function zoomAt(px,py,z){
  const min=fit()*SETTINGS.camera.minPlanetZoom;
  if(z<zoom&&zoom<=min*1.02)return leavePlanet();
  const oldLevel=buildLevel();
  z=Math.max(min,Math.min(SETTINGS.camera.maxPlanetZoom,z));
  camX+=(px-W/2)*(1/zoom-1/z);camY+=(py-H/2)*(1/zoom-1/z);zoom=z;pendingTerrainTiles.clear();
  if(oldLevel!==buildLevel())ui();
}
// Gelände-Puffer: ein großes Bild statt tausender Einzelfelder pro Frame
const ground=document.createElement("canvas");let groundKey="",groundArea=null;
function drawGround(x0,y0,x1,y1){
  const level=buildLevel(),n=3**level,size=level?16*n:Math.min(48,Math.max(8,Math.ceil(zoom/8)*8));
  const key=S.planet+seed()+":"+level+":"+size+":"+terrainVersionFor(S.planet),a=groundArea;
  if(key!==groundKey||!a||x0<a.x0||y0<a.y0||x1>a.x1||y1>a.y1||a.x1-a.x0>(x1-x0)*2+16){
    const m=level?2:6;groundArea={x0:x0-m,y0:y0-m,x1:x1+m,y1:y1+m};groundKey=key;
    ground.width=(x1-x0+2*m+1)*size;ground.height=(y1-y0+2*m+1)*size;
    const ctx=ground.getContext("2d"),part=size/n;ctx.imageSmoothingEnabled=false;
    for(let y=y0-m;y<=y1+m;y++)for(let x=x0-m;x<=x1+m;x++)for(let j=0;j<n;j++)for(let i=0;i<n;i++)
      paintTerrainTile(ctx,tileAtBuildCell(x*9+i*9/n,y*9+j*9/n,level),(x-x0+m)*size+i*part,(y-y0+m)*size+j*part,part,x,y,level,x*n+i,y*n+j);
  }
  const r=groundArea;
  g.drawImage(ground,W/2+(r.x0-camX)*zoom,H/2+(r.y0-camY)*zoom,(r.x1-r.x0+1)*zoom,(r.y1-r.y0+1)*zoom);
}
// Kleine Gebäude fließen zu dem Feld zusammen, das man bei diesem Zoom sieht
function merged(k,key,list,block){
  let cache=buildingTileCaches.get(k);if(!cache)buildingTileCaches.set(k,cache=new Map());
  const id=key+":"+block;if(cache.has(id))return cache.get(id);
  const whole=[],parts=new Map();
  for(const b of list){
    const[w,h]=footprint(b.have);
    if(Math.max(w,h)>=block){whole.push({ox:b.ox,oy:b.oy,pw:w/9,ph:h/9,k:b.have.k,alpha:1,b});continue}
    const x=Math.floor(Math.round(b.ox*9)/block),y=Math.floor(Math.round(b.oy*9)/block),pid=x+","+y;
    let p=parts.get(pid);if(!p)parts.set(pid,p={x,y,area:0,types:{}});
    p.area+=w*h;p.types[b.have.k]=(p.types[b.have.k]||0)+w*h;
  }
  for(const p of parts.values()){
    const type=Object.keys(p.types).sort((a,b)=>p.types[b]-p.types[a])[0];
    whole.push({ox:p.x*block/9,oy:p.y*block/9,pw:block/9,ph:block/9,k:type,alpha:Math.min(1,.55+p.area/(block*block))});
  }
  whole.sort((a,b)=>a.oy-b.oy);
  cache.set(id,whole);return whole;
}
let drawnAt=0;
function draw(){
  requestAnimationFrame(draw);
  // Bildraten-Grenze aus dem Leistungsmenü
  const time=performance.now();
  if(typeof PERF!=="undefined"&&PERF.fps){if(time-drawnAt<1000/PERF.fps-2)return;drawnAt=time}
  const r=typeof PERF!=="undefined"?pixelRatio():devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;
  if(cv.width!==Math.round(W*r)||cv.height!==Math.round(H*r)){cv.width=Math.round(W*r);cv.height=Math.round(H*r)}
  g.setTransform(r,0,0,r,0,0);g.imageSmoothingEnabled=false;g.fillStyle="#000";g.fillRect(0,0,W,H);
  if(!playing){
    if(!$("system").hidden||!$("galaxy").hidden||!$("menu").hidden)spaceBackground(!$("system").hidden?sz:0);
    else{g.fillStyle="#fff";for(let i=0;i<160;i++)g.fillRect(hash(i,1,5)*W,hash(i,2,5)*H,2,2)}
    return;
  }
  g.textAlign="center";g.textBaseline="middle";
  space();
  const now=performance.now(),dot=(c,x,y,w)=>{g.fillStyle=c;g.fillRect(x,y,w,w)};
  const smoke=[],part=(name,sx,sy,x,y,size=zoom+.5)=>{const i=img(name);if(i)g.drawImage(i,sx,sy,16,16,x,y,size,size);return!!i};
  if(zoom<30){pendingTerrainTiles.clear();far();vignette();drawLaunch();return}
  g.save();
  const halfX=W/(2*zoom)+1,halfY=H/(2*zoom)+1,groups=groupBuildings(S.planet);
  const x0=Math.floor(camX-halfX),x1=camX+halfX,y0=Math.floor(camY-halfY),y1=camY+halfY;
  scenery(x0,y0,Math.ceil(x1),Math.ceil(y1));
  const decks=[];
  for(const[wx,wy,u]of decksOf(S.planet))
    if(wx>x0-4&&wx<x1+4&&wy>y0-4&&wy<y1+4)decks.push([W/2+(wx-camX)*zoom,H/2+(wy-camY)*zoom,u*zoom]);
  platforms(g,decks);
  // Wellen auf jedem Wasserfeld der aktuellen Feinheit
  const n=3**buildLevel(),cell=zoom/n;
  if(PERF.animations&&PERF.effects)for(let y=Math.floor((camY-H/2/zoom)*n);y<=(camY+H/2/zoom)*n;y++)for(let x=Math.floor((camX-W/2/zoom)*n);x<=(camX+W/2/zoom)*n;x++){
    if((hash(x,y,2)*20+now/600)%20>=1||!tileAtBuildCell(x*9/n,y*9/n,buildLevel()).water)continue;
    const px=W/2+(x/n-camX)*zoom,py=H/2+(y/n-camY)*zoom;
    dot("#fff6",px+cell*.25,py+cell*.45,cell*.18);dot("#fff6",px+cell*.5,py+cell*.38,cell*.18);
  }
  if(buildLevel()===2)zeichneWerke(now);
  // Nah herangezoomt kommen die normalen Gebäude aus den fertigen Blöcken
  const cached=buildLevel()===2,emitters=cached?drawLayers(now,x0,y0,x1,y1):[];
  // Ein Feld Rand mehr, damit große Gebäude am Bildschirmrand nicht fehlen
  for(let y=y0-1;y<=y1+1;y++)for(let x=x0-1;x<=x1;x++){
    const list=groups.get(x+","+y);if(!list)continue;
    for(const item of merged(S.planet,x+","+y,list,9/3**buildLevel())){
      const size=zoom*item.pw,tall=zoom*item.ph;
      if(cached&&item.b&&!dynamicBuilding(item.b))continue;
      // Teile eines Werks zeichnet zeichneWerke; hier nichts mehr dafür berechnen
      if(item.b&&!item.b.have.done&&buildLevel()===2&&werke(S.planet).byKey.get(item.b.gx+","+item.b.gy).felder.length>1)continue;
      let bx=W/2+(x+item.ox-camX)*zoom,by=H/2+(y+item.oy-camY)*zoom;
      const b=item.b,speed=outputFactor(S.planet,BUILDINGS[item.k])*(b?powerOf(S.planet,b.gx+","+b.gy):1),time=b&&PERF.animations?(now+hash(b.gx,b.gy,4)*4000)*speed:0,frame=b&&size>=16?Math.floor(time/180)%4:0;
      const variant=b?hash(b.gx,b.gy,8):hash(x,y,8);
      const wheel=BUILDINGS[item.k].needsWater,row=variant*3|0;
      const away=b&&stationAway(S.planet,b.gx+","+b.gy),sheet=away?textureOf(item.k)+"_leer":sheetName(item.k,b?.have.dir);
      if(b&&b.have.done){drawSite(b.have,bx,by,size,tall);continue}
      if(wheel&&b){bx+=DIRS[row][0]*size*SETTINGS.energy.wheelOverhang;by+=DIRS[row][1]*size*SETTINGS.energy.wheelOverhang}
      g.globalAlpha=item.alpha;
      if(!drawBuilding(g,sheet,frame,row,bx,by,size,tall)){g.fillStyle=MAP_COLOR[item.k];g.fillRect(bx,by,size,tall)}
      g.globalAlpha=1;
      if(!b)continue;
      if(size<28)continue;
      const d=BUILDINGS[b.have.k],color=d.sparks,p=(time%900)/900;
      if(!speed||!PERF.effects||!PERF.animations)continue;
      if(color)for(let i=0;i<3;i++)dot(color,bx+size*(.5+(i-1)*p*.4),by+size*(.8-Math.sin(p*3.14)*.3),size*.08);
      if(d.smoke)smoke.push([bx,by,time,size]);
    }
  }
  // Funken und Rauch nur für sichtbare Gebäude
  if(cached&&PERF.effects&&PERF.animations&&zoom/9>=28){
    let shown=0;
    for(const{item,x,y}of emitters){
      const size=zoom*item.pw,px=W/2+(x-camX)*zoom,py=H/2+(y-camY)*zoom;
      if(px>W||py>H+size||px<-size||py<-size)continue;
      if(++shown>SETTINGS.performance.maxEmitters)break;
      const d=BUILDINGS[item.k],time=now+hash(item.b.gx,item.b.gy,4)*4000,p=(time%900)/900;
      if(d.sparks)for(let i=0;i<3;i++)dot(d.sparks,px+size*(.5+(i-1)*p*.4),py+size*(.8-Math.sin(p*3.14)*.3),size*.08);
      if(d.smoke)smoke.push([px,py,time,size]);
    }
  }
  if(PERF.cables)drawCables();
  drawRanges();
  for(const[px,py,time,size]of smoke)for(let i=0;i<3;i++){
    const p=(time/1600+i/3)%1;
    dot(`rgba(210,210,220,${.6*(1-p)})`,px+size*(.68+p*.25),py+size*(.1-p*.8),size*(.12+p*.18));
  }
  drawGhost();
  g.restore();
  vignette();
  drawLaunch();
  if(PERF.effects)drawEffects();else effects.length=0;
}
const pts=new Map();let stroke=null,moved=0,gesture=false;
const pos=e=>{const r=cv.getBoundingClientRect();return{x:e.clientX-r.left,y:e.clientY-r.top}};
const cell=p=>{
  const divisions=3**buildLevel(),step=BUILD_GRID_MAX/divisions;
  const x=camX+(p.x-W/2)/zoom,y=camY+(p.y-H/2)/zoom,bx=Math.floor(x),by=Math.floor(y);
  const sx=Math.min(divisions-1,Math.floor((x-bx)*divisions)),sy=Math.min(divisions-1,Math.floor((y-by)*divisions));
  return[bx*BUILD_GRID_MAX+sx*step,by*BUILD_GRID_MAX+sy*step];
};
cv.oncontextmenu=e=>e.preventDefault();
cv.onpointerdown=e=>{
  cv.setPointerCapture(e.pointerId);
  if(!pts.size){moved=0;gesture=e.button!==0;stroke={at:cell(pos(e)),painted:false}}else gesture=true;
  pts.set(e.pointerId,pos(e));
};
cv.onpointerleave=()=>hover=null;
cv.onpointermove=e=>{
  hover=pos(e);
  if(tool==="info")showInfo(pos(e));
  const old=pts.get(e.pointerId);if(!old)return;
  const p=pos(e),other=[...pts].find(([id])=>id!==e.pointerId);
  moved+=Math.hypot(p.x-old.x,p.y-old.y);pts.set(e.pointerId,p);
  if(other){
    const o=other[1],a=Math.hypot(old.x-o.x,old.y-o.y);
    camX-=(p.x-old.x)/2/zoom;camY-=(p.y-old.y)/2/zoom;
    if(a>0)zoomAt((p.x+o.x)/2,(p.y+o.y)/2,zoom*Math.hypot(p.x-o.x,p.y-o.y)/a);
  }else if(tool&&tool!=="info"&&!gesture&&buildLevel()===2){
    // Ziehen baut: Feld für Feld, ohne Lücken und ohne Diagonalen
    const[tx,ty]=cell(p);let[x,y]=stroke.at,step=BUILD_GRID_MAX/3**buildLevel();
    if((tx!==x||ty!==y)&&!stroke.painted){stroke.painted=true;click(x,y,true)}
    while(x!==tx||y!==ty){
      if(Math.abs(tx-x)>=Math.abs(ty-y))x+=Math.sign(tx-x)*step;else y+=Math.sign(ty-y)*step;
      click(x,y,true);
    }
    stroke.at=[x,y];
  }else{camX-=(p.x-old.x)/zoom;camY-=(p.y-old.y)/zoom;pendingTerrainTiles.clear()}
};
cv.onpointerup=e=>{
  pts.delete(e.pointerId);
  if(tool==="info")showInfo(pos(e));
  if(!pts.size&&e.button===0&&!gesture&&!stroke.painted&&(moved<=8||tool&&buildLevel()===2)){
    const p=pos(e),fine=[camX+(p.x-W/2)/zoom,camY+(p.y-H/2)/zoom].map(v=>Math.floor(v*BUILD_GRID_MAX));
    click(...(tool?stroke.at:fine));
  }
};
cv.onpointercancel=e=>pts.delete(e.pointerId);
cv.onwheel=e=>{e.preventDefault();const p=pos(e);zoomAt(p.x,p.y,zoom*(e.deltaY<0?1.15:1/1.15))};

// WASD und Pfeiltasten
const keys=new Set();
addEventListener("keydown",e=>{keys.add(e.code);if(!e.repeat)selectToolByKey(e)});
addEventListener("keyup",e=>keys.delete(e.code));
addEventListener("blur",()=>keys.clear());
let lastFrame=0;
function move(t){
  const step=Math.min(t-lastFrame,50)*.6/zoom;lastFrame=t;
  const down=(a,b)=>keys.has(a)||keys.has(b)?1:0;
  if(playing&&$("research").hidden&&$("trans").hidden&&$("store").hidden){
    const dx=down("KeyD","ArrowRight")-down("KeyA","ArrowLeft"),dy=down("KeyS","ArrowDown")-down("KeyW","ArrowUp");
    camX+=dx*step;camY+=dy*step;if(dx||dy)pendingTerrainTiles.clear();
  }
  requestAnimationFrame(move);
}
requestAnimationFrame(move);

// Planetenkarte: Gelände wird je Planet einmal gezeichnet, für Fernansicht und Planetenauswahl
const terrains=new Map();
const planetExtent=k=>Math.ceil(PLANETS[k].radius*(PLANETS[k].ring?1.82:1))+1;
// Die Karte wird zeilenweise in kleinen Zeitscheiben aufgebaut, damit nichts einfriert
function terrain(k){
  const sd=seedOf(k);let m=terrains.get(k);
  if(!m||m.sd!==sd){
    const E=planetExtent(k),n=E<=80?SETTINGS.rendering.mapSamples:1,c=document.createElement("canvas");
    c.width=c.height=2*E*n;terrains.set(k,m={c,E,n,sd,row:0,done:false});
  }
  const o=m.c.getContext("2d"),width=m.c.width,start=performance.now();
  // Mehrere Prozessorkerne rechnen im Hintergrund, falls der Browser das erlaubt
  if(pool.active){
    if(!m.asked){m.asked=true;pool.grid(m,o,k,m.sd,m.E,m.n,2,()=>{const planet=planets.find(q=>q.k===k);if(planet)planet.dirty=true})}
    return m;
  }
  // Dieselbe Funktion wie beim Heranzoomen, damit alle Zoomstufen dieselbe Karte zeigen
  while(m.row<width&&performance.now()-start<SETTINGS.rendering.mapBuildBudgetMs){
    const line=o.createImageData(width,1);
    for(let x=0;x<width;x++){
      const p=pixel(-m.E+(x+.5)/m.n,-m.E+(m.row+.5)/m.n,k,sd),q=p&&(p.c||p);
      if(q)line.data.set([q[0],q[1],q[2],255],x*4);
    }
    o.putImageData(line,0,m.row++);
  }
  m.done=m.row>=width;
  return m;
}
// Fernansicht: alles auf einem Weltfeld fließt zu einem Feld zusammen
function paintBuildings(o,k,ox,oy,size){
  const cells=new Map();
  for(const[key,list]of groupBuildings(k))cells.set(key,merged(k,key,list,9)[0]);
  platforms(o,[...cells.keys()].map(k2=>k2.split(",").map(Number)).filter(([x,y])=>floating(k)||offPlanet(x+.5,y+.5,k)).map(([x,y])=>[ox+x*size,oy+y*size,size]));
  for(const[key,item]of[...cells].sort((a,b)=>a[0].split(",")[1]-b[0].split(",")[1])){
    const[x,y]=key.split(",").map(Number),px=ox+x*size,py=oy+y*size;
    o.globalAlpha=item.alpha*.5;o.fillStyle=MAP_COLOR[item.k];o.beginPath();o.ellipse(px+size/2,py+size*.7,size*.55,size*.35,0,0,7);o.fill();
    o.globalAlpha=1;
    if(!drawBuilding(o,sheetName(item.k),0,hash(x,y,8)*3|0,px,py,size))o.fillRect(px,py,size,size);
  }
}
const buildingMaps=new Map();
const buildingGroupsCache=new Map();
const buildingTileCaches=new Map();
function invalidateBuildingMap(k){
  if(typeof layerVersion!=="undefined")layerVersion++;deckCache.delete(k);coverageCache.clear();supplyCache.delete(k);energyCache.delete(k);werkCache.delete(k);buildingMaps.delete(k);buildingGroupsCache.delete(k);buildingTileCaches.delete(k);
  const planet=planets.find(o=>o.k===k);if(planet)planet.dirty=true;
}
// Plattformen ändern sich nur beim Bauen, nicht in jedem Bild
const deckCache=new Map();
function decksOf(k){
  let decks=deckCache.get(k);if(decks)return decks;
  decks=[];
  for(const[key,have]of Object.entries(S.b[k])){
    const[gx,gy]=key.split(",").map(Number),s=buildingSize(have),[w,h]=footprint(have);
    if(floating(k)||offPlanet((gx+w/2)/9,(gy+h/2)/9,k))
      for(let j=0;j<h;j+=s)for(let i=0;i<w;i+=s)decks.push([(gx+i)/9,(gy+j)/9,s/9]);
  }
  deckCache.set(k,decks);return decks;
}
function groupBuildings(k){
  if(buildingGroupsCache.has(k))return buildingGroupsCache.get(k);
  const groups=new Map();
  for(const[key,have]of Object.entries(S.b[k]||{})){
    const[gx,gy]=key.split(",").map(Number),tx=baseCell(gx),ty=baseCell(gy);
    const ox=(gx-tx*BUILD_GRID_MAX)/BUILD_GRID_MAX,oy=(gy-ty*BUILD_GRID_MAX)/BUILD_GRID_MAX,tileKey=tx+","+ty;
    if(!groups.has(tileKey))groups.set(tileKey,[]);
    groups.get(tileKey).push({have,gx,gy,ox,oy});
  }
  buildingGroupsCache.set(k,groups);
  return groups;
}
function buildingMap(k,E){
  const sheetLoaded=MAP_TYPES.every(k=>!!img(BDIR+sheetName(k))),cached=buildingMaps.get(k);
  if(cached&&cached.sheetLoaded===sheetLoaded)return cached.canvas;
  const canvas=document.createElement("canvas");const u=E<80?16:8;canvas.width=canvas.height=E*2*u;
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
  paintBuildings(ctx,k,E*u,E*u,u);
  buildingMaps.set(k,{canvas,sheetLoaded});
  return canvas;
}
function far(alpha=1){
  const{c,E}=terrain(S.planet);
  g.save();g.globalAlpha=alpha;
  const v=overview(S.planet);
  g.drawImage(v.done?v.c:c,W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  if(!v.done)g.drawImage(v.c,W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  g.drawImage(buildingMap(S.planet,E),W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  g.restore();
}
// Bild eines Planeten für die Auswahl
function paintPlanet(canvas,k){
  const{c,E,done}=terrain(k);
  canvas.width=canvas.height=E*8;const o=canvas.getContext("2d");o.imageSmoothingEnabled=false;
  o.drawImage(c,0,0,E*8,E*8);o.drawImage(buildingMap(k,E),0,0,E*8,E*8);
  return done&&MAP_TYPES.every(n=>!!img(BDIR+sheetName(n)));
}
