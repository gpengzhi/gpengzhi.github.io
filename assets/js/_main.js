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

  // Relative countdown labels for conference deadline rows
  $(".deadline-left[data-deadline]").each(function () {
    const deadline = new Date($(this).attr("data-deadline"));
    if (isNaN(deadline.getTime())) return;
    const diff = deadline.getTime() - Date.now();
    let label;
    if (diff <= 0) {
      label = "passed";
    } else {
      const hours = Math.round(diff / 36e5);
      if (hours < 24) {
        label = `in ${Math.max(1, hours)}h`;
      } else {
        const days = Math.floor(hours / 24);
        label = `in ${days} day${days === 1 ? "" : "s"}`;
      }
      if (diff <= 7 * 864e5) $(this).addClass("is-soon");
    }
    $(this).text(label);
  });

  // Init smooth scroll, this needs to be slightly more than then fixed masthead height
  $("a").smoothScroll({
    offset: -scssMastheadHeight,
    preventDefault: false,
  });

});
