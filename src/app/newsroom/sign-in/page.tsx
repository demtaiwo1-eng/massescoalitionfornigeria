"use client";

import Link from "@/components/site-link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { newsroomRequest } from "@/lib/newsroom-api";

const PUBLISHER_EMAIL = "molomokunle@gmail.com";

export default function NewsroomSignIn() {
  const router = useRouter();
  const [mode,setMode] = useState<"otp"|"verify"|"register"|"staff">("verify");
  const [email,setEmail] = useState(PUBLISHER_EMAIL);
  const [otp,setOtp] = useState("");
  const [fullName,setFullName] = useState("");
  const [password,setPassword] = useState("");
  const [role,setRole] = useState("reporter");
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      if (mode === "register") {
        await newsroomRequest("/api/auth/register",{method:"POST",body:JSON.stringify({email,fullName,password,role})});
        setMode("staff"); setPassword(""); setMessage("Registration received. The Head Publisher must approve your account before access is granted.");
      } else if (mode === "staff") {
        await newsroomRequest("/api/auth/login",{method:"POST",body:JSON.stringify({email,password})});
        router.push("/newsroom/");
      } else if (mode === "otp") {
        await newsroomRequest("/api/auth/publisher-otp/request",{method:"POST",body:JSON.stringify({email})});
        setMode("verify"); setOtp(""); setMessage("A six-digit one-time code has been sent. It expires in 10 minutes.");
      } else {
        await newsroomRequest("/api/auth/publisher-otp/verify",{method:"POST",body:JSON.stringify({email,otp,password})});
        router.push("/newsroom/");
      }
    } catch(error) { setMessage(error instanceof Error ? error.message : "Unable to continue. Please try again."); }
    finally { setBusy(false); }
  }

  return <main className="signin-page"><div className="signin-card">
    <Link href="/" className="brand"><span className="brand-mark">MCN</span><span><strong>MASSES COALITION</strong><small>OF NIGERIA</small></span></Link>
    <div className="eyebrow">PRIVATE EDITORIAL WORKSPACE</div>
    <h1>{mode==="verify" ? "Head Publisher activation" : mode==="register" ? "Create newsroom account" : mode==="staff" ? "Staff sign in" : "Head Publisher access"}</h1>
    <p>{mode==="verify" ? "Enter the six-digit activation code supplied by the system administrator, then choose your permanent password. The code expires after 10 minutes and can only be used once." : mode==="register" ? "Staff registrations remain pending until approved by the Head Publisher." : mode==="staff" ? "Approved newsroom staff can continue using their existing credentials." : "Enter the Head Publisher email and request a one-time sign-in code. No permanent password is required."}</p>
    <form onSubmit={submit} className="signin-form">
      {mode==="register" && <label>Full name<input required autoComplete="name" value={fullName} onChange={e=>setFullName(e.target.value)} /></label>}
      <label>Email address<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} readOnly={mode==="verify" || mode==="otp"} /></label>
      {mode==="verify" && <><label>One-time activation code<input required inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength={6} maxLength={6} value={otp} onChange={e=>setOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="6-digit code" /></label><label>Create permanent password<input required type="password" minLength={14} maxLength={200} autoComplete="new-password" value={password} onChange={e=>setPassword(e.target.value)} /><small>Use at least 14 characters. This password will be securely hashed and stored.</small></label></>}
      {(mode==="register" || mode==="staff") && <label>Password<input required type="password" autoComplete={mode==="staff"?"current-password":"new-password"} value={password} onChange={e=>setPassword(e.target.value)} /><small>Use at least 14 characters.</small></label>}
      {mode==="register" && <label>Requested role<select value={role} onChange={e=>setRole(e.target.value)}><option value="reporter">Reporter</option><option value="contributor">Contributor</option><option value="news_editor">News Editor</option><option value="managing_editor">Managing Editor</option></select></label>}
      <button className="primary-button" type="submit" disabled={busy || (mode==="verify" && (otp.length!==6 || password.length<14))}>{busy?"Please wait…":mode==="verify"?"Activate account and set password":mode==="register"?"Submit registration":mode==="staff"?"Sign in":"Send one-time code"}</button>
    </form>
    {message && <p role="status" className="notice">{message}</p>}
    
    {mode==="verify" && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode("otp");setPassword("");setOtp("");setMessage("");}}>I need an activation code — send it to my email</button>}
    {mode==="otp" && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode("verify");setMessage("");}}>I already have my six-digit activation code</button>}
    {(mode==="otp" || mode==="verify") && <><button type="button" className="signin-mode-toggle" onClick={()=>{setMode("register");setMessage("");}}>Register for a newsroom role</button><button type="button" className="signin-mode-toggle" onClick={()=>{setMode("staff");setMessage("");}}>Staff sign in</button></>}
    {(mode==="register" || mode==="staff") && <button type="button" className="signin-mode-toggle" onClick={()=>{setMode("verify");setEmail(PUBLISHER_EMAIL);setPassword("");setMessage("");}}>Back to Head Publisher access</button>}
    <p className="notice">The Head Publisher controls newsroom administration. Staff access remains subject to approval. Public readers do not need an account.</p>
    <Link className="text-link" href="/">Return to public website</Link>
  </div></main>;
}
