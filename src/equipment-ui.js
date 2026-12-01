import {synchronizeLoadout,applyLoadoutAction,itemInfo,itemCounts,toolInfo,availableAccessories,activeSpirit,equipmentKeys} from './loadout-rules.js';
import {itemIcon} from './item-icons.js';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const labels={helmet:'Cabeza',chest:'Torso',greaves:'Piernas',accessory1:'Accesorio I',accessory2:'Accesorio II',special:'Especial'};
export class EquipmentUI{
 constructor(expansion){
  this.e=expansion;this.api=expansion.api;this.source=null;this.zone='bag';this.swing=null;this.signature='';
  const nav=document.getElementById('hotbar'),legacy=document.createElement('div');legacy.style.display='none';
  while(nav.firstChild)legacy.append(nav.firstChild);nav.append(legacy);
  this.bar=document.createElement('div');this.bar.className='quick-slots';this.bar.setAttribute('role','toolbar');this.bar.setAttribute('aria-label','Diez objetos de acceso rápido');nav.append(this.bar);
  this.caption=document.createElement('div');this.caption.id='selectedItemName';this.caption.setAttribute('role','status');this.caption.setAttribute('aria-live','polite');nav.append(this.caption);
  const bag=document.createElement('button');bag.className='quick-inventory';bag.title='I · Inventario';bag.textContent='I · Mochila';bag.onclick=()=>this.api.openInventory();nav.append(bag);
  this.bar.addEventListener('click',event=>{const b=event.target.closest('[data-quick]');if(b)this.select(+b.dataset.quick);});
  document.getElementById('stage').addEventListener('wheel',event=>{
   if(this.api.state!=='play'||event.ctrlKey||event.metaKey||!event.deltaY)return;
   event.preventDefault();if(performance.now()-(this.wheelAt||0)<55)return;this.wheelAt=performance.now();
   this.select((this.layout.selected+Math.sign(event.deltaY)+10)%10);
  },{passive:false});
  const panel=document.querySelector('#inventory .modal-panel');this.panel=document.createElement('section');this.panel.className='equipment-inventory';panel.insertBefore(this.panel,document.getElementById('inventoryMaterials'));
  this.panel.addEventListener('click',event=>this.click(event));
  this.panel.addEventListener('dblclick',event=>{const b=event.target.closest('[data-cell]');if(b){const cell=this.layout[b.dataset.zone][+b.dataset.cell];if(cell)this.equipOrAssign(cell.id);}});
  this.panel.addEventListener('dragstart',event=>{const b=event.target.closest('[data-cell],[data-quick]');if(!b)return;this.source=b.hasAttribute('data-cell')?{zone:b.dataset.zone,index:+b.dataset.cell}:{zone:'hotbar',index:+b.dataset.quick};this.half=event.shiftKey;event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain','umbra-inventory');});
  this.panel.addEventListener('dragover',event=>{if(event.target.closest('[data-cell],[data-quick],[data-equip]'))event.preventDefault();});
  this.panel.addEventListener('drop',event=>{event.preventDefault();const b=event.target.closest('[data-cell],[data-quick],[data-equip]');if(b)this.destination(b,event.shiftKey||this.half);});
 }
 get p(){return this.e.progress;}get actor(){return this.e.actor;}
 get layout(){return synchronizeLoadout(this.p,this.actor);}
 get selected(){return this.layout.hotbar[this.layout.selected];}
 get held(){return (this.actor.atk>0||this.actor.harvest>0)&&this.actor.actionItem?this.actor.actionItem:this.selected;}
 info(id){return itemInfo(this.e.data,this.p,this.actor,id);}
 change(action){
  const result=applyLoadoutAction(this.p,this.actor,action);
  if(result.ok){if(this.e.online){if(this.e.serverFeatures?.loadout)this.e.network.send({type:'loadout',action});try{sessionStorage.setItem('umbra.online.loadout.'+this.e.network.options?.room,JSON.stringify(this.layout));}catch{}}else this.api.save();this.api.sound('equip');}
  else this.api.say(result.message);
  this.signature='';this.hud();this.renderInventory();return result.ok;
 }
 select(index){
  if(this.api.state!=='play')return;
  this.change({type:'select',index});this.applyWeapon();
 }
 applyWeapon(){
  if(this.actor.atk>0||this.actor.harvest>0)return;
  const id=this.selected,weapon=id==='spear'?1:id==='bow'?2:0;
  if(weapon===2&&(this.actor.gear.bow||this.p.tools.bow>0))this.actor.gear.bow=true;
  if(this.actor.weapon!==weapon){this.actor.weapon=weapon;if(this.e.online)this.e.legacy('equip',{weapon});}
  this.actor.heldItem=id;
 }
 key(code,repeat){
  if(this.api.state==='play'&&/^Digit[0-9]$/.test(code)){if(!repeat)this.select((Number(code.slice(-1))+9)%10);return true;}
  return false;
 }
 hud(){
  if(!this.actor)return;const l=this.layout,counts=itemCounts(this.p,this.actor);
  const weaponLabel=document.getElementById('weaponLabel');if(weaponLabel&&l.hotbar[l.selected])weaponLabel.textContent=this.info(l.hotbar[l.selected]).name.toUpperCase();
  const signature=JSON.stringify([l.hotbar,l.selected,counts,this.p.tools,this.actor.arrows]);if(signature===this.signature)return;this.signature=signature;
  this.bar.innerHTML=l.hotbar.map((id,i)=>{const info=id?this.info(id):null,count=counts[id]||0;return `<button class="quick-slot ${i===l.selected?'active':''} ${id&&!count?'unavailable':''}" data-quick="${i}" aria-pressed="${i===l.selected}" title="${i===9?0:i+1} · ${esc(info?.name||'Vacío')}" aria-label="${i===9?0:i+1}: ${esc(info?.name||'Espacio vacío')}"><kbd>${i===9?0:i+1}</kbd>${info?itemIcon(id,info.color):'<span class="empty-mark">·</span>'}${count>1?`<span class="quick-count">${count}</span>`:''}${id&&!count?'<span class="quick-lock">×</span>':''}</button>`;}).join('');
  const id=l.hotbar[l.selected],info=id?this.info(id):null;this.caption.textContent=info?info.name+(counts[id]?'':' · sin existencias'):'Espacio vacío · asigna un objeto con I';
 }
 cell(cell,index,zone){const info=cell?this.info(cell.id):null;return `<button class="bag-cell ${this.source?.zone===zone&&this.source.index===index?'chosen':''}" data-zone="${zone}" data-cell="${index}" ${cell?'draggable="true"':''} title="${esc(info?.name||'Vacío')}" aria-label="${zone==='storage'?'Reserva':'Mochila'} ${index+1}: ${esc(info?.name||'vacío')}${cell?', '+cell.count:''}">${cell?itemIcon(cell.id,info.color):''}${cell&&cell.count>1?`<span>${cell.count}</span>`:''}</button>`;}
 renderInventory(){
  if(this.api.state!=='inventory')return;const l=this.layout;
  const equipped=key=>['helmet','chest','greaves'].includes(key)?l.equipped[key]&&(this.p.armor[key]||key==='chest'&&this.actor.gear.armor)?'armor_'+key:null:key==='special'?activeSpirit(this.p)?'spirit_'+this.p.spirit:null:l.equipped[key]?'accessory_'+l.equipped[key]:null;
  const source=this.source&&this.source.zone!=='hotbar'?l[this.source.zone]?.[this.source.index]:null,info=source?this.info(source.id):null;
  this.panel.innerHTML=`<div class="inventory-instructions">Arrastra objetos o pulsa origen y destino. <b>Mayús</b>: dividir pila. Doble clic: equipar o asignar al espacio rápido seleccionado.</div><div class="inventory-toolbar"><button class="secondary" data-container="bag" aria-pressed="${this.zone==='bag'}">MOCHILA · 40</button><button class="secondary" data-container="storage" aria-pressed="${this.zone==='storage'}">RESERVA · 40</button><button class="secondary" data-sort>ORGANIZAR / COMBINAR</button></div><div class="inventory-layout"><div><div class="bag-grid">${l[this.zone].map((c,i)=>this.cell(c,i,this.zone)).join('')}</div><p class="inventory-help">La reserva viaja contigo y se guarda en la partida. Los materiales de ambos contenedores sirven para fabricar.</p></div><div class="equipment-slots">${equipmentKeys.map(key=>{const id=equipped(key);return `<button class="equipment-cell" data-equip="${key}" title="${esc(id?this.info(id).name:labels[key])}"><span>${labels[key]}</span>${id?itemIcon(id,this.info(id).color):'<span class="empty-mark">+</span>'}</button>`;}).join('')}</div></div><h3>Barra rápida · selecciona un destino</h3><div class="inventory-quick">${l.hotbar.map((id,i)=>`<button class="quick-slot ${i===l.selected?'active':''}" data-quick="${i}" draggable="true" title="${esc(id?this.info(id).name:'Vacío')}"><kbd>${i===9?0:i+1}</kbd>${id?itemIcon(id,this.info(id).color):''}</button>`).join('')}</div><div class="inventory-item-details" role="status">${info?`<b>${esc(info.name)}</b> · ${source.count}${info.duration?`<br>Velocidad ${(1/info.duration).toFixed(2)}/s · Daño ${info.damage.toFixed(1)} · Alcance ${Math.round(info.range)} · Potencia ${info.power.toFixed(2)}<br>Mejora las herramientas con lingotes en B → Equipo y taller.`:''}<br><button class="secondary" data-equip-selected>EQUIPAR / ASIGNAR</button>`:'Elige un objeto para consultar sus propiedades.'}${this.source?.zone==='hotbar'?'<button class="secondary" data-unbind>QUITAR ACCESO RÁPIDO</button>':''}</div>`;
 }
 equipOrAssign(id){
  if(id.startsWith('armor_'))return this.change({type:'equip',slot:id.slice(6),id});
  if(id.startsWith('accessory_'))return this.change({type:'equip',slot:!this.layout.equipped.accessory1?'accessory1':'accessory2',id});
  if(id.startsWith('spirit_'))return this.change({type:'equip',slot:'special',id});
  return this.change({type:'assign',index:this.layout.selected,id});
 }
 destination(b,half=false){
  if(!this.source)return;
  const from=this.source,l=this.layout,id=from.zone==='hotbar'?l.hotbar[from.index]:l[from.zone][from.index]?.id;
  let action;
  if(b.hasAttribute('data-equip'))action={type:'equip',slot:b.dataset.equip,id};
  else if(b.hasAttribute('data-quick'))action=from.zone==='hotbar'?{type:'swapQuick',from:from.index,to:+b.dataset.quick}:{type:'assign',id,index:+b.dataset.quick};
  else if(b.hasAttribute('data-cell')){
   if(from.zone==='hotbar'){const cell=l.bag.findIndex(c=>c?.id===id);if(cell>=0)action={type:'move',from:{zone:'bag',index:cell},to:{zone:b.dataset.zone,index:+b.dataset.cell}};}
   else action={type:'move',from,to:{zone:b.dataset.zone,index:+b.dataset.cell},half};
  }
  this.source=null;if(action)this.change(action);else this.renderInventory();
 }
 click(event){
  const b=event.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-container')){this.zone=b.dataset.container;this.renderInventory();return;}
  if(b.hasAttribute('data-sort')){this.source=null;this.change({type:'sort',zone:this.zone});return;}
  if(b.hasAttribute('data-unbind')){this.change({type:'assign',index:this.source.index,id:null});this.source=null;this.renderInventory();return;}
  if(b.hasAttribute('data-equip-selected')){const cell=this.source&&this.layout[this.source.zone]?.[this.source.index];if(cell)this.equipOrAssign(cell.id);return;}
  if(this.source&&(b.hasAttribute('data-cell')||b.hasAttribute('data-quick')||b.hasAttribute('data-equip'))){this.destination(b,event.shiftKey||this.half);return;}
  if(b.hasAttribute('data-cell')){this.source={zone:b.dataset.zone,index:+b.dataset.cell};this.half=event.shiftKey;this.renderInventory();}
  else if(b.hasAttribute('data-quick')){this.layout.selected=+b.dataset.quick;this.source={zone:'hotbar',index:+b.dataset.quick};this.change({type:'select',index:+b.dataset.quick});}
  else if(b.hasAttribute('data-equip'))this.change({type:'equip',slot:b.dataset.equip,id:null});
 }
 use(){
  const a=this.actor,id=this.selected;
  if(['sword','spear','bow'].includes(id)){
   if(!itemCounts(this.p,a)[id]){this.api.say('Fabrica esta arma en I o en el taller B.');return true;}
   if(a.atk<=0){this.applyWeapon();a.actionItem=id;}return false;
  }
  if(this.api.state!=='play'||a.hp<=0||a.hurt>.17||a.dash>0||a.atk>0||a.harvest>0||this.swing)return true;
  if(!id||!itemCounts(this.p,a)[id]){this.api.say('Selecciona un objeto disponible · I para organizar.');return true;}
  const info=toolInfo(id,this.p,a),duration=info?.duration||.3;
  a.actionItem=id;a.heldItem=id;a.toolAction=id==='pick'?'mine':id==='axe'?'chop':id==='hoe'||id==='seed'?'farm':id;a.harvest=duration;a.toolDuration=duration;
  this.swing={id,time:0,duration,hit:false};this.api.sound(id==='pick'?'mine':id==='axe'?'chop':id==='wand'?'magic':id==='hammer'?'hammer':id==='torch'?'fire':'harvest');
  if(this.e.online){if(this.e.serverFeatures?.loadout)this.e.network.send({type:'toolUse',item:id,aim:this.api.aim()});else this.legacyUse(id);}
  return true;
 }
 legacyUse(id){
  if(id==='pick'){this.e.mine();return;}
  if(id==='axe'){const tree=this.e.nearest(this.e.world.trees.filter(t=>!t.fallen&&!t.fall),80);if(tree)this.e.action({type:'chop',target:tree.id});else this.e.legacy('interact');return;}
  if(id==='hoe'||id==='seed'){const farm=this.e.nearest(this.e.world.farms,60);if(farm)this.e.action({type:'farm',target:farm.id});return;}
  if(id==='elixir'){this.e.legacy('legacyPotion');return;}
  if(id.startsWith('potion_')){this.e.action({type:'potion',potion:id.slice(7)});return;}
  this.api.say('Esta herramienta necesita la versión nueva del servidor online. Está disponible en modo individual.');
 }
 impact(id){
  const a=this.actor,info=toolInfo(id,this.p,a);
  if(id==='pick'){
   if(this.e.inCave)this.e.mine();else this.api.harvestNode('mineral');
  }else if(id==='axe'){
   const tree=this.e.nearest(this.e.world.trees.filter(t=>!t.fallen&&!t.fall),info.range);
   if(tree)this.e.action({type:'chop',target:tree.id});else this.api.harvestNode('wood');this.toolMelee(info);
  }else if(id==='hammer'){
   const building=this.e.nearest(this.e.world.structures,info.range);
   if(building)this.e.action({type:'modify',target:building.id});else {this.api.say('J gira construcciones cercanas · X desmonta.');this.toolMelee(info);}
  }else if(id==='wand'){
   if(a.shard<1){this.api.say('El báculo consume 1 de esencia por disparo.');return;}a.shard--;
   const angle=this.api.aim();this.api.projectiles.push({x:a.x+14+a.face*25,y:a.y+23,vx:Math.cos(angle)*a.face*info.range,vy:Math.sin(angle)*info.range,w:12,h:12,life:1.5,kind:'magic',damage:info.damage,owner:'player'});
  }else if(id==='torch')this.e.action({type:'placeTorch'});
  else if(id==='elixir')this.api.usePotion();
  else if(id.startsWith('potion_'))this.e.action({type:'potion',potion:id.slice(7)});
  else if(id==='hoe'||id==='seed'){const plot=this.e.nearest(this.e.world.farms,60);if(plot)this.e.action({type:'farm',target:plot.id});else this.api.say('Acércate a un terreno de cultivo.');}
  else this.api.say('Material de fabricación · I inventario · B taller.');
  this.api.burst(a.x+14+a.face*32,a.y+30,({pick:'#d1dae1',axe:'#93b178',hammer:'#d9b16a',wand:'#bd91ed',torch:'#efc06d'})[id]||'#b9d49f',10,95);
  this.api.updateHUD();this.api.save();
 }
 toolMelee(info){const a=this.actor;for(const enemy of this.api.enemies)if(!enemy.dead&&(enemy.x-a.x)*a.face>-15&&Math.abs(enemy.x-a.x)<info.range&&Math.abs(enemy.y-a.y)<65)this.api.damageEnemy(enemy,info.damage,a.face,-performance.now());const b=this.api.boss;if(!b.dead&&Math.abs(b.x-a.x)<info.range)this.api.damageBoss(info.damage,-performance.now());}
 tick(dt){
  if(this.api.state!=='play'){if(['menu','dying','dead','won'].includes(this.api.state))this.swing=null;return;}
  if(this.actor.hurt>0||this.actor.dash>0||this.actor.hp<=0){this.swing=null;this.actor.harvest=0;return;}
  if(this.swing){const swing=this.swing;swing.time+=dt;if(!swing.hit&&swing.time>=swing.duration*.43){swing.hit=true;if(!this.e.online)this.impact(swing.id);}if(swing.time>=swing.duration)this.swing=null;}
  this.applyWeapon();
 }
 drawHeld(g,p,pose,hand){
  const id=p===this.actor?this.held:p.heldItem;if(!id||id==='sword'||id==='spear'||id==='bow')return false;
  if(!['pick','axe','hammer','hoe','wand','torch'].includes(id))return true;
  const info=toolInfo(id,this.p,p),material=this.e.data.materials.find(m=>m.rank===info?.rank),steel=material?.color||'#bec8c9';
  const t=p.harvest>0?Math.max(0,Math.min(1,1-p.harvest/(p.toolDuration||.4))):0;
  const angle=p.harvest>0?({pick:-2.4,axe:-2,hammer:-2.6,hoe:-1.8,wand:-.5,torch:-1.3}[id])+Math.sin(t*Math.PI)*({pick:3.3,axe:3,hammer:3.6,hoe:2.8,wand:.7,torch:.2}[id]):-1.05;
  g.save();g.translate(hand.x,hand.y);g.rotate(angle);g.fillStyle='#543e2e';g.fillRect(-8,-3,49,6);g.fillStyle='#ba9462';g.fillRect(-7,-2,46,2);g.fillStyle=steel;
  if(id==='pick'){g.fillRect(26,-17,6,34);g.fillRect(18,-19,12,5);g.fillRect(30,13,8,5);}
  if(id==='axe'){g.fillRect(27,-9,15,18);g.fillRect(35,-15,12,30);g.fillStyle='#f1e5c8';g.fillRect(46,-12,2,24);}
  if(id==='hammer'){g.fillRect(24,-13,22,26);g.fillStyle='#e3d7b0';g.fillRect(25,-13,20,3);}
  if(id==='hoe'){g.fillRect(31,-13,5,27);g.fillRect(22,-15,14,4);}
  if(id==='wand'){g.fillStyle='#c6a66b';g.fillRect(28,-9,16,18);g.fillStyle='#a876e1';g.fillRect(31,-6,10,12);g.fillStyle='#e3c3ff';g.fillRect(34,-5,3,7);}
  if(id==='torch'){g.fillStyle='#e5a047';g.fillRect(28,-7,14,14);g.fillRect(33,-12,7,8);g.fillStyle='#ffebad';g.fillRect(33,-3,7,7);}
  g.restore();return true;
 }
 get accessories(){return availableAccessories(this.p);}
}
