;(() => {
  const host = document.getElementById('graphics')
  if (!host.shadowRoot) {
    const template = host.querySelector('template')
    host.attachShadow({ mode: 'open' }).append(template.content)
    template.remove()
  }
  const root = host.shadowRoot
  const get = selector => root.querySelector(selector)
  const pieces = Array.from(root.querySelectorAll('.piece'))
  const dialog = get('dialog')
  const choices = get('#choices')
  const art = get('#art')
  const close = get('#close')
  const tile = get('.piano')
  const clip = tile.querySelector('video')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const hover = matchMedia('(any-hover: hover) and (any-pointer: fine)')
  const compact = matchMedia('(pointer:coarse), (max-width:760px)')
  const mobileSrc = el => compact.matches && el.dataset.mobile
  const media = {
    poster: ['Наталья Бондарчук', 'Постер для статьи на сайте «Проявление»'],
    album: ['Obsession', 'Музыкальная обложка'],
    statue: ['Статуя', 'Эксперимент в TouchDesigner'],
    sea: ['Море', 'Коллаж'],
    wave: ['Волна', 'Подарочный сертификат'],
    keys: ['Piano', 'Видео в TouchDesigner']
  }
  const versions = [
    { label: '中文', language: 'Китайский' },
    { label: 'Русский', language: 'Русский', src: 'assets/bondarchuk-ru.webp' },
    { label: 'English', language: 'Английский', src: 'assets/bondarchuk-en.webp' },
    { label: 'Русский', language: 'Русский', src: 'assets/poster-ru.mp4', poster: 1 },
    { label: '中文', language: 'Китайский', src: 'assets/poster-cn.mp4', poster: 0 }
  ]
  const thumbnail = piece => piece.querySelector('.front,.folded,.jacket,.sea-print,.ticket,.frame')
  const source = el => el.getAttribute('src')
  const url = piece => {
    const image=thumbnail(piece).querySelector('img')
    return mobileSrc(image) || image.dataset.full || source(image)
  }
  get('.ru').src = 'assets/thumbs/bondarchuk-ru.webp'
  get('.label img').src = source(get('.jacket img'))
  choices.setAttribute('role', 'group')
  choices.setAttribute('aria-label', 'Варианты работы и воспроизведение')

  let selected = 0
  let opener = null
  let previewInView = false
  let hovering = false
  let watching = false
  let resumeFilm = null

  // Only preview when visible and a mouse or keyboard actually requests it.
  function preview() {
    const active = !dialog.open && !document.hidden && previewInView &&
      !reduce.matches && !navigator.connection?.saveData &&
      (tile.matches(':focus-visible') || (hover.matches && hovering))
    if (watching === active) return
    watching = active
    if (!active) {
      tile.classList.remove('playing')
      clip.pause()
      return
    }
    clip.muted = true
    if (clip.currentTime < .1) clip.currentTime = 5
    clip.play().catch(() => {
      if (clip.paused) tile.classList.remove('playing')
    })
  }
  clip.onplaying = () => { if (watching) tile.classList.add('playing') }
  clip.onerror = () => tile.classList.remove('playing')
  tile.onpointerenter = event => { hovering = event.pointerType !== 'touch'; preview() }
  tile.onpointerleave = tile.onpointercancel = () => { hovering = false; preview() }
  tile.onfocus = preview
  tile.onblur = () => queueMicrotask(preview)
  new IntersectionObserver(([entry]) => {
    previewInView = entry.isIntersecting
    preview()
  }).observe(tile)
  reduce.addEventListener('change', preview)
  hover.addEventListener('change', preview)

  function clearArt() {
    resumeFilm = null
    const video = art.querySelector('video')
    if (video) {
      video.onpause = video.onplay = video.onerror = null
      video.pause()
      video.removeAttribute('src')
      video.load()
    }
    art.replaceChildren()
  }

  function showFailure(el, retry) {
    if (el.parentNode !== art) return
    const notice = document.createElement('div')
    notice.className = 'load-error'
    notice.setAttribute('role', 'status')
    const again = document.createElement('button')
    again.type = 'button'
    again.textContent = 'Повторить'
    again.onclick = () => {
      close.focus({ preventScroll: true })
      retry()
    }
    notice.append('Не удалось загрузить работу.', again)
    art.replaceChildren(notice)
  }

  // Start playback inside the tap event. A denied autoplay still leaves a usable button.
  function movie(src, poster, control, label, position) {
    const video = document.createElement('video')
    video.muted = video.loop = video.playsInline = true
    video.setAttribute('aria-label', label)
    video.poster = poster
    const sync = () => {
      if (video.parentNode !== art) return
      const pause = !video.paused
      const action = pause ? 'Пауза' : 'Смотреть'
      control.setAttribute('aria-label', action + ' · ' + label)
      control.textContent = control.classList.contains('toggle')
        ? action
        : (pause ? 'Ⅱ ' : '▶ ') + control.dataset.label
    }
    function play() { video.play().catch(sync) }
    const start = () => {
      art.replaceChildren(video)
      video.src = src
      if (position) video.currentTime = position
      play()
      sync()
    }
    video.onplay = video.onpause = sync
    video.onerror = () => {
      if (video.parentNode !== art) return
      control.textContent = 'Повторить'
      control.setAttribute('aria-label', 'Повторить · ' + label)
      showFailure(video, start)
    }
    control.onclick = () => {
      if (video.parentNode !== art) start()
      else if (video.paused) play()
      else video.pause()
    }
    start()
  }

  function selectVersion(index, fade = true) {
    clearArt()
    const piece = pieces[selected]
    const key = piece.dataset.art
    const version = versions[index]
    const control = choices.children[index]
    if (key === 'poster') {
      Array.from(choices.children).forEach((button, i) => {
        const v = versions[i]
        button.textContent = (v.poster === undefined ? '' : '▶ ') + v.label
        button.setAttribute('aria-label', (v.poster === undefined ? 'Постер · ' : 'Анимация · ') + v.language)
        button.setAttribute('aria-pressed', String(index === i))
        button.onclick = () => selectVersion(i)
      })
    }
    if (key === 'keys') {
      movie(mobileSrc(clip) || source(clip), url(piece), control, 'Piano', tile.classList.contains('playing') ? clip.currentTime : 0)
    } else if (key === 'poster' && version.poster !== undefined) {
      movie(version.src, versions[version.poster].src || url(piece), control, 'Анимация · ' + version.language)
    } else {
      const image = new Image()
      image.decoding = 'async'
      image.alt = key === 'poster' ? media.poster[0] + ' · ' + version.language : thumbnail(piece).querySelector('img').alt
      if (key === 'sea') image.className = 'sea'
      image.onerror = () => showFailure(image, () => selectVersion(index))
      art.replaceChildren(image)
      image.src = key === 'poster' && version.src ? version.src : url(piece)
    }
    if (fade && !reduce.matches) {
      art.firstElementChild.animate([{ opacity: .6 }, { opacity: 1 }], { duration: 200 })
    }
  }

  function show(index) {
    const first = !dialog.open
    selected = (index + pieces.length) % pieces.length
    const piece = pieces[selected]
    const key = piece.dataset.art
    const from = first ? thumbnail(piece).getBoundingClientRect() : null
    get('#name').textContent = media[key][0]
    get('#medium').textContent = media[key][1]
    get('#count').textContent = [selected + 1, pieces.length].map(n => String(n).padStart(2, '0')).join(' / ')
    if (choices.contains(root.activeElement) || art.contains(root.activeElement)) {
      close.focus({ preventScroll: true })
    }
    choices.replaceChildren()
    const count = key === 'poster' ? versions.length : key === 'keys' ? 1 : 0
    for (let i = 0; i < count; i++) {
      const button = document.createElement('button')
      button.type = 'button'
      button.dataset.label = versions[i].label
      if (key === 'keys') button.className = 'toggle'
      choices.append(button)
    }
    if (first) {
      opener = piece
      dialog.showModal()
      document.documentElement.classList.add('showing-work')
    }
    selectVersion(0, !first)
    preview()
    if (!first || reduce.matches) return
    const item = art.firstElementChild
    const to = item.getBoundingClientRect()
    const dx = from.x + from.width / 2 - to.x - to.width / 2
    const dy = from.y + from.height / 2 - to.y - to.height / 2
    const scale = Math.max(from.width / to.width, from.height / to.height)
    if (Number.isFinite(scale)) {
      item.animate([{ transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + scale + ')' }, { transform: 'none' }],
        { duration: 425, easing: 'cubic-bezier(.2,.8,.2,1)' })
    }
    dialog.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 185 })
  }

  pieces.forEach((piece, i) => { piece.onclick = () => show(i) })
  close.onclick = () => dialog.close()
  art.onclick = event => { if (!event.target.closest('.load-error')) dialog.close() }
  dialog.onclose = () => {
    if (dialog.open) return
    clearArt()
    choices.replaceChildren()
    document.documentElement.classList.remove('showing-work')
    opener?.focus({ preventScroll: true })
    opener = null
    hovering = hover.matches && tile.matches(':hover')
    preview()
  }
  get('#previous').onclick = () => show(selected - 1)
  get('#next').onclick = () => show(selected + 1)
  dialog.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault()
      show(selected + (event.key === 'ArrowRight' ? 1 : -1))
    }
  })
  let firstTouch
  art.addEventListener('touchstart', event => {
    firstTouch = event.touches.length === 1 ? event.touches[0] : null
  }, { passive: true })
  art.ontouchcancel = () => { firstTouch = null }
  art.addEventListener('touchend', event => {
    if (!firstTouch || event.touches.length) return
    const touch = event.changedTouches[0]
    const dx = touch.clientX - firstTouch.clientX
    const dy = touch.clientY - firstTouch.clientY
    firstTouch = null
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.25) {
      if (event.cancelable) event.preventDefault()
      show(selected + (dx < 0 ? 1 : -1))
    }
  }, { passive: false })

  document.addEventListener('visibilitychange', () => {
    preview()
    const video = art.querySelector('video')
    if (document.hidden && video && !video.paused) {
      resumeFilm = video
      video.pause()
    } else if (!document.hidden && dialog.open && video && resumeFilm === video) {
      resumeFilm = null
      video.play().catch(() => {})
    }
  })
})()
