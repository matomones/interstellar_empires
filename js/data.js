// Hier erweiterst du das Spiel
// orbit = Abstand zur Sonne (0-1), colors = Felder von tief nach hoch (ohne colors: Erd-Texturen)
const PLANETS={
  merkur:{name:"Merkur",img:"Merkur",orbit:0.16,size:24,radius:28,needsRocket:true,
    colors:["#4a4a4a","#555555","#606060","#6b6b6b","#8a8580","#767676","#828282","#8e8e8e","#a3a3a3","#bcbcbc"]},
  venus:{gas:true,name:"Venus",img:"Venus",orbit:0.26,size:32,radius:44,needsRocket:true,
    colors:["#7a4e12","#8c5c16","#9e6a1a","#b0781f","#e0b866","#c08a2c","#cc9838","#d8a748","#a8702a","#8a5520"]},
  erde:{name:"Erde",img:"Erde",orbit:0.36,size:36,radius:56},
  mars:{name:"Mars",img:"Mars",orbit:0.46,size:30,radius:44,needsRocket:true,
    colors:["#5a1f16","#6e271a","#83301e","#983b23","#c98452","#b04a28","#bd5a2f","#c86a38","#8d6f66","#b39a91"]},
  jupiter:{gas:true,name:"Jupiter",img:"Jupiter",orbit:0.59,size:52,radius:72,needsRocket:true,
    colors:["#8f5a3c","#a86e48","#c08558","#d39c6c","#f2e2c4","#e8c99a","#f0d8ae","#d9ab7a","#b5653f","#a0432c"]},
  saturn:{gas:true,name:"Saturn",img:"Saturn",orbit:0.7,size:50,radius:64,needsRocket:true,
    colors:["#9c7a3c","#ad8a48","#be9a55","#cfaa63","#f5e4b0","#dcbc72","#e6c984","#efd596","#c9a25c","#b58c4a"]},
  uranus:{gas:true,name:"Uranus",img:"Uranus",orbit:0.8,size:40,radius:52,needsRocket:true,
    colors:["#1585a0","#1a98b4","#20abc8","#2bbdd8","#b8f0f5","#45cfe5","#62d8ea","#80e0ee","#a0e8f2","#d8f8fa"]},
  neptun:{gas:true,name:"Neptun",img:"Neptun",orbit:0.9,size:40,radius:52,needsRocket:true,
    colors:["#0b2a6e","#0e3586","#12419e","#174eb6","#7fb0f0","#2260c8","#2f70d4","#3f80de","#5a96e8","#9cc0f5"]},
  pluto:{name:"Pluto",img:"Pluto",orbit:1.0,size:20,radius:24,needsRocket:true,
    colors:["#6e5f50","#7d6d5c","#8c7b68","#9b8975","#e8dcc4","#b5a48c","#c3b39b","#d0c2ab","#5a4a3c","#453830"]}
};
// Name und Icon jedes Rohstoffs
const RES={wood:["Holz","icons/Icons-Wood"],stone:["Stein","icons/Icons-Stone"],iron:["Eisen","icons/Icons-Iron"],gold:["Gold","icons/Icons-Gold"],
  gear:["Zahnräder","icons/Icons-IronGear"],steel:["Stahl","icons/Icons-Steel"],crystal:["Kristall","icons/Icons-KristallGear"]};
const MAX_TIER=8;
// cost je Stufe; make/use je Sekunde und Stufe; only = nur auf diesem Planeten; single = nur einmal
const BUILDINGS={
  wood:{name:"Holzwerk",icon:"icons/Icons-Wood",cost:{wood:10},make:{wood:1}},
  stone:{name:"Steinwerk",icon:"icons/Icons-Stone",cost:{wood:25},make:{stone:.6}},
  iron:{name:"Eisenwerk",icon:"icons/Icons-Iron",cost:{wood:30,stone:20},make:{iron:.4}},
  gold:{name:"Goldwerk",icon:"icons/Icons-Gold",cost:{stone:40,iron:30},make:{gold:.2}},
  gear:{name:"Zahnradfabrik",icon:"icons/Icons-IronGear",cost:{stone:60,iron:40},use:{iron:.4},make:{gear:.2}},
  steel:{name:"Stahlwerk",icon:"icons/Icons-Steel",cost:{stone:80,gear:10},use:{iron:.4,wood:.6},make:{steel:.2}},
  rocket:{name:"Raketenstartplatz",icon:"icons/Icons-GoldGear",single:true,only:"erde",cost:{gear:60,steel:40,gold:30}},
  crystal:{name:"Kristallbohrer",icon:"icons/Icons-KristallGear",only:"mars",cost:{steel:30,gear:30},make:{crystal:.1}}
};
const has=(S,k)=>Object.values(S.b).some(p=>Object.values(p).some(b=>b.k===k));
const QUESTS=[
  ["Baue ein Holzwerk",S=>has(S,"wood")],["Baue ein Steinwerk",S=>has(S,"stone")],
  ["Baue ein Eisenwerk",S=>has(S,"iron")],["Baue eine Zahnradfabrik",S=>has(S,"gear")],
  ["Baue ein Stahlwerk",S=>has(S,"steel")],["Baue den Raketenstartplatz (braucht Gold)",S=>has(S,"rocket")],
  ["Lande auf dem Mars und baue einen Kristallbohrer",S=>has(S,"crystal")],["Sammle 100 Kristall",S=>S.res.crystal>=100]
];
