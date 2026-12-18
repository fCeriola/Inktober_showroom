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
function updateBackground() {
  const center = (window.innerHeight + $('header').offsetHeight) / 2
  const active = works.find(work => work.getBoundingClientRect().bottom > center)
  document.body.classList.toggle('dark', view.value === 'showroom' && active?.dataset.border === 'white')
}
view.onchange = () => {
  document.body.className = view.value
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
