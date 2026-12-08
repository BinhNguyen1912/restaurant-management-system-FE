'use client';

import { useEffect } from 'react';

/**
 * Hiệu ứng theo cuộn của trang chủ.
 *
 * Ảnh hero trượt chậm và ba khung sản phẩm lệch nhẹ so với cột chữ khi cuộn.
 *
 * Cập nhật nằm trong `requestAnimationFrame`: scroll bắn rất nhiều, ghi DOM ngay
 * trong handler là nguồn giật kinh điển.
 */
export function useScrollStory() {
  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;

      // Trước đây có `if (reduce.matches || innerWidth <= 780) return;` — bỏ nhánh
      // giảm chuyển động: trang chủ giờ luôn chạy hiệu ứng, chỉ giữ điều kiện màn hẹp
      // (trên mobile parallax làm giật khi cuộn cảm ứng).
      if (window.innerWidth <= 780) return;

      const heroPhoto = document.querySelector<HTMLElement>(
        '.hero .hero-photo > img',
      );
      if (heroPhoto) {
        heroPhoto.style.setProperty(
          '--hero-shift',
          `${Math.min(60, y * 0.08).toFixed(1)}px`,
        );
      }

      document.querySelectorAll<HTMLElement>('.show-row').forEach((row) => {
        const rect = row.getBoundingClientRect();
        const drift = Math.max(
          -1,
          Math.min(
            1,
            (rect.top + rect.height * 0.5 - window.innerHeight * 0.5) /
              window.innerHeight,
          ),
        );
        row.style.setProperty('--scene-lift', `${(-drift * 16).toFixed(1)}px`);
        row.style.setProperty('--copy-lift', `${(drift * 7).toFixed(1)}px`);
      });
    };

    const queue = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue, { passive: true });

    return () => {
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
    };
  }, []);
}

/**
 * Đánh dấu phần tử "đã vào khung nhìn" để hiệu ứng hé lộ chạy một lần.
 *
 * Chỉ còn một nhánh thoát: trình duyệt không có `IntersectionObserver` (rất cũ) —
 * khi đó hiện hết ngay. Nhánh "người dùng bật giảm chuyển động" đã bỏ, vì trang chủ
 * giờ luôn chạy hiệu ứng theo yêu cầu của chủ quán (xem ghi chú đầu `home.css`).
 */
export function useReveal(containerRef: React.RefObject<HTMLElement>) {
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const targets = Array.from(
      container.querySelectorAll<HTMLElement>(
        '.showcase-intro,.show-row,.system-head,.system-layout,.closing-panel',
      ),
    );
    targets.forEach((item) => item.classList.add('reveal'));

    if (!('IntersectionObserver' in window)) {
      targets.forEach((item) => item.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -5% 0px' },
    );
    targets.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [containerRef]);
}
