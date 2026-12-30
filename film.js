;(() => {
  const section = document.querySelector('#film')
  const launch = section.querySelector('.reel-open')
  const preview = launch.querySelector('video')
  const cinema = document.querySelector('#cinema')
  const stage = cinema.querySelector('.reel-stage')
  const video = stage.querySelector('video')
  const close = stage.querySelector('.reel-close')
  const bar = stage.querySelector('.reel-bar')
  const play = bar.querySelector('.reel-play')
  const mute = bar.querySelector('.reel-sound')
  const expand = bar.querySelector('.reel-wide')
  const seek = bar.querySelector('input')
  const clock = bar.querySelector('time')
  const fallback = stage.querySelector('a')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const compact = matchMedia('(pointer:coarse), (max-width:760px)')
  let previewTimer
  function loadSource(el) {
    if (!el.hasAttribute('src')) {
      el.src = compact.matches || navigator.connection?.saveData ? el.dataset.mobile : el.dataset.src
    }
  }
  function release(el) {
    if (!compact.matches || !el.hasAttribute('src')) return
    el.removeAttribute('src')
    el.load()
  }
  let visible = false
  let scrubbing = false
  let resume = false
  let idleTimer
  let frame

  // Keep the poster on screen while the thumbnail grows, or if autoplay is blocked.
  function canPreview() {
    return visible && !document.hidden && !cinema.open && !reduced.matches && !navigator.connection?.saveData
  }
  function startPreview() {
    previewTimer = 0
    if (!canPreview()) return
    loadSource(preview)
    preview.muted = true
    if (!preview.currentTime && !preview.readyState) preview.currentTime = 1.65
    preview.play().catch(() => {
      if (preview.paused) launch.classList.remove('ready')
    })
  }
  function previewMode() {
    clearTimeout(previewTimer)
    previewTimer = 0
    if (!canPreview()) {
      preview.pause()
      launch.classList.remove('ready')
      if (!visible || cinema.open) release(preview)
      return
    }
    // Let a swipe pass through the section without starting a download.
    if (compact.matches) previewTimer = setTimeout(startPreview, 200)
    else startPreview()
  }
  window.addEventListener('scroll', () => {
    if (previewTimer) previewMode()
  }, { passive: true })
  preview.addEventListener('playing', () => {
    if (canPreview()) launch.classList.add('ready')
    else preview.pause()
  })
  preview.addEventListener('error', () => launch.classList.remove('ready'))
  new IntersectionObserver(entries => {
    const active = entries[entries.length - 1].intersectionRatio >= .5
    if (visible === active) return
    visible = active
    previewMode()
  }, { threshold: .5 }).observe(section)
  reduced.addEventListener('change', previewMode)

  launch.addEventListener('pointermove', event => {
    if (reduced.matches || event.pointerType !== 'mouse') return
    const rect = launch.getBoundingClientRect()
    launch.style.setProperty('--dx', (event.clientX - rect.x - rect.width / 2) * .048 + 'px')
    launch.style.setProperty('--dy', (event.clientY - rect.y - rect.height / 2) * .048 + 'px')
  })

  const pad = x => String(Math.floor(x)).padStart(2, '0')
  function render() {
    const duration = video.duration
    const disabled = !Number.isFinite(duration) || duration <= 0
    if (seek.disabled !== disabled) seek.disabled = disabled
    if (!seek.disabled && Number(seek.max) !== duration) seek.max = duration
    const t = scrubbing ? Number(seek.value) : video.currentTime
    if (!scrubbing) seek.value = t
    seek.style.setProperty('--pos', (seek.disabled ? 0 : t * 100 / duration) + '%')
    const text = pad(t / 60) + ':' + pad(t % 60)
    if (seek.getAttribute('aria-valuetext') !== text) {
      seek.setAttribute('aria-valuetext', text)
      clock.textContent = text
    }
  }
  let lastDraw = 0
  function tick(now) {
    if (!now || !compact.matches || now-lastDraw >= 32) {
      render()
      lastDraw = now || performance.now()
    }
    if (cinema.open && !video.paused && !cinema.classList.contains('idle')) {
      frame = requestAnimationFrame(tick)
    }
  }
  function wake() {
    clearTimeout(idleTimer)
    cancelAnimationFrame(frame)
    cinema.classList.remove('idle')
    if (!cinema.open) return
    tick()
    if (video.paused || scrubbing) return
    idleTimer = setTimeout(() => {
      if (stage.querySelector('button:focus-visible,input:focus-visible,a:focus-visible')) return
      if (matchMedia('(hover: hover)').matches && (bar.matches(':hover') || close.matches(':hover'))) return
      cinema.classList.add('idle')
    }, 2000)
  }
  function label(control, switched, title) {
    control.classList.toggle('switched', switched)
    control.setAttribute('aria-label', title)
    control.title = title
  }
  function syncPlay() {
    label(play, video.paused, video.paused ? 'Воспроизвести' : 'Пауза')
    if (video.paused) stage.removeAttribute('aria-busy')
    wake()
  }
  function syncMute() {
    label(mute, video.muted, video.muted ? 'Включить звук' : 'Выключить звук')
  }
  function run() {
    if (!cinema.open || document.hidden) return
    loadSource(video)
    if (video.error) {
      fallback.hidden = true
      video.load()
    }
    video.play().catch(() => {
      if (video.error) fallback.hidden = false
      syncPlay()
    })
  }
  function toggle() {
    if (video.paused) run()
    else video.pause()
  }
  function stop() {
    scrubbing = resume = false
    video.pause()
    syncPlay()
  }
  video.addEventListener('play', syncPlay)
  video.addEventListener('pause', syncPlay)
  video.addEventListener('waiting', () => {
    if (!video.paused) stage.setAttribute('aria-busy', 'true')
  })
  video.addEventListener('playing', () => {
    stage.removeAttribute('aria-busy')
    if (!cinema.open || document.hidden) stop()
  })
  video.addEventListener('volumechange', syncMute)
  video.addEventListener('durationchange', render)
  video.addEventListener('seeked', render)
  video.addEventListener('error', () => {
    stop()
    fallback.hidden = false
  })
  video.addEventListener('click', toggle)
  play.addEventListener('click', toggle)
  mute.addEventListener('click', () => {
    video.muted = !video.muted
    syncMute()
    wake()
  })

  // Both picture and sound follow the same native media clock, including on loop.
  launch.addEventListener('click', () => {
    if (launch.tabIndex < 0) {
      document.querySelector('#project-notes .trailer').click()
      return
    }
    cinema.showModal()
    previewMode()
    video.muted = false
    syncMute()
    if (video.currentTime) video.currentTime = 0
    render()
    run()
  })
  close.addEventListener('click', () => cinema.close())
  cinema.addEventListener('close', () => {
    if (cinema.open) return
    stop()
    release(video)
    if (document.fullscreenElement === stage) document.exitFullscreen().catch(() => {})
    launch.focus({ preventScroll: true })
    previewMode()
  })
  expand.hidden = !(document.fullscreenEnabled && stage.requestFullscreen) && !video.webkitEnterFullscreen
  expand.addEventListener('click', async () => {
    try {
      if (document.fullscreenElement === stage) await document.exitFullscreen()
      else if (document.fullscreenEnabled && stage.requestFullscreen) await stage.requestFullscreen()
      else video.webkitEnterFullscreen()
    } catch {
      // Some embedded browsers expose fullscreen but deny the request.
      expand.hidden = true
      play.focus({ preventScroll: true })
    }
    wake()
  })
  document.addEventListener('fullscreenchange', () => {
    const full = document.fullscreenElement === stage
    label(expand, full, full ? 'Свернуть' : 'На весь экран')
  })

  function skip(t) {
    if (seek.disabled) return
    video.currentTime = Math.max(0, Math.min(t, video.duration - .017))
    render()
    wake()
  }
  seek.addEventListener('input', () => {
    if (!scrubbing) {
      scrubbing = true
      resume = !video.paused
      video.pause()
    }
    skip(Number(seek.value))
  })
  function finishSeek() {
    if (!scrubbing) return
    scrubbing = false
    if (resume) run()
    resume = false
    render()
  }
  for (const event of ['change', 'pointerup', 'pointercancel', 'blur']) seek.addEventListener(event, finishSeek)
  cinema.addEventListener('keydown', event => {
    wake()
    if (event.ctrlKey || event.altKey || event.metaKey || event.defaultPrevented) return
    switch (event.code) {
      case 'Space':
        if (event.target.closest('button')) return
        if (!event.repeat) toggle()
        break
      case 'KeyM': if (!event.repeat) mute.click(); break
      case 'KeyF': if (!event.repeat && !expand.hidden) expand.click(); break
      case 'ArrowLeft': skip(video.currentTime - 5); break
      case 'ArrowRight': skip(video.currentTime + 5); break
      case 'Home': skip(0); break
      case 'End': skip(video.duration); break
      default: return
    }
    event.preventDefault()
  })
  for (const event of ['pointermove', 'pointerdown', 'focusin']) cinema.addEventListener(event, wake)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && cinema.open) stop()
    previewMode()
  })
  window.addEventListener('pagehide', () => {
    clearTimeout(previewTimer)
    previewTimer = 0
    preview.pause()
    stop()
  })
  window.addEventListener('pageshow', previewMode)
})()
