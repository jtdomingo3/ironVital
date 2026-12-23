import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { authenticateBiometric, canUseBiometrics } from '../services/authService';
import { useTheme } from '../theme/ThemeContext';

export const LockScreen: React.FC<{
  pinCode: string;
  discreetTitle: boolean;
  onUnlock: () => void;
}> = ({ pinCode, discreetTitle, onUnlock }) => {
  const { theme } = useTheme();
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [bioAvailable, setBioAvailable] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const ok = await canUseBiometrics();
      if (!mounted) return;
      setBioAvailable(ok);
      if (ok) {
        const success = await authenticateBiometric(discreetTitle);
        if (success && mounted) onUnlock();
      }
    })();
    return () => {
      mounted = false;
    };
  }, [discreetTitle, onUnlock]);

  const handlePinSubmit = () => {
    if (!pinCode) {
      onUnlock();
      return;
    }
    if (pin.trim() === pinCode) {
      setError('');
      onUnlock();
    } else {
      setError('Incorrect PIN. Try again.');
      setPin('');
    }
  };

  const handleBiometric = async () => {
    const ok = await authenticateBiometric(discreetTitle);
    if (ok) {
      onUnlock();
    } else {
      setError('Biometric check cancelled or failed.');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View
        style={[
          styles.badge,
          { backgroundColor: theme.colors.surfaceEmerald, borderColor: theme.colors.primaryLight },
        ]}
      >
        <Ionicons name="shield-checkmark" size={34} color={theme.colors.primaryLight} />
      </View>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        {discreetTitle ? 'Training Log' : 'IronVital Locked'}
      </Text>
      <Text style={[styles.sub, { color: theme.colors.textMuted }]}>
        {pinCode ? 'Enter your PIN or use biometrics to unlock.' : 'Authenticate to continue.'}
      </Text>

      {pinCode ? (
        <View style={styles.form}>
          <TextInput
            value={pin}
            onChangeText={setPin}
            keyboardType="number-pad"
            secureTextEntry
            maxLength={8}
            placeholder="••••"
            placeholderTextColor={theme.colors.textMuted}
            onSubmitEditing={handlePinSubmit}
            style={[
              styles.input,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.borderStrong,
                color: theme.colors.text,
              },
            ]}
          />
          <Pressable
            onPress={handlePinSubmit}
            style={[styles.btn, { backgroundColor: theme.colors.primary }]}
          >
            <Text style={[styles.btnText, { color: theme.colors.textOnPrimary }]}>Unlock</Text>
          </Pressable>
        </View>
      ) : null}

      {bioAvailable ? (
        <Pressable
          onPress={handleBiometric}
          style={[
            styles.bioBtn,
            { backgroundColor: theme.colors.surface, borderColor: theme.colors.borderStrong },
          ]}
        >
          <Ionicons name="finger-print" size={20} color={theme.colors.accentBright} />
          <Text style={[styles.bioText, { color: theme.colors.text }]}>Use Biometrics</Text>
        </Pressable>
      ) : !pinCode ? (
        <Pressable
          onPress={onUnlock}
          style={[styles.btn, { backgroundColor: theme.colors.primary, marginTop: 16 }]}
        >
          <Text style={[styles.btnText, { color: theme.colors.textOnPrimary }]}>Continue</Text>
        </Pressable>
      ) : null}

      {error ? <Text style={[styles.error, { color: theme.colors.danger }]}>{error}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 28,
  },
  badge: {
    width: 72,
    height: 72,
    borderRadius: 22,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  title: {
    fontSize: 24,
    fontWeight: '900',
  },
  sub: {
    fontSize: 13,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 22,
  },
  form: {
    width: '100%',
    maxWidth: 260,
    gap: 12,
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 16,
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
    letterSpacing: 8,
  },
  btn: {
    borderRadius: 12,
    paddingVertical: 14,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  btnText: {
    fontSize: 15,
    fontWeight: '800',
  },
  bioBtn: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 11,
    paddingHorizontal: 18,
    borderRadius: 12,
    borderWidth: 1,
  },
  bioText: {
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    marginTop: 14,
    fontSize: 13,
    fontWeight: '600',
  },
});
