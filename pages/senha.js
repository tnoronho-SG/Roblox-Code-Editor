import { goHome, startPasswordForm } from './passwordForm.js';
import { send } from '../src/cloud/client.js';

const form = startPasswordForm(async ({ current, password, again }) => {
  if (password.value !== again.value) throw new Error('As duas senhas novas estão diferentes.');
  const { role } = await send('POST', 'password', { current: current.value, password: password.value });
  alert('Senha trocada!');
  goHome(role);
});

send('GET', 'session').then(
  ({ username, role }) => { form.username.value = username; if (role !== 'student') form.querySelector('a').href = 'painel.html'; },
  error => { if (error.status === 401) location.replace('entrar.html'); else form.querySelector('.message').textContent = error.message; },
);
