// O que as telas de senha têm em comum: mostrar a senha, avisar o erro e não enviar duas vezes.
export function startPasswordForm(submit) {
  const form = document.querySelector('form');
  const message = form.querySelector('.message');
  const button = form.querySelector('button');
  const passwords = [...form.querySelectorAll('input[type=password]')];
  form.querySelector('#show').onchange = event => passwords.forEach(input => { input.type = event.target.checked ? 'text' : 'password'; });
  form.addEventListener('submit', async event => {
    event.preventDefault();
    message.textContent = '';
    button.disabled = true;
    try { await submit(form); } catch (error) { message.textContent = error.message; button.disabled = false; }
  });
  return form;
}

// Aluno vai para o editor; professor e admin, para o painel.
export const goHome = role => location.replace(role === 'student' ? '../' : 'painel.html');
