import "./globals.css";

export const metadata = {
  title: "OAuthPath — OAuth Readiness & Setup Guides for AI Agent Builders",
  description:
    "Know setup difficulty, approval wait times, hidden traps, and Agent vs. Human handoffs before registering a provider OAuth app.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="antialiased min-h-screen">{children}</body>
    </html>
  );
}
