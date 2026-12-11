'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import NavItems from '@/app/(public)/nav-items';
import { isEditorialRoute } from '@/app/(public)/_home/editorial-routes';
import { ModeToggle } from '@/components/ToggleTheme';
import { LocaleSwitcher } from '@/components/locale-switcher';
import GuestMessageDialog from '@/components/guest-message-dialog';

/**
 * Header của khu công khai — dùng chung cho mọi trang công khai.
 *
 * Đây KHÔNG phải header của bản bàn giao (bản giao có `site-header` riêng nằm
 * trong trang chủ, xem `_home/home.css`). Header này giữ phần điều hướng, đổi
 * ngôn ngữ và đổi theme của app.
 *
 * Tên thương hiệu lấy từ sản phẩm: **Qrder**. Bản giao ghi "Big boy" — tên của
 * site mẫu, không phải app này; footer từng ghi "BNguyen's Restaurant", cũng đã
 * đổi theo.
 *
 * `sticky` + nền đục (không phải `fixed` + trong suốt): bản giao đặt header trong
 * luồng tài liệu với nền trắng, nên hero bắt đầu ngay dưới header. Bản cũ cho hero
 * trượt lên dưới header trong suốt; đổi theo bản giao đồng thời bỏ được đoạn theo
 * dõi scroll chỉ để tô nền.
 */
export default function PublicHeader() {
  const pathname = usePathname();
  const isGuestRoute = pathname?.includes('/guest/');

  // Editorial pages own their chrome (see editorial-routes.ts); rendering this
  // header too would stack two headers on the same page.
  if (isEditorialRoute(pathname)) return null;

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 border-b border-border bg-background px-4 md:px-6">
      <Link
        href="/"
        aria-label="Qrder, về trang chủ"
        className="flex shrink-0 items-center gap-2 text-lg font-semibold"
      >
        <span className="qrder-mark" aria-hidden="true">
          Q
        </span>
        <span className="qrder-wordmark">Qrder</span>
      </Link>
      <nav className="hidden flex-col gap-6 text-lg font-medium md:flex md:flex-row md:items-center md:gap-5 md:text-sm lg:gap-6">
        <NavItems className="text-muted-foreground transition-colors hover:text-foreground" />
      </nav>
      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline" size="icon" className="shrink-0 md:hidden">
            <Menu className="h-5 w-5" />
            <span className="sr-only">Mở menu</span>
          </Button>
        </SheetTrigger>
        <SheetContent side="left">
          <nav className="grid gap-6 text-lg font-medium">
            <Link
              href="/"
              aria-label="Qrder, về trang chủ"
              className="flex items-center gap-2 text-lg font-semibold"
            >
              <span className="qrder-mark" aria-hidden="true">
                Q
              </span>
              <span className="qrder-wordmark">Qrder</span>
            </Link>
            <NavItems className="text-muted-foreground transition-colors hover:text-foreground" />
          </nav>
        </SheetContent>
      </Sheet>
      <div className="ml-auto flex items-center gap-2">
        {isGuestRoute && <GuestMessageDialog />}
        <LocaleSwitcher />
        <ModeToggle />
      </div>
    </header>
  );
}
