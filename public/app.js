import {
  NIGHTS,
  GROUPS,
  night,
  eligibility,
  hardestOpen,
  checkClaim,
  checkJoin,
  ics,
  clock,
  toDate,
  toISO,
} from './logic.js';

const $ = (s) => document.querySelector(s);
const el = (tag, props = {}, ...kids) => {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids.filter((k) => k != null && k !== false));
  return e;
};
const day = (iso, o = {}) =>
  toDate(iso).toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
    ...o,
  });
const example = new URLSearchParams(location.search).has('example');
const mine = (() => {
  try {
    return JSON.parse(localStorage.getItem('tn-mine')) || {};
  } catch {
    return {};
  }
})();
let claims = {},
  selected = null,
  problem = '';

function exampleCity() {
  const names =
    'Ali Sana Hamza Ayesha Bilal Fatima Usman Maryam Zain Hira Omar Noor Saad Iqra Taha Amna Danish Rabia Faisal Zoya Haris Mahnoor Asad Laiba Kashif Nida Waleed Sara Imran Anum'.split(
      ' ',
    );
  const out = {};
  [...NIGHTS]
    .sort((a, b) => b.drop - a.drop)
    .forEach((t, i) => {
      if (i < 2 || i % 3 === 2) return; // leave the two weakest nights open
      const n = i % 4 === 0 ? 30 : 6 + ((i * 7) % 22);
      out[t.id] = {
        masjid: `Example Masjid ${i}`,
        area: 'Sample area',
        goal: 30,
        donors: names.slice(0, n).map((name, j) => ({ name, group: GROUPS[(i + j) % 8] })),
      };
    });
  return out;
}
async function api(action, body) {
  if (example) return exampleApi(action, body);
  let r, data;
  try {
    r = await fetch(
      '/api/' + action,
      body
        ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
        : {},
    );
    data = await r.json();
  } catch {
    throw new Error('Could not reach the calendar. Check your internet and try again.');
  }
  if (!r.ok) throw new Error(data.error);
  return data;
}
function exampleApi(action, b) {
  if (action === 'claim') {
    const c = checkClaim(b);
    if (c.error) throw new Error(c.error);
    claims[b.night] = { ...c.value, donors: [] };
    return { key: '', nights: claims };
  }
  if (action === 'join') {
    const c = checkJoin(b, toISO(new Date()));
    if (c.error) throw new Error(c.error);
    claims[b.night].donors.push(c.value);
    return { id: 'example', nights: claims };
  }
  if (action === 'leave') claims[b.night].donors.pop();
  return claims;
}
const keys = (() => {
  try {
    return JSON.parse(localStorage.getItem('tn-keys')) || {};
  } catch {
    return {};
  }
})();
const remember = () => {
  if (!example) {
    localStorage.setItem('tn-mine', JSON.stringify(mine));
    localStorage.setItem('tn-keys', JSON.stringify(keys));
  }
};

function drawString() {
  const box = $('#string'),
    W = box.clientWidth,
    pad = 40,
    step = (W - 2 * pad) / 36;
  const slot = (t) => (t.eid ? 29 + t.n : t.n - 1),
    x = (t) => pad + slot(t) * step,
    y = (t) => 24 + t.drop * 310;
  const p = [[-10, 14], ...NIGHTS.map((t) => [x(t), y(t)]), [W + 10, 14]];
  let d = `M${p[0]}`;
  for (let i = 0; i < p.length - 1; i++) {
    const m = (p[i][0] + p[i + 1][0]) / 2;
    d += ` C${m},${p[i][1]} ${m},${p[i + 1][1]} ${p[i + 1]}`;
  }
  box.replaceChildren();
  box.insertAdjacentHTML('afterbegin', `<svg aria-hidden="true"><path d="${d}"/></svg>`);
  for (const t of NIGHTS) {
    const c = claims[t.id],
      fill = c ? Math.min(1, c.donors.length / c.goal) : 0;
    const b = el(
      'button',
      { type: 'button', className: 'bulb' + (c ? ' taken' : '') + (fill === 1 ? ' full' : '') },
      el('i', { textContent: t.n }),
    );
    b.style.cssText = `left:${x(t)}px;top:${y(t)}px;--fill:${Math.round(fill * 100)}%`;
    b.setAttribute('aria-pressed', selected === t.id);
    b.setAttribute(
      'aria-label',
      `${t.label}, ${day(t.date)}. ${c ? `${c.masjid}, ${c.donors.length} of ${c.goal} donors` : 'No masjid yet'}`,
    );
    b.onclick = () => {
      select(t.id);
      $(`#string [aria-pressed=true]`)?.focus({ preventScroll: true });
    };
    box.append(b);
  }
  for (const [text, s] of [
    ['Ramadan begins', 0],
    ['Halfway', 14],
    ['Eid', 31],
  ]) {
    const m = el('span', { className: 'month', textContent: text });
    m.style.left = pad - 12 + s * step + 'px';
    box.append(m);
  }
  const taken = Object.keys(claims).length,
    donors = Object.values(claims).reduce((s, c) => s + c.donors.length, 0);
  $('#tally').textContent =
    `${taken} of ${NIGHTS.length} nights taken, ${donors} ${donors === 1 ? 'donor' : 'donors'} signed up.`;
}
const field = (text, input, hint) => el('label', {}, text, hint && el('small', { textContent: hint }), input);
const errorLine = () => el('p', { className: 'error', role: 'alert', textContent: problem });

