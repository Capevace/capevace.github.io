// /privacy: the privacy policy and the imprint, as Notepad windows on the
// MateffyOS desktop.
// Written in plain first person. When anything here changes (a new service,
// different data), change the policy too and bump VERSION.
import React, { useMemo } from "react";
import { useWM, type PageDef, type WinMeta } from "../os/wm";
import { Ext, Field, SlotWin } from "../os/parts";
import "./privacy.css";

const VERSION = "2026-12-07";
const IN_EFFECT = "7 December 2026";
const EMAIL = "hello@mateffy.me";

const WINDOWS: WinMeta[] = [
  { id: "privacy", title: "Privacy Policy.txt - Notepad", short: "Privacy Policy.txt", icon: "doc", group: "privacy" },
  { id: "imprint", title: "Imprint.txt - Notepad", short: "Imprint.txt", icon: "doc", group: "imprint" },
];

const SECTIONS = [
  ["who", "1. Who is responsible"],
  ["visit", "2. What happens when you visit"],
  ["retention", "3. How long data is kept"],
  ["recipients", "4. Who receives data, and where it is"],
  ["storage", "5. Cookies and local storage"],
  ["rights", "6. Your rights"],
  ["changes", "7. Changes"],
] as const;

const Rule: React.FC<{ n: number }> = ({ n }) => (
  <span aria-hidden="true" className="ao-rule">
    {"=".repeat(n)}
  </span>
);

const H: React.FC<{ id: (typeof SECTIONS)[number][0] }> = ({ id }) => {
  const label = SECTIONS.find(([k]) => k === id)![1];
  return (
    <h2 id={`privacy-${id}`}>
      {label}
      <Rule n={label.length} />
    </h2>
  );
};

const Mail = () => <a href={`mailto:${EMAIL}`}>{EMAIL}</a>;

