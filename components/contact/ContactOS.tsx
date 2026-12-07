// MateffyOS /contact: the window set for the shared desktop (components/os).
// How to reach Lukas, as a little communications suite: a mail client that
// writes the message and hands it to your own mail app (with the classic
// "sending" dialog), an Address Book with every real channel, a business card
// that flips over to its vCard and saves to your contacts, and a Dial-Up
// Networking gag that "dials" GitHub and friends. Only real channels, no
// promises about response times.
// Static by design: no idle animation (the send and dial sequences are
// one-shot and only run after a click).
import React, { useEffect, useMemo, useRef, useState } from "react";
import { LINKS, PERSON } from "../about/aboutData";
import { copyText } from "../projects/shared";
import { Pix, type IconName } from "../os/pix";
import { Ext, Field, SlotWin } from "../os/parts";
import { reducedMotion } from "../os/anim";
import { useMgr, useWM, useWindowMessages, type Manager, type MenuEntry, type PageDef, type WinMeta } from "../os/wm";
import "../research/research.css";
import "./contact.css";
import { VCARD_PHOTO_JPEG } from "./vcardPhoto";

// ── Data ────────────────────────────────────────────────────────────────────

type Contact = {
  id: string;
  name: string;
  /** what it is, in the address book's "Type" column */
  kind: string;
  /** the address as written */
  value: string;
  url: string;
  icon: IconName;
  note: string;
};

