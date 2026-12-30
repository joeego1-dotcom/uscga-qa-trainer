/* Floating Back to top button for every page. */
(function () {
  var SHOW_AFTER_PX = 300;
  var button = null;

  function pageScrollTop() {
    return window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
  }

  function pageCanScroll() {
    var root = document.documentElement;
    return root.scrollHeight > root.clientHeight + 8;
  }

  function modalOpen() {
    var lightbox = document.getElementById("imageLightbox");
    if (document.body.classList.contains("lightbox-open")) {
      return true;
    }
    return !!(lightbox && !lightbox.hidden);
  }

  function setButtonOffset(property, value) {
    if (button.style[property] !== value) {
      button.style[property] = value;
    }
  }

  function positionButton() {
    var gap;
    var viewport;
    var bottomGap;
    var rightGap;

    if (!button) {
      return;
    }

    gap = window.innerWidth <= 480 ? 10 : 12;
    viewport = window.visualViewport;
    if (!viewport) {
      setButtonOffset("right", gap + "px");
      setButtonOffset("bottom", "calc(" + gap + "px + env(safe-area-inset-bottom, 0px))");
      return;
    }

    bottomGap = Math.max(0, (window.innerHeight || 0) - viewport.height - viewport.offsetTop) + gap;
    rightGap = Math.max(0, (window.innerWidth || 0) - viewport.width - viewport.offsetLeft) + gap;
    setButtonOffset("right", rightGap + "px");
    setButtonOffset("bottom", "calc(" + bottomGap + "px + env(safe-area-inset-bottom, 0px))");
  }

  function updateButton() {
    var show;

    if (!button) {
      return;
    }

    show = pageCanScroll() && pageScrollTop() > SHOW_AFTER_PX && !modalOpen();
    if (button.hidden === show) {
      button.hidden = !show;
    }
    button.classList.toggle("is-visible", show);
    if (show) {
      positionButton();
    }
  }

  function scrollToTop() {
    if (typeof window.scrollTo === "function") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
    updateButton();
  }

  function installButton() {
    if (!document.body) {
      return;
    }

    button = document.getElementById("backToTopBtn");
    if (!button) {
      button = document.createElement("button");
      button.id = "backToTopBtn";
      button.type = "button";
      button.textContent = "Back to top";
      button.setAttribute("aria-label", "Back to top");
      document.body.appendChild(button);
    }

    button.hidden = true;
    button.addEventListener("click", scrollToTop);
    window.addEventListener("scroll", updateButton, { passive: true });
    window.addEventListener("resize", function () {
      positionButton();
      updateButton();
    });
    if (window.visualViewport) {
      window.visualViewport.addEventListener("resize", positionButton);
      window.visualViewport.addEventListener("scroll", positionButton);
    }

    if (typeof MutationObserver === "function") {
      new MutationObserver(updateButton).observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["hidden", "class"]
      });
    }

    positionButton();
    updateButton();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", installButton);
  } else {
    installButton();
  }
})();
