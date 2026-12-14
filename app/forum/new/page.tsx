import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/data";
import { isSupabaseConfigured } from "@/lib/env";
import { ThreadForm } from "@/components/ThreadForm";
import { ForumRules } from "@/components/ForumRules";
import { loginHref } from "@/lib/safe-redirect";

export const metadata: Metadata = { title: "Start a thread" };

export default async function NewThreadPage() {
  // Chưa đăng nhập thì chuyển sang trang đăng nhập, xong quay lại đây
  if (isSupabaseConfigured && !(await getCurrentUser())) redirect(loginHref("/forum/new"));

  return (
    <div className="band">
      <article>
        <Link className="back" href="/forum">← Forum</Link>
        <h1>Start a thread</h1>
        {isSupabaseConfigured ? (
          <ThreadForm />
        ) : (
          <div className="box">
            <p className="lead">Posting turns on after you connect Supabase (see README).</p>
          </div>
        )}
        <ForumRules />
      </article>
    </div>
  );
}
