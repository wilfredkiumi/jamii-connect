import type { PostWithAuthor } from '@jamii/types';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';

import { QueryList } from '@/components/list-screen';
import { Avatar, Card } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { ago, place } from '@/lib/format';
import { colours, radius, space, type } from '@/lib/theme';

function PostCard({ post }: { post: PostWithAuthor }) {
  return (
    <Card>
      <Pressable onPress={() => router.push(`/members/${post.author.id}`)} style={{ flexDirection: 'row', gap: space.md, alignItems: 'center' }}>
        <Avatar uri={post.author.avatar_url} name={post.author.full_name} />
        <View style={{ flex: 1 }}>
          <Text style={type.heading}>{post.author.full_name ?? 'Jamii member'}</Text>
          <Text style={type.small}>{[place(post.author.location, post.author.country), ago(post.created_at)].filter(Boolean).join(' · ')}</Text>
        </View>
      </Pressable>
      <Text style={[type.body, { marginTop: space.md }]}>{post.content}</Text>
      {post.photos.length > 0 ? (
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs, marginTop: space.md }}>
          {post.photos.map((photo) => (
            <Image
              key={photo.id}
              source={{ uri: photo.url }}
              style={{ width: post.photos.length === 1 ? '100%' : '49%', aspectRatio: post.photos.length === 1 ? 4 / 3 : 1, borderRadius: radius.md }}
              contentFit="cover"
            />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

export default function Home() {
  return (
    <View style={{ flex: 1 }}>
      <QueryList
        queryKey={['posts']}
        queryFn={() => unwrap(api.listPosts<PostWithAuthor>())}
        renderItem={(post) => <PostCard post={post} />}
        empty={{ title: 'No posts yet', body: 'Say hello to the community. Your post could be the first.' }}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="New post"
        onPress={() => router.push('/posts/new')}
        style={{
          position: 'absolute',
          right: space.lg,
          bottom: space.lg,
          width: 56,
          height: 56,
          borderRadius: 28,
          backgroundColor: colours.terracotta,
          alignItems: 'center',
          justifyContent: 'center',
          shadowColor: '#000',
          shadowOpacity: 0.2,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 4 },
          elevation: 4,
        }}>
        <Ionicons name="add" size={28} color={colours.white} />
      </Pressable>
    </View>
  );
}
