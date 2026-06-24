import { View, type ViewProps } from 'react-native';
import { Children, isValidElement } from 'react';

import { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type ThemedViewProps = ViewProps & {
  lightColor?: string;
  darkColor?: string;
  type?: ThemeColor;
};

export function ThemedView({ style, lightColor, darkColor, type, children, ...otherProps }: ThemedViewProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const themeColor = theme[type ?? 'background'];
  const backgroundColor = scheme === 'dark' ? darkColor ?? themeColor : lightColor ?? themeColor;

  // Filter children to remove empty text nodes (whitespace)
  const filteredChildren = Children.toArray(children).filter(child => {
    if (typeof child === 'string') {
      return child.trim() !== '';
    }
    return isValidElement(child);
  });

  return (
    <View style={[{ backgroundColor }, style]} {...otherProps}>
      {filteredChildren}
    </View>
  );
}
