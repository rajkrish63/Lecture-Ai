import React from 'react';
import {View, ViewStyle, StyleSheet} from 'react-native';
import {useTheme} from '../../hooks';

interface ModernCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
  variant?: 'elevated' | 'flat' | 'outlined';
}

export const ModernCard: React.FC<ModernCardProps> = ({
  children,
  style,
  variant = 'elevated',
}) => {
  const theme = useTheme();

  const getVariantStyle = () => {
    switch (variant) {
      case 'elevated':
        return {
          backgroundColor: theme.colors.surface,
          borderRadius: theme.borders.default,
          shadowColor: theme.colors.shadow,
          shadowOffset: {width: 0, height: 4},
          shadowOpacity: 0.1,
          shadowRadius: 10,
          elevation: 4,
        };
      case 'flat':
        return {
          backgroundColor: theme.colors.surfaceVariant,
          borderRadius: theme.borders.default,
        };
      case 'outlined':
        return {
          backgroundColor: 'transparent',
          borderRadius: theme.borders.default,
          borderWidth: 1,
          borderColor: theme.colors.outline,
        };
      default:
        return {};
    }
  };

  return <View style={[getVariantStyle(), styles.card, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    padding: 16,
    overflow: 'hidden',
  },
});
