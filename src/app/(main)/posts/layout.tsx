import type { Metadata } from 'next';

export const metadata: Metadata = { title: 'Posts — Join Jamii' };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
