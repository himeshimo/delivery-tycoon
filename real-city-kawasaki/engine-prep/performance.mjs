// Input: contiguous wall-clock intervals in ms. Pass actual draw timestamps
// separately when the host can idle. Never remove long frames from a trial.
export function summarize(intervals) {
  if (!intervals.length) throw new RangeError('Missing frame intervals')
  const sorted = Float64Array.from(intervals, ms => {
    if (!(Number.isFinite(ms) && ms > 0)) throw new RangeError('Invalid frame interval')
    return ms
  }).sort().reverse()
  const n = sorted.length, k = Math.ceil(n * .01)
  const fps = a => 1000 * a.length / a.reduce((sum,t) => sum+t,0)
  return {
    frames:n, fps:fps(sorted), low:fps(sorted.subarray(0,k)),
    maxMs:sorted[0], p95ms:sorted[Math.floor(.05*n)],
    over100:sorted.reduce((sum,t) => sum + Number(t>100),0)
  }
}

// Fixed storage: finish a trial before reusing the recorder. No per-frame sort,
// memory growth or GL synchronization. Stage codes belong to the test harness.
export function frameTrial(capacity) {
  if (!Number.isSafeInteger(capacity) || capacity <= 0) throw new RangeError('Invalid sample count')
  const samples = new Float64Array(capacity), stage = new Uint16Array(capacity)
  let last, count = 0, slowest = 0, startMs, endMs
  return {
    tick(nowMs, stageId=0) {
      if (count === capacity) throw new RangeError('Trial already complete')
      if (!Number.isFinite(nowMs) || (last !== undefined && nowMs<=last)) throw new RangeError('Invalid clock')
      if (!Number.isInteger(stageId) || stageId < 0 || stageId > 65535) throw new RangeError('Invalid stage')
      if (last !== undefined) {
        samples[count] = nowMs-last
        stage[count] = stageId
        if (!count || samples[count] > samples[slowest]) {
          slowest=count
          startMs=last
          endMs=nowMs
        }
        count++
      }
      last = nowMs
      return count === capacity
    },
    finish() {
      if (count !== capacity) throw new Error('Incomplete trial')
      return {...summarize(samples), worstFrame:slowest+1, startMs, endMs, stageAtEnd:stage[slowest]}
    }
  }
}

// Analyze only after the trial. Concurrent tasks may overlap, so elapsed times
// are never summed. Use one monotonic host clock for input stamps and intervals.
export function traceSummary({begin,ready,spans},worst) {
  const range=(a,b)=>Number.isFinite(a)&&Number.isFinite(b)&&a<=b
  if (!range(begin,ready) || !range(worst.startMs,worst.endMs)) throw new RangeError('Invalid time range')
  const tasks=spans.map(({name,start,end})=>{
    if (!name || !range(start,end)) throw new RangeError('Invalid task')
    const overlap=(a,b)=>Math.max(0,Math.min(end,b)-Math.max(start,a))
    return {name, startupMs:overlap(begin,ready), worstOverlapMs:overlap(worst.startMs,worst.endMs)}
  })
  return {readyMs:ready-begin,tasks}
}
