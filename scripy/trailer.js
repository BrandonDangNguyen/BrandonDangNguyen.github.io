import { atmosphere } from './light.js?v=2';
import { hints } from './practice.js?v=2';

// Each shot is a function of time, so seeking works in both directions,
// including during the word-removal sequence.
const chapters = [0,15,44,67,90];
const length = 100;
const clamp = value => Math.min(1,Math.max(0,value));
function ease(a,b,n) {
  const k = clamp((n-a)/(b-a));
  return k*k*(3-2*k);
}
const fade = (node,value) => { node.style.opacity = value.toFixed(3); };
const format = t => Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');

function assemble(screen, isAnimated) {
  const shots = [];
  const stage = screen.querySelector('.shots');
  const copy = selector => {
    const node = document.querySelector('main '+selector).cloneNode(true);
    for (const el of [node,...node.querySelectorAll('*')]) {
      for (const attr of ['style','id','data-enter','tabindex','aria-labelledby','loading']) el.removeAttribute(attr);
      el.classList.remove('entered','lit');
    }
    return node;
  };
  function shot(name, start, end, ...elements) {
    const el = document.createElement('div');
    el.className = 'shot '+name;
    el.append(...elements);
    el.hidden = true;
    stage.append(el);
    const cue = {el,start,end};
    shots.push(cue);
    return cue;
  }
  function pose(el, transform) {
    el.style.transform = isAnimated() ? transform : 'none';
  }
  function enter(el,t,delay,duration=1) {
    const k = ease(delay,delay+duration,t);
    fade(el,k);
    pose(el,'translateY('+((1-k)*18)+'px)');
  }
  function sequence(nodes,starts,t) {
    nodes.forEach((line,i)=>{
      const age = t-starts[i];
      const next = starts[i+1];
      const on = ease(0,.56,age);
      const off = next ? ease(next-.52,next,t) : 0;
      fade(line,on*(1-off));
      pose(line,'scale('+(1.025-.025*on+.016*off)+')');
    });
  }

  const book = copy('.book');
  const intro = copy('.prologue');
  const titles = [...intro.querySelectorAll('p')];
  shot('film-opening',0,15.2,book,intro).draw = t=>{
    const light = 1-ease(9.6,10.48,t)+ease(10.8,12.5,t);
    fade(book,light);
    fade(intro.querySelector('.ornament'),light);
    pose(book,'scale('+(1.01+t*.005)+')');
    titles.forEach((line,i)=>{
      const age = t-[0,5,10.7][i];
      fade(line,i===2 ? 1 : 1-ease(4.2,5.05,age));
      [...line.children].forEach((part,j)=>enter(part,age,.08+j*.68,1.12));
    });
  };

  const stack = copy('.stack');
  shot('film-stack',14.95,21,stack).draw = t=>{
    [...stack.children].forEach((line,i)=>{
      enter(line,t,i*1.38,.78);
      if (i<2 && t>2.65) fade(line,1-.58*ease(2.65,3.75,t));
    });
    pose(stack,'scale('+(1+t*.011)+')');
  };
  const passage = copy('.illuminated');
  const paper = document.createElement('div');
  paper.className = 'paper';
  shot('film-verse',20.7,29.2,paper,passage).draw = t=>{
    pose(paper,'scale('+(1.02+t*.015)+')');
    enter(passage,t,.1,1.26);
    enter(passage.querySelector('figcaption'),t,1.55);
  };

  const mountains = copy('.mountains');
  const situations = copy('.occasions');
  const call = copy('.vistas h2');
  situations.append(call);
  shot('film-horizon',29,44,mountains,situations).draw = t=>{
    sequence([...situations.children],[0,2.55,5.12,8.08,11.7],t);
    pose(mountains,'scale('+(1.25-t*.013)+') translateY('+((t-7)*.28)+'%)');
  };

  const identity = copy('.identity');
  const leaves = document.createElement('canvas');
  leaves.className = 'film-leaves';
  const seal = identity.querySelector('.seal');
  const name = identity.querySelector('.name');
  shot('film-reveal',44,52.6,leaves,identity).draw = t=>{
    const k = ease(0,2.6,t);
    pose(seal,'perspective(500px) rotateY('+(-68*(1-k))+'deg) scale('+(.48+.52*k)+')');
    seal.style.filter = 'brightness('+(.06+.94*k+Math.sin(k*Math.PI)*.5)+') drop-shadow(0 0 32px #ffd17780)';
    enter(identity.querySelector('.small'),t,1.1);
    fade(name,ease(1.52,3.1,t));
    pose(name,'scale('+(1.28-.28*ease(1.5,3.8,t))+')');
    enter(identity.querySelector('p'),t,3.1,1.35);
    fade(leaves,ease(0,2,t));
  };

  // Use the same verse, typography and hint order as the interactive exercise.
  // This is a separate, inert display. It never reads or changes a typed answer.
  const sample = copy('.tablet');
  sample.inert = true;
  sample.querySelectorAll('.actions,textarea').forEach(el=>el.remove());
  const preview = document.createElement('div');
  const subtitle = document.createElement('p');
  subtitle.className = 'small';
  subtitle.textContent = 'Bible memorization · Design preview';
  preview.append(subtitle,sample);
  const text = sample.querySelector('.passage');
  const guide = sample.querySelector('.guide');
  const switches = [...sample.querySelectorAll('.modes button')];
  text.hidden = false;
  const words = passage.querySelector('blockquote').textContent.slice(1,-1).split(' ').map(word=>{
    const span = document.createElement('span');
    span.textContent = word;
    return span;
  });
  text.replaceChildren(...words.flatMap(word=>[word,' ']));
  const captions = ['Read the verse aloud.', 'Let a few words disappear.', 'Now say it from memory.', 'How much did you remember?'];
  let previousMode = -1;
  shot('film-demo',52.3,67,preview).draw = t=>{
    const arrival = ease(0,2.2,t);
    pose(sample,'rotateX('+(21*(1-arrival))+'deg) rotateY('+(-8*(1-arrival))+'deg) scale('+(.8+.2*arrival+t*.004)+')');
    const mode = t<3.8?0:t<8?1:t<11?2:3;
    if (mode !== previousMode) {
      switches.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===[0,1,2,2][mode])));
      guide.textContent = captions[mode];
      previousMode = mode;
    }
    words.forEach((word,i)=>{
      const order = hints.indexOf(i);
      const start = order<0 ? 8+i*.033 : 3.8+2.2*Math.floor(order/5)+(order%5)*.16;
      const opacity = 1-ease(start,start+.42,t)+ease(11+i*.1,11.5+i*.1,t);
      word.style.color = 'rgba(251,245,232,'+opacity+')';
      word.style.borderColor = 'rgba(234,200,142,'+(1-opacity)*.8+')';
    });
  };

  const reasons = copy('.refrain');
  shot('film-reasons',66.9,74.6,reasons).draw = t=>{
    [...reasons.children].forEach((line,i)=>enter(line,t,i*1.93,.86));
  };
  const purpose = copy('.meditation h2');
  const ornament = copy('.ornament');
  shot('film-truth',74.45,80.7,ornament,purpose).draw = t=>{
    enter(ornament,t,0);
    enter(purpose,t,.44,1.34);
  };

  const letter = copy('.letter-text');
  const quote = copy('.excerpt');
  const signature = copy('.signature');
  letter.replaceChildren(quote,signature);
  const desk = copy('.study');
  shot('film-note',80.5,90,desk,letter).draw = t=>{
    pose(desk.querySelector('img'),'scale('+(1+t*.012)+')');
    enter(letter,t,.15,1.3);
    enter(signature,t,3.4,1.35);
  };
  const credits = copy('.credits');
  credits.querySelector('.follow').remove();
  const thanks = copy('.finale footer');
  credits.append(thanks);
  const sky = copy('.last-light');
  shot('film-credits',89.85,Infinity,sky,credits).draw = t=>{
    const heading = credits.querySelector('h2');
    fade(heading,ease(1.3,3.25,t));
    pose(heading,'scale('+(1.23-.23*ease(1.2,3.8,t))+')');
    enter(credits.querySelector('.development'),t,3.3,1.3);
    enter(thanks,t,5.3,1.6);
    pose(sky,'scale('+(1.16-.01*t)+')');
  };
  const dust = screen.querySelector('.film-dust');
  const effects = atmosphere(dust,leaves);
  const still = {x:0,y:0};
  let lastDust = -1;
  // Announce each line once. The animated, overlapping layers stay out of
  // the accessibility tree, including the non-interactive practice mockup.
  const caption = screen.parentElement.querySelector('.film-caption');
  const line = node => node.textContent.trim().replace(/\s+/g,' ');
  const cues = [
    ...titles.map((node,i)=>[[.25,5.2,10.95][i],line(node)]),
    ...[...stack.children].map((node,i)=>[15.15+1.38*i,line(node)]),
    [21,line(passage.querySelector('figcaption'))+'. '+line(passage.querySelector('blockquote'))],
    ...[...situations.children].map((node,i)=>[[29.1,31.65,34.22,37.18,40.8][i],line(node)]),
    [45,line(identity.querySelector('h1'))],
    [47.2,line(identity.querySelector('p'))],
    [52.6,line(subtitle)+'. Psalm 119:11. '+captions[0]],
    [56.2,captions[1]],[60.4,captions[2]],[63.4,captions[3]],
    ...[...reasons.children].map((node,i)=>[67.1+1.93*i,line(node)]),
    [75,line(purpose).replace('.And','. And')],
    [80.8,'From '+line(signature)+'. '+line(quote)],
    [90.1,line(credits.querySelector('p'))],
    [92,'Scripy.'],[93.4,line(credits.querySelector('.development'))],[95.5,line(thanks)]
  ];
  let currentCue = -1;
  return {
    resize(){ effects.resize(); lastDust = -1; },
    render(time) {
      const cue = cues.reduce((n,[start],i)=>time>=start ? i : n,-1);
      if (cue !== currentCue) {
        currentCue=cue;
        caption.textContent=cues[cue]?.[1] ?? '';
      }
      for (const {el,start,end,draw} of shots) {
        const active = time>=start && time<end;
        if (el.hidden === active) el.hidden = !active;
        if (!active) continue;
        fade(el,ease(0,.66,time-start)*(1-ease(-.72,0,time-end)));
        draw(time-start);
      }
      fade(dust,ease(0,1.25,time)*(1-ease(9.75,10.46,time)+ease(10.9,12,time)));
      if (Math.abs(time-lastDust)>.032) {
        effects.draw(isAnimated()?time:0,still,0);
        lastDust=time;
      }
    }
  };
}

