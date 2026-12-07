'use client';

import { useEffect, useState } from 'react';
import DropdownAvatar from '@/app/manage/dropdown-avatar';
import MobileNavLinks from '@/app/manage/mobile-nav-links';
import NavLinks from '@/app/manage/nav-links';
import { ModeToggle } from '@/components/ToggleTheme';
import AdminConversationDialog from '@/components/admin-conversation-dialog';
import AssistantBubble from '@/components/assistant-bubble';
import { QuickReminderDialog } from '@/components/reminderDialog';
import { LocaleSwitcher } from '@/components/locale-switcher';
import { ActiveBranchBadge } from '@/components/active-branch-badge';
import { cn } from '@/lib/utils';

const NAV_STORAGE_KEY = 'manage-nav-open';

/**
 * Khung khu /manage: navbar dọc + header + nội dung.
 *
 * Ở đây chứ không ở layout.tsx vì layout là server component, mà trạng thái thu/mở navbar
 * phải do React giữ: navbar rộng ra thì `#app-content` phải đẩy padding sang, và cách cũ
 * (`#app-nav:hover ~ #app-content` trong globals.css) chỉ bù được khi rê chuột — còn chữ
 * thì vẫn ẩn, phải rê chuột mới đọc được tên mục.
 *
 * Mặc định MỞ để đọc được tên mục; ai cần rộng chỗ thì bấm nút thu lại, lựa chọn được nhớ.
 */
export default function ManageShell({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const [navOpen, setNavOpen] = useState(true);

  // Đọc sau khi mount: server không có localStorage. Mặc định mở nên chỉ người đã thu mới thấy nhảy.
  useEffect(() => {
    if (window.localStorage.getItem(NAV_STORAGE_KEY) === '0') setNavOpen(false);
  }, []);

  const toggleNav = () => {
    const next = !navOpen;
    setNavOpen(next);
    window.localStorage.setItem(NAV_STORAGE_KEY, next ? '1' : '0');
  };

  return (
    <div className="flex min-h-screen w-full flex-col bg-muted/40">
      <NavLinks open={navOpen} onToggle={toggleNav} />
      <div
        id="app-content"
        className={cn(
          'flex flex-col transition-[padding] duration-300 ease-out sm:gap-4 sm:py-4',
          navOpen ? 'sm:pl-64' : 'sm:pl-14',
        )}
      >
        <header className="sticky top-0 z-30 flex h-14 items-center gap-4 border-b bg-background px-4 sm:static sm:h-auto sm:border-0 sm:bg-transparent sm:px-6">
          <MobileNavLinks />

          {/* BÊN TRÁI: chi nhánh đang làm việc — khối riêng, to hơn cụm icon bên phải */}
          <ActiveBranchBadge className="hidden sm:inline-flex" />

          {/* BÊN PHẢI: cụm tiện ích, mọi nút cùng một cỡ (h-9 w-9) và cùng kiểu ghost */}
          <div className="ml-auto flex items-center gap-1">
            <QuickReminderDialog triggerVariant="icon" />
            <AdminConversationDialog />
            <LocaleSwitcher />
            <ModeToggle />
            <span className="mx-1 h-6 w-px bg-border" aria-hidden />
            <DropdownAvatar />
          </div>
        </header>
        {children}
      </div>

      {/*
        Bong bóng trợ lý nằm NGOÀI `#app-content` để `position: fixed` bám viewport thay vì bị
        ảnh hưởng bởi padding của khung nội dung. Component tự ẩn nếu tài khoản không có quyền
        `POST /assistant/messages`.
      */}
      <AssistantBubble />
    </div>
  );
}
