import { trailer } from './trailer.js';
import { practice } from './practice.js?v=2';
import { score } from './score.js?v=2';
import { atmosphere } from './light.js?v=2';

const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const intro = $('#opening');
const play = $('.play');
const elapsed = $('.elapsed');
const titles = $$('.titles p');
const chrome = [$('.masthead'),$('.opening-controls'),$('.markers'),$('.atmosphere')];
const marks = $$('.markers a');
const acts = $$('.act');
const reveal = $('.unveiling');
const book = $('.book');
const ornament = $('.prologue .ornament');
const tracks = $$('.track');
const stack = $$('.stack > *');
const moments = $$('.occasions p');
const reflections = $$('.refrain p');
const layers = [$('.mountains'),$('.study img'),$('.last-light'),$('.tablet')];
const identity = $('.identity');
const menu = $('#menu');
const player = $('#trailer');
const journal = $('#journey');
const motion = $('#motion');
const duration = 15;
const pointer = {x:0,y:0};
const target = {x:0,y:0};
const effects = atmosphere();
const introText = titles.map(line=>[...line.children]);
let cinema, act = 0, position = 0, paused = false, clock = 0, previousScroll = scrollY;
let introVisible = true, revealY = 0, frame = 0, last = 0, lastPaint = 0;
const clamp = x => Math.min(1,Math.max(0,x));
function ease(a,b,x) {
  const n = clamp((x-a)/(b-a));
  return n*n*(3-2*n);
}
function visible(element,amount) {
  element.style.opacity = amount.toFixed(3);
}
function lift(element,amount,offset=26) {
  visible(element,amount);
  element.style.transform = 'translateY('+((1-amount)*offset)+'px)';
}
function playState() {
  const mode = position >= duration ? 'replay' : paused ? 'resume' : 'pause';
  play.dataset.mode = mode;
  play.setAttribute('aria-label', mode[0].toUpperCase()+mode.slice(1)+' opening');
  play.title = play.getAttribute('aria-label');
}

// The title cards run on a clock. Scrolling always takes precedence.
function opening() {
  const t = position;
  const dip = 1-ease(10.1,11.3,t)+ease(11.65,13.45,t);
  const exposure = ease(0,1.6,t) * dip;
  const leaving = 1-ease(.05,.93,scrollY/intro.offsetHeight);
  visible(book, exposure * leaving);
  visible(ornament, exposure);
  book.style.transform = 'translate3d('+(-pointer.x*6)+'px,'+(scrollY*.23-pointer.y*5)+'px,0) scale('+(1.025+.054*t/duration)+')';
  chrome.forEach(item => visible(item, Math.max(1-leaving,ease(.05,1.5,t)*dip)));
  titles.forEach((line,i) => {
    const start = [.1,5.5,11.65][i];
    const alpha = i===0 ? 1-ease(4.65,5.75,t) : i===1 ? 1-ease(10.12,11.24,t) : 1;
    visible(line,alpha*leaving);
    introText[i].forEach((part,j) => {
      const progress = ease(start+j*.64,start+1.38+j*.64,t);
      visible(part,progress);
      part.style.transform = 'translateY('+((1-progress)*12 - scrollY*.13)+'px) scale('+(1+(1-progress)*.036)+')';
      part.style.filter = progress < 1 && progress > 0 ? 'blur('+((1-progress)*6)+'px)' : '';
    });
  });
  elapsed.style.strokeDashoffset = 1-t/duration;
}
play.onclick = () => {
  if (position >= duration) { position = .15; paused = false; }
  else {
    paused = !paused;
    if (paused) {
      // Never leave the text paused in a black transition.
      if (position < 2.12) position = 2.12;
      else if (position > 4.65 && position < 7.52) position = position < 5.55 ? 4.65 : 7.52;
      else if (position > 10.1 && position < 13.7) position = position < 11.4 ? 10.1 : 13.7;
    }
  }
  playState();
  opening();
};

