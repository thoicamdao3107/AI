import { getCurrentUser } from '@/lib/auth';
import SessionProvider from '@/components/SessionProvider';

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user, profile } = await getCurrentUser();

  return (
    <html lang="en">
      <body className={inter.className}>
        <SessionProvider user={user} profile={profile}>
          {children}
        </SessionProvider>
      </body>
    </html>
  );
}