const Policy: React.FC = () => (
  <SlotWin
    id="privacy"
    slot="pv-slot"
    menu={["File", "Edit", "Format", "View", "Help"]}
    bodyClassName="p-[2px]"
    status={
      <>
        <Field className="flex-1">Version {VERSION}</Field>
        <Field className="hidden sm:block">No cookies</Field>
        <Field className="hidden sm:block">UTF-8</Field>
      </>
    }
  >
    <article className="os-sunken os-white ao-notepad pv-doc">
      <p className="pv-eyebrow">legal</p>
      <h1>Privacy policy</h1>
      <p className="ao-sub">
        Version {VERSION} · in effect since {IN_EFFECT}
      </p>
      <p>
        This is my personal website, mateffy.me. This page explains what data is processed when you visit it, why, and what
        you can do about it (Art. 13 GDPR). The short version: no cookies, no tracking across sites, no advertising, no
        accounts. I count visits anonymously, and that's it.
      </p>

      <nav aria-label="Contents" className="pv-toc">
        <ul>
          {SECTIONS.map(([id, label]) => (
            <li key={id}>
              <a href={`#privacy-${id}`}>{label}</a>
            </li>
          ))}
        </ul>
      </nav>

      <H id="who" />
      <p>
        <strong>Lukas Mateffy</strong>, a private person running this website as a personal portfolio, free of charge and
        not commercially, based in Lübeck, Germany (see the imprint). You can reach me at <Mail />, also for anything about
        your data.
      </p>
      <p>There is no data protection officer; none is required.</p>

      <H id="visit" />
      <h3>Delivering the website</h3>
      <p>
        The site is a set of static files hosted on <strong>GitHub Pages</strong> and served through{" "}
        <strong>Cloudflare</strong>, which handles the domain, caching and protection against attacks. To send you a page,
        both necessarily process the technical data of your request: your IP address, the time, the requested address, the
        referring page and your browser's user agent. They may keep this in short-lived server logs, mainly for security. I
        don't have access to these logs.
      </p>
      <p className="pv-basis">
        Legal basis: my legitimate interest in delivering the website securely and reliably (Art. 6(1)(f) GDPR).
      </p>
      <p>
        Cloudflare also hides email addresses on the page from spam bots; that's the small script loaded from{" "}
        <code>/cdn-cgi/</code> on this domain.
      </p>

      <h3>Anonymous visitor statistics</h3>
      <p>
        I use <strong>PostHog</strong> (EU hosting) to count visits: which pages are viewed, how long people stay, which
        site they came from and roughly which browser, operating system and kind of device they use. It runs in cookieless
        mode:
      </p>
      <ul className="ao-bullets">
        <li>nothing is stored on your device: no cookies, no local storage, no identifiers;</li>
        <li>
          PostHog counts unique visitors with a hash of your IP address and user agent mixed with a secret that changes
          every day, so a visitor can't be recognised on another day or another site; the IP address itself is not stored;
        </li>
        <li>
          addresses are sent without query strings or fragments, the referrer only as its domain, and no screen size,
          language or time zone;
        </li>
        <li>no session recordings, no click tracking, no profiles, nothing linked to who you are;</li>
        <li>if your browser sends a Do Not Track signal, nothing is sent at all.</li>
      </ul>
      <p className="pv-basis">
        Legal basis: my legitimate interest in knowing, in aggregate, whether and how the site is used (Art. 6(1)(f) GDPR).
        You can object at any time (see 6); blocking PostHog in your browser or enabling Do Not Track works too.
      </p>

      <h3>Clippo, the desktop assistant</h3>
      <p>
        Clippo answers questions about me and runs entirely in your browser: what you type is never sent anywhere. To
        understand questions better, Clippo can load a small language model (about 7.8 MB) from this website, only after
        you agree in the chat. It is kept in your browser's cache so it doesn't download again.
      </p>

      <h3>Writing to me</h3>
      <p>
        If you email me, I process your address and message to reply and keep the conversation in my mailbox, which my
        email provider stores for me as a processor. Nothing on this website sends your message for you: the mail windows
        hand it to your own email program.
      </p>
      <p className="pv-basis">
        Legal basis: answering your request (Art. 6(1)(b) GDPR, or Art. 6(1)(f) GDPR for everything else).
      </p>

      <h3>Programs and games</h3>
      <p>
        The MS-DOS Prompt, the C and JSX IDEs, Paint, Winamp, the Task Manager, the screensaver, Snake, Chess, DOOM and the WASM-4 games run in your browser from this website; code you write in the IDEs is compiled and run on your device and never uploaded, Paint saves drawings by downloading them, and music and skins you open in Winamp are played and read on your device only. The Task Manager only reads the browser's own performance figures for this page and shows them to you. The Laravel IDE runs a Laravel app on PHP compiled to WebAssembly: opening it downloads PHP (about 7.7 MB) and the app (about 2.7 MB) from this site, and its preview runs in a sandboxed frame that can't load anything from the network. A few games and programs in
        the Start menu (marked "web") are hosted by other people: 3D Pinball (pinball.alula.me),
        Surfd (surfd.net), skate. (skate.aaddpp.lol) and the Poolsuite FM radio (poolsuite.net). They only load after you press Start in their window, which tells
        you the host first. From then on your browser talks to that site directly: it sees your IP address and may store
        data in your browser, under its own privacy policy. Nothing about you is passed on by this site.
      </p>
      <p className="pv-basis">Legal basis: your request to start the game (Art. 6(1)(b) and (f) GDPR).</p>

      <h3>Links to other sites</h3>
      <p>
        Links to GitHub, my research site and other places only take you there when you click them. From then on, their own
        privacy policies apply.
      </p>

      <H id="retention" />
      <table className="pv-table">
        <thead>
          <tr>
            <th>Data</th>
            <th>Kept for</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>Request data at GitHub and Cloudflare</td>
            <td>only as long as they need it for delivery and security (short-lived server logs)</td>
          </tr>
          <tr>
            <td>Visitor statistics (PostHog)</td>
            <td>1 year, then deleted automatically; the daily hash secret is discarded after a day</td>
          </tr>
          <tr>
            <td>Emails</td>
            <td>as long as the conversation needs it</td>
          </tr>
          <tr>
            <td>Things your browser keeps (see 5)</td>
            <td>until the tab is closed, or until you clear them</td>
          </tr>
        </tbody>
      </table>

      <H id="recipients" />
      <p>I don't sell, rent or share your data, and I don't use it for advertising or to train anything.</p>
      <h3>GitHub (hosting)</h3>
      <p>
        GitHub, Inc., USA. Requests may be processed in the USA. Transfers rely on the EU-U.S. Data Privacy Framework (Art.
        45 GDPR) and Standard Contractual Clauses (Art. 46(2)(c) GDPR).{" "}
        <Ext href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
          GitHub's privacy statement
        </Ext>
      </p>
      <h3>Cloudflare (network, caching, protection)</h3>
      <p>
        Cloudflare, Inc., USA, with servers worldwide; requests are usually handled by a data centre near you. Transfers
        rely on the EU-U.S. Data Privacy Framework and Standard Contractual Clauses.{" "}
        <Ext href="https://www.cloudflare.com/privacypolicy/">Cloudflare's privacy policy</Ext>
      </p>
      <h3>PostHog (visitor statistics)</h3>
      <p>
        PostHog, Inc., USA. Your browser sends the statistics to p.mateffy.me, an address of this site that PostHog
        operates and that forwards them to PostHog's EU region (Frankfurt, Germany), where they are stored. Where PostHog accesses
        data from outside the EU, its data processing agreement with Standard Contractual Clauses applies.{" "}
        <Ext href="https://posthog.com/privacy">PostHog's privacy policy</Ext>
      </p>
      <h3>Others</h3>
      <p>
        My email provider, for emails you send me (see 2). Authorities, only where the law requires it. The fonts and
        everything else are served from this site.
      </p>

      <H id="storage" />
      <p>
        This site sets no cookies. A few things are kept in your browser, only for features you use; none of them is sent
        anywhere:
      </p>
      <table className="pv-table">
        <thead>
          <tr>
            <th>Name</th>
            <th>What for</th>
            <th>How long</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <code>mateffyos.clippo.chat</code>
            </td>
            <td>Clippo's conversation, so it survives a page change</td>
            <td>until the tab is closed (session storage)</td>
          </tr>
          <tr>
            <td>
              <code>mateffyos.clippo</code>
            </td>
            <td>that you told Clippo not to pop up on its own</td>
            <td>until you clear it (local storage)</td>
          </tr>
          <tr>
            <td>
              <code>mateffy:sound-choice</code>
            </td>
            <td>that you switched sound on or off</td>
            <td>until the tab is closed (session storage)</td>
          </tr>
          <tr>
            <td>
              <code>mateffy:art-motion</code>
            </td>
            <td>whether project illustrations animate</td>
            <td>until you clear it (local storage)</td>
          </tr>
          <tr>
            <td>
              <code>mateffyos.snake.hi</code>, <code>doom-help-seen</code>, <code>&lt;game&gt;-disk</code>,{" "}
              <code>mateffyos.c-ide.*</code>, <code>mateffyos.jsx-ide.v1</code>, <code>mateffyos.screensaver</code>,{" "}
              <code>image#…</code>, <code>jspaint …</code>, <code>mateffyos.laravel-ide.ui</code>, IndexedDB{" "}
              <code>mateffyos.laravel-ide</code>, IndexedDB <code>mateffyos.winamp</code>
            </td>
            <td>
              your Snake high score, that you closed DOOM's key help, WASM-4 save games, your code in the C and JSX IDEs,
              that you turned the screensaver on (removed when you turn it off), Paint's autosaved drawings (delete them via
              File &gt; Manage Storage) and its theme and canvas size, your changes to the Laravel IDE's files and database and its layout (Reset all deletes them), the last Winamp skin you loaded (choosing the base skin deletes it)
            </td>
            <td>until you clear it (local storage)</td>
          </tr>
          <tr>
            <td>
              <code>mateffyos-clippo-brain-v2</code>
            </td>
            <td>Clippo's language model, after you agreed to load it</td>
            <td>until you clear it (cache storage)</td>
          </tr>
        </tbody>
      </table>
      <p>
        These are needed for features you asked for, so no consent is required (§ 25(2) No. 2 TDDDG), and there is no
        cookie banner.
      </p>

      <H id="rights" />
      <p>You have the right to</p>
      <ul className="ao-bullets">
        <li>know what data about you I process (Art. 15 GDPR),</li>
        <li>have it corrected (Art. 16) or deleted (Art. 17),</li>
        <li>restrict its processing (Art. 18),</li>
        <li>receive it in a portable format (Art. 20), and</li>
        <li>object to processing based on legitimate interest (Art. 21), such as the visitor statistics.</li>
      </ul>
      <p>
        Write to <Mail />. Keep in mind that I can't find anything about you in anonymous statistics: there is nothing in
        them that points to you.
      </p>
      <p>
        You can also complain to a data protection supervisory authority (Art. 77 GDPR), in particular in the EU country
        where you live or work.
      </p>

      <H id="changes" />
      <p>
        When this policy changes, the new version shows a new date at the top. Earlier versions are available on request.
      </p>
    </article>
  </SlotWin>
);

