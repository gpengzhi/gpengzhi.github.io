/* ==========================================================================
   Various functions that we want to use within the template
   ========================================================================== */

// detect OS/browser preference
const browserPref = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

// Set the theme on page load or when explicitly called
let setTheme = (theme) => {
  const use_theme =
    theme ||
    localStorage.getItem("theme") ||
    $("html").attr("data-theme") ||
    browserPref;

  const isDark = use_theme === "dark";

  if (isDark) {
    $("html").attr("data-theme", "dark");
  } else if (use_theme === "light") {
    $("html").removeAttr("data-theme");
  }

  // Keep the browser UI (address bar, form controls) and the toggle state in sync.
  // The sun/moon icons themselves are switched with CSS via html[data-theme="dark"].
  $('meta[name="theme-color"]').attr("content", isDark ? "#15130f" : "#faf8f4");
  $("#theme-toggle a").attr("aria-pressed", isDark ? "true" : "false");
};

// Toggle the theme manually
var toggleTheme = () => {
  const current_theme = $("html").attr("data-theme");
  const new_theme = current_theme === "dark" ? "light" : "dark";
  localStorage.setItem("theme", new_theme);
  setTheme(new_theme);
};

/* ==========================================================================
   Actions that should occur when the page has been fully loaded
   ========================================================================== */

