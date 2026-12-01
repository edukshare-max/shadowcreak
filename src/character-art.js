// Reference-matched raster characters. Physics and combat remain in game.js.
export const referenceIds = ['farmer', 'samurai', 'lumberjack', 'cleric'];
const bounded = n => Math.max(0, Math.min(3, Math.floor(n)));
// Measured row boundaries and ground pivots of the delivered atlas (1774x887).
const rows = [[0,124,118],[124,240,231],[240,351,344],[351,470,463],[470,568,560],[568,667,660],[667,777,768],[777,887,883]];
// Some final special cells contain only a plant/projectile/spirit. Keep the
// caster visible; the world renderer supplies the ability's expanding effects.
const specialFrames = [[0,1,1,0],[0,0,2,2],[0,0,3,3],[0,1,2,1]];

export function referenceFrame(actor, pose, skill) {
  const clock = pose.m.clock || 0;
  if (pose.kind === 'death') return {row: 6, frame: 3};
  if (pose.kind === 'hurt') return {row: 6, frame: bounded((1 - actor.hurt / .34) * 4)};
  if (skill) return {row: 7, frame: bounded(skill.time / 1.15 * 4)};
  if (['sword', 'spear', 'bow'].includes(pose.kind)) return {row: 5, frame: bounded(pose.a.t * 4)};
  if (pose.kind === 'harvest') return {row: 5, frame: bounded((1 - actor.harvest / (actor.toolDuration || .24)) * 4)};
  if (pose.kind === 'dash') return {row: 2, frame: bounded((1 - actor.dash / .19) * 4)};
  if (pose.kind === 'jump') return {row: 3, frame: bounded((pose.m.stateTime || 0) * 10)};
  if (pose.kind === 'apex') return {row: 3, frame: 3};
  if (pose.kind === 'fall') return {row: 4, frame: Math.min(2, bounded((pose.m.stateTime || 0) * 8))};
  if (pose.kind === 'land') return {row: 4, frame: 3};
  if (['run', 'walk'].includes(pose.kind)) return {row: pose.kind === 'run' ? 2 : 1, frame: Math.floor((pose.m.gait || 0) / (Math.PI * 2) * 4) % 4};
  return {row: 0, frame: Math.floor(clock * 4) % 4};
}

class CharacterArt {
  constructor() {
    this.image = new Image();
    this.ready = false;
    this.error = '';
    this.last = null;
    this.tints = new Map();
    this.loaded = new Promise(resolve => {
      this.image.onload = () => { this.ready = true; resolve(true); };
      this.image.onerror = () => { this.error = 'No se pudo cargar el atlas de personajes'; console.warn(this.error); resolve(false); };
    });
    this.image.src = new URL('../assets/characters/character-atlas-v2.png', import.meta.url).href;
  }
  atlas(color) {
    if (!/^#[a-f\d]{6}$/i.test(color || '')) return this.image;
    if (this.tints.has(color)) return this.tints.get(color);
    const canvas = document.createElement('canvas');
    canvas.width = this.image.naturalWidth; canvas.height = this.image.naturalHeight;
    const g = canvas.getContext('2d'); g.drawImage(this.image, 0, 0);
    const pixels = g.getImageData(0, 0, canvas.width, canvas.height), rgb = color.slice(1).match(/../g).map(v => parseInt(v, 16));
    // Tint cloth only: keep skin, hair, boots, steel and gold legible.
    const tw = canvas.width / 16, th = canvas.height / 8;
    for (let y = 0; y < canvas.height; y++) for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const red = pixels.data[i], green = pixels.data[i+1], blue = pixels.data[i+2], alpha = pixels.data[i+3];
      const localY = (y % th) / th;
      if (!alpha || localY < .36 || localY > .75 || red > 150 && green > 95 && blue < green * .9) continue;
      const group = Math.floor(x / tw / 4);
      const cloth = group === 0 ? Math.max(red,green,blue) - Math.min(red,green,blue) < 38 : group < 3 ? red > green * 1.3 && red > blue * 1.2 : blue > red * 1.1 && blue > green * 1.12;
      if (!cloth) continue;
      const light = (.2126*red + .7152*green + .0722*blue) / 140;
      for (let k = 0; k < 3; k++) pixels.data[i+k] = Math.min(255, rgb[k] * light);
    }
    g.putImageData(pixels, 0, 0);
    if (this.tints.size >= 12) this.tints.delete(this.tints.keys().next().value);
    this.tints.set(color, canvas); return canvas;
  }
  draw(g, actor, pose, skill) {
    const index = referenceIds.indexOf(actor.characterId);
    if (!this.ready || index < 0) return false;
    const sample = referenceFrame(actor, pose, skill), row = sample.row;
    const frame = row === 7 ? specialFrames[index][sample.frame] : sample.frame;
    const tw = this.image.naturalWidth / 16;
    const [top,bottom,baseline] = rows[row].map(y => y * this.image.naturalHeight / 887);
    const ratio = 96 / tw;
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(128, 128); g.scale(actor.face < 0 ? -1 : 1, 1);
    if (pose.kind === 'death') {g.rotate(Math.min(1, (actor.deadTime || 0) / .85) * Math.PI * .49);g.translate(0, -4);}
    // Whole cells retain feet, weapon trails and cloth motion without crop jitter.
    g.drawImage(this.atlas(actor.appearance?.color), (index * 4 + frame) * tw, top, tw, bottom-top, -48, -(baseline-top)*ratio, 96, (bottom-top)*ratio);
    if (actor.appearance?.outfit === 'veteran') {
      g.fillStyle = '#d2b67d'; g.fillRect(-13,-47,3,5);g.fillRect(10,-47,3,5);
    }
    g.restore();
    this.last = {characterId: actor.characterId, row, frame};
    return true;
  }
  get status() {return {ready: this.ready, error: this.error, width: this.image.naturalWidth, height: this.image.naturalHeight};}
}

export const characterArt = new CharacterArt();
