(function () {
  try {
    var t = localStorage.getItem('tot-theme');
    if (t === 'light' || t === 'dark') {
      document.documentElement.dataset.theme = t;
    }
  } catch (_) {}
})();
