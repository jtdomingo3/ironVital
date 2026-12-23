import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';
import { formatMMSS } from '../logic/timerEngine';
import { useTheme } from '../theme/ThemeContext';

export const CircularTimer: React.FC<{
  remainingMs: number;
  totalDurationMs: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
  accentColor?: string;
  isPaused?: boolean;
}> = ({
  remainingMs,
  totalDurationMs,
  size = 188,
  strokeWidth = 12,
  label = 'REST',
  accentColor,
  isPaused = false,
}) => {
  const { theme } = useTheme();
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const progress =
    totalDurationMs > 0
      ? Math.max(0, Math.min(1, remainingMs / totalDurationMs))
      : 0;
  const strokeDashoffset = circumference * (1 - progress);
  const secondsDisplay = Math.max(0, Math.ceil(remainingMs / 1000));
  const ringColor = accentColor ?? (secondsDisplay <= 10 ? theme.colors.danger : theme.colors.accent);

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
          stroke={ringColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </Svg>
      <View style={styles.center}>
        <Text style={[styles.tag, { color: ringColor }]}>{isPaused ? 'PAUSED' : label}</Text>
        <Text style={[styles.time, { color: theme.colors.text }]}>
          {secondsDisplay < 60 ? `${secondsDisplay}s` : formatMMSS(secondsDisplay)}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  center: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tag: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.5,
  },
  time: {
    fontSize: 44,
    fontWeight: '900',
    marginTop: 2,
    letterSpacing: -1,
  },
});
