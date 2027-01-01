// Standalone migration trial. Coordinates are local metres (east, up, south).
// No global Three.js, DOM, train timetable, city identifiers or network calls.
function horizontal({x,z}) {
  if (!Number.isFinite(x) || !Number.isFinite(z)) throw new TypeError('Invalid local point')
  return {x,z}
}

export function bindRegion({start, lookup, airAddress}) {
  if (typeof start !== 'function' || typeof lookup !== 'function' ||
      !['player','focus'].includes(airAddress)) throw new TypeError('Invalid region')
  return {
    // Host resolves the vertical walking surface and contact after loading these cells.
    initialFocus: () => horizontal(start()),
    locate(player, focus, aerial = false) {
      const body = horizontal(player)
      const centre = aerial ? horizontal(focus) : body
      const labelAt = aerial && airAddress === 'focus' ? centre : body
      const label = lookup(labelAt.x, labelAt.z)
      return {body, centre, labelAt, label: typeof label === 'string' && label.trim() ? label : null}
    }
  }
}

// Query capabilities before registering render hooks, never switch mid-frame.
// The release's four-cascade scheduler assumes one clock owner, and seconds.
export function renderPlan({revision, instanceHook, cascades, shadowOwner, compileAsync}) {
  const supported = String(revision) === '170'
  return {
    compact: supported && instanceHook === 'rcInstances-v1',
    schedule: supported && cascades === 4 && shadowOwner === 'available',
    precompile: compileAsync === true
  }
}

const scheduled = new WeakSet()
// Install only on an isolated renderer before its first frame. A second owner
// (including a native shadow driver) must never be silently replaced.
export function prepareRenderer({T, renderer, csm, camera, instanceHook, shadowOwner}, hooks) {
  const plan = renderPlan({
    revision:T.REVISION,
    instanceHook: renderer.rcInstances == null ? instanceHook : null,
    cascades:csm?.lights?.length,
    shadowOwner: renderer.shadowMap?.autoUpdate === false || scheduled.has(csm) ? 'host' : shadowOwner,
    compileAsync: typeof renderer.compileAsync === 'function'
  })
  if (plan.compact && typeof hooks?.visibility !== 'function') throw new Error('Missing visibility hook')
  if (plan.schedule && (!camera || typeof hooks?.shadowSchedule !== 'function' ||
      !csm.lights.every(light => light?.shadow))) throw new Error('Missing shadow dependencies')
  if (plan.compact) hooks.visibility(T,renderer)
  const refresh = plan.schedule ? hooks.shadowSchedule(T,csm,camera) : null
  if (refresh) scheduled.add(csm)
  return {plan,refresh}
}

// One sign face, one owner. A permit must be specific to both asset and target.
// No fallback to an unreviewed file. A null selection keeps the mounting geometry.
export function selectArtwork({preferred, fallback}, target) {
  if (!['personal','public'].includes(target)) throw new RangeError('Unknown audience')
  for (const asset of [preferred, fallback]) {
    if (asset?.id && asset.allowed?.[target] === true) return asset.id
  }
  return null
}
