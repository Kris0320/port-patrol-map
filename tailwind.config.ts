import type { Config } from 'tailwindcss'

export default {
  content: ['./app/**/*.tsx', './components/**/*.tsx'],
  theme: {
    extend: {
      colors: {
        sea: '#0A141D',
        land: '#15202A',
        panel: '#111A23',
        raised: '#1B2733',
        line: '#2C3B49',
        ink: '#E9F0F5',
        muted: '#A3B3C0',
        faint: '#8393A1',
        // Status colors: each one carries a single meaning across map, chat and task card.
        ok: '#3FD28B',
        warn: '#F2B04A',
        off: '#8B9AA7',
        danger: '#FF6B66',
        zone: '#62A8FF',
        action: '#2468D8',
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', '"PingFang SC"', '"Microsoft YaHei"', '"Noto Sans SC"', 'sans-serif'],
      },
    },
  },
} satisfies Config
