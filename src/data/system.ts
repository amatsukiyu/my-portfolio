// Data for the /system page. Every `cls` is a literal string (never built with a template
// string) so Tailwind's source scan sees it and generates the utility.

export interface ColorToken {
  name: string; // tier-2 variable name, without the leading --
  cls: string; // background utility mapped in global.css (@theme inline)
  light: string; // resolved value in :root
  dark: string; // resolved value in .dark
}

export interface TypeStep {
  name: string;
  cls: string;
  px: number;
}

export interface SpaceStep {
  unit: number; // Tailwind spacing unit (1 unit = 4px)
  cls: string;
  px: number;
}

// Tier-2 colour tokens from src/styles/tokens.css, in file order.
export const colors: ColorToken[] = [
  { name: 'background', cls: 'bg-background', light: '#FAFAFA', dark: '#0A0A0A' },
  { name: 'foreground', cls: 'bg-foreground', light: '#0A0A0A', dark: '#F5F5F5' },
  { name: 'card', cls: 'bg-card', light: '#FFFFFF', dark: '#111111' },
  { name: 'card-foreground', cls: 'bg-card-foreground', light: '#0A0A0A', dark: '#F5F5F5' },
  { name: 'popover', cls: 'bg-popover', light: '#FFFFFF', dark: '#111111' },
  { name: 'popover-foreground', cls: 'bg-popover-foreground', light: '#0A0A0A', dark: '#F5F5F5' },
  { name: 'primary', cls: 'bg-primary', light: '#0A0A0A', dark: '#C8FF00' },
  { name: 'primary-foreground', cls: 'bg-primary-foreground', light: '#FAFAFA', dark: '#0A0A0A' },
  { name: 'secondary', cls: 'bg-secondary', light: '#F4F4F5', dark: '#161616' },
  { name: 'secondary-foreground', cls: 'bg-secondary-foreground', light: '#0A0A0A', dark: '#F5F5F5' },
  { name: 'muted', cls: 'bg-muted', light: '#F4F4F5', dark: '#161616' },
  { name: 'muted-foreground', cls: 'bg-muted-foreground', light: '#6E6E77', dark: '#A1A1AA' },
  { name: 'accent', cls: 'bg-accent', light: '#F4F4F5', dark: '#161616' },
  { name: 'accent-foreground', cls: 'bg-accent-foreground', light: '#0A0A0A', dark: '#F5F5F5' },
  { name: 'border', cls: 'bg-border', light: '#E5E5E5', dark: '#1F1F1F' },
  { name: 'input', cls: 'bg-input', light: '#D4D4D8', dark: '#1F1F1F' },
  { name: 'ring', cls: 'bg-ring', light: '#0A0A0A', dark: '#C8FF00' },
  { name: 'brand', cls: 'bg-brand', light: '#C8FF00', dark: '#C8FF00' },
  { name: 'brand-text', cls: 'bg-brand-text', light: '#4D6B00', dark: '#C8FF00' },
  { name: 'success', cls: 'bg-success', light: '#15803D', dark: '#4ADE80' },
  { name: 'success-foreground', cls: 'bg-success-foreground', light: '#FFFFFF', dark: '#0A0A0A' },
  { name: 'success-subtle', cls: 'bg-success-subtle', light: '#F0FDF4', dark: '#052E16' },
  { name: 'warning', cls: 'bg-warning', light: '#B45309', dark: '#FBBF24' },
  { name: 'warning-foreground', cls: 'bg-warning-foreground', light: '#FFFFFF', dark: '#0A0A0A' },
  { name: 'warning-subtle', cls: 'bg-warning-subtle', light: '#FFFBEB', dark: '#451A03' },
  { name: 'info', cls: 'bg-info', light: '#1D4ED8', dark: '#60A5FA' },
  { name: 'info-foreground', cls: 'bg-info-foreground', light: '#FFFFFF', dark: '#0A0A0A' },
  { name: 'info-subtle', cls: 'bg-info-subtle', light: '#EFF6FF', dark: '#172554' },
  { name: 'danger', cls: 'bg-danger', light: '#B91C1C', dark: '#F87171' },
  { name: 'danger-foreground', cls: 'bg-danger-foreground', light: '#FFFFFF', dark: '#0A0A0A' },
  { name: 'danger-subtle', cls: 'bg-danger-subtle', light: '#FEF2F2', dark: '#450A0A' },
  { name: 'destructive', cls: 'bg-destructive', light: '#B91C1C', dark: '#F87171' },
  { name: 'meta', cls: 'bg-meta', light: '#52525B', dark: '#A1A1AA' },
  { name: 'code-bg', cls: 'bg-code-bg', light: '#F4F4F5', dark: '#161616' },
  { name: 'kbd-border', cls: 'bg-kbd-border', light: '#D4D4D8', dark: '#2E2E2E' },
];

// The nine text sizes defined in global.css (Tailwind's defaults are removed).
export const typeScale: TypeStep[] = [
  { name: 'text-xs', cls: 'text-xs', px: 12 },
  { name: 'text-label', cls: 'text-label', px: 13 },
  { name: 'text-sm', cls: 'text-sm', px: 14 },
  { name: 'text-base', cls: 'text-base', px: 16 },
  { name: 'text-lg', cls: 'text-lg', px: 18 },
  { name: 'text-2xl', cls: 'text-2xl', px: 24 },
  { name: 'text-4xl', cls: 'text-4xl', px: 32 },
  { name: 'text-5xl', cls: 'text-5xl', px: 48 },
  { name: 'text-6xl', cls: 'text-6xl', px: 64 },
];

// The ten spacing steps allowed in layouts.
export const spacing: SpaceStep[] = [
  { unit: 1, cls: 'w-1', px: 4 },
  { unit: 2, cls: 'w-2', px: 8 },
  { unit: 3, cls: 'w-3', px: 12 },
  { unit: 4, cls: 'w-4', px: 16 },
  { unit: 6, cls: 'w-6', px: 24 },
  { unit: 8, cls: 'w-8', px: 32 },
  { unit: 12, cls: 'w-12', px: 48 },
  { unit: 16, cls: 'w-16', px: 64 },
  { unit: 24, cls: 'w-24', px: 96 },
  { unit: 32, cls: 'w-32', px: 128 },
];
