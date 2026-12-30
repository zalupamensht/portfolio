;(()=>{
const end=document.querySelector('#contact')
const desk=end.querySelector('.desk'),plate=end.querySelector('.call-plate'),cta=end.querySelector('.tg')
const terminal=end.querySelector('.handset'),surface=end.querySelector('.cord')
const shape={"dark":true,"vh":824,"x":230,"y":292,"angle":8}
const g=surface.getContext('2d')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const compact=matchMedia('(pointer:coarse), (max-width:760px)')
let frame=0,display=0,pace=0,aim=0,view=false,last=0,ratio=1,box
const cubic=(t,a,b,c,d)=>(1-t)**3*a+3*(1-t)**2*t*b+3*(1-t)*t*t*c+t**3*d
function layout(){
 if(!view)return
 const r=end.getBoundingClientRect(),a=desk.getBoundingClientRect(),b=cta.getBoundingClientRect()
 const w=r.width,h=r.height
 ratio=compact.matches?Math.min(1.5,devicePixelRatio):Math.min(2.5,Math.max(devicePixelRatio,1.9))
 const sw=Math.round(w*ratio),sh=Math.round(h*ratio)
 if(surface.width!==sw||surface.height!==sh){surface.width=sw;surface.height=sh}
 box={w,h,k:a.height/shape.vh,cx:a.left+a.width/2-r.left,cy:a.top+a.height/2-r.top,tx:b.left+b.width*.56-r.left,ty:b.top+5-r.top}
 if(view)draw()
}
function thread(x,y,tx,ty,v,k,angle){
 const d=ty-y,u=tx-x,w=k*19.5
 const loop=Math.min(Math.abs(u)*.21,d*.121)*(1-v*.14)
 const m=x+u*(.55+.035*v),n=y+d*(.465-.036*v)
 const points=[]
 function arc(x,y,a,b,c,d,e,f,steps){
  if(points.length===0)points.push([x,y])
  for(let i=1;i<=steps;i++)points.push([cubic(i/steps,x,a,c,e),cubic(i/steps,y,b,d,f)])
 }
 const bend=Math.min(Math.abs(u)*.56,Math.abs(d)*.37)
 const lift=Math.min(2.15*loop,Math.abs(u)*.32)
 arc(x,y,x-Math.sin(angle)*bend,y+Math.cos(angle)*bend,m-lift,n-lift*.23,m,n,95)
 arc(m,n,m+2.55*loop,n+.585*loop,m-.7*loop,n-2.95*loop,m,n,85)
 arc(m,n,m+.56*loop,n+2.36*loop,tx-u*.05,ty-d*.54,tx,ty,95)
 g.lineCap='round';g.lineJoin='round'
 function stroke(lo,hi,offset,width,color){
   g.beginPath()
   for(let i=lo;i<=hi;i++){
     const [a,b]=points[Math.max(0,i-1)], [c,d]=points[Math.min(points.length-1,i+1)]
     const len=Math.max(.001,Math.hypot(c-a,d-b)), nx=(b-d)/len,ny=(c-a)/len
     const shift=offset*w*(.68*nx+.74*ny)
     const px=points[i][0]+shift*nx,py=points[i][1]+shift*ny
     if(i===lo)g.moveTo(px,py);else g.lineTo(px,py)
   }
   g.strokeStyle=color;g.lineWidth=w*width;g.stroke()
 }
 for(const [lo,hi] of [[0,134],[134,points.length-1]]){
    if(lo)stroke(163,197,.15,1.48,'#150c022a')
    stroke(lo,hi,0,1,'#0c0b0b')
    stroke(lo,hi,-.1,.69,'#1e1e1e')
    stroke(lo,hi,-.21,.29,'#3b3a38')
    stroke(lo,hi,-.245,.085,'#65635f')
 }
}
function draw(){
 if(!box)return
 const {w,h,k,cx,cy,tx,ty}=box
 const v=display,angle=(shape.angle-10*v)*Math.PI/180
 const bob=-.04*k*shape.vh*v
 terminal.style.transform='translateY('+bob+'px) rotate('+angle+'rad)'
 const x=cx+k*(shape.x*Math.cos(angle)-shape.y*Math.sin(angle)),y=cy+bob+k*(shape.y*Math.cos(angle)+shape.x*Math.sin(angle))
 g.setTransform(ratio,0,0,ratio,0,0);g.clearRect(0,0,w,h)
 thread(x,y,tx,ty,v,k,angle)

}
function animate(t){
 frame=0
 if(!view)return
 const dt=Math.max(.001,Math.min(.03,(t-last)/1000))
 last=t
 pace+=(215*(aim-display)-25*pace)*dt
 display+=pace*dt
 const done=Math.abs(aim-display)<.0008&&Math.abs(pace)<.013
 if(done||reduced.matches){pace=0;display=aim}
 draw()
 if(!done&&!reduced.matches)frame=requestAnimationFrame(animate)
}
function target(turn){
 aim=reduced.matches?0:turn
 if(!frame&&view){last=performance.now();frame=requestAnimationFrame(animate)}
}
plate.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')target(1)})
plate.addEventListener('pointerleave',()=>target(0))
plate.addEventListener('focusin',()=>target(1))
plate.addEventListener('focusout',()=>target(0))
const nearby=new IntersectionObserver(([entry])=>{view=entry.isIntersecting;if(view){layout();target(0)}else{surface.width=surface.height=1}},{rootMargin:'200px'})
const sizes=new ResizeObserver(()=>layout())
function activate(){

 nearby.observe(end);sizes.observe(end);sizes.observe(desk);sizes.observe(cta);layout()
}
activate()
})()
