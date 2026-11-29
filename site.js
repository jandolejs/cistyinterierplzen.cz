/* Čistý interiér – sdílený skript: konverze Google Ads, galerie, popup se slevou při odchodu, odeslání poptávky. */
(function () {
  var ADS = "AW-18550688496";
  function conversion(label) {
    if (typeof window.gtag === "function") window.gtag("event", "conversion", { send_to: ADS + "/" + label });
  }

  // Umami události
  function track(name, data) {
    if (window.umami && typeof window.umami.track === "function") window.umami.track(name, data);
  }

  // Konverze: klik na telefon (všechny tel: odkazy)
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="tel:"]');
    if (a) {
      conversion("8b8lCKbpnLAdEPCV1I1F");
      var where = a.closest("header") ? "hlavicka" : a.closest("footer") ? "paticka" : a.closest(".contact") ? "kontakt" : "obsah";
      track("phone_number_clicked", { page: location.pathname, place: where, number: a.getAttribute("href").replace("tel:", "") });
    }
  });

  // Ukázky prací: kliknutí na auto nebo fotku otevře galerii
  var lb = document.getElementById("lightbox");
  if (lb && lb.showModal) {
    var lbImg = lb.querySelector("img"), lbCap = lb.querySelector("figcaption"), set = [], cur = 0;
    var show = function (i) {
      cur = (i + set.length) % set.length;
      var a = set[cur], img = a.querySelector("img");
      lbImg.src = a.href; lbImg.alt = img.alt;
      lbCap.textContent = img.alt + " (" + (cur + 1) + "/" + set.length + ")";
    };
    var open = function (key, i) {
      set = Array.prototype.slice.call(document.querySelectorAll('.work-photo[data-gallery="' + key + '"]'));
      if (!set.length) return;
      show(i || 0); lb.showModal(); track("gallery_opened", { car: key, page: location.pathname });
    };
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest(".work-photo");
      if (a) { e.preventDefault(); var g = a.getAttribute("data-gallery"); var all = document.querySelectorAll('.work-photo[data-gallery="' + g + '"]'); open(g, Array.prototype.indexOf.call(all, a)); return; }
      var b = e.target.closest && e.target.closest(".work-open");
      if (b) open(b.getAttribute("data-open"), 0);
    });
    lb.querySelector(".lb-prev").addEventListener("click", function () { show(cur - 1); });
    lb.querySelector(".lb-next").addEventListener("click", function () { show(cur + 1); });
    lb.querySelector(".lb-close").addEventListener("click", function () { lb.close(); });
    lb.addEventListener("click", function (e) { if (e.target === lb) lb.close(); });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });
    var sx = null;
    lb.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener("touchend", function (e) {
      if (sx === null) return; var dx = e.changedTouches[0].clientX - sx; sx = null;
      if (Math.abs(dx) > 40) show(cur + (dx < 0 ? 1 : -1));
    });
  }

  // Popup při odchodu z webu: sleva 10 % (KUPON10) za telefon – zavoláme a domluvíme se.
  // Počítač: myš vyjede nahoru z okna. Mobil: rychlý posun nahoru po delším čtení. Nejvýš 2× za den, po odeslání už nikdy.
  (function () {
    var KEY = "ci_kupon", COUPON = "KUPON10";
    if (/^\/objednavka/.test(location.pathname) || !window.HTMLDialogElement) return;
    var st = {};
    try { st = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (err) { /* ignore */ }
    var today = new Date().toDateString();
    if (st.day !== today) { st.day = today; st.count = 0; }
    if (st.done || st.count >= 2) return;
    var save = function () { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (err) { /* ignore */ } };
    var start = Date.now(), dlg = null, opened = false;

    function build() {
      dlg = document.createElement("dialog");
      dlg.className = "kupon";
      dlg.setAttribute("aria-labelledby", "k-title");
      dlg.innerHTML =
        '<form class="order kupon-form" novalidate>' +
        '<button type="button" class="kupon-x" aria-label="Zavřít">×</button>' +
        '<p class="eyebrow">Než odejdete</p>' +
        '<h3 id="k-title">Sleva 10 % na čištění</h3>' +
        '<p class="kupon-text">Nechte nám číslo. Zavoláme vám, domluvíme termín a s kuponem <strong>' + COUPON + '</strong> dostanete slevu 10 %.</p>' +
        '<div class="field"><label for="k-phone">Telefon</label><input id="k-phone" name="phone" type="tel" autocomplete="tel" required placeholder="např. 777 123 456"></div>' +
        '<div class="hp" aria-hidden="true"><label for="k-web">Nevyplňujte</label><input id="k-web" name="web" tabindex="-1" autocomplete="off"></div>' +
        '<button class="btn btn-primary" type="submit">Chci slevu 10 %</button>' +
        '<p class="form-status" role="status" aria-live="polite"></p>' +
        '<button type="button" class="kupon-no">Ne, děkuji</button>' +
        '</form>';
      document.body.appendChild(dlg);
      var f = dlg.querySelector("form"), phone = f.elements.phone, status = f.querySelector(".form-status"), btn = f.querySelector('[type="submit"]');
      var sid = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(16).slice(2);
      var close = function (how) { dlg.close(); track("kupon_closed", { how: how, page: location.pathname }); };
      dlg.querySelector(".kupon-x").addEventListener("click", function () { close("x"); });
      dlg.querySelector(".kupon-no").addEventListener("click", function () { close("ne"); });
      dlg.addEventListener("click", function (e) { if (e.target === dlg) close("mimo"); });
      f.addEventListener("submit", async function (e) {
        e.preventDefault();
        if (f.elements.web.value) return; // spam bot
        var ok = phone.value.replace(/\D/g, "").length >= 9;
        phone.setAttribute("aria-invalid", !ok);
        if (!ok) { status.textContent = "Zadejte prosím telefon (aspoň 9 číslic)."; status.className = "form-status err"; phone.focus(); return; }
        btn.disabled = true; status.textContent = "Odesílám…"; status.className = "form-status";
        track("kupon_submited", { phone: phone.value.trim().slice(0, 40), page: location.pathname });
        try {
          // stejná cesta jako poptávka na kutilhonza.cz: WordPress založí zakázku v Kutil appce + pošle Telegram
          var r = await fetch("https://kutilhonza.cz/wp-json/kutil/v1/poptavka", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              form: "cisty-interier-kupon", phone: phone.value, page: location.href, submission_id: "ci-" + sid,
              message: "Čistý interiér – " + COUPON + "% (sleva 10 % z popupu na webu). Zavolat a domluvit čištění, slevu uplatnit v ceně."
            })
          });
          if (!r.ok) throw new Error(r.status);
          st.done = Date.now(); save();
          conversion("K-dzCKPpnLAdEPCV1I1F");
          track("kupon_delivered", { page: location.pathname });
          f.innerHTML = '<button type="button" class="kupon-x" aria-label="Zavřít">×</button>' +
            '<p class="eyebrow">Hotovo</p><h3 id="k-title">Váš kupon: ' + COUPON + '</h3>' +
            '<p class="kupon-text">Brzy vám zavoláme a domluvíme termín. Sleva 10 % už je u vás poznamenaná, kód si můžete pro jistotu zmínit i do telefonu.</p>' +
            '<button type="button" class="btn btn-primary kupon-ok">Super, díky</button>';
          f.querySelector(".kupon-x").addEventListener("click", function () { dlg.close(); });
          f.querySelector(".kupon-ok").addEventListener("click", function () { dlg.close(); });
        } catch (err) {
          track("kupon_failed", { page: location.pathname, error: String(err && err.message || err) });
          status.textContent = "Nepodařilo se odeslat. Zavolejte nám prosím na +420 722 297 759 a řekněte si o slevu " + COUPON + ".";
          status.className = "form-status err";
          btn.disabled = false;
        }
      });
    }

    function open(trigger) {
      if (opened || Date.now() - start < 5000) return;
      var other = document.querySelector("dialog[open]");
      if (other) return; // galerie je otevřená
      opened = true;
      st.count = (st.count || 0) + 1; save();
      build();
      dlg.showModal();
      if (trigger === "mys") dlg.querySelector("#k-phone").focus(); // na mobilu bez klávesnice hned
      track("kupon_shown", { trigger: trigger, page: location.pathname });
    }

    if (window.matchMedia && matchMedia("(pointer: fine)").matches) {
      document.addEventListener("mouseout", function (e) {
        if (!e.relatedTarget && e.clientY <= 0) open("mys");
      });
    } else {
      var lastY = window.scrollY, lastT = Date.now(), maxY = 0;
      window.addEventListener("scroll", function () {
        var y = window.scrollY, t = Date.now();
        maxY = Math.max(maxY, y);
        // rychle nahoru (> 1,5 px/ms) poté, co člověk sjel aspoň o 1,5 obrazovky, a je na stránce aspoň 10 s
        if (y < lastY && maxY > 1.5 * window.innerHeight && (lastY - y) / Math.max(t - lastT, 1) > 1.5 && t - start > 10000) open("scroll");
        lastY = y; lastT = t;
      }, { passive: true });
    }
  })();

  // Poptávkový formulář (jen na stránkách, kde je)
  var form = document.getElementById("order-form");
  if (!form) return;
  var status = document.getElementById("f-status");
  var submit = document.getElementById("f-submit");
  var setStatus = function (text, cls) { status.textContent = text; status.className = "form-status " + (cls || ""); };

  // Předvyplnění balíčku z odkazu, např. /objednavka?balicek=zaklad
  try {
    var pick = new URLSearchParams(location.search).get("balicek");
    var sel = form.elements["package"];
    var plain = function (s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase(); };
    if (pick && sel) {
      for (var i = 0; i < sel.options.length; i++) {
        if (plain(sel.options[i].text).indexOf(plain(pick)) === 0) { sel.selectedIndex = i; break; }
      }
    }
  } catch (err) { /* ignore */ }

  /* Poptávka se posílá na Cloudflare Worker (/api/poptavka), který ji přepošle do Telegramu. */
  form.addEventListener("submit", async function (e) {
    e.preventDefault();
    var fd = new FormData(form);
    var d = Object.fromEntries(fd);
    d.extras = fd.getAll("extras").join(", ");
    if (d.extras) d.place = "Doplňky: " + d.extras + (d.place ? "\n" + d.place : "");
    if (d.web) return; // spam bot
    var name = form.elements.name, phone = form.elements.phone;
    var nameOk = !!d.name.trim(), phoneOk = d.phone.replace(/\D/g, "").length >= 9;
    name.setAttribute("aria-invalid", !nameOk);
    phone.setAttribute("aria-invalid", !phoneOk);
    if (!nameOk || !phoneOk) {
      setStatus("Vyplňte prosím jméno a telefon, ať vám můžeme zavolat.", "err");
      (nameOk ? phone : name).focus();
      return;
    }
    submit.disabled = true;
    setStatus("Odesílám…");
    // Záloha poptávky do Umami (odesílá se ještě před Workerem, takže zůstane i při chybě)
    var cut = function (v) { return String(v || "").trim().slice(0, 500); };
    track("poptavka_submited", {
      name: cut(d.name), phone: cut(d.phone), car: cut(d.car), package: cut(d["package"]), extras: cut(d.extras),
      place: cut(d.place), page: location.pathname
    });
    try {
      var r = await fetch("/api/poptavka", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(d)
      });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      conversion("K-dzCKPpnLAdEPCV1I1F");
      track("poptavka_delivered", { page: location.pathname });
      setStatus("Děkujeme, poptávka odešla. Ozveme se vám co nejdřív.", "ok");
    } catch (err) {
      track("poptavka_failed", { page: location.pathname, error: String(err && err.message || err) });
      setStatus("Poptávku se nepodařilo odeslat. Zavolejte nám prosím na +420 722 297 759.", "err");
    } finally {
      submit.disabled = false;
    }
  });
})();
