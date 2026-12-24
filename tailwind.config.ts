import type { Config } from 'tailwindcss'
import { COLORS, LIFT } from './lib/colors'

const ink = [1, 3, 5].map((i) => parseInt(COLORS.ink.slice(i, i + 2), 16)).join(' ')
const lift = (alpha: number) => `rgb(${ink} / ${alpha})`

export default {
  content: ['./app/**/*.tsx', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: { ...COLORS, lift: { DEFAULT: lift(LIFT.rest), hover: lift(LIFT.hover), edge: lift(LIFT.edge) } },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans SC"', 'sans-serif'],
      },
    },
  },
} satisfies Config
