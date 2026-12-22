// Installationsknappen, offlinekopian och uppdateringar inifrån spelet
(() => {
  const $ = id => document.getElementById(id);
  const install = $('installGame'), help = $('installHelp'), offline = $('offlineStatus');
  const standalone = matchMedia('(display-mode: standalone)');
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  let promptEvent = null, installed = false;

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
      'Öppna spelets HTTPS-adress för att installera det.' : ios ?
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

  // Uppdateringar: Meny → Paus & hjälp
  const message = $('updateMsg131'), check = $('check131'), restart = $('restart131'), mark = $('updateMark131');
  let applying = false, timer = 0;
  function stopWaiting(text) {
    clearTimeout(timer);
    applying = false;
    restart.disabled = false;
    message.textContent = text;
  }
  function newVersion() {
    message.textContent = 'En ny version är klar. En omstart avslutar pågående lopp och resor. Sparade framsteg finns kvar.';
    check.hidden = true;
    restart.hidden = false;
    $('ready131').hidden = false;
    mark.textContent = 'Ny version';
    mark.dataset.ready = '1';
  }
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (applying) location.reload(); });
  navigator.serviceWorker.addEventListener('message', event => {
    if (event.data === 'close-siblings') stopWaiting('Stäng övriga fönster med Soliga Staden och försök igen.');
  });

  function failed() {
    offline.textContent = 'Offlinekopian kunde inte sparas. Kontrollera anslutning och ledigt utrymme och ladda om.';
  }
  navigator.serviceWorker.register('./sw.js', {scope: './', updateViaCache: 'none'}).then(reg => {
    $('updates131').hidden = false;
    function watch() {
      const worker = reg.installing;
      if (!worker) return;
      if (reg.active) message.textContent = 'Hämtar ny version…';
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && reg.active && reg.active !== worker) newVersion();
        else if (worker.state === 'redundant') {
          if (!reg.active) failed();
          else if (!applying && restart.hidden) message.textContent = 'Uppdateringen kunde inte sparas. Nuvarande version finns kvar.';
        }
      });
    }
    watch();
    reg.addEventListener('updatefound', watch);
    if (reg.waiting && reg.active) newVersion();
    navigator.serviceWorker.ready.then(() => { offline.textContent = 'Redo för offlinespel'; });

    restart.addEventListener('click', () => {
      if (!reg.waiting) return;
      applying = true;
      restart.disabled = true;
      message.textContent = 'Uppdaterar…';
      reg.waiting.postMessage('apply-update');
      timer = setTimeout(() => stopWaiting('Stäng spelet helt och öppna det igen för att uppdatera.'), 8000);
    });
    check.addEventListener('click', async () => {
      if (!navigator.onLine) { message.textContent = 'Du spelar offline. Anslut till internet för att söka.'; return; }
      check.disabled = true;
      message.textContent = 'Söker efter en ny version…';
      try {
        await reg.update();
        if (!reg.installing && !reg.waiting) message.textContent = 'Du har den senaste versionen på den här adressen.';
      } catch { message.textContent = 'Kunde inte söka efter en ny version. Försök igen senare.'; }
      check.disabled = false;
    });
  }).catch(failed);
})();
