import type { Config } from 'tailwindcss'

const config: Config = {
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        primary: {
          DEFAULT: 'hsl(var(--primary))',
          foreground: 'hsl(var(--primary-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        accent: {
          DEFAULT: 'hsl(var(--accent))',
          foreground: 'hsl(var(--accent-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        custom: {
          button: '#D4AF37',
          blueBg: '#1A1A2E',
          blueText: '#6B7FFF',
          redBg: '#2A1A1A',
          redText: '#FF6B6B',
          pinkBg: '#2A1A2A',
          pinkText: '#FF6BF3',
          tealBg: '#1A2A2A',
          tealText: '#6BFFF3',
          yellowBg: '#2A2A1A',
          yellowText: '#F3FF6B',
          purpleBg: '#251A2A',
          purpleText: '#C76BFF',
          customBlue: '#5A6FFF',
          danger: '#FF4757',
          headerColor: '#0A0A0A',
          success: '#2ED573',
          processing: '#5A6FFF',
          toolColor: '#666666',
          contextBgColor: '#0F0F0F',
          contextHoverButtonColor: '#1A1A1A',
          tableHeader: '#1A1A1A',
          tableColumn: '#E0E0E0',
          numberColor: '#1A1A1A',
          warning: '#FFA502',
        },
      },
      fontSize: {
        '3.2xl': '32px',
        '6.5xl': ['64px', '72px'],
      },
      borderRadius: {
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
    },
  },
  plugins: [],
}
export default config
