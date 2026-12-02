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
import envConfig from '@/config';
import { Eye, EyeOff } from 'lucide-react';
import { RoleType } from '@/types/jwt.types';
import { Role } from '@/app/constants/type';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';

const getOauthGoogleUrl = () => {
  const rootUrl = 'https://accounts.google.com/o/oauth2/v2/auth';
  const options = {
    redirect_uri: envConfig.NEXT_PUBLIC_GOOGLE_AUTHORIZED_REDIRECT_URI,
    client_id: envConfig.NEXT_PUBLIC_GOOGLE_CLIENT_ID,
    access_type: 'offline',
    response_type: 'code',
    prompt: 'consent',
    scope: [
      'https://www.googleapis.com/auth/userinfo.profile',
      'https://www.googleapis.com/auth/userinfo.email',
    ].join(' '),
  };
  const qs = new URLSearchParams(options);
  return `${rootUrl}?${qs.toString()}`;
};

/**
 * Panel trái của trang đăng nhập: minh hoạ "quán ăn Việt" vẽ bằng SVG nội tuyến.
 *
 * Vì sao không dùng ảnh PNG: ảnh minh hoạ này là khối lớn nhất của trang đăng nhập — đúng chỗ
 * người dùng chờ lâu nhất (mạng chậm, 3G). SVG nội tuyến nặng vài KB, không có request riêng,
 * không nhấp nháy khi tải, và không vỡ nét trên màn hình retina.
 */
