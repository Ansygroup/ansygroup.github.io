/* Chatora clinic demo — a small, self-contained Arabic receptionist.
   Reads the clinic facts from the JSON block on the page and answers from them only.
   No network calls, no keys, no storage: everything the visitor types stays in the tab. */
(function () {
  'use strict';
  var el = document.getElementById('clinic-data');
  if (!el) return;
  var C;
  try { C = JSON.parse(el.textContent); } catch (e) { return; }

  /* ---------- Arabic normalisation ---------- */
  function norm(s) {
    return (s || '')
      .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
      .replace(/[أإآٱ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .replace(/ة/g, 'ه')
      .replace(/[ؤئ]/g, 'ء')
      .replace(/[^\u0621-\u064A0-9a-zA-Z\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .toLowerCase();
  }
  function has(t, words) {
    for (var i = 0; i < words.length; i++) if (t.indexOf(words[i]) !== -1) return true;
    return false;
  }
  function hasWord(t, list) {
    var w = t.split(' ');
    for (var i = 0; i < w.length; i++) if (list.indexOf(w[i]) !== -1) return true;
    return false;
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

  /* ---------- answer engine ---------- */
  function priceLines() {
    if (!C.prices || !C.prices.length) return null;
    return C.prices.map(function (p) {
      return '• ' + p.name + ': ' + p.price + (p.note ? ' (' + p.note + ')' : '');
    }).join('\n');
  }
  function servicesLine() {
    return (C.services || []).map(function (s) { return s.name; }).join('، ');
  }
  function hoursLine() {
    return (C.hours || []).map(function (h) { return h[0] + ': ' + h[1]; }).join('\n');
  }
  function addressLine() {
    var out = [C.address];
    var tail = (C.area ? C.area : '') + (C.city ? '، ' + C.city : '');
    if (tail && C.address.indexOf(C.area) === -1) out.push(C.area);
    if (C.city && C.address.indexOf(C.city) === -1) out.push(C.city);
    return out.filter(Boolean).join('، ');
  }
  function phoneLine() {
    return 'التليفون: ' + C.phone + (C.whatsapp ? '\nواتساب: ' + C.whatsapp : '');
  }

  function answer(raw) {
    var t = norm(raw);
    if (!t) return { text: 'اكتب سؤالك وأنا أرد.' };
    var W = t.split(' ');
    if (has(t, ['سلام', 'اهلا', 'هاي', 'هلا', 'صباح', 'مساء', 'السلام عليكم']))
      return { text: pick(['أهلاً بيك في ' + C.shortName + '\nتحب تعرف الخدمات والأسعار، المواعيد، ولا تحجز ميعاد؟',
        'أنا مساعد ' + C.shortName + '. اسألني عن الخدمات، الأسعار، المواعيد أو العنوان.']) };

    if (has(t, ['شكرا', 'متشكر', 'تسلم', 'ميرسي'])) return { text: 'العفو، تحت أمرك في أي وقت.' };
    if (has(t, ['باي', 'سلام عليكم ورحمه', 'مع السلامه'])) return { text: 'في رعاية الله، ونستناك في ' + C.shortName + '.' };

    if (has(t, ['طوارئ', 'نزيف', 'بيوجعني', 'بتوجعني', 'ضرسي بيوجعني']) || hasWord(t, ['وجع', 'الم', 'كسر', 'ورم', 'مكسور']))
      return { text: 'الحالات الطارئة بنستقبلها، بس الأفضل تكلمنا الأول نتأكد إن العيادة جاهزة ونوجّهك بسرعة.\n' + phoneLine(),
        chips: ['احجز ميعاد', 'المواعيد'] };

    if (has(t, ['سعر', 'اسعار', 'بكام', 'تكلفه', 'ثمن', 'فلوس', 'رخيص', 'غالي']) || hasWord(t, ['كام', 'بكم'])) {
      var p = priceLines();
      if (p) return { text: 'الأسعار عندنا واضحة:\n' + p + '\n\nأي خدمة تانية مش في القايمة، اسألني عنها.', chips: ['احجز ميعاد', 'المواعيد'] };
      return { text: 'الأسعار بتتحدد بعد الكشف لأن كل حالة مختلفة، والكشف نفسه ' + (C.checkup || 'بيتقالك قبل ما تبدأ') + '.\n' + phoneLine(), chips: ['الخدمات', 'احجز ميعاد'] };
    }

    if (has(t, ['مواعيد العمل', 'بتفتح', 'بتقفل', 'مفتوح', 'اجازه', 'الجمعه', 'بعد الضهر', 'بليل', '24 ساعه', 'فاتحه', 'مفتوحه']) || hasWord(t, ['امتي', 'مواعيد', 'ساعات', 'ساعه', 'وقت', 'تفتحوا', 'تقفلوا', 'فاتحه', 'مفتوحه', '24'])) {
      return { text: hoursLine() + '\n\nالحجز المسبق بيضمن إنك تدخل في ميعادك.', chips: ['احجز ميعاد', 'العنوان'] };
    }

    if (has(t, ['عنوان', 'فين', 'مكان', 'لوكيشن', 'فرع', 'خريطه', 'اوصل'])) {
      return { text: 'العنوان: ' + addressLine() + (C.landmark ? '\n' + C.landmark : ''), chips: ['المواعيد', 'احجز ميعاد'], link: C.mapsUrl ? { href: C.mapsUrl, label: 'افتح الموقع على الخريطة' } : null };
    }

    if (has(t, ['احجز', 'ميعاد', 'موعد', 'متاح', 'فاضي', 'اقرب ميعاد']) || hasWord(t, ['حجز', 'حجزلي', 'نحجز'])) return { startBooking: true };

    if (has(t, ['دكتور', 'طبيب', 'مين بيعالج', 'الاطباء', 'فريق'])) {
      if (C.doctors && C.doctors.length) return { text: 'الفريق: ' + C.doctors.join(' — ') + '.', chips: ['احجز ميعاد'] };
      return { text: 'الفريق الطبي كامل موجود في العيادة، وأقدر أحجزلك مع أول دكتور متاح.', chips: ['احجز ميعاد'] };
    }

    if (has(t, ['تليفون', 'رقم', 'اتصال', 'اتصل', 'واتس', 'كلم'])) return { text: phoneLine(), chips: ['احجز ميعاد'] };

    if (has(t, ['تقسيط', 'دفع', 'فيزا', 'كاش', 'تامين', 'انستاباي', 'فاليو']))
      return { text: C.payment ? C.payment : 'الدفع كاش أو بالكارت، وتقدر تسأل عن التقسيط وقت الحجز.', chips: ['الأسعار'] };

    if (has(t, ['خدم', 'بتعملوا', 'علاج', 'تبييض', 'تنظيف', 'تقويم', 'زرع', 'زراعه', 'فينير', 'حشو', 'عصب', 'خلع', 'اطفال', 'تركيب', 'تجميل', 'جير'])) {
      var s = servicesLine();
      if (s) return { text: 'بنشتغل في: ' + s + '.\nلو عايز تفاصيل خدمة معينة أو سعرها، اكتب اسمها.', chips: ['الأسعار', 'احجز ميعاد'] };
    }

    /* per-service detail match */
    var svc = (C.services || []).filter(function (s) { return t.indexOf(norm(s.name).split(' ')[0]) !== -1 && norm(s.name).split(' ')[0].length > 3; })[0];
    if (svc) return { text: svc.name + ': ' + svc.desc + (svc.price ? '\nالسعر: ' + svc.price : ''), chips: ['احجز ميعاد', 'المواعيد'] };

    /* closest FAQ question */
    var faqs = C.faqs || [];
    var best = null, bestScore = 0;
    faqs.forEach(function (f) {
      var qw = norm(f.q).split(' ');
      var score = qw.filter(function (w) { return w.length > 2 && W.indexOf(w) !== -1; }).length;
      if (score > bestScore) { bestScore = score; best = f; }
    });
    if (best && bestScore >= 2) return { text: best.a, chips: ['احجز ميعاد', 'المواعيد'] };

    return { text: 'المعلومة دي مش عندي للأسف، ومش هخمّن فيها. أقدر أوصلك بالعيادة على ' + C.phone + ' أو أحجزلك ميعاد وأخليهم يردوا عليك.',
      chips: ['احجز ميعاد', 'التليفون'] };
  }

  /* ---------- chat UI ---------- */
  var panel, log, input, chipsBox, sendBtn, bubble;
  var state = { booking: false, step: 0, data: {} };

  function addMsg(text, who, extra) {
    var row = document.createElement('div');
    row.className = 'dc-row ' + who;
    var b = document.createElement('div');
    b.className = 'dc-bubble';
    b.textContent = text;
    row.appendChild(b);
    log.appendChild(row);
    if (extra && extra.link) {
      var a = document.createElement('a');
      a.className = 'dc-link';
      a.href = extra.link.href; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = extra.link.label;
      row.appendChild(a);
    }
    if (extra && extra.chips) renderChips(extra.chips);
    log.scrollTop = log.scrollHeight;
  }
  function renderChips(list) {
    chipsBox.innerHTML = '';
    (list || []).forEach(function (c) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'dc-chip'; b.textContent = c;
      b.addEventListener('click', function () { send(c); });
      chipsBox.appendChild(b);
    });
  }
  function typing(cb) {
    var row = document.createElement('div');
    row.className = 'dc-row bot';
    row.innerHTML = '<div class="dc-bubble dc-typing"><i></i><i></i><i></i></div>';
    log.appendChild(row); log.scrollTop = log.scrollHeight;
    setTimeout(function () { row.remove(); cb(); }, 420);
  }

  function bookingReply(txt) {
    var s = state;
    if (s.step === 1) { s.data.name = txt.slice(0, 60); s.step = 2; return 'تمام يا ' + s.data.name + ' 🌿 رقم الموبايل للتواصل؟'; }
    if (s.step === 2) {
      var digits = (txt.match(/[0-9\u0660-\u0669]{8,}/) || [])[0];
      if (!digits) return 'محتاج رقم موبايل صحيح عشان العيادة تأكد الميعاد (١١ رقم مثلاً).';
      s.data.phone = txt.slice(0, 30); s.step = 3; return 'آخر حاجة: تحب تيجي إمتى؟ (مثلاً: بكرة بعد الضهر، أو السبت الساعة ٧)';
    }
    if (s.step === 3) {
      s.data.when = txt.slice(0, 80); s.step = 4;
      return 'تم تسجيل طلب حجز:\n• الاسم: ' + s.data.name + '\n• الموبايل: ' + s.data.phone + '\n• الوقت المطلوب: ' + s.data.when +
        '\n\nالعيادة هتأكد الميعاد على رقمك. (دي نسخة تجريبية — الطلب مش متبعت لأي حد.)';
    }
    return null;
  }

  function send(text) {
    if (!text || !text.trim()) return;
    addMsg(text, 'user');
    input.value = '';
    chipsBox.innerHTML = '';
    typing(function () {
      if (state.booking && state.step < 4) {
        var r = bookingReply(text);
        if (r) { addMsg(r, 'bot', state.step === 4 ? { chips: ['المواعيد', 'العنوان'] } : null); return; }
      }
      var a = answer(text);
      if (a.startBooking) {
        state.booking = true; state.step = 1;
        addMsg('تحب تحجز 👌\nابعتلي اسمك الأول.', 'bot');
        return;
      }
      addMsg(a.text, 'bot', { chips: a.chips, link: a.link });
    });
  }

  function build() {
    bubble = document.createElement('button');
    bubble.type = 'button'; bubble.className = 'dc-fab'; bubble.setAttribute('aria-label', 'اسأل مساعد العيادة');
    bubble.innerHTML = '<span class="dc-fab-dot"></span><span>اسأل العيادة</span>';

    panel = document.createElement('section');
    panel.className = 'dc-panel'; panel.setAttribute('aria-hidden', 'true');
    panel.innerHTML =
      '<header class="dc-head"><div class="dc-head-txt"><strong>مساعد ' + C.shortName + '</strong>' +
      '<small>يرد في أي وقت — نسخة تجريبية</small></div>' +
      '<button type="button" class="dc-close" aria-label="اقفل"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M18 6 6 18M6 6l12 12"/></svg></button></header>' +
      '<div class="dc-log" role="log" aria-live="polite"></div>' +
      '<div class="dc-chips"></div>' +
      '<form class="dc-form"><input class="dc-input" type="text" autocomplete="off" placeholder="اكتب سؤالك…" aria-label="رسالتك"><button class="dc-send" type="submit" aria-label="ابعت">ابعت</button></form>';

    document.body.appendChild(bubble);
    document.body.appendChild(panel);
    log = panel.querySelector('.dc-log');
    chipsBox = panel.querySelector('.dc-chips');
    input = panel.querySelector('.dc-input');
    sendBtn = panel.querySelector('.dc-send');

    panel.querySelector('.dc-close').addEventListener('click', close);
    panel.querySelector('.dc-form').addEventListener('submit', function (e) { e.preventDefault(); send(input.value); });
    bubble.addEventListener('click', open);

    addMsg('أنا مساعد ' + C.shortName + '.\nاسألني عن الخدمات، الأسعار، المواعيد، العنوان، أو احجز ميعاد.', 'bot',
      { chips: ['الخدمات والأسعار', 'المواعيد', 'العنوان', 'احجز ميعاد'] });
  }

  function open() {
    panel.classList.add('on'); panel.setAttribute('aria-hidden', 'false');
    bubble.classList.add('hide');
    setTimeout(function () { input.focus(); }, 250);
  }
  function close() {
    panel.classList.remove('on'); panel.setAttribute('aria-hidden', 'true');
    bubble.classList.remove('hide');
  }

  document.querySelectorAll('[data-open-chat]').forEach(function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); open(); });
  });
  document.querySelectorAll('[data-faq-q]').forEach(function (q) {
    q.addEventListener('click', function () {
      var a = q.nextElementSibling;
      var on = q.getAttribute('aria-expanded') === 'true';
      q.setAttribute('aria-expanded', on ? 'false' : 'true');
      a.hidden = on;
    });
  });

  build();
})();
