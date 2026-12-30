// Hier erweiterst du das Spiel
// orbit = Abstand zur Sonne (0-1), colors = Felder von tief nach hoch (ohne colors: Erd-Texturen)
const PLANETS={};
for(const[id,sys]of Object.entries(SYSTEMS))for(const[k,p]of Object.entries(sys.planets))
  PLANETS[k]=Object.assign(p,{system:id,radius:Math.round(p.radius*(sys.sizeFactor||1)),resources:p.resources||{}});
const seedOf=k=>S.seed+(PLANETS[k].seedOffset??[...k].reduce((h,c)=>(h*31+c.charCodeAt(0))%1000003,7));
// Rohstoffe und Gebäude werden in settings.js gepflegt
const RES=Object.fromEntries(SETTINGS.resources.map(r=>[r.id,[r.name,r.icon]]));
const BUILDINGS=SETTINGS.factories;
// Tippfehler in Kosten/Erzeugnissen melden und überspringen
for(const[k,d]of Object.entries(BUILDINGS))for(const list of[d.cost,d.make,d.use])for(const r in list||{})
  if(!RES[r]){console.warn(`Unbekannte Ressource "${r}" bei Gebäude "${k}"`);delete list[r]}
// Solarleistung je nach Abstand zum Stern (1 AE = 1)
const sunFactor=k=>PLANETS[k].au?1/PLANETS[k].au**SETTINGS.sunlight.falloff:1;
const powerMade=(planet,k)=>(BUILDINGS[k].power||0)*bonus(k)*(BUILDINGS[k].solar?sunFactor(planet):1);
const auText=k=>PLANETS[k].au?`${PLANETS[k].au.toLocaleString("de-DE")} AE • Solar ${Math.round(sunFactor(k)*100)} %`:"";
const textureOf=k=>BUILDINGS[k].texture||k;
// Texturblatt eines Gebäudes; Wasserräder haben je Wasserrichtung ein eigenes
const DIR_NAMES=["unten","oben","links","rechts"];
const sheetName=(k,dir=3)=>textureOf(k)+(BUILDINGS[k].directions?"_"+DIR_NAMES[dir]:"");
const has=(S,k)=>Object.values(S.b).some(p=>Object.values(p).some(b=>b.k===k&&!b.done));
const QUESTS=[
  ["Baue ein Holzwerk",S=>has(S,"wood")],["Baue ein Steinwerk",S=>has(S,"stone")],
  ["Baue ein Eisenwerk",S=>has(S,"iron")],["Baue ein Kupferwerk",S=>has(S,"copper")],["Erforsche Elektronik und baue eine Elektronikfabrik",S=>has(S,"elektronik")],
  ["Baue eine Zahnradfabrik",S=>has(S,"gear")],
  ["Baue ein Stahlwerk",S=>has(S,"steel")],["Baue den Raketenstartplatz (braucht Gold)",S=>has(S,"rocket")],
  ["Lande auf dem Mars und baue einen Kristallbohrer",S=>has(S,"crystal")],["Sammle 100 Kristall",S=>Object.values(S.res).some(v=>v.crystal>=100)]
];
