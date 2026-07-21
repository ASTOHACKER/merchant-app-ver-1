import { Prompt } from "next/font/google";
import "./globals.css";

const promptFont = Prompt({
  subsets: ["latin", "thai"],
  weight: ["300", "400", "600", "700", "800"],
  variable: "--font-main",
});

export const metadata = {
  title: "Fantasy Merchant RPG - V5 Masterpiece",
  description: "The ultimate medieval trading game",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th">
      <body className={`${promptFont.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
