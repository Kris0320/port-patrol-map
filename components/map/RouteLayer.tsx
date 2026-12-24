import { COLORS, PORT } from '@/lib/colors'
import { pointAlong } from '@/lib/geo'
import type { Execution, Point, Route } from '@/types/schema'

const points = (pts: Point[]) => pts.map((p) => `${p.x},${p.y}`).join(' ')

/** Where the takeoff label sits: beside the marker, or on a small map above it, then below it once the device has left. */
export const takeoffLabel = (p: Point, small: boolean, left: boolean) =>
  small ? { x: p.x - 20, y: p.y + (left ? 12 : -38), w: 40, h: 16 } : { x: p.x - 64, y: p.y - 8, w: 40, h: 16 }

/** Planned route in white, flown part in green. After a lost link the rest turns dashed and dim. */
export function RouteLayer({ route, execution, project, small }: { route: Route; execution: Execution; project: (p: Point) => Point; /** Zoomed out on a phone. */ small: boolean }) {
  const path = route.path.map(project)
  const legs = path.slice(1).map((b, i) => ({ a: path[i], b }))
  const { progress, phase } = execution
  const { point, leg } = pointAlong(route.path, progress * route.lengthM)
  const here = project(point)
  const interrupted = phase === 'link_lost' || phase === 'ended' || phase === 'reconnecting'
  const takeoff = phase === 'idle' || phase === 'scheduled' ? null : path[0]
  const reached = progress >= 1 ? route.waypoints.length : progress > 0 ? leg : 0

  return (
    <g className="pointer-events-none">
      <g opacity={interrupted ? 0.5 : 1}>
        <polyline points={points(path.slice(0, 2))} stroke={COLORS.ink} strokeWidth="2" strokeDasharray="7 6" fill="none" />
        <polyline points={points(path.slice(1))} stroke={COLORS.ink} strokeWidth="2.5" strokeDasharray={interrupted ? '4 6' : undefined} strokeLinejoin="round" fill="none" />
        {legs.map(({ a, b }, i) => {
          const length = Math.hypot(b.x - a.x, b.y - a.y)
          // The arrow sits in the middle of a leg. It goes once the green line touches it, so no half arrow shows behind the line.
          const flown = i < leg || (i === leg && progress > 0 && Math.hypot(here.x - a.x, here.y - a.y) > length / 2 - 8)
          if (flown || length < 70) return null
          const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
          return <path key={i} transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${deg})`} d="M-5 -6 L6 0 L-5 6 Z" fill={COLORS.ink} />
        })}
      </g>
      {progress > 0 && (
        <polyline points={points([...path.slice(0, leg + 1), here])} stroke={COLORS.ok} strokeWidth="4" strokeLinejoin="round" fill="none" />
      )}
      {takeoff && (
        // Label sits left of the marker: the device's own labels are below it at launch.
        <g transform={`translate(${takeoff.x} ${takeoff.y})`}>
          <circle r="5.5" fill={COLORS.label} stroke={COLORS.muted} strokeWidth="2" />
          <text x={small ? 0 : -26} dy={small ? (progress > 0 ? 24 : -26) : 4} textAnchor={small ? 'middle' : 'end'} fontSize="12" fill={COLORS.muted} stroke={COLORS.label} strokeWidth="3" paintOrder="stroke">起飞点</text>
        </g>
      )}
      {route.waypoints.map((w, i) => {
        const p = project(w)
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <circle r={small ? 7.5 : 10.5} fill={i < reached ? COLORS.ok : interrupted ? PORT.plannedDim : COLORS.ink} stroke={COLORS.label} strokeWidth="2" />
            <text textAnchor="middle" dy={small ? 3.2 : 4} fontSize={small ? 9 : 11.5} fontWeight="700" fill={COLORS.label}>{i + 1}</text>
          </g>
        )
      })}
    </g>
  )
}
