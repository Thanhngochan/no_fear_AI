import type { Metadata } from "next";
import { pageMeta } from "@/lib/seo";

export const metadata: Metadata = pageMeta({ title: "Privacy policy", path: "/privacy" });

// TODO: bản nháp, chỉnh cho đúng thực tế trước khi chạy thật.
export default function Privacy() {
  return (
    <div className="band">
      <article>
        <h1>Privacy policy</h1>
        <p className="meta">Last updated: December 2026</p>
        <h2>What I collect</h2>
        <p>
          If you sign in: your email address (for the login link) and the display name you choose. If you post:
          your threads, replies and comments, and the time you posted them.
        </p>
        <h2>Visitor statistics</h2>
        <p>
          To see which pages people read, this site uses Vercel Web Analytics. It does not use tracking cookies, does
          not tie visits to your IP address, and does not follow you to other sites. A visit is counted with a
          short-lived code that is thrown away after 24 hours. Search text you type into Paper Check is removed before
          anything is counted. I only see totals: which pages were read, rough location (country or city), device,
          browser, and which site sent visitors here.
        </p>
        <h2>What I don&apos;t do</h2>
        <ul>
          <li>I don&apos;t sell or share your data.</li>
          <li>No advertising trackers.</li>
        </ul>
        <h2>Where it is stored</h2>
        <p>Accounts and comments are stored with Supabase, the database and login provider for this site.</p>
        <h2>Your choices</h2>
        <p>
          You can delete your own threads, replies and comments at any time. To delete your account, contact me and I&apos;ll remove it
          with everything you posted.
        </p>
      </article>
    </div>
  );
}
