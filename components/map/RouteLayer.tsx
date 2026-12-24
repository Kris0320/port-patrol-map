import { pointAlong } from '@/lib/geo'
import type { Execution, Point, Route } from '@/types/schema'

const points = (pts: Point[]) => pts.map((p) => `${p.x},${p.y}`).join(' ')

/** Planned route in white, flown part in green. After a lost link the rest turns dashed and dim. */
export function RouteLayer({ route, execution, project }: { route: Route; execution: Execution; project: (p: Point) => Point }) {
  const path = route.path.map(project)
  const legs = path.slice(1).map((b, i) => ({ a: path[i], b }))
  const { progress, phase } = execution
  const { point, leg } = pointAlong(route.path, progress * route.lengthM)
  const interrupted = phase === 'link_lost' || phase === 'ended' || phase === 'reconnecting'
  const takeoff = phase === 'idle' || phase === 'scheduled' ? null : path[0]
  const reached = progress >= 1 ? route.waypoints.length : progress > 0 ? leg : 0

  return (
    <g className="pointer-events-none">
      <g opacity={interrupted ? 0.5 : 1}>
        <polyline points={points(path.slice(0, 2))} stroke="#E9F0F5" strokeWidth="2" strokeDasharray="7 6" fill="none" />
        <polyline points={points(path.slice(1))} stroke="#E9F0F5" strokeWidth="2.5" strokeDasharray={interrupted ? '4 6' : undefined} strokeLinejoin="round" fill="none" />
        {legs.map(({ a, b }, i) => {
          if (i < leg || Math.hypot(b.x - a.x, b.y - a.y) < 70) return null
          const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
          return <path key={i} transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${deg})`} d="M-5 -6 L6 0 L-5 6 Z" fill="#E9F0F5" />
        })}
      </g>
      {progress > 0 && (
        <polyline points={points([...path.slice(0, leg + 1), project(point)])} stroke="#3FD28B" strokeWidth="4" strokeLinejoin="round" fill="none" />
      )}
      {takeoff && (
        // Label sits left of the marker: the device's own labels are below it at launch.
        <g transform={`translate(${takeoff.x} ${takeoff.y})`}>
          <circle r="5.5" fill="#0E1820" stroke="#9FB0BC" strokeWidth="2" />
          <text x="-26" dy="4" textAnchor="end" fontSize="12" fill="#9FB0BC" stroke="#0E1820" strokeWidth="3" paintOrder="stroke">起飞点</text>
        </g>
      )}
      {route.waypoints.map((w, i) => {
        const p = project(w)
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <circle r="10.5" fill={i < reached ? '#3FD28B' : interrupted ? '#9AA9B5' : '#E9F0F5'} stroke="#0E1820" strokeWidth="2" />
            <text textAnchor="middle" dy="4" fontSize="11.5" fontWeight="700" fill="#0E1820">{i + 1}</text>
          </g>
        )
      })}
    </g>
  )
}
