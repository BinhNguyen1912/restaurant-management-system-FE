/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import menuItems, { groupMenu, visibleMenu } from '@/app/manage/menuItems';
import { useMeProfile } from '@/app/queries/useAccount';
import { useAppStore } from '@/components/app-provider';
import { cn } from '@/lib/utils';
import {
  Package2,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
} from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useI18n } from '@/i18n/locale-provider';

/**
 * Navbar dọc: **mặc định mở** (w-64) để đọc được tên mục; nút ở đáy thu lại còn icon (w-14)
 * cho màn hình cần rộng chỗ, lựa chọn do ManageShell nhớ.
 *
 * Trước đây navbar luôn thu và chữ chỉ hiện khi rê chuột (`group-hover/nav`), nên nhìn vào
 * chỉ thấy icon. Mục gom theo nhóm (`menuGroups`), tiêu đề nhóm chỉ hiện khi navbar mở —
 * thu lại thì thay bằng một vạch ngăn.
 */
export default function NavLinks({
  open,
  onToggle,
}: {
  open: boolean;
  onToggle: () => void;
}) {
  const { t } = useI18n();
  const pathname = usePathname();
  const role = useAppStore((state) => state.role);
  // Menu sinh theo QUYỀN của vai trò (role tự tạo cũng có menu đúng, không cần khai báo tên role)
  const { data: profile } = useMeProfile();
  const permissions = (
    profile?.payload as {
      role?: { permissions?: { module: string; method: string }[] };
    }
  )?.role?.permissions;
  const groups = groupMenu(visibleMenu(permissions, role));

  const labelClass = cn(
    'overflow-hidden whitespace-nowrap text-sm transition-opacity duration-200',
    open ? 'opacity-100' : 'opacity-0',
  );

  const renderItem = (Item: (typeof menuItems)[number]) => {
    // "/manage/orders/123" vẫn phải sáng mục "Đơn hàng"
    const isActive =
      pathname === Item.href || pathname.startsWith(`${Item.href}/`);
    return (
      <Link
        key={Item.href}
        href={Item.href}
        title={t(Item.title)}
        className={cn(
          'flex h-9 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-accent hover:text-accent-foreground',
          isActive
            ? 'bg-accent text-accent-foreground'
            : 'text-muted-foreground',
        )}
      >
        <Item.Icon className="h-5 w-5 shrink-0" />
        <span className={labelClass} aria-hidden={!open}>
          {t(Item.title)}
        </span>
      </Link>
    );
  };

  return (
    <aside
      id="app-nav"
      className={cn(
        'fixed inset-y-0 left-0 z-40 hidden flex-col overflow-hidden border-r bg-background transition-[width,box-shadow] duration-300 ease-out sm:flex',
        open ? 'w-64 shadow-xl' : 'w-14',
      )}
    >
      <div className="flex h-14 items-center gap-3 px-3">
        <Link
          href="/"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground"
        >
          <Package2 className="h-4 w-4" />
          <span className="sr-only">B&apos;Restaurant</span>
        </Link>
        <span
          className={cn('text-sm font-semibold', labelClass)}
          aria-hidden={!open}
        >
          B&apos;Restaurant
        </span>
      </div>

      <nav className="no-scrollbar flex flex-1 flex-col gap-1 overflow-y-auto overflow-x-hidden px-2 pb-4">
        {groups.map((group) => {
          const items = group.items;
          if (!items.length) return null; // role không xem được mục nào trong nhóm
          return (
            <div key={group.label} className="flex flex-col gap-1">
              {/* Mở: tiêu đề nhóm. Thu lại: 1 vạch ngăn. Chỉ đổi hiển thị, không đổi layout. */}
              <div className="px-2 pb-1 pt-3">
                <span
                  className={cn(
                    'whitespace-nowrap text-[11px] font-semibold uppercase tracking-wide text-muted-foreground',
                    open ? 'block' : 'hidden',
                  )}
                  aria-hidden={!open}
                >
                  {t(group.label)}
                </span>
                <span
                  className={cn(
                    'h-px w-8 bg-border',
                    open ? 'hidden' : 'block',
                  )}
                  aria-hidden
                />
              </div>
              {items.map(renderItem)}
            </div>
          );
        })}
      </nav>

      <div className="border-t p-2">
        <Link
          href="/manage/setting"
          title={t('Cài đặt')}
          className={cn(
            'flex h-9 items-center gap-3 rounded-lg px-2 transition-colors hover:bg-accent hover:text-accent-foreground',
            pathname.startsWith('/manage/setting')
              ? 'bg-accent text-accent-foreground'
              : 'text-muted-foreground',
          )}
        >
          <Settings className="h-5 w-5 shrink-0" />
          <span className={labelClass} aria-hidden={!open}>
            {t('Cài đặt')}
          </span>
        </Link>

        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls="app-nav"
          title={open ? t('Thu gọn menu') : t('Mở rộng menu')}
          className="flex h-9 w-full items-center gap-3 rounded-lg px-2 text-muted-foreground transition-colors hover:bg-accent hover:text-accent-foreground"
        >
          {open ? (
            <PanelLeftClose className="h-5 w-5 shrink-0" />
          ) : (
            <PanelLeftOpen className="h-5 w-5 shrink-0" />
          )}
          <span className={labelClass} aria-hidden={!open}>
            {t('Thu gọn menu')}
          </span>
        </button>
      </div>
    </aside>
  );
}
