const $ = selector => document.querySelector(selector)
const modal = $('dialog')
document.querySelectorAll('.art').forEach(button => {
  button.onclick = () => {
    const key = button.dataset.key
    $('#focusImage').src = button.firstElementChild.src
    $('#title').textContent = button.firstElementChild.alt
    $('a').href = '/originale/' + key
    modal.showModal()
  }
})
$('#close').onclick = () => modal.close()
modal.onclick = event => {
  if (event.target === modal && !modal.matches(':hover')) modal.close()
}
