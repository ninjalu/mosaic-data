/* Booking widget - shared by brightmerehq.com/book and getmymargin.com/book.
 * Source of truth: ~/luluo/booking-engine/widget/booking-widget.js
 * (copy into each site with scripts/sync-widget.sh; do not edit the copies).
 *
 * Mount: <div id="booking" data-api="/api/booking"
 *          data-intro-desc="..." data-call-desc="..."></div>
 * Styling comes from the host page through --bk-* CSS variables.
 */
(function () {
  "use strict";
  var root = document.getElementById("booking");
  if (!root) return;
  var API = root.getAttribute("data-api") || "/api/booking";
  var visitorTz = (Intl.DateTimeFormat().resolvedOptions().timeZone) || "Europe/London";

  var TYPES = [
    { id: "intro", minutes: 20, label: "20-minute intro", desc: root.getAttribute("data-intro-desc") || "" },
    { id: "call", minutes: 30, label: "30-minute call", desc: root.getAttribute("data-call-desc") || "" },
  ];
  var state = { type: null, slots: [], day: null, slot: null, loading: false, error: "" };

  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (k === "class") n.className = attrs[k];
      else if (k === "text") n.textContent = attrs[k];
      else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]);
      else if (attrs[k] !== false && attrs[k] != null) n.setAttribute(k, attrs[k] === true ? "" : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === "string" ? document.createTextNode(c) : c); });
    return n;
  }
  var fmtDayKey = new Intl.DateTimeFormat("en-CA", { timeZone: visitorTz, year: "numeric", month: "2-digit", day: "2-digit" });
  var fmtDow = new Intl.DateTimeFormat("en-GB", { timeZone: visitorTz, weekday: "short" });
  var fmtDate = new Intl.DateTimeFormat("en-GB", { timeZone: visitorTz, day: "numeric", month: "short" });
  var fmtTime = new Intl.DateTimeFormat("en-GB", { timeZone: visitorTz, hour: "2-digit", minute: "2-digit" });
  var fmtLong = new Intl.DateTimeFormat("en-GB", { timeZone: visitorTz, weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });

  function groupByDay(slots) {
    var days = {}, order = [];
    slots.forEach(function (s) {
      var k = fmtDayKey.format(new Date(s));
      if (!days[k]) { days[k] = []; order.push(k); }
      days[k].push(s);
    });
    return { days: days, order: order };
  }

  function loadSlots(type) {
    state = { type: type, slots: [], day: null, slot: null, loading: true, error: "" };
    render();
    fetch(API + "/slots?type=" + encodeURIComponent(type.id), { headers: { accept: "application/json" } })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || "error"); return j; }); })
      .then(function (j) {
        state.slots = j.slots || [];
        state.loading = false;
        var g = groupByDay(state.slots);
        state.day = g.order[0] || null;
        render();
      })
      .catch(function () {
        state.loading = false;
        state.error = "Couldn't load available times. Please refresh, or email instead.";
        render();
      });
  }

  function stepTypes() {
    return el("div", { class: "bk-step" }, [
      el("p", { class: "bk-label", text: "1. Choose a meeting" }),
      el("div", { class: "bk-types" }, TYPES.map(function (t) {
        var on = state.type && state.type.id === t.id;
        return el("button", {
          type: "button", class: "bk-type" + (on ? " is-on" : ""), "aria-pressed": on ? "true" : "false",
          onclick: function () { loadSlots(t); },
        }, [
          el("span", { class: "bk-type-title", text: t.label }),
          t.desc ? el("span", { class: "bk-type-desc", text: t.desc }) : null,
        ]);
      })),
    ]);
  }

  // Days with free times, shown a page at a time with prev/next arrows (and swipe).
  var fmtMonth = new Intl.DateTimeFormat("en-GB", { timeZone: visitorTz, month: "long", year: "numeric" });
  function pageSize() {
    var w = root.clientWidth || 600;
    return Math.max(3, Math.min(7, Math.floor((w - 104) / 84)));
  }
  function dayCarousel(g) {
    var size = pageSize();
    var maxStart = Math.max(0, g.order.length - size);
    var sel = g.order.indexOf(state.day);
    if (state.page == null) state.page = 0;
    if (sel >= 0 && (sel < state.page || sel >= state.page + size)) state.page = Math.floor(sel / size) * size;
    state.page = Math.min(Math.max(0, state.page), maxStart);
    var visible = g.order.slice(state.page, state.page + size);
    function go(dir) {
      state.page = Math.min(Math.max(0, state.page + dir * size), maxStart);
      var first = g.order[state.page];
      if (g.order.indexOf(state.day) < state.page || g.order.indexOf(state.day) >= state.page + size) { state.day = first; state.slot = null; }
      render();
    }
    var months = [];
    visible.forEach(function (k) { var m = fmtMonth.format(new Date(g.days[k][0])); if (months.indexOf(m) < 0) months.push(m); });
    var strip = el("div", { class: "bk-days", role: "list" }, visible.map(function (k) {
      var d = new Date(g.days[k][0]);
      var on = state.day === k;
      return el("button", {
        type: "button", role: "listitem", class: "bk-day" + (on ? " is-on" : ""), "aria-pressed": on ? "true" : "false",
        onclick: function () { state.day = k; state.slot = null; render(); },
      }, [el("span", { class: "bk-dow", text: fmtDow.format(d) }), el("span", { class: "bk-date", text: fmtDate.format(d) })]);
    }));
    var x0 = null;
    strip.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    strip.addEventListener("touchend", function (e) {
      if (x0 == null) return; var dx = e.changedTouches[0].clientX - x0; x0 = null;
      if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
    });
    return el("div", { class: "bk-carousel" }, [
      el("p", { class: "bk-month", text: months.join(" / ") }),
      el("div", { class: "bk-car-row" }, [
        el("button", { type: "button", class: "bk-arrow", "aria-label": "Earlier dates", disabled: state.page === 0, onclick: function () { go(-1); } }, ["‹"]),
        strip,
        el("button", { type: "button", class: "bk-arrow", "aria-label": "Later dates", disabled: state.page >= maxStart, onclick: function () { go(1); } }, ["›"]),
      ]),
    ]);
  }

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () { if (state.type && !state.loading) render(); }, 150);
  });

  function stepTimes() {
    if (!state.type) return null;
    var wrap = el("div", { class: "bk-step" }, [el("p", { class: "bk-label", text: "2. Pick a time" })]);
    if (state.loading) { wrap.appendChild(el("p", { class: "bk-muted", text: "Checking the calendar..." })); return wrap; }
    if (state.error) { wrap.appendChild(el("p", { class: "bk-error", text: state.error })); return wrap; }
    var g = groupByDay(state.slots);
    if (!g.order.length) { wrap.appendChild(el("p", { class: "bk-muted", text: "No times free in the next few weeks. Please email instead." })); return wrap; }
    wrap.appendChild(dayCarousel(g));
    wrap.appendChild(el("div", { class: "bk-times" }, (g.days[state.day] || []).map(function (s) {
      var on = state.slot === s;
      return el("button", {
        type: "button", class: "bk-time" + (on ? " is-on" : ""), "aria-pressed": on ? "true" : "false",
        onclick: function () { state.slot = s; render(); var f = root.querySelector(".bk-form input"); if (f) f.focus({ preventScroll: false }); },
      }, [fmtTime.format(new Date(s))]);
    })));
    wrap.appendChild(el("p", { class: "bk-tz", text: "Times shown in your time zone (" + visitorTz.replace(/_/g, " ") + ")." }));
    return wrap;
  }

  function field(id, label, type, required, extra) {
    var input = type === "textarea"
      ? el("textarea", Object.assign({ id: "bk-" + id, name: id, rows: "4" }, extra || {}))
      : el("input", Object.assign({ id: "bk-" + id, name: id, type: type, required: required }, extra || {}));
    return el("div", { class: "bk-field" + (type === "textarea" ? " bk-wide" : "") }, [
      el("label", { for: "bk-" + id, text: label + (required ? "" : " (optional)") }), input,
    ]);
  }

  function stepForm() {
    if (!state.slot) return null;
    var status = el("p", { class: "bk-error", role: "alert" });
    var btn = el("button", { type: "submit", class: "bk-submit" }, ["Confirm booking"]);
    var form = el("form", {
      class: "bk-form", novalidate: false,
      onsubmit: function (e) {
        e.preventDefault();
        var fd = new FormData(form);
        var body = { type: state.type.id, start: state.slot };
        fd.forEach(function (v, k) { body[k] = v; });
        btn.disabled = true; btn.textContent = "Booking..."; status.textContent = "";
        fetch(API + "/book", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
          .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, status: r.status, j: j }; }); })
          .then(function (res) {
            if (res.ok) return done(body, res.j);
            status.textContent = res.j.error || "Something went wrong. Please try again.";
            btn.disabled = false; btn.textContent = "Confirm booking";
            if (res.status === 409) loadSlotsKeepType();
          })
          .catch(function () {
            status.textContent = "Network problem. Please try again.";
            btn.disabled = false; btn.textContent = "Confirm booking";
          });
      },
    }, [
      el("p", { class: "bk-label", text: "3. Your details" }),
      el("p", { class: "bk-chosen", text: state.type.label + ", " + fmtLong.format(new Date(state.slot)) }),
      el("div", { class: "bk-grid" }, [
        field("name", "Name", "text", true, { autocomplete: "name", maxlength: "80" }),
        field("email", "Work email", "email", true, { autocomplete: "email", maxlength: "120" }),
        field("company", "Company", "text", false, { autocomplete: "organization", maxlength: "120" }),
        field("notes", "What would you like to cover?", "textarea", false, { maxlength: "1500" }),
      ]),
      // honeypot: hidden from people, bots fill it in
      el("div", { class: "bk-hp", "aria-hidden": "true" }, [el("input", { name: "website", tabindex: "-1", autocomplete: "off" })]),
      btn, status,
    ]);
    return form;
  }

  function loadSlotsKeepType() { var t = state.type; setTimeout(function () { loadSlots(t); }, 1500); }

  function done(body, j) {
    root.innerHTML = "";
    root.appendChild(el("div", { class: "bk-done", role: "status" }, [
      el("p", { class: "bk-done-title", text: "You're booked in." }),
      el("p", { text: state.type.label + ", " + fmtLong.format(new Date(j.start)) + " (" + visitorTz.replace(/_/g, " ") + ")." }),
      el("p", { text: "A calendar invite with the Google Meet link is on its way to " + body.email + "." }),
      j.meet ? el("p", {}, ["Meet link: ", el("a", { href: j.meet, target: "_blank", rel: "noopener", text: j.meet })]) : null,
    ]));
    root.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function render() {
    var focusedId = document.activeElement && root.contains(document.activeElement) ? document.activeElement.id : null;
    // keep anything already typed when the visitor changes day or time
    var typed = {};
    root.querySelectorAll(".bk-form [name]").forEach(function (n) { typed[n.name] = n.value; });
    root.innerHTML = "";
    root.appendChild(el("div", { class: "bk" }, [stepTypes(), stepTimes(), stepForm()]));
    root.querySelectorAll(".bk-form [name]").forEach(function (n) { if (typed[n.name]) n.value = typed[n.name]; });
    if (focusedId) { var f = document.getElementById(focusedId); if (f) f.focus(); }
  }

  render();
})();
