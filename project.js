;(()=>{
const one=s=>document.querySelector(s),dlg=one('#cinema'),reduce=matchMedia('(prefers-reduced-motion:reduce)')
const notes=one('#project-notes'),film=one('#film')
const compact=matchMedia('(pointer:coarse), (max-width:760px)')
function isFirst(){
 const r=notes.getBoundingClientRect()
 return r.bottom>innerHeight*.5&&r.top<innerHeight*.5
}
const ring=one('.ring'),tiles=Array.from(ring.children),count=tiles.length
const pi=Math.PI*2/count
let phase=0,spinOn=!reduce.matches,moving=null,anim=0,last=0,width=0,inView=false,grab=null
let faded=false,scrolling=false,scrollTimer
function drawRing(){
 const R=.454*width,Y=.233*width,k=.276
 if(!width)return
 tiles.forEach((card,i)=>{
  const t=(i-phase)*pi,s=Math.sin(t),c=Math.cos(t),flip=c<k?-1:1
  // Project the tangent and vertical at the centre of each square cover.
  const d=1/(1-k*c), x=R*s*d, y=Y*(c-k)*d
  const a=Math.abs(c-k)*d*d, b=-Y/R*s*flip*(1-k*k)*d*d
  card.style.transform='matrix('+[a,b,0,d,x,y].join(',')+')'
  // Keep the near covers in front without rebuilding the stack at every tick.
  const layer=String(Math.round((c+1)*16))
  if(card.style.zIndex!==layer)card.style.zIndex=layer
  if(!compact.matches)card.style.filter='brightness('+Math.min(1,.94+.15*c).toFixed(2)+')'
 })
}
function update(now){
 anim=0
 if(dlg.open||document.hidden||!inView||faded)return
 // Reserve full frame rate for a drag or a deliberate turn.
 if(compact.matches&&!moving&&!grab&&spinOn){
   if(scrolling)return
   if(last&&now-last<32){anim=requestAnimationFrame(update);return}
 }
 const dt=last?Math.min(now-last,80):0
 last=now
 if(moving){
   const t=Math.max(0,Math.min(1,(now-moving.time)/moving.duration))
   phase=moving.from+(moving.to-moving.from)*(1-Math.pow(1-t,3))
   if(t>=1)moving=null
 }else if(spinOn&&!grab)phase+=dt/1850
 drawRing()
 if(moving||(spinOn&&!grab))anim=requestAnimationFrame(update)
}
function wakeRing(){
 if(anim)cancelAnimationFrame(anim)
 last=0;anim=requestAnimationFrame(update)
}
new ResizeObserver(([entry])=>{width=entry.contentRect.width;drawRing()}).observe(ring)
new IntersectionObserver(entries=>{
 inView=entries[entries.length-1].isIntersecting
 ring.classList.toggle('in-view',inView)
 wakeRing()
}).observe(ring)
compact.addEventListener('change',()=>{
 tiles.forEach(card=>card.style.filter='')
 wakeRing()
})
document.addEventListener('visibilitychange',wakeRing)
dlg.addEventListener('close',wakeRing)
ring.addEventListener('focus',()=>{if(ring.matches(':focus-visible'))autoplay(false)})
function autoplay(state){
 spinOn=state
 ring.setAttribute('aria-label',state?'Приостановить вращение обложек':'Продолжить вращение обложек')
 wakeRing()
}
autoplay(spinOn)
reduce.addEventListener('change',()=>autoplay(!reduce.matches))
function turn(to){
 autoplay(false)
 const duration=reduce.matches?0:Math.min(1150,400+Math.abs(to-phase)*100)
 if(!duration){moving=null;phase=to;drawRing();return}
 moving={to,from:phase,time:performance.now(),duration};wakeRing()
}
function step(n){turn(Math.round(moving?moving.to:phase)+n)}
function toggleRing(){moving=null;autoplay(!spinOn)}
ring.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();if(!e.repeat)toggleRing()}}
document.addEventListener('keydown',e=>{
 if(dlg.open||!inView||e.defaultPrevented||!isFirst()||e.altKey||e.ctrlKey||e.metaKey)return
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1)}
})
ring.onpointerdown=e=>{
 if(grab||e.button!==0)return
 moving=null
 grab={id:e.pointerId,x:e.clientX,phase,dir:Math.cos((tiles.indexOf(e.target)-phase)*pi)>.276?1:-1,card:tiles.indexOf(e.target),v:0,t:e.timeStamp}
 ring.setPointerCapture(e.pointerId)
 ring.classList.add('is-dragging')
}
ring.onpointermove=e=>{
 if(!grab||e.pointerId!==grab.id)return
 const to=grab.phase-grab.dir*(e.clientX-grab.x)/(width*.12)
 const dt=e.timeStamp-grab.t
 if(dt>0)grab.v=.58*grab.v+.42*(to-phase)/dt
 grab.t=e.timeStamp;phase=to
 if(!anim)anim=requestAnimationFrame(update)
}
ring.onpointercancel=e=>{
 if(!grab||e.pointerId!==grab.id)return
 grab=null;ring.classList.remove('is-dragging');wakeRing()
}
ring.onlostpointercapture=e=>{
 if(!grab||e.pointerId!==grab.id)return
 const g=grab;grab=null
 ring.classList.remove('is-dragging')
 if(Math.abs(phase-g.phase)<.035&&(g.card<0||Math.abs((phase-g.card)/count-Math.round((phase-g.card)/count))<.5/count)){toggleRing()}else if(Math.abs(phase-g.phase)<.035&&g.card>=0){
  turn(g.card+count*Math.round((phase-g.card)/count))
 }else{
  const v=e.timeStamp-g.t<100?g.v:0
  turn(Math.round(phase+Math.min(4,Math.max(-4,v*210))))
 }
}

