// Comum às páginas novas. Sem este arquivo a página continua inteira.
const menu = document.querySelector('#menu');
menu?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => menu.hidePopover?.()));
