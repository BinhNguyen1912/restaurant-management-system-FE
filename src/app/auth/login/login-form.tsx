'use client';
import { useForm } from 'react-hook-form';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  loginBodySchema,
  LoginBodyType,
} from '@/app/ValidationSchemas/auth.schema';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLoginMutation } from '@/app/queries/useAuth';
import {
  generateSocketIo,
  handleErrorApi,
  setAccessTokenFormLocalStorage,
  setRefreshTokenFormLocalStorage,
} from '@/lib/utils';
import { useRouter, useSearchParams } from 'next/navigation';
import { toast } from 'react-toastify';
import { Suspense, useEffect, useState } from 'react';
import { useAppStore } from '@/components/app-provider';
import { Eye, EyeOff, LockKeyhole, UserRound } from 'lucide-react';
import { RoleType } from '@/types/jwt.types';
import { Role } from '@/app/constants/type';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';
import styles from '@/components/login/login-visual.module.css';
import { RestaurantEcosystem } from '@/components/login/ecosystem/restaurant-ecosystem';
import { ECOSYSTEM_MODULES } from '@/components/login/ecosystem/ecosystem-config';

/**
 * Bốn nghiệp vụ đại diện cho bản mobile.
 *
 * Vì sao không phải cả 8: trên 390px, một hệ sinh thái 8 hình + đường nối sẽ đẩy form xuống dưới màn
 * hình đầu — spec nói rõ form là ưu tiên trên mobile. Một dải chữ gọn đủ nói "đây là hệ all-in-one"
 * mà không bắt người dùng cuộn qua phần giới thiệu.
 */
/** Bốn nghiệp vụ đại diện hiện trên mobile, cùng bộ asset với desktop. */
const MOBILE_MODULE_KEYS = ['ordering', 'reservation', 'payment', 'analytics'] as const;

/**
 * Ô nhập có icon bên trái và (với mật khẩu) nút hiện/ẩn bên phải.
 *
 * Tách khỏi `Input` của shadcn vì cần chỗ cho icon và trạng thái focus riêng: viền + quầng sáng khi
 * focus phải rõ để dùng được bằng bàn phím, mà `focus-visible` mặc định của trình duyệt bị CSS của
 * shadcn nuốt mất.
 */
function FieldShell({
  children,
  icon,
  trailing,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  trailing?: React.ReactNode;
}) {
  return (
    <div className="flex h-14 items-center rounded-xl border border-[#d9e0d7] bg-white transition-[border-color,box-shadow] focus-within:border-[#468a5b] focus-within:shadow-[0_0_0_4px_rgba(70,138,91,.14)]">
      <span
        className="ml-4 flex shrink-0 items-center text-[#829887]"
        aria-hidden
      >
        {icon}
      </span>
      {children}
      {trailing}
    </div>
  );
}

/**
 * Dải icon cho mobile.
 *
 * Vì sao không dùng cả hệ sinh thái: trên 390px, khung 900×620 co lại còn ~230px cao, hình và nhãn
 * chồng nhau và đẩy form xuống dưới màn hình đầu. Một hàng icon cùng bộ asset giữ đúng nhận diện mà
 * không cướp chỗ của form.
 */
