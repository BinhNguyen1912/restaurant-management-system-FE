import Image from 'next/image';

/**
 * Hero: ảnh bếp toàn khung, chữ trắng đè lên, một CTA chính dạng viên thuốc.
 *
 * CTA và link phụ trỏ tới `/auth/login` thay cho `nguyenanhbinh.site/auth/login`
 * của bản mẫu, để cùng một bản chạy được ở mọi môi trường.
 */
export function HeroSection() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-card">
        <div className="hero-photo">
          <Image
            src="/qrder-assets/chef-hero.jpg"
            alt="Đầu bếp tập trung chế biến món trong giờ cao điểm tại nhà hàng"
            fill
            priority
            sizes="100vw"
          />
        </div>
        <div className="hero-overlay" aria-hidden="true" />
        <div className="wrap hero-copy">
          <a className="hero-kicker" href="#workflow">
            <span className="hero-play" aria-hidden="true">
              ▶
            </span>{' '}
            Xem Qrder vận hành qua một ca phục vụ
          </a>
          <h1 id="hero-title">
            Vững vàng giữa
            <br />
            <span className="hero-ring">giờ cao điểm.</span>
          </h1>
          <p>
            Qrder nối khách gọi món, bếp, thu ngân và quản lý trong một luồng.
            Đội ngũ luôn biết việc tiếp theo, ngay cả khi nhà hàng bận nhất.
          </p>
          <div className="hero-actions">
            <a className="hero-main-cta" href="#workflow">
              <span>Từ mã QR đến báo cáo</span>
              <strong>Xem cách hoạt động</strong>
            </a>
            <a className="hero-text-cta" href="/auth/login">
              Trải nghiệm bản demo đang chạy
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
