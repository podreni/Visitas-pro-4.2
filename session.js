// ============================================================
//  PRODENI v4.2 — session.js
//  Gestor de sesión compartido: index + admin + tecnico
//  Estrategia 3 capas: localStorage + sessionStorage + cookie
// ============================================================

(function () {
  const KEY = 'prodeni_session';
  const CREDS_KEY = 'prodeni_creds';
  const USER_KEY  = 'prodeni_user';

  function expToday() {
    var d = new Date();
    d.setHours(23, 59, 59, 0);
    return d.getTime();
  }

  function isSameDay(ts) {
    var then = new Date(ts);
    var now  = new Date();
    return then.getFullYear() === now.getFullYear() &&
           then.getMonth()    === now.getMonth()    &&
           then.getDate()     === now.getDate();
  }

  function getCookie(name) {
    const m = document.cookie.match('(^|;)\\s*' + name + '\\s*=\\s*([^;]+)');
    return m ? decodeURIComponent(m[2]) : null;
  }

  function setCookie(name, value, expiresMs) {
    const exp = new Date(expiresMs).toUTCString();
    document.cookie = name + '=' + encodeURIComponent(value) +
      '; expires=' + exp + '; path=/; SameSite=Lax';
  }

  function delCookie(name) {
    document.cookie = name + '=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; SameSite=Lax';
  }

  function hashCreds(user, pass) {
    return btoa(unescape(encodeURIComponent(user + '\x00' + pass + '\x01prodeni')));
  }

  window.ProdenSession = {

    set: function (userData) {
      const exp = expToday();
      const session = {
        username:  userData.username,
        role:      (userData.role || 'tecnico').toLowerCase(),
        email:     userData.email || '',
        expiresAt: exp,
      };
      const str = JSON.stringify(session);
      try { localStorage.setItem(KEY, str); }   catch(e) {}
      try { sessionStorage.setItem(KEY, str); } catch(e) {}
      try { setCookie(KEY, str, exp); }          catch(e) {}
    },

    saveOfflineCreds: function (username, password, role) {
      try {
        localStorage.setItem(CREDS_KEY, JSON.stringify({
          h: hashCreds(username, password),
          r: role,
          u: username,
          t: Date.now(),
        }));
        localStorage.setItem(USER_KEY, JSON.stringify({ username, role, email: '' }));
      } catch(e) {}
    },

    checkOffline: function (username, password) {
      try {
        var c = JSON.parse(localStorage.getItem(CREDS_KEY) || 'null');
        if (!c) return null;
        if (!isSameDay(c.t)) return null;
        if (c.h !== hashCreds(username, password)) return null;
        return { username: c.u, role: c.r };
      } catch(e) { return null; }
    },

    invalidateCreds: function () {
      try { localStorage.removeItem(CREDS_KEY); } catch(e) {}
      try { localStorage.removeItem(USER_KEY);  } catch(e) {}
    },

    get: function () {
      const sources = [
        () => localStorage.getItem(KEY),
        () => sessionStorage.getItem(KEY),
        () => getCookie(KEY),
      ];
      for (const src of sources) {
        try {
          const raw = src();
          if (!raw) continue;
          const s = JSON.parse(raw);
          if (!s || !s.username || !s.role) continue;
          if (s.expiresAt && Date.now() > s.expiresAt) {
            try { localStorage.removeItem(KEY); }   catch(e) {}
            try { sessionStorage.removeItem(KEY); } catch(e) {}
            try { delCookie(KEY); }                 catch(e) {}
            return null;
          }
          return s;
        } catch(e) {}
      }
      return null;
    },

    require: function () {
      const s = this.get();
      if (!s) { window.location.href = 'index.html'; return null; }
      return s;
    },

    requireAdmin: function () {
      var s = this.require();
      if (!s) return null;
      if (s.role !== 'admin') { window.location.href = 'tecnico.html'; return null; }
      return s;
    },

    logout: function () {
      try { localStorage.removeItem(KEY); }   catch(e) {}
      try { sessionStorage.removeItem(KEY); } catch(e) {}
      try { delCookie(KEY); }                 catch(e) {}
    },
  };

})();