import { Prompt } from "next/font/google";
import "./globals.css";
import Header from "./components/Header";

const promptFont = Prompt({
  weight: ["300", "400", "500", "600", "700"],
  subsets: ["thai", "latin"],
  display: "swap",
});

export const metadata = {
  title: "ออร่า รีไซเคิล | ระบบ POS ร้านซื้อขายของเก่า",
  description: "ระบบขายหน้าร้านและจัดการขยะรีไซเคิล ของเก่า ธีมรักษ์โลก",
};

export default function RootLayout({ children }) {
  return (
    <html lang="th" className={promptFont.className}>
      <head>
        <link rel="icon" href="/logo.png" />
      </head>
      <body>
        <Header />
        <main style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
          {children}
        </main>
      </body>
    </html>
  );
}