// The imprint (Impressum). Name, city and an email: no street address on
// purpose (privacy), the email is how to reach me.
const Imprint: React.FC = () => (
  <SlotWin
    id="imprint"
    slot="pv-slot pv-slot-imprint"
    menu={["File", "Edit", "Help"]}
    bodyClassName="p-[2px]"
    status={<Field className="flex-1">§ 5 DDG</Field>}
  >
    <article className="os-sunken os-white ao-notepad pv-doc">
      <p className="pv-eyebrow">legal</p>
      <h1 id="imprint">Imprint</h1>
      <p className="ao-sub">Impressum</p>
      <h3>Responsible for this website</h3>
      <p>
        <strong>Lukas Mateffy</strong>
        <br />
        Lübeck, Germany
      </p>
      <h3>Contact</h3>
      <p>
        Email: <Mail />
      </p>
      <h3>Responsible for the content</h3>
      <p>Lukas Mateffy (§ 18(2) MStV), as above.</p>
      <h3>About this site</h3>
      <p>
        A personal website, run privately and not commercially. Links to other sites are checked when they're added; I'm
        not responsible for what those sites publish later.
      </p>
    </article>
  </SlotWin>
);

const AllClosed: React.FC = () => {
  const { hidden } = useWM();
  if (!WINDOWS.every((w) => hidden.has(w.id))) return null;
  return <p className="ao-empty pg-empty">All windows are minimized. Use the taskbar or Start to bring one back.</p>;
};

