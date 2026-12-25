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
  $(".author__urls-wrapper button").on("click", function () {
    $(".author__urls").fadeToggle("fast", function () { });
    $(".author__urls-wrapper button").toggleClass("open");
    $(this).attr("aria-expanded", $(this).hasClass("open") ? "true" : "false");
  });

  // Restore the follow menu if toggled on a window resize
  jQuery(window).on('resize', function () {
    if ($('.author__urls.social-icons').css('display') == 'none' && $(window).width() >= scssLarge) {
      $(".author__urls").css('display', 'block')
    }
  });

  // Live countdown labels for conference deadline rows; drop rows once passed
  const $deadlineList = $(".deadline-list");
  if ($deadlineList.length) {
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

  // Init smooth scroll, this needs to be slightly more than then fixed masthead height
  $("a").smoothScroll({
    offset: -scssMastheadHeight,
    preventDefault: false,
  });

});
