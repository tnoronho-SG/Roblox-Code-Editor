import { goHome, startPasswordForm } from './passwordForm.js';
import { send } from '../src/cloud/client.js';

let first = false; // ainda não existe nenhum admin

const form = startPasswordForm(async ({ fullName, username, password, again }) => {
  if (first && password.value !== again.value) throw new Error('As duas senhas estão diferentes.');
  const body = { username: username.value, password: password.value };
  const { role } = await (first ? send('POST', 'setup', { ...body, name: fullName.value }) : send('POST', 'login', body));
  goHome(role);
});

try {
  // Quem já entrou neste navegador vai direto.
  const { role } = await send('GET', 'session').catch(error => { if (error.status === 401) return {}; throw error; });
  if (role) goHome(role);
  const { ready } = await send('GET', 'setup');
  const text = (selector, value) => { form.querySelector(selector).textContent = value; };
  if (!ready) {
    first = true;
    text('h1', 'Crie a conta do admin');
    text('#about', 'É a primeira vez que o site abre. O admin cadastra alunos e professores e libera os tutoriais.');
    text('button', 'Criar conta');
    text('#help', 'A senha precisa ter pelo menos 8 caracteres.');
    form.querySelectorAll('#nameField, #againField').forEach(field => { field.hidden = false; field.querySelector('input').required = true; });
    form.password.autocomplete = 'new-password';
    form.fullName.focus();
  }
} catch (error) { form.querySelector('.message').textContent = error.message; }
