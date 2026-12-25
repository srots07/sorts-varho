"use client";
import { indianMobile, nextPage, notEnabled, personName, providerEnabled } from "@vahro/core/auth";
import { COPY, FEATURES, FIELD_ICONS, PHOTO_CREDIT } from "@vahro/core/data/loginContent";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Apple, Google, Icon, Skyline } from "@/components/login/marks";
import styles from "@/components/login/login.module.css";
import { setRemember, supabase, supabaseConfig } from "@/lib/supabase";

const NOT_SET_UP = "Accounts are coming soon. You can already plan trips and save them in this browser.";
type View = "signin" | "signup" | "otp";

/* eslint-disable @next/next/no-img-element */
export default function Login() {
  const router = useRouter();
  const [view, setView] = useState<View>("signin");
  const [name, setName] = useState("");
  const [next, setNext] = useState("/");
  const [ways, setWays] = useState({ google: !supabase, apple: !supabase, phone: !supabase }); // other ways to log in that are switched on
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRememberBox] = useState(true);
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [message, setMessage] = useState({ text: "", n: 0 });
  const [busy, setBusy] = useState(false);
  const [active, setActive] = useState(0);
  const [held, setHeld] = useState(false);

  // "Plan My Trip" sends new visitors here and says where to go afterwards.
  useEffect(() => {
    const q = new URLSearchParams(location.search), to = nextPage(q.get("next"));
    setNext(to);
    if (q.get("new")) setView("signup");
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => { if (data.session) router.replace(to); });
    const { url, key } = supabaseConfig!;
    Promise.all((["google", "apple", "phone"] as const).map((p) => providerEnabled(url, key, p))).then(([google, apple, phone]) => setWays({ google, apple, phone }));
  }, [router]);

  // Features take turns until the visitor picks one.
  useEffect(() => {
    if (held || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const timer = setInterval(() => setActive((i) => (i + 1) % (window.innerWidth > 1150 ? 6 : FEATURES.length)), 3500);
    return () => clearInterval(timer);
  }, [held]);

  /** The photo leans a few pixels after the mouse. */
  const follow = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.style.setProperty("--mx", String(e.clientX / window.innerWidth - 0.5));
    e.currentTarget.style.setProperty("--my", String(e.clientY / window.innerHeight - 0.5));
  };
  const [, , description, focusX, focusY] = FEATURES[active];

  // A new key replays the shake each time, even for the same text.
  const say = (text: string) => setMessage((m) => ({ text, n: m.n + 1 }));
  const go = (next: View) => { setView(next); setSentTo(""); setCode(""); say(""); };

  /** Runs one Supabase action with the busy state and the "not set up" message handled once. */
  async function run(action: (client: NonNullable<typeof supabase>) => Promise<string | void>) {
    if (!supabase) return say(NOT_SET_UP);
    setBusy(true);
    say("");
    try {
      say((await action(supabase)) ?? "");
    } catch (e) {
      say(e instanceof Error ? e.message : "Something went wrong. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async (client) => {
      setRemember(remember);
      if (view === "signin") {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) return error.message;
        return router.push(next);
      }
      const fullName = personName(name), number = indianMobile(phone);
      if (!fullName) return "Enter your name, using letters only.";
      if (!number) return "Enter a 10-digit Indian mobile number.";
      const { data, error } = await client.auth.signUp({ email, password, options: { data: { name: fullName, phone: number }, emailRedirectTo: window.location.origin + next } });
      if (error) return /already registered/i.test(error.message) ? "This email already has an account. Press Login above." : error.message;
      // With email confirmation on, Supabase answers a known email with an empty account.
      if (data.user && !data.user.identities?.length) return "This email already has an account. Press Login above.";
      if (!data.session) return "Almost done. Open the link we sent to your email, and your trip opens.";
      router.push(next);
    });
  };

  const submitOtp = (e: React.FormEvent) => {
    e.preventDefault();
    void run(async (client) => {
      if (sentTo) {
        setRemember(remember);
        const { error } = await client.auth.verifyOtp({ phone: sentTo, token: code.trim(), type: "sms" });
        if (error) return error.message;
        router.push(next);
        return;
      }
      const number = indianMobile(phone);
      if (!number) return "Enter a 10-digit mobile number.";
      if (!(await providerEnabled(supabaseConfig!.url, supabaseConfig!.key, "phone"))) return notEnabled("OTP");
      const { error } = await client.auth.signInWithOtp({ phone: number });
      if (error) return error.message;
      setSentTo(number);
      return `Code sent to ${number}.`;
    });
  };

  const social = (provider: "google" | "apple", name: string) =>
    run(async (client) => {
      if (!(await providerEnabled(supabaseConfig!.url, supabaseConfig!.key, provider))) return notEnabled(name);
      setRemember(remember);
      const { error } = await client.auth.signInWithOAuth({ provider, options: { redirectTo: window.location.origin + next } });
      if (error) return error.message;
    });

  const forgot = () =>
    run(async (client) => {
      if (!email.includes("@")) return "Type your email above, then press Forgot Password.";
      const { error } = await client.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      return error ? error.message : "If that email has an account, a reset link is on its way.";
    });

  const [title, text] = view === "otp" ? [COPY.otpTitle, COPY.otpText]
    : view === "signup" ? [COPY.signUpTitle, COPY.signUpText] : [COPY.signInTitle, COPY.signInText];
  const spinner = <><i className={styles.spinner} /> Please wait</>;

  return (
    <div className={styles.page} onPointerMove={follow}>
      <div className={styles.photo} aria-hidden="true">
        <div className={styles.camera} style={{ transformOrigin: `${focusX}% ${focusY}%` }} />
      </div>

      <section className={styles.hero}>
        <div className={styles.heroBrand}>
          <img src="/logo.png" alt="" />
          <div>
            <img src="/wordmark.png" alt="SORTS VAHRO" />
            <p>{COPY.tagline}</p>
          </div>
        </div>
        <div className={styles.heroBody}>
          <h2>
            Plan Your<br />Next Trip in{" "}
            <em>India
              <svg viewBox="0 0 200 24" preserveAspectRatio="none" aria-hidden="true"><path d="M4 18C55 6 130 3 196 9" /></svg>
            </em>
          </h2>
          <p key={active} className={styles.caption}>{description}</p>
          <ul onPointerLeave={() => setHeld(false)}>
            {FEATURES.map(([label, path], i) => (
              <li key={label} style={{ animationDelay: `${0.35 + i * 0.07}s` }}>
                <button type="button" aria-pressed={i === active} onClick={() => { setActive(i); setHeld(true); }}
                  onPointerEnter={() => { setActive(i); setHeld(true); }} onFocus={() => { setActive(i); setHeld(true); }} onBlur={() => setHeld(false)}>
                  <Icon path={path} size={30} /><span>{label}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <a className={styles.credit} href={PHOTO_CREDIT.url} target="_blank" rel="noreferrer">{PHOTO_CREDIT.text}</a>
      </section>

      <div className={styles.side}>
        <main className={styles.card}>
          <div className={styles.brand}>
            <img className={styles.logo} src="/logo.png" alt="" />
            <img className={styles.wordmark} src="/wordmark.png" alt="SORTS VAHRO" />
            <p>{COPY.tagline}</p>
          </div>

          <div className={styles.heading}>
            <h1>{title}</h1>
            <p>{text}</p>
          </div>

          {view !== "otp" && (
            <div className={styles.tabs}>
              <span className={styles.indicator} style={{ transform: view === "signup" ? "translateX(100%)" : "none" }} />
              <button type="button" aria-pressed={view === "signin"} onClick={() => go("signin")}>Login</button>
              <button type="button" aria-pressed={view === "signup"} onClick={() => go("signup")}>Sign Up</button>
            </div>
          )}

          {view === "otp" ? (
            <form className={styles.form} onSubmit={submitOtp}>
              <label className={styles.control}>
                <Icon path={FIELD_ICONS.phone} />
                <span className={styles.prefix}>+91</span>
                <input type="tel" inputMode="numeric" required autoComplete="tel-national" aria-label="Mobile number" placeholder="Mobile number"
                  disabled={!!sentTo} value={phone} onChange={(e) => setPhone(e.target.value)} />
              </label>
              {sentTo && (
                <label className={styles.control}>
                  <Icon path={FIELD_ICONS.lock} />
                  <input inputMode="numeric" required autoComplete="one-time-code" aria-label="One-time code" placeholder="Enter the code" maxLength={8} autoFocus
                    value={code} onChange={(e) => setCode(e.target.value)} />
                </label>
              )}
              <button className={styles.submit} disabled={busy}>{busy ? spinner : <>{sentTo ? "Verify and Login" : "Send OTP"} <span aria-hidden="true">→</span></>}</button>
              <button type="button" className={styles.link} onClick={() => go("signin")}>← Use email and password</button>
            </form>
          ) : (
            <form className={styles.form} onSubmit={submit}>
              {view === "signup" && (
                <>
                  <label className={styles.control}>
                    <Icon path={FIELD_ICONS.person} />
                    <input required maxLength={60} autoComplete="name" aria-label="Name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
                  </label>
                  <label className={styles.control}>
                    <Icon path={FIELD_ICONS.phone} />
                    <span className={styles.prefix}>+91</span>
                    <input type="tel" inputMode="numeric" required maxLength={16} autoComplete="tel-national" aria-label="Mobile number" placeholder="Phone number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                  </label>
                </>
              )}
              <label className={styles.control}>
                <Icon path={FIELD_ICONS.mail} />
                <input type="email" required autoComplete="email" aria-label="Email" placeholder="Enter your email" value={email} onChange={(e) => setEmail(e.target.value)} />
              </label>
              <div className={styles.control}>
                <Icon path={FIELD_ICONS.lock} />
                <input type={show ? "text" : "password"} required minLength={8} aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)}
                  placeholder={view === "signup" ? "Create a password (8+ characters)" : "Enter your password"} autoComplete={view === "signup" ? "new-password" : "current-password"} />
                <button type="button" className={styles.reveal} aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)}>
                  <Icon path={show ? FIELD_ICONS.eye : FIELD_ICONS.eyeOff} />
                </button>
              </div>
              <div className={styles.options}>
                <label><input type="checkbox" checked={remember} onChange={(e) => setRememberBox(e.target.checked)} /> Remember me</label>
                {view === "signin" && <button type="button" className={styles.link} onClick={forgot}>Forgot Password?</button>}
              </div>
              {view === "signup" && <p className={styles.keep}>We keep only your name, phone, email and trip plans. Plans are deleted after 6 months. <Link href="/privacy">Privacy</Link></p>}
              <button className={styles.submit} disabled={busy}>{busy ? spinner : <>{view === "signup" ? "Create Account" : "Login"} <span aria-hidden="true">→</span></>}</button>
            </form>
          )}

          <div role="status">{message.text && <p key={message.n} className={styles.message}>{message.text}</p>}</div>

          {view !== "signup" && (ways.google || ways.apple) && (
            <>
              <div className={styles.divider}>Or continue with</div>
              <div className={styles.social}>
                {ways.google && <button type="button" disabled={busy} onClick={() => social("google", "Google")}><Google /> Continue with Google</button>}
                {ways.apple && <button type="button" disabled={busy} onClick={() => social("apple", "Apple")}><Apple /> Continue with Apple</button>}
              </div>
            </>
          )}
          {view === "signin" && ways.phone && (
            <button type="button" className={styles.otp} onClick={() => go("otp")}><Icon path={FIELD_ICONS.phone} size={18} /> Login with OTP</button>
          )}
          <Link className={styles.guest} href="/">{next === "/" ? "Continue without an account" : "← Back to the home page"}</Link>
          <Skyline className={styles.skyline} />
        </main>
      </div>
    </div>
  );
}
