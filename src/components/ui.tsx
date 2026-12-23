import React from 'react';
import {
  Pressable,
  StyleProp,
  StyleSheet,
  Text,
  View,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle } from 'react-native-svg';
import { UNIVERSAL_BREATH_CUE } from '../data/exercises';
import { useTheme } from '../theme/ThemeContext';

export const Card: React.FC<{
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  elevated?: boolean;
}> = ({ children, style, elevated = false }) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: elevated ? theme.colors.surfaceElevated : theme.colors.surface,
          borderColor: theme.colors.border,
          borderRadius: theme.radius.lg,
          padding: theme.spacing.lg,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
};

export const SectionHeader: React.FC<{
  title: string;
  subtitle?: string;
  right?: React.ReactNode;
}> = ({ title, subtitle, right }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.sectionHeader}>
      <View style={{ flex: 1 }}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{title}</Text>
        {subtitle ? (
          <Text style={[styles.sectionSub, { color: theme.colors.textMuted }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
};

export const Chip: React.FC<{
  label: string;
  active?: boolean;
  tone?: 'emerald' | 'amber' | 'neutral';
  icon?: keyof typeof Ionicons.glyphMap;
  onPress?: () => void;
}> = ({ label, active = false, tone = 'emerald', icon, onPress }) => {
  const { theme } = useTheme();
  const bg = active
    ? tone === 'amber'
      ? theme.colors.accent
      : theme.colors.primary
    : theme.colors.surfaceSoft;
  const border = active
    ? tone === 'amber'
      ? theme.colors.accentBright
      : theme.colors.primaryLight
    : theme.colors.borderStrong;
  const fg = active
    ? tone === 'amber'
      ? theme.colors.textOnAccent
      : theme.colors.textOnPrimary
    : theme.colors.textSecondary;

  const content = (
    <View style={[styles.chip, { backgroundColor: bg, borderColor: border }]}>
      {icon ? <Ionicons name={icon} size={13} color={fg} /> : null}
      <Text style={[styles.chipText, { color: fg }]}>{label}</Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} hitSlop={6}>
        {content}
      </Pressable>
    );
  }
  return content;
};

export const PrimaryButton: React.FC<{
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  tone?: 'emerald' | 'amber' | 'danger';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}> = ({ label, icon, onPress, tone = 'emerald', disabled = false, style }) => {
  const { theme } = useTheme();
  const bg =
    tone === 'amber'
      ? theme.colors.accent
      : tone === 'danger'
      ? theme.colors.danger
      : theme.colors.primary;
  const fg = tone === 'amber' ? theme.colors.textOnAccent : theme.colors.textOnPrimary;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primaryBtn,
        {
          backgroundColor: bg,
          borderRadius: theme.radius.md,
          opacity: disabled ? 0.45 : pressed ? 0.86 : 1,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.primaryBtnText, { color: fg }]}>{label}</Text>
    </Pressable>
  );
};

export const SecondaryButton: React.FC<{
  label: string;
  icon?: keyof typeof Ionicons.glyphMap;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
}> = ({ label, icon, onPress, style }) => {
  const { theme } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.secondaryBtn,
        {
          backgroundColor: theme.colors.surfaceSoft,
          borderColor: theme.colors.borderStrong,
          borderRadius: theme.radius.md,
          opacity: pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {icon ? <Ionicons name={icon} size={16} color={theme.colors.text} /> : null}
      <Text style={[styles.secondaryBtnText, { color: theme.colors.text }]}>{label}</Text>
    </Pressable>
  );
};

export const BreathBanner: React.FC<{ compact?: boolean; customText?: string }> = ({
  compact = false,
  customText,
}) => {
  const { theme } = useTheme();
  return (
    <View
      style={[
        styles.breathBanner,
        {
          backgroundColor: theme.colors.surfaceEmerald,
          borderColor: theme.colors.primaryLight,
          borderRadius: theme.radius.md,
          paddingVertical: compact ? 6 : 8,
          paddingHorizontal: compact ? 10 : 12,
        },
      ]}
    >
      <Ionicons name="pulse-outline" size={14} color={theme.colors.primaryLight} />
      <Text
        style={[
          styles.breathBannerText,
          { color: theme.colors.primaryLight, fontSize: compact ? 11 : 12 },
        ]}
      >
        {customText ?? UNIVERSAL_BREATH_CUE}
      </Text>
    </View>
  );
};

export const ScoreRing: React.FC<{
  value: number;
  max: number;
  size?: number;
  strokeWidth?: number;
  color?: string;
  label?: string;
}> = ({ value, max, size = 76, strokeWidth = 8, color, label }) => {
  const { theme } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circ = 2 * Math.PI * radius;
  const pct = max > 0 ? Math.max(0, Math.min(1, value / max)) : 0;
  const strokeDashoffset = circ * (1 - pct);
  const strokeColor = color ?? theme.colors.primaryLight;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={theme.colors.borderStrong}
          strokeWidth={strokeWidth}
          fill="none"
        />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circ}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={StyleSheet.absoluteFillObject} pointerEvents="none">
        <View style={styles.ringCenter}>
          <Text style={[styles.ringValue, { color: theme.colors.text }]}>
            {value}/{max}
          </Text>
          {label ? (
            <Text style={[styles.ringLabel, { color: theme.colors.textMuted }]}>{label}</Text>
          ) : null}
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
    gap: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontSize: 12,
    marginTop: 2,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 11,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  primaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    paddingHorizontal: 18,
  },
  primaryBtnText: {
    fontSize: 15,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  secondaryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 11,
    paddingHorizontal: 14,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  breathBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  breathBannerText: {
    flex: 1,
    fontWeight: '700',
    lineHeight: 16,
  },
  ringCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringValue: {
    fontSize: 15,
    fontWeight: '800',
  },
  ringLabel: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
});
