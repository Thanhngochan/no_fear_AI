import type { Metadata } from "next";
import Link from "next/link";
import { Fraunces, Inter } from "next/font/google";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import "./globals.css";

const serif = Fraunces({ subsets: ["latin"], weight: ["600", "700"], variable: "--font-serif" });
const sans = Inter({ subsets: ["latin"], variable: "--font-sans" });

export const metadata: Metadata = {
  title: { default: "No Fear AI", template: "%s · No Fear AI" },
  description: "Building an academic forum for everyone.",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();

  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body>
        {!isSupabaseConfigured ? (
          <div className="demo">Demo mode: showing sample posts. Connect Supabase to enable sign-in and comments.</div>
        ) : null}
        <header className="top">
          <Link className="logo" href="/">
            No Fear AI
          </Link>
          <nav className="main" aria-label="Main">
            <Link href="/">Home</Link>
            <Link href="/?cat=books">Books</Link>
            <Link href="/?cat=ai">AI tools</Link>
            <Link href="/?cat=security">Security</Link>
            <Link href="/forum">Forum</Link>
          </nav>
          <div className="who">
            {user ? (
              <>
                {user.isAdmin ? <Link href="/admin">Admin</Link> : null}
                <span>
                  Hi, <strong>{user.name}</strong>
                </span>
                <form action="/auth/signout" method="post">
                  <button className="btn ghost">Sign out</button>
                </form>
              </>
            ) : (
              <Link className="btn" href="/login">
                Sign in
              </Link>
            )}
          </div>
        </header>
        <main>{children}</main>
        <footer>
          <span>© {new Date().getFullYear()} No Fear AI</span>
          <span>
            <Link href="/privacy">Privacy policy</Link> · Built with Next.js and Supabase
          </span>
        </footer>
      </body>
    </html>
  );
}
