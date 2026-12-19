import DateTimePicker, { type DateTimePickerEvent } from '@react-native-community/datetimepicker';
import { format } from 'date-fns';
import { enGB } from 'date-fns/locale';
import { useState, type ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';

import { colours, radius, space } from '@/lib/theme';

/** A scrolling form that keeps the focused field above the keyboard. */
export function FormScreen({ children }: { children: ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView
        style={{ backgroundColor: colours.paper }}
        contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 }}
        keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

export function FieldLabel({ children }: { children: string }) {
  return <Text style={{ fontSize: 14, fontWeight: '600', color: colours.clay700 }}>{children}</Text>;
}

/** Pick one value from a short list, shown as tappable pills. */
const SEARCHABLE_OVER = 15;

export function OptionPicker<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly (T | { value: T; label: string })[];
  value: T | '';
  onChange: (value: T) => void;
}) {
  // Long lists (countries) get a search box and show a handful of chips at a time.
  const searchable = options.length > SEARCHABLE_OVER;
  const [query, setQuery] = useState('');
  const textOf = (option: T | { value: T; label: string }) => (typeof option === 'string' ? option : option.label);
  const valueOf = (option: T | { value: T; label: string }) => (typeof option === 'string' ? option : option.value);
  let shown = options;
  if (searchable) {
    const q = query.trim().toLowerCase();
    const matches = q ? options.filter((o) => textOf(o).toLowerCase().includes(q)) : options.slice(0, 8);
    shown = matches.slice(0, 12);
    const selected = options.find((o) => valueOf(o) === value);
    if (selected && !shown.includes(selected)) shown = [selected, ...shown];
  }

  return (
    <View style={{ gap: space.sm }}>
      <FieldLabel>{label}</FieldLabel>
      {searchable ? (
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={`Search ${label.toLowerCase()}`}
          placeholderTextColor={colours.clay400}
          accessibilityLabel={`Search ${label.toLowerCase()}`}
          autoCorrect={false}
          style={{
            borderWidth: 1,
            borderColor: colours.clay300,
            borderRadius: radius.md,
            paddingHorizontal: space.md,
            paddingVertical: space.sm,
            fontSize: 15,
            backgroundColor: colours.white,
            color: colours.clay700,
          }}
        />
      ) : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }} accessibilityRole="radiogroup">
        {searchable && shown.length === 0 ? <Text style={{ color: colours.clay500 }}>No matches.</Text> : null}
        {shown.map((option) => {
          const v = typeof option === 'string' ? option : option.value;
          const text = typeof option === 'string' ? option : option.label;
          const selected = v === value;
          return (
            <Pressable
              key={v}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              onPress={() => onChange(v)}
              style={{
                paddingHorizontal: space.md,
                paddingVertical: space.sm,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: selected ? colours.terracotta : colours.clay300,
                backgroundColor: selected ? '#FBE6DC' : colours.white,
              }}>
              <Text style={{ color: selected ? colours.terracotta : colours.clay700, fontWeight: '600', fontSize: 14 }}>{text}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export function ToggleRow({ label, hint, value, onChange }: { label: string; hint?: string; value: boolean; onChange: (value: boolean) => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1 }}>
        <Text style={{ fontSize: 15, fontWeight: '600', color: colours.clay }}>{label}</Text>
        {hint ? <Text style={{ fontSize: 13, color: colours.clay500 }}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colours.terracotta, false: colours.clay300 }} thumbColor={colours.white} />
    </View>
  );
}

/** A list of short items, such as skills or service areas, added one at a time. */
export function TagInput({ label, values, onChange, placeholder }: { label: string; values: string[]; onChange: (values: string[]) => void; placeholder?: string }) {
  const [draft, setDraft] = useState('');
  const add = () => {
    const item = draft.trim();
    if (item && !values.includes(item)) onChange([...values, item]);
    setDraft('');
  };
  return (
    <View style={{ gap: space.sm }}>
      <FieldLabel>{label}</FieldLabel>
      {values.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
          {values.map((v) => (
            <Pressable
              key={v}
              accessibilityLabel={`Remove ${v}`}
              onPress={() => onChange(values.filter((x) => x !== v))}
              style={{ flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colours.clay100, borderRadius: radius.pill, paddingHorizontal: space.md, paddingVertical: 6 }}>
              <Text style={{ color: colours.clay700, fontSize: 14 }}>{v}</Text>
              <Text style={{ color: colours.clay500, fontSize: 14 }}>×</Text>
            </Pressable>
          ))}
        </View>
      ) : null}
      <TextInput
        value={draft}
        onChangeText={setDraft}
        onSubmitEditing={add}
        onBlur={add}
        submitBehavior="submit"
        returnKeyType="done"
        placeholder={placeholder ?? 'Type one and press return'}
        placeholderTextColor={colours.clay400}
        style={{ height: 48, borderWidth: 1, borderColor: colours.clay300, borderRadius: radius.md, paddingHorizontal: space.md, fontSize: 16, color: colours.clay, backgroundColor: colours.white }}
      />
    </View>
  );
}

const pad = (n: number) => String(n).padStart(2, '0');
const toLocalInput = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

/**
 * Date and time, in the member's own time zone. iOS shows the compact native
 * picker inline; Android opens the date dialog, then the time dialog; the web
 * build (used for quick checks) falls back to the browser's own input.
 */
export function DateTimeField({
  label,
  value,
  onChange,
  minimumDate,
  optional,
}: {
  label: string;
  value: Date | null;
  onChange: (value: Date | null) => void;
  minimumDate?: Date;
  optional?: boolean;
}) {
  const [androidStep, setAndroidStep] = useState<'date' | 'time' | null>(null);

  if (Platform.OS === 'web') {
    return (
      <View style={{ gap: space.sm }}>
        <FieldLabel>{label}</FieldLabel>
        <TextInput
          // React Native Web passes unknown props through to the <input>.
          {...({ type: 'datetime-local' } as object)}
          accessibilityLabel={label}
          value={value ? toLocalInput(value) : ''}
          onChangeText={(text) => onChange(text ? new Date(text) : null)}
          style={{ height: 48, borderWidth: 1, borderColor: colours.clay300, borderRadius: radius.md, paddingHorizontal: space.md, fontSize: 16, color: colours.clay, backgroundColor: colours.white }}
        />
      </View>
    );
  }

  const handle = (event: DateTimePickerEvent, picked?: Date) => {
    if (Platform.OS === 'android') {
      if (event.type !== 'set' || !picked) return setAndroidStep(null);
      onChange(picked);
      return setAndroidStep(androidStep === 'date' ? 'time' : null);
    }
    if (picked) onChange(picked);
  };

  return (
    <View style={{ gap: space.sm }}>
      <FieldLabel>{label}</FieldLabel>
      {Platform.OS === 'ios' && value ? (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <DateTimePicker value={value} mode="datetime" display="compact" minimumDate={minimumDate} onChange={handle} accentColor={colours.terracotta} locale="en-GB" />
          {optional ? (
            <Pressable onPress={() => onChange(null)} accessibilityRole="button">
              <Text style={{ color: colours.clay500, fontWeight: '600' }}>Clear</Text>
            </Pressable>
          ) : null}
        </View>
      ) : (
        <Pressable
          accessibilityRole="button"
          onPress={() => (Platform.OS === 'ios' ? onChange(nextHour()) : setAndroidStep('date'))}
          style={{ height: 48, borderWidth: 1, borderColor: colours.clay300, borderRadius: radius.md, paddingHorizontal: space.md, justifyContent: 'center', backgroundColor: colours.white }}>
          <Text style={{ fontSize: 16, color: value ? colours.clay : colours.clay400 }}>
            {value ? format(value, 'EEE d MMM yyyy, HH:mm', { locale: enGB }) : optional ? 'Add (optional)' : 'Choose a date and time'}
          </Text>
        </Pressable>
      )}
      {androidStep ? (
        <DateTimePicker value={value ?? nextHour()} mode={androidStep} is24Hour minimumDate={minimumDate} onChange={handle} />
      ) : null}
    </View>
  );
}

function nextHour() {
  const d = new Date();
  d.setHours(d.getHours() + 1, 0, 0, 0);
  return d;
}