const host = (u: string) => u.replace(/^https?:\/\//, "");

export const CONTACTS: Contact[] = [
  {
    id: "email",
    name: PERSON.name,
    kind: "E-mail",
    value: LINKS.email,
    url: `mailto:${LINKS.email}`,
    icon: "mail",
    note: "Write to Lukas directly. The mail window here prepares the message for your own mail app.",
  },
  {
    id: "github",
    name: "GitHub",
    kind: "Code",
    value: host(LINKS.github),
    url: LINKS.github,
    icon: "terminal",
    note: "Personal profile: open-source projects, libraries and experiments since 2016.",
  },
  {
    id: "github-org",
    name: "GitHub (Research)",
    kind: "Code",
    value: host(LINKS.githubOrg),
    url: LINKS.githubOrg,
    icon: "terminal",
    note: "The packages published under Mátéffy Software Research.",
  },
  {
    id: "research",
    name: "Mátéffy Software Research",
    kind: "Web",
    value: host(LINKS.research),
    url: LINKS.research,
    icon: "research",
    note: "The research lab: publications, open source and services.",
  },
  {
    id: "twitter",
    name: "Twitter / X",
    kind: "Social",
    value: "@capevace",
    url: LINKS.twitter,
    icon: "globe",
    note: "@capevace on Twitter / X.",
  },
  {
    id: "immocore",
    name: "immocore",
    kind: "Work",
    value: host(LINKS.immocore),
    url: LINKS.immocore,
    icon: "building",
    note: "Where Lukas is CTO & founding engineer: software for commercial real estate.",
  },
];

/** "Dial-up" connections: everything in the address book that has a host */
const DIALS = CONTACTS.filter((c) => c.id !== "email");

const SUBJECTS = ["Hello!", "About one of your open-source packages", "Mátéffy Software Research", "immocore"];

const foldLine = (line: string) => line.match(/.{1,74}/g)!.join("\r\n ");

// vCard 3.0 of the real contact data, built once (also works without JS: the
// download is a data: link)
const VCARD = [
  "BEGIN:VCARD",
  "VERSION:3.0",
  `N:${PERSON.familyName};${PERSON.givenName};;;`,
  `FN:${PERSON.name}`,
  "TITLE:CTO & Founding Engineer",
  "ORG:immocore GmbH",
  `EMAIL;TYPE=INTERNET,PREF:${LINKS.email}`,
  "URL:https://mateffy.me",
  `URL:${LINKS.research}`,
  `X-SOCIALPROFILE;TYPE=github:${LINKS.github}`,
  `X-SOCIALPROFILE;TYPE=twitter:${LINKS.twitter}`,
  `NOTE:${PERSON.title}. Mátéffy Software Research.`,
  // contact picture: the System Properties pixel portrait (lines folded at 75 chars, RFC 2425)
  foldLine(`PHOTO;ENCODING=b;TYPE=JPEG:${VCARD_PHOTO_JPEG}`),
  "END:VCARD",
].join("\r\n");
/** The vCard as shown on the back of the card: the photo's base64 shortened */
const VCARD_SHOWN = VCARD.replace(/PHOTO;ENCODING=b;TYPE=JPEG:[\s\S]*?\r\nEND/, `PHOTO;ENCODING=b;TYPE=JPEG:${VCARD_PHOTO_JPEG.slice(0, 24)}… (${Math.round((VCARD_PHOTO_JPEG.length * 3) / 4 / 1024)} KB)\r\nEND`);
const VCARD_HREF = `data:text/vcard;charset=utf-8,${encodeURIComponent(VCARD + "\r\n")}`;
const VCARD_FILE = "lukas-mateffy.vcf";
const VCARD_BYTES = new TextEncoder().encode(VCARD + "\r\n").length;

const downloadVcard = () => {
  const a = document.createElement("a");
  a.href = VCARD_HREF;
  a.download = VCARD_FILE;
  document.body.appendChild(a);
  a.click();
  a.remove();
};

// ── Windows ─────────────────────────────────────────────────────────────────

type WinId = "compose" | "addressbook" | "vcard" | "dialup";

const WINDOWS: (WinMeta & { id: WinId })[] = [
  { id: "compose", title: "New Message - Mateffy Mail", short: "New Message", icon: "mail", group: "mail" },
  { id: "addressbook", title: "Address Book - Lukas Mateffy", short: "Address Book", icon: "book", group: "book" },
  { id: "vcard", title: `${VCARD_FILE} - Business Card`, short: "Business Card", icon: "card", group: "card" },
  { id: "dialup", title: "Dial-Up Networking", short: "Dial-Up Networking", icon: "phone", group: "dialup" },
];

// ── 1. New Message ──────────────────────────────────────────────────────────

type MailMsg = { subject?: string; copy?: boolean };
type SendStage = null | "sending" | "done";

const Compose: React.FC = () => {
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [copied, setCopied] = useState(false);
  const [stage, setStage] = useState<SendStage>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const okRef = useRef<HTMLButtonElement>(null);
  const sendRef = useRef<HTMLButtonElement>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const params = new URLSearchParams();
  if (subject) params.set("subject", subject);
  if (body) params.set("body", body);
  const qs = params.toString().replace(/\+/g, "%20");
  const href = `mailto:${LINKS.email}${qs ? `?${qs}` : ""}`;

  const onCopy = () => {
    copyText(LINKS.email);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1600);
  };
  useWindowMessages("compose", (m) => {
    const msg = m as MailMsg;
    if (msg.subject != null) setSubject(msg.subject);
    if (msg.copy) onCopy();
  });

  const send = () => {
    if (reducedMotion()) {
      window.location.href = href;
      setStage("done");
    } else setStage("sending");
  };
  // the progress animation ends → hand the message to the mail app
  const handOff = () => {
    window.location.href = href;
    setStage("done");
  };
  useEffect(() => {
    if (stage === "done") okRef.current?.focus();
  }, [stage]);
  const closeDialog = () => {
    setStage(null);
    sendRef.current?.focus();
  };

  const words = body.trim() ? body.trim().split(/\s+/).length : 0;
  return (
    <SlotWin
      id="compose"
      slot="ct-slot-compose"
      bodyClassName="relative flex flex-col"
      menu={["File", "Edit", "View", "Insert", "Tools"]}
      status={
        <>
          <Field className="flex-1">
            <span aria-live="polite">{copied ? "Address copied to the clipboard" : stage === "done" ? "Handed to your mail app" : "Ready"}</span>
          </Field>
          <Field className="tabular-nums">{words} words</Field>
          <Field className="hidden sm:block">Send opens your mail app</Field>
        </>
      }
    >
      <div className="ct-toolbar" role="toolbar" aria-label="Message">
        <button ref={sendRef} type="button" className="ct-tool" onClick={send}>
          <Pix name="mail" size={24} />
          <span className="font-bold">Send</span>
        </button>
        <button type="button" className="ct-tool" onClick={onCopy}>
          <Pix name="doc" size={24} />
          <span>{copied ? "Copied ✓" : "Copy address"}</span>
        </button>
        <a href={VCARD_HREF} download={VCARD_FILE} className="ct-tool">
          <Pix name="card" size={24} />
          <span>Save contact</span>
        </a>
        <span className="ct-tool-sep" aria-hidden="true" />
        <button type="button" className="ct-tool" disabled title="Attachments are up to your mail app">
          <Pix name="folder" size={24} />
          <span>Attach</span>
        </button>
      </div>

      <div className="ct-headers text-[12px]">
        <span className="ct-label">To:</span>
        <div className="os-input flex items-center gap-1 px-[3px] min-w-0 h-[26px]">
          <span className="ct-recipient truncate">
            <Pix name="card" size={16} />
            <span className="hidden sm:inline">
              {PERSON.name} &lt;{LINKS.email}&gt;
            </span>
            <span className="sm:hidden">{LINKS.email}</span>
          </span>
        </div>
        <label htmlFor="ct-subject" className="ct-label">
          Subject:
        </label>
        <input
          id="ct-subject"
          className="os-input px-2 min-w-0 h-[26px]"
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Hello!"
          autoComplete="off"
        />
        <span className="ct-label ct-label-ideas" aria-hidden="true">
          Ideas:
        </span>
        <div className="ct-ideas" role="group" aria-label="Subject ideas">
          {SUBJECTS.map((s) => (
            <button key={s} type="button" className="ct-idea" aria-pressed={subject === s} onClick={() => setSubject(s)}>
              {s}
            </button>
          ))}
        </div>
      </div>

      <label htmlFor="ct-body" className="sr-only">
        Message
      </label>
      <textarea
        id="ct-body"
        className="os-input os-scroll ct-textarea"
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={`Hi ${PERSON.givenName},\n\n`}
        rows={8}
      />

      {stage && (
        <div className="ct-modal" onKeyDown={(e) => e.key === "Escape" && stage === "done" && closeDialog()}>
          <div role="dialog" aria-modal="true" aria-labelledby="ct-send-title" className="os-window ct-dialog">
            <div className="os-titlebar">
              <Pix name="mail" size={16} />
              <h3 id="ct-send-title" className="os-titlebar-text">
                {stage === "sending" ? "Sending Message…" : "Message handed off"}
              </h3>
            </div>
            <div className="p-3 text-[12px]">
              <div className="ct-flight" aria-hidden="true">
                <Pix name="folderOpen" size={32} />
                <span className="ct-flight-path">
                  <span className="ct-envelope" data-go={stage === "sending" || undefined}>
                    <Pix name="mail" size={24} />
                  </span>
                </span>
                <Pix name="computer" size={32} />
              </div>
              {stage === "sending" ? (
                <>
                  <p className="mt-2" aria-live="polite">
                    Handing your message to your mail app…
                  </p>
                  <div className="ct-progress mt-2" aria-hidden="true">
                    <span onAnimationEnd={handOff} />
                  </div>
                </>
              ) : (
                <>
                  <p className="mt-2 leading-[1.5]" aria-live="polite">
                    Your mail app should open with the message, addressed to <strong>{LINKS.email}</strong>. Nothing
                    opened? Copy the address and write from wherever you like.
                  </p>
                  <div className="flex flex-wrap justify-end gap-[6px] mt-3">
                    <button type="button" className="os-btn" onClick={onCopy}>
                      {copied ? "Copied ✓" : "Copy address"}
                    </button>
                    <a href={href} className="os-btn">
                      Try again
                    </a>
                    <button ref={okRef} type="button" className="os-btn min-w-[76px] font-bold" onClick={closeDialog}>
                      OK
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </SlotWin>
  );
};

// ── 2. Address Book ─────────────────────────────────────────────────────────

const AddressBook: React.FC = () => {
  const [sel, setSel] = useState(CONTACTS[0].id);
  useWindowMessages("addressbook", (m) => setSel((m as { select: string }).select));
  const c = CONTACTS.find((x) => x.id === sel) ?? CONTACTS[0];
  const listRef = useRef<HTMLUListElement>(null);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    e.preventDefault();
    const n = i + (e.key === "ArrowDown" ? 1 : -1);
    const next = CONTACTS[n];
    if (!next) return;
    setSel(next.id);
    listRef.current?.querySelectorAll<HTMLButtonElement>("button")[n]?.focus();
  };
  const isMail = c.url.startsWith("mailto:");
  return (
    <SlotWin
      id="addressbook"
      slot="ct-slot-book"
      bodyClassName="flex flex-col"
      menu={["File", "Edit", "View", "Tools", "Help"]}
      status={
        <>
          <Field className="w-[110px] flex-none">{CONTACTS.length} item(s)</Field>
          <Field className="flex-1">{c.value}</Field>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-[6px] p-[6px]">
        <ul ref={listRef} className="os-sunken os-white ct-book-list p-[2px] sm:w-[46%] flex-none" aria-label="Contacts">
          {CONTACTS.map((x, i) => (
            <li key={x.id}>
              <button
                type="button"
                className="ct-book-item"
                aria-pressed={x.id === c.id}
                onClick={() => setSel(x.id)}
                onKeyDown={(e) => onKey(e, i)}
              >
                <Pix name={x.icon} size={16} />
                <span className="flex-1 min-w-0 truncate">{x.name}</span>
                <span className="ct-book-kind">{x.kind}</span>
              </button>
            </li>
          ))}
        </ul>
        <section className="flex-1 min-w-0 ct-props" aria-live="polite" aria-label={`${c.name} properties`}>
          <div className="flex items-center gap-3">
            <span className="ct-props-icon" aria-hidden="true">
              <Pix name={c.icon} size={32} />
            </span>
            <div className="min-w-0">
              <h3 className="font-bold text-[13px] truncate">{c.name}</h3>
              <p className="text-[11px] text-[#5a4870]">{c.kind}</p>
            </div>
          </div>
          <dl className="ao-dl ct-dl mt-3 text-[12px]">
            <dt>{isMail ? "E-mail:" : "Address:"}</dt>
            <dd className="truncate">{c.value}</dd>
            <dt>Notes:</dt>
            <dd className="leading-[1.5]">{c.note}</dd>
          </dl>
          <div className="flex flex-wrap gap-[6px] mt-3">
            {isMail ? (
              <a href={c.url} className="os-btn font-bold">
                <Pix name="mail" size={16} /> Write e-mail
              </a>
            ) : (
              <Ext href={c.url} className="os-btn font-bold" label={`Open ${c.value} (opens in a new tab)`}>
                <Pix name="globe" size={16} /> Open {c.value} ↗
              </Ext>
            )}
          </div>
        </section>
      </div>
    </SlotWin>
  );
};

// ── 3. Business Card ────────────────────────────────────────────────────────

const BusinessCard: React.FC = () => {
  const [side, setSide] = useState<"front" | "back">("front");
  useWindowMessages("vcard", (m) => setSide((m as { side: "front" | "back" }).side));
  return (
    <SlotWin
      id="vcard"
      slot="ct-slot-card"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="flex-1">{VCARD_FILE}</Field>
          <Field>vCard 3.0</Field>
          <Field className="hidden sm:block tabular-nums">{VCARD_BYTES} bytes</Field>
        </>
      }
    >
      <div className="flex flex-wrap items-center gap-[4px] px-[4px] py-[4px]">
        <a href={VCARD_HREF} download={VCARD_FILE} className="os-btn font-bold">
          <Pix name="card" size={16} /> Save to contacts (.vcf)
        </a>
        <button
          type="button"
          className="os-btn"
          aria-pressed={side === "back"}
          onClick={() => setSide((s) => (s === "front" ? "back" : "front"))}
        >
          Flip card
        </button>
      </div>
      <div className="os-sunken ct-table mx-[2px] mb-[2px]">
        <div className="ct-card" data-side={side}>
          <div className="ct-card-face ct-front" aria-hidden={side !== "front"} inert={side !== "front"}>
            <div className="ct-card-sun" aria-hidden="true" />
            <div className="ct-card-text">
              <p className="ct-card-name">
                {PERSON.givenName}
                <br />
                {PERSON.familyName}
              </p>
              <p className="ct-card-title">{PERSON.title}</p>
              <p className="ct-card-role">CTO &amp; Founding Engineer, immocore</p>
              <ul className="ct-card-lines">
                <li>
                  <a href={`mailto:${LINKS.email}`}>{LINKS.email}</a>
                </li>
                <li>
                  <Ext href="https://mateffy.me">mateffy.me</Ext>
                  {" · "}
                  <Ext href={LINKS.research}>mateffy.org</Ext>
                </li>
                <li>
                  <Ext href={LINKS.github}>github.com/capevace</Ext>
                </li>
              </ul>
            </div>
          </div>
          <div className="ct-card-face ct-back" aria-hidden={side !== "back"} inert={side !== "back"}>
            <pre className="ct-vcf os-scroll" aria-label="vCard source">
              {VCARD_SHOWN}
            </pre>
          </div>
        </div>
      </div>
    </SlotWin>
  );
};

// ── 4. Dial-Up Networking ───────────────────────────────────────────────────

type DialStage = "idle" | "dialing" | "connected";
/** when each modem log line appears (ms after Dial) */
const DIAL_AT = [0, 220, 520, 1120, 1500, 1720];

const scriptFor = (c: Contact) => [
  "ATZ",
  "OK",
  `ATDT ${c.value}`,
  "RINGING",
  "CONNECT 56000/V.90",
  `Connected to ${c.name}.`,
];

const DialUp: React.FC = () => {
  const [sel, setSel] = useState(DIALS[0].id);
  const [stage, setStage] = useState<DialStage>("idle");
  const [lines, setLines] = useState(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const openRef = useRef<HTMLAnchorElement>(null);
  const c = DIALS.find((x) => x.id === sel) ?? DIALS[0];
  const script = scriptFor(c);

  const stop = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => stop, []);
  const pick = (id: string) => {
    stop();
    setSel(id);
    setStage("idle");
    setLines(0);
  };
  useWindowMessages("dialup", (m) => pick((m as { select: string }).select));

  const dial = () => {
    stop();
    if (reducedMotion()) {
      setLines(script.length);
      setStage("connected");
      return;
    }
    setStage("dialing");
    setLines(1);
    // the modem log types itself out once (~1.7s), then nothing keeps running
    DIAL_AT.forEach((t, k) => {
      if (k === 0) return;
      timers.current.push(
        setTimeout(() => {
          setLines(k + 1);
          if (k === DIAL_AT.length - 1) setStage("connected");
        }, t),
      );
    });
  };
  useEffect(() => {
    if (stage === "connected") openRef.current?.focus({ preventScroll: true });
  }, [stage]);

  return (
    <SlotWin
      id="dialup"
      slot="ct-slot-dialup"
      bodyClassName="flex flex-col"
      status={
        <>
          <Field className="flex-1">
            <span aria-live="polite">
              {stage === "idle" ? "Not connected" : stage === "dialing" ? "Dialing…" : `Connected to ${c.name}`}
            </span>
          </Field>
          <Field className="hidden sm:block">56K</Field>
        </>
      }
    >
      <div className="flex flex-col sm:flex-row gap-[6px] p-[6px]">
        <ul className="os-sunken os-white ct-dials p-[4px] sm:w-[40%] flex-none" aria-label="Connections">
          {DIALS.map((x) => (
            <li key={x.id}>
              <button type="button" className="ct-dial" aria-pressed={x.id === c.id} onClick={() => pick(x.id)}>
                <Pix name="phone" size={24} />
                <span className="min-w-0 truncate">{x.name}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="flex-1 min-w-0 flex flex-col gap-[6px] text-[12px]">
          <div className="ct-dialgrid">
            <span className="ct-label">User name:</span>
            <span className="os-input px-2 h-[24px] flex items-center">guest</span>
            <span className="ct-label">Number:</span>
            <span className="os-input px-2 h-[24px] flex items-center truncate">{c.value}</span>
          </div>
          <pre className="os-term ct-modem" aria-label="Modem log">
            {stage === "idle" ? "Ready. Press Dial." : script.slice(0, lines).join("\n")}
            {stage === "dialing" && <span className="ct-modem-caret" aria-hidden="true" />}
          </pre>
          <div className="flex flex-wrap justify-end gap-[6px]">
            {stage === "connected" ? (
              <a
                ref={openRef}
                href={c.url}
                target="_blank"
                rel="noopener noreferrer"
                className="os-btn font-bold"
                aria-label={`Open ${c.value} (opens in a new tab)`}
              >
                <Pix name="globe" size={16} /> Open site ↗
              </a>
            ) : (
              <button type="button" className="os-btn font-bold min-w-[76px]" onClick={dial} disabled={stage === "dialing"}>
                Dial
              </button>
            )}
            <button type="button" className="os-btn min-w-[76px]" onClick={() => pick(c.id)} disabled={stage === "idle"}>
              Hang up
            </button>
          </div>
        </div>
      </div>
    </SlotWin>
  );
};

// ── The window set ──────────────────────────────────────────────────────────

const AllClosed: React.FC = () => {
  const { hidden } = useWM();
  if (!WINDOWS.every((w) => hidden.has(w.id))) return null;
  return <p className="ao-empty pg-empty">All windows are minimized. Use the taskbar or Start to bring one back.</p>;
};

const ContactWindows: React.FC = React.memo(() => (
  <div className="ao-root ct-root relative mx-auto max-w-[1360px] px-4 md:px-8 pt-56 md:pt-60 pb-[150px]">
    <h1 className="sr-only">Contact {PERSON.name}</h1>
    <div className="pg-area ct-area">
      <div className="pg-col ct-col-a">
        <Compose />
        <AddressBook />
      </div>
      <div className="pg-col ct-col-b">
        <BusinessCard />
        <DialUp />
      </div>
      <AllClosed />
    </div>
  </div>
));

// ── Page definition for the desktop ────────────────────────────────────────

/** The /contact window set and its taskbar */
export function useContactPage(): PageDef {
  return useMemo(() => {
    const item = (label: string, icon: IconName, onSelect: () => void, hint?: string): MenuEntry => ({
      kind: "item",
      label,
      icon,
      hint,
      onSelect,
    });
    const compose = (mgr: Manager, msg?: MailMsg) => {
      if (msg) mgr.send("compose", msg);
      void mgr.open("compose", { focus: () => document.getElementById(msg?.subject ? "ct-body" : "ct-subject") });
    };
    return {
      id: "contact",
      windows: WINDOWS,
      initialOrder: ["dialup", "addressbook", "vcard", "compose"],
      groups: [
        {
          id: "mail",
          label: "Mail",
          icon: "mail",
          windows: ["compose"],
          title: "New Message to Lukas",
          menu: (mgr) => [
            item("New Message", "mail", () => compose(mgr)),
            item(`Copy ${LINKS.email}`, "doc", () => compose(mgr, { copy: true })),
            { kind: "sep" },
            { kind: "title", label: "Start with a subject" },
            ...SUBJECTS.map((s) => item(s, "doc", () => compose(mgr, { subject: s }))),
          ],
        },
        {
          id: "book",
          label: "Address Book",
          icon: "book",
          count: CONTACTS.length,
          countNoun: "contacts",
          windows: ["addressbook"],
          title: "Address Book: every way to reach Lukas",
          menu: (mgr) => [
            { kind: "title", label: "Address Book" },
            ...CONTACTS.map((c) =>
              item(c.name, c.icon, () => {
                mgr.send("addressbook", { select: c.id });
                void mgr.open("addressbook");
              }, c.kind),
            ),
            { kind: "sep" },
            { kind: "title", label: "Go straight there" },
            ...DIALS.map((c): MenuEntry => ({ kind: "link", label: c.value, icon: c.icon, href: c.url })),
          ],
        },
        {
          id: "card",
          label: "Business Card",
          icon: "card",
          windows: ["vcard"],
          title: "Business card and vCard",
          menu: (mgr) => [
            item("Business card", "card", () => {
              mgr.send("vcard", { side: "front" });
              void mgr.open("vcard");
            }),
            item("vCard source", "doc", () => {
              mgr.send("vcard", { side: "back" });
              void mgr.open("vcard");
            }),
            { kind: "sep" },
            item(`Save ${VCARD_FILE}`, "card", downloadVcard),
          ],
        },
        {
          id: "dialup",
          label: "Dial-Up",
          icon: "phone",
          windows: ["dialup"],
          title: "Dial-Up Networking",
          menu: (mgr) => [
            { kind: "title", label: "Connect to" },
            ...DIALS.map((c) =>
              item(c.name, "phone", () => {
                mgr.send("dialup", { select: c.id });
                void mgr.open("dialup", { focus: () => document.querySelector<HTMLElement>("[data-win=dialup] .ct-dialgrid + pre + div button") });
              }, c.value),
            ),
          ],
        },
      ],
      content: <ContactWindows />,
    };
  }, []);
}
