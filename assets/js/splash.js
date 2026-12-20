(function () {
  var splash = document.getElementById('appSplash');
  if (!splash) return;
  var done = false;
  function dismissSplash() {
    if (done) return;
    done = true;
    splash.classList.add('is-leaving');
    setTimeout(function () {
      if (splash && splash.parentNode) splash.parentNode.removeChild(splash);
    }, 460);
  }
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(dismissSplash, reduced ? 450 : 1400);
  splash.addEventListener('click', dismissSplash, { once: true });
})();
