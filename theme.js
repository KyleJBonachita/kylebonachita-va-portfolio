(() => {
  "use strict";

  // The site is dark only, like the main portfolio.
  const root = document.documentElement;
  root.dataset.theme = "dark";
  root.classList.add("has-js");
})();