async function submit(form, work) {
  const b = form.querySelector('button.go');
  b.disabled = true;
  problem = '';
  try {
    await work();
    render();
  } catch (e) {
    problem = e.message;
    b.disabled = false;
    form.querySelector('[role=alert]').textContent = problem;
  }
}
function claimForm(t) {
  const masjid = el('input', { required: true, maxLength: 60, autocomplete: 'off' }),
    area = el('input', { required: true, maxLength: 40, autocomplete: 'off' }),
    goal = el('input', { type: 'number', min: 5, max: 100, value: 30, required: true });
  const f = el(
    'form',
    {},
    el('h3', { textContent: 'Take this night for your masjid' }),
    field('Masjid', masjid),
    el('div', { className: 'row' }, field('Area', area), field('Donors you want', goal)),
    errorLine(),
    el('button', { className: 'go', textContent: 'Take this night' }),
  );
  f.onsubmit = (e) => {
    e.preventDefault();
    submit(f, async () => {
      const r = await api('claim', { night: t.id, masjid: masjid.value, area: area.value, goal: goal.value });
      claims = r.nights;
      if (r.key) keys[t.id] = r.key;
      remember();
    });
  };
  return f;
}
function joinForm(t) {
  const name = el('input', { required: true, maxLength: 24, autocomplete: 'given-name' });
  const group = el(
    'select',
    {},
    el('option', { value: '', textContent: 'Not sure' }),
    ...GROUPS.map((g) => el('option', { value: g, textContent: g })),
  );
  const last = el('input', { type: 'date', max: toISO(new Date()) }),
    note = el('div');
  last.onchange = () => {
    note.replaceChildren();
    const r = eligibility(t.id, last.value);
    if (r.ok) return;
    const open = r.next
      .filter((i) => !claims[i] || claims[i].donors.length < claims[i].goal)
      .sort((a, b) => !!claims[b] - !!claims[a])
      .slice(0, 3);
    note.append(
      el('p', {
        className: 'error',
        textContent: `You can give again from ${day(r.ready)}, which is after this night.`,
      }),
    );
    if (open.length)
      note.append(
        el('p', { textContent: 'These nights would suit you:' }),
        el(
          'div',
          { className: 'actions' },
          ...open.map((i) =>
            el('button', {
              type: 'button',
              className: 'go quiet',
              textContent: day(night(i).date, { weekday: 'short', month: 'short' }),
              onclick: () => select(i),
            }),
          ),
        ),
      );
  };
  const f = el(
    'form',
    {},
    el('h3', { textContent: 'Give blood this night' }),
    el('div', { className: 'row' }, field('First name', name), field('Blood group', group)),
    field(
      'When did you last give blood?',
      last,
      'Leave empty if you never have. We check this date but never save it.',
    ),
    note,
    errorLine(),
    el('button', { className: 'go', textContent: 'Join this night' }),
    el('p', { className: 'small', textContent: 'Your first name and blood group will show on this page.' }),
  );
  f.onsubmit = (e) => {
    e.preventDefault();
    submit(f, async () => {
      const r = await api('join', { night: t.id, name: name.value, group: group.value, last: last.value });
      claims = r.nights;
      mine[t.id] = r.id;
      remember();
    });
  };
  return f;
}
function giveBack(t) {
  const f = el(
    'form',
    { className: 'back' },
    errorLine(),
    el('button', { className: 'go quiet', type: 'submit', textContent: 'Give this night back' }),
  );
  f.onsubmit = (e) => {
    e.preventDefault();
    submit(f, async () => {
      claims = await api('release', { night: t.id, key: keys[t.id] });
      delete keys[t.id];
      remember();
    });
  };
  return f;
}
function joined(t, c) {
  const save = () => {
    const a = el('a', {
      href: URL.createObjectURL(new Blob([ics(t, c, location.origin)], { type: 'text/calendar' })),
      download: 'my-blood-night.ics',
    });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  const f = el(
    'form',
    {},
    el('h3', { textContent: 'This is your night' }),
    el('p', {
      textContent:
        "Please don't give blood anywhere else before it, or you may not be ready in time. Eat and drink well at iftar first.",
    }),
    errorLine(),
    el(
      'div',
      { className: 'actions' },
      el('button', { className: 'go', type: 'button', textContent: 'Add to my calendar', onclick: save }),
      el('button', {
        className: 'go quiet',
        type: 'button',
        textContent: 'Take my name off',
        onclick: () =>
          submit(f, async () => {
            claims = await api('leave', { night: t.id, id: mine[t.id] });
            delete mine[t.id];
            remember();
          }),
      }),
    ),
  );
  return f;
}
function render() {
  drawString();
  const t = night(selected),
    c = claims[t.id],
    pct = Math.round(t.drop * 100),
    full = c && c.donors.length >= c.goal;
  const info = el(
    'div',
    {},
    el('h2', { textContent: t.label }),
    el('p', {
      textContent: `${day(t.date, { year: 'numeric' })}. Sunset is around ${clock(t.sunset)} in Islamabad.`,
    }),
    el('p', {
      className: 'drop',
      textContent:
        pct >= 5
          ? `Expect about ${pct}% fewer donations than a normal day, going by Malaysia's past Ramadans.`
          : "Expect close to a normal day, going by Malaysia's past Ramadans.",
    }),
    t.id === 'F30' && el('p', { textContent: 'This night only happens if Ramadan lasts 30 days.' }),
  );
  if (c) {
    const bar = el('b');
    bar.style.width = Math.min(100, (100 * c.donors.length) / c.goal) + '%';
    const q = example ? '&example' : '';
    info.append(
      el('h3', { textContent: `${c.masjid}, ${c.area}` }),
      el('div', { className: 'meter' }, bar),
      el('p', { textContent: `${c.donors.length} of ${c.goal} donors` }),
      el(
        'ul',
        { className: 'names' },
        ...c.donors.map((d) => el('li', { textContent: d.group ? `${d.name}, ${d.group}` : d.name })),
      ),
      el(
        'div',
        { className: 'actions' },
        el('a', {
          className: 'go quiet',
          href: `/poster?night=${t.id}${q}`,
          textContent: 'Print the poster',
        }),
        !example &&
          el('a', {
            className: 'go quiet',
            target: '_blank',
            rel: 'noopener',
            textContent: 'Share on WhatsApp',
            href:
              'https://wa.me/?text=' +
              encodeURIComponent(
                `${c.masjid} is hosting a blood drive on ${day(t.date)}, after iftar. We need ${c.goal} donors. Join here: ${location.origin}/#${t.id}`,
              ),
          }),
      ),
    );
    if (keys[t.id] && !c.donors.length) info.append(giveBack(t));
  }
  const next = () => {
    const h = hardestOpen(claims);
    return el(
      'div',
      {},
      el('h3', { textContent: 'This night is covered' }),
      el('p', { textContent: 'Every place is filled. Another night still needs people.' }),
      el('button', {
        className: 'go',
        type: 'button',
        textContent: 'Show the hardest open night',
        onclick: () => select(h.id),
      }),
    );
  };
  $('#panel').replaceChildren(
    info,
    mine[t.id] && c ? joined(t, c) : !c ? claimForm(t) : full ? next() : joinForm(t),
  );
}
function select(id) {
  selected = id;
  problem = '';
  history.replaceState(null, '', `${location.pathname}${location.search}#${id}`);
  render();
}

$('#example-bar').hidden = !example;
try {
  claims = example ? exampleCity() : await api('nights');
} catch (e) {
  problem = e.message;
}
const wanted = location.hash.slice(1);
selected = night(wanted) ? wanted : hardestOpen(claims).id;
render();
addEventListener('resize', drawString);
addEventListener('hashchange', () => night(location.hash.slice(1)) && select(location.hash.slice(1)));
const b = $('#string [aria-pressed=true]'),
  s = $('.string-scroll');
s.scrollLeft = b.offsetLeft - s.clientWidth / 2;
// People who scan the poster came to join one night, so take them to it.
if (night(wanted)) {
  await document.fonts.ready;
  $('#panel').scrollIntoView();
}
