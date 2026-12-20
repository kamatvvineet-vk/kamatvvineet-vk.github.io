// Shareable replay: reduce the open trace with shareTrace, show the user everything the file will contain, then put
// the result into the single-file template (dist/web/replay.html) and download it. Nothing is uploaded.
import { shareTrace } from '../core/index.js';
import { $, esc } from './util.js';
const SLOT = '<script type="application/json" id="replay-data">null</script>';
/** Puts the payload into the template's data slot. `<` is escaped so no name can close the script element. */
export function fillTemplate(template, payload) {
    const at = template.indexOf(SLOT);
    if (at < 0 || template.indexOf(SLOT, at + 1) >= 0)
        throw new Error('replay template must contain the data slot exactly once');
    const json = JSON.stringify(payload).replace(/</g, '\\u003c');
    return template.replace(SLOT, () => `<script type="application/json" id="replay-data">${json}</script>`);
}
/** The payload embedded in this page, or null when this is the normal viewer. */
export function readPayload() {
    const el = document.getElementById('replay-data');
    if (!el)
        return null;
    const p = JSON.parse(el.textContent || 'null');
    return p && p.trace ? p : null;
}
const LABEL = { agents: 'Agents and roles', tools: 'Tools and models', projects: 'Projects and apps', files: 'Files', tasks: 'Task labels' };
function download(text, name) {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([text], { type: 'text/html' }));
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
/** Opens the review dialog. */
export function openExportDialog(req) {
    const dlg = $('#exportDlg'), msg = $('#expMsg'), box = (id) => $(id);
    for (const id of ['#expFiles', '#expProjects', '#expTasks'])
        box(id).checked = req.sim;
    msg.textContent = '';
    const opts = () => ({ files: box('#expFiles').checked, projects: box('#expProjects').checked, tasks: box('#expTasks').checked });
    const render = () => {
        const names = shareTrace(req.trace, opts()).names;
        $('#expNames').innerHTML = Object.keys(LABEL).map(k => names[k].length
            ? `<div class="expGroup"><b>${LABEL[k]}</b> <span class="muted">(${names[k].length})</span><div class="expList">${names[k].slice(0, 200).map(n => `<code>${esc(n)}</code>`).join(' ')}${names[k].length > 200 ? ` <span class="muted">and ${names[k].length - 200} more</span>` : ''}</div></div>` : '').join('');
    };
    for (const id of ['#expFiles', '#expProjects', '#expTasks'])
        box(id).onchange = render;
    $('#expCancel').onclick = () => dlg.close();
    $('#expSave').onclick = async () => {
        msg.textContent = '';
        try {
            const res = await fetch('./replay.html');
            if (!res.ok)
                throw new Error(`HTTP ${res.status}`);
            const out = fillTemplate(await res.text(), { trace: shareTrace(req.trace, opts()).trace, brain: req.brain, speed: req.speed });
            download(out, 'shadowcortex-replay.html');
            dlg.close();
        }
        catch (e) {
            msg.textContent = `Could not save: the replay template was not available from this server (${e.message}). Nothing was saved. Run npm run build and restart.`;
        }
    };
    render();
    dlg.showModal();
}
