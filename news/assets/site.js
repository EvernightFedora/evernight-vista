(function () {
  'use strict';

  var article = document.querySelector('.article');
  var toc = document.querySelector('.toc');
  if (!article || !toc) return;

  var list = toc.querySelector('.toc-list');
  var heads = Array.prototype.slice.call(article.querySelectorAll('h2'));
  if (!list || !heads.length) {
    toc.style.display = 'none';
    return;
  }

  // 为每个章节补 id，并据此生成目录条目
  var links = heads.map(function (head, index) {
    if (!head.id) head.id = 'chapter-' + (index + 1);

    var item = document.createElement('li');
    var link = document.createElement('a');
    link.href = '#' + head.id;
    link.textContent = head.textContent.trim();
    item.appendChild(link);
    list.appendChild(item);
    return link;
  });

  // 移动端展开 / 收起
  var toggle = toc.querySelector('.toc-toggle');
  if (toggle) {
    toggle.addEventListener('click', function () {
      var open = toc.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  // 目录点击：平滑滚动到标题正下方（避开吸顶导航），并立即高亮所点条目。
  // 不使用默认的 hash 跳转，避免每次点目录都产生历史记录，
  // 这样浏览器的前进/后退始终按页面前进或返回。
  var header = document.querySelector('.site-header');
  var lockIndex = null;

  function releaseLock() {
    lockIndex = null;
  }

  list.addEventListener('click', function (event) {
    var link = event.target.closest('a[href^="#"]');
    if (!link) return;
    event.preventDefault();

    var hash = link.getAttribute('href');
    var target = document.getElementById(hash.slice(1));
    if (!target) return;

    var offset = (header ? header.offsetHeight : 0) + 16;
    var top = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top: Math.max(top, 0), behavior: 'smooth' });

    // 平滑滚动期间固定高亮所点条目，避免途经其他章节时指示器跳动
    lockIndex = links.indexOf(link);
    updateActive();

    history.replaceState(null, '', hash);

    if (toggle) {
      toc.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }
  });

  // 用户主动滚动后解除锁定，恢复按滚动位置联动
  ['wheel', 'touchstart', 'mousedown', 'keydown'].forEach(function (type) {
    window.addEventListener(type, releaseLock, { passive: true });
  });

  // 滚动高亮当前章节
  var activeIndex = -1;
  function updateActive() {
    var offset = (header ? header.offsetHeight : 0) + 16;
    var current;
    if (lockIndex !== null) {
      current = lockIndex;
    } else {
      current = 0;
      for (var i = 0; i < heads.length; i++) {
        if (heads[i].getBoundingClientRect().top <= offset) current = i;
      }
      // 已滚到页面底部时，末尾章节无法顶到参考线，直接高亮最后一章
      var atBottom =
        window.innerHeight + window.pageYOffset >= document.documentElement.scrollHeight - 2;
      if (atBottom) current = heads.length - 1;
    }
    if (current === activeIndex) return;
    activeIndex = current;
    links.forEach(function (link, i) {
      link.classList.toggle('is-active', i === current);
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      updateActive();
      ticking = false;
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  updateActive();
})();

/* ---------- 语言偏好（供语言跳转页沿用） ---------- */
document.querySelectorAll('[data-set-lang]').forEach(function (link) {
  link.addEventListener('click', function () {
    try {
      localStorage.setItem('ev-lang-manual', link.getAttribute('data-set-lang'));
    } catch (e) {
      /* 隐私模式下忽略写入失败 */
    }
  });
});

/* ---------- 主题切换：亮色 / 暗色 / 跟随系统 ---------- */
(function () {
  var THEME_KEY = 'ev-theme';
  var root = document.documentElement;
  var toggleButtons = document.querySelectorAll('[data-theme-toggle]');

  function systemTheme() {
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  function readThemeMode() {
    var saved = null;
    try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
    return saved === 'light' || saved === 'dark' ? saved : 'auto';
  }

  function applyTheme(mode, persist) {
    var theme = mode === 'auto' ? systemTheme() : mode;
    root.setAttribute('data-theme', theme);
    root.setAttribute('data-theme-mode', mode);
    toggleButtons.forEach(function (btn) {
      btn.setAttribute('aria-pressed', theme === 'dark' ? 'true' : 'false');
    });
    if (persist) {
      try { localStorage.setItem(THEME_KEY, mode); } catch (e) { /* 隐私模式下忽略写入失败 */ }
    }
  }

  var cycle = { light: 'dark', dark: 'auto', auto: 'light' };

  applyTheme(readThemeMode(), false);

  toggleButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      applyTheme(cycle[readThemeMode()] || 'light', true);
    });
  });

  /* 处于跟随系统状态时，实时响应系统亮暗色变化 */
  if (window.matchMedia) {
    var query = window.matchMedia('(prefers-color-scheme: dark)');
    var onSystemTheme = function () {
      if (readThemeMode() === 'auto') applyTheme('auto', false);
    };
    if (query.addEventListener) query.addEventListener('change', onSystemTheme);
    else if (query.addListener) query.addListener(onSystemTheme);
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