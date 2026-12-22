import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type ViewStyle,
} from 'react-native';

import { colours, radius, space, type } from '@/lib/theme';

export function Button({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
}: {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outlineLight';
  loading?: boolean;
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const isDisabled = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        styles[variant],
        pressed && { opacity: 0.85 },
        isDisabled && { opacity: 0.5 },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'danger' ? colours.white : colours.clay} />
      ) : (
        <Text style={[styles.buttonText, (variant === 'secondary' || variant === 'ghost') && { color: colours.clay }]}>
          {title}
        </Text>
      )}
    </Pressable>
  );
}

/** Password fields (secureTextEntry) get a button that shows or hides what was typed. */
export function TextField({ label, error, secureTextEntry, style, ...props }: TextInputProps & { label: string; error?: string | null }) {
  const [visible, setVisible] = useState(false);
  return (
    <View style={{ gap: space.xs }}>
      <Text style={styles.label}>{label}</Text>
      <View>
        <TextInput
          placeholderTextColor={colours.clay400}
          {...(secureTextEntry ? { autoCapitalize: 'none' as const, autoCorrect: false } : null)}
          {...props}
          secureTextEntry={secureTextEntry && !visible}
          style={[styles.input, secureTextEntry && { paddingRight: 48 }, error ? { borderColor: colours.terracotta } : null, style]}
        />
        {secureTextEntry ? (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={visible ? 'Hide password' : 'Show password'}
            onPress={() => setVisible((v) => !v)}
            style={styles.reveal}>
            <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colours.clay500} />
          </Pressable>
        ) : null}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export function FormError({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <View accessibilityRole="alert" style={styles.formError}>
      <Text style={{ color: colours.terracotta, fontSize: 14 }}>{message}</Text>
    </View>
  );
}

export function Avatar({ uri, name, size = 40 }: { uri: string | null | undefined; name: string | null | undefined; size?: number }) {
  const initials = (name ?? '?')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');
  if (uri) {
    return <Image source={{ uri }} style={{ width: size, height: size, borderRadius: size / 2 }} contentFit="cover" />;
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colours.clay200,
        alignItems: 'center',
        justifyContent: 'center',
      }}>
      <Text style={{ fontWeight: '600', color: colours.clay600, fontSize: size * 0.38 }}>{initials || '?'}</Text>
    </View>
  );
}

export function Card({ children, onPress, style }: { children: ReactNode; onPress?: () => void; style?: ViewStyle }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { backgroundColor: colours.clay100 }, style]}>
      {children}
    </Pressable>
  );
}

export function Chip({ label, tone = 'neutral' }: { label: string; tone?: 'neutral' | 'gold' | 'forest' | 'terracotta' }) {
  const tint = { neutral: colours.clay100, gold: '#FDF3DC', forest: '#E3F1E7', terracotta: '#FBE6DC' }[tone];
  const ink = { neutral: colours.clay600, gold: '#8A5A00', forest: colours.forest, terracotta: colours.terracotta }[tone];
  return (
    <View style={{ backgroundColor: tint, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4 }}>
      <Text style={{ color: ink, fontSize: 12, fontWeight: '600' }}>{label}</Text>
    </View>
  );
}

export function CenteredMessage({
  title,
  body,
  action,
}: {
  title: string;
  body?: string;
  action?: { title: string; onPress: () => void };
}) {
  return (
    <View style={styles.centered}>
      <Text style={[type.heading, { textAlign: 'center' }]}>{title}</Text>
      {body ? <Text style={[type.body, { textAlign: 'center', marginTop: space.sm }]}>{body}</Text> : null}
      {action ? <Button title={action.title} onPress={action.onPress} variant="secondary" style={{ marginTop: space.lg }} /> : null}
    </View>
  );
}

export function Loading() {
  return (
    <View style={styles.centered}>
      <ActivityIndicator color={colours.terracotta} />
    </View>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  return (
    <View style={styles.segmented} accessibilityRole="tablist">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={[styles.segment, selected && styles.segmentSelected]}>
            <Text style={[styles.segmentText, selected && { color: colours.clay }]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  button: {
    height: 48,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: space.xl,
  },
  primary: { backgroundColor: colours.terracotta },
  secondary: { backgroundColor: colours.white, borderWidth: 1, borderColor: colours.clay300 },
  ghost: { backgroundColor: 'transparent' },
  danger: { backgroundColor: '#B91C1C' },
  outlineLight: { backgroundColor: 'transparent', borderWidth: 1, borderColor: colours.clay600 },
  buttonText: { color: colours.white, fontSize: 16, fontWeight: '600' },
  label: { fontSize: 14, fontWeight: '600', color: colours.clay700 },
  input: {
    height: 48,
    borderWidth: 1,
    borderColor: colours.clay300,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    fontSize: 16,
    color: colours.clay,
    backgroundColor: colours.white,
  },
  reveal: { position: 'absolute', top: 0, right: 0, width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  error: { fontSize: 13, color: colours.terracotta },
  formError: { backgroundColor: '#FBE6DC', borderRadius: radius.md, padding: space.md },
  card: {
    backgroundColor: colours.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colours.clay200,
    padding: space.lg,
  },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.xxl },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colours.clay100,
    borderRadius: radius.pill,
    padding: 4,
  },
  segment: { flex: 1, height: 36, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  segmentSelected: { backgroundColor: colours.white, shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, shadowOffset: { width: 0, height: 1 } },
  segmentText: { fontSize: 14, fontWeight: '600', color: colours.clay500 },
});
