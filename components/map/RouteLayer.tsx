import type { Point, Route } from '@/types/schema'

/** Preview route: travel leg dashed, patrol leg solid, direction arrows, numbered waypoints. */
export function RouteLayer({ route, project }: { route: Route; project: (p: Point) => Point }) {
  const path = route.path.map(project)
  const legs = path.slice(1).map((b, i) => ({ a: path[i], b }))
  return (
    <g className="pointer-events-none">
      <path d={`M${path[0].x} ${path[0].y} L${path[1].x} ${path[1].y}`} stroke="#E9F0F5" strokeWidth="2" strokeDasharray="7 6" fill="none" />
      <polyline points={path.slice(1).map((p) => `${p.x},${p.y}`).join(' ')} stroke="#E9F0F5" strokeWidth="2.5" strokeLinejoin="round" fill="none" />
      {legs.map(({ a, b }, i) => {
        if (Math.hypot(b.x - a.x, b.y - a.y) < 70) return null
        const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
        return <path key={i} transform={`translate(${(a.x + b.x) / 2} ${(a.y + b.y) / 2}) rotate(${deg})`} d="M-5 -6 L6 0 L-5 6 Z" fill="#E9F0F5" />
      })}
      {route.waypoints.map((w, i) => {
        const p = project(w)
        return (
          <g key={i} transform={`translate(${p.x} ${p.y})`}>
            <circle r="10.5" fill="#E9F0F5" stroke="#0E1820" strokeWidth="2" />
            <text textAnchor="middle" dy="4" fontSize="11.5" fontWeight="700" fill="#0E1820">{i + 1}</text>
          </g>
        )
      })}
    </g>
  )
}
