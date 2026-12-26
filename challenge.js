// A challenge is just a target on the clock. It is never a record, a player
// identity or a replay. Resolve the name against our own courses, not list order.
const home = 'https://opentoken2.vercel.app';
const slug = name => name.toLowerCase().replace(/['"$]/g, '').replace(/[^a-z0-9]+/g, '-');
const gear = sled => sled ? 'sled' : 'skis';

export function readRace(hash, courses) {
  const match = /^#race=([a-z0-9-]{1,40})\.(skis|sled)\.([1-9]\d{0,5})$/.exec(hash);
  if (!match) return null;
  const course = courses.find(c => slug(c.name) === match[1]);
  return course ? {course, sled: match[2] === 'sled', ticks: Number(match[3])} : null;
}

export function raceLink(course, sled, ticks) {
  if (!Number.isInteger(ticks) || ticks < 1 || ticks > 999999) return null;
  // Link previews don't see fragments. OpenToken resolves this public path
  // back to the same #race= fragment before the game starts.
  return home + '/ski/' + slug(course.name) + '-' + gear(sled) + '-' + ticks;
}

// Compare the tenths the two skiers actually see, including minute boundaries.
export const tenths = seconds => Math.round(seconds * 10);
export function clock(ticks) {
  const seconds = (ticks % 600 / 10).toFixed(1);
  return ticks < 600 ? seconds : Math.floor(ticks / 600) + ':' + seconds.padStart(4, '0');
}
export const duration = ticks => clock(ticks) + (ticks < 600 ? ' s' : '');
export function difference(ticks, target) {
  if (ticks === target) return 'Tied at ' + duration(target);
  return duration(Math.abs(ticks - target)) + (ticks < target ? ' faster' : ' slower');
}

function notify(type) {
  if (window.parent !== window) window.parent.postMessage({type}, home);
}
let started = false;
export function playing() {
  if (!started) notify('opentoken:play');
  started = true;
}

export function offerRace(course, sled, seconds, target) {
  const ticks = tenths(seconds);
  const link = raceLink(course, sled, ticks);
  const offer = document.getElementById('duel');
  offer.hidden = !link;
  if (!link) return;
  const button = offer.querySelector('button');
  const manual = offer.querySelector('label');
  const field = offer.querySelector('input');
  offer.querySelector('strong').textContent = course.name;
  offer.querySelector('span').textContent = (sled ? 'Sled' : 'Skis') + ' · ' + duration(ticks);
  manual.hidden = true;
  field.value = link;
  button.textContent = target ? 'Challenge back' : 'Challenge a friend';
  button.onclick = async () => {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try {
        // A single URL lets Messages build a card from the actual race.
        await navigator.share({url: link});
        if (field.value === link) manual.hidden = true;
        notify('opentoken:share');
        return;
      } catch (error) {
        if (error.name === 'AbortError' || error.name === 'InvalidStateError') return;
      }
    }
    try {
      await navigator.clipboard.writeText(link);
      if (field.value === link) {
        manual.hidden = true;
        button.textContent = 'Link copied';
      }
      notify('opentoken:share');
    } catch {
      // A sandboxed game may have neither clipboard nor a share sheet.
      if (field.value !== link || document.getElementById('end').hidden) return;
      manual.hidden = false;
      field.focus();
      field.select();
    }
  };
}
