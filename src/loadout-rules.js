// One source of truth for quantities: actor resources and progress.inventory.
// Bag cells arrange those quantities; hotbar cells are shortcuts, never copies.
export const BAG_SIZE=40, STORAGE_SIZE=40, STACK_LIMIT=999;
export const quickDefaults=['sword','pick','axe','torch','hammer','bow','wand','elixir','hoe','seed'];
export const equipmentKeys=['helmet','chest','greaves','accessory1','accessory2','special'];
export const toolIds=['sword','pick','axe','hammer','bow','wand','hoe','spear'];
const names={sword:'Espada',pick:'Pico',axe:'Hacha',hammer:'Martillo',bow:'Arco',wand:'Báculo arcano',hoe:'Azada',spear:'Lanza',torch:'Antorcha',elixir:'Elixir de vida',seed:'Semillas',wood:'Madera',ore:'Mineral',shard:'Esencia',arrows:'Flechas',herb:'Hierbas medicinales',helmet:'Casco',chest:'Pechera',greaves:'Grebas'};
const numeric=n=>Number.isSafeInteger(n)&&n>=0?n:0;
export function createLoadout(){return {version:1,selected:0,hotbar:[...quickDefaults],bag:Array(BAG_SIZE).fill(null),storage:Array(STORAGE_SIZE).fill(null),equipped:{helmet:true,chest:true,greaves:true,accessory1:null,accessory2:null,special:true},initialized:false};}
export function migrateLoadout(value){
 const l=createLoadout();if(value?.version!==1)return l;
 const id=value=>typeof value==='string'&&/^[a-zA-Z_]+$/.test(value)&&value.length<64?value:null;
 l.selected=Number.isInteger(value.selected)?Math.max(0,Math.min(9,value.selected)):0;
 l.hotbar=Array.from({length:10},(_,i)=>id(value.hotbar?.[i]));
 for(const zone of ['bag','storage'])l[zone]=Array.from({length:40},(_,i)=>{const s=value[zone]?.[i];return id(s?.id)&&numeric(s.count)>0?{id:id(s.id),count:Math.min(STACK_LIMIT,s.count)}:null;});
 for(const key of ['helmet','chest','greaves','special'])l.equipped[key]=value.equipped?.[key]!==false;
 for(const key of ['accessory1','accessory2'])l.equipped[key]=['stone','coal','diamond'].includes(value.equipped?.[key])?value.equipped[key]:null;
 if(l.equipped.accessory1===l.equipped.accessory2)l.equipped.accessory2=null;
 l.initialized=value.initialized===true;return l;
}
export function itemCounts(p,a){
 const counts=Object.create(null);for(const id of ['sword','pick','axe','hammer','hoe','wand'])counts[id]=1;
 if(a.gear?.spear)counts.spear=1;if(a.gear?.bow||p.tools.bow>0)counts.bow=1;
 for(const id of ['wood','ore','shard','potions','arrows'])if(numeric(a[id]))counts[id==='potions'?'elixir':id]=a[id];
 for(const [id,n]of Object.entries(p.inventory))if(numeric(n)>0)counts[id]=n;
 for(const id of ['helmet','chest','greaves'])if(p.armor[id]>0)counts['armor_'+id]=1;
 if(a.gear?.armor)counts.armor_chest=1;
 for(const id of p.accessories)counts['accessory_'+id]=1;
 if(p.spirit)counts['spirit_'+p.spirit]=1;
 return counts;
}
export function synchronizeLoadout(p,a){
 const l=p.loadout||(p.loadout=createLoadout()),counts=itemCounts(p,a),remaining=Object.assign(Object.create(null),counts);
 if(!l.initialized){l.equipped.accessory1=p.accessories[0]||null;l.equipped.accessory2=p.accessories[1]||null;l.initialized=true;}
 // Consume the existing layout first, including storage, so sorting or splitting
 // cannot mint materials or pull stored stacks back into the bag.
 for(const zone of ['bag','storage'])for(let i=0;i<40;i++){
  const cell=l[zone][i],count=cell?Math.min(numeric(cell.count),remaining[cell.id]||0,STACK_LIMIT):0;
  l[zone][i]=count?{id:cell.id,count}:null;if(count)remaining[cell.id]-=count;
 }
 for(const [id,quantity]of Object.entries(remaining)){
  let count=quantity;if(count<=0)continue;
  for(const zone of ['bag','storage'])for(const cell of l[zone])if(cell?.id===id&&count>0){const add=Math.min(STACK_LIMIT-cell.count,count);cell.count+=add;count-=add;}
  for(const zone of ['bag','storage'])for(let i=0;i<40&&count>0;i++)if(!l[zone][i]){const add=Math.min(count,STACK_LIMIT);l[zone][i]={id,count:add};count-=add;}
  remaining[id]=count;
 }
 l.overflow=Object.fromEntries(Object.entries(remaining).filter(([,count])=>count>0));
 for(const key of ['accessory1','accessory2'])if(!p.accessories.includes(l.equipped[key]))l.equipped[key]=null;
 return l;
}
export function availableAccessories(p){return p.loadout?.initialized?['accessory1','accessory2'].map(key=>p.loadout.equipped[key]).filter(Boolean):p.accessories;}
export function activeSpirit(p){return p.loadout?.equipped.special===false?null:p.spirit;}
export function toolInfo(id,p,a){
 const rank=p.tools[id]||0;
 const base={sword:[.34,a.gear?.sword?26.4:16,72,1],pick:[.42,6,86,1+rank*.15],axe:[.5,12,95,1+rank*.2],hammer:[.6,8,100,1+rank*.18],bow:[.5,28,790,1],wand:[.62,23,680,1],hoe:[.55,5,70,1+rank*.1],spear:[.45,27,115,1]};
 const v=base[id];return v?{id,rank,duration:v[0]/(1+rank*.035),damage:v[1]*(1+rank*.045),range:v[2],power:v[3],tier:rank>=7?3:rank>=4?2:1}:null;
}
export function itemInfo(data,p,a,id){
 const rank=p.tools[id]||0,material=data.materials.find(m=>m.rank===rank);
 let name=names[id]||data.materials.find(m=>m.id===id)?.name||data.potions.find(m=>'potion_'+m.id===id)?.name||id;
 let kind=toolIds.includes(id)?'tool':'material';
 if(toolIds.includes(id)&&material)name+=' de '+material.name;
 if(id?.startsWith('bar_'))name='Lingote de '+(data.materials.find(m=>m.id===id.slice(4))?.name||id.slice(4));
 if(id?.startsWith('armor_')){kind='armor';const part=id.slice(6);name=part==='chest'&&!p.armor.chest&&a.gear?.armor?'Armadura de viaje':names[part]+' · nivel '+p.armor[part];}
 if(id?.startsWith('accessory_')){kind='accessory';name=({stone:'Amuleto de piedra',coal:'Brasa de explorador',diamond:'Prisma de diamante'})[id.slice(10)]||id;}
 if(id?.startsWith('spirit_')){kind='special';name='Espíritu · '+id.slice(7);}
 if(id==='torch'||id==='elixir'||id?.startsWith('potion_')||id==='seed')kind='consumable';
 return {id,name,kind,count:itemCounts(p,a)[id]||0,color:material?.color||data.materials.find(m=>m.id===id)?.color||'#c8b27d',...toolInfo(id,p,a)};
}
export function applyLoadoutAction(p,a,action){
 const l=synchronizeLoadout(p,a),fail=message=>({ok:false,message}),ok=()=>({ok:true,message:'Equipo actualizado.'});
 if(!action||typeof action!=='object')return fail('Acción de inventario inválida.');
 const valid=(zone,index)=>['bag','storage'].includes(zone)&&Number.isInteger(index)&&index>=0&&index<40;
 if(action.type==='select'){
  if(!Number.isInteger(action.index)||action.index<0||action.index>9)return fail('Espacio inválido.');
  l.selected=action.index;return ok();
 }
 if(action.type==='assign'){
  if(!Number.isInteger(action.index)||action.index<0||action.index>9||action.id!==null&&!itemCounts(p,a)[action.id])return fail('No tienes ese objeto.');
  l.hotbar[action.index]=action.id;return ok();
 }
 if(action.type==='swapQuick'){
  if(![action.from,action.to].every(n=>Number.isInteger(n)&&n>=0&&n<10))return fail('Espacio inválido.');
  [l.hotbar[action.from],l.hotbar[action.to]]=[l.hotbar[action.to],l.hotbar[action.from]];return ok();
 }
 if(action.type==='move'){
  const {from,to}=action;if(!valid(from?.zone,from?.index)||!valid(to?.zone,to?.index))return fail('Espacio inválido.');
  if(from.zone===to.zone&&from.index===to.index)return ok();
  const s=l[from.zone][from.index],d=l[to.zone][to.index];if(!s)return fail('Espacio vacío.');
  const amount=action.half?Math.ceil(s.count/2):s.count;
  if(d&&d.id!==s.id){if(action.half)return fail('El destino debe estar vacío o contener el mismo material.');[l[from.zone][from.index],l[to.zone][to.index]]=[d,s];}
  else {const count=Math.min(amount,STACK_LIMIT-(d?.count||0));if(!count)return fail('La pila está llena.');l[to.zone][to.index]={id:s.id,count:(d?.count||0)+count};s.count-=count;if(!s.count)l[from.zone][from.index]=null;}
  return ok();
 }
 if(action.type==='sort'){
  const zone=action.zone||'bag';if(!['bag','storage'].includes(zone))return fail('Contenedor inválido.');
  const totals={};for(const cell of l[zone])if(cell)totals[cell.id]=(totals[cell.id]||0)+cell.count;
  const next=[];for(const id of Object.keys(totals).sort())for(let n=totals[id];n>0;n-=STACK_LIMIT)next.push({id,count:Math.min(n,STACK_LIMIT)});
  if(next.length>40)return fail('No hay espacio.');l[zone]=[...next,...Array(40-next.length).fill(null)];return ok();
 }
 if(action.type==='equip'){
  if(!equipmentKeys.includes(action.slot))return fail('Ranura inválida.');
  const id=action.id;if(id!==null&&!itemCounts(p,a)[id])return fail('No tienes ese equipo.');
  if(['helmet','chest','greaves'].includes(action.slot)){
   if(id!==null&&id!=='armor_'+action.slot)return fail('La armadura no corresponde a esta ranura.');l.equipped[action.slot]=id!==null;
  }else if(action.slot==='special'){
   if(id!==null&&id!=='spirit_'+p.spirit)return fail('Objeto especial incompatible.');l.equipped.special=id!==null;
  }else{
   const material=id?.slice(10);if(id!==null&&!p.accessories.includes(material))return fail('Accesorio incompatible.');
   const other=action.slot==='accessory1'?'accessory2':'accessory1';if(material&&l.equipped[other]===material)l.equipped[other]=null;l.equipped[action.slot]=material||null;
  }
  return ok();
 }
 return fail('Acción de inventario desconocida.');
}
