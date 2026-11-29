"use client";

import Link from "@/components/site-link";
import { useState } from "react";
import { Menu, X, Search, ArrowRight, Newspaper, Landmark, Wallet, ShieldCheck, GraduationCap, HeartPulse, Users, Globe, Palette, Info, Mail, KeyRound } from "lucide-react";

const links = [
  { label: "Politics", href: "/category/politics/", icon: Landmark },
  { label: "Economy", href: "/category/economy/", icon: Wallet },
  { label: "Security", href: "/category/security/", icon: ShieldCheck },
  { label: "World", href: "/category/world/", icon: Globe },
  { label: "Culture", href: "/category/culture/", icon: Palette },
  { label: "Education", href: "/category/education/", icon: GraduationCap },
  { label: "Health", href: "/category/health/", icon: HeartPulse },
  { label: "Society", href: "/category/society/", icon: Users },
];

export default function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  return (
    <div className="mobile-navigation">
      <button className="menu-button" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="mobile-site-menu" onClick={() => setOpen(v => !v)}>
        {open ? <X size={21}/> : <Menu size={21}/>}
      </button>
      {open && <div className="mobile-menu-backdrop" onClick={close} />}
      <nav id="mobile-site-menu" className={open ? "mobile-menu is-open" : "mobile-menu"} aria-label="Mobile navigation" aria-hidden={!open}>
        <div className="mobile-menu-heading"><strong>Explore MCN</strong><button type="button" aria-label="Close menu" onClick={close}><X size={19}/></button></div>
        <Link href="/latest/" onClick={close}><span><Newspaper size={17}/> Latest stories</span><ArrowRight size={16}/></Link>
        <Link href="/source-desk/" onClick={close}><span><Newspaper size={17}/> Explore News</span><ArrowRight size={16}/></Link>
        {links.map(({label,href,icon:Icon}) => <Link key={href} href={href} onClick={close}><span><Icon size={17}/>{label}</span><ArrowRight size={16}/></Link>)}
        <Link href="/categories/" onClick={close}><span><Newspaper size={17}/> All categories</span><ArrowRight size={16}/></Link>
        <Link href="/search/" onClick={close}><span><Search size={17}/> Search</span><ArrowRight size={16}/></Link>
        <Link href="/about/" onClick={close}><span><Info size={17}/> About MCN</span><ArrowRight size={16}/></Link>
        <Link href="/contact/" onClick={close}><span><Mail size={17}/> Contact newsroom</span><ArrowRight size={16}/></Link>
        <Link href="/access/activate/" onClick={close}><span><KeyRound size={17}/> Activate advanced access</span><ArrowRight size={16}/></Link>
        <Link href="/newsroom/sign-in/" onClick={close}><span><ShieldCheck size={17}/> Newsroom sign in</span><ArrowRight size={16}/></Link>
      </nav>
    </div>
  );
}
