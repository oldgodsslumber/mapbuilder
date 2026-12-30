// Startup: build the chrome, load the world (project file draft or a new map), then show the editor.
(function () {
  const MB = window.MB;

  async function start() {
    MB.tools.finishRegistration();
    MB.view.init();
    MB.ui.init();
    await MB.store.init();
    MB.tools.set('select');
    MB.ui.refresh();
    if (!localStorage.getItem('mb.view')) MB.view.fit();
    MB.view.request();
    MB.startScreen.boot();
    document.getElementById('loading').remove();
    const mode3d = localStorage.getItem('mb.view3d');
    if (mode3d && mode3d !== 'off') MB.view3d.setMode(mode3d);
  }

  start().catch((e) => {
    console.error(e);
    document.getElementById('loading').firstElementChild.textContent = 'Could not start: ' + ((e && e.message) || e);
  });
})();
