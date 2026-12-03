import "./globals.css";
import { ThemeProvider } from "../src/presentation/components/theme-provider";

export const metadata = {
  title: "Doug — your personal records, together",
  description: "A calmer, more private home for the documents that matter.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" data-palette="burgundy" data-mode="system" suppressHydrationWarning>
      <body><ThemeProvider>{children}</ThemeProvider></body>
    </html>
  );
}
