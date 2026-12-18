// Classic script so double-clicking the source HTML doesn't try a file:// module import.
(() => {
  const showError = () => {
    document.getElementById('app').inert = true;
    document.getElementById('startupError').hidden = false;
  };

  if (location.protocol === 'file:') {
    const error = document.getElementById('startupError');
    error.querySelector('h1').textContent = 'Открыты исходники игры';
    error.querySelector('p').textContent = 'Для запуска двойным кликом открой файл memclicker-offline.html. Чтобы запустить эту папку, выполни в ней py -m http.server 8000 и открой http://localhost:8000.';
    showError();
    return;
  }

  function start() {
    import('./main.js').catch(error => {
      console.error('Game modules failed to load:', error);
      showError();
    });
  }

  // On Yandex hosting the platform serves this URL; other static hosts may not.
  const sdk = document.createElement('script');
  sdk.src = '/sdk.js';
  let started = false;
  const timer = setTimeout(() => {
    sdk.remove();
    finish();
  }, 5000);
  function finish() {
    if (started) return;
    started = true;
    clearTimeout(timer);
    start();
  }
  sdk.onload = sdk.onerror = finish;
  document.head.append(sdk);
})();