$(document).ready(function () {
  // SCSS SETTINGS - These should be the same as the settings in the relevant files 
  const scssLarge = 925;          // pixels, from /_sass/_themes.scss
  const scssMastheadHeight = 70;  // pixels, from the current theme (e.g., /_sass/theme/_default.scss)

  // If the user hasn't chosen a theme, follow the OS preference
  setTheme();
  window.matchMedia('(prefers-color-scheme: dark)')
        .addEventListener("change", (e) => {
          if (!localStorage.getItem("theme")) {
            setTheme(e.matches ? "dark" : "light");
          }
        });

  // Enable the theme toggle (click and keyboard activation)
  $('#theme-toggle').on('click', toggleTheme).on('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      toggleTheme();
    }
  });

  // FitVids init
  fitvids();

  // Follow menu drop down
  const $authorUrls = $(".author__urls");
  const $authorUrlsBtn = $(".author__urls-wrapper button");
  const closeAuthorUrls = function () {
    if (!$authorUrlsBtn.hasClass("open")) return;
    $authorUrls.stop(true, true).fadeOut("fast");
    $authorUrlsBtn.removeClass("open").attr("aria-expanded", "false");
  };
  $authorUrlsBtn.on("click", function () {
    $authorUrls.stop(true, true).fadeToggle("fast");
    $authorUrlsBtn.toggleClass("open");
    $authorUrlsBtn.attr("aria-expanded", $authorUrlsBtn.hasClass("open") ? "true" : "false");
  });
  $(document).on("click", function (e) {
    if (!$(e.target).closest(".author__urls-wrapper").length) closeAuthorUrls();
  });
  $(document).on("keydown", function (e) {
    if (e.key === "Escape" && $authorUrlsBtn.hasClass("open")) {
      closeAuthorUrls();
      $authorUrlsBtn.trigger("focus");
    }
  });

  // Restore the follow menu if toggled on a window resize
  jQuery(window).on('resize', function () {
    if ($('.author__urls.social-icons').css('display') == 'none' && $(window).width() >= scssLarge) {
      $(".author__urls").css('display', 'block')
    }
  });

  // Venue tooltips on the Resume page. The bubble is centered on its tag, so
  // tags near either screen edge need a small horizontal shift to stay visible.
  const $tags = $(".tag[data-tooltip]");
  const clampTooltip = (tag) => {
    // Measure with the bubble pinned to the viewport origin (.is-measuring).
    // Laying out an unclamped bubble on the right would widen the page, and
    // that overflow sticks until the next layout, so the bubble must never be
    // laid out in place before its shift is known.
    tag.classList.add("is-measuring");
    const tipWidth = parseFloat(getComputedStyle(tag, "::after").width);
    const rect = tag.getBoundingClientRect();
    if (tipWidth) {
      const center = rect.left + rect.width / 2;
      const pad = 8;
      let shift = 0;
      if (center - tipWidth / 2 < pad) {
        shift = pad - (center - tipWidth / 2);
      } else if (center + tipWidth / 2 > window.innerWidth - pad) {
        shift = (window.innerWidth - pad) - (center + tipWidth / 2);
      }
      if (shift) {
        tag.style.setProperty("--tip-shift", `${shift}px`);
      } else {
        tag.style.removeProperty("--tip-shift");
      }
    }
    tag.classList.remove("is-measuring");
  };
  $tags.on("mouseenter", function () {
    clampTooltip(this);
  }).on("mouseleave", function () {
    this.style.removeProperty("--tip-shift");
  });

  // Touch screens have no hover, so tap a tag to show or hide its full name
  if (!window.matchMedia("(hover: hover)").matches) {
    const closeTags = () => $tags.filter(".is-open").removeClass("is-open");
    $tags.on("click", function () {
      const wasOpen = this.classList.contains("is-open");
      closeTags();
      if (!wasOpen) {
        this.classList.add("is-open");
        clampTooltip(this);
      }
    });
    $(document).on("click", function (e) {
      if (!$(e.target).closest(".tag[data-tooltip]").length) closeTags();
    });
    $(document).on("keydown", function (e) {
      if (e.key === "Escape") closeTags();
    });
  }

  // Live countdown labels for conference deadline rows; drop rows once passed
  const $deadlineList = $(".deadline-list");
  if ($deadlineList.length) {
    // Show each deadline in the visitor's local time; the markup keeps UTC as
    // the no-script fallback and the <time datetime> value stays in UTC.
    try {
      const dateFmt = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
      const timeFmt = new Intl.DateTimeFormat("en-US", { hour: "numeric", minute: "2-digit", timeZoneName: "short" });
      $deadlineList.find(".deadline-item").each(function () {
        const $item = $(this);
        const deadline = new Date($item.find(".deadline-left").attr("data-deadline"));
        if (isNaN(deadline.getTime())) return;
        const $date = $item.find(".deadline-date");
        const $time = $item.find("time");
        $date.attr("title", `${$time.text()} ${$item.find(".deadline-time").text()}`);
        $time.text(dateFmt.format(deadline));
        $item.find(".deadline-time").text(timeFmt.format(deadline));
      });
    } catch (e) { /* Intl unavailable: keep the UTC text */ }

    const pad2 = (n) => String(n).padStart(2, "0");
    const updateDeadlines = () => {
      $deadlineList.find(".deadline-item").each(function () {
        const $item = $(this);
        const deadline = new Date($item.find(".deadline-left").attr("data-deadline"));
        if (isNaN(deadline.getTime())) return;
        const diff = deadline.getTime() - Date.now();
        if (diff <= 0) {
          $item.remove();
          return;
        }
        const total = Math.floor(diff / 1000);
        const days = Math.floor(total / 86400);
        const hours = Math.floor((total % 86400) / 3600);
        const minutes = Math.floor((total % 3600) / 60);
        const seconds = total % 60;
        $item.find(".deadline-left")
          .text(`${days}d ${pad2(hours)}:${pad2(minutes)}:${pad2(seconds)}`)
          .toggleClass("is-soon", diff <= 7 * 864e5);
      });
      if (!$deadlineList.find(".deadline-item").length) {
        $deadlineList.remove();
        $(".deadline-source").remove();
        $(".deadline-empty").removeAttr("hidden");
        clearInterval(deadlineTimer);
      }
    };
    let deadlineTimer = setInterval(updateDeadlines, 1000);
    updateDeadlines();
  }

  // Travel map: tooltip on hover, tap and keyboard; arrow keys move between states
  const initUsMap = (root) => {
    if (!root || root.dataset.usmapReady) return;
    root.dataset.usmapReady = "1";
    const tip = root.querySelector(".us-map-tip");
    const frame = root.querySelector(".us-map-frame");
    const states = Array.prototype.slice.call(root.querySelectorAll(".state"));
    let active = null;
    let pinned = false;

    const statusOf = (st) => (st.classList.contains("visited") ? "Visited" : "Not visited");

    const place = (clientX, clientY) => {
      const rect = frame.getBoundingClientRect();
      const frameW = frame.clientWidth;
      const frameH = frame.clientHeight;
      const tipW = tip.offsetWidth;
      const tipH = tip.offsetHeight;
      const pad = 4;
      let left = clientX - rect.left - frame.clientLeft;
      let top = clientY - rect.top - frame.clientTop;

      left = frameW > tipW + 2 * pad
        ? Math.min(Math.max(left, tipW / 2 + pad), frameW - tipW / 2 - pad)
        : frameW / 2;

      const aboveFits = top - 1.3 * tipH >= pad;
      const belowFits = top + 1.3 * tipH <= frameH - pad;
      const below = !aboveFits && belowFits;
      if (!aboveFits && !below) top = 1.3 * tipH + pad;

      tip.classList.toggle("is-below", below);
      tip.style.left = `${left}px`;
      tip.style.top = `${top}px`;
    };

    const show = (st, clientX, clientY) => {
      if (active && active !== st) active.classList.remove("is-active");
      active = st;
      st.classList.add("is-active");
      tip.textContent = st.getAttribute("data-name");
      tip.hidden = false;
      place(clientX, clientY);
    };

    const hide = () => {
      if (active) active.classList.remove("is-active");
      active = null;
      pinned = false;
      tip.hidden = true;
    };

    states.forEach((st, i) => {
      st.setAttribute("role", "img");
      st.setAttribute("aria-label", `${st.getAttribute("data-name")}, ${statusOf(st).toLowerCase()}`);
      st.setAttribute("tabindex", i === 0 ? "0" : "-1");

      st.addEventListener("pointerenter", (e) => {
        if (e.pointerType === "touch" || pinned) return;
        show(st, e.clientX, e.clientY);
      });
      st.addEventListener("pointermove", (e) => {
        if (e.pointerType === "touch" || pinned || active !== st) return;
        place(e.clientX, e.clientY);
      });
      st.addEventListener("pointerleave", () => {
        if (!pinned) hide();
      });
      st.addEventListener("click", (e) => {
        if (pinned && active === st) {
          hide();
          return;
        }
        pinned = true;
        show(st, e.clientX, e.clientY);
      });
      st.addEventListener("focus", () => {
        const rect = st.getBoundingClientRect();
        pinned = false;
        show(st, rect.left + rect.width / 2, rect.top + rect.height / 2);
      });
      st.addEventListener("blur", () => {
        if (active === st) hide();
      });
      st.addEventListener("keydown", (e) => {
        let next = null;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = states[(i + 1) % states.length];
        else if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = states[(i - 1 + states.length) % states.length];
        else if (e.key === "Home") next = states[0];
        else if (e.key === "End") next = states[states.length - 1];
        else if (e.key === "Escape") { hide(); return; }
        else return;
        e.preventDefault();
        st.setAttribute("tabindex", "-1");
        next.setAttribute("tabindex", "0");
        next.focus();
      });
    });

    // A tap/click outside the state dismisses a pinned tooltip
    document.addEventListener("pointerdown", (e) => {
      if (!pinned) return;
      const target = e.target && e.target.closest ? e.target.closest(".state") : null;
      if (!target || !root.contains(target)) hide();
    });
  };
  document.querySelectorAll(".us-map").forEach(initUsMap);

  // Init smooth scroll (skipped when the visitor prefers reduced motion); the
  // offset needs to be slightly more than the fixed masthead height
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    $("a").smoothScroll({
      offset: -scssMastheadHeight,
      preventDefault: false,
    });
  }

});
