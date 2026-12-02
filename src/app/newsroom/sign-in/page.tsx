"use client";

import Link from "@/components/site-link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { newsroomRequest } from "@/lib/newsroom-api";

const PUBLISHER_EMAIL = "molomokunle@gmail.com";

export default function NewsroomSignIn() {
  const router = useRouter();
  const [email, setEmail] = useState(PUBLISHER_EMAIL);
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [setupMode, setSetupMode] = useState(false);
  const [recoveryKey, setRecoveryKey] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      await newsroomRequest("/api/auth/login", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase(), password })
      });
      router.push("/newsroom/");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Sign in failed. Check your email and password.");
    } finally {
      setBusy(false);
    }
  }

  async function recoverPublisherPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (newPassword !== confirmPassword) { setMessage("The passwords do not match."); return; }
    if (newPassword.length < 14) { setMessage("Choose a password of at least 14 characters."); return; }
    setBusy(true);
    setMessage("");
    try {
      await newsroomRequest("/api/auth/publisher-recovery", {
        method: "POST",
        body: JSON.stringify({ email: email.trim().toLowerCase(), recoveryKey, password: newPassword })
      });
      setSetupMode(false);
      setPassword(newPassword);
      setNewPassword("");
      setConfirmPassword("");
      setRecoveryKey("");
      setMessage("Password updated. Sign in below with your new password.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Password recovery failed. Check the recovery key and try again.");
    } finally { setBusy(false); }
  }

  return <main className="signin-page"><div className="signin-card">
    <Link href="/" className="brand"><span className="brand-mark">MCN</span><span><strong>MASSES COALITION</strong><small>OF NIGERIA</small></span></Link>
    <div className="eyebrow">PRIVATE EDITORIAL WORKSPACE</div>
    <h1>Newsroom sign in</h1>
    <p>{setupMode ? "Use the one-time recovery key issued by the authorized site operator to set your permanent password." : "Sign in with your newsroom email address and password."}</p>
    {setupMode ? <form id="publisher-recovery-form" onSubmit={recoverPublisherPassword} className="signin-form">
      <label>Email address<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>One-time recovery key<input required type="password" autoComplete="off" value={recoveryKey} onChange={e => setRecoveryKey(e.target.value)} /></label>
      <label>New password (at least 14 characters)<input required type="password" autoComplete="new-password" minLength={14} value={newPassword} onChange={e => setNewPassword(e.target.value)} /></label>
      <label>Confirm new password<input required type="password" autoComplete="new-password" minLength={14} value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} /></label>
      <button className="primary-button" type="submit" disabled={busy}>{busy ? "Saving password…" : "Recover Head Publisher password"}</button>
      <button className="text-link" type="button" onClick={() => { setSetupMode(false); setMessage(""); }}>Back to sign in</button>
    </form> : <form onSubmit={submit} className="signin-form">
      <label>Email address<input required type="email" autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></label>
      <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></label>
      <button className="primary-button" type="submit" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
      <button className="text-link" type="button" aria-controls="publisher-recovery-form" onClick={() => { setSetupMode(true); setMessage(""); }}>Recover Head Publisher password</button>
    </form>}
    {message && <p role="alert" className="notice">{message}</p>}
    <p className="notice">Staff access remains subject to newsroom approval. Public readers do not need an account.</p>
    <Link className="text-link" href="/">Return to public website</Link>
  </div></main>;
}