export function trailer(soundtrack,isAnimated) {
  const dialog = document.querySelector('#trailer');
  const find = selector => dialog.querySelector(selector);
  const screen = find('.screen');
  const timeline = find('input');
  const toggle = find('.film-toggle');
  const expand = find('.expand');
  const label = find('.film-chapter');
  const clock = find('.film-time span');
  const end = find('.film-end');
  const previous = find('.back-act');
  const next = find('.next-act');
  const acts = [...document.querySelectorAll('main > .act')];
  const roman = ['I','II','III','IV','V'];
  let movie, active = -1, time = 0, playing = false, last, frame, idle, fullscreen = false;
  for (const start of chapters.slice(1)) {
    const line = document.createElement('i');
    line.style.left = (100 * start/length)+'%';
    find('.chapter-lines').append(line);
  }
  function controls() {
    clearTimeout(idle);
    dialog.classList.remove('quiet');
    if (playing && isAnimated()) idle=setTimeout(()=>dialog.classList.add('quiet'),2900);
  }
  function paint() {
    const index = chapters.reduce((act,start,i)=>time>=start ? i : act,0);
    if (index !== active) {
      active=index;
      label.children[0].textContent='Act '+roman[index];
      label.children[1].textContent=acts[index].getAttribute('aria-label');
      next.disabled=index===chapters.length-1;
      soundtrack(index,!playing);
    }
    movie.render(time);
    const step = time.toFixed(1);
    if (timeline.style.getPropertyValue('--progress')!==step+'%') {
      timeline.value=step;
      timeline.style.setProperty('--progress',step+'%');
    }
    const stamp = format(time);
    if (clock.textContent!==stamp || !timeline.hasAttribute('aria-valuetext')) {
      timeline.setAttribute('aria-valuetext',stamp+' of '+format(length));
      clock.textContent=stamp;
    }
    end.hidden=time<length;
  }
  function tick(now) {
    if (!playing || !dialog.open) return;
    // A callback in the current frame can predate the click that started it.
    time = Math.min(length,time+Math.max(0,now-last)/1000);
    last=Math.max(now,last);
    paint();
    if (time===length) play(false);
    else frame=requestAnimationFrame(tick);
  }
  function play(run) {
    cancelAnimationFrame(frame);
    playing=run;
    if (playing && time>=length) time=0;
    last=performance.now();
    paint();
    const name = playing ? 'Pause' : time>=length ? 'Replay' : 'Resume';
    toggle.setAttribute('aria-label',name+' trailer');
    dialog.dataset.mode=name.toLowerCase();
    soundtrack(active,!playing);
    controls();
    if (playing) frame=requestAnimationFrame(tick);
  }
  function seek(value) {
    time=Math.min(length,Math.max(0,value));
    play(playing && time<length);
  }
  function open() {
    document.querySelector('#menu[open]')?.close();
    dialog.showModal();
    if (!movie) movie=assemble(screen,isAnimated);
    movie.resize();
    active=-1;
    time=0;
    play(true);
  }
  for (const button of document.querySelectorAll('[data-watch]')) button.onclick=open;
  dialog.addEventListener('close',()=>{
    clearTimeout(idle);
    cancelAnimationFrame(frame);
    playing=false;
    soundtrack(null,false);
    if (fullscreen && document.fullscreenElement) document.exitFullscreen().catch(()=>{});
    fullscreen=false;
  });
  function resize() {
    if (!dialog.open || !movie) return;
    movie.resize();
    paint();
  }
  window.addEventListener('resize',resize);
  document.addEventListener('visibilitychange',()=>{
    if (dialog.open && document.hidden && playing) play(false);
  });
  toggle.onclick=()=>play(!playing);
  function chapter(index) {
    // A paused jump needs a readable still, past the fade from black.
    const still = [2.1,1.2,4.5,1.3,7];
    seek(chapters[index]+(playing ? 0 : still[index]));
  }
  previous.onclick=()=>chapter(Math.max(0,active-1));
  next.onclick=()=>chapter(Math.min(acts.length-1,active+1));
  timeline.oninput=()=>seek(Number(timeline.value));
  let dragging = false;
  timeline.addEventListener('pointerdown',()=>{
    dragging=playing;
    if (playing) play(false);
  });
  timeline.addEventListener('lostpointercapture',()=>{
    if (dragging && time<length && dialog.open) play(true);
    dragging=false;
  });
  dialog.addEventListener('keydown',event=>{
    controls();
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key==='ArrowLeft') seek(time-5);
    else if (event.key==='ArrowRight') seek(time+5);
    else if (event.key==='Home') seek(0);
    else if (event.key==='End') seek(length);
    else if (event.key.toLowerCase()==='m') find('.film-sound').click();
    else if (event.key.toLowerCase()==='k' || (event.key===' ' && !event.target.closest('button'))) play(!playing);
    else return;
    event.preventDefault();
  });
  screen.onclick=()=>{
    if (dialog.classList.contains('quiet')) controls();
    else play(!playing);
  };
  dialog.addEventListener('pointermove',controls,{passive:true});
  dialog.addEventListener('focusin',controls);
  if (document.fullscreenEnabled && document.documentElement.requestFullscreen) {
    expand.hidden=false;
    expand.onclick=async()=>{
      try {
        if (document.fullscreenElement) await document.exitFullscreen();
        else { await document.documentElement.requestFullscreen(); fullscreen=true; }
      } catch { expand.hidden=true; }
    };
    document.addEventListener('fullscreenchange',()=>{
      const full=!!document.fullscreenElement;
      expand.classList.toggle('full',full);
      expand.setAttribute('aria-label',full ? 'Exit fullscreen' : 'Enter fullscreen');
    });
  }
  find('.try-verse').onclick=()=>{
    dialog.close();
    const demo = document.querySelector('main .demo');
    demo.scrollIntoView({block:'center',behavior:'instant'});
    demo.querySelector('.modes button').focus({preventScroll:true});
  };
  find('.film-follow').onclick=()=>{
    dialog.close();
    const follow=document.querySelector('main .follow');
    follow.scrollIntoView({block:'center',behavior:'instant'});
    follow.focus({preventScroll:true});
    follow.click();
  };
}