// Match the poster rectangle in the project to the player on the next screen.
function setupTransition() {
  const holder = notes.querySelector('.ring-holder')
  const thumb = notes.querySelector('.trailer')
  const launch = film.querySelector('button')
  const triangle = launch.querySelector('.still svg')
  const sound = launch.querySelector('.reel-disc')
  let raf = 0, previous = -1, geometry
  function ease(a,b,x) {
    const t = Math.min(1,Math.max(0,(x-a)/(b-a)))
    return t*t*(3-2*t)
  }
  // Only measure on layout changes. The two endpoints are in document space.
  function measure() {
    const area = notes.getBoundingClientRect()
    const rect = thumb.getBoundingClientRect()
    const height = film.clientHeight
    geometry = {
      bottom: area.bottom+scrollY, distance: Math.min(area.height,height),
      dx: rect.left+rect.width/2-film.clientWidth/2,
      dy: rect.top+rect.height/2-area.bottom-height/2,
      from: rect.width, to: launch.offsetWidth
    }
  }
  function update() {
    raf = 0
    if(!geometry)measure()
    const {bottom,distance,dx,dy,from,to} = geometry
    const t = Math.min(1,Math.max(0,1-(bottom-scrollY)/distance))
    if (previous === t) return
    previous = t
    const plain = reduce.matches
    const progress = plain ? 1 : ease(0,.99,t)
    const size = from+(to-from)*progress
    const x = dx*(1-progress), y = (dy+distance*t)*(1-progress)
    launch.style.transform = 'translate(-50%,-50%) translate3d('+x+'px,'+y+'px,0) scale('+size/to+')'
    triangle.style.opacity = plain?0:1-ease(.08,.39,t)
    if(t<.39)triangle.style.transform = 'scale('+(from*.18+15*progress)/(size*.18)+')'
    sound.style.opacity = plain?1:ease(.54,.88,t)
    launch.style.visibility = plain || t>0 ? 'visible' : 'hidden'
    const tab = plain || t>=.48 ? 0 : -1
    if(launch.tabIndex!==tab)launch.tabIndex=tab
    const inactive = !plain && t>=.48
    if(notes.inert!==inactive)notes.inert=inactive
    thumb.style.opacity = plain || t===0 ? '1':'0'
    holder.style.opacity = plain ? '1' : String(1-ease(.025,.445,t))
    holder.style.pointerEvents = !plain && t>.15 ? 'none':''
    if(faded!==(!plain&&t>=.445)){
      faded=!plain&&t>=.445
      wakeRing()
    }
  }
  function request() { if (!raf) raf=requestAnimationFrame(update) }
  function reset() { geometry=null;previous=-1;request() }
  addEventListener('scroll',()=>{
    if(compact.matches&&inView&&spinOn&&!grab){
      scrolling=true
      clearTimeout(scrollTimer)
      scrollTimer=setTimeout(()=>{scrolling=false;wakeRing()},100)
    }
    request()
  },{passive:true})
  addEventListener('resize',reset)
  const sizes=new ResizeObserver(reset)
  for(const el of [holder,notes,film,thumb,launch])sizes.observe(el)
  reduce.addEventListener('change',reset)
  document.fonts.ready.then(reset)
  thumb.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&!e.shiftKey&&!e.altKey&&!e.metaKey&&!e.ctrlKey) {
      e.preventDefault()
      film.scrollIntoView({block:'start',behavior:'instant'})
      update()
      launch.focus({preventScroll:true})
    }
  })
  launch.addEventListener('keydown',e=>{
    if(e.key==='Tab'&&e.shiftKey){
      e.preventDefault()
      notes.scrollIntoView({block:'end',behavior:'instant'})
      update()
      thumb.focus({preventScroll:true})
    }
  })
  update()
}
setupTransition()
})()


