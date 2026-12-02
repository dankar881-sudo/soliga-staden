(() => {
  const install = document.getElementById('installGame');
  const help = document.getElementById('installHelp');
  const offline = document.getElementById('offlineStatus');
  const standalone = matchMedia('(display-mode: standalone)');
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let promptEvent = null;
  let installed = false;

  function sync() {
    install.hidden = installed || standalone.matches || navigator.standalone === true;
    if (install.hidden) help.hidden = true;
  }
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    promptEvent = event;
    help.hidden = true;
    sync();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    promptEvent = null;
    sync();
  });
  standalone.addEventListener?.('change', sync);
  sync();

  function instructions() {
    help.textContent = location.protocol === 'file:' ?
      'Öppna spelets publicerade GitHub Pages-adress för att installera det.' : ios ?
      'Öppna sidan i Safari. Välj Dela → Lägg till på hemskärmen och bekräfta.' :
      'I Chrome på Android, välj ⋮ → Installera och skapa genväg → Installera. I andra webbläsare kan valet heta Installera app eller Lägg till på startskärmen.';
    help.hidden = false;
  }
  install.addEventListener('click', async () => {
    if (!promptEvent) {
      if (help.hidden) instructions();
      else help.hidden = true;
      return;
    }
    const current = promptEvent;
    promptEvent = null;
    try {
      await current.prompt();
      const choice = await current.userChoice;
      if (choice.outcome === 'accepted') help.hidden = true;
    } catch { instructions(); }
  });

  if (!('serviceWorker' in navigator) || !isSecureContext || !/^https?:$/.test(location.protocol)) {
    offline.textContent = 'Öppna spelets HTTPS-adress för att spara det offline.';
    return;
  }
  function failed() {
    offline.textContent = 'Offlinekopian kunde inte sparas. Kontrollera anslutning och ledigt utrymme och ladda om.';
  }
  function ready() { offline.textContent = 'Redo för offlinespel'; }
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(reg => {
    function watch() {
      const worker = reg.installing;
      if (worker) worker.addEventListener('statechange', () => {
        if (worker.state === 'redundant' && !reg.active) failed();
      });
    }
    watch();
    reg.addEventListener('updatefound', watch);
    navigator.serviceWorker.ready.then(ready);
  }).catch(failed);
})();
