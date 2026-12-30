// Weltraum (unbegrenzt) und Planet
function hash(x,y,s){let h=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(s,1442695041);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296}
function noise(x,y,s){
  const X=Math.floor(x),Y=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),mix=(a,b,t)=>a+(b-a)*t;
  return mix(mix(hash(X,Y,s),hash(X+1,Y,s),u),mix(hash(X,Y+1,s),hash(X+1,Y+1,s),u),v);
}
const earthSeaLevels=new Map();
function terrainElevation(x,y,seed){
  return noise(x/18,y/18,seed)*.75+noise(x/6,y/6,seed+7)*.25;
}
function earthSeaLevel(seed){
  if(earthSeaLevels.has(seed))return earthSeaLevels.get(seed);
  const radius=56,heights=[];
  for(let y=-radius;y<=radius;y+=2)for(let x=-radius;x<=radius;x+=2)
    if(x*x+y*y<=radius*radius)heights.push(terrainElevation(x,y,seed));
  heights.sort((a,b)=>a-b);
  const level=heights[Math.floor(heights.length*.7)];
  if(earthSeaLevels.size>16)earthSeaLevels.clear();
  earthSeaLevels.set(seed,level);
  return level;
}
const images={},terrainVersions=new Map();
function terrainVersionFor(planet){
  const ground=PLANETS[planet].earth?"boden/erde":"boden/"+PLANETS[planet].ground;
  return(terrainVersions.get(ground)||0)+(terrainVersions.get(ground+"_biome")||0)+(terrainVersions.get("boden/erde_biome")||0)+(terrainVersions.get("boden/korn")||0);
}
function img(name){
  if(!images[name]){
    const i=images[name]=new Image();
    if(name.startsWith("boden/"))
      i.onload=()=>terrainVersions.set(name,(terrainVersions.get(name)||0)+1);
    i.src="textures/"+name+(name.endsWith(".svg")?"":".png");
  }
  const i=images[name];return i.complete&&i.naturalWidth?i:null;
}
// Erd-Atlas: 0-3 Wasser, 4 Strand, 5-7 Grün, 8-9 Berge; weitere Biome in biome.svg
// Liefert Aussehen eines Feldes: texture oder color, dazu space/water
const P0=planet=>PLANETS[planet].gas;
function variant(x,y,seed){
  const deco=hash(x,y,1)<SETTINGS.terrain.detailChance;
  return(hash(x,y,11)*3|0)+(deco?3:0);
}
function makeTile(x,y,planet,seed,resolution=1){
  const wx=x/resolution,wy=y/resolution,u=wx/2,q=wy/2;
  const P=PLANETS[planet],R=P.radius,d=Math.hypot(wx,wy),shade=hash(x,y,seed+3)*.03+(noise(wx/(P0(planet)?14:4),wy/(P0(planet)?2:4),seed+61)-.5)*.22;
  if(P.ring){
    // Schräger Ring: hinten vom Planeten verdeckt, vorne darüber
    const v=wy-wx*.22,e=Math.hypot(wx/(R*1.8),v/(R*.55));
    if(e>.64&&e<1&&Math.abs(e-.83)>.025&&(d>R||v>0)){
      const color=["#b89a66","#e8d3a0","#cbb27c","#f4e4b8","#a88c5c"][(e*28|0)%5];
      return d>R?{space:true,color,shade,texture:"sterne/star-background-1"}:{color,shade};
    }
  }
  if(d>R)return{space:true,texture:"sterne/star-background-"+(1+(hash(x,y,seed)*25|0))};
  const h=terrainElevation(wx,wy,seed);
  let level=[.22,.29,.35,.42,.47,.57,.66,.74,.81].filter(l=>h>l).length;
  const c=P.colors;
  if(!c){
    const sea=earthSeaLevel(seed),landHeight=h-sea;
    if(landHeight<=0){
      const depth=sea-h,temperature=1-Math.abs(wy)/R+(noise(wx/12,wy/12,seed+23)-.5)*.18;
      if(depth<.16&&temperature>.35&&noise(wx/6+18,wy/6-13,seed+41)>.58)
        return{water:true,mapColor:"#278ba2",texture:"boden/erde_biome",sx:variant(x,y,seed)*16,sy:48,shade};
      level=3-Math.min(3,Math.floor((sea-h)*12));
      return{water:true,texture:"boden/erde",sx:variant(x,y,seed)*16,sy:level*16,shade};
    }
    const humidity=noise(wx/8+14,wy/8-5,seed+19);
    const temperature=1-Math.abs(wy)/R+(noise(wx/12,wy/12,seed+23)-.5)*.18;
    const roughness=noise(wx/4,wy/4,seed+31);
    if(temperature<.24)return{mapColor:"#dcebf0",texture:"boden/erde_biome",sx:variant(x,y,seed)*16,sy:32,shade};
    else if(landHeight<.035)level=4;
    else if(landHeight>.225)level=8;
    else if(temperature>.58&&humidity<.34)return{mapColor:"#d8aa61",texture:"boden/erde_biome",sx:variant(x,y,seed)*16,sy:0,shade};
    else if(temperature>.46&&humidity<.62)return{mapColor:"#b9a64e",texture:"boden/erde_biome",sx:variant(x,y,seed)*16,sy:16,shade};
    else if(humidity>.62)level=6;
    else level=5;
    if(level>=8){
      if(landHeight>.3)level=9;
      const slope=terrainElevation(wx+1,wy+1,seed)-terrainElevation(wx-1,wy-1,seed),ridge=1-Math.abs(noise(wx/2.2,wy/2.2,seed+91)*2-1);
      return{texture:"boden/erde",sx:variant(x,y,seed)*16,sy:level*16,shade:Math.max(-.22,Math.min(.35,slope*6+(.55-ridge*ridge*ridge)*.45))};
    }
    return{water:level<4,texture:"boden/erde",sx:variant(x,y,seed)*16,sy:level*16,shade};
  }
  if(P.gas){
    // Wolkenbänder, durch Rauschen verwirbelt
    const band=(q+noise(u/8,q/4,seed)*(P.bands?.swirl??5))/(P.bands?.width??3.2);
    level=[3,5,7,4,6,2,8,1][((Math.floor(band)%8)+8)%8];
  }
  let color=c[level];
  const look=sh=>color===c[level]&&P.ground?{texture:"boden/"+P.ground,sx:variant(x,y,seed)*16,sy:level*16,shade:sh}:{color,shade:sh};
  const spot=Math.hypot((wx-R*.42)/(R*.26),(wy-R*.4)/(R*.16))+noise(wx/2,wy/2,9)*.2;
  const hit=P.spot?.find(([l])=>spot<l);if(hit)color=hit[1];
  if(P.polarCaps&&Math.abs(wy)+noise(wx/3,wy/3,seed)*5>R*P.polarCaps.from)color=P.polarCaps.color;
  if(P.heart&&Math.hypot(wx+3,wy-2)+noise(wx/2,wy/2,seed)*3<R*P.heart.radius)color=P.heart.color;
  if(P.craters!==undefined){
    const X=Math.floor(u/7),Y=Math.floor(q/7);
    if(hash(X,Y,seed+5)>P.craters){
      const k=Math.hypot(u-X*7-3,q-Y*7-3),r=1.5+hash(X,Y,seed+6)*1.6;
      if(k<r)return look(.35);
      if(k<r+1)return look(-.22);
    }
  }
  // Zwei zusätzliche Biome je Planet als große Flecken
  if(color===c[level]){
    const n=P.gas?noise(wx/11,wy/2.5,seed+51):noise(wx/13,wy/13,seed+51),row=P.gas?(n>.76?(P.gasBiomeRow??1):-1):n>.62?0:n<.37?1:-1;
    if(row>=0&&P.ground&&P.biomeColors)return{texture:"boden/"+P.ground+"_biome",sx:variant(x,y,seed)*16,sy:row*16,mapColor:P.biomeColors[row],shade:shade/2};
  }
  return look(shade/2);
}
// Zwischenspeicher mit Zahlen als Schlüssel (deutlich schneller als zusammengesetzte Texte)
const tileCache={maps:new Map(),count:0,planet:null,seed:null,res:null,map:null};
function tileAt(x,y,planet,seed,resolution=1){
  const c=tileCache;
  if(planet!==c.planet||seed!==c.seed||resolution!==c.res){
    const id=planet+seed+":"+resolution;let m=c.maps.get(id);
    if(!m)c.maps.set(id,m=new Map());
    c.planet=planet;c.seed=seed;c.res=resolution;c.map=m;
  }
  const key=(x+32768)*65536+(y+32768);let t=c.map.get(key);
  if(!t){
    t=makeTile(x,y,planet,seed,resolution);
    if(++c.count>2e5){c.maps.clear();c.count=1;c.map=new Map();c.maps.set(planet+seed+":"+resolution,c.map)}
    c.map.set(key,t);
  }
  return t;
}