function sceneProgress(element,h) {
  const box = element.getBoundingClientRect();
  return {progress:clamp(-box.top/Math.max(1,box.height-h)), top:box.top/h, visible:box.top<h && box.bottom>0};
}
function scrollScenes(h) {
  const a = sceneProgress(tracks[0],h);
  if (a.visible) {
    stack.forEach((line,i) => {
      const start = [-.48,.03,.38][i];
      const enter = ease(start,start+.34,a.progress-Math.max(0,a.top));
      lift(line,enter,42);
      if (i < 2) visible(line, enter*(1-.46*ease(.61,.99,a.progress)));
    });
  }
  const b = sceneProgress(tracks[1],h);
  if (b.visible) {
    const t=b.progress;
    const out=1-ease(.57,.72,t);
    moments.forEach((line,i)=>lift(line,ease(i*.125-.14,i*.125+.032,t-Math.max(0,b.top)) * out));
    lift($('.vistas h2'),ease(.68,.89,t),42);
    layers[0].style.transform = 'translateY('+((.5-t)*11)+'%) scale('+(1.17-.04*t)+')';
  }
  const c = sceneProgress(tracks[2],h);
  if (c.visible) {
    const t=c.progress;
    reflections.forEach((line,i) => lift(line,ease(i*.16-.16,i*.16+.04,t-Math.max(0,c.top))*(1-ease(.45,.61,t))));
    lift($('.meditation h2'),ease(.58,.82,t),55);
  }
  revealY = Math.max(-1, Math.min(1,reveal.getBoundingClientRect().top/h));
  identity.style.transform = 'translateY('+(-revealY*65)+'px) scale('+(1-revealY*.18)+')';
  const relative = node => {
    const rect=node.getBoundingClientRect();
    return (rect.top+rect.height*.5-h*.5)/h;
  };
  const desk = relative($('.study'));
  layers[1].style.transform = 'translateY('+Math.max(-7,Math.min(7,-desk*10))+'%)';
  const demo = ease(.12,.87,relative($('.demo')));
  layers[3].style.transform = 'translateY('+(demo*26)+'px) rotateX('+(demo*23)+'deg) scale('+(1-.1*demo)+')';
  layers[2].style.transform = 'scale('+(1.09+.12*clamp(relative($('#finale'))))+')';
}
function update() {
  frame = 0;
  const h = root.clientHeight;
  const index = acts.reduce((n,section,i)=>section.getBoundingClientRect().top<h*.43 ? i : n,0);
  if (index !== act) {
    marks[act].removeAttribute('aria-current');
    act = index;
    marks[act].setAttribute('aria-current','location');
  }
  const y = window.scrollY;
  chrome[0].classList.toggle('over-content', y > h*.45);
  if (Math.abs(y - previousScroll) > 5 || y < 5) {
    chrome[0].classList.toggle('away',cinema && y>h*.65 && y>previousScroll && y<document.documentElement.scrollHeight-h-8);
    previousScroll = y;
  }
  introVisible = y < intro.offsetHeight;
  if (!cinema) return;
  if (introVisible) opening();
  else chrome.forEach(element=>element.style.removeProperty('opacity'));
  scrollScenes(h);
}
function schedule() { if (!frame) frame=requestAnimationFrame(update); }
window.addEventListener('scroll',schedule,{passive:true});
window.addEventListener('resize',()=>{
  effects.resize();
  if (!cinema) effects.draw(0,{x:0,y:0},0);
  schedule();
});
window.addEventListener('pointermove',event=>{
  if (event.pointerType !== 'mouse') return;
  target.x=event.clientX/innerWidth-.5;
  target.y=event.clientY/innerHeight-.5;
},{passive:true});

function tick(now) {
  const delta = last ? Math.min((now-last)/1000, .33) : 0;
  last = now;
  if (cinema && !document.hidden && !menu.open && !journal.open && !player.open && !(introVisible && paused)) {
    clock += delta;
    pointer.x += (target.x-pointer.x)*delta*3;
    pointer.y += (target.y-pointer.y)*delta*3;
    if (introVisible && position < duration) {
      position = Math.min(duration,position+delta);
      if (position >= duration) playState();
      opening();
    }
    if (now-lastPaint>32) {
      effects.draw(clock,pointer,revealY);
      lastPaint = now;
    }
  }
  if (cinema) requestAnimationFrame(tick);
}
function setMotion(allow) {
  if (allow === cinema) return;
  const anchor = [$('.verse'),$('.vistas'),$('#letter'),$('#preview'),...acts].find(element => {
    const rect = element.getBoundingClientRect();
    return rect.top < innerHeight*.5 && rect.bottom > innerHeight*.5;
  }) || acts[act];
  const before = anchor.getBoundingClientRect().top;
  const initial = cinema === undefined;
  cinema = allow;
  root.classList.toggle('cinematic',allow);
  motion.setAttribute('aria-pressed', String(!allow));
  if (!initial) {
    for (const element of $$('main [style], .masthead, .markers, .atmosphere')) element.removeAttribute('style');
    if (act > 0) window.scrollBy(0,anchor.getBoundingClientRect().top-before);
  }
  effects.resize();
  if (cinema) requestAnimationFrame(tick);
  else {
    chrome[0].classList.remove('away');
    effects.draw(0,{x:0,y:0},0);
  }
  update();
}
motion.onclick = () => setMotion(!cinema);
reduced.addEventListener('change',event=>setMotion(!event.matches));

const entrances = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add(entry.target===reveal ? 'lit' : 'entered');
    entrances.unobserve(entry.target);
  }
},{rootMargin:'0px 0px -18% 0px',threshold:0});
[...$$('[data-enter]'),reveal].forEach(item=>entrances.observe(item));

$('.open-menu').onclick = () => menu.showModal();
$('.follow').setAttribute('aria-haspopup','dialog');
$('.follow').onclick = event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  journal.showModal();
};
const copy = $('.feed button');
copy.onclick = async () => {
  const input = $('.feed input');
  try {
    await navigator.clipboard.writeText(input.value);
    copy.textContent = 'Copied';
  } catch {
    input.select();
    copy.textContent = 'Select & copy';
  }
  setTimeout(()=>{ copy.textContent = 'Copy link'; },2400);
};
journal.addEventListener('click',event=>{
  if (event.target===journal) {
    const b=journal.getBoundingClientRect();
    if (event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom) journal.close();
  }
});

for (const link of $$('a[href^="#"]')) {
  link.addEventListener('click',event=>{
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const destination = $(link.hash);
    if (!destination) return;
    event.preventDefault();
    link.closest('dialog')?.close();
    if (destination===intro) { position=0; paused=false; playState(); }
    if (location.hash!==link.hash) history.pushState(null,'',link.hash);
    destination.focus({preventScroll:true});
    destination.scrollIntoView({behavior:cinema?'smooth':'instant',block:'start'});
  });
}
practice();
trailer(score($('.sound'),()=>act),()=>cinema);
root.classList.add('ready');
setMotion(!reduced.matches);
