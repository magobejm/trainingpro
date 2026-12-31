/* eslint-env browser */
const sections = [...document.querySelectorAll('section')];
const nav = document.querySelector('nav');
for (const group of new Set(['Todo', ...sections.map((section) => section.dataset.group)])) {
  const button = document.createElement('button');
  button.textContent = group;
  button.setAttribute('aria-pressed', group === 'Todo' ? 'true' : 'false');
  button.onclick = () => {
    for (const item of nav.children) item.setAttribute('aria-pressed', item === button ? 'true' : 'false');
    for (const section of sections) section.hidden = group !== 'Todo' && section.dataset.group !== group;
  };
  nav.append(button);
}

document.getElementById('share')?.addEventListener('click', () => {
  document.querySelector('dialog')?.showModal();
});
