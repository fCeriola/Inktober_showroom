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