const PrivacyWindows: React.FC = React.memo(() => (
  <div className="ao-root pv-root relative mx-auto max-w-[1360px] px-4 md:px-8 pt-56 md:pt-60 pb-[150px]">
    <h1 className="sr-only">Privacy policy and imprint</h1>
    <div className="pv-area">
      <Policy />
      <Imprint />
      <AllClosed />
    </div>
  </div>
));

/** The /privacy window set and its taskbar */
export function usePrivacyPage(): PageDef {
  return useMemo(
    () => ({
      id: "privacy",
      windows: WINDOWS,
      initialOrder: ["imprint", "privacy"],
      groups: [
        {
          id: "privacy",
          label: "Privacy Policy",
          icon: "doc",
          windows: ["privacy"],
          title: "Privacy Policy.txt",
          menu: (mgr) => [
            { kind: "title", label: "Privacy Policy.txt" },
            ...SECTIONS.map(([id, label]) => ({
              kind: "item" as const,
              label,
              icon: "doc" as const,
              onSelect: () => void mgr.open("privacy", { target: () => document.getElementById(`privacy-${id}`) }),
            })),
          ],
        },
        {
          id: "imprint",
          label: "Imprint",
          icon: "doc",
          windows: ["imprint"],
          title: "Imprint.txt",
          menu: (mgr) => [{ kind: "item", label: "Imprint", icon: "doc", onSelect: () => void mgr.open("imprint") }],
        },
      ],
      content: <PrivacyWindows />,
    }),
    [],
  );
}
