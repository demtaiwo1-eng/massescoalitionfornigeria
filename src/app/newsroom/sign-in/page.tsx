"use client";

import Link from "@/components/site-link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { newsroomRequest } from "@/lib/newsroom-api";

export default function NewsroomSignIn() {
  const router = useRouter();
  const [mode,setMode] = useState<"login"|"setup"|"register">("login");
  const [email,setEmail] = useState("");
  const [fullName,setFullName] = useState("");
  const [password,setPassword] = useState("");
  const [setupToken,setSetupToken] = useState("");
  const [role,setRole] = useState("reporter");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [setupAvailable,setSetupAvailable] = useState(false);

  useEffect(()=>{
    void newsroomRequest<{available:boolean}>("/api/setup/status").then(r=>setSetupAvailable(r.available)).catch(()=>setSetupAvailable(false));
    const token = new URLSearchParams(window.location.search).get("setupToken");
    if (token) { setSetupToken(token); setMode("setup"); }
  },[]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "register") {
        await newsroomRequest("/api/auth/register",{method:"POST",body:JSON.stringify({email,fullName,password,role})});
        setMode("login"); setPassword(""); setMessage("Registration received. The Administrator must approve your account before you can sign in.");
      } else if (mode === "setup") {
        await newsroomRequest("/api/auth/publisher-setup/complete",{method:"POST",body:JSON.stringify({token:setupToken,newPassword:password})});
        window.history.replaceState({}, "", window.location.pathname);
        setMode("login"); setPassword(""); setSetupToken(""); setEmail("Molomokunle@gmail.com");
        setMessage("Your Head Publisher email and password have been updated. All previous newsroom sessions have been signed out. Sign in with your new password.");
      } else {
        await newsroomRequest("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})});
        router.push("/newsroom/");
      }
    } catch(error) { setMessage(error instanceof Error ? error.message : "Unable to continue. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="signin-page"><div className="signin-card">
    <Link href="/" className="brand"><span className="brand-mark">MCN</span><span><strong>MASSES COALITION</strong><small>OF NIGERIA</small></span></Link>
    <div className="eyebrow">PRIVATE EDITORIAL WORKSPACE</div>
    <h1>{mode === "setup" ? "Set your Head Publisher password" : mode === "register" ? "Create newsroom account" : "Newsroom access"}</h1>
    <p>{mode === "setup" ? "Choose a new private password. This one-time link expires after 30 minutes and can only be used once." : mode === "register" ? "Choose the newsroom role you are applying for. Your account stays pending until the Administrator approves it." : "Sign in with your approved newsroom credentials. New registrations require Administrator approval."}</p>
    <form onSubmit={submit} className="signin-form">
      {mode === "register" && <label>Full name<input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} /></label>}
      {mode !== "setup" && <label>Email address<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} /></label>}
      {mode === "setup" && <label>New password<input required type="password" minLength={14} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /><small>Use at least 14 characters. Do not reuse a password you have shared before.</small></label>}
      {mode === "login" && <label>Password<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} /></label>}
      {mode === "register" && <><label>Password<input required type="password" minLength={14} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /><small>Use at least 14 characters.</small></label><label>Requested role<select value={role} onChange={e=>setRole(e.target.value)}><option value="reporter">Reporter</option><option value="contributor">Contributor</option><option value="news_editor">News Editor</option><option value="managing_editor">Managing Editor</option></select></label></>}
      {mode === "setup" && !setupToken && <p role="alert" className="notice">The setup token is missing. Open the complete link from your email or request a new one.</p>}
      <button className="primary-button" type="submit" disabled={busy || (mode === "setup" && !setupToken)}>{busy ? "Please wait…" : mode==="setup" ? "Save new password" : mode==="register" ? "Submit registration" : "Sign in securely"}</button>
    </form>
    {message && <p role="status" className="notice">{message}</p>}
    {mode === "login" && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode("register");setMessage("");}}>Register for a newsroom role</button>}
    {mode === "register" && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode("login");setMessage("");}}>Back to sign in</button>}
    {setupAvailable && mode !== "setup" && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode(mode==="login"?"setup":"login");setMessage("");}}> {mode==="login"?"First-time Administrator setup":"Back to sign in"} </button>}
    <p className="notice">Public readers do not need a newsroom account to read published stories. Staff accounts are activated only after Administrator approval.</p>
    <Link className="text-link" href="/">Return to public website</Link>
  </div></main>;
}
