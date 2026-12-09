/* TAM SİQNAL — ümumi köməkçi funksiyalar */
(function (global) {
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.keys(attrs).forEach((k) => {
        if (k === 'class') node.className = attrs[k];
        else if (k === 'html') node.innerHTML = attrs[k];
        else if (k === 'text') node.textContent = attrs[k];
        else if (k.startsWith('on') && typeof attrs[k] === 'function') node.addEventListener(k.slice(2).toLowerCase(), attrs[k]);
        else if (attrs[k] != null) node.setAttribute(k, attrs[k]);
      });
    }
    (children || []).forEach((c) => {
      if (c == null) return;
      node.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return node;
  }

  function pad(n) { return String(n).padStart(2, '0'); }

  function fmtClock(ms) {
    ms = Math.max(0, ms || 0);
    const total = Math.floor(ms / 1000);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return h > 0 ? h + ':' + pad(m) + ':' + pad(s) : pad(m) + ':' + pad(s);
  }

  function fmtDuration(ms) {
    if (ms == null) return '—';
    return fmtClock(ms);
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    const d = new Date(ts);
    return d.toLocaleString(I18N.getLang() === 'az' ? 'az-AZ' : 'en-GB', {
      day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit'
    });
  }

  /* ---------------- toast ---------------- */
  let toastHost = null;
  function toast(msg, type, ms) {
    if (!toastHost) {
      toastHost = el('div', { class: 'toasts' });
      document.body.appendChild(toastHost);
    }
    const node = el('div', { class: 'toast' + (type ? ' toast--' + type : '') }, [msg]);
    toastHost.appendChild(node);
    setTimeout(() => {
      node.style.transition = 'opacity .25s, transform .25s';
      node.style.opacity = '0';
      node.style.transform = 'translateY(8px)';
      setTimeout(() => node.remove(), 260);
    }, ms || 3600);
  }

  /* ---------------- server saatı ---------------- */
  const Clock = {
    offset: 0,
    sync(serverNow) {
      if (serverNow) this.offset = serverNow - Date.now();
    },
    now() { return Date.now() + this.offset; }
  };

  /* ---------------- parametrlər / sessiya ---------------- */
  const Params = {
    get(name) { return new URLSearchParams(location.search).get(name); }
  };

  const Session = {
    key(room) { return 'ts_player_' + (room || ''); },
    save(room, data) {
      try { localStorage.setItem(this.key(room), JSON.stringify(data)); } catch (e) {}
    },
    load(room) {
      try {
        const raw = localStorage.getItem(this.key(room));
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    },
    clear(room) {
      try { localStorage.removeItem(this.key(room)); } catch (e) {}
    },
    saveAdmin(token) {
      try { localStorage.setItem('ts_admin', token); } catch (e) {}
      try { sessionStorage.setItem('ts_admin', token); } catch (e) {}
    },
    admin() {
      try { return localStorage.getItem('ts_admin') || sessionStorage.getItem('ts_admin'); } catch (e) { return null; }
    },
    clearAdmin() {
      try { localStorage.removeItem('ts_admin'); } catch (e) {}
      try { sessionStorage.removeItem('ts_admin'); } catch (e) {}
    }
  };

  /* ---------------- API ---------------- */
  async function api(path, opts) {
    const options = Object.assign({ headers: {} }, opts || {});
    if (options.body && typeof options.body !== 'string') {
      options.body = JSON.stringify(options.body);
      options.headers['content-type'] = 'application/json';
    }
    const adminToken = Session.admin();
    if (adminToken && options.admin !== false) options.headers['x-admin-token'] = adminToken;
    const res = await fetch(path, options);
    let data = null;
    try { data = await res.json(); } catch (e) { data = { ok: false, error: 'SERVER_ERROR' }; }
    if (!res.ok) {
      const error = new Error((data && data.error) || 'SERVER_ERROR');
      error.status = res.status;
      error.data = data;
      throw error;
    }
    return data;
  }

  function errText(code) {
    const key = 'err.' + code;
    const str = I18N.t(key);
    return str === key ? I18N.t('common.networkError') : str;
  }


  /* ---------------- ikonlar (SVG — emoji asılılığı yoxdur) ---------------- */
  const ICONS = {
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.8" y="10.4" width="14.4" height="9.8" rx="2.6"/><path d="M8.4 10.4V7.9a3.6 3.6 0 0 1 7.2 0v2.5"/><circle cx="12" cy="15.3" r="1.15" fill="currentColor" stroke="none"/></svg>',
    unlock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><rect x="4.8" y="10.4" width="14.4" height="9.8" rx="2.6"/><path d="M8.4 10.4V7.9a3.6 3.6 0 0 1 6.9-1.3"/><circle cx="12" cy="15.3" r="1.15" fill="currentColor" stroke="none"/></svg>',
    signal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3.2v17.6"/><path d="M6.2 6.6a8.2 8.2 0 0 0 0 10.8"/><path d="M17.8 6.6a8.2 8.2 0 0 1 0 10.8"/><path d="M3.1 3.4a12.6 12.6 0 0 0 0 17.2"/><path d="M20.9 3.4a12.6 12.6 0 0 1 0 17.2"/></svg>',
    clock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="8.6"/><path d="M12 7.4V12l3.2 2"/></svg>',
    map: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M3.2 6.6 9 4.2l6 2.4 5.8-2.4v13.2L15 19.8l-6-2.4-5.8 2.4z"/><path d="M9 4.2v13.2M15 6.6v13.2"/></svg>',
    satellite: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="m8.4 15.6 4.6-4.6"/><path d="M13 5.5 18.5 11l-3.2 3.2-5.5-5.5z"/><path d="M5.5 13 11 18.5 7.8 21.7 2.3 16.2z"/><path d="M16.4 3.6a6 6 0 0 1 4 4"/><circle cx="19.4" cy="4.6" r="1.4" fill="currentColor" stroke="none"/></svg>',
    grip: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="9" cy="7" r="1.3"/><circle cx="15" cy="7" r="1.3"/><circle cx="9" cy="12" r="1.3"/><circle cx="15" cy="12" r="1.3"/><circle cx="9" cy="17" r="1.3"/><circle cx="15" cy="17" r="1.3"/></svg>',
    up: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 14 6-6 6 6"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m6 10 6 6 6-6"/></svg>',
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12H6"/><path d="m11 17-5-5 5-5"/></svg>',
    speaker: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="M15.6 8.6a4.8 4.8 0 0 1 0 6.8"/><path d="M18.2 6a8.4 8.4 0 0 1 0 12"/></svg>',
    speakerOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.2L12 5.4v13.2L7.2 14.5H4z"/><path d="m16.2 9.6 4.4 4.8M20.6 9.6l-4.4 4.8"/></svg>',
    monitor: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4.6" width="18" height="12" rx="2"/><path d="M9 20.4h6M12 16.6v3.8"/></svg>',
    check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m4.5 12.5 5 5 10-11"/></svg>'
  };

  function icon(name, cls) {
    return '<span class="ic ' + (cls || '') + '" aria-hidden="true">' + (ICONS[name] || '') + '</span>';
  }

  /* ---------------- logo / values ---------------- */
  function logoMarkup(compact) {
    return '<a class="logo-slot" href="/" title="' + I18N.t('brand.logoHint') + '">' +
      '<span class="logo-slot__mark"></span>' +
      '<span class="logo-slot__text"><b>' + I18N.t('brand.company') + '</b>' +
      '<span>' + (compact ? '' : I18N.t('brand.logoHint')) + '</span></span></a>';
  }

  const VALUES_META = [
    { num: '01', az: 'Mövqeyini bildir', en: 'Speak up' },
    { num: '02', az: 'Mənə güvən', en: 'Count on me' },
    { num: '03', az: 'Məhdudiyyətləri mübahisələndir', en: 'Be disruptive' }
  ];

  function valuesMarkup(mode) {
    const lang = I18N.getLang();
    return VALUES_META.map((v) => {
      const title = lang === 'az' ? v.az : v.en;
      const other = lang === 'az' ? v.en : v.az;
      if (mode === 'compact') {
        return '<div class="value-card"><div class="value-card__num">' + v.num + '</div>' +
          '<h3>' + title + '</h3><div class="en">' + other + '</div>' +
          '<div class="value-card__icon" title="' + I18N.t('brand.logoHint') + '">◇</div></div>';
      }
      return '<div class="value-card"><div class="value-card__num">' + v.num + '</div>' +
        '<h3>' + title + '</h3><div class="en">' + other + '</div></div>';
    }).join('');
  }

  /* ---------------- şəbəkə animasiyası (canvas) ---------------- */
  function networkCanvas(canvas, options) {
    if (!canvas) return null;
    const opts = Object.assign({ nodes: 26, linkDist: 190, crashMode: true, speed: 0.35 }, options || {});
    const ctx = canvas.getContext('2d');
    let W = 0, H = 0, dpr = 1;
    let nodes = [];
    let raf = null;
    let phase = 'ok'; // ok | crashed | restored
    let crashAt = null;
    let t0 = performance.now();

    function resize() {
      const rect = canvas.getBoundingClientRect();
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = rect.width;
      H = rect.height;
      canvas.width = Math.max(1, Math.floor(W * dpr));
      canvas.height = Math.max(1, Math.floor(H * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      build();
    }

    function build() {
      const count = Math.max(10, Math.min(opts.nodes, Math.round((W * H) / 24000)));
      nodes = [];
      for (let i = 0; i < count; i++) {
        nodes.push({
          x: Math.random() * W,
          y: Math.random() * H,
          vx: (Math.random() - 0.5) * opts.speed,
          vy: (Math.random() - 0.5) * opts.speed,
          r: 1.4 + Math.random() * 2.2,
          alive: true,
          pulse: Math.random() * Math.PI * 2
        });
      }
    }

    function draw(now) {
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);

      // əlaqələr
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const a = nodes[i], b = nodes[j];
          const dx = a.x - b.x, dy = a.y - b.y;
          const d = Math.hypot(dx, dy);
          if (d > opts.linkDist) continue;
          const alphaBase = (1 - d / opts.linkDist) * 0.5;
          const bothAlive = a.alive && b.alive;
          let color = 'rgba(0,182,249,' + alphaBase.toFixed(3) + ')';
          if (!bothAlive) color = 'rgba(229,72,77,' + (alphaBase * 0.55).toFixed(3) + ')';
          if (phase === 'restored') color = 'rgba(89,174,56,' + (alphaBase * 1.15).toFixed(3) + ')';
          ctx.strokeStyle = color;
          ctx.lineWidth = phase === 'restored' ? 1.15 : 0.8;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      // qovşaqlar
      nodes.forEach((n) => {
        if (opts.crashMode) {
          n.x += n.vx;
          n.y += n.vy;
          if (n.x < 0 || n.x > W) n.vx *= -1;
          if (n.y < 0 || n.y > H) n.vy *= -1;
        }
        n.pulse += 0.03;
        const pulse = 1 + Math.sin(n.pulse) * 0.25;
        ctx.beginPath();
        ctx.arc(n.x, n.y, n.r * pulse, 0, Math.PI * 2);
        if (!n.alive) {
          ctx.fillStyle = 'rgba(229,72,77,0.75)';
          ctx.shadowColor = 'rgba(229,72,77,0.8)';
        } else if (phase === 'restored') {
          ctx.fillStyle = 'rgba(150,235,110,0.95)';
          ctx.shadowColor = 'rgba(89,174,56,0.9)';
        } else {
          ctx.fillStyle = 'rgba(120,220,255,0.9)';
          ctx.shadowColor = 'rgba(0,182,249,0.9)';
        }
        ctx.shadowBlur = 12;
        ctx.fill();
        ctx.shadowBlur = 0;
      });

      // tarama xətti
      const scanY = ((t * 40) % (H + 120)) - 60;
      const grad = ctx.createLinearGradient(0, scanY - 60, 0, scanY + 60);
      grad.addColorStop(0, 'rgba(0,182,249,0)');
      grad.addColorStop(0.5, 'rgba(0,182,249,0.06)');
      grad.addColorStop(1, 'rgba(0,182,249,0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, scanY - 60, W, 120);

      raf = requestAnimationFrame(draw);
    }

    function crash() {
      phase = 'crashed';
      crashAt = Date.now();
      const list = nodes.slice().sort(() => Math.random() - 0.5);
      list.forEach((n, i) => {
        setTimeout(() => { n.alive = false; }, (i / list.length) * 2200 + 120);
      });
    }

    function restore() {
      phase = 'restored';
      nodes.forEach((n) => { n.alive = true; });
    }

    function reset() {
      phase = 'ok';
      nodes.forEach((n) => { n.alive = true; });
    }

    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();
    raf = requestAnimationFrame(draw);

    const loop = setInterval(() => {
      if (!opts.crashMode) return;
      if (phase === 'ok') {
        // təsadüfi qovşaqlar sönür
        const candidates = nodes.filter((n) => n.alive);
        if (candidates.length > nodes.length * 0.6) {
          const n = candidates[Math.floor(Math.random() * candidates.length)];
          if (n) n.alive = false;
        }
      }
    }, 1400);

    return {
      crash,
      restore,
      reset,
      setPhase(p) { phase = p; },
      destroy() { cancelAnimationFrame(raf); clearInterval(loop); ro.disconnect(); }
    };
  }

  /* ---------------- mikro animasiyalar ---------------- */
  function pulse(node, cls) {
    if (!node) return;
    node.classList.add(cls || 'is-pulse');
    setTimeout(() => node.classList.remove(cls || 'is-pulse'), 800);
  }

  function initials(first, last) {
    return ((first || ' ')[0] + (last || ' ')[0]).toUpperCase().trim();
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }

  function fallbackCopy(text) {
    const ta = el('textarea', { style: 'position:fixed;opacity:0' });
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); } catch (e) {}
    ta.remove();
  }

  /* ---------------- brend qrafikası (loqo / dəyər ikonları) ----------------
     Şəkil varsa avtomatik istifadə olunur, yoxsa placeholder qalır:
       public/img/logo.svg      → başlıqdaki loqo (yoxsa logo.png / logo.webp)
       public/img/value-1..3.svg → dəyər ikonları (yoxsa ◇ placeholder)
       public/img/favicon.svg|png → brauzer nişanı
  */
  const Brand = {
    logo: null,
    values: {},
    favicon: null,
    ready: false,
    probe(src) {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => resolve(src);
        img.onerror = () => resolve(null);
        img.src = src;
      });
    },
    async load() {
      if (this.ready) return;
      this.ready = true;
      const logo = await this.probe('/img/logo.svg') || await this.probe('/img/logo.png') || await this.probe('/img/logo.webp');
      this.logo = logo;
      for (let i = 1; i <= 3; i++) {
        const src = (await this.probe('/img/value-' + i + '.svg')) || (await this.probe('/img/value-' + i + '.png'));
        if (src) this.values[i] = src;
      }
      this.favicon = (await this.probe('/img/favicon.svg')) || (await this.probe('/img/favicon.png'));
      if (this.logo) await this.inspect();
      if (this.favicon) {
        let link = document.querySelector('link[rel="icon"]');
        if (!link) {
          link = document.createElement('link');
          link.rel = 'icon';
          document.head.appendChild(link);
        }
        link.href = this.favicon;
      }
      this.paint();
    },
    // loqonun tünd/açıq olmasını və formasını ölçür → CSS sinifləri
    inspect() {
      return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
          this.ratio = img.naturalWidth / img.naturalHeight;
          try {
            const c = document.createElement('canvas');
            c.width = 48;
            c.height = Math.max(1, Math.round(48 * img.naturalHeight / img.naturalWidth));
            const ctx = c.getContext('2d');
            ctx.drawImage(img, 0, 0, c.width, c.height);
            const px = ctx.getImageData(0, 0, c.width, c.height).data;
            let sum = 0, n = 0;
            for (let i = 0; i < px.length; i += 4) {
              if (px[i + 3] < 40) continue;
              sum += (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
              n++;
            }
            this.luminance = n ? sum / n : 0.4;
          } catch (e) { this.luminance = 0.4; }
          resolve();
        };
        img.onerror = () => resolve();
        img.src = this.logo;
      });
    },
    paint() {
      if (this.logo) {
        const root = document.documentElement;
        // standart hal: açıq «çip» fonu (tünd loqolar üçün); açıq loqo aşkarlansa çip söndürülür
        if (typeof this.luminance === 'number' && this.luminance >= 0.62) root.classList.add('logo-light');
        if (typeof this.ratio === 'number' && this.ratio < 1.35) root.classList.add('logo-square');
      }
      if (this.logo) {
        document.documentElement.classList.add('has-logo');
        $$('.logo-slot').forEach((slot) => {
          const mark = slot.querySelector('.logo-slot__mark');
          if (mark) {
            mark.classList.add('logo-slot__mark--img');
            mark.innerHTML = '<img class="logo-slot__img" alt="' + I18N.t('brand.company') + '" src="' + this.logo + '">';
          }
        });
      }
      const icons = $$('.value-card__icon');
      icons.forEach((host, idx) => {
        const src = this.values[idx + 1];
        if (src) host.innerHTML = '<img class="value-card__img" alt="" src="' + src + '">';
      });
    }
  };

  function renderLogoAndValues() {
    $$('[data-logo]').forEach((host) => { host.innerHTML = logoMarkup(); });
    $$('[data-values]').forEach((host) => { host.innerHTML = valuesMarkup(host.getAttribute('data-values')); });
    Brand.load();
    if (Brand.ready && (Brand.logo || Object.keys(Brand.values).length)) Brand.paint();
  }

  function mountTopbar() {
    renderLogoAndValues();
    const soundBtn = $('[data-sound-toggle]');
    if (soundBtn) Sound.mountToggle(soundBtn);
    I18N.mountSwitchers();
    I18N.apply();
    document.addEventListener('langchange', renderLogoAndValues);
  }

  document.addEventListener('DOMContentLoaded', mountTopbar);

  global.App = {
    $, $$, el, icon, ICONS, fmtClock, fmtDuration, fmtDateTime, toast, Clock, Params, Session, api,
    errText, logoMarkup, valuesMarkup, networkCanvas, pulse, initials, copyText, mountTopbar,
    VALUES_META, Brand
  };
})(window);
