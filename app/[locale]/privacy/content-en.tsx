// Nội dung tiếng Anh của Privacy policy. Sửa ở đây thì sửa cả content-vi.tsx.
export function PrivacyEn() {
  return (
    <div className="band">
      <article>
        <h1>Privacy policy</h1>
        <p className="meta">Last updated: January 2027</p>
        <h2>What I collect</h2>
        <p>
          If you sign in: your email address (to send the sign-in code or link) and your display name. If you post:
          your threads, replies and comments, and the time you posted them.
        </p>
        <h2 id="saved-lists">Lists you save</h2>
        <p>
          Checking sources needs no account. The site stores a reference list only when you press &quot;Save this list&quot; and are signed in.
          It stores that list, the number of sources and the date, linked to your account. Your essay and the check results are not stored. On
          the site, only you can open your lists. As the person who runs the database I could technically see them, but I do not read them or
          use them for anything else. You can delete any list on the My saved lists page at any time, and it is then gone from the site.
        </p>
        <p>
          If you have to leave the page to sign in, or when you reopen a saved list, your browser keeps a temporary copy on your own device. It
          is removed once the page has read it, and cannot be used after one hour.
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
          👍, 👎, &quot;Share this result&quot;, &quot;Send to your group&quot; or a button that copies references, that click is recorded the same way. The text you typed, your IP
          address and your account are not stored with it. This tells me how often the tool is used and which results
          people find unhelpful.
        </p>
        <h2 id="return-visits">Counting return visits</h2>
        <p>
          To learn whether people come back, your browser keeps two things on your own device: on how many different days
          you pressed &quot;Check my sources&quot; in Reference Check, and the date of the last one. The first time you press it on a
          given day, the site is told only one of three groups: 1st day, 2nd day, or 3rd day or later. It adds one to
          that group&apos;s total for the day. What you typed, your account and any kind of ID are not sent with it, and
          your IP address is not stored. &quot;Try an example&quot; is not counted. To erase the two things kept on your device,
          clear this site&apos;s data in your browser.
        </p>
        <h2 id="citation-style">Your citation style</h2>
        <p>
          When you pick a citation style in Reference Check (APA, MLA or Harvard), your browser keeps that choice on your
          own device, so it is already selected next time. The choice is not sent to this site.
        </p>
        <h2 id="google-docs">Reference Check in Google Docs</h2>
        <p>
          The Google Docs version reads the document you have open and sends only your references to this site, which
          looks them up in Crossref and OpenAlex, and books in Open Library too. Paragraphs that do not read like a reference are held back, even if you
          select them by mistake. Your essay stays in Google Docs, and nothing in it is changed. The references are not
          stored. Each check is counted in the same way as on the site.
        </p>
        <h2 id="citation-match">Checking an essay</h2>
        <p>
          When you paste an essay into Reference Check, your browser splits it on your own device. Only the reference
          list is sent to this site, which looks each source up in Crossref and OpenAlex, and books in Open Library too.
          For a web page, this site opens the link to compare the title. That website sees a visit from this site, not from you.
          The rest of your essay stays in your browser: it is not sent, stored, logged or put in a link. If the browser is not
          sure where the list starts, it asks you before anything is sent. Your answers to &quot;Does this source say
          that?&quot; also stay in your browser and disappear when you close the page. A share link holds only the
          reference list. Long lists are sent in groups of 25, and each group counts as one check in the statistics above.
        </p>
        <p>
          Citation Match, and the comparison in the Google Docs sidebar, work the same way: citations are compared with
          your list on your own device. Your text is not sent to this site or anyone else, and these comparisons are not
          counted.
        </p>
        <h2 id="thesis-check">Checking an essay or thesis</h2>
        <p>
          The essay and thesis page opens your Word file inside your browser. The file, its name and the practice answers you write (Vietnamese version) are not
          sent or stored. To learn whether the tool helps, the site counts two things anonymously: that a browser checked a file today, or
          finished one practice answer. Each is counted at most once a day per browser, with no content, account or IP address. Your browser
          keeps the last day it was counted. The reference list goes to Reference Check only when you press the button to look up the sources.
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
          Accounts, lists you save, comments, email sign-ups, Paper Check statistics and the return visit totals are stored with Supabase, the database and
          login provider for this site.
        </p>
        <h2>Your choices</h2>
        <p>
          You can delete your saved lists, threads, replies and comments at any time. To delete your account, contact me and I&apos;ll remove it
          with your saved lists and everything you posted.
        </p>
      </article>
    </div>
  );
}
