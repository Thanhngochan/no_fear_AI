// Nội dung tiếng Anh của Privacy policy. Sửa ở đây thì sửa cả content-vi.tsx.
export function PrivacyEn() {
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
        <h2 id="language">Language</h2>
        <p>
          On your first visit, the site uses the country your IP address points to, so that visitors in Vietnam see
          Vietnamese and everyone else sees English. The hosting provider, Vercel, works out the country. This site only
          reads the country code and does not store your IP address. If you pick a language with the button at the top of
          the page, a small cookie named &quot;lang&quot; remembers your choice for one year. It is not used for anything
          else.
        </p>
        <h2>Paper Check statistics</h2>
        <p>
          When you run a check, the site records only what kind of input it was (DOI, arXiv ID, PubMed ID or title)
          and what kind of result came back (for example &quot;red flag&quot; or &quot;not found&quot;). If you press
          👍, 👎, &quot;Share this result&quot; or a button that copies references, that click is recorded the same way. The text you typed, your IP
          address and your account are not stored with it. This tells me how often the tool is used and which results
          people find unhelpful.
        </p>
        <h2 id="google-docs">Reference Check in Google Docs</h2>
        <p>
          The Google Docs version reads the document you have open and sends only your references to this site, which
          looks them up in Crossref and OpenAlex, and books in Open Library too. Paragraphs that do not read like a reference are held back, even if you
          select them by mistake. Your essay stays in Google Docs, and nothing in it is changed. The references are not
          stored. Each check is counted in the same way as on the site.
        </p>
        <h2 id="citation-match">Comparing citations with your list</h2>
        <p>
          Citation Match compares the citations in your text with your reference list on your own device: in your browser
          on this site, and in the sidebar in Google Docs. Your text is not sent to this site or anyone else, and these
          comparisons are not counted.
        </p>
        <h2 id="email">Email updates</h2>
        <p>
          If you sign up for email updates, I store your email address, which form you used and when you signed up.
          It is used only to send No Fear AI updates, never sold or shared. To stop, use the unsubscribe link in any
          email, or contact me and I&apos;ll delete your address.
        </p>
        <h2>What I don&apos;t do</h2>
        <ul>
          <li>I don&apos;t sell or share your data.</li>
          <li>No advertising trackers.</li>
        </ul>
        <h2>Where it is stored</h2>
        <p>
          Accounts, comments, email sign-ups and Paper Check statistics are stored with Supabase, the database and
          login provider for this site.
        </p>
        <h2>Your choices</h2>
        <p>
          You can delete your own threads, replies and comments at any time. To delete your account, contact me and I&apos;ll remove it
          with everything you posted.
        </p>
      </article>
    </div>
  );
}
