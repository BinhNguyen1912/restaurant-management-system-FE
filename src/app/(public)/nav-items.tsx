/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { cn, handleErrorApi } from '@/lib/utils';
import { RoleType } from '@/types/jwt.types';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Role } from '@/app/constants/type';
import { useLogoutMutation } from '@/app/queries/useAuth';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/components/app-provider';
import Link from 'next/link';
import { toast } from 'react-toastify';
import { useEffect, useState } from 'react';
import { useI18n } from '@/i18n/locale-provider';

const menuItems: {
  title: string;
  href: string;
  role?: RoleType[];
  hideWhenLogin?: boolean;
}[] = [
  {
    title: 'Trang chủ',
    href: '/',
  },

  /*
   * Mục "Bảo tàng ẩm thực" TẠM ẨN khỏi thanh điều hướng theo yêu cầu của chủ quán.
   *
   * Cố ý chỉ comment mục menu, KHÔNG xoá route: `/museum` và `/museum/[slug]` vẫn
   * render, vẫn qua cổng nội dung + test trình duyệt. Bật lại = bỏ comment khối này.
   * Lưu ý: ai biết URL vẫn vào được trực tiếp; muốn chặn hẳn thì phải chặn ở route.
   */
  // {
  //   // Bảo tàng là trang công khai, không cần đăng nhập — khác /guest/menu.
  //   title: 'Bảo tàng ẩm thực',
  //   href: '/museum',
  // },
  {
    title: 'Thực đơn',
    href: '/guest/menu',
    role: [Role.GUEST],
  },
  {
    title: 'Đơn hàng',
    href: '/guest/orders',
    role: [Role.GUEST],
  },
  {
    title: 'Đăng nhập',
    href: '/auth/login',
    hideWhenLogin: true,
  },
  {
    title: 'Quản lý',
    href: '/manage/dashboard',
    role: [Role.ADMIN, Role.STAFF],
  },
  {
    title: 'Chính sách bảo mật',
    href: '/privacy-policy',
  },
  {
    title: 'Điều khoản dịch vụ',
    href: '/term-of-service',
  },
  {
    title: 'Giới thiệu',
    href: '/about',
  },
];

// Server: Món ăn, Đăng nhập. Do server không biết trạng thái đăng nhập của user
// CLient: Đầu tiên client sẽ hiển thị là Món ăn, Đăng nhập.
// Nhưng ngay sau đó thì client render ra là Món ăn, Đơn hàng, Quản lý do đã check được trạng thái đăng nhập

export default function NavItems({ className }: { className?: string }) {
  const { t } = useI18n();
  const setRole = useAppStore((state) => state.setRole);
  const role = useAppStore((state) => state.role);
  const [isMounted, setIsMounted] = useState(false);
  // const disconnectSocket = useAppStore((state) => state.disconnectSocket);
  const logoutMutation = useLogoutMutation();
  const router = useRouter();

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const logout = async () => {
    if (logoutMutation.isPending) return;
    try {
      await logoutMutation.mutateAsync();
      setRole(undefined);
      // disconnectSocket();
      toast.success(t("Đằng xuất thành công"));
      router.push('/');
    } catch (error: any) {
      handleErrorApi({
        error,
      });
    }
  };

  // Prevent hydration mismatch by not rendering role-dependent content until mounted
  if (!isMounted) {
    return (
      <>
        {menuItems.map((item) => {
          // Only show items that don't depend on role during SSR
          const canShowSSR = item.role === undefined && !item.hideWhenLogin;
          if (canShowSSR) {
            return (
              <Link href={item.href} key={item.href} className={className}>
                {t(item.title)}
              </Link>
            );
          }
          return null;
        })}
      </>
    );
  }

  return (
    <>
      {menuItems.map((item) => {
        // Trường hợp đăng nhập thì chỉ hiển thị menu đăng nhập
        const isAuth = item.role && role && item.role.includes(role);

        // Trường hợp menu item có thể hiển thị dù cho đã đăng nhập hay chưa
        const canShow =
          (item.role === undefined && !item.hideWhenLogin) ||
          (!role && item.hideWhenLogin);
        if (isAuth || canShow) {
          return (
            <Link href={item.href} key={item.href} className={className}>
              {t(item.title)}
            </Link>
          );
        }
        return null;
      })}
      {role && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <div className={cn(className, 'cursor-pointer')}>{t('Đăng xuất')}</div>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>
                {t('Bạn có muốn đăng xuất không')}
              </AlertDialogTitle>
              <AlertDialogDescription>{''}</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>{t('Hủy')}</AlertDialogCancel>
              <AlertDialogAction onClick={logout}>OK</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </>
  );
}
