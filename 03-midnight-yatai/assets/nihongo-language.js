// Shared by the Nihongo Grove sites. Only a manual choice is saved.
(() => {
  'use strict';
  const names = { en: 'English', es: 'Español', pt: 'Português' };
  const key = 'ng_language';
  const shared = location.protocol === 'https:' && [
    'nihongogrove.top', 'kana-rain.nihongogrove.top', 'kotoba-bloom.nihongogrove.top',
    'midnight-yatai.nihongogrove.top'
  ].includes(location.hostname);
  const supported = code => Object.hasOwn(names, code);
  function device() {
    const primary = navigator.languages?.[0] || navigator.language || '';
    const code = primary.toLowerCase().split(/[-_]/)[0];
    return supported(code) ? code : 'en';
  }
  function readCookie() {
    try { return document.cookie.match(/(?:^|;\s*)ng_language=(en|pt|es)(?:;|$)/)?.[1]; }
    catch { return undefined; }
  }
  function read() {
    const saved = shared && readCookie();
    if (saved) return saved;
    try {
      const local = localStorage.getItem(key);
      if (supported(local)) return local;
    } catch { /* Private or restricted browser. */ }
    return 'auto';
  }
  function save(value) {
    if (shared) {
      try {
        document.cookie = key + '=' + value + '; Domain=nihongogrove.top; Path=/; Secure; SameSite=Lax; Max-Age=' +
          (value === 'auto' ? 0 : 31536000);
      } catch { /* Try per-site storage. */ }
    }
    try {
      if (value === 'auto' || (shared && readCookie() === value)) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch { /* The current page still works. */ }
  }

  let preference = read();
  const resolve = () => preference === 'auto' ? device() : preference;
  let language = document.documentElement.lang = resolve();
  const messages = Object.create(null);
  function t(english, ...values) {
    const pair = messages[english];
    const text = (language === 'en' ? english : pair?.[language === 'es' ? 0 : 1]) ?? english;
    return values.length ? text.replace(/\{(\d+)\}/g, (_, i) => values[i]) : text;
  }
  Object.assign(messages, {
    'Language': ['Idioma', 'Idioma'],
    'Device ({0})': ['Dispositivo ({0})', 'Dispositivo ({0})'],
    'Analytics and privacy': ['Estadísticas y privacidad', 'Estatísticas e privacidade']
  });
  function controls() {
    for (const select of document.querySelectorAll('select[data-language]')) {
      select.setAttribute('aria-label', t('Language'));
      select.title = t('Language');
      if (!select.options.length) {
        select.add(new Option('', 'auto'));
        for (const [code, name] of Object.entries(names)) {
          const option = new Option(name, code);
          option.lang = code;
          select.add(option);
        }
      }
      select.options[0].textContent = t('Device ({0})', device().toUpperCase());
      select.value = preference;
      select.hidden = false;
    }
    for (const label of document.querySelectorAll('[data-language-code]')) label.textContent = language.toUpperCase();
  }

  // Bind authored copy once, before the app creates any changing game state.
  // Translate text nodes independently so icons, controls and their listeners stay in place.
  // Only explicitly marked, authored paragraphs use translated inline markup.
  function bind(dictionary) {
    Object.assign(messages, dictionary);
    const bindings = [];
    for (const element of document.querySelectorAll('title,meta[name="description"],body *')) {
      if (element.closest('svg, script, style, noscript, [lang="ja"], [data-language], [data-catalog]')) continue;
      if (element.hasAttribute('data-copy')) {
        const key = element.dataset.copy, html = element.innerHTML;
        bindings.push(() => { element.innerHTML = language === 'en' || !messages[key] ? html : t(key); });
        continue;
      }
      if (element.closest('[data-copy]')) continue;
      for (const attr of ['title','aria-label','alt','placeholder','content']) {
        const english = element.getAttribute(attr);
        if (messages[english]) bindings.push(() => element.setAttribute(attr, t(english)));
      }
      for (const node of element.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE) continue;
        const original = node.data, english = original.trim();
        if (messages[english]) bindings.push(() => { node.data = original.replace(english, () => t(english)); });
      }
    }
    const update = () => bindings.forEach(apply => apply());
    update();
    controls();
    window.addEventListener('nihongo-language-change', update);
  }
  function apply(next) {
    preference = next;
    const changed = resolve() !== language;
    language = document.documentElement.lang = resolve();
    controls();
    if (changed) window.dispatchEvent(new Event('nihongo-language-change'));
  }
  let stored = preference;
  document.addEventListener('change', e => {
    if (!e.target.matches('select[data-language]')) return;
    const next = e.target.value;
    if (next !== 'auto' && !supported(next)) return;
    save(next);
    stored = read();
    apply(next);
  });
  function refresh() {
    const next = read();
    if (stored !== next) { stored = next; apply(next); }
  }
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', refresh);
  window.addEventListener('storage', e => { if (e.key === key || e.key === null) refresh(); });
  window.addEventListener('languagechange', () => apply(preference));
  window.NihongoLanguage = Object.freeze({ t, bind, controls, get language() { return language; } });
})();
