(function () {
  'use strict';

  var root = document.documentElement;
  var THEME_KEY = 'ev-theme';
  var LANG_KEY = 'ev-lang-manual';

  function readStorage(key) {
    try {
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function writeStorage(key, value) {
    try {
      localStorage.setItem(key, value);
    } catch (e) {
      /* 隐私模式下忽略写入失败 */
    }
  }

  /* ---------- 主题：亮色 / 暗色 / 跟随系统 ---------- */
  var themeButtons = document.querySelectorAll('[data-theme-toggle]');

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function readThemeMode() {
    var saved = readStorage(THEME_KEY);
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  }

  function applyTheme(mode, persist) {
    var theme = mode === 'auto' ? systemTheme() : mode;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-mode', mode);
    themeButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    });
    if (persist) writeStorage(THEME_KEY, mode);
  }

  var THEME_CYCLE = { light: 'dark', dark: 'auto', auto: 'light' };

  applyTheme(readThemeMode(), false);

  themeButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(THEME_CYCLE[readThemeMode()] || 'light', true);
    });
  });

  if (window.matchMedia) {
    var query = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemChange = function () {
      if (readThemeMode() === 'auto') applyTheme('auto', false);
    };
    if (query.addEventListener) query.addEventListener('change', onSystemChange);
    else if (query.addListener) query.addListener(onSystemChange);
  }

  /* ---------- 移动端菜单 ---------- */
  var navToggle = document.querySelector('[data-nav-toggle]');
  var mobileNav = document.querySelector('[data-mobile-nav]');

  if (navToggle && mobileNav) {
    navToggle.addEventListener('click', function () {
      var open = mobileNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    mobileNav.addEventListener('click', function (event) {
      if (event.target.closest('a')) {
        mobileNav.classList.remove('is-open');
        navToggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  /* ---------- 导航高亮：点击与滚动同步 ---------- */
  var sections = ['home', 'download', 'support']
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);
  var navLinks = document.querySelectorAll('.nav-links a[href^="#"], .mobile-nav a[href^="#"]');

  function setActiveNav(id) {
    navLinks.forEach(function (link) {
      link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
    });
  }

  function updateActiveNav() {
    if (!sections.length) return;
    var offset = 120;
    var current = sections[0].id;
    sections.forEach(function (section) {
      if (section.getBoundingClientRect().top <= offset) current = section.id;
    });
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
      current = sections[sections.length - 1].id;
    }
    setActiveNav(current);
  }

  if (sections.length) {
    navLinks.forEach(function (link) {
      link.addEventListener('click', function () {
        setActiveNav(link.getAttribute('href').slice(1));
      });
    });
    window.addEventListener('scroll', updateActiveNav, { passive: true });
    window.addEventListener('resize', updateActiveNav);
    updateActiveNav();
  }

  /* ---------- 语言下拉 ---------- */
  var picker = document.querySelector('[data-lang-picker]');

  if (picker) {
    var pickerToggle = picker.querySelector('[data-lang-toggle]');
    var pickerMenu = picker.querySelector('[data-lang-menu]');

    var closePicker = function () {
      picker.classList.remove('is-open');
      pickerToggle.setAttribute('aria-expanded', 'false');
    };

    pickerToggle.addEventListener('click', function (event) {
      event.stopPropagation();
      var open = picker.classList.toggle('is-open');
      pickerToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('click', function (event) {
      if (!picker.contains(event.target)) closePicker();
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') closePicker();
    });

    pickerMenu.addEventListener('click', function (event) {
      if (event.target.closest('a')) closePicker();
    });
  }

  /* ---------- 语言偏好（供更新日志页沿用） ---------- */
  document.querySelectorAll('[data-set-lang]').forEach(function (link) {
    link.addEventListener('click', function () {
      writeStorage(LANG_KEY, link.getAttribute('data-set-lang'));
    });
  });

  /* ---------- 页内锚点：跳转后高亮目标区域 ---------- */
  function flashTarget(id) {
    var target = id && document.getElementById(id);
    if (!target) return;
    target.classList.remove('is-target');
    void target.offsetWidth;
    target.classList.add('is-target');
    window.setTimeout(function () {
      target.classList.remove('is-target');
    }, 1300);
  }

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener('click', function () {
      var id = link.getAttribute('href').slice(1);
      flashTarget(id);
      if (id) setActiveNav(id);
    });
  });

  if (window.location.hash.length > 1) flashTarget(window.location.hash.slice(1));

  /* ---------- 回到顶部 ---------- */
  var toTop = document.querySelector('[data-to-top]');
  if (toTop) {
    var ticking = false;

    function updateToTop() {
      toTop.classList.toggle('is-visible', window.scrollY > 500);
      ticking = false;
    }

    window.addEventListener(
      'scroll',
      function () {
        if (ticking) return;
        ticking = true;
        window.requestAnimationFrame(updateToTop);
      },
      { passive: true }
    );

    toTop.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    updateToTop();
  }
})();

/* ---------- 站内链接带上当前语言参数，目标页据此跳过系统语言检测 ---------- */
(function () {
  var langMap = { 'zh-cn': 'zh', 'zh': 'zh', 'en': 'en', 'ja': 'ja' };
  var lang = langMap[(document.documentElement.getAttribute('lang') || '').toLowerCase()] || 'zh';

  document.querySelectorAll('a[href]').forEach(function (link) {
    var href = link.getAttribute('href');
    if (!href || href.charAt(0) === '#') return;
    if (/^[a-z][a-z0-9+.-]*:/i.test(href) || href.indexOf('//') === 0) return;
    if (link.target === '_blank') return;

    var parts = href.split('#');
    var base = parts[0];
    var hash = parts.length > 1 ? '#' + parts.slice(1).join('#') : '';
    if (!/\.html$/i.test(base.split('?')[0])) return;
    if (/[?&]lang=/.test(base)) return;

    var sep = base.indexOf('?') === -1 ? '?' : '&';
    link.setAttribute('href', base + sep + 'lang=' + lang + hash);
  });
})();

/* ---------- 命令行区域：悬停一键复制 ---------- */
(function () {
  var blocks = document.querySelectorAll('pre.doc-code');
  if (!blocks.length) return;

  var lang = (document.documentElement.getAttribute('lang') || 'zh').toLowerCase();
  var dict = lang.indexOf('ja') === 0
    ? { copy: 'コピー', copied: 'コピーしました' }
    : lang.indexOf('en') === 0
      ? { copy: 'Copy', copied: 'Copied' }
      : { copy: '复制', copied: '已复制' };

  function legacyCopy(text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    try { document.execCommand('copy'); } catch (e) { /* 忽略复制失败 */ }
    document.body.removeChild(area);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).catch(function () { legacyCopy(text); });
    }
    legacyCopy(text);
    return Promise.resolve();
  }

  blocks.forEach(function (pre) {
    var wrap = document.createElement('div');
    wrap.className = 'doc-code-wrap';
    pre.parentNode.insertBefore(wrap, pre);
    wrap.appendChild(pre);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'doc-code-copy';
    btn.textContent = dict.copy;
    btn.setAttribute('aria-label', dict.copy);
    wrap.appendChild(btn);

    var timer = null;
    btn.addEventListener('click', function () {
      copyText(pre.innerText.replace(/\s+$/, '')).then(function () {
        btn.textContent = dict.copied;
        btn.classList.add('is-copied');
        window.clearTimeout(timer);
        timer = window.setTimeout(function () {
          btn.textContent = dict.copy;
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });
  });
})();