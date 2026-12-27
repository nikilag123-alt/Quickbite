import { supabase } from './supabaseClient.js';

const loginForm = document.querySelector('#loginForm');
const signupForm = document.querySelector('#signupForm');

const message = document.querySelector('#authMessage');

function showMessage(text, isError = false) {
    if (!message) return;

    message.textContent = text;
    message.style.color = isError ? 'red' : 'green';
}

// LOGIN
loginForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const email = document.querySelector('#email').value.trim();
    const password = document.querySelector('#password').value;
    const button = document.querySelector('#loginButton');

    button.disabled = true;
    button.textContent = 'Logging in...';

    try {
        const { error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) throw error;

        showMessage('Login successful! Redirecting...');

        setTimeout(() => {
            window.location.href = 'index.html';
        }, 1000);

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
        button.textContent = 'Login';
    }
});

// SIGNUP
signupForm?.addEventListener('submit', async (event) => {
    event.preventDefault();

    const name = document.querySelector('#name').value.trim();
    const email = document.querySelector('#email').value.trim();
    const password = document.querySelector('#password').value;

    const button = document.querySelector('#signupButton');

    button.disabled = true;
    button.textContent = 'Creating account...';

    try {
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    full_name: name
                }
            }
        });

        if (error) throw error;

        if (data.session) {
            showMessage('Account created successfully!');

            setTimeout(() => {
                window.location.href = 'index.html';
            }, 1000);
        } else {
            showMessage('Account created! Please check your email.');
        }

    } catch (error) {
        showMessage(error.message, true);
    } finally {
        button.disabled = false;
        button.textContent = 'Create Account';
    }
});

// AUTHENTICATION STATE
supabase.auth.onAuthStateChange((event, session) => {
    const loggedIn = Boolean(session);

    document.querySelectorAll('[data-auth="guest"]').forEach(element => {
        element.hidden = loggedIn;
    });

    document.querySelectorAll('[data-auth="user"]').forEach(element => {
        element.hidden = !loggedIn;
    });

    document.querySelectorAll('[data-auth-user]').forEach(element => {
        element.textContent = session?.user?.email || 'Guest';
    });
});

// PROTECT PAGES
export async function requireAuth() {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        window.location.href = 'login.html';
        return false;
    }

    return true;
}

// LOGOUT
document.addEventListener('click', async (event) => {
    const button = event.target.closest('[data-action="logout"]');

    if (!button) return;

    const { error } = await supabase.auth.signOut();

    if (error) {
        console.error('Logout error:', error.message);
        return;
    }

    window.location.href = 'index.html';
});