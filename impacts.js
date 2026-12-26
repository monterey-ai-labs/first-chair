// One microphone for the rider. Contacts use normal speed (m/s), not speed
// down the hill. A fast glancing blow can be quieter than a slow head-on one.
import {cues,mp3} from './impact-sounds.js';

const clamp = x => Math.max(0, Math.min(1, x));
const surfaces = ['snow', 'rock', 'tree', 'wall', 'binding', 'tower'];
const equipment = part => /^(ski|pole)/.test(part);
const torso = part => /^(chest|spine|pelvis|head)$/.test(part);
const weight = part => torso(part) ? 1 : part.startsWith('pole') ? .19 :
  part.startsWith('ski') ? .38 : part.startsWith('thigh') ? .74 : .55;

export class ImpactAudio {
  constructor(context, out, fallback) {
    this.a = context;
    this.out = out;
    this.fallback = fallback;
    this.active = new Set();
    this.mouth = context.createBiquadFilter();
    this.mouth.type = 'lowpass';
    this.mouth.Q.value = .5;
    this.mouth.frequency.value = 16000;
    this.mouth.connect(out);
    this.reset();
    // Decode once on the first user gesture. Never wait for a file at contact.
    const bytes = Uint8Array.from(atob(mp3), c => c.charCodeAt(0));
    context.decodeAudioData(bytes.buffer).then(buffer => {
      this.buffer = buffer;
      // Some decoders retain MP3 encoder delay. Align to the first steel attack.
      const x = buffer.getChannelData(0), rate = buffer.sampleRate;
      const attack = x.findIndex(v => Math.abs(v) > .08) / rate;
      this.offset = Math.max(0, Math.min(.05, attack - cues.steel[0] - .009));
    }).catch(() => {}); // filtered snow/gear noise still works without MP3
  }

  reset() {
    for (const sound of this.active) this.fade(sound, this.a.currentTime, .025);
    this.active.clear();
    this.covered(false);
    this.voice = this.slide = this.fall = this.flight = null;
    this.last = new Map();
    this.lastBreath = -10;
    this.peak = 0;
  }

  play(name, when, level, rate = 1, pan = 0, destination = this.out) {
    if (!this.buffer || level < .006) return;
    const a = this.a, s = a.createBufferSource(), g = a.createGain();
    const [start, length] = cues[name], from = start + this.offset;
    s.buffer = this.buffer;
    s.playbackRate.value = rate;
    g.gain.value = level;
    s.connect(g);
    if (name === 'slide') {
      const f = this.snowFilter = a.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = .5;
      g.connect(f).connect(this.out);
    } else if (pan) {
      const p = a.createStereoPanner();
      p.pan.value = pan;
      g.connect(p).connect(this.out);
    } else g.connect(destination);
    if (name === 'slide') {
      s.loop = true;
      s.loopStart = from;
      s.loopEnd = from + length;
      s.start(when, from);
    } else s.start(when, from, length);
    const sound = {s, g, name, when, end: when + length / rate};
    this.active.add(sound);
    s.onended = () => this.active.delete(sound);
    return sound;
  }

  fade(sound, when, duration) {
    if (when <= sound.when) { sound.s.stop(when); return; }
    sound.g.gain.setTargetAtTime(0, when, duration / 4);
    sound.s.stop(when + duration);
  }

  // Only one breath at a time. A blow cuts off a falling yell, and a hard
  // torso hit can steal the air from a lighter reaction already in progress.
  breathe(name, when, level, rate, force = 0) {
    if (!this.buffer) return;
    const old = this.voice;
    if (old && when < old.end + .09) {
      if (!force || (old.force && force < old.force * 1.48)) return;
      this.fade(old, Math.max(this.a.currentTime, when - .013), .021);
    }
    const voice = this.play(name, when, level, rate, 0, this.mouth);
    voice.force = force;
    this.voice = voice;
    this.lastBreath = when;
    return voice;
  }

