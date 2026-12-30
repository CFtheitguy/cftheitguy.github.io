/* Security check: Have I Been Pwned "Pwned Passwords" range lookup.
   The password is hashed here in the browser and only the first 5 characters
   of the SHA-1 hash are sent. The match is done locally. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var pw = $('pw'), checkBtn = $('checkBtn'), showBtn = $('showBtn'), box = $('result');
  var run = 0;   // bumped on every edit, so a slow answer can't describe a newer password

  $('year').textContent = new Date().getFullYear();

  function show(kind, title, text) {
    box.className = 'result ' + kind;
    $('resTitle').textContent = title;
    $('resText').textContent = text;
    box.hidden = false;
  }

  function idle() { checkBtn.disabled = false; checkBtn.textContent = 'Check'; }

  async function sha1(text) {
    var buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(text));
    return Array.from(new Uint8Array(buf), function (b) {
      return b.toString(16).padStart(2, '0');
    }).join('').toUpperCase();
  }

  // How many times the password appears in known breaches (0 = not found).
  async function leakCount(password) {
    var hash = await sha1(password);
    var ctl = new AbortController();
    var timer = setTimeout(function () { ctl.abort(); }, 15000);
    try {
      var url = 'https://api.pwnedpasswords.com/range/' + hash.slice(0, 5), res;
      try {
        // Add-Padding hides the real size of the answer from anyone watching the network.
        res = await fetch(url, { headers: { 'Add-Padding': 'true' }, credentials: 'omit', signal: ctl.signal });
      } catch (e) {
        if (ctl.signal.aborted) throw e;
        // Some networks reject the extra header. Ask again without it; still only 5 characters are sent.
        res = await fetch(url, { credentials: 'omit', signal: ctl.signal });
      }
      if (!res.ok) throw new Error('HTTP ' + res.status);
      var lines = (await res.text()).trim().split(/\r?\n/);
      // Never call a password safe on the strength of an answer that isn't the real list.
      if (!/^[0-9A-F]{35}:\d+$/i.test(lines[0])) throw new Error('Unexpected answer');
      var suffix = hash.slice(5);
      for (var i = 0; i < lines.length; i++) {
        var p = lines[i].split(':');
        if (p[0].toUpperCase() === suffix) return parseInt(p[1], 10) || 0;
      }
      return 0;
    } finally { clearTimeout(timer); }
  }

  async function check() {
    if (checkBtn.disabled) return;
    if (!pw.value) { show('warn', 'Type a password first', 'Then press Check.'); pw.focus(); return; }
    var mine = ++run;
    checkBtn.disabled = true; checkBtn.textContent = 'Checking…'; box.hidden = true;
    try {
      var n = await leakCount(pw.value);
      if (mine !== run) return;
      if (n > 0) {
        show('bad', 'Yes, this password has been leaked',
          'It shows up ' + n.toLocaleString('en-US') + (n === 1 ? ' time' : ' times') +
          ' in known data breaches. Stop using it, and change it on every account that has it.');
      } else {
        show('good', 'Not found in any known leak',
          'That is good news, but it does not prove the password is strong or that an account is safe. Use a different password for each account and turn on MFA.');
      }
    } catch (e) {
      if (mine !== run) return;
      show('warn', 'The check did not go through',
        'We could not reach the leak database, so we do not know if this password has leaked. Check your internet connection or web filter and try again.');
    } finally { if (mine === run) idle(); }
  }

  checkBtn.addEventListener('click', check);
  pw.addEventListener('keydown', function (e) { if (e.key === 'Enter') check(); });
  pw.addEventListener('input', function () { run++; box.hidden = true; idle(); });
  showBtn.addEventListener('click', function () {
    var on = pw.type === 'password';
    pw.type = on ? 'text' : 'password';
    showBtn.textContent = on ? 'Hide' : 'Show';
    showBtn.setAttribute('aria-pressed', String(on));
  });
})();