;(()=>{
 const disc=document.querySelector('.vinyl-pointer')
 const modal=document.getElementById('cinema')
 const allowed=matchMedia('(any-hover:hover) and (any-pointer:fine) and (forced-colors:none)')
 const targets='#project-notes .inline-site, #project-notes .trailer, #film .reel-open'
 let current=null, point=null, refreshID=0
 function switchTarget(next){
   if(current===next)return
   current?.classList.remove('vinyl-hot')
   current=next
   disc.hidden=!next
   disc.classList.remove('pressing')
   if(!next)return
   disc.classList.toggle('on-text',next.matches('.inline-site'))
   next.classList.add('vinyl-hot')
 }
 function position(hit){
   const next=point && allowed.matches && !modal.open && !document.hidden && !hit?.closest?.('.reel-disc')
     ? hit?.closest?.(targets) : null
   switchTarget(next||null)
   if(current)disc.style.transform='translate3d('+point.x+'px,'+point.y+'px,0)'
 }
 function leave(){point=null;switchTarget(null)}
 function restore(){
   if(!point||refreshID)return
   refreshID=requestAnimationFrame(()=>{
     refreshID=0
     if(point)position(document.elementFromPoint(point.x,point.y))
   })
 }
 function follow(event){
   if(event.pointerType!=='mouse'){leave();return}
   point={x:event.clientX,y:event.clientY}
   position(event.target)
 }
 document.addEventListener('pointerover',follow,true)
 document.addEventListener('pointermove',follow,true)
 document.addEventListener('pointerout',e=>{
   if(!e.relatedTarget)leave()
   else if(current&&!current.contains(e.relatedTarget))switchTarget(null)
 },true)
 document.addEventListener('pointerdown',e=>{
   follow(e)
   if(current&&e.button===0)disc.classList.add('pressing')
 },true)
 document.addEventListener('pointerup',()=>disc.classList.remove('pressing'),true)
 document.addEventListener('pointercancel',leave,true)
 window.addEventListener('blur',leave)
 window.addEventListener('pagehide',leave)
 document.addEventListener('visibilitychange',leave)
 window.addEventListener('scroll',restore,{passive:true})
 window.addEventListener('resize',restore)
 allowed.addEventListener('change',restore)
 new MutationObserver(()=>{if(modal.open)switchTarget(null);else restore()})
   .observe(modal,{attributes:true,attributeFilter:['open']})
})()
