// Reproducible offline copy: graphics, audio, data and modules in one HTML file.
import {readFile,writeFile,readdir,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('../',import.meta.url)));
const dataURL=async (path,type)=>'data:'+type+';base64,'+(await readFile(path)).toString('base64');
const imports={};
for(const name of await readdir('src'))if(name.endsWith('.js')){
  let code=await readFile('src/'+name,'utf8');
  code=code.replace(/(['"])\.\/([^'"/]+)\.js\1/g,(_,quote,id)=>quote+'umbra/'+id+quote);
  for(const json of ['game-data','expansion'])code=code.replace(`new URL('../data/${json}.json', import.meta.url)`,JSON.stringify(await dataURL('data/'+json+'.json','application/json')));
  code=code.replace("new URL('../assets/characters/character-atlas-v2.png', import.meta.url).href",JSON.stringify(await dataURL('assets/characters/character-atlas-v2.png','image/png')));
  imports['umbra/'+name.slice(0,-3)]='data:text/javascript;base64,'+Buffer.from(code).toString('base64');
}
let html=await readFile('umbra_cronicas_del_umbral.html','utf8');
for(const name of ['game','expansion']){
  let css=await readFile('src/'+name+'.css','utf8');
  css=css.replace("url('../assets/characters/reference-portraits.jpeg')",'url("'+await dataURL('assets/characters/reference-portraits.jpeg','image/jpeg')+'")');
  html=html.replace(`<link rel="stylesheet" href="src/${name}.css">`,'<style>'+css+'</style>');
}
html=html.replace('src="assets/audio/forest-ambience.mp3"','src="'+await dataURL('assets/audio/forest-ambience.mp3','audio/mpeg')+'"');
html=html.replace('href="assets/umbra-mark.svg"','href="'+await dataURL('assets/umbra-mark.svg','image/svg+xml')+'"');
html=html.replace('<script type="module" src="src/game.js"></script>','<script type="importmap">'+JSON.stringify({imports})+'</script><script type="module">import "umbra/game";</script>');
await mkdir('dist',{recursive:true});
await writeFile('dist/UMBRA_personajes.html',html);
console.log('OK: dist/UMBRA_personajes.html, listo para abrir con doble clic.');
