import type { Metadata } from 'next';
import './style.css';

export const metadata: Metadata = {
  title: 'Việt Dũng & Minh Anh — Thiệp cưới',
  description: 'Trân trọng mời bạn đến chung vui cùng Việt Dũng và Minh Anh.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="vi"><body>{children}</body></html>;
}
