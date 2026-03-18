import React from 'react';
import {View, Text, StyleSheet, TouchableOpacity, ViewStyle} from 'react-native';
import {useTheme} from '../../hooks';
import {useSafeAreaInsets} from 'react-native-safe-area-context';

interface ModernHeaderProps {
  title: string;
  leftAction?: React.ReactNode;
  rightAction?: React.ReactNode;
  showDivider?: boolean;
  style?: ViewStyle;
}

export const ModernHeader: React.FC<ModernHeaderProps> = ({
  title,
  leftAction,
  rightAction,
  showDivider = true,
  style,
}) => {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.container,
        {
          paddingTop: Math.max(insets.top, 12),
          backgroundColor: theme.colors.surface,
          borderBottomWidth: showDivider ? 1 : 0,
          borderBottomColor: theme.colors.outline,
        },
        style,
      ]}>
      <View style={styles.content}>
        <View style={styles.sideAction}>{leftAction}</View>
        <Text style={[styles.title, {color: theme.colors.onSurface}]}>
          {title}
        </Text>
        <View style={styles.sideAction}>{rightAction}</View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 48,
  },
  sideAction: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    fontFamily: 'Inter-Bold',
  },
});
