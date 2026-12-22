/* Vinhomes Green Paradise Cần Giờ – Ong Phước Khỏe
   Tương tác + chuyển động tinh tế (GSAP). Nếu GSAP không tải được, trang vẫn hiển thị đầy đủ. */
(function () {
  'use strict';

  /* ---------- Cấu hình liên hệ ---------- */
  var ADVISOR_NAME = 'anh Khỏe';
  /* Nếu sau này có dịch vụ nhận form (Google Apps Script, Formspree...), dán địa chỉ vào đây. */
  var LEAD_ENDPOINT = '';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  $('#year').textContent = new Date().getFullYear();

  /* ---------- Header + menu ---------- */
  var header = $('.site-header'), toggle = $('.menu-toggle'), nav = $('#main-nav');
  function setMenu(open) {
    nav.classList.toggle('is-open', open);
    document.body.classList.toggle('menu-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.querySelector('.mt-label').textContent = open ? 'Đóng' : 'Menu';
    document.body.style.overflow = open ? 'hidden' : '';
  }
  toggle.addEventListener('click', function () { setMenu(toggle.getAttribute('aria-expanded') !== 'true'); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') setMenu(false); });
  window.matchMedia('(min-width: 1181px)').addEventListener('change', function (m) { if (m.matches) setMenu(false); });

  var toTop = $('#to-top');
  var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 40); };
  window.addEventListener('scroll', onScroll, { passive: true }); onScroll();

  /* Thanh tiến độ cuộn + đường mốc thời gian */
  var tlEl = $('.tl'), tlItems = $$('.tl li'), spEl = $('.scroll-progress'), ticking = false;
  function progress() {
    ticking = false;
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (spEl) spEl.style.setProperty('--sp', max > 0 ? Math.min(1, window.scrollY / max).toFixed(4) : 0);
    if (tlEl) {
      var r = tlEl.getBoundingClientRect(), line = window.innerHeight * .62;
      tlEl.style.setProperty('--tl', Math.max(0, Math.min(1, (line - r.top - 50) / Math.max(1, r.height - 100))).toFixed(4));
      tlItems.forEach(function (li) { li.classList.toggle('is-passed', li.getBoundingClientRect().top + 50 < line); });
    }
  }
  window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(progress); } }, { passive: true });
  window.addEventListener('resize', progress); progress();
  toTop.addEventListener('click', function () { window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' }); });

  /* Làm nổi mục menu đang xem */
  if ('IntersectionObserver' in window) {
    var links = {};
    $$('a', nav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        var a = links[en.target.id]; if (!a) return;
        if (en.isIntersecting) { $$('a', nav).forEach(function (x) { x.classList.remove('is-current'); x.removeAttribute('aria-current'); }); a.classList.add('is-current'); a.setAttribute('aria-current', 'true'); }
      });
    }, { rootMargin: '-45% 0px -50% 0px' });
    Object.keys(links).forEach(function (id) { var s = document.getElementById(id); if (s) io.observe(s); });
  }

  /* ---------- Thư viện: xem ảnh lớn ---------- */
  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbCap = $('#lb-cap');
  var shots = $$('#gallery button'), lbIndex = 0, lastTrigger = null;
  function showLb(i) {
    lbIndex = (i + shots.length) % shots.length;
    var s = shots[lbIndex];
    lbImg.src = s.dataset.full; lbImg.alt = s.dataset.cap;
    lbCap.textContent = s.dataset.cap + '  ·  ' + (lbIndex + 1) + '/' + shots.length;
  }
  /* Ảnh nở ra từ đúng vị trí ảnh nhỏ (FLIP) */
  function expandFrom(thumb) {
    if (reduceMotion || !lbImg.animate || !thumb) return;
    var from = thumb.getBoundingClientRect();
    var run = function () {
      var to = lbImg.getBoundingClientRect();
      if (!to.width || !from.width) return;
      var dx = from.left + from.width / 2 - (to.left + to.width / 2), dy = from.top + from.height / 2 - (to.top + to.height / 2);
      lbImg.animate([
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + (from.width / to.width) + ')', opacity: .6 },
        { transform: 'none', opacity: 1 }
      ], { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
    };
    if (lbImg.complete && lbImg.naturalWidth) run(); else lbImg.addEventListener('load', run, { once: true });
  }
  shots.forEach(function (s, i) {
    s.addEventListener('click', function () {
      lastTrigger = s; showLb(i);
      if (typeof lb.showModal === 'function') lb.showModal(); else lb.setAttribute('open', '');
      document.body.style.overflow = 'hidden';
      expandFrom($('img', s) || s);
    });
  });

  /* Con trỏ "Xem ảnh" bám theo chuột, trễ nhẹ như có trọng lượng */
  var cur = $('#cursor'), gal = $('#gallery');
  if (cur && gal && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var cx = 0, cy = 0, tx = 0, ty = 0, raf = null;
    var tick = function () {
      cx += (tx - cx) * .2; cy += (ty - cy) * .2;
      cur.style.transform = 'translate3d(' + cx + 'px,' + cy + 'px,0)';
      raf = (Math.abs(tx - cx) > .1 || Math.abs(ty - cy) > .1) ? requestAnimationFrame(tick) : null;
    };
    gal.addEventListener('pointermove', function (e) {
      tx = e.clientX; ty = e.clientY;
      var over = e.target.closest && e.target.closest('button');
      if (!cur.classList.contains('on') && over) { cx = tx; cy = ty; }
      cur.classList.toggle('on', !!over);
      if (!raf) raf = requestAnimationFrame(tick);
    });
    gal.addEventListener('pointerleave', function () { cur.classList.remove('on'); });
    window.addEventListener('scroll', function () { cur.classList.remove('on'); }, { passive: true });
  }
  $('.lb-close').addEventListener('click', function () { lb.close(); });
  $('.lb-prev').addEventListener('click', function () { showLb(lbIndex - 1); });
  $('.lb-next').addEventListener('click', function () { showLb(lbIndex + 1); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowLeft') showLb(lbIndex - 1);
    if (e.key === 'ArrowRight') showLb(lbIndex + 1);
  });
  lb.addEventListener('click', function (e) { if (e.target === lb || e.target.classList.contains('lb-inner')) lb.close(); });
  lb.addEventListener('close', function () { document.body.style.overflow = ''; if (lastTrigger) lastTrigger.focus(); });

  /* ---------- Bản đồ: phóng to / thu nhỏ / kéo ---------- */
  $$('[data-viewer]').forEach(function (v) {
    var stage = $('.viewer-stage', v), img = $('img', stage), zoom = 1;
    function apply(z) {
      var cx = (stage.scrollLeft + stage.clientWidth / 2) / stage.scrollWidth;
      var cy = (stage.scrollTop + stage.clientHeight / 2) / stage.scrollHeight;
      zoom = Math.min(4, Math.max(1, z));
      img.style.width = (zoom * 100) + '%';
      stage.scrollLeft = cx * stage.scrollWidth - stage.clientWidth / 2;
      stage.scrollTop = cy * stage.scrollHeight - stage.clientHeight / 2;
    }
    $$('[data-zoom]', v).forEach(function (b) {
      b.addEventListener('click', function () {
        var a = b.dataset.zoom;
        if (a === 'in') apply(zoom + .75); else if (a === 'out') apply(zoom - .75); else { apply(1); stage.scrollTo(0, 0); }
      });
    });
    stage.addEventListener('keydown', function (e) {
      if (e.key === '+' || e.key === '=') apply(zoom + .75);
      if (e.key === '-') apply(zoom - .75);
    });
    var drag = null;
    stage.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      drag = { x: e.clientX, y: e.clientY, l: stage.scrollLeft, t: stage.scrollTop };
      stage.classList.add('dragging'); stage.setPointerCapture(e.pointerId);
    });
    stage.addEventListener('pointermove', function (e) {
      if (!drag) return;
      stage.scrollLeft = drag.l - (e.clientX - drag.x);
      stage.scrollTop = drag.t - (e.clientY - drag.y);
    });
    function end() { drag = null; stage.classList.remove('dragging'); }
    stage.addEventListener('pointerup', end); stage.addEventListener('pointercancel', end);
  });

  /* ---------- Máy tính khoản vay ---------- */
  var nf = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });
  function money(v) { return v >= 1e9 ? nf.format(v / 1e9) + ' tỷ đồng' : nf.format(v / 1e6) + ' triệu đồng'; }
  var cp = $('#c-price'), cl = $('#c-ltv'), cr = $('#c-rate'), cy = $('#c-years');
  function calc() {
    var price = parseFloat(cp.value) * 1e9, ltv = parseFloat(cl.value) / 100, rate = parseFloat(cr.value) / 100, years = parseInt(cy.value, 10);
    $('#o-price').textContent = nf.format(parseFloat(cp.value)) + ' tỷ đồng';
    $('#o-ltv').textContent = cl.value + '%';
    $('#o-rate').textContent = nf.format(parseFloat(cr.value)) + '%';
    $('#o-years').textContent = years + ' năm';
    var loan = price * ltv, n = years * 12, r = rate / 12, pmt = 0;
    if (loan > 0) pmt = r === 0 ? loan / n : loan * r / (1 - Math.pow(1 + r, -n));
    var total = pmt * n;
    roll('#r-monthly', pmt, function (x) { return x > 0 ? nf.format(x / 1e6) + ' triệu đồng' : '0 đồng'; });
    roll('#r-loan', loan, money);
    roll('#r-own', price - loan, money);
    roll('#r-interest', Math.max(0, total - loan), money);
    roll('#r-total', total, money);
    $('#bar-own').style.flexBasis = ((price - loan) / price * 100) + '%';
    [cp, cl, cr, cy].forEach(function (el) { el.style.setProperty('--p', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); });
  }
  /* Số tiền "chạy" mượt sang giá trị mới thay vì nhảy đột ngột */
  var rolled = {};
  function roll(sel, to, fmt) {
    var el = $(sel), st = rolled[sel] || (rolled[sel] = { v: to, first: true });
    if (!window.gsap || reduceMotion || st.first) { st.first = false; st.v = to; el.textContent = fmt(to); return; }
    gsap.killTweensOf(st);
    gsap.to(st, { v: to, duration: .7, ease: 'power3.out', onUpdate: function () { el.textContent = fmt(st.v); } });
  }
  [cp, cl, cr, cy].forEach(function (el) { el.addEventListener('input', calc); });
  calc();

  /* ---------- Hỏi đáp: mở/đóng trượt mượt ---------- */
  $$('.faq details').forEach(function (d) {
    var sum = $('summary', d), ans = $('.answer', d);
    sum.addEventListener('click', function (e) {
      if (!window.gsap || reduceMotion) return;
      e.preventDefault(); gsap.killTweensOf(ans);
      if (d.open) {
        gsap.to(ans, { height: 0, opacity: 0, duration: .5, ease: 'power3.inOut', onComplete: function () { d.open = false; gsap.set(ans, { clearProps: 'height,opacity' }); } });
      } else {
        d.open = true;
        gsap.fromTo(ans, { height: 0, opacity: 0 }, { height: 'auto', opacity: 1, duration: .7, ease: 'power3.out', clearProps: 'height,opacity' });
      }
    });
  });

  /* ---------- Biểu mẫu liên hệ → Zalo ---------- */
  var form = $('#lead-form'), success = $('#lead-success');
  function setInvalid(id, bad) {
    var f = $(id); f.classList.toggle('invalid', bad); var inp = $('input', f); if (inp) inp.setAttribute('aria-invalid', String(bad));
    if (bad && !reduceMotion) { f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }
  }
  /* Nút gửi hút nhẹ về phía con trỏ (chỉ khi có chuột) */
  var sendBtn = $('button[type="submit"]', form);
  if (sendBtn && !reduceMotion && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    sendBtn.addEventListener('pointermove', function (e) {
      var r = sendBtn.getBoundingClientRect();
      sendBtn.style.transform = 'translate(' + ((e.clientX - r.left - r.width / 2) * .06).toFixed(1) + 'px,' + ((e.clientY - r.top - r.height / 2) * .22).toFixed(1) + 'px)';
    });
    sendBtn.addEventListener('pointerleave', function () { sendBtn.style.transition = 'transform .6s cubic-bezier(.16,1,.3,1)'; sendBtn.style.transform = ''; setTimeout(function () { sendBtn.style.transition = ''; }, 650); });
  }
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = form.name.value.trim();
    var phone = form.phone.value.replace(/[\s.\-()]/g, '');
    var badName = name.length < 2, badPhone = !/^(0|\+84)\d{9}$/.test(phone);
    setInvalid('#f-name', badName); setInvalid('#f-phone', badPhone);
    if (badName || badPhone) { (badName ? form.name : form.phone).focus(); return; }
    var text = 'Chào ' + ADVISOR_NAME + ', tôi là ' + name + '.\n' +
      'Số điện thoại: ' + form.phone.value.trim() + '\n' +
      'Nhu cầu: ' + form.need.value + '\n' +
      'Quan tâm: ' + form.zone.value + '\n' +
      (form.msg.value.trim() ? 'Lời nhắn: ' + form.msg.value.trim() + '\n' : '') +
      '(Gửi từ website Vinhomes Green Paradise Cần Giờ)';
    if (LEAD_ENDPOINT) {
      try { fetch(LEAD_ENDPOINT, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ name: name, phone: form.phone.value.trim(), need: form.need.value, zone: form.zone.value, msg: form.msg.value.trim(), at: new Date().toISOString() }) }); } catch (err) { /* vẫn còn bước Zalo */ }
    }
    $('#lead-preview').textContent = text;
    form.hidden = true; success.classList.add('show'); success.focus();
    $('#lead-zalo').onclick = function () {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).catch(function () {});
    };
  });

  /* Sửa lại thông tin sau khi đã bấm gửi */
  $('#lead-edit').addEventListener('click', function () { success.classList.remove('show'); form.hidden = false; form.name.focus(); });

  /* "Nhờ tôi tính chi tiết": đưa sẵn số liệu vừa tính vào ô lời nhắn */
  var calcCta = $('#tinh-vay a[href="#lien-he"]');
  if (calcCta) calcCta.addEventListener('click', function () {
    var val = function (id) { return $(id).textContent.trim(); };
    success.classList.remove('show'); form.hidden = false;
    form.msg.value = 'Nhờ tính chi tiết khoản vay: căn ' + val('#o-price') + ', vay ' + val('#o-ltv') + ', lãi ' + val('#o-rate') + '/năm, trong ' + val('#o-years') + '.';
  });

  window.gpReady = true;
  /* ---------- Chuyển động GSAP ---------- */
  if (!window.gsap || !window.ScrollTrigger || reduceMotion) { root.classList.remove('has-motion'); return; }
  gsap.registerPlugin(ScrollTrigger);
  var EASE = 'expo.out';

  /* Tách chữ theo từ (giữ nguyên thẻ <em>) để trượt lên từng từ */
  function splitWords(el) {
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), nodes = [], n;
    while ((n = walker.nextNode())) nodes.push(n);
    nodes.forEach(function (t) {
      var frag = document.createDocumentFragment();
      t.textContent.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(' ')); return; }
        var w = document.createElement('span'); w.className = 'w';
        var i = document.createElement('span'); i.textContent = p; w.appendChild(i); frag.appendChild(w);
      });
      t.parentNode.replaceChild(frag, t);
    });
    el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    $$('.w', el).forEach(function (w) { w.setAttribute('aria-hidden', 'true'); });
  }
  $$('[data-split]').forEach(splitWords);

  /* Mở đầu: ảnh hero "thở" ra, tiêu đề trượt lên từng dòng */
  var tl = gsap.timeline({ defaults: { ease: EASE }, paused: true });
  gsap.set('.hero h1 .line > span', { y: 0, yPercent: 112 });
  gsap.set('[data-split] .w > span', { y: 0, yPercent: 112 });
  tl.fromTo('.hero-media img', { scale: 1.2 }, { scale: 1.1, duration: 2.8, ease: 'power2.out' }, 0)
    .fromTo('.hero h1 .line > span', { yPercent: 112 }, { yPercent: 0, duration: 1.5, stagger: .14 }, .25)
    .fromTo('[data-hero]', { opacity: 0, y: 22 }, { opacity: 1, y: 0, duration: 1.1, stagger: .12, clearProps: 'transform' }, .8)
    .to('.site-header', { opacity: 1, duration: 1 }, .9);

  /* Màn chào: chỉ hiện lần đầu trong phiên, kéo lên khi trang đã tải xong rồi mới chạy phần mở đầu */
  var pl = $('#preloader'), seen = false;
  try { seen = sessionStorage.getItem('gp-seen') === '1'; sessionStorage.setItem('gp-seen', '1'); } catch (e) {}
  function finishLoader() {
    if (!pl || pl.classList.contains('is-done')) return;
    gsap.to(pl, { yPercent: -100, duration: .9, ease: 'expo.inOut', onComplete: function () { pl.classList.add('is-done'); } });
    tl.play(.35);
  }
  if (!pl || seen) { if (pl) pl.classList.add('is-done'); tl.play(); }
  else {
    var started = Date.now(), loaded = document.readyState === 'complete';
    var go = function () { setTimeout(finishLoader, Math.max(0, 1200 - (Date.now() - started))); };
    if (loaded) go(); else window.addEventListener('load', go, { once: true });
    setTimeout(finishLoader, 3500);
  }

  /* Ảnh hero trôi nhẹ ngược hướng chuột (chỉ khi có chuột) */
  if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
    var qx = gsap.quickTo('.hero-media', 'x', { duration: 1.2, ease: 'power3.out' }), qy = gsap.quickTo('.hero-media', 'y', { duration: 1.2, ease: 'power3.out' });
    $('.hero').addEventListener('pointermove', function (e) {
      qx(-(e.clientX / window.innerWidth - .5) * 28); qy(-(e.clientY / window.innerHeight - .5) * 18);
    });
  }

  /* Ảnh hero trôi nhẹ khi cuộn (chỉ màn hình lớn) */
  ScrollTrigger.matchMedia({
    '(min-width: 900px)': function () {
      gsap.to('.hero-media img', { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } });
    }
  });

  /* Tiêu đề: từng từ trượt lên khi vào khung nhìn */
  $$('[data-split]').forEach(function (h) {
    gsap.fromTo($$('.w > span', h), { yPercent: 112 }, { yPercent: 0, duration: 1.3, ease: EASE, stagger: .05, scrollTrigger: { trigger: h, start: 'top 88%' } });
  });

  /* Hiện dần nhẹ (không dùng AOS-fade lặp lại: chỉ 18px, một lần) */
  ScrollTrigger.batch('[data-fade]', {
    start: 'top 92%', once: true,
    onEnter: function (els) { gsap.to(els, { opacity: 1, y: 0, duration: 1.1, ease: EASE, stagger: .09, overwrite: true, clearProps: 'transform' }); }
  });

  /* Ảnh: màn che kéo lên + ảnh thu nhỏ về đúng cỡ */
  $$('.reveal-img').forEach(function (box) {
    var im = $('img', box);
    var t = gsap.timeline({ scrollTrigger: { trigger: box, start: 'top 88%' } });
    t.to(box, { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'expo.inOut' })
     .to(im, { scale: 1, duration: 1.8, ease: 'expo.out' }, 0);
  });

  /* Đường kẻ mảnh "vẽ" ra */
  $$('[data-rule]').forEach(function (r) {
    gsap.to(r, { '--rule': 1, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: r, start: 'top 92%' } });
  });
  gsap.fromTo('[data-line]', { scaleY: 0 }, { scaleY: 1, duration: 1.4, ease: 'expo.inOut', scrollTrigger: { trigger: '[data-line]', start: 'top 95%' } });

  /* Chữ ký: "viết" từ trái sang phải, rồi kéo nét gạch chân */
  var signEl = $('#sign');
  if (signEl) {
    gsap.timeline({ scrollTrigger: { trigger: signEl, start: 'top 85%' } })
      .to(signEl, { clipPath: 'inset(-10% 0% -10% 0)', duration: 2.1, ease: 'power2.inOut' })
      .to('.sign-line path', { strokeDashoffset: 0, duration: 1.1, ease: 'power2.out' }, '-=.5');
  }

  /* Chân trang: chữ thương hiệu nổi lên chậm khi cuộn tới */
  var fm = $('.footer-mark span');
  if (fm) gsap.fromTo(fm, { yPercent: 40, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'none', scrollTrigger: { trigger: '.footer-mark', start: 'top 100%', end: 'bottom 100%', scrub: .6 } });

  /* Đếm số */
  $$('[data-count]').forEach(function (el) {
    var end = parseInt(el.dataset.count, 10), o = { v: 0 }, f = new Intl.NumberFormat('vi-VN');
    el.textContent = '0';
    ScrollTrigger.create({
      trigger: el, start: 'top 92%', once: true,
      onEnter: function () { gsap.to(o, { v: end, duration: 2, ease: 'power3.out', onUpdate: function () { el.textContent = f.format(Math.round(o.v)); } }); }
    });
  });

  window.addEventListener('load', function () { ScrollTrigger.refresh(); });
})();



