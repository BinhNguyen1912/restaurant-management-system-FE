'use client';

import { usePathname } from 'next/navigation';

/**
 * Khung \<main\> của khu công khai.
 *
 * Trang chủ là một trang full-bleed: hero và các dải màu phải chạm mép màn hình,
 * nên không được bọc trong đệm của layout. Các trang còn lại (giới thiệu, chính
 * sách, điều khoản, bảo tàng...) vẫn cần đệm + khoảng cách như trước.
 *
 * Vì sao phải là client component: layout phía server không đọc được pathname.
 */
export default function PublicMain({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const fullBleed = pathname === '/';

  return (
    <main
      className={
        fullBleed
          ? 'flex flex-1 flex-col'
          : 'flex flex-1 flex-col gap-4 md:gap-8 md:p-8'
      }
    >
      {children}
    </main>
  );
}
