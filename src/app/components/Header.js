'use client';

import Link from 'next/link';
import Image from 'next/image';
import { usePathname } from 'next/navigation';
import { Store, ShieldAlert } from 'lucide-react';

export default function Header() {
  const pathname = usePathname();

  return (
    <header className="header-nav">
      <div className="header-container">
        <Link href="/" className="brand">
          <Image 
            src="/logo.png" 
            alt="Aura Recycle Logo" 
            width={44} 
            height={44} 
            style={{ borderRadius: '50%', objectFit: 'cover' }}
          />
          <div>
            <h1 className="brand-title">ออร่า รีไซเคิล</h1>
            <span className="brand-subtitle">ระบบรับซื้อและจัดการของเก่ารักษ์โลก</span>
          </div>
        </Link>
        <nav className="nav-links">
          <Link 
            href="/" 
            className={`nav-link ${pathname === '/' ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <Store size={18} />
            <span>ขายหน้าร้าน (POS)</span>
          </Link>
          <Link 
            href="/admin" 
            className={`nav-link ${pathname.startsWith('/admin') ? 'active' : ''}`}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}
          >
            <ShieldAlert size={18} />
            <span>ระบบแอดมิน</span>
          </Link>
        </nav>
      </div>
    </header>
  );
}
