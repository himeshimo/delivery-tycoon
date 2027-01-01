// Gate 3. Original mono PCM generated locally, routed to the existing gate bus.
// Keep the acoustic event separate from the animation and its interaction state.
const BoardingAudio = (() => {
  const rate = 24000, tau = 2 * Math.PI, nominalTravel = .42;
  const { sin, exp, min } = Math;
  const buffers = new Map();
  let owner;
  function pulse(data, start, seconds, hz, amp) {
    const n = Math.round(seconds * rate), offset = Math.round(start * rate);
    for (let i = 0; i < n; i++) {
      const t = i / rate, a = tau * hz * t;
      const envelope = min(1, t / .003, (n - i - 1) / (.012 * rate));
      data[offset+i] += amp * envelope * (.74 + .26 * exp(-30*t)) *
        (sin(a) + .12 * sin(2*a) + .05 * sin(3*a));
    }
  }

  function drive(data, opening) {
    // Short solenoid, brushed motor accelerating/decelerating, damped end stop.
    let seed = opening ? 131 : 317, phase = 0, low = 0, high = 0;
    for (let i = 0; i < data.length; i++) {
      const t = i / rate, u = i / (data.length-1);
      seed = (Math.imul(1664525,seed) + 1013904223) >>> 0;
      const noise = seed / 2147483648 - 1;
      low += .10 * (noise - low);
      high += .52 * (noise - high);
      const speed = min(1, u * 4.4, (1-u) * 3.7);
      phase += tau / rate * ((opening ? 89 : 74) + 91 * speed + 3 * sin(39*t));
      const motor = speed * (.082 * sin(phase) + .042 * sin(3*phase)
                    + .018 * sin(6*phase) + .11 * (high-low));
      const release = exp(-106*t) * (.24*noise + .12*sin(tau*785*t));
      const d = Math.max(0, t - (nominalTravel-.048));
      const stop = min(1, d/.0012) * exp(-82*d) * (opening ? .54 : 1) *
                   (.33*low + .17*noise + .26*sin(tau*145*d) + .14*sin(tau*358*d));
      data[i] = (motor + release + stop) * min(1, t/.001, (data.length-1-i)/96);
    }
  }

  function clip(ctx, event) {
    if (owner !== ctx) { buffers.clear(); owner = ctx; }
    if (buffers.has(event)) return buffers.get(event);
    const seconds = event === 'ok' ? .19 : event === 'error' ? .36 : nominalTravel;
    const buffer = ctx.createBuffer(1, Math.round(rate*seconds), rate);
    const data = buffer.getChannelData(0);
    if (event === 'ok') {
      pulse(data, 0, .074, 1760, .23);
      pulse(data, .086, .104, 2349, .225);
    } else if (event === 'error') {
      pulse(data, 0, .14, 492, .27);
      pulse(data, .18, .18, 369, .29);
    } else drive(data, event === 'open');
    buffers.set(event, buffer);
    return buffer;
  }

  function play(event, travel = nominalTravel) {
    const bus = GateAudio16.output;
    const moving = event === 'open' || event === 'close';
    if ((!moving && event !== 'ok' && event !== 'error') || GateAudio16.muted || !bus) return;
    const ctx = bus.context;
    function trigger() {
      if (ctx.state !== 'running' || GateAudio16.muted || bus !== GateAudio16.output) return;
      try {
        const voice = ctx.createBufferSource();
        voice.buffer = clip(ctx, event);
        if (moving && Number.isFinite(travel) && travel > 0)
          voice.playbackRate.value = nominalTravel / travel;
        voice.connect(bus);
        voice.onended = () => voice.disconnect();
        voice.start(ctx.currentTime);
      } catch { /* A missing audio device must never block the gate. */ }
    }
    if (ctx.state === 'running') return trigger();
    // unlock() on the first button press may still be resuming the shared context.
    // Do not queue an old scan for a later unlock or return to this tab.
    if (ctx.state === 'suspended') {
      const resume = () => {
        clearTimeout(expire);
        ctx.removeEventListener('statechange', resume);
        trigger();
      };
      const expire = setTimeout(() => ctx.removeEventListener('statechange', resume), 200);
      ctx.addEventListener('statechange', resume);
    }
  }
  return { unlock: () => GateAudio16.unlock(), play };
})();