function MobileEcosystemStrip() {
  const modules = ECOSYSTEM_MODULES.filter((module) =>
    (MOBILE_MODULE_KEYS as readonly string[]).includes(module.key),
  );
  return (
    <div className="flex items-start justify-center gap-3.5 py-1">
      {modules.map(({ key, Icon, label }) => (
        <div key={key} className="flex flex-col items-center" aria-hidden>
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-[#9FD0AE]/25 bg-[#123f2e]/90 text-[#EAF3EC] shadow-md">
            <Icon className="h-[18px] w-[18px] stroke-[1.85]" />
          </div>
          <span className="mt-1.5 text-center text-[10px] font-medium text-[#CBE0D2]">{label}</span>
        </div>
      ))}
    </div>
  );
}

function Login() {
  const { t } = useI18n();
  const loginMutation = useLoginMutation();
  const searchParams = useSearchParams();
  const clearTokens = searchParams.get('clearTokens');
  const setRole = useAppStore((state) => state.setRole);
  const setSocket = useAppStore((state) => state.setSocket);
  const route = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const loginform = useForm<LoginBodyType>({
    resolver: zodResolver(loginBodySchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  useEffect(() => {
    if (clearTokens) {
      setRole(undefined);
    }
  }, [clearTokens, setRole]);

  async function onSubmit(values: LoginBodyType) {
    if (loginMutation.isPending) return;
    try {
      const resuft = await loginMutation.mutateAsync(values);

      toast.success(t('Đăng nhập thành công'));

      setAccessTokenFormLocalStorage(resuft?.payload?.accessToken!);
      setRefreshTokenFormLocalStorage(resuft?.payload?.refreshToken!);

      setRole(resuft?.payload?.user.roleName as RoleType);
      setSocket(generateSocketIo(resuft?.payload?.accessToken!));
      route.push(
        resuft?.payload?.user.roleName === Role.STAFF
          ? '/manage/cash-shifts'
          : '/manage/dashboard',
      );
    } catch (error) {
      handleErrorApi({
        error,
        setError: loginform.setError,
      });
    }
  }

  return (
    <div className="grid min-h-[100svh] w-full grid-cols-1 font-primary lg:grid-cols-[54fr_46fr]">
      {/* ── Trái (54%): khối trung tâm + lưới đồ thị chức năng ───────────── */}
      <section
        className="login-brand-panel relative flex flex-col justify-center overflow-hidden px-6 py-6 text-[#F8F8F4] lg:px-10 lg:py-8"
      >
        <div aria-hidden className="login-brand-grid pointer-events-none absolute inset-0" />
        <div aria-hidden className="login-brand-grain pointer-events-none absolute inset-0" />
        <div aria-hidden className="login-brand-vignette pointer-events-none absolute inset-0" />

        <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">
          <div className="hidden w-full items-center justify-center md:flex">
            <RestaurantEcosystem className="eco-enter-soft" />
          </div>

          {/* Mobile: giữ thanh icon gọn để ưu tiên form đăng nhập */}
          <div className="w-full md:hidden">
            <MobileEcosystemStrip />
          </div>
        </div>
      </section>

      {/* ── Phải (46%): form ────────────────────────────────────────────── */}
      <section className="flex flex-col bg-[#fcf8f0] px-6 pb-6 pt-7 lg:px-14 lg:pt-9">
        <div className="flex justify-end">
          <span className="flex items-center gap-2 text-xs font-bold text-[#637568]">
            <svg
              viewBox="0 0 30 20"
              className="h-4 w-6 rounded-[2px]"
              aria-hidden
            >
              <path fill="#DA251D" d="M0 0h30v20H0z" />
              <path
                fill="#FF0"
                d="m15 3 1.76 5.42h5.69l-4.6 3.35 1.76 5.42L15 13.84l-4.61 3.35 1.76-5.42-4.6-3.35h5.69z"
              />
            </svg>
            <T>Tiếng Việt</T>
          </span>
        </div>

        <div className="mx-auto w-full max-w-[440px] flex-1 py-8 sm:py-10">
          <p className="text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#528361]">
            <T>Cổng quản trị nhà hàng</T>
          </p>
          <h2 className="mt-3 text-[clamp(2rem,3vw,2.9rem)] font-extrabold leading-[1.12] tracking-[-0.05em] text-[#143b29]">
            <T>Chào mừng trở lại</T>
          </h2>
          <p className="mb-9 mt-2 text-[15px] leading-relaxed text-[#718073]">
            <T>Đăng nhập để tiếp tục công việc của bạn.</T>
          </p>

          <Form {...loginform}>
            <form
              onSubmit={loginform.handleSubmit(onSubmit, () => {
                toast.error(t('Đăng nhập thất bại'));
              })}
              className="space-y-5"
              noValidate
            >
              <FormField
                control={loginform.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-sm font-bold text-[#264a34]">
                      <T>Tên đăng nhập</T>
                    </FormLabel>
                    <FieldShell
                      icon={<UserRound className="h-[19px] w-[19px]" />}
                    >
                      <FormControl>
                        <Input
                          {...field}
                          autoComplete="username"
                          placeholder={t('Nhập tên đăng nhập')}
                          className={`${styles.field} h-full flex-1 border-0 bg-white px-3 text-[15px] text-[#193b2b] shadow-none placeholder:text-[#9aa99e] focus-visible:ring-0 focus-visible:ring-offset-0`}
                        />
                      </FormControl>
                    </FieldShell>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={loginform.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="space-y-2">
                    <FormLabel className="text-sm font-bold text-[#264a34]">
                      <T>Mật khẩu</T>
                    </FormLabel>
                    <FieldShell
                      icon={<LockKeyhole className="h-[19px] w-[19px]" />}
                      trailing={
                        <button
                          type="button"
                          onClick={() =>
                            setShowPassword((previous) => !previous)
                          }
                          aria-label={t(
                            showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu',
                          )}
                          aria-pressed={showPassword}
                          className="mr-2 flex shrink-0 items-center rounded-lg p-2.5 text-[#447957] transition-colors hover:bg-[#eef5ee] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2a05d]"
                        >
                          {showPassword ? (
                            <EyeOff className="h-[18px] w-[18px]" />
                          ) : (
                            <Eye className="h-[18px] w-[18px]" />
                          )}
                        </button>
                      }
                    >
                      <FormControl>
                        <Input
                          {...field}
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder={t('Nhập mật khẩu')}
                          className={`${styles.field} h-full flex-1 border-0 bg-white px-3 text-[15px] text-[#193b2b] shadow-none placeholder:text-[#9aa99e] focus-visible:ring-0 focus-visible:ring-offset-0`}
                        />
                      </FormControl>
                    </FieldShell>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                {/*
                  Dự án CHƯA có luồng đặt lại mật khẩu tự phục vụ (không có route quên mật khẩu ở
                  BE), nên link này báo đúng việc phải làm thay vì mở một trang không tồn tại.
                */}
                <button
                  type="button"
                  onClick={() =>
                    toast.info(
                      t('Vui lòng liên hệ quản trị viên để đặt lại mật khẩu'),
                    )
                  }
                  className="rounded text-[13px] font-extrabold text-[#28754a] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2a05d]"
                >
                  <T>Quên mật khẩu?</T>
                </button>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="h-14 w-full rounded-xl bg-[#1d7547] text-[15px] font-extrabold text-white shadow-[0_10px_24px_rgba(29,117,71,.2)] transition-[background,transform,box-shadow] hover:bg-[#17623b] hover:shadow-[0_14px_26px_rgba(29,117,71,.26)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e2a05d] active:translate-y-0 motion-safe:hover:-translate-y-0.5"
              >
                {loginMutation.isPending
                  ? t('Đang đăng nhập...')
                  : t('Đăng nhập')}
              </Button>
            </form>
          </Form>

          <aside className="mt-6 rounded-xl border border-[#d9e0d7] bg-white p-4 text-sm text-[#264a34]" aria-label="Tài khoản demo">
            <p className="font-bold">Tài khoản demo</p>
            <p className="mt-2">Email: <span className="select-all">admin@order.com</span></p>
            <p>Mật khẩu: <span className="select-all">123456</span></p>
            <p className="mt-2 text-xs leading-relaxed text-[#637568]">Tài khoản công khai để trải nghiệm. Không nhập dữ liệu nhạy cảm.</p>
          </aside>
        </div>
      </section>
    </div>
  );
}
export default function LoginForm() {
  return (
    <Suspense fallback={<div className="min-h-[100svh]" />}>
      <Login />
    </Suspense>
  );
}
