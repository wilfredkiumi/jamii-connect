import Ionicons from '@expo/vector-icons/Ionicons';
import { getCountryFlag } from '@jamii/validation';
import { useState } from 'react';
import { FlatList, Modal, Pressable, SafeAreaView, Text, TextInput, View } from 'react-native';

import { colours, radius, space } from '@/lib/theme';

/**
 * A compact "Lives in: Anywhere" style button that opens a searchable country
 * list. An empty value means anywhere.
 */
export function CountrySelect({
  label,
  anyLabel,
  value,
  countries,
  onChange,
}: {
  label: string;
  anyLabel: string;
  value: string;
  countries: readonly string[];
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const shown = q ? countries.filter((c) => c.toLowerCase().includes(q)) : countries;

  const pick = (country: string) => {
    onChange(country);
    setOpen(false);
    setQuery('');
  };

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${value || anyLabel}`}
        style={({ pressed }) => ({
          flex: 1,
          flexDirection: 'row',
          alignItems: 'center',
          gap: space.xs,
          borderWidth: 1,
          borderColor: value ? colours.terracotta : colours.clay300,
          backgroundColor: value ? '#FFF4EC' : colours.white,
          borderRadius: radius.md,
          paddingHorizontal: space.md,
          paddingVertical: space.sm,
          opacity: pressed ? 0.7 : 1,
        })}>
        <Text numberOfLines={1} style={{ flex: 1, fontSize: 14, color: value ? colours.terracotta : colours.clay700, fontWeight: value ? '600' : '400' }}>
          {value ? `${getCountryFlag(value)} ${value}` : anyLabel}
        </Text>
        <Ionicons name="chevron-down" size={16} color={colours.clay500} />
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colours.paper }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', padding: space.lg, gap: space.md }}>
            <Text style={{ flex: 1, fontSize: 18, fontWeight: '700', color: colours.clay }}>{label}</Text>
            <Pressable onPress={() => setOpen(false)} accessibilityRole="button" hitSlop={8}>
              <Text style={{ color: colours.terracotta, fontWeight: '600', fontSize: 16 }}>Close</Text>
            </Pressable>
          </View>
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search countries"
            placeholderTextColor={colours.clay400}
            autoCorrect={false}
            style={{
              marginHorizontal: space.lg,
              marginBottom: space.sm,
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
          <FlatList
            data={q ? shown : ['', ...shown]}
            keyExtractor={(c) => c || '__any'}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <Pressable onPress={() => pick(item)} style={({ pressed }) => ({ paddingHorizontal: space.lg, paddingVertical: space.md, backgroundColor: pressed ? colours.white : undefined, flexDirection: 'row', alignItems: 'center' })}>
                <Text style={{ flex: 1, fontSize: 16, color: colours.clay }}>{item ? `${getCountryFlag(item)}  ${item}` : anyLabel}</Text>
                {item === value ? <Ionicons name="checkmark" size={20} color={colours.terracotta} /> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </>
  );
}