  react(force, part, at) {
    if (force < 3.1 || !this.buffer) return;
    this.peak = Math.max(this.peak, force);
    const previous = this.voice;
    const spent = at - this.lastBreath < 1.25;
    // A second hit can choke off the first cry even when he doesn't have
    // enough breath to make another sound.
    if (previous?.force && at > previous.when + .085 && at < previous.end && force > 5) {
      this.fade(previous, at, .045);
      previous.end = at + .045;
    }
    const winded = force > 8 && /^(chest|spine)$/.test(part);
    let name;
    if (winded) name = 'winded';
    else if (!spent && force > 15) name = 'yell';
    else if (force > 9) name = part === 'head' ? 'cry' : 'yelp';
    else if (force > 5.3) name = spent ? 'strain' : 'grunt';
    else name = spent ? 'exhale' : 'strain';
    if (spent && previous?.force) {
      if (force < 4.5 || (previous.name === 'winded' && force < 10)) return;
      if (name === previous.name) name = force > 7 ? 'cry' : 'grunt';
    }
    const intensity = clamp((force - 3) / 13);
    const rate = (winded ? .96 - .09*intensity : .93 + .09*intensity) - (spent ? .04 : 0);
    const voice = this.breathe(name, at + (winded ? .008 : .034 - .018 * intensity),
      (.26 + .47 * Math.sqrt(intensity)) * (spent ? .83 : 1), rate, force);
    if (voice && name === 'yell') {
      // A sharp cry after a blow has less air behind it than a free-fall yell.
      const end = at + .22 + .21*clamp((force - 15)/10);
      this.fade(voice, end, .18);
      voice.end = end + .18;
    }
  }

  // Only brace for a serious drop or a flip he can no longer finish.
  approach(r) {
    const a = r.trick;
    if (!r.air || !a || a === this.flight || a.left > .48 || a.left < .06) return;
    const [u,v,w] = r.v, t = a.left;
    const n = r.sl(r.p[0] + u*t, r.p[2] + w*t);
    const incoming = -(u*n[0] + (v-9.81*t)*n[1] + w*n[2]);
    const inverted = Math.acos(Math.cos(a.pitch)) > .9 + t*10;
    if (!inverted && incoming < 14.5) return;
    this.flight = a;
    this.breathe(inverted || incoming > 17 ? 'yell' : 'inhale', this.a.currentTime, .49, 1.02);
  }

  // Match the moving equipment and what it actually struck. Keep releases,
  // gear and body separate so a pole tap never swallows the chest impact.
  contact(material, speed, part, soft = 0, at = this.a.currentTime, pan = 0, distance = 1) {
    if (!(speed > .55)) return;
    const gear = equipment(part), pole = part.startsWith('pole');
    const key = material === 'binding' ? part : material + (gear ? 'Gear' : 'Body');
    const force = speed * weight(part), last = this.last.get(key);
    if (material === 'snow' && part !== 'skis' && force < (pole ? 1.4 : .9)) return;
    if (last && at - last.at < (gear ? .105 : .085) && force < last.force * 1.8) return;
    this.last.set(key, {at, force});
    const energy = clamp(force / 11);
    const volume = energy**.67 * distance;
    const pitch = 1.11 - .23 * energy + (pole ? .25 : gear ? .11 : part==='head' ? .07 : 0);
    // Long tails (ringing steel, breaking branches, spraying snow) continue
    // through the next few contacts. Don't start the same tail on every limb.
    const trail = this.last.get(material);
    const fresh = !trail || at-trail.at > .24 || (trail.force < 2 && force > 5);
    if (fresh) this.last.set(material,{at,force});
    const layer = (name, gain, rate = 1, lag = 0) =>
      this.play(name, at + lag, gain * volume, rate * pitch, pan);
    if (!this.buffer) {
      this.fallback(material, volume);
      return;
    }
    switch (material) {
      case 'binding':
        this.play('latch', at, .38 * distance, part === 'skiR' ? 1.04 : .95, pan);
        return;
      case 'snow':
        if (!pole && (fresh || force > 2)) layer('pack', .54 - soft*.34, 1.06 - soft*.19);
        layer('powder', .27 + soft*.42, 1.14 - soft*.21, .012);
        if (fresh && speed > 3) layer('grit', .55 + .24*energy, 1.1 - soft*.32, .013);
        break;
      case 'tree':
        layer('trunk', .61, .87);
        layer('bark', .94, .85, .002);
        if (fresh && speed > 5) layer('splinter', .81, 1.08, .027);
        break;
      case 'tower':
        if (fresh) layer('steel', 1.04, .79);
        layer('wall', .48, .86);
        break;
      case 'rock':
        layer('stone', .95, .8);
        if (fresh) layer('grit', .68, 1.1, .014);
        break;
      case 'wall':
        layer('wall', .82);
        layer('bark', .24, .74, .015);
        break;
      case 'person':
        layer('coat', .83, .86);
        layer('ski', .28, 1.1, .028);
        break;
    }
    if (gear) {
      layer(pole ? 'latch' : 'ski', material === 'snow' ? .23 : .52, 1.11);
    } else {
      if (material !== 'person') layer('coat', part === 'head' ? .22 : .4, .86, .005);
      if (part === 'head') layer('ski', .36, .78);
      const cushion = material === 'snow' ? .36*soft : material === 'person' ? .24 : 0;
      this.react(force * (1 - cushion), part, at);
    }
  }