function BrandArt() {
  return (
    <svg
      viewBox="0 0 520 420"
      role="img"
      aria-label="Minh hoạ bát phở và phiếu đơn hàng"
      className="mx-auto h-auto w-full max-w-[520px]"
    >
      {/* quầng sáng phía sau */}
      <ellipse cx="250" cy="300" rx="210" ry="90" fill="#2f6b3f" opacity="0.45" />

      {/* thẻ "Đơn hàng hôm nay" */}
      <g transform="rotate(-6 350 190)">
        <rect x="252" y="96" width="200" height="150" rx="16" fill="#fdf7ef" />
        <rect x="252" y="96" width="200" height="150" rx="16" fill="none" stroke="#e7d9c7" />
        <text x="272" y="126" fontSize="12" fill="#6b7280" fontFamily="inherit">
          Đơn hàng hôm nay
        </text>
        <text x="272" y="152" fontSize="24" fontWeight="700" fill="#1f2937" fontFamily="inherit">
          28
        </text>
        <text x="308" y="152" fontSize="12" fill="#6b7280" fontFamily="inherit">
          đơn
        </text>
        {/* cột biểu đồ nhỏ */}
        <rect x="392" y="132" width="7" height="20" rx="2" fill="#9bc7a6" />
        <rect x="404" y="124" width="7" height="28" rx="2" fill="#7fb98f" />
        <rect x="416" y="116" width="7" height="36" rx="2" fill="#5aa06f" />
        <rect x="428" y="126" width="7" height="26" rx="2" fill="#9bc7a6" />
        {/* 3 dòng trạng thái */}
        {[
          { y: 172, color: '#dcfce7', text: 'Đã bàn giao', icon: '✓' },
          { y: 198, color: '#ffedd5', text: 'Đang chuẩn bị', icon: '◔' },
          { y: 224, color: '#fde68a', text: 'Chờ xử lý', icon: '◷' },
        ].map((row) => (
          <g key={row.text}>
            <rect x="266" y={row.y} width="172" height="20" rx="6" fill={row.color} />
            <text x="272" y={row.y + 14} fontSize="10" fill="#4b5563" fontFamily="inherit">
              {row.icon} {row.text}
            </text>
          </g>
        ))}
      </g>

      {/* hơi nước */}
      <path d="M232 268c-10-18 6-26-2-44s6-24 2-38" stroke="#b9d8c2" strokeWidth="7" fill="none" opacity="0.75" strokeLinecap="round" />
      <path d="M262 268c-10-18 6-26-2-44s6-24 2-38" stroke="#b9d8c2" strokeWidth="7" fill="none" opacity="0.55" strokeLinecap="round" />

      {/* tô phở */}
      <ellipse cx="200" cy="330" rx="150" ry="30" fill="#f3e7d7" />
      <ellipse cx="200" cy="322" rx="140" ry="26" fill="#fdf7ef" />
      <path
        d="M60 300a140 70 0 0 0 280 0z"
        fill="#f7ecd9"
        stroke="#e7d3b8"
        strokeWidth="3"
      />
      <ellipse cx="200" cy="300" rx="140" ry="46" fill="#c8721f" />
      <ellipse cx="200" cy="298" rx="132" ry="40" fill="#e08a33" />
      {/* bánh phở, thịt, rau */}
      <ellipse cx="170" cy="292" rx="52" ry="16" fill="#f4e0b8" opacity="0.95" />
      <ellipse cx="232" cy="288" rx="46" ry="14" fill="#f4e0b8" opacity="0.9" />
      <ellipse cx="196" cy="286" rx="62" ry="15" fill="#b8642a" opacity="0.85" />
      <ellipse cx="188" cy="298" rx="30" ry="8" fill="#8e3f1d" opacity="0.7" />
      <circle cx="226" cy="300" r="5" fill="#d93025" />
      <circle cx="244" cy="296" r="4" fill="#d93025" />
      <path d="M150 278c14-10 34-8 44 6" stroke="#5aa06f" strokeWidth="5" fill="none" strokeLinecap="round" />
      <path d="M258 280c-8-8-22-8-30 2" stroke="#5aa06f" strokeWidth="4" fill="none" strokeLinecap="round" />

      {/* đũa trong ống */}
      <g>
        <rect x="56" y="196" width="34" height="96" rx="10" fill="#f3e2c9" stroke="#e2cfb2" />
        <path d="M64 206l10 76M78 202l8 80" stroke="#c8a878" strokeWidth="5" strokeLinecap="round" />
      </g>

      {/* chén ớt + chanh + đĩa rau */}
      <ellipse cx="96" cy="352" rx="36" ry="14" fill="#fdf7ef" />
      <ellipse cx="96" cy="336" rx="26" ry="12" fill="#e05c3a" />
      <circle cx="300" cy="356" r="16" fill="#8fbf5a" />
      <path d="M300 340v32M284 356h32" stroke="#cfe4a8" strokeWidth="3" />
      <ellipse cx="352" cy="356" rx="52" ry="16" fill="#fdf7ef" />
      <ellipse cx="352" cy="352" rx="44" ry="11" fill="#e9f2d8" />
      <path d="M330 348c10-10 30-10 40 0" stroke="#6aa84f" strokeWidth="4" fill="none" strokeLinecap="round" />

      {/* tia nhấn */}
      <path d="M436 66l16-18M452 84l22-6M420 52l4-22" stroke="#f6c56b" strokeWidth="7" strokeLinecap="round" />
      <path d="M120 84l-8-16M96 96l-16-8" stroke="#f6c56b" strokeWidth="6" strokeLinecap="round" />
    </svg>
  );
}

