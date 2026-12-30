;(() => {
  const bar=document.querySelector('.folio-bar')
  const toggle=bar.querySelector('.menu-switch')
  const disc=bar.querySelector('.vinyl-home')
  const archive=document.querySelector('#archive')
  const nav=bar.querySelector('nav')
  const links=Array.from(nav.querySelectorAll('a'))
  const regions=links.map(link=>document.querySelector(link.hash))
  const reduced=matchMedia('(prefers-reduced-motion:reduce)')
  const expanded=button=>button.getAttribute('aria-expanded')==='true'
  const collapse=()=>{
    toggle.setAttribute('aria-expanded','false')
    toggle.textContent='Меню'
    disc.setAttribute('aria-expanded','false')
    archive.hidden=true
  }
  for (const button of [disc,toggle]) {
    button.addEventListener('click',()=>{
      const open=!expanded(button)
      collapse()
      if(!open)return
      button.setAttribute('aria-expanded','true')
      if(button===toggle)toggle.textContent='Закрыть'
      else archive.hidden=false
    })
  }
  document.addEventListener('keydown',event=>{
    if(event.key!=='Escape'||(!expanded(disc)&&!expanded(toggle)))return
    const active=expanded(disc)?disc:toggle
    collapse()
    active.focus({preventScroll:true})
  })
  for (const type of ['pointerdown','focusin']) {
    document.addEventListener(type,e=>{
      if((expanded(disc)&&!disc.contains(e.target)&&!archive.contains(e.target))||
         (expanded(toggle)&&!toggle.contains(e.target)&&!nav.contains(e.target))) collapse()
    })
  }
  matchMedia('(max-width:980px)').addEventListener('change',collapse)

  let last=scrollY,anchor=last,frame=0,auto=false,timer
  let current=-1
  const release=()=>{auto=false;anchor=last;if(scrollY<=4)bar.classList.remove('is-out')}
  function update(){
    frame=0
    const y=Math.max(0,scrollY)
    const marker=innerHeight*.45
    const active=regions.findIndex(el=>{
      const rect=el.getBoundingClientRect()
      return rect.top<=marker&&rect.bottom>marker
    })
    if(y<=4&&!auto)bar.classList.remove('is-out')
    else if(auto){
      clearTimeout(timer)
      timer=setTimeout(release,160)
    }else if(!expanded(disc)&&!expanded(toggle)){
      if((y>last&&anchor>last)||(y<last&&anchor<last))anchor=last
      if(y>bar.offsetHeight&&y-anchor>12)bar.classList.toggle('is-out',true)
      if(anchor-y>25)bar.classList.toggle('is-out',false)
    }
    last=y
    if(current!==active){
      links[current]?.removeAttribute('aria-current')
      links[active]?.setAttribute('aria-current','location')
      current=active
    }
  }
  function sync(){if(!frame)frame=requestAnimationFrame(update)}
  function go(hash,instant=false,focus=true){
    const el = document.getElementById(hash.slice(1)) || regions[0]
    collapse()
    auto=true
    clearTimeout(timer)
    timer=setTimeout(release,280)
    bar.classList.toggle('is-out',el.id!=='top')
    const near=Math.abs(el.getBoundingClientRect().top)<innerHeight*1.32
    const behavior=near&&!instant&&!reduced.matches?'smooth':'instant'
    el.scrollIntoView({behavior,block:'start'})
    if(focus)el.focus({preventScroll:true})
    sync()
  }
  function follow(hash,instant){
    if(location.hash!==hash)history.pushState(null,'',hash)
    go(hash,instant)
  }
  for(const a of document.querySelectorAll('a[href^="#"]')){
    a.addEventListener('click',event=>{
      if(event.defaultPrevented||event.button||event.ctrlKey||event.shiftKey||event.metaKey||event.altKey)return
      event.preventDefault()
      follow(a.hash,false)
    })
  }
  archive.addEventListener('click',e=>{
    const work=e.target.closest('[data-work]')
    if(!work)return
    const key=work.dataset.work
    const tile=document.querySelector('#graphics').shadowRoot.querySelector('[data-art="'+key+'"]')
    follow('#graphics',true)
    tile.scrollIntoView({behavior:'instant',block:'nearest'})
    tile.click()
  })
  history.scrollRestoration='manual'
  window.addEventListener('popstate',()=>{
    const cinema=document.querySelector('#cinema')
    const art=document.getElementById('graphics').shadowRoot?.querySelector('dialog')
    if(cinema.open)cinema.close()
    if(art?.open)art.close()
    go(location.hash,true)
  })
  addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&e.clientY<=10&&!auto&&bar.classList.contains('is-out')){
      bar.classList.remove('is-out')
      anchor=last
    }
  },{passive:true})
  addEventListener('scroll',sync,{passive:true})
  addEventListener('resize',sync)
  addEventListener('pageshow',sync)
  if(location.hash)go(location.hash,true,false)
  update()
})()
