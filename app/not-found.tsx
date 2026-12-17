import Link from "next/link";

export default function NotFound() {
  return (
    <div className="band">
      <div className="empty">
        Page not found. <Link href="/">Back to home</Link>
      </div>
    </div>
  );
}
