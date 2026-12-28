// PageHeadScripts runs before the body exists. Keep this a self-contained classic script;
// Use the same device-link POST as Pi's link page, without moving a fragment between pages.
export function signedOutScript(storageKey: string) {
	return String.raw`(() => {
  const storageKey = ${JSON.stringify(storageKey)};
  if (window.top !== window || !window.isSecureContext ||
      !(navigator.standalone || matchMedia('(display-mode: standalone)').matches)) return;

  function mount() {
    const heading = document.querySelector('.pi-roam-signed-out h1');
    if (!heading) return false;
    const copy = heading.parentElement;
    if (copy.querySelector('#device-link-form')) return true;

    Object.assign(copy.style, {
      width: 'min(330px, 85vw)', margin: 'clamp(16px, 11svh, 108px) auto 0',
      textAlign: 'left', alignItems: 'stretch'
    });
    const form = document.createElement('form');
    form.id = 'device-link-form';
    form.autocomplete = 'off';
    Object.assign(form.style, {
      display: 'grid', gap: '12px', margin: '8px auto 0', width: '100%',
      textAlign: 'left', font: 'var(--semantic-typography-ui-primary)'
    });
    const hint = document.createElement('p');
    hint.textContent = 'In Safari, open Your settings → Sign-ins and security → Sign in another device. Copy the newest link. It works once and expires after 10 minutes.';
    Object.assign(hint.style, { margin: '0 0 4px', lineHeight: '1.45', color: 'var(--semantic-color-text-secondary)' });

    const field = document.createElement('input');
    field.type = 'text';
    field.autocomplete = 'off';
    field.autocapitalize = 'none';
    field.spellcheck = false;
    field.setAttribute('autocorrect', 'off');
    field.setAttribute('aria-label', 'One-time sign-in link');
    field.setAttribute('aria-describedby', 'device-link-error');
    field.placeholder = 'One-time sign-in link';
    field.enterKeyHint = 'go';
    Object.assign(field.style, {
      minWidth: '0', width: '100%', height: '46px', padding: '0 12px', fontSize: '16px',
      color: 'var(--semantic-color-text-primary)', background: 'var(--semantic-color-background-canvas)',
      border: '1px solid var(--semantic-color-border-primary)', borderRadius: '10px',
      webkitTextSecurity: 'disc', webkitUserSelect: 'text', userSelect: 'text'
    });
    const error = document.createElement('span');
    error.id = 'device-link-error';
    error.setAttribute('role', 'alert');
    error.style.color = 'var(--semantic-color-text-negative)';
    error.hidden = true;
    const button = document.createElement('button');
    button.type = 'submit';
    Object.assign(button.style, {
      borderRadius: '10px', border: 'none', minHeight: '46px', cursor: 'pointer',
      background: 'var(--semantic-color-background-fill-primary)',
      color: 'var(--semantic-color-text-on-primary-fill)', font: 'inherit', fontWeight: '600'
    });
    function update() {
      error.hidden = true;
      button.textContent = field.value.trim() ? 'Sign in' : 'Paste sign-in link';
    }
    function fail(message) {
      field.value = '';
      update();
      error.textContent = message;
      error.hidden = false;
    }
    field.addEventListener('input', update);
    update();
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (button.disabled) return;
      const paste = !field.value.trim();
      if (paste) {
        button.disabled = true;
        try {
          field.value = (await navigator.clipboard.readText()).trim();
        } catch {
          fail('Touch and hold the field, then choose Paste.');
          return;
        } finally {
          button.disabled = false;
        }
      }
      const value = field.value.trim();
      // Only the canonical device URL for this origin. No owner, invite or redirect URLs.
      const base = location.origin + '/_pi-roam/sign-in/link/#';
      if (!value.startsWith(base) || !/^[a-zA-Z0-9_-]+\.[a-zA-Z0-9_-]+$/.test(value.slice(base.length))) {
        fail('Use a fresh device link from ' + location.host + '.');
        return;
      }
      if (paste) {
        update(); // Explicit confirmation before leaving this screen.
        return;
      }
      field.value = '';
      button.disabled = true;
      button.textContent = 'Signing in…';
      field.disabled = true;
      try {
        if (localStorage.getItem(storageKey)) {
          location.replace('/');
          return;
        }
        const response = await fetch('/_pi-roam/sign-in/link/', {
          // With Pi's no-referrer default, WebKit sends Origin: null on same-origin
          // POSTs. Send just our origin, never the current page path or query.
          method: 'POST', mode: 'same-origin', referrerPolicy: 'strict-origin',
          redirect: 'error', cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token: value.slice(base.length) }),
          signal: AbortSignal.timeout(20000)
        });
        if (response.status === 403) {
          if (response.headers.get('Content-Type')?.includes('application/json')) {
            fail('Pi rejected this link. In Safari, tap Make a new link, then Copy. Return here without opening or refreshing the link.');
          } else {
            fail('The sign-in request was blocked (403). Check the app address and connection.');
          }
          return;
        }
        if (!response.ok) {
          fail('Pi returned an error (' + response.status + '). Check your connection and try again.');
          return;
        }
        const answer = await response.json();
        if (answer?.open !== '/' || typeof answer.token !== 'string' || !answer.token) {
          fail('Unexpected sign-in response. Check that you opened the right Pi.');
          return;
        }
        try {
          localStorage.setItem(storageKey, answer.token);
        } catch {
          fail('Pi accepted the link, but this app could not save the session. Check website storage before making a new link.');
          return;
        }
        location.replace('/');
      } catch {
        fail('Could not confirm sign-in. Check your connection, then make a new link in Safari.');
      } finally {
        if (!error.hidden) {
          button.disabled = false;
          field.disabled = false;
        }
      }
    });
    form.append(hint, field, error, button);
    for (const paragraph of copy.querySelectorAll(':scope > p')) paragraph.hidden = true;
    heading.textContent = 'Sign in to Pi Roam';
    copy.append(form);
    return true;
  }
  if (mount()) return;
  const observer = new MutationObserver(() => { if (mount()) observer.disconnect(); });
  observer.observe(document.documentElement, {childList: true, subtree: true});
  setTimeout(() => observer.disconnect(), 60000);
})();`;
}
