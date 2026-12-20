'use client'

import { useState } from 'react'
import Link from 'next/link'
import { formatDistanceToNow } from 'date-fns'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardFooter, CardHeader } from '@/components/ui/card'
import {
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu'
import {
  Heart,
  MessageCircle,
  Share2,
  Bookmark,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { useSaved } from '@/lib/saved-items'
import { RemoteImage } from '@/components/ui/remote-image'
import { ContentActionsMenu } from '@/components/features/ContentActionsMenu'
import { PhotoGrid } from '@/components/features/PhotoGrid'
import { likePost, unlikePost } from '@/lib/api/client'
import type { PostWithAuthor as Post } from '@/types/database'
import BusinessBadge from '@/components/features/BusinessBadge'

interface PostCardProps {
  post: Post
  /** Per-viewer UI state; there is no bookmarks table backing this yet. */
  bookmarked?: boolean
  onLike?: (postId: string) => void
  onBookmark?: (postId: string) => void
  onShare?: (postId: string) => void
}

export default function PostCard({ post, onLike, onBookmark, onShare }: PostCardProps) {
  const [isBookmarked, toggleSaved] = useSaved('post', post.id)
  const [removed, setRemoved] = useState(false)
  const [photos, setPhotos] = useState(post.photos ?? [])
  const [isLiked, setIsLiked] = useState(post.is_liked)
  const [likesCount, setLikesCount] = useState(post.likes_count)

  // full_name and avatar_url are nullable columns; fall back rather than
  // letting `.split()` throw on a profile that has not been completed.
  const authorName = post.author.full_name ?? 'Community member'

  const handleLike = async () => {
    const wasLiked = isLiked
    // Optimistic update, then confirm with the server's count.
    setIsLiked(!wasLiked)
    setLikesCount((n) => (wasLiked ? Math.max(0, n - 1) : n + 1))
    const { data, error } = wasLiked ? await unlikePost(post.id) : await likePost(post.id)
    if (error || !data) {
      setIsLiked(wasLiked)
      setLikesCount(post.likes_count)
      toast.error(error?.message === 'Unauthorized' ? 'Sign in to like posts' : 'Failed to update like')
      return
    }
    setLikesCount(data.likes_count)
    onLike?.(post.id)
  }

  const handleBookmark = () => {
    const saved = toggleSaved()
    toast.success(saved ? 'Saved on this device' : 'Removed from saved')
    onBookmark?.(post.id)
  }

  const handleShare = async () => {
    try {
      if (navigator.share) {
        await navigator.share({
          title: `Post by ${authorName}`,
          text: post.content.substring(0, 100) + '...',
          url: `${window.location.origin}/posts/${post.id}`,
        })
      } else {
        await navigator.clipboard.writeText(`${window.location.origin}/posts/${post.id}`)
        toast.success('Link copied to clipboard')
      }
      onShare?.(post.id)
    } catch {
      toast.error('Failed to share post')
    }
  }

  const getLocationDisplay = () => {
    if (post.author.location && post.author.country) {
      return `${post.author.location}, ${post.author.country}`
    }
    return post.author.country || post.author.location || 'Diaspora'
  }

  const getCountryFlag = (country: string) => {
    const countryFlags: { [key: string]: string } = {
      'Nigeria': '🇳🇬',
      'Ghana': '🇬🇭',
      'Kenya': '🇰🇪',
      'South Africa': '🇿🇦',
      'Ethiopia': '🇪🇹',
      'Jamaica': '🇯🇲',
      'Trinidad and Tobago': '🇹🇹',
      'Barbados': '🇧🇧',
      'Haiti': '🇭🇹',
      'United States': '🇺🇸',
      'United Kingdom': '🇬🇧',
      'Canada': '🇨🇦',
      'France': '🇫🇷',
      'Germany': '🇩🇪',
    }
    return countryFlags[country] || '🌍'
  }

  if (removed) return null

  return (
    <Card className="w-full border border-[var(--clay-200)] hover:border-[var(--clay-300)] transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <Link href={`/profile/${post.author.id}`}>
              <Avatar className="h-10 w-10 border-2 border-[var(--clay-200)] hover:border-[var(--terracotta)] transition-colors">
                <AvatarImage src={post.author.avatar_url ?? undefined} alt={authorName} />
                <AvatarFallback className="bg-[var(--clay-100)] text-[var(--clay)]">
                  {authorName.split(' ').map((n: string) => n[0]).join('')}
                </AvatarFallback>
              </Avatar>
            </Link>
            <div>
              <Link href={`/profile/${post.author.id}`} className="hover:underline">
                <h3 className="font-semibold text-[var(--clay)]">
                  {authorName} <BusinessBadge accountType={post.author.account_type} className="ml-1" />
                </h3>
              </Link>
              <div className="flex items-center space-x-2 text-sm text-[var(--clay-500)]">
                <span>{getCountryFlag(post.author.country || '')}</span>
                <span>{getLocationDisplay()}</span>
                <span>•</span>
                <span>{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
              </div>
            </div>
          </div>
          <ContentActionsMenu type="post" id={post.id} ownerId={post.user_id} onDeleted={() => setRemoved(true)}>
              <DropdownMenuItem asChild>
              <Link href={`/posts/${post.id}`}>
                <ExternalLink className="h-4 w-4 mr-2" />
                View Post
              </Link>
            </DropdownMenuItem>
          </ContentActionsMenu>
        </div>
      </CardHeader>

      <CardContent className="pb-3">
        <div className="space-y-3">
          {post.content && <p className="text-[var(--clay)] whitespace-pre-wrap">{post.content}</p>}

          {photos.length > 0 && (
            <PhotoGrid
              photos={photos}
              ownerId={post.user_id}
              ownerName={authorName}
              className={photos.length === 1 ? 'grid-cols-1' : 'grid-cols-2 gap-1'}
              // With three photos, the first takes the full width.
              tileClassName={(i) =>
                photos.length === 1 ? 'aspect-[4/3]' : photos.length === 3 && i === 0 ? 'col-span-2 aspect-[2/1]' : 'aspect-square'
              }
              sizes={photos.length === 1 ? '(max-width: 768px) 100vw, 640px' : '(max-width: 768px) 50vw, 320px'}
              onDeleted={(id) => setPhotos((current) => current.filter((p) => p.id !== id))}
            />
          )}
          
          {post.image_url && (
            <div className="relative w-full h-64 md:h-80 rounded-lg overflow-hidden">
              <RemoteImage
                src={post.image_url}
                alt="Post image"
              />
            </div>
          )}

          {post.tags && post.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.tags.map((tag, index) => (
                <Link
                  key={index}
                  href={`/search?tag=${encodeURIComponent(tag)}`}
                  className="inline-block px-2 py-1 bg-[var(--clay-100)] hover:bg-[var(--clay-200)] text-[var(--clay-600)] text-xs rounded-full transition-colors"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-3 border-t border-[var(--clay-100)]">
        <div className="flex items-center justify-between w-full">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLike}
              className={`flex items-center space-x-2 ${
                isLiked ? 'text-red-500' : 'text-[var(--clay-500)] hover:text-red-500'
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-current' : ''}`} />
              <span className="text-sm">{likesCount}</span>
            </Button>

            <Link href={`/posts/${post.id}`}>
              <Button variant="ghost" size="sm" className="flex items-center space-x-2 text-[var(--clay-500)] hover:text-[var(--clay)]">
                <MessageCircle className="h-4 w-4" />
                <span className="text-sm">{post.comments_count}</span>
              </Button>
            </Link>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleShare}
              className="flex items-center space-x-2 text-[var(--clay-500)] hover:text-[var(--clay)]"
            >
              <Share2 className="h-4 w-4" />
              <span className="text-sm">Share</span>
            </Button>
          </div>

          <Button
            variant="ghost"
            size="sm"
            onClick={handleBookmark}
            className={`${
              isBookmarked ? 'text-[var(--terracotta)]' : 'text-[var(--clay-500)] hover:text-[var(--terracotta)]'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`} />
          </Button>
        </div>
      </CardFooter>
    </Card>
  )
}
