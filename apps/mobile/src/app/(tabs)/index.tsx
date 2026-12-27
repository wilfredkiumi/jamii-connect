import type { PostWithAuthor, ProfileWithStats } from '@jamii/types';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Pressable, Share, Text, View } from 'react-native';

import { QueryList } from '@/components/list-screen';
import { TrustCard } from '@/components/trust-card';
import { Avatar, Card } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { API_URL } from '@/lib/config';
import { confirmBlock, reportContent } from '@/lib/report';
import { ago, place } from '@/lib/format';
import { colours, radius, space, type } from '@/lib/theme';

function Action({ icon, label, colour, onPress, a11y }: { icon: keyof typeof Ionicons.glyphMap; label?: string; colour?: string; onPress?: () => void; a11y: string }) {
  return (
    <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={a11y} hitSlop={8} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, opacity: pressed ? 0.6 : 1 })}>
      <Ionicons name={icon} size={20} color={colour ?? colours.clay500} />
      {label !== undefined ? <Text style={{ color: colour ?? colours.clay500, fontSize: 14 }}>{label}</Text> : null}
    </Pressable>
  );
}

function PostCard({ post, mine }: { post: PostWithAuthor; mine: boolean }) {
  const queryClient = useQueryClient();
  const [removed, setRemoved] = useState(false);
  const [liked, setLiked] = useState(post.is_liked);
  const [likes, setLikes] = useState(post.likes_count);

  const toggleLike = async () => {
    const was = liked;
    setLiked(!was);
    setLikes((n) => (was ? Math.max(0, n - 1) : n + 1));
    const { data, error } = was ? await api.unlikePost(post.id) : await api.likePost(post.id);
    if (error || !data) {
      setLiked(was);
      setLikes(post.likes_count);
      Alert.alert('Like not saved', error?.message ?? 'Please try again.');
      return;
    }
    setLiked(data.liked);
    setLikes(data.likes_count);
  };

  const share = () => {
    const url = `${API_URL}/posts/${post.id}`;
    const name = post.author.full_name ?? 'A member';
    Share.share({ message: `${name} on Join Jamii: ${post.content.slice(0, 140)}${post.content.length > 140 ? '…' : ''}\n${url}`, url });
  };

  const remove = () =>
    Alert.alert('Delete this post?', 'It will be removed for everyone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          const { error } = await api.deletePost(post.id);
          if (error) return Alert.alert('Post not deleted', error.message);
          setRemoved(true);
          queryClient.invalidateQueries({ queryKey: ['posts'] });
          queryClient.invalidateQueries({ queryKey: ['me'] });
        },
      },
    ]);

  const more = () =>
    Alert.alert('Post options', undefined, [
      ...(mine
        ? [{ text: 'Delete post', style: 'destructive' as const, onPress: remove }]
        : [
            { text: 'Report post', onPress: () => reportContent('post', post.id) },
            {
              text: 'Block author',
              style: 'destructive' as const,
              onPress: () => confirmBlock(post.user_id, post.author?.full_name ?? null, () => queryClient.invalidateQueries({ queryKey: ['posts'] })),
            },
          ]),
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  if (removed) return null;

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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xl, marginTop: space.md }}>
        <Action icon={liked ? 'heart' : 'heart-outline'} colour={liked ? '#DC2626' : undefined} label={String(likes)} onPress={toggleLike} a11y={liked ? 'Unlike' : 'Like'} />
        <Action icon="chatbubble-outline" label={String(post.comments_count ?? 0)} a11y={`${post.comments_count ?? 0} comments`} />
        <Action icon="share-outline" onPress={share} a11y="Share post" />
        <View style={{ flex: 1 }} />
        <Action icon="ellipsis-horizontal" onPress={more} a11y="More options" />
      </View>
    </Card>
  );
}

export default function Home() {
  const me = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  return (
    <View style={{ flex: 1 }}>
      <QueryList
        queryKey={['posts']}
        queryFn={() => unwrap(api.listPosts<PostWithAuthor>())}
        header={<TrustCard />}
        renderItem={(post) => <PostCard post={post} mine={post.user_id === me.data?.id} />}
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
