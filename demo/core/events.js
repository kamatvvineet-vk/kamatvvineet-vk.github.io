// The shared event format. Every source (simulator, Claude Code logs, OpenTelemetry, ...) is converted into
// this shape; everything downstream (replay, layout, tracing, detectors, habit mining) only reads this.
// State at time t is a fold over the events with e.t <= t, so live view, replay and scrubbing share one code path.
export const isModel = (a) => a?.model === true;
/** Roles that are not agents themselves: shared memory, files, tools, the human. */
const PASSIVE = new Set(['board', 'file', 'tool', 'user']);
export const isActor = (a) => !PASSIVE.has(a.role);
/** Wall-clock ms for trace time t, if the trace has a time map. */
export function wallClock(trace, t) {
    const m = trace.timeMap;
    if (!m || !m.length)
        return null;
    let lo = 0, hi = m.length - 1;
    if (t <= m[0].t)
        return m[0].wall - (m[0].t - t);
    while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (m[mid].t <= t)
            lo = mid;
        else
            hi = mid - 1;
    }
    return m[lo].wall + (t - m[lo].t);
}
/** Undirected pair key; valid for ids < 65536. */
export const pairKey = (a, b) => a < b ? a * 65536 + b : b * 65536 + a;
export const pairOf = (k) => [Math.floor(k / 65536), k % 65536];
export const agentLabel = (a) => a.name ? (a.role === 'board' ? 'blackboard:' : '') + a.name : `${a.role} #${a.id}`;
/** Tools that only look things up. Calling one between two identical failures doesn't change anything, so it
 *  must not end a retry streak (Grep/Glob/WebSearch in Claude Code; search_*, get_*, list_*, … elsewhere). */
const READ_ONLY = /^(read|grep|glob|ls|websearch|webfetch|notebookread|todowrite|toolsearch|askuserquestion)$|^(search|get|list|fetch|lookup|find|query|read|describe|show|check|view)(_|$)|(^|[_:])(search|lookup|pitfalls|past_runs|tool_reliability)$/i;
export const isReadOnlyTool = (name) => READ_ONLY.test(name);