  land(speed, soft, rock, failed) {
    if (!rock) this.contact('snow', speed, 'skis', soft);
    const impact = speed * (failed ? .66 : .42) * (rock ? 1 : 1 - .22*soft);
    if (speed >= 8 || failed) this.react(impact, 'legs', this.a.currentTime);
    // A last-moment save can turn a predicted wipeout into a soft landing.
    if (this.voice?.name === 'yell' && !this.voice.force) this.endYell();
  }

  scrape(speed, soft) {
    const at = this.a.currentTime;
    if (!this.buffer || (!this.slide && speed < .65)) return;
    // Short gaps between contacts must not rewind the scrape to the same
    // bit of snow. Keep one loop through the tumble and follow slip speed.
    const fast = clamp((speed - .5) / 16);
    const loop = this.slide ||= this.play('slide', at, .006);
    this.snowFilter.frequency.setTargetAtTime(1800 + fast*9400 - soft*1250, at, .04);
    loop.s.playbackRate.setTargetAtTime(.76 + .57*fast - .17*soft, at, .06);
    loop.g.gain.setTargetAtTime(Math.sqrt(fast) * (.85 - .23*soft), at, fast ? .021 : .048);
  }

  // Muffle only his voice while the helmet is pressed into the snow.
  covered(inSnow) {
    if (this.inSnow === inSnow) return;
    this.inSnow = inSnow;
    this.mouth.frequency.setTargetAtTime(inSnow ? 1500 : 16000, this.a.currentTime, inSnow ? .014 : .065);
  }

  endYell() {
    const now = this.a.currentTime;
    if (this.voice?.name === 'yell' && this.voice.end > now) {
      this.fade(this.voice, now, .085);
      this.voice = null;
    }
  }

  recover() {
    if (this.slide) this.fade(this.slide, this.a.currentTime, .08);
    this.slide = null;
    this.fall = null;
    this.covered(false);
    this.endYell();
  }

  tumble(r, camera, indoors) {
    if (r.bad) { this.reset(); return; }
    const now = this.a.currentTime;
    if (this.fall !== r) {
      this.fall = r;
      this.peak = now - this.lastBreath < .15 ? this.voice?.force || 0 : 0;
      this.recovered = false;
      this.yelled = this.voice?.name === 'yell' && this.voice.end > now;
      this.lastHit = 0;
      this.lastGround = 0;
    }
    // A single strike can touch several collision spheres in a 1/600 s step.
    // Use the strongest contact in each group, retaining its sub-frame time.
    const hits = new Map();
    for (const h of r.hits) {
      const key = h.kind === 4 ? h.part : h.kind*2 + Number(equipment(h.part));
      const other = hits.get(key);
      if (!other || weight(h.part)*h.v > weight(other.part)*other.v) hits.set(key, h);
      if (!equipment(h.part)) this.lastHit = h.t;
    }
    for (const h of hits.values()) {
      const e = camera.matrixWorld.elements, c = r.B.pelvis.p;
      const x = h.p[0]-c[0], y = h.p[1]-c[1], z = h.p[2]-c[2];
      const d = Math.hypot(x,y,z);
      const pan = .8 * (x*e[0]+y*e[1]+z*e[2]) / (d + 1.1);
      const material = indoors && !h.kind ? 'wall' : surfaces[h.kind];
      this.contact(material, h.v, h.part, r.soft, now + h.t - r.frameStart, pan, Math.min(1, 3/(d+1)));
    }
    this.covered(!indoors && !!r.con?.some(c => c.kind === 0 && c.b.n === 'head'));
    if (r.slide) {
      this.lastGround = r.t;
      if (this.voice?.name === 'yell' && !this.voice.force) this.endYell();
    }
    this.scrape(indoors ? 0 : r.slide?.[3] || 0, r.soft);
    // The yell lasts only while he's flying. A new body hit can replace it.
    if (!this.yelled && r.speed > 9 && r.t - Math.max(this.lastHit,this.lastGround) > .19 && now - this.lastBreath > .6) {
      this.yelled = true;
      this.breathe('yell', now, .48, .94 + .09*clamp(r.speed/24));
    }
    if (!this.recovered && this.voice && this.peak > 4 && r.still > .12 && r.t - this.lastHit > .4 &&
        now > this.voice.end + .16) {
      this.recovered = true;
      const breath = this.voice.name === 'winded' || this.voice.name === 'yell' ? 'inhale' :
        this.peak > 12 && r.g > 32 ? 'groan' : 'exhale';
      this.breathe(breath, now, .18 + .12*clamp(this.peak/16), 1.06 - .16*clamp(r.g/60));
    }
  }
}