/** Dựng một lần ở module: URL không đổi giữa các lần render. */
const googleOauthUrl = getOauthGoogleUrl();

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

      // Lưu tokens vào localStorage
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
    <div className="grid min-h-screen w-full grid-cols-1 lg:grid-cols-[1.05fr_1fr]">
      {/* ── Trái: thương hiệu ─────────────────────────────────────────── */}
      <section className="relative hidden overflow-hidden bg-[#1d5b34] lg:flex lg:flex-col lg:justify-center lg:px-14 lg:py-12">
        {/* mảng lá trang trí ở góc */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#2b7043]"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-[45%] bg-[#2b7043]"
        />

        <div className="relative z-10 mx-auto w-full max-w-[34rem]">
          <h1 className="text-4xl font-extrabold leading-tight text-white xl:text-5xl">
            <T>Quản lý nhà hàng</T>
            <br />
            <T>dễ dàng hơn</T>
          </h1>
          <p className="mt-4 text-lg text-white/85">
            <T>Mọi hoạt động trong một nơi.</T>
          </p>

          <div className="mt-10">
            <BrandArt />
          </div>
        </div>
      </section>

      {/* ── Phải: form ──────────────────────────────────────────────── */}
      <section className="flex items-center justify-center bg-cream px-6 py-12">
        <div className="w-full max-w-md">
          {/* cờ Việt Nam */}
          <div className="mx-auto w-fit">
            <svg viewBox="0 0 60 40" className="h-14 w-20 drop-shadow-sm" aria-label="Việt Nam">
              <rect width="60" height="40" rx="4" fill="#da251d" />
              <path
                d="M30 9l3.8 11.7h12.3l-10 7.2 3.8 11.7L30 32.4l-9.9 7.2 3.8-11.7-10-7.2h12.3z"
                fill="#ffde00"
              />
            </svg>
          </div>

          <h2 className="mt-6 text-center text-3xl font-extrabold text-[#12351f]">
            <T>Chào mừng trở lại</T>
          </h2>
          <p className="mt-2 text-center text-sm text-muted-foreground">
            <T>Đăng nhập vào hệ thống quản lý nhà hàng</T>
          </p>

          <Form {...loginform}>
            <form
              onSubmit={loginform.handleSubmit(onSubmit, () => {
                toast.error(t('Đăng nhập thất bại'));
              })}
              className="mt-8 space-y-5"
              noValidate
            >
              <FormField
                control={loginform.control}
                name="email"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-sm font-semibold text-[#12351f]">
                      <T>Tên đăng nhập</T>
                    </FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        autoComplete="username"
                        placeholder={t('Nhập tên đăng nhập')}
                        className="h-11 rounded-xl border-[#e3d9c9] bg-white text-base placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-[#1d5b34]/35"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={loginform.control}
                name="password"
                render={({ field }) => (
                  <FormItem className="space-y-1.5">
                    <FormLabel className="text-sm font-semibold text-[#12351f]">
                      <T>Mật khẩu</T>
                    </FormLabel>
                    <FormControl>
                      {/* `relative` để đặt nút hiện/ẩn mật khẩu trong lòng ô nhập */}
                      <div className="relative">
                        <Input
                          {...field}
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          placeholder={t('Nhập mật khẩu')}
                          className="h-11 rounded-xl border-[#e3d9c9] bg-white pr-11 text-base placeholder:text-muted-foreground/70 focus-visible:ring-2 focus-visible:ring-[#1d5b34]/35"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((previous) => !previous)}
                          aria-label={t(showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu')}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground transition-colors hover:text-foreground"
                        >
                          {showPassword ? (
                            <EyeOff className="h-5 w-5" />
                          ) : (
                            <Eye className="h-5 w-5" />
                          )}
                        </button>
                      </div>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div className="flex justify-end">
                {/* Chưa có luồng quên mật khẩu tự phục vụ; ẩn hẳn còn hơn một link chết. */}
                <button
                  type="button"
                  className="text-sm font-semibold text-[#1d5b34] underline-offset-4 hover:underline"
                  onClick={() =>
                    toast.info(
                      t('Vui lòng liên hệ quản trị viên để đặt lại mật khẩu'),
                    )
                  }
                >
                  <T>Quên mật khẩu?</T>
                </button>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="h-12 w-full rounded-xl bg-[#1d5b34] text-base font-semibold text-white hover:bg-[#17492a]"
              >
                {loginMutation.isPending ? t('Đang đăng nhập...') : t('Đăng nhập')}
              </Button>

              <div className="flex items-center gap-3 pt-1">
                <span className="h-px flex-1 bg-[#e3d9c9]" />
                <span className="text-xs uppercase tracking-wide text-muted-foreground">
                  {t('hoặc')}
                </span>
                <span className="h-px flex-1 bg-[#e3d9c9]" />
              </div>

              <div className="grid gap-2">
                <a href={googleOauthUrl} className="w-full">
                  <Button
                    type="button"
                    variant="outline"
                    className="h-11 w-full rounded-xl border-[#e3d9c9] bg-white"
                  >
                    <T>Đăng nhập với Google</T>
                  </Button>
                </a>
                <a href="/auth/register" className="w-full">
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full rounded-xl text-[#1d5b34]"
                  >
                    <T>Đăng ký tài khoản</T>
                  </Button>
                </a>
              </div>
            </form>
          </Form>

          <p className="mt-10 text-center text-xs text-muted-foreground">
            © 2026 Mr. Binh Nguyen
          </p>
        </div>
      </section>
    </div>
  );
}
export default function LoginForm() {
  return (
    <Suspense fallback={<div>Loading.....</div>}>
      <Login />
    </Suspense>
  );
}
