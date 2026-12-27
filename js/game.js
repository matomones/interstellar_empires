const KEY="interstellar-empires-v3";
const $=id=>document.getElementById(id),cv=$("c"),g=cv.getContext("2d");
const BUILD_GRID_MAX=9;
const GRID_VERSION=5;
// Jeder Planet hat sein eigenes Inventar; alte Spielstände: Vorrat geht an die Erde
function normalize(d){
  if(Object.values(d.res).some(v=>typeof v==="number"))d.res={erde:d.res};
  for(const k in PLANETS){
    const inv=d.res[k]=d.res[k]||{},all=d.b[k]=d.b[k]||{};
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
const capacity=k=>Object.values(S.b[k]).reduce((a,h)=>a+(BUILDINGS[h.k].storage||0),SETTINGS.baseStorage);
const totalResources=stock=>Object.keys(RES).reduce((total,r)=>total+(stock[r]||0),0);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}};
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
const say=t=>{msg=t;msgUntil=Date.now()+SETTINGS.gameplay.notificationDurationMs;ui()};
const price=(k,tier)=>Object.entries(BUILDINGS[k].cost).map(([r,v])=>[r,v*tier]);
const text=p=>p.map(([r,v])=>v+" "+RES[r][0]).join(", ");
const seed=()=>S.seed+Object.keys(PLANETS).indexOf(S.planet)*99;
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
    }else if(!t.water&&rand>.72&&(["merkur","mars","pluto"].includes(S.planet)||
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
const gridIndex=new Map();
function markCells(map,all){
  for(const[key,have]of Object.entries(all)){
    const[x,y]=key.split(",").map(Number),s=buildingSize(have);
    for(let dy=0;dy<s;dy++)for(let dx=0;dx<s;dx++)map.set((x+dx)+","+(y+dy),key);
  }
  return map;
}
function cellsOf(k){
  if(!gridIndex.has(k))gridIndex.set(k,markCells(new Map(),S.b[k]||{}));
  return gridIndex.get(k);
}
// Alle Felder direkt neben einem Block
function around(x,y,s){
  const list=[];for(let i=0;i<s;i++)list.push((x-1)+","+(y+i),(x+s)+","+(y+i),(x+i)+","+(y-1),(x+i)+","+(y+s));
  return list;
}
function buildingAt(all,x,y){
  const key=cellsOf(S.planet).get(x+","+y);
  return key?{key,have:all[key]}:null;
}
function blocksTouch(a,b){
  const overlapX=a.x<b.x+b.size&&a.x+a.size>b.x,overlapY=a.y<b.y+b.size&&a.y+a.size>b.y;
  return(a.x+a.size===b.x||b.x+b.size===a.x)&&overlapY||
    (a.y+a.size===b.y||b.y+b.size===a.y)&&overlapX;
}
const blocksOverlap=(a,b)=>a.x<b.x+b.size&&a.x+a.size>b.x&&a.y<b.y+b.size&&a.y+a.size>b.y;
function touchesPlanet(x,y,size,level=buildLevel()){
  const mid=Math.floor(size/2);
  return NEAR.some(([a,b])=>!inSpace(x+mid+a*size,y+mid+b*size,level));
}
const hasAdjacentBuilding=(all,x,y,size)=>around(x,y,size).some(c=>cellsOf(S.planet).has(c));
function overlapsBuilding(all,x,y,size){
  const map=cellsOf(S.planet);
  for(let dy=0;dy<size;dy++)for(let dx=0;dx<size;dx++)if(map.has((x+dx)+","+(y+dy)))return true;
  return false;
}
// Alle Gebäude müssen über Nachbarn mit dem Planeten verbunden bleiben
function connected(all){
  const cells=Object.entries(all).map(([key,have])=>{
    const[x,y]=key.split(",").map(Number);
    return{key,x,y,size:buildingSize(have)};
  });
  const todo=cells.filter(({key,x,y,size})=>{
    const level=all[key].level||0;
    return!inSpace(x+Math.floor(size/2),y+Math.floor(size/2),level)||touchesPlanet(x,y,size,level);
  });
  const seen=new Set(todo.map(({key})=>key));
  const map=markCells(new Map(),all),byKey=new Map(cells.map(b=>[b.key,b]));
  while(todo.length){
    const{x,y,size}=todo.pop();
    for(const c of around(x,y,size)){const key=map.get(c);if(key&&!seen.has(key)){seen.add(key);todo.push(byKey.get(key))}}
  }
  return seen.size===cells.length;
}

function click(x,y,drag){
  if(tool&&buildLevel()<2)return say("Zum Bauen und Abreißen näher heranzoomen.");
  const all=S.b[S.planet],existing=buildingAt(all,x,y),key=existing?existing.key:x+","+y,have=existing?existing.have:null;
  if(tool==="remove"){
    if(!have)return;
    for(const[r,v]of price(have.k,1))inv()[r]+=v/2;
    const ok=connected(all);delete all[key];
    if(ok&&!connected(all)){all[key]=have;for(const[r,v]of price(have.k,1))inv()[r]-=v/2;return say("Daran hängen noch andere Gebäude.")}
    gridIndex.delete(S.planet);invalidateBuildingMap(S.planet);save();return say("Abgerissen, die Hälfte ist zurück.");
  }
  if(!tool){if(have)say(BUILDINGS[have.k].name);return}
  if(drag&&have)return;
  const d=BUILDINGS[tool];
  if(PLANETS[S.planet].noBuild)return say("Auf einem Stern kann man nicht bauen.");
  if(have)return say("Hier steht schon ein Gebäude.");
  const level=buildLevel(),size=have?buildingSize(have):BUILD_GRID_MAX/3**level;
  if(!have&&overlapsBuilding(all,x,y,size))return say("Hier steht schon ein Gebäude.");
  if(!have&&tileAtBuildCell(x,y,level).water)return say("Auf Wasser kann man nicht bauen.");
  if(!have&&inSpace(x,y,level)&&!touchesPlanet(x,y,size,level)&&!hasAdjacentBuilding(all,x,y,size))return say("Im Weltraum musst du an den Planeten oder ein Gebäude anbauen.");
  if(d.single&&(have||has(S,tool)))return say("Davon brauchst du nur einen.");
  const cost=price(tool,1);
  if(cost.some(([r,v])=>inv()[r]<v))return say("Nicht genug: "+text(cost));
  for(const[r,v]of cost)inv()[r]-=v;
  all[key]={k:tool,tier:1,level};markCells(cellsOf(S.planet),{[key]:all[key]});invalidateBuildingMap(S.planet);save();say(d.name+" gebaut");
}

// Produktion und Bedarf pro Sekunde, nach Gebäudeart
function allFlows(){
  const sum={},planet=S.planet;
  for(const{k}of Object.values(S.b[planet])){
    const d=BUILDINGS[k],speed=outputFactor(planet,d);
    for(const[list,sign]of[[d.make,1],[d.use,-1]])for(const r in list||{}){
      const s=sum[r]||(sum[r]={}),factor=sign>0?resourceFactor(planet,r):speed;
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
  const flows=allFlows(),html=Object.entries(RES).map(([r,[n,i]])=>{
    const f=Object.entries(flows[r]||{}),plus=f.reduce((a,[,v])=>a+Math.max(v,0),0),minus=f.reduce((a,[,v])=>a+Math.min(v,0),0);
    const more=openRes===r?`<div>${n}: ${f.length?f.map(([k,v])=>`<br>${BUILDINGS[k].name} ${tag(v)}`).join(""):"noch nichts"}</div>`:"";
    return`<li data-r="${r}"><p><img src="textures/${i}.png" alt="${n}"><b>${Math.floor(inv()[r])}</b>${plus?tag(plus):""}${minus?tag(minus):""}</p>${more}</li>`;
  }).join("")+`<li class="storage"><span style="color:${storageColor}">Lager: ${Math.floor(stockTotal)}/${storageCapacity}</span><div class="storage-meter" role="progressbar" aria-label="Lagerfüllstand" aria-valuemin="0" aria-valuemax="${storageCapacity}" aria-valuenow="${Math.min(stockTotal,storageCapacity)}"><div style="width:${storageRatio*100}%"></div></div></li>`;
  if(html!==lastRes)$("res").innerHTML=lastRes=html;
  for(const e of $("bar").querySelectorAll("[data-r]"))e.classList.toggle("minus",inv()[e.dataset.r]<+e.dataset.v);
  const q=QUESTS[S.quest];
  $("quest").textContent=q?"Auftrag: "+q[0]:"Alle Aufträge erledigt!";
  const d=BUILDINGS[tool];
  const gridHint=buildLevel()<2?" Zum Bauen näher heranzoomen.":"";
  $("info").textContent=Date.now()<msgUntil?msg:tool==="remove"?"Tippe auf ein Gebäude, um es abzureißen.":
    d?`${d.name}: ${text(price(tool,1))}${d.use?". Verbraucht "+Object.keys(d.use).map(r=>RES[r][0]).join(" und "):""}${gridHint}`:PLANETS[S.planet].name+": Wähle ein Gebäude.";
}
const icon=r=>`<img class="mini" src="textures/${RES[r][1]}.png" alt="${RES[r][0]}">`;
const rates=(o,sign,cls,factor)=>Object.entries(o||{}).map(([r,v])=>`<span class="${cls}">${sign}${+(v*factor(r)).toFixed(2)}${icon(r)}/s</span>`).join("");
function buildBar(){
  tool=null;$("bar").innerHTML="";
  const list=Object.entries(BUILDINGS).filter(([,d])=>!d.only||d.only===S.planet);
  const tools=[...list,["remove",null]];
  for(let i=0;i<tools.length;i++){
    const[k,d]=tools[i],shortcut=i+1;
    const b=document.createElement("button");
    b.dataset.tool=k;b.dataset.shortcut=shortcut;
    b.innerHTML=d?`<kbd class="shortcut">${shortcut}</kbd><i class="art" style="background-image:url(textures/gebaeude/einzeln/${textureOf(k)}.png)"></i><strong>${d.name}</strong>
      <span class="line">${Object.entries(d.cost).map(([r,v])=>`<span data-r="${r}" data-v="${v}">${v}${icon(r)}</span>`).join("")}</span>
      <span class="line">${rates(d.use,"−","minus",()=>outputFactor(S.planet,d))}${rates(d.make,"+","plus",r=>resourceFactor(S.planet,r))||(d.storage?`+${d.storage} Lager`:"Öffnet Planeten")}</span>`:`<kbd class="shortcut">${shortcut}</kbd><strong>Abreißen</strong>`;
    b.onclick=()=>{tool=tool===k?null:k;msgUntil=0;syncToolButtons();ui()};
    $("bar").appendChild(b);
  }
}
function syncToolButtons(){
  for(const b of $("bar").children)b.classList.toggle("on",tool!==null&&b.dataset.tool===tool);
}
function selectToolByKey(e){
  if(!playing)return;
  if(e.code==="Escape"){
    e.preventDefault();tool=null;msgUntil=0;syncToolButtons();ui();return;
  }
  if(e.ctrlKey||e.altKey||e.metaKey||e.shiftKey)return;
  const match=/^(?:Digit|Numpad)([1-9])$/.exec(e.code);
  if(!match)return;
  const b=$("bar").querySelector(`[data-shortcut="${match[1]}"]`);
  if(!b)return;
  e.preventDefault();tool=b.dataset.tool;msgUntil=0;syncToolButtons();ui();
}
function produce(dt){
  for(const[planet,all]of Object.entries(S.b)){
    const stock=S.res[planet],cap=capacity(planet);
    for(const{k}of Object.values(all)){
      const d=BUILDINGS[k],speed=outputFactor(planet,d),out=Object.keys(d.make||{}),use=Object.entries(d.use||{});
      const afterUse=totalResources(stock)-use.reduce((total,[,v])=>total+v*dt*speed,0);
      // Stillstand ohne Ertrag, bei vollem Lager oder fehlendem Material
      if(!speed||!out.length||afterUse>=cap||use.some(([r,v])=>stock[r]<v*dt*speed))continue;
      for(const[r,v]of use)stock[r]-=v*dt*speed;
      for(const r of out){
        const amount=d.make[r]*dt*resourceFactor(planet,r),room=Math.max(0,cap-totalResources(stock));
        stock[r]+=Math.min(amount,room);
      }
    }
  }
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
    const s=buildingSize(b.have);
    if(s>=block){whole.push({ox:b.ox,oy:b.oy,part:s/9,k:b.have.k,alpha:1,b});continue}
    const x=Math.floor(Math.round(b.ox*9)/block),y=Math.floor(Math.round(b.oy*9)/block),pid=x+","+y;
    let p=parts.get(pid);if(!p)parts.set(pid,p={x,y,area:0,types:{}});
    p.area+=s*s;p.types[b.have.k]=(p.types[b.have.k]||0)+s*s;
  }
  for(const p of parts.values()){
    const type=Object.keys(p.types).sort((a,b)=>p.types[b]-p.types[a])[0];
    whole.push({ox:p.x*block/9,oy:p.y*block/9,part:block/9,k:type,alpha:Math.min(1,.55+p.area/(block*block))});
  }
  cache.set(id,whole);return whole;
}
function draw(){
  requestAnimationFrame(draw);
  const r=devicePixelRatio||1;W=cv.clientWidth;H=cv.clientHeight;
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
  if(zoom<30){pendingTerrainTiles.clear();far();vignette();return}
  g.save();
  const halfX=W/(2*zoom)+1,halfY=H/(2*zoom)+1,groups=groupBuildings(S.planet);
  const x0=Math.floor(camX-halfX),x1=camX+halfX,y0=Math.floor(camY-halfY),y1=camY+halfY;
  scenery(x0,y0,Math.ceil(x1),Math.ceil(y1));
  const decks=[];
  for(const[key,have]of Object.entries(S.b[S.planet])){
    const[gx,gy]=key.split(",").map(Number),w=buildingSize(have)/9;
    if(floating(S.planet)||offPlanet(gx/9+w/2,gy/9+w/2,S.planet))decks.push([W/2+(gx/9-camX)*zoom,H/2+(gy/9-camY)*zoom,w*zoom]);
  }
  platforms(g,decks);
  // Wellen auf jedem Wasserfeld der aktuellen Feinheit
  const n=3**buildLevel(),cell=zoom/n;
  for(let y=Math.floor((camY-H/2/zoom)*n);y<=(camY+H/2/zoom)*n;y++)for(let x=Math.floor((camX-W/2/zoom)*n);x<=(camX+W/2/zoom)*n;x++){
    if((hash(x,y,2)*20+now/600)%20>=1||!tileAtBuildCell(x*9/n,y*9/n,buildLevel()).water)continue;
    const px=W/2+(x/n-camX)*zoom,py=H/2+(y/n-camY)*zoom;
    dot("#fff6",px+cell*.25,py+cell*.45,cell*.18);dot("#fff6",px+cell*.5,py+cell*.38,cell*.18);
  }
  // Ein Feld Rand mehr, damit große Gebäude am Bildschirmrand nicht fehlen
  for(let y=y0-1;y<=y1;y++)for(let x=x0-1;x<=x1;x++){
    const list=groups.get(x+","+y);if(!list)continue;
    for(const item of [...merged(S.planet,x+","+y,list,9/3**buildLevel())].sort((a,b)=>a.oy-b.oy)){
      const size=zoom*item.part,bx=W/2+(x+item.ox-camX)*zoom,by=H/2+(y+item.oy-camY)*zoom;
      const b=item.b,speed=outputFactor(S.planet,BUILDINGS[item.k]),time=b?(now+hash(b.gx,b.gy,4)*4000)*speed:0,frame=b&&size>=16?Math.floor(time/180)%4:0;
      const variant=b?hash(b.gx,b.gy,8):hash(x,y,8);
      g.save();g.globalAlpha*=item.alpha;
      const fusion=b?fusionTile(b.gx,b.gy,b.have,buildingSize(b.have),S.b[S.planet]):null;
      if(!(fusion&&drawFusionBuilding(g,textureOf(item.k),fusion,frame,bx,by,size))&&
        !drawBuilding(g,textureOf(item.k),frame,variant*3|0,bx,by,size)){g.fillStyle=MAP_COLOR[item.k];g.fillRect(bx,by,size,size)}
      g.restore();
      if(!b)continue;
      if(size<28)continue;
      const d=BUILDINGS[b.have.k],color=d.sparks,p=(time%900)/900;
      if(!speed)continue;
      if(color&&!(fusion&&fusion.roof!==null))for(let i=0;i<3;i++)dot(color,bx+size*(.5+(i-1)*p*.4),by+size*(.8-Math.sin(p*3.14)*.3),size*.08);
      if(d.smoke)smoke.push([bx,by,time,size]);
      if(fusion&&fusion.roof!==null&&fusion.extra==="schornstein")smoke.push([bx-size*.18,by+size*.2,time,size]);
    }
  }
  for(const[px,py,time,size]of smoke)for(let i=0;i<3;i++){
    const p=(time/1600+i/3)%1;
    dot(`rgba(210,210,220,${.6*(1-p)})`,px+size*(.68+p*.25),py+size*(.1-p*.8),size*(.12+p*.18));
  }
  g.restore();
  vignette();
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
cv.onpointermove=e=>{
  const old=pts.get(e.pointerId);if(!old)return;
  const p=pos(e),other=[...pts].find(([id])=>id!==e.pointerId);
  moved+=Math.hypot(p.x-old.x,p.y-old.y);pts.set(e.pointerId,p);
  if(other){
    const o=other[1],a=Math.hypot(old.x-o.x,old.y-o.y);
    camX-=(p.x-old.x)/2/zoom;camY-=(p.y-old.y)/2/zoom;
    if(a>0)zoomAt((p.x+o.x)/2,(p.y+o.y)/2,zoom*Math.hypot(p.x-o.x,p.y-o.y)/a);
  }else if(tool&&!gesture&&buildLevel()===2){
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
  if(!pts.size&&e.button===0&&!gesture&&!stroke.painted&&(moved<=8||tool&&buildLevel()===2))click(...stroke.at);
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
  if(playing){
    const dx=down("KeyD","ArrowRight")-down("KeyA","ArrowLeft"),dy=down("KeyS","ArrowDown")-down("KeyW","ArrowUp");
    camX+=dx*step;camY+=dy*step;if(dx||dy)pendingTerrainTiles.clear();
  }
  requestAnimationFrame(move);
}
requestAnimationFrame(move);

// Planetenkarte: Gelände wird je Planet einmal gezeichnet, für Fernansicht und Planetenauswahl
const terrains=new Map();
const planetExtent=k=>Math.ceil(PLANETS[k].radius*(k==="saturn"?1.82:1))+1;
function terrain(k,step=1){
  const sd=S.seed+Object.keys(PLANETS).indexOf(k)*99;
  const key=k+":"+step,cached=terrains.get(key);
  if(cached&&cached.sd===sd)return cached;
  const E=planetExtent(k),width=Math.ceil(2*E/step);
  const c=document.createElement("canvas");c.width=c.height=width;
  const o=c.getContext("2d"),pixels=o.createImageData(width,width),palette=PLANETS[k].colors||
    ["#345b84","#427e9b","#c9ac6b","#ad9860","#579449","#4a843e","#6c795e","#858a7a","#929890","#a5a99f","#d8aa61","#b9a64e","#dcebf0","#278ba2"];
  for(let y=0;y<width;y++)for(let x=0;x<width;x++){
    const t=tileAt(-E+x*step,-E+y*step,k,sd);
    const rx=-E+x*step+.5,ry=-E+y*step+.5,color=!t.space&&!t.water&&rockAt(rx,ry,k,sd)?ROCK[k]:t.color||t.mapColor||(t.space?null:t.water?"#276bb2":palette[Math.min(palette.length-1,(t.sy||0)/16|0)]);
    if(!color)continue;
    const index=(y*width+x)*4,factor=Math.max(0,Math.min(1.5,1-(t.shade||0)));
    pixels.data[index]=Math.min(255,parseInt(color.slice(1,3),16)*factor);
    pixels.data[index+1]=Math.min(255,parseInt(color.slice(3,5),16)*factor);
    pixels.data[index+2]=Math.min(255,parseInt(color.slice(5,7),16)*factor);
    pixels.data[index+3]=255;
  }
  o.putImageData(pixels,0,0);
  const result={c,E,sd};terrains.set(key,result);
  return result;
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
    if(!drawBuilding(o,item.k,0,hash(x,y,8)*3|0,px,py,size))o.fillRect(px,py,size,size);
  }
}
const buildingMaps=new Map();
const buildingGroupsCache=new Map();
const buildingTileCaches=new Map();
function invalidateBuildingMap(k){
  buildingMaps.delete(k);buildingGroupsCache.delete(k);buildingTileCaches.delete(k);
  const planet=planets.find(o=>o.k===k);if(planet)planet.dirty=true;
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
  const sheetLoaded=MAP_TYPES.every(k=>!!img(BDIR+textureOf(k))),cached=buildingMaps.get(k);
  if(cached&&cached.sheetLoaded===sheetLoaded)return cached.canvas;
  const canvas=document.createElement("canvas");const u=E<80?16:8;canvas.width=canvas.height=E*2*u;
  const ctx=canvas.getContext("2d");ctx.imageSmoothingEnabled=false;
  paintBuildings(ctx,k,E*u,E*u,u);
  buildingMaps.set(k,{canvas,sheetLoaded});
  return canvas;
}
function far(alpha=1){
  const{c,E}=terrain(S.planet,1);
  g.save();g.globalAlpha=alpha;
  const v=overview(S.planet);
  g.drawImage(v.done?v.c:c,W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  if(!v.done)g.drawImage(v.c,W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  g.drawImage(buildingMap(S.planet,E),W/2-(E+camX)*zoom,H/2-(E+camY)*zoom,E*2*zoom,E*2*zoom);
  g.restore();
}
// Bild eines Planeten für die Auswahl
function paintPlanet(canvas,k){
  const{c,E}=terrain(k,1);
  canvas.width=canvas.height=E*8;const o=canvas.getContext("2d");o.imageSmoothingEnabled=false;
  o.drawImage(c,0,0,E*8,E*8);o.drawImage(buildingMap(k,E),0,0,E*8,E*8);
  return MAP_TYPES.every(n=>!!img(BDIR+textureOf(n)));
}
