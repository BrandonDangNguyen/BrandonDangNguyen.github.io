// All work stays in this page. The comparison accepts changes of case and punctuation.
const normalize = text => text.toLowerCase().match(/[a-z]+/g) || [];

// Align words instead of counting a single omission as a whole row of mistakes.
export function compare(verse, answer) {
  const target = normalize(verse);
  const input = normalize(answer);
  const table = Array.from({length: target.length + 1}, () => new Uint16Array(input.length + 1));
  for (let a = 1; a <= target.length; a++) {
    for (let b = 1; b <= input.length; b++) {
      table[a][b] = target[a - 1] === input[b - 1]
        ? 1 + table[a - 1][b - 1] : Math.max(table[a - 1][b], table[a][b - 1]);
    }
  }
  const missing = new Set();
  const extra = [];
  let i = target.length, j = input.length;
  while (i || j) {
    if (i && j && target[i - 1] === input[j - 1]) { i--; j--; }
    else if (i && (!j || table[i - 1][j] >= table[i][j - 1])) missing.add(--i);
    else extra.unshift(input[--j]);
  }
  return {missing, extra};
}

export const hints = [1,4,7,12,14,2,6,10,11,13];

export function practice() {
  const demo = document.querySelector('.tablet');
  const passage = demo.querySelector('.passage');
  const verse = passage.textContent;
  const words = verse.split(' ');
  const guide = demo.querySelector('.guide');
  const editor = demo.querySelector('textarea');
  const next = demo.querySelector('.primary');
  const back = demo.querySelector('.secondary');
  const modes = [...demo.querySelectorAll('.modes button')];
  let stage = 'read';

  function draw(hidden = [], missing = new Set()) {
    const nodes = [];
    words.forEach((word, i) => {
      if (i) nodes.push(' ');
      if (hidden.includes(i)) {
        const hint = document.createElement('button');
        hint.type = 'button';
        hint.textContent = word;
        function toggle(show) {
          hint.setAttribute('aria-pressed', String(show));
          hint.setAttribute('aria-label', show ? word + '. Hide word' : 'Reveal word ' + (i+1));
        }
        toggle(false);
        hint.onclick = () => toggle(hint.getAttribute('aria-pressed') !== 'true');
        nodes.push(hint);
      } else if (missing.has(i)) {
        const mark = document.createElement('mark');
        mark.textContent = word;
        nodes.push(mark);
      } else nodes.push(word);
    });
    passage.replaceChildren(...nodes);
  }

  function show(mode) {
    stage = mode;
    const hide = mode === 'few' || mode === 'more';
    const tab = hide ? 1 : mode === 'read' ? 0 : 2;
    modes.forEach((button, i) => button.setAttribute('aria-pressed', String(i === tab)));
    next.disabled = false;
    passage.hidden = mode === 'write';
    editor.hidden = !passage.hidden;
    back.hidden = mode === 'read';
    let note;
    if (mode === 'read') {
      draw();
      note = 'Read the verse aloud. When you’re ready, hide a few words.';
      next.textContent = 'Hide words';
    } else if (hide) {
      draw(mode === 'few' ? hints.slice(0,5) : hints);
      note = 'Say the verse aloud. Tap a blank for a hint.';
      back.textContent = mode === 'few' ? 'Read again' : 'Fewer blanks';
      next.textContent = mode === 'few' ? 'Hide more' : 'Try recall';
    } else if (mode === 'write') {
      note = 'Write what you remember. Capitalization and punctuation don’t count.';
      back.textContent = 'Show verse';
      next.textContent = 'Check words';
      next.disabled = !normalize(editor.value).length;
      editor.focus({preventScroll:true});
    } else {
      back.textContent = 'Read again';
      next.textContent = 'Try again';
      if (mode === 'answer') {
        draw();
        note = 'Read it once more, then try again from memory.';
      } else {
        const {missing, extra} = compare(verse,editor.value);
        draw([],missing);
        const exact = missing.size === 0 && extra.length === 0;
        note = exact ? 'Every word in order. Try saying it once more without looking.'
          : (missing.size ? 'Review the highlighted words. ' : '') +
            (extra.length ? 'Extra or misplaced words include “' + extra.slice(0,3).join('”, “') + '”.' : '');
        if (exact) editor.value = '';
      }
    }
    guide.textContent = note;
    if (passage.animate && document.documentElement.classList.contains('cinematic')) {
      passage.animate([{opacity:.4,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:420,easing:'ease-out'});
    }
    if (back.hidden && document.activeElement === document.body) next.focus({preventScroll:true});
  }

  editor.oninput = () => { next.disabled = !normalize(editor.value).length; };
  modes.forEach((button,i) => button.onclick = () => show(['read','few','write'][i]));
  next.onclick = () => show(({read:'few',few:'more',more:'write',write:'check',check:'write',answer:'write'})[stage]);
  back.onclick = () => {
    const restore = stage === 'more' ? 'few' : stage === 'write' ? 'answer' : 'read';
    if (restore === 'read') next.focus({preventScroll:true});
    show(restore);
  };
}
