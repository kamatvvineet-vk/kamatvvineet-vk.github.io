import { childrenOf, detect } from './detectors.js';
import { mineHabits } from './habits.js';
export function analyze(trace, opts = {}) {
    const anomalies = detect(trace.agents, trace.events, trace.endT, { ...trace.detect, ...opts });
    // agents caught in a failure don't contribute habits; duplicate work is still otherwise normal work
    const excluded = new Uint8Array(trace.agents.length);
    for (const a of anomalies)
        if (a.type !== 'duplicate')
            for (const n of a.nodes)
                excluded[n] = 1;
    const { habits, instances } = mineHabits(trace.agents, trace.events, excluded, opts);
    const timeline = trace.events.concat(anomalies).sort((a, b) => a.t - b.t);
    return { timeline, anomalies, habits, instances, kids: childrenOf(trace.agents) };
}
