// Link mạng xã hội của Lucy ở cuối trang, chỉ hiện biểu tượng (Lucy, 2027-01-01). Ô url còn trống thì link đó không hiện.
const LINKS = [
  {
    name: "LinkedIn",
    url: "https://www.linkedin.com/in/ngoc-han-nguyen-thanh-7b174a392/",
    icon: "M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z",
  },
  {
    name: "Facebook",
    url: "https://www.facebook.com/nguyen.han.998269/",
    icon: "M14 13.5h2.5l1-4H14v-2c0-1.03 0-2 2-2h1.5V2.14c-.326-.043-1.557-.14-2.857-.14C11.928 2 10 3.657 10 6.7v2.8H7v4h3V22h4z",
  },
];

export function SocialLinks() {
  const links = LINKS.filter((l) => l.url);
  if (!links.length) return null;
  return (
    <span className="social">
      {links.map((l) => (
        <a key={l.name} href={l.url} target="_blank" rel="me noopener" aria-label={l.name} title={l.name}>
          <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true">
            <path d={l.icon} />
          </svg>
        </a>
      ))}
    </span>
  );
}
