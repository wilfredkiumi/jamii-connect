'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Briefcase,
  Calendar,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  MessageCircle,
  Handshake,
  Home,
  BookOpen,
  LayoutList,
  BellRing,
  Building2, Store, Megaphone,
  Flag,
  Mail,
  UserPlus,
} from 'lucide-react';
import { signOutUser, getAuthenticatedUser } from '@/lib/amplify/auth';
import NotificationBell from '@/components/features/notifications/NotificationBell';
import { PROFILE_PHOTO_CHANGED, getUserProfile } from '@/lib/api/client';
import type { Profile } from '@/types/database';
import { toast } from 'sonner';
import { JamiiWordmark } from '@/components/brand/JamiiLogo';

interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  profileImage?: string;
  isAdmin?: boolean;
}

const navigation = [
  { name: 'Forums', href: '/forums', icon: MessageCircle },
  { name: 'Jobs', href: '/jobs', icon: Briefcase },
  { name: 'Events', href: '/events', icon: Calendar },
  { name: 'Services', href: '/services', icon: Handshake },
  { name: 'Connect', href: '/connections', icon: Users },
  { name: 'Blog', href: '/blog', icon: BookOpen },
];

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadUser = async () => {
      try {
        const { data: profile } = await getUserProfile<Profile>();
        if (profile) {
          const [firstName = '', ...rest] = (profile.full_name ?? '').split(' ');
          setUser({
            id: profile.id,
            email: profile.email,
            firstName,
            lastName: rest.join(' '),
            profileImage: profile.avatar_url ?? undefined,
            isAdmin: profile.is_admin,
          });
        } else {
          // Signed in but the profile didn't load: still show the member menu,
          // never "Join", using what the Cognito session knows.
          const session = await getAuthenticatedUser();
          if (session) {
            const email = session.signInDetails?.loginId ?? '';
            setUser({ id: session.userId, email, firstName: email.charAt(0).toUpperCase(), lastName: '' });
          }
        }
      } catch {
        // Not logged in
      } finally {
        setLoading(false);
      }
    };
    loadUser();

    const onPhotoChanged = (e: Event) => {
      const url = (e as CustomEvent<string | null>).detail;
      setUser((u) => u && { ...u, profileImage: url ?? undefined });
    };
    window.addEventListener(PROFILE_PHOTO_CHANGED, onPhotoChanged);
    return () => window.removeEventListener(PROFILE_PHOTO_CHANGED, onPhotoChanged);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  const handleSignOut = async () => {
    try {
      await signOutUser();
      toast.success('Signed out');
      setUser(null);
      router.push('/');
    } catch {
      toast.error('Failed to sign out');
    }
  };

  const isActive = (href: string) => pathname === href || pathname.startsWith(href + '/');

  return (
    <header className="sticky top-0 z-50 w-full border-b border-[var(--clay-200)] bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl flex h-16 items-center justify-between px-6">
        {/* Logo */}
        <Link href="/" className="flex items-center" aria-label="Join Jamii home">
          <JamiiWordmark className="h-8 w-auto" title="Join Jamii" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden lg:flex items-center gap-1">
          {navigation.map((item) => (
            <Link
              key={item.name}
              href={item.href}
              className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-[var(--clay-100)] text-[var(--clay)]'
                  : 'text-[var(--clay-600)] hover:text-[var(--clay)] hover:bg-[var(--clay-100)]'
              }`}
            >
              {item.name}
            </Link>
          ))}
        </nav>

        {/* Right side */}
        <div className="flex items-center gap-3">
          {loading ? (
            <div className="h-8 w-8 bg-[var(--clay-200)] animate-pulse rounded-full" />
          ) : user ? (
            <>
              <NotificationBell />
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="h-8 w-8 rounded-full p-0">
                    <Avatar className="h-8 w-8">
                      <AvatarImage src={user.profileImage} />
                      <AvatarFallback className="bg-[var(--clay)] text-white text-xs">
                        {user.firstName?.charAt(0)}{user.lastName?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuLabel className="font-normal">
                    <p className="text-sm font-medium">{user.firstName} {user.lastName}</p>
                    <p className="text-xs text-[var(--clay-500)]">{user.email}</p>
                  </DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link href="/dashboard"><Home className="mr-2 h-4 w-4" />Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/my-listings"><LayoutList className="mr-2 h-4 w-4" />My listings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/profile"><Settings className="mr-2 h-4 w-4" />Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/invite-friends"><UserPlus className="mr-2 h-4 w-4" />Invite friends</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link href="/notifications?tab=settings"><BellRing className="mr-2 h-4 w-4" />Notification settings</Link>
                  </DropdownMenuItem>
                  {/* Only hides the links: the admin APIs check is_admin themselves. */}
                  {user.isAdmin && (
                    <>
                      <DropdownMenuSeparator />
                      <DropdownMenuLabel className="text-xs text-[var(--clay-500)]">Admin</DropdownMenuLabel>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/reports"><Flag className="mr-2 h-4 w-4" />Reports</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/messages"><Mail className="mr-2 h-4 w-4" />Messages</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/businesses"><Building2 className="mr-2 h-4 w-4" />Businesses</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/shops"><Store className="mr-2 h-4 w-4" />Shop claims</Link>
                      </DropdownMenuItem>
                      <DropdownMenuItem asChild>
                        <Link href="/admin/news"><Megaphone className="mr-2 h-4 w-4" />News emails</Link>
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleSignOut} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : (
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="text-[var(--clay-600)] hidden sm:inline-flex" asChild>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button size="sm" className="bg-[var(--terracotta)] hover:bg-[var(--terracotta-light)] text-white h-10 px-4 text-sm font-semibold" asChild>
                <Link href="/signup">Join free</Link>
              </Button>
            </div>
          )}

          {/* Mobile menu toggle */}
          <Button
            variant="ghost"
            size="icon"
            className="lg:hidden h-8 w-8"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </Button>
        </div>
      </div>

      {/* Mobile Nav */}
      {mobileMenuOpen && (
        <>
          <div className="fixed inset-0 z-40 bg-black/20 lg:hidden" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-50 border-t border-[var(--clay-200)] bg-white lg:hidden">
            <nav className="mx-auto max-w-7xl px-6 py-4 space-y-1">
              {navigation.map((item) => {
                const Icon = item.icon;
                return (
                  <Link
                    key={item.name}
                    href={item.href}
                    className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${
                      isActive(item.href)
                        ? 'bg-[var(--clay-100)] text-[var(--clay)]'
                        : 'text-[var(--clay-600)] hover:bg-[var(--clay-100)]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.name}
                  </Link>
                );
              })}
            </nav>
          </div>
        </>
      )}
    </header>
  );
}

export default Header;
