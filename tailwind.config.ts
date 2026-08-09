import type { Config } from "tailwindcss";

export default {
	darkMode: ["class"],
	content: [
		"./pages/**/*.{ts,tsx}",
		"./components/**/*.{ts,tsx}",
		"./app/**/*.{ts,tsx}",
		"./src/**/*.{ts,tsx}",
	],
	prefix: "",
	theme: {
		container: {
			center: true,
			padding: '2rem',
			screens: {
				'2xl': '1400px'
			}
		},
		extend: {
			fontFamily: {
				sans: ['Manrope', 'ui-sans-serif', 'system-ui', 'sans-serif'],
				display: ['Fraunces', 'Georgia', 'ui-serif', 'serif'],
			},
			colors: {
				border: 'hsl(var(--border))',
				hairline: 'hsl(var(--hairline))',
				input: 'hsl(var(--input))',
				ring: 'hsl(var(--ring))',
				background: 'hsl(var(--background))',
				foreground: 'hsl(var(--foreground))',
				surface: {
					DEFAULT: 'hsl(var(--surface))',
					strong: 'hsl(var(--surface-strong))',
				},
				coral: {
					DEFAULT: 'hsl(var(--coral))',
					soft: 'hsl(var(--coral-soft))',
				},
				blush: 'hsl(var(--blush))',
				lavender: {
					DEFAULT: 'hsl(var(--lavender))',
					soft: 'hsl(var(--lavender-soft))',
				},
				peach: {
					DEFAULT: 'hsl(var(--peach))',
					soft: 'hsl(var(--peach-soft))',
				},
				cream: 'hsl(var(--cream))',
				ivory: 'hsl(var(--ivory))',
				charcoal: 'hsl(var(--charcoal))',
				nav: {
					DEFAULT: 'hsl(var(--nav))',
					foreground: 'hsl(var(--nav-foreground))',
				},
				primary: {
					DEFAULT: 'hsl(var(--primary))',
					foreground: 'hsl(var(--primary-foreground))'
				},
				secondary: {
					DEFAULT: 'hsl(var(--secondary))',
					foreground: 'hsl(var(--secondary-foreground))'
				},
				destructive: {
					DEFAULT: 'hsl(var(--destructive))',
					foreground: 'hsl(var(--destructive-foreground))'
				},
				muted: {
					DEFAULT: 'hsl(var(--muted))',
					foreground: 'hsl(var(--muted-foreground))'
				},
				accent: {
					DEFAULT: 'hsl(var(--accent))',
					foreground: 'hsl(var(--accent-foreground))'
				},
				popover: {
					DEFAULT: 'hsl(var(--popover))',
					foreground: 'hsl(var(--popover-foreground))'
				},
				card: {
					DEFAULT: 'hsl(var(--card))',
					foreground: 'hsl(var(--card-foreground))'
				},
				phase: {
					menstrual: 'hsl(var(--phase-menstrual))',
					follicular: 'hsl(var(--phase-follicular))',
					ovulation: 'hsl(var(--phase-ovulation))',
					luteal: 'hsl(var(--phase-luteal))',
					pms: 'hsl(var(--phase-pms))',
				},
				sidebar: {
					DEFAULT: 'hsl(var(--surface))',
					foreground: 'hsl(var(--foreground))',
					primary: 'hsl(var(--primary))',
					'primary-foreground': 'hsl(var(--primary-foreground))',
					accent: 'hsl(var(--surface-strong))',
					'accent-foreground': 'hsl(var(--foreground))',
					border: 'hsl(var(--hairline))',
					ring: 'hsl(var(--ring))'
				}
			},
			borderRadius: {
				lg: 'var(--radius)',
				md: 'calc(var(--radius) - 4px)',
				sm: 'calc(var(--radius) - 8px)',
				'2xl': '1.5rem',
				'3xl': '1.75rem',
				'4xl': '2rem',
			},
			boxShadow: {
				card: 'var(--shadow-card)',
				float: 'var(--shadow-float)',
			},
			transitionTimingFunction: {
				quiet: 'cubic-bezier(0.22, 0.61, 0.36, 1)',
			},
			keyframes: {
				'accordion-down': {
					from: { height: '0' },
					to: { height: 'var(--radix-accordion-content-height)' }
				},
				'accordion-up': {
					from: { height: 'var(--radix-accordion-content-height)' },
					to: { height: '0' }
				}
			},
			animation: {
				'accordion-down': 'accordion-down 0.2s ease-out',
				'accordion-up': 'accordion-up 0.2s ease-out'
			}
		}
	},
	plugins: [require("tailwindcss-animate")],
} satisfies Config;
