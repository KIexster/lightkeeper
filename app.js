'use strict';
function officialReleaseUrl(value) {
  try {
    const url = new URL(value);
    return url.origin === 'https://github.com' &&
      url.pathname.startsWith('/KIexster/Project-Lightkeeper/releases/tag/') ? url.href : null;
  } catch { return null; }
}
async function refreshReleases() {
  try {
    const response = await fetch('https://api.github.com/repos/KIexster/Project-Lightkeeper/releases?per_page=10', {
      headers: { Accept: 'application/vnd.github+json' },
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) return;
    const releases = await response.json();
    if (!Array.isArray(releases)) return;
    const published = releases.filter(release =>
      !release.draft && !release.prerelease && officialReleaseUrl(release.html_url));
    if (!published.length) return;
    const latest = published[0];
    document.querySelector('[data-version]').textContent = latest.tag_name;
    document.querySelector('#release-link').href = officialReleaseUrl(latest.html_url);
    const list = document.querySelector('#news-list');
    const fragment = document.createDocumentFragment();
    for (const release of published.slice(0, 3)) {
      const date = new Date(release.published_at);
      if (!Number.isFinite(date.getTime())) continue;
      const link = document.createElement('a');
      link.className = 'news-row';
      link.href = officialReleaseUrl(release.html_url);
      const time = document.createElement('time');
      time.dateTime = date.toISOString();
      time.textContent = new Intl.DateTimeFormat('en-US', {
        day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC'
      }).format(date).toUpperCase();
      const heading = document.createElement('h3');
      heading.textContent = release.name || release.tag_name;
      const label = document.createElement('span');
      label.textContent = 'Release notes â†—';
      link.append(time, heading, label);
      fragment.append(link);
    }
    if (fragment.childElementCount) list.replaceChildren(fragment);
  } catch {
    // The published release links remain available if GitHub cannot be reached.
  }
}
refreshReleases();

// Sample turbulent clouds on a coarse lattice, then dither at display scale.
function lightField(canvas) {
  const ctx = canvas.getContext('2d', {alpha:false});
  if (!ctx) return;
  const hero = canvas.parentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pause = document.querySelector('#motion');
  let paused = false;
  pause.addEventListener('click', () => {
    paused = !paused;
    pause.textContent = paused ? 'Play background animation' : 'Pause background animation';
    sync();
  });
  const thresholds = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
  let seed = 873;
  const table = Float32Array.from({length:65536}, () => {
    seed = (Math.imul(seed,1664525)+1013904223) >>> 0;
    return seed/4294967296;
  });
  const mix = (a,b,t) => a+(b-a)*t;
  const smooth = x => x*x*(3-2*x);
  // Unit gradients give the smoke smooth ridges without moving the dot grid.
  const gx = table.map(n => Math.cos(n*2*Math.PI));
  const gy = table.map(n => Math.sin(n*2*Math.PI));
  function dot(i,x,y) {
    return gx[i&65535]*x + gy[i&65535]*y;
  }
  function noise(x,y) {
    const i=Math.floor(x), j=Math.floor(y), p=i+256*j;
    x-=i; y-=j;
    return mix(mix(dot(p,x,y),dot(p+1,x-1,y),smooth(x)),
      mix(dot(p+256,x,y-1),dot(p+257,x-1,y-1),smooth(x)),smooth(y));
  }
  function ridges(x,y) {
    let sum=0, gain=1.62;
    for(let n=0;n<4;n++) {
      sum+=gain*Math.abs(noise(x,y));
      gain*=.32; x*=2.6; y*=2.6;
    }
    return sum;
  }
  let w,h,image,grid,cols,rows,frame,visible=false,time=0,last=0;
  const cell=3, trail=[], rings=[];
  const logo=hero.querySelector('.logo-hit');
  const tree=logo.querySelector('.tree');
  function center() {
    const rect=tree.getBoundingClientRect();
    return {clientX:rect.left+rect.width/2,clientY:rect.top+rect.height/2};
  }
  let waveTime=0;
  logo.addEventListener('click',()=>{
    if(paused) return;
    const origin=position(center());
    rings.length=0;
    for(const delay of [0,140,300]) {
      rings.push({...origin,at:waveTime+delay,power:.85-delay/750});
    }
  });
  let pointer=null;
  function paint() {
    const t=time*.000032;
    while(trail.length && waveTime-trail[0].at>700) trail.shift();
    while(rings.length && waveTime-rings[0].at>1200) rings.shift();
    for(let j=0;j<rows;j++) {
      const y=.5-j*cell/h;
      for(let i=0;i<cols;i++) {
        const x=(i*cell-w*.5)/h;
        let glow=0, ripple=0;
        for(const p of trail) {
          const dx=x-p.x, dy=y-p.y;
          const age=p===pointer ? 0 : (waveTime-p.at)/700;
          glow=Math.max(glow,(1-age)*Math.max(0,1-(dx*dx+dy*dy)/.1225)**2);
        }
        for(const r of rings) {
          const age=(waveTime-r.at)/1200;
          if(age<0) continue;
          const band=(Math.hypot(x-r.x,y-r.y)-age)/.042;
          ripple=Math.max(ripple,r.power*Math.exp(-band*band)*(1-age)**2);
        }
        // Only the inner turbulence travels. Canvas Y is inverted above.
        const u=x/1.6+.41, v=y/1.6+.72;
        const bend=ridges(u-t,v-t)+.035*ripple+.065*glow;
        grid[j*cols+i]=1.05*ridges(u+bend,v+bend)-.14+.32*glow+.31*ripple;
      }
    }
    const data=image.data;
    for(let y=0,k=0;y<h;y++) {
      const row=Math.floor(y/cell)*cols, v=y%cell/cell;
      for(let x=0;x<w;x++,k+=4) {
        const i=row+Math.floor(x/cell), u=x%cell/cell;
        const a=mix(mix(grid[i],grid[i+1],u),mix(grid[i+cols],grid[i+cols+1],u),v);
        const threshold=(thresholds[(y&3)*4+(x&3)]+.5)/16;
        const light=Math.max(0,Math.min(1,(a-threshold)*6+.39));
        const highlight=Math.min(1,Math.max(0,a-.36));
        data[k]=Math.round((23+42*highlight)*light);
        data[k+1]=Math.round(2+(100+86*highlight)*light);
        data[k+2]=Math.round(6+249*light);
        data[k+3]=255;
      }
    }
    ctx.putImageData(image,0,0);
  }
  function tick(now) {
    if(now-last>=32) {
      waveTime+=Math.min(65,now-last);
      time+=Math.min(65,now-last)*(reduced.matches ? .35 : 1); last=now;
      if(pointer) pointer.at=waveTime;
      paint();
    }
    frame=requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if(visible && image && !document.hidden && !paused) frame=requestAnimationFrame(tick);
  }
  function position(e) {
    const rect=hero.getBoundingClientRect();
    return {x:(e.clientX-rect.left-rect.width/2)/rect.height,
      y:.5-(e.clientY-rect.top)/rect.height,at:waveTime};
  }
  hero.addEventListener('pointermove',e=>{
    if(paused || e.pointerType==='touch') return;
    const next=position(e);
    if(pointer && Math.hypot(pointer.x-next.x,pointer.y-next.y)<.025) return;
    pointer=next;
    trail.push(next);
    if(trail.length>12) trail.shift();
  });
  function releasePointer() { pointer=null; }
  hero.addEventListener('pointerleave',releasePointer);
  window.addEventListener('blur',releasePointer);
  hero.addEventListener('pointerdown',e=>{
    if(paused || e.button!==0 || e.target.closest("nav,button")) return;
    rings.push({...position(e),at:waveTime,power:.72});
    if(rings.length>3) rings.shift();
  });
  new ResizeObserver(()=>{
    const pixel=Math.max(hero.clientWidth<700?2:3,Math.sqrt(hero.clientWidth*hero.clientHeight/250000));
    w=canvas.width=Math.ceil(hero.clientWidth/pixel);
    h=canvas.height=Math.ceil(hero.clientHeight/pixel);
    cols=Math.ceil(w/cell)+1; rows=Math.ceil(h/cell)+1;
    grid=new Float32Array(cols*rows);
    image=ctx.createImageData(w,h);
    paint(); sync();
  }).observe(hero);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();}).observe(hero);
  reduced.addEventListener('change',()=>{ pointer=null; trail.length=0; rings.length=0; });
  document.addEventListener('visibilitychange',sync);
}
lightField(document.querySelector('.field'));
