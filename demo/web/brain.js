const R = (key, label, area, x, y, rx, ry, col) => ({ key, label, area, x, y, rx, ry, col });
/** Where each kind of node lives. Real sessions use planning/action/memory/helpers/input; the simulator's richer
 *  set of roles also fills integration, perception and checking. */
export const REGIONS = {
    planning: R('planning', 'PLANNING', 'prefrontal', -0.62, -0.2, 0.22, 0.3, '#7cc4ff'),
    action: R('action', 'ACTION', 'motor strip', -0.08, -0.57, 0.04, 0.3, '#5eead4'),
    memory: R('memory', 'MEMORY', 'temporal · hippocampus', -0.08, 0.42, 0.3, 0.15, '#ffb454'),
    helpers: R('helpers', 'HELPERS', 'parietal', 0.45, -0.35, 0.2, 0.22, '#b48cff'),
    integration: R('integration', 'INTEGRATION', 'parietal', 0.45, -0.35, 0.2, 0.22, '#b48cff'),
    perception: R('perception', 'PERCEPTION', 'occipital', 0.76, 0.02, 0.14, 0.26, '#38bdf8'),
    checking: R('checking', 'CHECKING', 'cingulate · error monitoring', -0.3, 0.06, 0.15, 0.13, '#ff8fab'),
    input: R('input', 'INPUT', 'brainstem', 0.36, 0.86, 0.04, 0.06, '#f9e27d'),
};
const LABEL_AT = {
    planning: [-0.72, -0.62], action: [-0.36, -0.86], memory: [-0.3, 0.74], helpers: [0.66, -0.72], integration: [0.66, -0.72],
    perception: [0.86, -0.36], checking: [-0.46, 0.24], input: [0.62, 1.02],
};
export const labelAt = (k) => LABEL_AT[k];
/** Region by role. Claude Code: main/tool/file/subagent/user. Simulator and agent frameworks: by keyword in the
 *  agent's name, so "Researcher", "research_agent" and "web-researcher" all land in perception. */
const KEYWORDS = [
    ['checking', /review|test|verif|critic|judge|evaluat|qa\b|audit|check|guard/],
    ['perception', /research|search|retriev|browse|scrap|fetch|crawl|read/],
    ['action', /code|coder|dev|engineer|worker|execut|driver|navigator|build|implement|fix/],
    ['integration', /synth|summar|aggregat|merg|report|writer|editor|compos/],
    ['planning', /main|lead|orchestr|peer|supervis|manag|plan|coordinat|triage|rout|dispatch|boss/],
];
export function regionOf(a) {
    switch (a.role) {
        case 'tool': return 'action';
        case 'file':
        case 'board': return 'memory';
        case 'user': return 'input';
    }
    if (a.role.startsWith('subagent'))
        return 'helpers';
    const r = a.role.toLowerCase();
    for (const [k, re] of KEYWORDS)
        if (re.test(r))
            return k;
    return a.parent < 0 ? 'planning' : 'helpers'; // an unrecognised top-level agent is the one planning the run
}
// the motor strip runs just in front of the central sulcus, from the top of the head down toward the fissure
const STRIP = [[0.02, -0.86], [-0.18, -0.28]];
/** Approximate area of a region at spread 1, in world units (for sizing it to its population). */
export function regionArea(k, rx, ry) {
    if (k === 'action')
        return Math.hypot((STRIP[1][0] - STRIP[0][0]) * rx, (STRIP[1][1] - STRIP[0][1]) * ry) * 2 * REGIONS.action.rx * rx;
    const r = REGIONS[k];
    return Math.PI * r.rx * rx * r.ry * ry;
}
/** Node id's spot in its region (normalised). depth01 = 1 puts it at the core, 0 anywhere out to the edge
 *  (files sink deeper the more they are used). spread grows the region with its population. */
