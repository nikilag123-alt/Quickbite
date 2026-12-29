import { getClient } from './supabaseClient.js';

export function showGate(message) {
  document.body.removeAttribute('data-protected');
  const container = document.createElement('main');
  container.className = 'cloud-shell';
  const heading = document.createElement('h1');
  heading.textContent = 'QuickBite';
  const p = document.createElement('p');
  p.textContent = message;
  const link = document.createElement('a');
  link.href = 'login.html'; link.className = 'primary-btn'; link.textContent = 'Back to login';
  container.append(heading, p, link);
  document.body.replaceChildren(container);
}

export async function requireAuth({ reveal = true } = {}) {
  try {
    const client = await getClient();
    // Keep callback synchronous: calling another auth method here can deadlock.
    client.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT' || (event === 'INITIAL_SESSION' && !session)) {
        document.body.dataset.protected = 'pending';
        location.replace('login.html');
      }
    });
    const { data, error } = await client.auth.getUser();
    if (error || !data.user) {
      location.replace('login.html');
      return null;
    }
    if (reveal) document.body.removeAttribute('data-protected');
    const logout = document.querySelector('#logoutButton');
    logout?.addEventListener('click', async () => {
      logout.disabled = true;
      try {
        const { error: signOutError } = await client.auth.signOut();
        if (signOutError) throw signOutError;
        location.replace('login.html');
      } catch {
        logout.disabled = false;
        document.querySelector('#toast').textContent = 'Could not sign out. Check your connection.';
        document.querySelector('#toast').classList.add('show');
      }
    });
    return data.user;
  } catch (error) {
    showGate(error.message || 'Unable to connect. Check your setup and internet connection.');
    return null;
  }
}

export async function isAdmin(userId) {
    const client = await getClient();

    const { data, error } = await client
        .from('admin_users')
        .select('id')
        .eq('id', userId)
        .maybeSingle();

    if (error) throw error;

    return Boolean(data);
}