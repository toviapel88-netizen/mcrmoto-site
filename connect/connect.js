// The page an assistant (ChatGPT) sends people to. Signs them in to MCR Moto, asks what to allow,
// then hands the assistant a one-time code. The login is held in memory only and ended straight after.
const SUPABASE = 'https://uxbnnrydamcdtgbhzaon.supabase.co';
// The public key every copy of the app ships with. It grants nothing by itself.
const PUBLIC_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InV4Ym5ucnlkYW1jZHRnYmh6YW9uIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzcwNjIyMTcsImV4cCI6MjA5MjYzODIxN30.RnHqr82Y11IW-A3xnkoPBEX81-Ws-0dNmMGjAw52v_o';
const HERE = location.origin + '/connect/';
const FIELDS = ['client_id', 'redirect_uri', 'response_type', 'code_challenge', 'code_challenge_method', 'resource', 'scope', 'state'];
const $ = (q) => document.querySelector(q);
let request = null, info = null, login = null;

const show = (id) => {
  document.querySelectorAll('.connect>section').forEach((s) => { s.hidden = s.id !== id; });
  const h = $('#' + id + ' h1');
  if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
};
function stop(why, back) {
  $('#stop-why').textContent = why;
  const b = $('#stop-back');
  b.hidden = !back;
  b.onclick = () => leave(back);
  show('stop');
}
// Every address we leave to was built and checked by the server.
const leave = (url) => { sessionStorage.removeItem('connect'); if (/^https:\/\//.test(url)) location.replace(url); };

async function call(url, body, token) {
  let res;
  try {
    res = await fetch(SUPABASE + url, {
      method: 'POST', credentials: 'omit', body: JSON.stringify(body),
      headers: {
        'Content-Type': 'application/json',
        ...(url.startsWith('/auth/') ? { apikey: PUBLIC_KEY } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}),
      },
    });
  } catch { throw { message: "Couldn't connect. Check your internet and try again." }; }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw { status: res.status, code: data.code, back: data.redirect_to, message: data.error || 'Something went wrong. Please try again.' };
  return data;
}

const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

function askToAllow(session) {
  login = session.access_token;
  $('#who').textContent = session.user?.email ?? 'your account';
  show('allow');
}
function endLogin() {
  if (!login) return Promise.resolve();
  const t = login; login = null;
  return call('/auth/v1/logout?scope=local', {}, t).catch(() => {});
}

async function busy(form, work) {
  const problem = form.querySelector('.problem'), buttons = document.querySelectorAll('.connect button');
  problem.textContent = '';
  buttons.forEach((b) => { b.disabled = true; });
  try { await work(); } catch (e) { problem.textContent = e.message || 'Something went wrong. Please try again.'; }
  buttons.forEach((b) => { b.disabled = false; });
}

$('#password-form').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const session = await call('/auth/v1/token?grant_type=password', { email: $('#email').value.trim(), password: $('#password').value })
      .catch((err) => { throw err.status === 400 ? { message: 'Wrong email or password.' } : err.status === 429 ? { message: 'Too many tries. Wait a minute.' } : err; });
    $('#password').value = '';
    askToAllow(session);
  });
});

async function signInWith(provider) {
  const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
  const digest = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  sessionStorage.setItem('connect', JSON.stringify({ request, verifier, provider }));
  location.assign(SUPABASE + '/auth/v1/authorize?' + new URLSearchParams({
    provider, redirect_to: HERE, code_challenge: digest, code_challenge_method: 's256',
    ...(provider === 'google' ? { prompt: 'select_account' } : {}),
  }));
}
$('#google').addEventListener('click', () => signInWith('google'));
$('#apple').addEventListener('click', () => signInWith('apple'));

$('#allow-form').addEventListener('submit', (e) => {
  e.preventDefault();
  busy(e.target, async () => {
    const scopes = [...document.querySelectorAll('.choice:not([hidden]) input:checked')].map((c) => c.value);
    if (!scopes.length) throw { message: 'Choose at least one, or press “Don\'t allow”.' };
    const { redirect_to } = await call('/functions/v1/assistant-oauth/approve', { request, scopes }, login).catch((err) => {
      if (err.code === 'premium_required') throw { message: 'Connecting your own AI needs a paid plan. Upgrade in the app, then try again.' };
      throw err;
    });
    await endLogin();
    show('wait');
    leave(redirect_to);
  });
});
$('#deny').addEventListener('click', async () => { await endLogin(); leave(info.deny_url); });
$('#switch').addEventListener('click', () => { endLogin(); show('signin'); });
$('#copy').addEventListener('click', async () => {
  const address = $('#address'), done = $('.copied');
  try {
    await navigator.clipboard.writeText(address.textContent);
    done.textContent = 'Copied. Now paste it in the connectors page.';
  } catch {
    getSelection().selectAllChildren(address);
    done.textContent = 'Press Copy on your keyboard: the address is selected.';
  }
});

async function start() {
  // Never usable inside another site's frame, where a click could be tricked out of someone.
  if (window.top !== window.self) { document.querySelector('main').remove(); return; }
  show('wait');
  const query = new URLSearchParams(location.search);
  let returning = null;
  if (query.has('client_id')) {
    request = Object.fromEntries(FIELDS.filter((f) => query.has(f)).map((f) => [f, query.get(f)]));
  } else {
    try { returning = JSON.parse(sessionStorage.getItem('connect')); } catch { /* nothing saved */ }
    sessionStorage.removeItem('connect');
    history.replaceState(null, '', HERE); // drop the sign-in code from the address bar
    if (!returning) {
      // Back from Apple or Google with a code or an error in the address, but nothing saved:
      // that sign-in didn't finish, so this isn't a cold arrival.
      if (query.has('code') || query.has('error')) { stop('Start from your AI: add MCR Moto there and press Connect.'); return; }
      show('hello'); return;
    }
    request = returning.request;
  }
  try {
    info = await call('/functions/v1/assistant-oauth/check', request);
  } catch (e) { stop(e.message, e.back); return; }
  document.querySelectorAll('[data-client]').forEach((s) => { s.textContent = info.client_name; });
  $('#host').textContent = info.redirect_host;
  document.querySelectorAll('.choice').forEach((c) => { c.hidden = !info.scopes.includes(c.dataset.scope); });

  if (returning && query.has('code')) {
    try {
      askToAllow(await call('/auth/v1/token?grant_type=pkce', { auth_code: query.get('code'), code_verifier: returning.verifier }));
      return;
    } catch { /* fall through to the sign-in form */ }
  }
  show('signin');
  if (returning) $('#password-form .problem').textContent = (returning.provider === 'apple' ? 'Apple' : 'Google') + " sign-in didn't finish. Please try again.";
}
start();