export function spot(k, id, depth01 = 0, spread = 1) {
    const h = (id * 0.7548776662) % 1, g = (id * 0.6180339887) % 1;
    if (k === 'action') { // along the strip, with some width
        const u = 0.04 + 0.92 * g, off = (h - 0.5) * 2 * REGIONS.action.rx * spread;
        return [STRIP[0][0] + (STRIP[1][0] - STRIP[0][0]) * u + off, STRIP[0][1] + (STRIP[1][1] - STRIP[0][1]) * u + off * 0.3];
    }
    const r = REGIONS[k], ang = id * 2.39996323 + h * 1.3, d = (0.2 + 0.8 * (1 - depth01)) * Math.sqrt(0.08 + 0.92 * h);
    return [r.x + Math.cos(ang) * r.rx * spread * d, r.y + Math.sin(ang) * r.ry * spread * d];
}
const CEREBRUM = [[-0.98, 0.05], [-0.95, -0.36], [-0.76, -0.7], [-0.42, -0.92], [0, -0.98], [0.4, -0.9], [0.72, -0.64],
    [0.93, -0.26], [0.97, 0.1], [0.84, 0.36], [0.58, 0.44], [0.32, 0.44], [0.16, 0.6], [-0.18, 0.68], [-0.44, 0.58],
    [-0.56, 0.38], [-0.66, 0.33], [-0.86, 0.3]];
const SULCI = [
    [[0.12, -0.97], [0.04, -0.6], [-0.04, -0.25], [-0.12, 0.08]], // central sulcus
    [[-0.56, 0.32], [-0.22, 0.2], [0.18, 0.08], [0.46, -0.1]], // lateral (Sylvian) fissure
    [[-0.2, -0.93], [-0.27, -0.5], [-0.34, -0.12]], // precentral
    [[0.34, -0.88], [0.26, -0.5], [0.22, -0.18]], // postcentral
    [[-0.46, 0.47], [-0.1, 0.38], [0.24, 0.28], [0.56, 0.18]], // superior temporal
    [[-0.78, -0.52], [-0.56, -0.5], [-0.36, -0.58]], // frontal
    [[-0.86, -0.16], [-0.62, -0.18], [-0.42, -0.24]],
    [[0.46, -0.6], [0.62, -0.4], [0.82, -0.3]], // parietal / occipital
    [[0.7, -0.02], [0.84, 0.14]],
];
const CEREBELLUM = { x: 0.62, y: 0.6, rx: 0.3, ry: 0.17 };
const STEM = [[[0.22, 0.5], [0.26, 0.78], [0.29, 1.04]], [[0.42, 0.56], [0.44, 0.8], [0.45, 1.04]]];
/** Catmull-Rom through the control points; closed curves wrap around. */
function smooth(pts, closed, per = 8) {
    const out = [], n = pts.length, at = (i) => pts[closed ? (i + n) % n : Math.max(0, Math.min(n - 1, i))];
    const segs = closed ? n : n - 1;
    for (let i = 0; i < segs; i++) {
        const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
        for (let k = 0; k < per; k++) {
            const t = k / per, t2 = t * t, t3 = t2 * t;
            out.push([0, 1].map(d => 0.5 * (2 * p1[d] + (-p0[d] + p2[d]) * t + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * t2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * t3)));
        }
    }
    out.push(closed ? out[0] : pts[n - 1]);
    return out;
}
/** The silhouette in world units: rim = outer contours (cerebrum, cerebellum, stem), folds = sulci and folia. */
export function outline(rx, ry) {
    const w = (ps) => ps.map(([x, y]) => [x * rx, y * ry]);
    const c = CEREBELLUM, ell = (sx, sy, a0 = 0, a1 = Math.PI * 2, n = 48) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (a1 - a0) * i / n; return [c.x + Math.cos(a) * c.rx * sx, c.y + Math.sin(a) * c.ry * sy]; });
    const folia = [0.7, 0.45].map(k => ell(k, k, Math.PI * 0.05, Math.PI * 0.95, 24)).concat([ell(0.85, 0.3, Math.PI * 1.1, Math.PI * 1.9, 20)]);
    return {
        rim: [w(smooth(CEREBRUM, true)), w(ell(1, 1)), ...STEM.map(s => w(smooth(s, false)))],
        folds: [...SULCI.map(s => w(smooth(s, false))), ...folia.map(w)],
    };
}
// ---------- axons ----------
/** Control point of the curved axon between nodes lo < hi (canonical order, so both directions share one curve). */
export function bend(lo, hi, x0, y0, x1, y1) {
    const mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = x1 - x0, dy = y1 - y0;
    const k = ((lo * 31 + hi * 17) % 7 - 3) / 3 * 0.14 + ((lo + hi) & 1 ? 0.12 : -0.12); // varied, never straight
    return [mx - dy * k, my + dx * k];
}
/** Point at u on the quadratic curve p0 → c → p1. */
export const onCurve = (x0, y0, cx, cy, x1, y1, u) => {
    const v = 1 - u;
    return [v * v * x0 + 2 * v * u * cx + u * u * x1, v * v * y0 + 2 * v * u * cy + u * u * y1];
};
