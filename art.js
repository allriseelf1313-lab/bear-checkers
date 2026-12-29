// All drawings: faces (avatars and stickers), walking bear, butterflies.
const Art = (() => {
  const uri = s => 'data:image/svg+xml,' + encodeURIComponent(s);
  const L = '#4a5583';
  const eyes = {
    happy: `<circle cx="37" cy="52" r="4.5" fill="${L}"/><circle cx="63" cy="52" r="4.5" fill="${L}"/><circle cx="38.500" cy="50.500" r="1.500" fill="#fff"/><circle cx="64.500" cy="50.500" r="1.500" fill="#fff"/>`,
    laugh: `<path d="M31 54q6-9 12 0M57 54q6-9 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/>`,
    love: `<path id="h" d="M37 60c-13-8-8-17-3-16q2 0 3 3 1-3 3-3c5-1 10 8-3 16zM63 60c-13-8-8-17-3-16q2 0 3 3 1-3 3-3c5-1 10 8-3 16z" fill="#ee4585"/>`,
    cry: `<path d="M31 50q6 7 12 0M57 50q6 7 12 0" fill="none" stroke="${L}" stroke-width="4" stroke-linecap="round"/><path d="M34 58q-6 11 0 13 6-2 0-13zM66 58q-6 11 0 13 6-2 0-13z" fill="#5bb8ee"/>`,
    wow: `<circle cx="37" cy="51" r="7" fill="${L}"/><circle cx="63" cy="51" r="7" fill="${L}"/><circle cx="39" cy="48" r="2.500" fill="#fff"/><circle cx="65" cy="48" r="2.500" fill="#fff"/>`
  };
  const mouths = { happy: 'M43 69q3.500 5 7 0 3.500 5 7 0', cry: 'M43 74q7-7 14 0' };
  const face = (mood, fur, inner, bg, bunny) => uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="200" height="200">${bg ? `<path fill="${bg}" d="M0 0h100v100H0z"/>` : ''}
<g stroke="#8fb5d6" stroke-width="2.500">${bunny ? `<path d="M28 40C14 8 34 0 42 32zM72 40C86 8 66 0 58 32z" fill="${fur}"/>` : `<circle cx="24" cy="30" r="13" fill="${fur}"/><circle cx="76" cy="30" r="13" fill="${fur}"/>`}
<path d="M50 20c27 0 38 17 38 37S72 90 50 90 12 77 12 57s11-37 38-37z" fill="${fur}"/></g>
${bunny ? '' : `<circle cx="24" cy="30" r="6" fill="${inner}"/><circle cx="76" cy="30" r="6" fill="${inner}"/>`}
<ellipse cx="25" cy="66" rx="7" ry="5" fill="#ffabc8"/><ellipse cx="75" cy="66" rx="7" ry="5" fill="#ffabc8"/><ellipse cx="50" cy="69" rx="15" ry="12" fill="#fff"/>
${eyes[mood]}<ellipse cx="50" cy="63" rx="5" ry="3.500" fill="${L}"/>
${mood === 'laugh' || mood === 'love' ? `<path d="M42 70h16q-2 11-8 11t-8-11z" fill="#e0527f"/>` : mood === 'wow' ? `<ellipse cx="50" cy="75" rx="4" ry="5" fill="#e0527f"/>` : `<path d="${mouths[mood]}" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/>`}</svg>`);
  const moods = { happy: 'ยิ้ม', laugh: 'หัวเราะ', love: 'รักเลย', wow: 'ตกใจ', cry: 'ร้องไห้' };
  const stickers = Object.fromEntries(Object.keys(moods).map(k => [k, face(k, '#fff', '#ffc3d9', '')]));
  const wing = (a, b) => `<path d="M13 12C10 0 0 1 2 8q1 5 11 4zM13 12c3-12 13-11 11-4q-1 5-11 4z" fill="${a}"/><path d="M13 12C5 11 3 18 7 21q4 2 6-9zM13 12c8-1 10 6 6 9q-4 2-6-9z" fill="${b}"/>`;
  const presets = [face('happy', '#fff', '#ffc3d9', '#a9dcfb'), face('happy', '#ffc9dc', '#ff94ba', '#fff0b3'), face('happy', '#ffe48c', '#ffc53d', '#ffd3e3'), face('happy', '#cdeafd', '#8fd0f5', '#ffc3d9', true),
    uri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-5 -6 36 36" width="200" height="200"><path fill="#fff0b3" d="M-5-6h36v36H-5z"/>${wing('#ff8db7', '#6fc1f0')}<path d="M13 7v11" stroke="${L}" stroke-width="2" stroke-linecap="round"/></svg>`)];
  const crown = '<svg viewBox="0 0 40 30" aria-hidden="true"><path d="M4 26 2 7l10 8 8-13 8 13 10-8-2 19z" fill="#fff" stroke="#c72f6c" stroke-width="3" stroke-linejoin="round"/><circle cx="20" cy="19" r="3" fill="#c72f6c"/></svg>';
  const S = 'stroke="#8fb5d6" stroke-width="2.500"';
  // Side view, facing right.
  const walker = `<svg viewBox="0 0 130 105" aria-hidden="true"><ellipse cx="62" cy="99" rx="46" ry="5" fill="#eaa6c2" opacity=".5"/><g id="flip">
<g fill="#dcecf8" ${S}><path class="leg b" d="M30 62h16v28q0 6-6 6h-8q-5 0-5-5z"/><path class="leg a" d="M72 62h16v28q3 6-4 6h-8q-5 0-5-5z"/></g>
<g class="bod"><circle cx="14" cy="52" r="7" fill="#fff" ${S}/><path d="M12 58C10 32 34 24 58 28c22 0 36 10 36 30 0 18-14 22-40 22S14 78 12 58z" fill="#fff" ${S}/><path d="M18 66c10 12 50 13 70 3-6 9-18 10-34 10S24 78 18 66z" fill="#dcecf8"/></g>
<g fill="#fff" ${S}><path class="leg a" d="M19 64h17v27q2 6-5 6h-8q-6 0-6-6z"/><path class="leg b" d="M62 64h17v27q2 6-5 6h-8q-6 0-6-6z"/></g>
<g class="bod"><path d="M72 48q16 14 32 4l2 9q-20 12-36-2z" fill="#ff8db7"/><path d="M76 56l-5 20 12-2 1-14z" fill="#ff8db7"/><path d="M72 71l11-2" stroke="#ffd95c" stroke-width="4"/>
<circle cx="82" cy="13" r="8" fill="#fff" ${S}/><circle cx="82" cy="13" r="3.500" fill="#ffc3d9"/><circle cx="104" cy="12" r="8" fill="#fff" ${S}/><circle cx="104" cy="12" r="3.500" fill="#ffc3d9"/>
<path d="M94 12c16 0 22 9 23 17 9 1 10 13 1 16-5 9-15 11-24 11-16 0-24-9-24-22s9-22 24-22z" fill="#fff" ${S}/>
<circle cx="93" cy="32" r="3.500" fill="${L}"/><circle cx="110" cy="31" r="3.500" fill="${L}"/><ellipse cx="120" cy="35" rx="4.500" ry="3.500" fill="${L}"/><path d="M108 44q5 4 10-1" fill="none" stroke="${L}" stroke-width="2.500" stroke-linecap="round"/><ellipse cx="90" cy="42" rx="5.500" ry="3.500" fill="#ffabc8"/></g></g></svg>`;
  const butterfly = (a, b) => `<svg class="bf" viewBox="0 0 26 24"><g>${wing(a, b)}</g><path d="M13 7v11M13 7l-3-4M13 7l3-4" stroke="${L}" stroke-width="1.500" stroke-linecap="round" fill="none"/></svg>`;
  return { stickers, moods, presets, crown, walker, butterfly };
})();
