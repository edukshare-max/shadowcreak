// Pixel-native inventory icons: integer geometry, no fonts or external assets.
export function itemIcon(id,color='#c4cbbd'){
 let art='';const rect=(x,y,w,h,c)=>{art+=`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`;};
 const path=(d,c)=>{art+=`<path d="${d}" fill="${c}"/>`;},wood='#a67b4e',edge='#f0e6bd',dark='#293439';
 if(['pick','axe','hammer','hoe','wand','spear'].includes(id)){
  path('M6 25h4v-4h4v-4h4v-4h4V9h-4v4h-4v4h-4v4H6z',wood);
  if(id==='pick')path('M7 5h11v3h6v4h3v6h-3v-4h-5v-3h-5V8H7z',color);
  if(id==='axe')path('M14 4h8v3h5v10h-4v3h-8v-5h4V9h-5z',color);
  if(id==='hammer'){path('M10 4h12v3h5v10h-7v-4H10z',color);rect(11,4,12,3,edge);}
  if(id==='hoe')path('M9 6h15v4h-5v7h-4v-7H9z',color);
  if(id==='wand'){path('M19 2h5v4h4v6h-4v5h-5v-4h-4V6h4z','#b68de0');rect(20,5,3,5,'#f4d2ff');}
  if(id==='spear')path('M23 1h6v9h-4v4h-4V8z',color);
 }else if(id==='sword'){
  path('M5 25h4v-4h4v-4h4v-4h4V9h4V3h-6v4h-4v4h-4v4H7v6H3v4z',dark);path('M11 17h4v-4h4V9h4V5h-3v4h-4v4h-4z',color);path('M6 17h4v3h4v4h-4v-3H6z','#c9a86b');rect(4,24,4,4,wood);
 }else if(id==='bow'){path('M9 3h7v3h5v5h3v10h-3v5h-5v3H9v-3h5v-3h4v-4h2v-6h-2V9h-4V6H9z',wood);rect(10,6,1,20,edge);rect(5,15,23,2,color);}
 else if(id==='torch'){rect(14,14,4,15,wood);path('M13 3h4v5h5v10h-3v3h-8v-4H8v-7h5z','#e9a148');rect(13,10,5,7,'#ffe9a0');}
 else if(id==='elixir'||id.startsWith('potion_')){rect(12,4,8,4,wood);rect(13,8,6,6,color);path('M9 14h14v4h3v10H6V18h3z','#b9c9bd');rect(9,19,14,7,id==='elixir'?'#c45664':'#91b6c9');rect(10,16,3,5,'#e6edd1');}
 else if(id.startsWith('armor_')){const part=id.slice(6);if(part==='helmet')path('M8 5h16v4h4v17h-7V14H11v12H4V9h4z',color);else if(part==='chest')path('M8 5h5v4h6V5h5v4h5v9h-6v11H9V18H3V9h5z',color);else path('M7 4h18v11h-3v10h5v4H17V15h-2v14H5v-4h4V15H7z',color);}
 else if(id.startsWith('accessory_')){path('M10 4h12v3h4v15h-4v5H10v-5H6V7h4z',wood);path('M14 12h5v4h4v6h-4v5h-5v-5h-4v-6h4z',color);}
 else if(id.startsWith('spirit_'))path('M10 5h12v4h5v14h-4v5l-7-4-7 4v-5H5V9h5z','#b390e4');
 else if(id==='wood') {rect(6,7,20,19,wood);rect(9,9,13,3,'#c5a471');rect(9,17,12,2,'#614a36');}
 else if(id==='seed'||id==='herb'){rect(15,9,3,19,'#8eac6c');path('M4 10h8v4h5v5h-6v-4H4z M19 4h8v6h-8v7h-4v-8h4z','#a2bf78');}
 else if(id==='arrows'){path('M7 25h4v-4h4v-4h4v-4h4v-3h-4v3h-4v4h-4v4H7z',wood);path('M21 3h8v8h-4V7h-4z',edge);}
 else if(id.startsWith('bar_')){path('M8 10h16l5 11v6H3v-6z',color);rect(8,11,15,3,edge);}
 else {path('M11 4h12v5h5v14h-5v5H8v-5H4V12h7z',color);rect(12,9,8,4,edge);}
 return `<svg viewBox="0 0 32 32" shape-rendering="crispEdges" style="stroke:none" aria-hidden="true">${art}</svg>`;
}
