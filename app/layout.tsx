import "./globals.css";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "UAE E-Invoicing Readiness Checker | Fifth System",
  description:
    "Check how ready your business is for the UAE e-invoicing mandate in five minutes. Get your readiness score and top gaps before the July 2027 SME deadline.",
};

function Logo() {
  return (
    <svg viewBox="0 0 64 64" width="28" height="28" aria-hidden="true">
      <polygon points="32,10 53,25 45,50 19,50 11,25" fill="none" stroke="#0B1220" strokeWidth="4" strokeLinejoin="round" />
      <circle cx="32" cy="10" r="7" fill="#14B88F" />
    </svg>
  );
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&family=Space+Grotesk:wght@500;600;700&display=swap"
        />
      </head>
      <body>
        <div className="wrap">
          <nav className="nav noprint">
            <Link className="brand" href="https://fifthsystem.com">
              <Logo /> Fifth System
            </Link>
            <small>Readiness checker</small>
          </nav>
          {children}
          <p className="fine">
            This checker gives general readiness guidance based on your answers. It is not tax or legal advice.
            Fifth System is a trading name of Studio Omale Ltd, registered in England and Wales, company number 17600343.
          </p>
        </div>
      </body>
    </html>
  );
}
