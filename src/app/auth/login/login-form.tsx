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
    /*
     * `h-[70px]` chứ không `h-14` (56px): ô nhập là thứ khách chạm nhiều nhất trên trang này, và ở
     * 56px nó đọc ra là "form của một trang phụ". 70px vẫn dưới ngưỡng phình to, và đi kèm cỡ chữ 16px
     * để tỉ lệ không bị "ô to chữ bé".
     */
    <div className="flex h-[70px] items-center rounded-xl border border-[#949494] bg-white transition-[border-color,box-shadow] focus-within:border-[#171717] focus-within:shadow-[0_0_0_4px_rgba(23,23,23,.14)]">
      <span
        className="ml-4 flex shrink-0 items-center text-[#737373]"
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
 * Dải icon cho mobile đã bị gỡ: dưới `md` cả panel minh hoạ đều ẩn để form đăng nhập là thứ duy nhất
 * trên màn hình. Giữ lại một hàng icon nằm trong panel ẩn sẽ là code chết.
 */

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
      const result = await loginMutation.mutateAsync(values);

      /*
       * Kiểm tra payload trước khi dùng, không dùng `!` để ép kiểu.
       *
       * Trước đây là `resuft?.payload?.accessToken!`: nếu BE trả 200 mà thiếu token (đổi hợp đồng
       * API, proxy cắt body) thì `!` chỉ tắt cảnh báo của TypeScript, còn lúc chạy
       * `setAccessTokenFormLocalStorage(undefined)` ghi chuỗi rỗng vào localStorage — người dùng
       * vào được trang nhưng mọi request sau đều 401, và không có dấu vết nào nói vì sao.
       */
      const payload = result?.payload;
      if (!payload?.accessToken || !payload.refreshToken || !payload.user) {
        toast.error(
          t('Đăng nhập thất bại: máy chủ không trả về phiên làm việc'),
        );
        return;
      }

      toast.success(t('Đăng nhập thành công'));

      setAccessTokenFormLocalStorage(payload.accessToken);
      setRefreshTokenFormLocalStorage(payload.refreshToken);

      setRole(payload.user.roleName as RoleType);
      setSocket(generateSocketIo(payload.accessToken));
      route.push(
        payload.user.roleName === Role.STAFF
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
    <div className="grid min-h-[100svh] w-full grid-cols-1 bg-[#0d0d0d] font-primary lg:h-[100svh] lg:grid-cols-[54fr_46fr] lg:overflow-hidden">
      {/* ── Trái (54%): khối trung tâm + lưới đồ thị chức năng ───────────── */}
      {/*
        Ngưỡng là `lg` (1024px), KHÔNG phải `md` (768px).

        Lưới 2 cột chỉ bật từ `lg`, nên nếu panel này hiện từ `md` thì trong khoảng 768–1023px nó vẫn
        chiếm chỗ nhưng nằm CHỒNG lên form trong một cột duy nhất: sơ đồ 660px đẩy form xuống y=684 và
        trang cao 1502px, phải cuộn. Đúng lỗi "deploy bị lệch tùm lum" trên laptop hẹp / khi zoom.
        Panel và lưới phải đổi bố cục cùng một ngưỡng.
      */}
      <section
        data-testid="login-brand-panel"
        className="login-brand-panel relative hidden flex-col justify-center overflow-hidden px-3 py-3 text-[#fafafa] lg:flex lg:px-4 lg:py-4"
      >
        <div
          aria-hidden
          className="login-brand-grid pointer-events-none absolute inset-0"
        />
        <div
          aria-hidden
          className="login-brand-grain pointer-events-none absolute inset-0"
        />

        {/*
          Chỉ còn sơ đồ.

          Khối giới thiệu bằng chữ (nhãn mắt + tiêu đề + câu mở đầu) đã được gỡ theo yêu cầu: cột trái
          là phần "cho thấy", không phải phần "đọc". Chú thích nghiệp vụ vẫn còn nhưng gắn tại icon
          đang sáng — xem `WorkflowBanner` trong `restaurant-ecosystem.tsx`.
        */}
        <div className="relative z-10 flex min-h-0 w-full flex-1 items-center justify-center">
          <div className="flex w-full items-center justify-center">
            <RestaurantEcosystem className="eco-enter-soft" />
          </div>
        </div>
      </section>

      {/* ── Phải (46%): form ────────────────────────────────────────────── */}
      {/*
        Padding TRÊN = DƯỚI để canh giữa vẫn đúng. 24px ở mobile, 48px từ `lg`.

        Con số này bị chặn từ hai phía và đều đã kiểm:
        - Mobile phải 24px: cột cao ~700px, 2×48px đệm đẩy trang lên 856px trong màn 844px (phải cuộn).
        - `lg` phải 48px, không phải 56px: cột hai bên cao đúng `100svh` và `overflow-hidden`, nên nội dung
          form cao 813px trong panel 768px bị CẮT ở đáy. 48px + các khoảng cách gọn hơn (mô tả/demo/chân
          trang) đưa tổng về 761px, vừa khít laptop 768px và 720p.
        - Không nhỏ hơn 48px được: hàng ngôn ngữ `absolute` ở `top-6` (24px) cao 16px, kết thúc ở y=40,
          nên nội dung phải bắt đầu từ 48px mới có khe rõ ràng.

        Hàng ngôn ngữ là `absolute` nên không chiếm chỗ trong luồng — nhưng nó VẪN chiếm chỗ trên màn
        hình. Đệm 24px không đủ cho cột hai bên: hàng ngôn ngữ kết thúc ở y=40, nên nội dung phải bắt
        đầu từ 44px trở xuống mới không chồng lên nhau.
      */}
      <section
        /*
         * Panel phủ KÍN cột phải: không margin, không bo góc.
         *
         * Bản trước đặt `lg:my-3` + `lg:rounded-[2.25rem]` để panel "nổi" như một tấm thẻ, nhưng nền
         * trang là đen nên phần đệm và bốn góc bo lộ ra thành dải đen trên/dưới và hai bên — đúng
         * "dư khúc đen". Trắng liền một khối với cạnh màn hình thì không còn mảng đen thừa nào.
         */
        data-testid="login-form-panel"
        className="relative flex flex-col bg-white px-6 py-6 lg:px-10 lg:py-8"
      >
        {/*
          Hàng ngôn ngữ neo ở góc trên-phải, KHÔNG nằm trong luồng canh giữa.

          Trước đây nó là phần tử đầu của cột và nằm trong flex canh giữa, nên `justify-center` canh
          giữa CẢ CỤM (hàng ngôn ngữ + form): form bị đẩy xuống đúng bằng chiều cao hàng đó (12px) ở
          mọi độ phân giải. Đưa ra khỏi luồng thì form là thứ duy nhất được canh giữa.
        */}
        <div
          data-testid="login-language"
          className="absolute right-6 top-5 z-20 flex justify-end lg:right-14 lg:top-6"
        >
          <span className="flex items-center gap-2 text-xs font-bold text-[#737373]">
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

        <div
          data-testid="login-form-shell"
          className="login-form-shell mx-auto flex w-full max-w-[640px] flex-1 flex-col justify-center"
        >
          <p
            className="login-enter text-[12px] font-extrabold uppercase tracking-[0.16em] text-[#737373]"
            style={{ ['--enter-delay' as string]: '80ms' }}
          >
            <T>Cổng quản trị nhà hàng</T>
          </p>
          <h2
            className="login-enter mt-3 text-[clamp(2rem,3vw,2.9rem)] font-extrabold leading-[1.12] tracking-[-0.05em] text-[#171717]"
            style={{ ['--enter-delay' as string]: '150ms' }}
          >
            <T>Chào mừng trở lại</T>
          </h2>
          <p
            className="login-enter login-lede mb-6 mt-2 text-[16px] leading-relaxed text-[#737373] lg:mb-5"
            style={{ ['--enter-delay' as string]: '220ms' }}
          >
            <T>Đăng nhập để tiếp tục công việc của bạn.</T>
          </p>

          <Form {...loginform}>
            <form
              onSubmit={loginform.handleSubmit(onSubmit, () => {
                toast.error(t('Đăng nhập thất bại'));
              })}
              className="flex flex-col gap-5"
              noValidate
            >
              <FormField
                control={loginform.control}
                name="email"
                render={({ field }) => (
                  <FormItem
                    className="login-enter space-y-2"
                    style={{ ['--enter-delay' as string]: '290ms' }}
                  >
                    <FormLabel className="text-[15px] font-bold text-[#262626]">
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
                          className={`${styles.field} h-full flex-1 border-0 bg-white px-4 text-[16px] text-[#171717] shadow-none placeholder:text-[#767676] focus-visible:ring-0 focus-visible:ring-offset-0`}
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
                  <FormItem
                    className="login-enter space-y-2"
                    style={{ ['--enter-delay' as string]: '360ms' }}
                  >
                    <FormLabel className="text-[15px] font-bold text-[#262626]">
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
                          className="mr-2 flex shrink-0 items-center rounded-lg p-2.5 text-[#525252] transition-colors hover:bg-[#f5f5f5] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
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
                          className={`${styles.field} h-full flex-1 border-0 bg-white px-4 text-[16px] text-[#171717] shadow-none placeholder:text-[#767676] focus-visible:ring-0 focus-visible:ring-offset-0`}
                        />
                      </FormControl>
                    </FieldShell>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <div
                className="login-enter flex justify-end"
                style={{ ['--enter-delay' as string]: '430ms' }}
              >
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
                  className="rounded text-[14px] font-extrabold text-[#262626] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
                >
                  <T>Quên mật khẩu?</T>
                </button>
              </div>

              <Button
                type="submit"
                disabled={loginMutation.isPending}
                className="login-cta login-enter h-16 w-full rounded-xl bg-[#171717] text-[16px] font-extrabold text-white shadow-[0_10px_24px_rgba(0,0,0,.16)] transition-[background,transform,box-shadow] hover:bg-[#303030] hover:shadow-[0_14px_26px_rgba(0,0,0,.22)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] active:translate-y-0 motion-safe:hover:-translate-y-0.5"
                style={{ ['--enter-delay' as string]: '500ms' }}
              >
                {loginMutation.isPending
                  ? t('Đang đăng nhập...')
                  : t('Đăng nhập')}
              </Button>
            </form>
          </Form>

          <aside
            className="login-enter login-demo mt-4 rounded-xl border border-[#dedede] bg-[#fafafa] p-4 text-[15px] text-[#262626]"
            style={{ ['--enter-delay' as string]: '570ms' }}
            aria-label="Tài khoản demo"
          >
            <p className="font-bold">Tài khoản demo</p>
            <p className="mt-2">
              Email: <span className="select-all">admin@order.com</span>
            </p>
            <p>
              Mật khẩu: <span className="select-all">123456</span>
            </p>
            <p className="login-demo-note mt-2 text-xs leading-relaxed text-[#737373]">
              Tài khoản công khai để trải nghiệm. Không nhập dữ liệu nhạy cảm.
            </p>
          </aside>

          {/*
            Chân trang.

            Trước đây cột phải kết thúc bằng khung "Tài khoản demo" rồi bỏ trống đến hết màn hình —
            đọc ra là "form chưa làm xong". Một dòng cam kết + năm bản quyền nhỏ đủ để cột có đáy.
          */}
          <footer
            className="login-enter login-footer mt-4 flex flex-col items-center gap-1.5 text-center text-[11.5px] leading-relaxed"
            style={{ ['--enter-delay' as string]: '640ms' }}
          >
            <p className="flex items-center gap-1.5 text-[#737373]">
              <svg
                viewBox="0 0 20 20"
                className="h-3.5 w-3.5 text-[#525252]"
                aria-hidden
              >
                <path
                  fill="currentColor"
                  d="M10 1.8 3.5 4.4v5.1c0 4 2.7 7.4 6.5 8.7 3.8-1.3 6.5-4.7 6.5-8.7V4.4L10 1.8Zm3.4 6.3-4 4a1 1 0 0 1-1.4 0L6 10.1l1.1-1.1 1.6 1.6 3.5-3.5 1.2 1Z"
                />
              </svg>
              <T>
                Dữ liệu được mã hoá khi truyền, phiên đăng nhập tự động hết hạn.
              </T>
            </p>
            <p className="text-[#767676]">
              <T>Qrder</T>
            </p>
          </footer>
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
