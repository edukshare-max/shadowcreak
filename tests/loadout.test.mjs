import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createProgress,migrateProgress,createExpansionWorld,applyAction,stats,catalog} from '../src/expansion-rules.js';
import {synchronizeLoadout,applyLoadoutAction,itemCounts,toolInfo} from '../src/loadout-rules.js';
const data=JSON.parse(await readFile(new URL('../data/expansion.json',import.meta.url),'utf8'));
const fixture=()=>({p:createProgress(),a:{x:180,y:572,face:1,hp:60,maxHp:100,wood:2000,ore:7,shard:5,potions:2,arrows:0,gear:{}},w:createExpansionWorld(data)});
const total=(l,id)=>[...l.bag,...l.storage].reduce((sum,c)=>sum+(c?.id===id?c.count:0),0);
test('Migrar partidas conserva cantidades, diez accesos y la selección personalizada',()=>{
 const{p,a}=fixture(),l=synchronizeLoadout(p,a);assert.equal(l.hotbar.length,10);assert.equal(total(l,'wood'),2000);
 applyLoadoutAction(p,a,{type:'select',index:9});applyLoadoutAction(p,a,{type:'assign',index:9,id:'pick'});
 const restored=migrateProgress(JSON.parse(JSON.stringify(p)),data);synchronizeLoadout(restored,a);assert.equal(restored.loadout.selected,9);assert.equal(restored.loadout.hotbar[9],'pick');assert.equal(total(restored.loadout,'wood'),2000);
 const legacy=migrateProgress({inventory:{iron:35},tools:{pick:4}},data);assert.equal(legacy.inventory.iron,35);assert.equal(legacy.tools.pick,4);assert.equal(legacy.loadout.hotbar.length,10);
});
test('Dividir, combinar, intercambiar y almacenar no duplica ni consume materiales',()=>{
 const{p,a}=fixture(),l=synchronizeLoadout(p,a),index=l.bag.findIndex(c=>c?.id==='wood'),before=JSON.stringify(itemCounts(p,a));
 assert.ok(applyLoadoutAction(p,a,{type:'move',from:{zone:'bag',index},to:{zone:'storage',index:0},half:true}).ok);
 assert.equal(l.storage[0].count,500);synchronizeLoadout(p,a);assert.equal(l.storage[0].count,500);assert.equal(total(l,'wood'),2000);
 applyLoadoutAction(p,a,{type:'sort',zone:'bag'});applyLoadoutAction(p,a,{type:'assign',index:3,id:'wood'});applyLoadoutAction(p,a,{type:'swapQuick',from:3,to:8});
 assert.equal(JSON.stringify(itemCounts(p,a)),before);assert.equal(total(l,'wood'),2000);
 const cell=l.bag.findIndex(c=>c?.id==='wood');a.wood=2;synchronizeLoadout(p,a);assert.equal(total(l,'wood'),2);assert.ok(cell>=0);
});
test('Acciones inválidas no crean equipo ni permiten índices o cantidades arbitrarios',()=>{
 const{p,a}=fixture();synchronizeLoadout(p,a);for(const action of [{type:'assign',index:12,id:'wood'},{type:'assign',index:0,id:'diamond'},{type:'move',from:{zone:'bag',index:-1},to:{zone:'storage',index:0}},{type:'equip',slot:'helmet',id:'pick'},{type:'equip',slot:'accessory1',id:'wood'}])assert.equal(applyLoadoutAction(p,a,action).ok,false);
});
test('Armaduras y accesorios se pueden equipar y retirar con efectos reales',()=>{
 const{p,a}=fixture();p.armor={helmet:4,chest:4,greaves:4};p.accessories=['stone','coal','diamond'];synchronizeLoadout(p,a);
 const defense=stats(data,p,a).defense;assert.ok(applyLoadoutAction(p,a,{type:'equip',slot:'chest',id:null}).ok);assert.ok(stats(data,p,a).defense<defense);
 assert.ok(applyLoadoutAction(p,a,{type:'equip',slot:'chest',id:'armor_chest'}).ok);assert.equal(stats(data,p,a).defense,defense);
 applyLoadoutAction(p,a,{type:'equip',slot:'accessory1',id:'accessory_diamond'});applyLoadoutAction(p,a,{type:'equip',slot:'accessory2',id:'accessory_diamond'});assert.equal(p.loadout.equipped.accessory1,null);
});
test('Antorchas consumen existencias y se recuperan; martillo modifica una construcción',()=>{
 const{p,a,w}=fixture();const before=p.inventory.torch;assert.ok(applyAction(data,w,a,p,{type:'placeTorch'}).ok);assert.equal(p.inventory.torch,before-1);const building=w.structures[0];a.x=building.x;p.actionCooldown=0;
 assert.ok(applyAction(data,w,a,p,{type:'modify',target:building.id}).ok);assert.equal(building.orientation,-1);
 assert.ok(applyAction(data,w,a,p,{type:'destroy',target:building.id}).ok);assert.equal(p.inventory.torch,before);assert.equal(w.structures.length,0);
});
test('Mejoras de pico, hacha, martillo y báculo cambian potencia, daño y velocidad',()=>{
 const{p,a}=fixture();for(const id of ['pick','axe','hammer','wand']){const basic=toolInfo(id,p,a);p.tools[id]=7;const improved=toolInfo(id,p,a);assert.ok(improved.duration<basic.duration);assert.ok(improved.damage>basic.damage);if(id==='pick')assert.equal(improved.tier,3);assert.ok(catalog(data).some(r=>r.kind===id&&r.rank===7));}
});
