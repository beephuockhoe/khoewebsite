/* Dùng chung cho gio-hang.html (Cần Giờ) và hoc-mon.html (Hóc Môn), phân biệt bằng data-project ở thẻ body */
(function () {
  'use strict';
  var isHM = document.body.dataset.project === 'hm', ps = new URLSearchParams(location.search);
  /* Đường dẫn cũ tới Hóc Môn trên trang Cần Giờ */
  if (!isHM && (ps.get('khu') === 'h' || location.hash === '#hoc-mon')) { location.replace('hoc-mon.html' + (ps.get('can') ? '?can=' + encodeURIComponent(ps.get('can')) : '')); return; }
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var num = function (v, d) { return new Intl.NumberFormat('vi-VN', { maximumFractionDigits: d == null ? 1 : d }).format(v); };
  function copy(t) { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).catch(function () {}); }
  $('#year').textContent = new Date().getFullYear();
  $('#to-top').addEventListener('click', function () { window.scrollTo({ top: 0, behavior: calm ? 'auto' : 'smooth' }); });

  /* ---------- Menu ---------- */
  var tg = $('.menu-toggle'), nav = $('#main-nav');
  function menu(o) { nav.classList.toggle('is-open', o); document.body.classList.toggle('menu-open', o); tg.setAttribute('aria-expanded', String(o)); $('.mt-label').textContent = o ? 'Đóng' : 'Menu'; document.body.style.overflow = o ? 'hidden' : ''; }
  tg.addEventListener('click', function () { menu(tg.getAttribute('aria-expanded') !== 'true'); });
  $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { menu(false); }); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { menu(false); pick(null); } });
  window.matchMedia('(min-width: 1181px)').addEventListener('change', function (m) { if (m.matches) menu(false); });

  /* ---------- Dữ liệu khu ---------- */
  var CG = [{ n: 'Nhà liền kề', c: '#F5E361' }, { n: 'Biệt thự song lập', c: '#A6A1CF' }, { n: 'Biệt thự đơn lập', c: '#F28FA6' }];
  /* Giá "từ" theo nhóm, giỏ ngày 23/12/2026. Không để giá từng căn trong mã nguồn. */
  var HM = [
    { n: 'Ivy Park, giãn xây, 50 m²', s: 'Ivy Park 50 m²', c: '#A5D6E9', from: 5.9, kind: 'gx' },
    { n: 'Ivy Park, giãn xây, căn góc 70–110 m²', s: 'Ivy Park căn góc', c: '#2F6FA8', from: 10.1, kind: 'gx' },
    { n: 'Global Park, xây sẵn, 50–60 m²', s: 'Global Park 50–60 m²', c: '#F28FA6', from: 6.8, kind: 'th' },
    { n: 'Global Park, xây sẵn, 80 m²', s: 'Global Park 80 m²', c: '#D92E68', from: 8.6, kind: 'th' }
  ];
  var ZONES = {
    a: { name: 'Vịnh Tiên, Cần Giờ', img: 'assets/gh-a.webp', data: 'data/can-gio-a.json', types: CG, legend: 'Loại nhà', ex: 'TL-961' },
    b: { name: 'Vịnh Ngọc, Cần Giờ', img: 'assets/gh-b.webp', data: 'data/can-gio-b.json', types: CG, legend: 'Loại nhà', ex: 'VN48-720' },
    h: { name: 'Saigon Park, Hóc Môn', img: 'assets/gh-h.webp', data: 'data/hoc-mon.json', types: HM, legend: 'Nhóm căn', ex: 'AS79-18' }
  };
  var NOTE = {
    cg: 'Vị trí và diện tích đọc từ bản vẽ tổng mặt bằng của Chủ đầu tư, có thể được điều chỉnh. Bản đồ cho biết căn nằm ở đâu, không xác nhận căn còn hay đã bán. Hãy hỏi tôi để biết tình trạng và giá mới nhất.',
    h: 'Chỉ chấm 38 căn trong giỏ ngày 23/12/2026. Tình trạng căn thay đổi mỗi ngày, hãy hỏi tôi trước khi quyết định.'
  };

  var cv = $('#gh-canvas'), g = cv.getContext('2d'), stage = $('#gh-stage'), load = $('#gh-load'), card = $('#gh-card');
  var Z = null, key = null, view = { x: 0, y: 0, k: 1 }, W = 0, H = 0, fitK = 1, sel = null, raf = 0, anim = null;

  function parse(d) {
    var out = [];
    Object.keys(d.u).forEach(function (s) {
      d.u[s].forEach(function (r) {
        var u = { t: s + '-' + r[0], a: r[1], c: r[2], x: r[3], y: r[4], p: null, w: 26 };
        if (r.length > 5) {
          u.p = []; var mx = 0;
          for (var i = 5; i < r.length; i += 2) { u.p.push(u.x + r[i] / 2, u.y + r[i + 1] / 2); mx = Math.max(mx, Math.abs(r[i])); }
          u.w = mx; /* bề ngang ô nhà, tính bằng điểm ảnh của bản đồ */
        }
        u.q = norm(u.t); out.push(u);
      });
    });
    return out;
  }
  function norm(s) { return s.toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/Đ/g, 'D').replace(/[^A-Z0-9]/g, ''); }

  function open(k, then) {
    if (key === k && Z && Z.units) { if (then) then(); return; }
    key = k; Z = ZONES[k]; pick(null); load.hidden = false; load.textContent = 'Đang mở bản đồ…';
    $$('[data-zone]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.zone === k)); });
    $('#gh-q').placeholder = 'Ví dụ: ' + Z.ex; $('#gh-q').value = ''; $('#gh-hits').textContent = '';
    $('#gh-note').textContent = k === 'h' ? NOTE.h : NOTE.cg;
    $('#gh-filter legend').textContent = Z.legend;
    Z.on = Z.on || Z.types.map(function () { return true; });
    var box = $('#gh-chips'); box.textContent = '';
    Z.types.forEach(function (t, i) {
      var b = document.createElement('button'), dot = document.createElement('i'); b.type = 'button'; dot.style.background = t.c;
      b.appendChild(dot); b.appendChild(document.createTextNode(t.s || t.n)); b.setAttribute('aria-pressed', String(Z.on[i]));
      b.addEventListener('click', function () { Z.on[i] = !Z.on[i]; b.setAttribute('aria-pressed', String(Z.on[i])); if (sel && !Z.on[sel.c]) pick(null); draw(); });
      box.appendChild(b);
    });
    var me = Z;
    var ready = me.ready || (me.ready = Promise.all([
      fetch(me.data).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
      new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = me.img; })
    ]).then(function (v) { me.w = v[0].w; me.h = v[0].h; me.units = parse(v[0]); me.im = v[1]; }));
    ready.then(function () { if (Z !== me) return; load.hidden = true; size(); fit(); if (then) then(); })
      .catch(function () { me.ready = null; if (Z === me) { key = null; load.textContent = 'Chưa mở được bản đồ. Hãy kiểm tra mạng rồi bấm lại tên khu ở trên.'; } });
  }

  /* ---------- Vẽ ---------- */
  function size() {
    var r = stage.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    W = r.width; H = r.height; cv.width = Math.round(W * d); cv.height = Math.round(H * d); g.setTransform(d, 0, 0, d, 0, 0);
  }
  function fit() { fitK = Math.min(W / Z.w, H / Z.h); view.k = fitK; view.x = (W - Z.w * fitK) / 2; view.y = (H - Z.h * fitK) / 2; draw(); }
  var maxK = function () { return key === 'h' ? 3 : key === 'a' ? 7 : 6; };
  function clamp() {
    view.k = Math.max(fitK, Math.min(maxK(), view.k));
    var w = Z.w * view.k, h = Z.h * view.k;
    view.x = w <= W ? (W - w) / 2 : Math.min(W * .3, Math.max(W * .7 - w, view.x));
    view.y = h <= H ? (H - h) / 2 : Math.min(H * .3, Math.max(H * .7 - h, view.y));
  }
  function zoomAt(f, cx, cy) { var k0 = view.k; view.k = Math.max(fitK, Math.min(maxK(), k0 * f)); var r = view.k / k0; view.x = cx - (cx - view.x) * r; view.y = cy - (cy - view.y) * r; draw(); }
  function draw() { if (!raf) raf = requestAnimationFrame(paint); }
  function paint() {
    raf = 0; if (!Z || !Z.units) return; clamp();
    var k = view.k, ox = view.x, oy = view.y, hm = key === 'h';
    g.fillStyle = hm ? '#eef2f4' : '#fff'; g.fillRect(0, 0, W, H);
    g.imageSmoothingQuality = 'high'; g.drawImage(Z.im, ox, oy, Z.w * k, Z.h * k);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    var labels = [];
    Z.units.forEach(function (u) {
      if (!Z.on[u.c]) return;
      var x = u.x * k + ox, y = u.y * k + oy; if (x < -60 || y < -60 || x > W + 60 || y > H + 60) return;
      var px = u.w * k, col = Z.types[u.c].c;
      if (!hm && px > 30 && u.p) {
        g.beginPath(); for (var i = 0; i < u.p.length; i += 2) g[i ? 'lineTo' : 'moveTo'](u.p[i] * k + ox, u.p[i + 1] * k + oy);
        g.closePath(); g.fillStyle = col; g.fill(); g.strokeStyle = '#082C4C'; g.lineWidth = 1; g.stroke();
        labels.push([u, x, y, px]);
      } else {
        var r = hm ? Math.max(7, Math.min(13, 9 * k)) : Math.max(1.3, Math.min(px * .3, 1.4 + (k / fitK - 1) * 1.6, 7));
        if (r < 2) { g.fillStyle = col; g.fillRect(x - r, y - r, r * 2, r * 2); }
        else { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fillStyle = col; g.fill(); g.strokeStyle = '#082C4C'; g.lineWidth = hm ? 2 : r > 3 ? 1.2 : .6; g.stroke(); }
        if (hm && k > .85 || !hm && !u.p && k > 2.4) labels.push([u, x, y + r + 9, 90]);
      }
    });
    /* Nhãn nào đè lên nhãn đã vẽ thì bỏ, căn đang chọn luôn được vẽ trước */
    var used = []; if (sel) labels.sort(function (a, b) { return (b[0] === sel) - (a[0] === sel); });
    labels.forEach(function (l) {
      var f = hm ? 14 : Math.max(9, Math.min(15, l[3] * .2)); g.font = '600 ' + f + 'px "Be Vietnam Pro",Arial,sans-serif';
      var hw = g.measureText(l[0].t).width / 2 + 2, hh = f * .55;
      if (used.some(function (b) { return Math.abs(b[0] - l[1]) < b[2] + hw && Math.abs(b[1] - l[2]) < b[3] + hh; })) return;
      used.push([l[1], l[2], hw, hh]);
      g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 3; g.strokeText(l[0].t, l[1], l[2]); g.fillStyle = '#082C4C'; g.fillText(l[0].t, l[1], l[2]);
      if (!hm && l[3] > 74) { g.font = '400 ' + (f - 2) + 'px "Be Vietnam Pro",Arial,sans-serif'; 
        var ay = l[2] + f + 2, aw = g.measureText(num(l[0].a) + ' m²').width / 2;
        if (!used.some(function (b) { return b[1] !== l[2] && Math.abs(b[0] - l[1]) < b[2] + aw && Math.abs(b[1] - ay) < b[3] + hh; })) { used.push([l[1], ay, aw, hh]); g.fillText(num(l[0].a) + ' m²', l[1], ay); }
      }
    });
    if (sel) {
      var sx = sel.x * k + ox, sy = sel.y * k + oy;
      g.beginPath(); g.arc(sx, sy, Math.max(15, sel.w * k * .62), 0, 6.3); g.strokeStyle = '#fff'; g.lineWidth = 7; g.stroke(); g.strokeStyle = '#D92E68'; g.lineWidth = 3.5; g.stroke();
    }
  }
  /* Đưa căn vào giữa màn hình, chừa chỗ cho thẻ thông tin */
  function fly(u) {
    var small = window.innerWidth <= 900, k1 = Math.min(maxK(), key === 'h' ? 1.3 : Math.max(view.k, 60 / u.w));
    var cx = small ? W / 2 : (W - 340) / 2, cy = small ? H * .24 : H / 2, to = { k: k1, x: cx - u.x * k1, y: cy - u.y * k1 }, a = { k: view.k, x: view.x, y: view.y }, t0 = performance.now();
    cancelAnimationFrame(anim);
    if (calm || document.hidden) { view = to; draw(); return; }
    (function step(t) {
      var p = Math.max(0, Math.min(1, (t - t0) / 600)), e = 1 - Math.pow(1 - p, 3), k = a.k * Math.pow(to.k / a.k, e);
      /* nội suy theo tâm nhìn để không bị giật */
      var c0x = (cx - a.x) / a.k, c0y = (cy - a.y) / a.k, mx = c0x + (u.x - c0x) * e, my = c0y + (u.y - c0y) * e;
      view.k = k; view.x = cx - mx * k; view.y = cy - my * k; draw(); if (p < 1) anim = requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- Thẻ thông tin căn ---------- */
  function row(dl, a, b) { var d = document.createElement('div'), t = document.createElement('dt'), v = document.createElement('dd'); t.textContent = a; v.textContent = b; d.appendChild(t); d.appendChild(v); dl.appendChild(d); }
  function pick(u) {
    sel = u; card.hidden = !u; if (Z && Z.units) draw(); if (!u) return;
    var t = Z.types[u.c], dl = $('#gh-info'); dl.textContent = ''; $('#gh-code').textContent = u.t;
    row(dl, 'Khu', Z.name); row(dl, key === 'h' ? 'Nhóm' : 'Loại nhà', t.s || t.n); row(dl, 'Đất', num(u.a) + ' m²');
    row(dl, 'Giá', t.from ? 'nhóm từ ' + num(t.from) + ' tỷ' : 'Liên hệ');
  }
  $('#gh-x').addEventListener('click', function () { pick(null); cv.focus({ preventScroll: true }); });
  $('#gh-ask').addEventListener('click', function () { if (sel) { copy('Chào anh Khỏe, tôi muốn hỏi giá và tình trạng căn ' + sel.t + ' (' + Z.name + ', ' + num(sel.a) + ' m²).'); $('#gh-copied').textContent = 'Đã chép nội dung. Mở Zalo, dán và bấm gửi.'; } });
  $('#gh-calc').addEventListener('click', function () { if (!sel) return; var t = Z.types[sel.c]; prefill(t.kind || 'cg', t.from, sel.a, sel.t); });

  /* ---------- Chạm, kéo, phóng ---------- */
  function hit(cx, cy) {
    var x = (cx - view.x) / view.k, y = (cy - view.y) / view.k, best = null, bd = 1e9, lim = 22 / view.k;
    for (var i = 0; i < Z.units.length; i++) {
      var u = Z.units[i]; if (!Z.on[u.c]) continue; var d = Math.hypot(u.x - x, u.y - y); if (d > Math.max(lim, u.w)) continue;
      if (u.p && inside(u.p, x, y)) return u;
      if (d < bd && d < lim) { bd = d; best = u; }
    }
    return best;
  }
  function inside(p, x, y) { var c = false; for (var i = 0, j = p.length - 2; i < p.length; j = i, i += 2) if ((p[i + 1] > y) !== (p[j + 1] > y) && x < (p[j] - p[i]) * (y - p[i + 1]) / (p[j + 1] - p[i + 1]) + p[i]) c = !c; return c; }
  var pts = {}, moved = 0, last = null;
  function pos(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function mid() { var a = Object.keys(pts).map(function (i) { return pts[i]; }); return a.length > 1 ? { x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2, d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) } : a[0] ? { x: a[0].x, y: a[0].y, d: 0 } : null; }
  cv.addEventListener('pointerdown', function (e) { if (!Z || !Z.units) return; cancelAnimationFrame(anim); try { cv.setPointerCapture(e.pointerId); } catch (x) {} if (!Object.keys(pts).length) moved = 0; pts[e.pointerId] = pos(e); last = mid(); cv.classList.add('drag'); });
  cv.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return; pts[e.pointerId] = pos(e); var m = mid(); moved += Math.hypot(m.x - last.x, m.y - last.y) + Math.abs(m.d - last.d);
    if (moved > 6) { view.x += m.x - last.x; view.y += m.y - last.y; if (m.d && last.d) zoomAt(m.d / last.d, m.x, m.y); draw(); }
    last = m;
  });
  function up(e) {
    if (!pts[e.pointerId]) return; var p = pts[e.pointerId]; delete pts[e.pointerId]; last = mid(); if (last) return; cv.classList.remove('drag');
    if (e.type === 'pointerup' && moved <= 6) { var u = hit(p.x, p.y); if (u) { pick(u); if (u.w * view.k < 34 || window.innerWidth <= 900) fly(u); } else if (view.k < fitK * 2.2 && !sel) zoomAt(2.2, p.x, p.y); else pick(null); }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  cv.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey || !Z.units) return; e.preventDefault(); var p = pos(e); zoomAt(Math.exp(-e.deltaY * .004), p.x, p.y); }, { passive: false });
  cv.addEventListener('keydown', function (e) {
    if (!Z.units) return; var s = 70, m = { ArrowLeft: [s, 0], ArrowRight: [-s, 0], ArrowUp: [0, s], ArrowDown: [0, -s] }[e.key];
    if (m) { view.x += m[0]; view.y += m[1]; draw(); e.preventDefault(); } else if (e.key === '+' || e.key === '=') zoomAt(1.5, W / 2, H / 2); else if (e.key === '-') zoomAt(1 / 1.5, W / 2, H / 2);
  });
  $$('[data-z]').forEach(function (b) { b.addEventListener('click', function () { if (!Z.units) return; cancelAnimationFrame(anim); if (b.dataset.z === 'fit') { pick(null); fit(); } else zoomAt(b.dataset.z === 'in' ? 1.7 : 1 / 1.7, W / 2, H / 2); }); });
  window.addEventListener('resize', function () { if (Z && Z.units) { var cx = (W / 2 - view.x) / view.k, cy = (H / 2 - view.y) / view.k, full = view.k <= fitK * 1.01; size(); fitK = Math.min(W / Z.w, H / Z.h); if (full) fit(); else { view.x = W / 2 - cx * view.k; view.y = H / 2 - cy * view.k; draw(); } } });
  $$('[data-zone]').forEach(function (b) { b.addEventListener('click', function () { open(b.dataset.zone); }); });

  /* ---------- Tìm mã căn ---------- */
  function go(u) { Z.on[u.c] = true; $$('#gh-chips button')[u.c].setAttribute('aria-pressed', 'true'); pick(u); fly(u); if (window.innerWidth <= 900) { $('#gh-q').blur(); stage.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'end' }); } }
  function find(run) {
    var box = $('#gh-hits'), raw = $('#gh-q').value, q = norm(raw); box.textContent = ''; if (!q || !Z || !Z.units) return;
    var ex = Z.units.filter(function (u) { return u.q === q; }), all = ex.concat(Z.units.filter(function (u) { return u.q !== q && u.q.indexOf(q) === 0; }));
    if (run && (ex.length === 1 || all.length === 1)) { go(all[0]); return; }
    if (!all.length) {
      var p = document.createElement('p'); p.textContent = q.length < 2 ? '' : 'Không thấy mã này ở ' + Z.name + (isHM ? '. Hãy nhắn tôi để kiểm tra.' : '. Hãy thử khu khác hoặc nhắn tôi.'); box.appendChild(p); return;
    }
    all.slice(0, 8).forEach(function (u) { var b = document.createElement('button'); b.type = 'button'; b.textContent = u.t; b.addEventListener('click', function () { $('#gh-q').value = u.t; box.textContent = ''; go(u); }); box.appendChild(b); });
    if (all.length > 8) { var m = document.createElement('p'); m.textContent = 'và ' + num(all.length - 8) + ' căn khác, gõ thêm số để thu hẹp.'; box.appendChild(m); }
  }
  $('#gh-q').addEventListener('input', function () { find(false); });
  $('#gh-search').addEventListener('submit', function (e) { e.preventDefault(); find(true); });

  /* ---------- Danh sách Hóc Môn ---------- */
  if (isHM) fetch(ZONES.h.data).then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    var us = parse(d), box = $('#hm-groups');
    HM.forEach(function (t, i) {
      var a = document.createElement('article'), l = document.createElement('div'), h = document.createElement('h3'), f = document.createElement('p'), list = document.createElement('div'), mine = us.filter(function (u) { return u.c === i; });
      a.className = 'hm-g'; h.textContent = t.n; f.className = 'from'; f.innerHTML = '<small>từ</small> ' + num(t.from) + ' tỷ <small>· ' + mine.length + ' căn</small>'; l.appendChild(h); l.appendChild(f); list.className = 'hm-units';
      mine.sort(function (x, y) { return x.t.localeCompare(y.t, 'vi', { numeric: true }); }).forEach(function (u) {
        var b = document.createElement('button'), n = document.createElement('b'), s = document.createElement('span'); b.type = 'button'; n.textContent = u.t; s.textContent = num(u.a) + ' m²'; b.appendChild(n); b.appendChild(s); b.setAttribute('aria-label', u.t + ', ' + num(u.a) + ' m², xem vị trí trên bản đồ');
        b.addEventListener('click', function () { open('h', function () { $('.gh-viewer').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); go(Z.units.filter(function (v) { return v.t === u.t; })[0]); }); });
        list.appendChild(b);
      });
      a.appendChild(l); a.appendChild(list); box.appendChild(a);
    });
  }).catch(function () { $('#hm-groups').textContent = 'Chưa tải được danh sách. Vui lòng gọi 0945 679 680.'; });

  /* ---------- Bảng tính ----------
     qsd: đơn giá đất không chịu VAT (đ/m²) · kp: tỷ lệ phí bảo trì ước tính trên giá trước VAT */
  var KIND = { cg: { qsd: 5592681, kp: .0046, dep: 3e8 }, gx: { qsd: 9740326, kp: .0053, dep: 3e8, house: 8.5e6 }, th: { qsd: 9740326, kp: .0054, dep: 3e8 } };
  function quote(o) {
    var K = KIND[o.kind], kp, P = o.price;
    if (o.incl) P = (o.price + .1 * o.area * K.qsd) / (1.1 + (o.kpbt != null ? 0 : K.kp)) - (o.kpbt != null ? o.kpbt / 1.1 : 0);
    kp = o.kpbt != null ? o.kpbt : P * K.kp;
    var house = K.house ? K.house * o.floor : 0, base = P - house, up = o.plan === 'loan' ? base * .035 : 0, b = base + up;
    var bl = o.bl ? b * .005 : 0, fast = o.plan === 'fast' ? (b - bl) * .075 : 0, net = b - bl - fast;
    var vat = (net - o.area * K.qsd) * .1, G = net + vat, hv = house * .1, HG = house + hv, r = [], d = K.dep, w = house ? ' tiền đất' : '';
    r.push(['Đặt cọc', 0, d]); r.push(['Ký hợp đồng, đủ 15%' + w, 15, .15 * G - d]);
    if (o.plan === 'std') { r.push(['15%' + w, 30, .15 * G]); r.push(['15%' + w, 75, .15 * G]); r.push(['15%' + w, 135, .15 * G]); r.push(['15%' + w, 195, .15 * G]); if (house) r.push(['25%' + w, 275, .25 * G]); else r.push(['25% và phí bảo trì', 'Khi nhận nhà', .25 * G + kp]); }
    else {
      if (o.plan === 'fast') r.push(['85%' + w, 30, .85 * G]);
      else { r.push(['15%' + w + ', bạn trả', 29, .15 * G]); r.push(['70%' + w + ', ngân hàng trả', 30, .7 * G, 1]); }
      if (!house) r.push(['Phí bảo trì', 'Khi nhận nhà', kp]);
    }
    if (house) {
      r.push(['Tiền xây, đợt 1', 'Sau 18 tháng', .1 * HG + .05 * house]);
      [['2', '18 tháng + 15 ngày'], ['3', '18 tháng + 60 ngày'], ['4', '18 tháng + 120 ngày'], ['5', '18 tháng + 180 ngày']].forEach(function (x) { r.push(['Tiền xây, đợt ' + x[0], x[1], .15 * HG]); });
      r.push(['Tiền xây, đợt cuối và phí bảo trì', 'Nhận nhà', .25 * HG + .05 * hv + kp]);
    }
    return { P: P, up: up, bl: bl, fast: fast, vat: vat + hv, kp: kp, total: G + HG + kp, rows: r, bank: o.plan === 'loan' ? .7 * G : 0, bad: base <= 0 || .15 * G < d };
  }
  window.ghQuote = quote;

  var f = $('#bt-form'), unit = '';
  function rd(id) { var s = $(id).value.trim().replace(/\s/g, ''); if (/^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, ''); return /^\d+([.,]\d+)?$/.test(s) ? parseFloat(s.replace(',', '.')) : NaN; }
  function mon(v) { return v >= 1e9 ? num(v / 1e9, 2) + ' tỷ' : num(v / 1e6, 0) + ' triệu'; }
  function bad(id, b) { $(id).classList.toggle('invalid', b); $('input', $(id)).setAttribute('aria-invalid', String(b)); return b; }
  var lastText = '';
  function calc() {
    var kind = $('#bt-kind').value, plan = f.plan.value, price = rd('#bt-price'), area = rd('#bt-area'), floor = rd('#bt-floor'), rows = $('#bt-rows'), dl = $('#bt-sum');
    $('#bf-floor').hidden = kind !== 'gx';
    if (price >= 1e8) price /= 1e9; /* người dùng gõ đủ số đồng */
    var e1 = bad('#bf-price', !(price >= 1 && price <= 500)), e2 = bad('#bf-area', !(area >= 20 && area <= 5000)), e3 = bad('#bf-floor', kind === 'gx' && !(floor >= 30 && floor <= 3000));
    rows.textContent = ''; dl.textContent = ''; $('#bt-zalo').hidden = true;
    var q = e1 || e2 || e3 ? null : quote({ kind: kind, plan: plan, price: price * 1e9, incl: $('#bt-tax').value === '1', area: area, floor: floor, bl: $('#bt-bl').checked });
    if (!q || q.bad) { $('#bt-total').textContent = '—'; $('#bt-note').textContent = q ? 'Giá quá thấp so với diện tích đã nhập. Vui lòng kiểm tra lại số.' : 'Vui lòng kiểm tra ô được báo đỏ.'; return; }
    $('#bt-zalo').hidden = false; $('#bt-total').textContent = mon(q.total);
    row(dl, 'Giá trước VAT', mon(q.P)); if (q.up) row(dl, 'Cộng 3,5% cho gói hỗ trợ lãi', '+ ' + mon(q.up)); if (q.bl) row(dl, 'Từ chối bảo lãnh', '− ' + mon(q.bl)); if (q.fast) row(dl, 'Ưu đãi trả sớm', '− ' + mon(q.fast));
    row(dl, 'VAT', mon(q.vat)); row(dl, 'Phí bảo trì (ước tính)', mon(q.kp)); if (q.bank) row(dl, 'Bạn cần chuẩn bị', mon(q.total - q.bank));
    var t0 = new Date(), txt = [];
    q.rows.forEach(function (r) {
      var tr = document.createElement('tr'), when = r[1]; if (typeof when === 'number') { var d = new Date(t0); d.setDate(d.getDate() + when); when = d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }); }
      if (r[3]) tr.className = 'bank'; [r[0], when, mon(r[2])].forEach(function (x) { var td = document.createElement('td'); td.textContent = x; tr.appendChild(td); }); rows.appendChild(tr); txt.push('- ' + r[0] + ' (' + when + '): ' + mon(r[2]));
    });
    $('#bt-note').textContent = 'Số tạm tính, làm tròn. Chưa gồm ưu đãi riêng của từng căn hoặc hạng thành viên. ' +
      (kind === 'cg' ? 'Một số quỹ căn có lịch trả nhanh hơn. ' : kind === 'gx' ? 'Tiền xây tính theo 8,5 triệu/m² sàn, mốc trả tính từ ngày Chủ đầu tư ký hợp đồng. ' : '') +
      (plan === 'loan' ? 'Hết 18 tháng, lãi suất theo ngân hàng. Khoản vay cần ngân hàng xét duyệt. ' : '') + 'Con số chính thức theo Chủ đầu tư và hợp đồng.';
    lastText = 'Chào anh Khỏe, nhờ anh kiểm tra bảng tính' + (unit ? ' căn ' + unit : '') + ':\n' + (isHM ? 'Saigon Park Hóc Môn, ' : 'Green Paradise ') + $('#bt-kind').selectedOptions[0].text + ', ' + num(area) + ' m² đất, giá ' + num(price, 3) + ' tỷ (' + $('#bt-tax').selectedOptions[0].text.toLowerCase().replace('vat', 'VAT') + ')\n' + { std: 'Trả theo tiến độ', fast: 'Trả sớm', loan: 'Vay 70%' }[plan] + ', tổng tạm tính ' + mon(q.total) + '\n' + txt.join('\n');
  }
  f.addEventListener('input', calc); f.addEventListener('change', calc);
  $('#bt-price').addEventListener('input', function () { unit = ''; });
  $('#bt-kind').addEventListener('change', function () { unit = ''; var d = { cg: ['18', '100'], gx: ['5,9', '50'], th: ['6,8', '50'] }[this.value]; $('#bt-price').value = d[0]; $('#bt-area').value = d[1]; $('#bt-tax').value = '1'; calc(); });
  $('#bt-zalo').addEventListener('click', function () { copy(lastText); });
  function prefill(kind, from, area, code) {
    unit = code; $('#bt-kind').value = kind; $('#bt-area').value = num(area).replace(/\./g, ''); $('#bt-tax').value = '1';
    if (from) $('#bt-price').value = num(from); if (kind === 'gx') $('#bt-floor').value = area > 60 ? (area > 100 ? '310' : '228') : '150';
    calc(); $('#bang-tinh').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); if (!from) $('#bt-price').focus({ preventScroll: true });
  }
  calc();

  /* Mở đúng khu / căn khi vào bằng đường dẫn, ví dụ gio-hang.html?khu=b&can=VN48-720 hoặc hoc-mon.html?can=AS79-18 */
  var z0 = isHM ? 'h' : ps.get('khu') === 'b' ? 'b' : 'a', c0 = norm(ps.get('can') || '');
  open(z0, c0 ? function () { var u = Z.units.filter(function (v) { return v.q === c0; })[0]; if (u) go(u); } : null);
})();
