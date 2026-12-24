import { memo } from 'react'
import { PORT } from '@/lib/colors'

/** Device labels keep off these names. */
export const BERTHS = [{ name: '1号泊位', x: 190, y: 800 }, { name: '2号泊位', x: 1290, y: 830 }]

const BLOCK = { w: 88, h: 22 }

/** Container yards: rows of blocks in groups of three, separated by service roads. */
function yard(x0: number, y0: number, cols: number, groups: number) {
  const out: { x: number; y: number; shade: number }[] = []
  for (let g = 0; g < groups; g++)
    for (let r = 0; r < 3; r++)
      for (let c = 0; c < cols; c++)
        out.push({ x: x0 + c * (BLOCK.w + 14), y: y0 + g * 104 + r * (BLOCK.h + 5), shade: (c * 7 + r * 3 + g * 5) % 3 })
  return out
}
const BLOCKS = [...yard(120, 226, 3, 3), ...yard(764, 226, 5, 3)]
const SHADES = PORT.blocks
const ROAD = PORT.road
const TEXT = { fill: PORT.name, fontSize: 15, letterSpacing: 2, textAnchor: 'middle' as const }

/** Faint filler for the surroundings, so tall or wide windows never show an empty edge. */
const Surroundings = () => (
  <>
    <defs>
      <pattern id="yards" width="372" height="312" patternUnits="userSpaceOnUse" x="-6" y="-182">
        <rect width="372" height="312" fill={PORT.land} />
        <rect width="372" height="30" fill={ROAD} />
        <rect x="336" width="30" height="312" fill={ROAD} />
        {yard(14, 62, 3, 2).map((b) => (
          <rect key={`${b.x}-${b.y}`} x={b.x} y={b.y} width={BLOCK.w} height={BLOCK.h} rx="1.5" fill={SHADES[b.shade]} />
        ))}
      </pattern>
    </defs>
    <g fill="url(#yards)" opacity="0.6">
      <rect x="-4000" y="-4000" width="9600" height="4130" />
      <rect x="-4000" y="168" width="4070" height="368" />
      <rect x="1556" y="168" width="4044" height="368" />
    </g>
  </>
)

const Ship = ({ x, y, h }: { x: number; y: number; h: number }) => (
  <g>
    <path d={`M${x} ${y} h46 v${h - 34} l-23 34 l-23 -34 z`} fill={PORT.ship} stroke={PORT.shipEdge} />
    {Array.from({ length: Math.floor((h - 60) / 22) }, (_, i) => (
      <rect key={i} x={x + 7} y={y + 10 + i * 22} width="32" height="16" fill={PORT.cargo} />
    ))}
  </g>
)

/** Hand-drawn schematic port in world metres. Static, so it never re-renders. */
export const BaseMap = memo(function BaseMap() {
  return (
    <g>
      <rect x="-4000" y="-4000" width="9600" height="9000" fill={PORT.water} />
      {[720, 790, 860, 930, 1000, 1070].map((y) => (
        <path key={y} d={`M-4000 ${y} H5600`} stroke={PORT.wave} strokeWidth="2" />
      ))}
      <path d="M-4000 -4000 H5600 V660 H1190 V880 H1070 V660 H350 V880 H230 V660 H-4000 Z" fill={PORT.land} stroke={PORT.shore} strokeWidth="3" />
      <Surroundings />
      <g fill={ROAD}>
        <rect x="-4000" y="130" width="9600" height="38" />
        <rect x="-4000" y="536" width="9600" height="34" />
        <rect x="446" y="130" width="34" height="440" />
        <rect x="694" y="130" width="34" height="440" />
        <rect x="1296" y="130" width="34" height="440" />
        <rect x="272" y="570" width="36" height="300" />
        <rect x="1112" y="570" width="36" height="300" />
      </g>
      <g stroke={PORT.lane} strokeWidth="1.5" strokeDasharray="12 12">
        <path d="M-4000 149 H5600 M-4000 553 H5600" />
      </g>
      {BLOCKS.map((b) => (
        <rect key={`${b.x}-${b.y}`} x={b.x} y={b.y} width={BLOCK.w} height={BLOCK.h} rx="1.5" fill={SHADES[b.shade]} />
      ))}
      <g fill={PORT.building} stroke={PORT.buildingEdge}>
        <rect x="506" y="280" width="162" height="84" rx="2" />
        <rect x="506" y="384" width="162" height="112" rx="2" />
        <path d="M506 322 H668 M506 440 H668" />
        <rect x="1360" y="226" width="150" height="120" rx="2" />
        <rect x="1360" y="376" width="150" height="110" rx="2" />
      </g>
      {/* Quay cranes */}
      <g stroke={PORT.crane} strokeWidth="3" fill="none">
        {[500, 610, 720, 830, 940].map((x) => (
          <path key={x} d={`M${x} 616 h34 v26 h-34 z M${x + 17} 642 v54`} />
        ))}
      </g>
      <Ship x={360} y={690} h={180} />
      <Ship x={1014} y={700} h={160} />
      <g {...TEXT}>
        <text x="272" y="212">西堆场</text>
        <text x="587" y="376" fontSize="13">仓库</text>
        <text x="640" y="604">码头前沿</text>
        {BERTHS.map((b) => <text key={b.name} x={b.x} y={b.y}>{b.name}</text>)}
        <text x="700" y="800" fill={PORT.waterName}>港池</text>
      </g>
    </g>
  )
})
