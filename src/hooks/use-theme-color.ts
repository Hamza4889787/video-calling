import { Colors, ThemeColor } from '@/constants/theme';
import { useTheme } from './use-theme';

/**
 * Get a specific color from the current theme
 * @param defaultValue - Fallback value if not found
 * @param colorName - Name of the color from theme
 * @returns The color value for the current theme
 */
export function useThemeColor(
  defaultValue: Record<string, string> = {},
  colorName: ThemeColor | 'tint' = 'text'
): string {
  const theme = useTheme();
  return (theme[colorName as ThemeColor] as string) || defaultValue[colorName] || '#000000';
}
