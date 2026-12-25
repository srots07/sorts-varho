"use client";
import { loginError } from "@vahro/core/auth";
import Link from "next/link";
import { useState } from "react";
import SiteShell from "@/components/SiteShell";
import { supabase } from "@/lib/supabase";

/** Opened from the password reset email; the link signs the user in long enough to set a new password. */
export default function ResetPassword() {
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [done, setDone] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase) return setMessage("Login is not set up yet.");
    const { data } = await supabase.auth.getSession();
    if (!data.session) return setMessage("This reset link has expired. Ask for a new one from the login page.");
    const { error } = await supabase.auth.updateUser({ password });
    if (error) return setMessage(loginError(error));
    setDone(true);
    setMessage("Your password is changed.");
  }

  return (
    <SiteShell title="Set a new password">
        <div className="card">
          {!done && (
            <form onSubmit={submit}>
              <label className="wide">New password
                <input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} />
              </label>
              <button className="primary wide">Save password</button>
            </form>
          )}
          {message && <p role="status" className={done ? "note ok" : "note"}>{message}</p>}
          <p><Link href={done ? "/" : "/login"}>{done ? "Continue to the planner →" : "← Back to login"}</Link></p>
        </div>
    </SiteShell>
  );
}
