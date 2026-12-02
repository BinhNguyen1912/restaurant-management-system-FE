import { T } from '@/components/t';
import { Database, ShieldCheck, Target } from 'lucide-react';

export default function PrivacyPolicy() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 pb-12 pt-20 sm:px-6 md:px-0 md:pb-16 md:pt-12">
      <header className="relative isolate overflow-hidden rounded-3xl border border-border bg-secondary px-6 py-12 text-center sm:px-10 sm:py-16">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-20 -z-10 h-64 w-64 rounded-full border border-foreground/10"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-16 -z-10 h-64 w-64 rounded-full border border-foreground/10"
        />
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-border bg-background text-foreground shadow-sm">
          <ShieldCheck
            aria-hidden="true"
            className="h-8 w-8"
            strokeWidth={1.5}
          />
        </div>
        <h1 className="mx-auto max-w-3xl text-3xl font-semibold leading-tight tracking-tight text-secondary-foreground sm:text-4xl md:text-5xl">
          <T>Chính sách bảo mật</T>
        </h1>
        <div
          aria-hidden="true"
          className="mx-auto mt-6 h-1 w-12 rounded-full bg-foreground/30"
        />
        <nav className="mt-8 flex flex-wrap justify-center gap-3">
          <a
            href="#data-collection"
            className="rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <T>Dữ liệu thu thập</T>
          </a>
          <a
            href="#data-usage"
            className="rounded-full border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            <T>Mục đích sử dụng</T>
          </a>
        </nav>
      </header>
      <div className="mt-6 grid items-start gap-6 lg:mt-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section
          id="data-collection"
          aria-labelledby="data-collection-title"
          className="scroll-mt-28 rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <Database aria-hidden="true" className="h-5 w-5" />
            </div>
            <span
              aria-hidden="true"
              className="text-sm font-medium tabular-nums text-muted-foreground"
            >
              01
            </span>
          </div>
          <h2
            id="data-collection-title"
            className="text-2xl font-semibold tracking-tight"
          >
            <T>Dữ liệu thu thập</T>
          </h2>
          <p className="mt-4 leading-8 text-muted-foreground">
            Chúng tôi thu thập các thông tin cá nhân mà bạn cung cấp khi tạo tài
            khoản, đặt hàng hoặc liên hệ với chúng tôi. Các thông tin này có thể
            bao gồm tên. Ngoài ra, chúng tôi cũng thu thập một số thông tin tự
            động khi bạn truy cập trang web của chúng tôi, như địa chỉ IP và
            loại trình duyệt.
          </p>
        </section>
        <section
          id="data-usage"
          aria-labelledby="data-usage-title"
          className="scroll-mt-28 rounded-3xl border border-border bg-card p-6 text-card-foreground shadow-sm sm:p-8"
        >
          <div className="mb-6 flex items-center justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
              <Target aria-hidden="true" className="h-5 w-5" />
            </div>
            <span
              aria-hidden="true"
              className="text-sm font-medium tabular-nums text-muted-foreground"
            >
              02
            </span>
          </div>
          <h2
            id="data-usage-title"
            className="text-2xl font-semibold tracking-tight"
          >
            <T>Mục đích sử dụng</T>
          </h2>
          <p className="mt-4 leading-8 text-muted-foreground">
            <T>
              Chúng tôi sử dụng thông tin cá nhân của bạn với các mục đích sau:
            </T>
          </p>
          <ul className="mt-5 list-disc space-y-5 pl-5 leading-8 text-muted-foreground marker:text-foreground/50">
            <li>
              Để xử lý đơn hàng của bạn: Chúng tôi sử dụng thông tin liên hệ và
              thanh toán của bạn để xác nhận và xử lý đơn hàng, cũng như để gửi
              hóa đơn và thông tin giao hàng.
            </li>
            <li>
              Để cung cấp dịch vụ khách hàng: Chúng tôi sử dụng thông tin liên
              hệ của bạn để trả lời các câu hỏi, giải quyết các vấn đề và cung
              cấp hỗ trợ kỹ thuật.
            </li>
            <li>
              Để gửi các thông tin tiếp thị: Với sự đồng ý của bạn, chúng tôi có
              thể sử dụng địa chỉ email của bạn để gửi các thông tin về các sản
              phẩm, dịch vụ mới, khuyến mãi và sự kiện đặc biệt.
            </li>
            <li>
              Để cải thiện dịch vụ của chúng tôi: Chúng tôi sử dụng dữ liệu tổng
              hợp và ẩn danh để phân tích xu hướng và cải thiện dịch vụ của
              chúng tôi.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
}
