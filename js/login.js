import { getClient } from './supabaseClient.js';
import { setupTheme } from './utils.js';
setupTheme();
const $ = id => document.getElementById(id);
let signup = false, client;
const adminMode = new URLSearchParams(location.search).get('admin') === '1';
const destination = adminMode ? 'admin.html' : 'index.html';
if (adminMode) { $('authTitle').textContent = 'Admin login.'; $('authMode').hidden = true; $('adminLink').textContent = 'Back to customer login'; $('adminLink').href = 'login.html'; }
const message = $('authMessage'), submit = $('authSubmit');
function setMode() {
  $('authTitle').textContent = signup ? 'Create your account.' : 'Welcome back.';
  $('authMode').textContent = signup ? 'Already registered? Log in' : 'New customer? Sign up';
  $('password').autocomplete = signup ? 'new-password' : 'current-password';
  submit.textContent = signup ? 'Sign up ↗' : 'Log in ↗';
  message.textContent = '';
}
$('authMode').addEventListener('click', () => { signup = !signup; setMode(); });
submit.disabled = true;
try {
  client = await getClient();
  submit.disabled = false;
  const { data } = await client.auth.getSession();
  if (data.session) location.replace(destination);
} catch (error) { message.textContent = error.message || 'Connection failed.'; }
$('authForm').addEventListener('submit', async event => {
  event.preventDefault();
  if (!client || submit.disabled) return;
  const email = $('email').value.trim(), password = $('password').value;
  if (!$('email').checkValidity() || password.length < 6) {
    message.textContent = 'Enter a valid email and at least six password characters.'; return;
  }
  submit.disabled = true; $('authMode').disabled = true;
  submit.textContent = 'Please wait…'; message.textContent = '';
  try {
    if (!navigator.onLine) throw new Error('You are offline. Reconnect and try again.');
    const { data, error } = signup
      ? await client.auth.signUp({ email, password, options: { emailRedirectTo: new URL('login.html', location.href).href } })
      : await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    if (data.session) location.replace(destination);
    else message.textContent = 'Check your email for the verification link, then log in.';
  } catch (error) { message.textContent = error.message || 'Unable to sign in.'; }
  finally { submit.disabled = false; $('authMode').disabled = false; submit.textContent = signup ? 'Sign up ↗' : 'Log in ↗'; }
});
