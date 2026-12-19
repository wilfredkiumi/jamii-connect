import { useMutation, useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';

import { Button, FormError } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { pickPhoto, type PickedPhoto } from '@/lib/photos';
import { colours, radius, space } from '@/lib/theme';

/** Matches MAX_POST_PHOTOS on the API. */
const MAX_PHOTOS = 4;

export default function NewPost() {
  const queryClient = useQueryClient();
  const [content, setContent] = useState('');
  const [photos, setPhotos] = useState<PickedPhoto[]>([]);

  const post = useMutation({
    mutationFn: () => unwrap(api.createPost({ content: content.trim(), tags: [], photos: photos.map((p) => ({ uri: p.uri })) })),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['posts'] });
      router.back();
    },
  });

  const addPhoto = async (source: 'camera' | 'library') => {
    try {
      const photo = await pickPhoto({ source });
      if (photo) setPhotos((current) => [...current, photo].slice(0, MAX_PHOTOS));
    } catch (error) {
      Alert.alert('Photo not added', error instanceof Error ? error.message : 'Please try another photo.');
    }
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colours.white }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ padding: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
        <TextInput
          autoFocus
          multiline
          value={content}
          onChangeText={setContent}
          placeholder="Share news, ask for advice or say hello"
          placeholderTextColor={colours.clay400}
          maxLength={5000}
          style={{ minHeight: 140, fontSize: 17, lineHeight: 24, color: colours.clay, textAlignVertical: 'top' }}
        />
        {photos.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            {photos.map((photo, i) => (
              <View key={photo.uri}>
                <Image source={{ uri: photo.uri }} style={{ width: 96, height: 96, borderRadius: radius.md }} contentFit="cover" />
                <Pressable
                  accessibilityLabel="Remove photo"
                  onPress={() => setPhotos((current) => current.filter((_, j) => j !== i))}
                  style={{ position: 'absolute', top: 4, right: 4, backgroundColor: 'rgba(28,25,23,0.7)', borderRadius: 12, padding: 2 }}>
                  <Ionicons name="close" size={18} color={colours.white} />
                </Pressable>
              </View>
            ))}
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', gap: space.sm }}>
          <Button title="Camera" variant="secondary" style={{ flex: 1 }} disabled={photos.length >= MAX_PHOTOS} onPress={() => addPhoto('camera')} />
          <Button title="Photos" variant="secondary" style={{ flex: 1 }} disabled={photos.length >= MAX_PHOTOS} onPress={() => addPhoto('library')} />
        </View>
        <FormError message={post.error?.message ?? null} />
        <Button title="Post" onPress={() => post.mutate()} loading={post.isPending} disabled={!content.trim() && photos.length === 0} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
