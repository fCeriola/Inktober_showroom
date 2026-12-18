const $ = selector => document.querySelector(selector)
const modal = $('dialog')
document.querySelectorAll('.art').forEach(button => {
  button.onclick = () => {
    const original = button.dataset.original || '/originale/' + button.dataset.key
    $('#focusImage').src = button.firstElementChild.src
    $('#title').textContent = button.firstElementChild.alt
    $('a').href = original
    modal.showModal()
  }
})
$('#close').onclick = () => modal.close()
modal.onclick = event => {
  if (event.target === modal && !modal.matches(':hover')) modal.close()
}

const view = $('select')
const works = [...document.querySelectorAll('.art')]
const stepHeight = () => works[0].getBoundingClientRect().height
function updateBackground() {
  if (!works.length || view.value !== 'showroom') return
  const position = Math.max(0, Math.min(works.length - 1, scrollY / stepHeight()))
  const index = Math.floor(position)
  const start = works[index].dataset.border === 'white' ? 0 : 255
  const next = works[index + 1]?.dataset.border
  const end = next ? (next === 'white' ? 0 : 255) : start
  const shade = Math.round(start + (end - start) * (position - index))
  document.body.style.setProperty('--paper', [shade, shade, shade].join(' '))
  // Keep the lettering legible even at the midpoint.
  document.body.classList.toggle('dark', shade < 118)
}
view.onchange = () => {
  document.body.className = view.value
  if (view.value === "showroom") view.blur()
  window.scrollTo(0, 0)
  updateBackground()
}
window.addEventListener('scroll', updateBackground, { passive: true })
window.addEventListener('resize', updateBackground)
window.addEventListener('pageshow', updateBackground)
updateBackground()

// Detect the frame from the same thumbnail on Pages and Flask.
const sample = document.createElement('canvas').getContext('2d', {willReadFrequently:true})
works.forEach(work => {
  const image = work.querySelector('img')
  function detectBorder() {
    if (!image.naturalWidth) return
    sample.drawImage(image, 0, 0, image.naturalWidth / 40, image.naturalHeight / 40, 0, 0, 1, 1)
    work.dataset.border = sample.getImageData(0, 0, 1, 1).data[0] >= 128 ? 'white' : 'black'
    updateBackground()
  }
  if (image.complete) detectBorder()
  else image.addEventListener('load', detectBorder, {once:true})
})

// One work per gesture. Keep native scrolling in the archive and dialog.
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
// Phones and tablets keep native momentum, including in landscape.
const mobileInput = matchMedia('(pointer: coarse), (hover: none)')
const showroomActive = () => works.length && view.value === 'showroom' && !modal.open
const magneticScroll = () => !mobileInput.matches && showroomActive()
mobileInput.addEventListener('change', resetGesture)
const nearest = () => Math.round(scrollY / stepHeight())
let origin = null, distance = 0, idleTimer, lockedUntil = 0, touchY = null

function alignWork(index, animate = true) {
  const target = Math.max(0, Math.min(works.length - 1, index))
  window.scrollTo({
    top: target * stepHeight(),
    behavior: animate && !reducedMotion.matches ? 'smooth' : 'instant'
  })
}

function resetGesture() {
  clearTimeout(idleTimer)
  origin = null
  distance = 0
  touchY = null
  lockedUntil = 0
}

function releaseGesture() {
  if (origin !== null && magneticScroll()) alignWork(origin)
  resetGesture()
}

// Reveal the neighbouring image early, including on narrow screens where
// the artwork is vertically centred with extra space above and below.
function pull(delta, threshold) {
  if (origin === null) origin = nearest()
  distance += delta
  if (Math.abs(distance) >= threshold) {
    alignWork(origin + Math.sign(distance))
    origin = null
    distance = 0
    lockedUntil = performance.now() + 380
    return
  }
  if (!reducedMotion.matches) {
    const direction = Math.sign(distance)
    const neighbour = works[origin + direction]
    const height = stepHeight()
    const progress = Math.abs(distance) / threshold
    let offset = 0
    if (neighbour) {
      const image = neighbour.firstElementChild
      const gap = direction > 0 ? image.offsetTop : height - image.offsetTop - image.offsetHeight
      // Ease through the margin, then follow the gesture up to the snap point.
      const lead = Math.min(height * .32, gap + height * .07)
      offset = lead * (1 - (1 - progress) ** 5) + (height * .46 - lead) * progress
    }
    window.scrollTo(0, origin * height + direction * offset)
  }
}

window.addEventListener('wheel', event => {
  if (!magneticScroll() || event.ctrlKey || !event.deltaY ||
      Math.abs(event.deltaX) > Math.abs(event.deltaY)) return
  event.preventDefault()
  clearTimeout(idleTimer)
  const now = performance.now()
  if (now < lockedUntil) {
    lockedUntil = Math.max(lockedUntil, now + 140)
    return
  }
  const unit = [1, 32, stepHeight()][event.deltaMode] || 1
  pull(event.deltaY * unit, Math.min(220, stepHeight() * .30))
  idleTimer = setTimeout(() => {
    if (origin !== null) releaseGesture()
  }, 240)
}, {passive:false})

window.addEventListener('touchstart', event => {
  if (mobileInput.matches) return
  if (!magneticScroll() || event.touches.length !== 1) return releaseGesture()
  if (performance.now() >= lockedUntil) touchY = event.touches[0].clientY
}, {passive:true})
window.addEventListener('touchmove', event => {
  if (!magneticScroll() || event.touches.length !== 1 || !event.cancelable) return
  event.preventDefault()
  if (touchY === null) return
  const y = event.touches[0].clientY
  pull(touchY - y, Math.min(160, stepHeight() * .23))
  touchY = origin === null ? null : y
}, {passive:false})
for (const type of ['touchend','touchcancel']) {
  window.addEventListener(type, () => {
    if (origin !== null) releaseGesture()
    touchY = null
  })
}

window.addEventListener('keydown', event => {
  if (!showroomActive() || event.target === view || event.metaKey ||
      event.ctrlKey || event.altKey) return
  const direction = {ArrowDown:1, ArrowUp:-1, PageDown:1, PageUp:-1, ' ':event.shiftKey ? -1 : 1}[event.key]
  if (!direction || (event.key === " " && event.target !== document.body)) return
  event.preventDefault()
  if (!event.repeat) {
    resetGesture()
    const target = Math.max(0, Math.min(works.length - 1, nearest() + direction))
    if (works.includes(event.target)) works[target].focus({preventScroll:true})
    alignWork(target)
  }
})
view.addEventListener('change', resetGesture)
for (const type of ['pageshow','resize']) {
  window.addEventListener(type, () => {
    resetGesture()
    if (magneticScroll()) alignWork(nearest(), false)
  })
}
window.addEventListener('scrollend', () => {
  if (magneticScroll() && origin === null && Math.abs(scrollY - nearest() * stepHeight()) > 1)
    alignWork(nearest())
})
