'use strict';
// Desktop-only additions to the shared builder page: export status and app updates.
if (window.CanvasFrameDesktop) {
  window.CanvasFrameDesktop.onExportStatus(({ state, filename }) => {
    if (state === 'completed') exportMessage('Saved: ' + filename);
    else if (state === 'cancelled') exportMessage('Save cancelled.');
    else exportMessage('The export could not be saved. Try another location.');
  });
  // Keep the Windows title bar and window background in step with the app theme.
  const sendTheme = () => { try { window.CanvasFrameDesktop.setTheme?.(document.documentElement.getAttribute('data-theme') || 'system'); } catch {} };
  window.addEventListener('frame-theme-change', sendTheme);
  sendTheme();
}

// App updates: one design for the notice, the Settings "App updates" section and
// the install review dialog (owner runbook section 11). Drawing functions:
// updateView, drawUpdateCard, drawWhatsNew, renderNotice, renderUpdateSettings,
// openInstallDialog. Nothing here downloads, installs or restarts without a click.
(function () {
  const bridge = window.CanvasFrameDesktop;
  if (!bridge?.onUpdateStatus) return;
  const UI = window.FrameUI;
  const doc = document;
  const REPO = 'https://github.com/TechSavageWorks/Frame-Builder/releases/tag/v';
  const POSTPONE_KEY = 'frame-builder.update-postponed';
  const el = UI ? UI.el : (tag, props, ...kids) => { const n = doc.createElement(tag); if (props?.class) n.className = props.class; if (props?.text) n.textContent = props.text; n.append(...kids.flat().filter(Boolean)); return n; };
  const installedText = (doc.getElementById('desktopVersion')?.textContent || '').replace(/^v/, '');
  let status = null, info = null, lastCheckedAt = null, closedKey = null, busyAction = '';
  let postponed = null;
  try { postponed = localStorage.getItem(POSTPONE_KEY); } catch {}

  const ICONS = {
    download: '<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 19h14"/>',
    sync: '<path d="M20 12a8 8 0 0 1-13.7 5.6M4 12a8 8 0 0 1 13.7-5.6"/><path d="M17.7 3v3.6h-3.6M6.3 21v-3.6h3.6"/>',
    check: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.4 2.4 5-5"/>',
    alert: '<path d="M12 3.5 21 19.5H3z"/><path d="M12 10v4.2M12 16.8v.2"/>',
    restart: '<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4.5 4v4h4"/>',
    tick: '<path d="m5 12.5 4.2 4.2L19 7"/>'
  };
  function svg(name) {
    const s = doc.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    s.innerHTML = ICONS[name]; // fixed, trusted icon paths only
    return s;
  }
  const cleanMessage = error => String(error?.message || error).replace(/^Error invoking remote method '[^']+': (Error: )?/, '').slice(0, 240);
  const mb = bytes => (bytes / 1048576).toFixed(bytes >= 10485760 ? 0 : 1) + ' MB';
  const timeText = ms => { try { return new Date(ms).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); } catch { return ''; } };
  const whenText = ms => { if (!ms) return 'Not checked yet'; const d = new Date(ms); return d.toDateString() === new Date().toDateString() ? 'Today at ' + timeText(ms) : d.toLocaleString(); };

  // Safe release-note text: built from text nodes only. Allows **bold** and `code`.
  function inline(text) {
    const frag = doc.createDocumentFragment();
    String(text).split(/(\*\*[^*]+\*\*|`[^`]+`)/).forEach(part => {
      if (!part) return;
      if (/^\*\*[^*]+\*\*$/.test(part)) frag.append(el('strong', { text: part.slice(2, -2) }));
      else if (/^`[^`]+`$/.test(part)) frag.append(el('code', { text: part.slice(1, -1) }));
      else frag.append(doc.createTextNode(part));
    });
    return frag;
  }
  function noteItems(notes) {
    return notes.map(n => String(n).replace(/^\s*[-*]\s+/, '').trim()).filter(Boolean);
  }
  function versionTags(from, to, size) {
    const box = el('div', { class: 'update-tags' });
    if (from && to && from !== to) {
      box.append(el('span', { class: 'vtag' }, el('span', { class: 'visually-hidden', text: 'Installed ' }), from), el('span', { class: 'update-arrow', 'aria-hidden': 'true', text: '→' }),
        el('span', { class: 'vtag new' }, el('span', { class: 'visually-hidden', text: 'Available ' }), to));
    } else if (from || to) box.append(el('span', { class: 'vtag' }, 'Installed ' + (from || to)));
    if (size) box.append(el('span', { class: 'vtag size' }, mb(size)));
    return box;
  }

  // Turn the latest updater state into what every surface shows.
  function updateView(s) {
    const from = info?.installedVersion || s?.installedVersion || installedText;
    const to = info?.latestVersion || s?.version || '';
    const size = info?.asset?.size || 0;
    const v = { key: s?.state || 'none', tone: 'accent', busy: false, icon: 'download', from, to: from, size: 0, title: '', text: '', detail: '', progress: null, primary: null, postponable: null, show: false };
    const offer = (latest, note) => Object.assign(v, { title: 'Update available', icon: 'download', to: latest.latestVersion, size: latest.asset?.size || 0, show: true, postponable: latest.latestVersion,
      text: 'Frame Builder ' + latest.latestVersion + ' is available. Nothing changes until you choose to restart.' + (note ? ' ' + note : ''),
      primary: { label: 'Download update', action: 'download', icon: 'download' } });
    switch (s?.state) {
      case 'checking':
        Object.assign(v, { title: 'Checking for updates', icon: 'sync', busy: true, text: 'Asking GitHub for the latest Frame Builder release.', show: !!s.manual });
        break;
      case 'available': offer(s.info); break;
      case 'downloading': {
        const pct = Math.max(0, Math.min(100, Number(s.percent) || 0)), done = pct >= 100;
        Object.assign(v, { title: done ? 'Verifying update' : 'Downloading update', icon: 'download', to, size, show: true, busy: done,
          text: done ? 'Checking the download before it can be installed.' : 'You can keep working while Frame Builder ' + to + ' downloads.',
          progress: { pct, done }, primary: { label: 'Downloading...', action: 'download', icon: 'download', disabled: true } });
        break;
      }
      case 'downloaded':
        Object.assign(v, { title: 'Ready to install', tone: 'ok', icon: 'check', to: s.version, size, show: true, postponable: s.version,
          text: 'Frame Builder ' + s.version + ' is ready to install. Review it, then restart when it suits you.',
          primary: { label: 'Review and restart', action: 'review', icon: 'restart' } });
        break;
      case 'installing':
        Object.assign(v, { title: 'Installing update', icon: 'sync', busy: true, to: to || from, text: 'Frame Builder will close, install the verified update and reopen.', show: false });
        break;
      case 'install-error':
        Object.assign(v, { title: 'Update needs attention', tone: 'error', icon: 'alert', to: s.version || to, show: true, text: s.message || 'The update could not be installed.',
          detail: 'Frame Builder is still running the installed version.',
          primary: s.retry ? { label: 'Review and restart', action: 'review', icon: 'restart' } : null });
        break;
      case 'download-error':
        Object.assign(v, { title: 'Update needs attention', tone: 'error', icon: 'alert', to: s.info?.latestVersion || to, size: s.info?.asset?.size || size, show: true,
          text: 'The download did not finish. Nothing was installed.', detail: s.message || '',
          primary: { label: 'Retry download', action: 'download', icon: 'download' } });
        break;
      case 'error':
        if (s.cachedInfo?.available) offer(s.cachedInfo, 'The latest check failed, so this is the last release Frame Builder saw.');
        else Object.assign(v, { title: 'Update needs attention', tone: 'error', icon: 'alert', show: true,
          text: 'Frame Builder could not check for updates. Online status is unknown.', detail: s.message || '',
          primary: { label: 'Check again', action: 'check', icon: 'sync', disabled: !!(s.retryAfter && s.retryAfter > Date.now()) } });
        break;
      case 'cooldown':
        if (s.cachedInfo?.available) offer(s.cachedInfo);
        else Object.assign(v, { title: 'Check again later', icon: 'sync', show: !!s.manual,
          text: 'Update checks are paused for a moment.' + (s.retryAfter ? ' Try again after ' + timeText(s.retryAfter) + '.' : '') + ' Online status is unknown.' });
        break;
      case 'current':
        Object.assign(v, { title: 'You are up to date', tone: 'ok', icon: 'check', from: s.info?.installedVersion || from, to: s.info?.installedVersion || from, show: !!s.manual,
          text: 'Frame Builder ' + (s.info?.installedVersion || from) + ' is the latest release. Checked online ' + (s.checkedAt ? whenText(s.checkedAt).replace(/^Today at /, 'at ') : 'just now') + '.' });
        break;
      case 'installed':
        Object.assign(v, { title: 'Update installed', tone: 'ok', icon: 'check', from: s.version, to: s.version, show: true, text: 'Frame Builder ' + s.version + ' installed successfully. Your settings were kept.' });
        break;
      default:
        Object.assign(v, { title: 'No update check yet', icon: 'sync', text: 'Frame Builder checks automatically while it is open and online.' });
    }
    return v;
  }

  function actionButton(spec, where) {
    const b = el('button', { type: 'button', class: 'primary small', id: where === 'settings' ? 'updateSettingsPrimary' : 'updateNoticePrimary' });
    b.dataset.updateAction = spec.action;
    b.append(svg(spec.icon), spec.label);
    if (spec.disabled || (busyAction && busyAction === spec.action)) b.setAttribute('aria-disabled', 'true');
    b.addEventListener('click', () => { if (b.getAttribute('aria-disabled') !== 'true') run(spec.action); });
    return b;
  }

  // One card for the notice and the Settings section.
  function drawUpdateCard(v, where) {
    const card = el('div', { class: 'update-card' });
    card.dataset.tone = v.tone; card.dataset.busy = String(!!v.busy);
    const head = el('div', { class: 'update-head' },
      el('div', { class: 'update-icon' }, svg(v.icon)),
      el('div', { class: 'update-heading' },
        el('div', { class: 'update-kicker', text: 'Frame Builder' }),
        el('div', { class: 'update-title', role: 'status', 'aria-live': 'polite', text: v.title }),
        el('p', { class: 'update-text', text: v.text }),
        v.detail ? el('p', { class: 'update-text', text: v.detail }) : null));
    card.append(head, versionTags(v.from, v.to, v.size));
    if (where === 'notice' && v.key === 'available' && info?.notes?.length) {
      const first = noteItems(info.notes)[0];
      if (first) { const p = el('p', { class: 'update-summary', title: first.replace(/\*\*|`/g, '') }); p.append(inline(first)); card.append(p); }
    }
    if (v.progress) {
      const done = v.progress.done, pct = Math.round(v.progress.pct);
      const label = done ? 'Verifying download' : v.size ? mb(v.size * pct / 100) + ' of ' + mb(v.size) : 'Downloading';
      const bar = el('progress', { max: 100, 'aria-label': 'Update download progress' }); bar.value = pct;
      const box = el('div', { class: 'update-progress' },
        el('div', { class: 'update-progress-label' }, el('span', { text: label }), el('strong', { text: pct + '%' })), bar,
        el('p', { class: 'update-check-note' }, svg('tick'), "Checked against the release's SHA-256 digest before it can be installed."));
      box.dataset.done = String(done);
      card.append(box);
    }
    if (where === 'settings' && info?.notes?.length && ['available', 'downloading', 'downloaded', 'download-error', 'install-error'].includes(v.key)) card.append(drawWhatsNew(info, 4));
    const actions = el('div', { class: 'update-actions' });
    if (v.primary) actions.append(actionButton(v.primary, where));
    if (where === 'notice') {
      actions.append(el('button', { type: 'button', class: 'quiet small', text: 'Details', onclick: () => openDetails() }));
      if (v.postponable) actions.append(el('button', { type: 'button', class: 'quiet small', text: 'Later', title: 'Hide this version until you check again', onclick: () => postpone(v.postponable) }));
      else if (v.key !== 'downloading') actions.append(el('button', { type: 'button', class: 'quiet small', text: 'Close', onclick: () => { closedKey = stateKey(status); renderNotice(); } }));
    } else {
      const tag = (v.to && v.to !== v.from) ? v.to : v.from;
      if (tag) actions.append(el('button', { type: 'button', class: 'quiet small linkish', text: 'Release notes', onclick: () => bridge.openReleaseInfo(REPO + tag).catch(() => {}) }));
    }
    if (actions.childElementCount) card.append(actions);
    return card;
  }

  function drawWhatsNew(source, limit) {
    const items = noteItems(source?.notes || []);
    const box = el('div', { class: 'whatsnew' });
    box.append(el('div', { class: 'whatsnew-head' }, "What's new", el('span', { class: 'vtag new', text: source?.latestVersion || '' })));
    const list = el('ul');
    for (const item of items.slice(0, limit)) { const li = el('li'); li.append(inline(item)); list.append(li); }
    if (!items.length) list.append(el('li', { text: 'See the release notes for this version.' }));
    box.append(list);
    if (items.length > limit) {
      const more = el('details', { id: 'updateAllNotes' }, el('summary', { text: 'All release notes' }));
      const rest = el('ul'); for (const item of items.slice(limit)) { const li = el('li'); li.append(inline(item)); rest.append(li); }
      more.append(rest); box.append(more);
    }
    return box;
  }

  const notice = el('aside', { id: 'frame-update-banner', class: 'update-notice', 'aria-label': 'App update' });
  notice.hidden = true;
  doc.body.append(notice);
  const stateKey = s => s ? s.state + ':' + (s.info?.latestVersion || s.version || s.cachedInfo?.latestVersion || '') + ':' + (s.message || '') : '';

  function renderNotice() {
    const v = updateView(status);
    const hide = !v.show || (closedKey && closedKey === stateKey(status)) || (v.postponable && v.postponable === postponed && !status?.manual);
    const focused = notice.contains(doc.activeElement) ? (doc.activeElement.dataset.updateAction || doc.activeElement.textContent) : null;
    notice.hidden = !!hide;
    if (hide) return;
    notice.dataset.tone = v.tone; notice.dataset.state = v.key;
    notice.replaceChildren(drawUpdateCard(v, 'notice'));
    if (focused) {
      const again = [...notice.querySelectorAll('button')].find(b => b.dataset.updateAction === focused || b.textContent === focused);
      if (again) again.focus({ preventScroll: true });
    }
  }

  function renderUpdateSettings() {
    const v = updateView(status);
    const check = el('button', { type: 'button', class: 'small', id: 'updateCheckButton', text: 'Check for updates' });
    check.dataset.updateAction = 'check';
    if (['downloading', 'installing'].includes(status?.state) || status?.state === 'checking') check.disabled = true;
    check.addEventListener('click', () => run('check'));
    const facts = el('dl', {},
      el('dt', { text: 'Installed' }), el('dd', {}, UI?.copyLine ? UI.copyLine(v.from || installedText, 'Installed version') : v.from),
      el('dt', { text: 'Last check' }), el('dd', { text: whenText(lastCheckedAt) }),
      el('dt', { text: 'Next check' }), el('dd', { text: 'Automatic: at startup, every five minutes while Frame Builder is open and online, and when you return after two minutes.' }),
      el('dt', { text: 'Verification' }), el('dd', { text: "Downloads come only from Frame Builder's GitHub releases over HTTPS. Each file is checked against the release's SHA-256 digest and Windows file identity before it can be installed." }),
      el('dt', { text: 'Your control' }), el('dd', { text: 'Frame Builder never downloads, installs or restarts on its own. One previous version is kept for rollback.' }));
    const more = el('details', { class: 'update-info', id: 'updateInfoDetails' }, el('summary', { text: 'Update information' }), facts);
    const card = drawUpdateCard(v, 'settings');
    return UI.settingsGroup('App updates', check, card, more);
  }

  function openDetails() {
    if (!UI) return;
    UI.showSettings();
    const target = doc.getElementById('appUpdatesSection');
    if (target) { target.scrollIntoView({ block: 'start' }); const b = doc.getElementById('updateSettingsPrimary') || doc.getElementById('updateCheckButton'); b?.focus({ preventScroll: true }); }
  }

  function postpone(version) {
    postponed = version;
    try { localStorage.setItem(POSTPONE_KEY, version); } catch {}
    renderNotice();
  }

  function openInstallDialog() {
    if (!UI) return run('install');
    const version = status?.version || info?.latestVersion || '';
    const tick = text => el('li', {}, svg('tick'), el('span', { text }));
    const body = [
      info?.notes?.length || info?.latestVersion ? drawWhatsNew(info?.latestVersion === version ? info : { latestVersion: version, notes: info?.notes || [] }, 12) : null,
      el('ul', { class: 'assurances' },
        tick('Frame Builder closes, installs the verified update and reopens.'),
        tick('Your model settings and preferences are saved and come back after the restart.'),
        tick('Your settings folder and the previous version are kept, so the update can be rolled back.')),
      el('p', { class: 'muted', text: 'Finish any export first and close other copies of Frame Builder.' })
    ].filter(Boolean);
    return UI.dialog({
      title: 'Install Frame Builder ' + version + '?', subtitle: 'Review the update before restarting', body,
      actions: [
        { label: 'Cancel', value: 'cancel' },
        { label: 'Install and restart', kind: 'primary', id: 'updateInstallButton', dataset: { updateAction: 'install' }, busyLabel: 'Preparing...',
          run: async ctx => { ctx.showError(''); try { await bridge.installUpdate(); } catch (error) { throw Error(cleanMessage(error)); } return false; } }
      ]
    });
  }

  async function run(action) {
    try {
      if (action === 'check') { closedKey = null; postponed = null; try { localStorage.removeItem(POSTPONE_KEY); } catch {} await bridge.checkUpdate(); }
      else if (action === 'download') { busyAction = 'download'; renderNotice(); await bridge.downloadUpdate(); }
      else if (action === 'review') { await openInstallDialog(); }
      else if (action === 'install') { await bridge.installUpdate(); }
    } catch (error) {
      // The main process also reports failures as an update state, which the notice shows.
      if (!status || !['download-error', 'install-error', 'error'].includes(status.state)) {
        status = { state: 'install-error', message: cleanMessage(error) };
        render();
      }
    } finally { if (busyAction === action) busyAction = ''; }
  }

  function render() {
    renderNotice();
    if (UI) UI.refreshSettings();
  }
  function onStatus(s) {
    if (!s) return;
    if (s.state === 'checking' && !s.manual) return;
    if (s.info?.latestVersion) info = s.info;
    else if (s.cachedInfo?.latestVersion && !info) info = s.cachedInfo;
    if (s.checkedAt) lastCheckedAt = s.checkedAt;
    if (s.state !== 'downloading') busyAction = '';
    if (stateKey(s) !== stateKey(status)) closedKey = null;
    status = s;
    render();
  }
  if (UI) UI.registerSettingsSection({ render: () => { const node = renderUpdateSettings(); node.id = 'appUpdatesSection'; return node; } });
  bridge.onUpdateStatus(onStatus);
  bridge.getUpdateStatus().then(onStatus).catch(() => {});
  window.FrameUpdateUI = Object.freeze({ updateView, render: () => render() });
})();
