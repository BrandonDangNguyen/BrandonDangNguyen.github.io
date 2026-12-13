function surface(element) {
  const ctx = element.getContext('2d');
  const dpr = Math.min(devicePixelRatio || 1, 1.55);
  const w = element.clientWidth, h = element.clientHeight;
  element.width = Math.round(w * dpr);
  element.height = Math.round(h * dpr);
  ctx?.scale(dpr,dpr);
  return {ctx,w,h};
}

export function atmosphere(dust = document.querySelector('#dust'), leaves = document.querySelector('#leaves')) {
  let air, pages, motes, glow, showing = false;
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 48;
  const s = sprite.getContext('2d');
  if (!s) return {resize(){},draw(){}};
  const light = s.createRadialGradient(24,24,0,24,24,24);
  light.addColorStop(0,'#fff0c0');
  light.addColorStop(.14,'#ffd187e0');
  light.addColorStop(.32,'#fdc27142');
  light.addColorStop(1,'#faad4400');
  s.fillStyle = light;
  s.fillRect(0,0,48,48);
  const rand = Math.random;
  function resize() {
    if (air && air.w === dust.clientWidth && air.h === dust.clientHeight &&
        pages.w === leaves.clientWidth && pages.h === leaves.clientHeight) return;
    air = surface(dust);
    pages = surface(leaves);
    const {w,h} = air;
    const count = Math.min(290,Math.ceil(w*h/4700));
    if (!motes || Math.abs(motes.length-count) > count*.23) {
      motes = Array.from({length:count}, () => ({
        x:rand()*w, y:rand()*h, seed:rand()*6.28, speed:rand()*3+2, depth:rand()**3
      }));
    }
    if (!pages.ctx) return;
    glow = pages.ctx.createLinearGradient(0,0,pages.w,0);
    for (const [pos,color] of [[0,'#8b643b'],[.18,'#ffcf7f'],[.34,'#d7ad69'],[.5,'#492b0a'],[.66,'#d7ad69'],[.82,'#ffe3a3'],[1,'#8b643b']]) {
      glow.addColorStop(pos,color);
    }
  }
  new IntersectionObserver(([entry])=>{
    showing = entry.isIntersecting;
    if (showing) {
      // The film's canvas is initially inside a hidden shot.
      resize();
      silk(0,0);
    }
  }).observe(leaves);
  // Two shifting fans of gilt edges meet at the spine.
  function silk(t, y) {
    const {ctx:c,w,h} = pages;
    if (!c) return;
    c.clearRect(0,0,w,h);
    c.strokeStyle = glow;
    c.lineWidth = .7;
    c.globalCompositeOperation = 'lighter';
    for (let side of [-1,1]) {
      c.save();
      c.translate(w/2,h*(.90+.05*y));
      c.scale(side,Math.min(1,.54+w/h*.45));
      for (let i=0;i<54;i++) {
        const k=i/54;
        const arch = (.58+.17*Math.cos(3*k+t*.41)+.04*side)*h;
        const swell = (.14*Math.sin(3.6*k+t*.34+side*.36))*h;
        c.globalAlpha = i%13 === 0 ? .46 : .10 + .09 * Math.sin(k*4);
        c.beginPath();
        c.moveTo(0,0);
        c.bezierCurveTo(w*.255, -arch*k*.035, w*.365, -arch, w*.54, -h*.32+swell);
        c.stroke();
      }
      c.restore();
    }
  }

  function draw(time, cursor, y) {
    const {ctx:c,w,h} = air;
    if (!c) return;
    if (showing) silk(time,y);
    c.clearRect(0,0,w,h);
    for (const p of motes) {
      const offset = Math.sin(p.seed + time*.21);
      const x = p.x + offset * 22 + p.depth * cursor.x * -26;
      const v = p.speed*(1+p.depth*1.8);
      const py = ((p.y - time*v) % h + h) % h + cursor.y * -15 * p.depth;
      const size = 3 + p.depth * 11;
      c.globalAlpha = (.42+.32*Math.sin(p.seed+time*.7)) * (.28+.72*Math.sin(Math.PI*py/h)**2);
      c.drawImage(sprite,x,py,size,size);
    }
  }
  return {resize,draw};
}
