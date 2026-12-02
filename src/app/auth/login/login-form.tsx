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
import LoginNetwork, {
  LoginNetworkCompact,
} from '@/components/login/login-network';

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
    <div className="grid min-h-[100svh] w-full grid-cols-1 lg:grid-cols-[54fr_46fr]">
      {/* ── Trái (54%): thương hiệu + mạng lưới ─────────────────────────── */}
      <section
        className="relative flex flex-col overflow-hidden bg-[#164b35] px-6 pb-6 pt-8 text-white lg:px-12 lg:pb-8 lg:pt-10"
        style={{
          backgroundImage:
            'radial-gradient(circle at 68% 74%, #236749 0, transparent 36%), linear-gradient(145deg, #1c5b3d 0%, #12452f 100%)',
        }}
      >
        {/* Vòng trang trí: thuần CSS, không tốn thêm request */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-28 -top-36 h-[420px] w-[420px] rounded-full ring-1 ring-[#d0efcc]/10 [box-shadow:0_0_0_120px_rgba(215,244,207,.035)]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-40 -right-32 h-[480px] w-[480px] rounded-full ring-1 ring-[#d0efcc]/10 [box-shadow:0_0_0_100px_rgba(215,244,207,.025)]"
        />

        <div className="relative z-10">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-[13px] border border-white/20 bg-[#f4cb91] text-[#174a32]">
              <svg
                viewBox="0 0 30 30"
                fill="none"
                className="h-7 w-7"
                aria-hidden
              >
                <path
                  d="M4 20h22M6 20c.5-6.5 3.8-10 9-10s8.5 3.5 9 10M15 10V7M11 6h8M6 24h18"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            <span className="text-[17px] font-extrabold leading-none tracking-tight">
              Mr. Bình Nguyễn
              <small className="mt-1.5 block text-[10px] font-bold tracking-[0.17em] text-[#bdd7c2]">
                RESTAURANT OS
              </small>
            </span>
          </div>

          <div className="mt-9 max-w-[680px] lg:mt-12">
            <div className="flex items-center gap-2.5 text-[11px] font-extrabold tracking-[0.18em] text-[#f5c88c]">
              <span className="h-[7px] w-[7px] rounded-full bg-[#f4ae69] shadow-[0_0_0_5px_rgba(244,174,105,.13)]" />
              <T>VẬN HÀNH KẾT NỐI</T>
            </div>
            <h1 className="mt-4 text-[clamp(2rem,3.4vw,3.9rem)] font-extrabold leading-[1.07] tracking-[-0.05em]">
              <T>Mọi vận hành.</T>{' '}
              <span className="text-[#f3c382]">
                <T>Một trung tâm.</T>
              </span>
            </h1>
            <p className="mt-4 max-w-[615px] text-sm leading-relaxed text-[#d5e5d5] lg:text-base">
              <T>Dữ liệu từ bàn ăn đến sổ sách cùng chảy về một nơi.</T>
            </p>
          </div>
        </div>

        {/*
          Desktop/tablet: mạng lưới 3D. `mt-auto` đẩy minh hoạ xuống đáy cột: không có nó thì khung
          760px cao để lại một khoảng trống lớn dưới mạng lưới, và mắt đọc ra là bố cục bị lỗi.
          Cột phải có `justify-between` tương tự để hai bên cân nhau.
        */}
        <div className="relative z-10 mt-auto hidden md:block">
          <LoginNetwork />
        </div>
        <div className="relative z-10 md:hidden">
          <LoginNetworkCompact />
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
                    <FormControl>
                      <FieldShell
                        icon={<UserRound className="h-[19px] w-[19px]" />}
                      >
                        <Input
                          {...field}
                          autoComplete="username"
                          placeholder={t('Nhập tên đăng nhập')}
                          className="h-full flex-1 border-0 bg-transparent px-3 text-[15px] text-[#193b2b] shadow-none placeholder:text-[#9aa99e] focus-visible:ring-0"
                        />
                      </FieldShell>
                    </FormControl>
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
                    <FormControl>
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
                        <Input
                          {...field}
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder={t('Nhập mật khẩu')}
                          className="h-full flex-1 border-0 bg-transparent px-3 text-[15px] text-[#193b2b] shadow-none placeholder:text-[#9aa99e] focus-visible:ring-0"
                        />
                      </FieldShell>
                    </FormControl>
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
        </div>

        <p className="text-center text-xs text-[#9aab9d]">
          © 2026 Mr. Bình Nguyễn
        </p>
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
