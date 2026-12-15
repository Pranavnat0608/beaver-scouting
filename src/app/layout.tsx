import "../styles/globals.css";
import { AuthProvider } from "../lib/AuthContext";

export const metadata = {
  title: "Beaver Scouting",
  description: "FTC match & pit scouting for the BeaverBots",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="bg-black text-white antialiased selection:bg-zinc-800 selection:text-white">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
