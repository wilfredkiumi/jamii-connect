import { NextResponse, type NextRequest } from 'next/server';
import { fetchAuthSession } from 'aws-amplify/auth/server';
import { createServerRunner } from '@aws-amplify/adapter-nextjs';
import { safeCallbackUrl } from '@/lib/safe-redirect';
import { geoPolicy, isHomeCountry } from '@/lib/trust/config';

const { runWithAmplifyServerContext } = createServerRunner({
  config: {
    Auth: {
      Cognito: {
        userPoolId: process.env.NEXT_PUBLIC_USER_POOL_ID!,
        userPoolClientId: process.env.NEXT_PUBLIC_USER_POOL_CLIENT_ID!,
        identityPoolId: process.env.NEXT_PUBLIC_IDENTITY_POOL_ID!,
      },
    },
  },
});

export async function middleware(request: NextRequest) {
  const response = NextResponse.next();

  const authenticated = await runWithAmplifyServerContext({
    nextServerContext: { request, response },
    operation: async (contextSpec) => {
      try {
        const session = await fetchAuthSession(contextSpec);
        return session.tokens !== undefined;
      } catch {
        return false;
      }
    },
  });

  const pathname = request.nextUrl.pathname;

  // With GEO_POLICY=block, sign-up isn't offered in home countries unless the
  // visitor came through a member's invite. Existing members can still sign in
  // from anywhere (people go home for holidays).
  if (
    !authenticated &&
    pathname.startsWith('/signup') &&
    !request.nextUrl.searchParams.get('ref') &&
    geoPolicy() === 'block' &&
    isHomeCountry(request.headers.get('x-vercel-ip-country'))
  ) {
    return NextResponse.redirect(new URL('/not-available', request.url));
  }

  // '/profile' is matched exactly below: /profile/<id> is a member's public page.
  const protectedRoutes = ['/dashboard', '/admin', '/my-listings', '/connections', '/jobs/post', '/events/create', '/services/add', '/posts/new', '/notifications', '/verify-phone', '/business', '/invite-friends'];
  const isProtectedRoute =
    protectedRoutes.some(route => pathname.startsWith(route)) ||
    pathname === '/profile' ||
    /^\/forums\/[^/]+\/[^/]+\/new$/.test(pathname) ||
    /^\/(jobs|events|services)\/[^/]+\/edit$/.test(pathname);

  const authRoutes = ['/login', '/signup', '/verify-email', '/forgot-password'];
  const isAuthRoute = authRoutes.some(route => pathname.startsWith(route));

  if (!authenticated && isProtectedRoute) {
    const url = request.nextUrl.clone();
    // Public pages invite visitors to connect and to start topics, so most
    // signed-out people arriving at either are new.
    const inviting = pathname.startsWith('/connections') || pathname.startsWith('/forums/');
    url.pathname = inviting ? '/signup' : '/login';
    url.search = '';
    url.searchParams.set('callbackUrl', `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  if (authenticated && isAuthRoute) {
    // Already signed in: go where they were heading, not always the dashboard.
    let target = safeCallbackUrl(request.nextUrl.searchParams.get('callbackUrl'));
    if (authRoutes.some((route) => target.startsWith(route))) target = '/dashboard';
    return NextResponse.redirect(new URL(target, request.url));
  }

  return response;
}

export const config = {
  matcher: [
    // Town shop pages are the same for everyone, so they skip the sign-in check and its CPU time.
    '/((?!api|services/african-shops/(?!claim/|suggest)|_next/static|_next/image|favicon.ico|robots\\.txt|llms\\.txt|sitemap\\.xml|sw\\.js|manifest\\.webmanifest|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
