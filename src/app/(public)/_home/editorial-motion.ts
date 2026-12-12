'use client';

import { useEffect, useRef, type PointerEvent, type RefObject } from 'react';

const clamp = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Ngưỡng cho thanh điều hướng trượt theo chiều cuộn.
 *
 * `SCROLL_THRESHOLD` lọc dao động nhỏ: bánh xe ma sát và thanh cuộn tự nảy sinh ra những bước
 * 1–3px, cộng lại thì thanh nhảy liên tục. `HIDE_AFTER` giữ thanh hiện ở gần đỉnh trang — lúc đó
 * nó không che gì, và một thanh biến mất ngay khi vừa vào trang trông như trang bị lỗi.
 */
const SCROLL_THRESHOLD = 6;
/*
 * Ẩn thanh chỉ sau khi đã cuộn qua khỏi vùng hero + đổi màu.
 *
 * `HIDE_AFTER` từng là 120px, nhỏ hơn nhiều so với chỗ thanh đổi từ nền tối sang nền giấy (nó bám
 * theo mép khối story, cỡ 600–800px ở màn 900px cao). Hệ quả: vừa cuộn vài trăm pixel là thanh biến
 * mất, và hiệu ứng "tan vào nền giấy" không bao giờ được nhìn thấy — người dùng chỉ thấy thanh tối
 * đột ngột mất. Ngưỡng này phải lớn hơn `start` (0.37 × chiều cao màn), nên tính theo màn hình chứ
 * không hằng số tuyệt đối.
 */
/*
 * Phải nằm SAU khi thanh đã đổi xong sang nền giấy, tức sau khi hero ra khỏi màn hình: hiệu ứng đổi
 * màu chạy trong khoảng cuối của hero, nên ngưỡng ẩn theo hướng cuộn phải lớn hơn chiều cao hero.
 * Nếu nhỏ hơn, thanh biến mất đúng lúc đang đổi màu — nhìn như "mất hiệu ứng".
 */
const hideAfter = () => window.innerHeight * 1.02;
const ease = (value: number) => {
  const t = clamp(value);
  return t * t * (3 - 2 * t);
};

/** Native touch scrolling; pointer capture only adds dragging for a mouse. */
export function useRailDrag() {
  const drag = useRef<{ x: number; left: number } | null>(null);
  return {
    onPointerDown(event: PointerEvent<HTMLDivElement>) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return;
      drag.current = { x: event.clientX, left: event.currentTarget.scrollLeft };
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.classList.add('is-dragging');
    },
    onPointerMove(event: PointerEvent<HTMLDivElement>) {
      if (!drag.current) return;
      event.currentTarget.scrollLeft =
        drag.current.left + drag.current.x - event.clientX;
    },
    onPointerUp(event: PointerEvent<HTMLDivElement>) {
      drag.current = null;
      event.currentTarget.classList.remove('is-dragging');
      if (event.currentTarget.hasPointerCapture(event.pointerId)) {
        event.currentTarget.releasePointerCapture(event.pointerId);
      }
    },
    onPointerCancel(event: PointerEvent<HTMLDivElement>) {
      drag.current = null;
      event.currentTarget.classList.remove('is-dragging');
    },
    onLostPointerCapture(event: PointerEvent<HTMLDivElement>) {
      drag.current = null;
      event.currentTarget.classList.remove('is-dragging');
    },
  };
}

export function scrollRail(rail: HTMLElement | null, left: number) {
  rail?.scrollTo({ left, behavior: 'smooth' });
}

/**
 * One scoped, frame-batched scroll subscription. Every story beat is reversible.
 *
 * Deliberately ignores `prefers-reduced-motion`: this repo's owner requires the
 * homepage motion to always run (`home.css` explains the Windows side reports
 * `reduce` and used to freeze every animation), so motion here is unconditional.
 */
export function useEditorialMotion(rootRef: RefObject<HTMLDivElement>) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const story = root.querySelector<HTMLElement>('#story');
    const picture = root.querySelector<HTMLElement>('.story-picture');
    const hero = root.querySelector<HTMLElement>('.hero-photo');
    const header = root.querySelector<HTMLElement>('.editorial-header');
    const lines = Array.from(
      root.querySelectorAll<HTMLElement>('.story-lines p'),
    );
    const targets = Array.from(
      root.querySelectorAll<HTMLElement>('.editorial-content .reveal'),
    );
    let frame = 0;
    /*
     * Trạng thái ẩn/hiện của thanh điều hướng theo CHIỀU cuộn. Khai báo ở đây (không phải trong
     * `update`) để nó sống qua các khung hình và qua các lần đăng ký lại listener.
     */
    let navHidden = false;
    let lastY = window.scrollY;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        });
      },
      { threshold: 0.12 },
    );
    targets.forEach((target) => observer.observe(target));
    root.classList.add('motion-enabled');

    /*
     * Hướng cuộn được tính NGAY trong sự kiện scroll, không trong `update`.
     *
     * `update` chạy trong `requestAnimationFrame`, mà nhiều sự kiện scroll có thể dồn vào một frame
     * (bánh xe quán tính, trackpad, cuộn mượt). Tính hướng trong `update` thì nó chỉ thấy vị trí của
     * frame cuối và so với vị trí đã lưu từ frame trước — cuộn xuống 3600px rồi lên 1800px trong hai
     * frame vẫn ra "xuống", thanh không bao giờ hiện lại. Ở đây mỗi sự kiện tự so với vị trí trước
     * đó rất gần, nên chiều nào cũng bắt được.
     */
    const trackDirection = () => {
      const y = window.scrollY;
      const delta = y - lastY;
      if (y <= hideAfter()) {
        navHidden = false;
      } else if (delta > SCROLL_THRESHOLD) {
        navHidden = true;
      } else if (delta < -SCROLL_THRESHOLD) {
        navHidden = false;
      } else {
        // Chưa vượt ngưỡng: giữ nguyên trạng thái và KHÔNG nuốt mất phần dịch chuyển nhỏ, nếu không
        // một chuỗi bước 5px sẽ không bao giờ đạt ngưỡng.
        return;
      }
      lastY = y;
    };

    const update = () => {
      frame = 0;
      if (!story || !picture || !header) return;
      const boundary = story.getBoundingClientRect().top;
      const progress = clamp(
        -boundary / Math.max(1, story.offsetHeight - window.innerHeight),
      );
      const beat = Math.min(2, Math.floor(progress * 3));
      const t = ease(progress * 3 - beat);
      const interpolate = (values: number[]) =>
        values[beat] + (values[beat + 1] - values[beat]) * t;
      picture.style.setProperty(
        '--story-width',
        `${interpolate([68, 80, 91, 96])}%`,
      );
      picture.style.setProperty(
        '--story-mobile-width',
        `${interpolate([84, 89, 94, 97])}%`,
      );
      picture.style.setProperty(
        '--story-height',
        `${interpolate([64, 75, 87, 96])}%`,
      );
      picture.style.setProperty('--story-radius', `${24 - progress * 8}px`);
      picture.style.setProperty(
        '--story-image-scale',
        String(1.02 + progress * 0.035),
      );
      story.dataset.beat = String(beat + 1);
      lines.forEach((line, index) => {
        const alpha = ease((progress - index * 0.28 + 0.045) / 0.12);
        line.style.setProperty('--line-opacity', String(alpha));
        line.style.setProperty('--line-y', `${(1 - alpha) * 13}px`);
      });
      if (hero)
        hero.style.transform = `translateY(${Math.min(Math.max(0, window.scrollY) * 0.22, 160)}px) scale(1.04)`;

      const height = header.offsetHeight;
      const top = 18;
      /*
       * Hai mốc, không phải một:
       *
       *  - `blend`: thanh đổi từ nền tối sang nền giấy. Mốc là **khi hero sắp hết**, tính từ chiều
       *    cao hero chứ không phải từ mép khối story — story nằm ngay dưới hero nên mép của nó chỉ
       *    chạm đỉnh sau khi đã cuộn hết 100vh, tức là quá muộn: thanh còn đang ở nền giấy trong khi
       *    màn hình đã hiện nội dung tối. Vì vậy dùng `heroHeight`.
       *  - `boundaryExit`: thanh trượt lên khi hero đã ra khỏi màn hình.
       */
      const heroHeight = hero?.offsetHeight ?? window.innerHeight;
      const blendStart = Math.max(1, heroHeight - window.innerHeight * 0.15);
      const blend = ease((blendStart - boundary) / Math.max(1, blendStart));
      /*
       * Ẩn/hiện: HAI nguồn cộng lại, không phải một.
       *
       *  1. `boundaryExit` — hiệu ứng "tan vào nền giấy" theo mép khối story. Đây là hiệu ứng người
       *     dùng thấy (thanh tối trượt lên và mờ dần đúng lúc tấm ảnh story chạm đỉnh). Bản sửa trước
       *     đã bỏ nó đi, nên thanh biến mất đột ngột thay vì tan.
       *  2. `directionExit` — ẩn khi cuộn xuống, hiện khi cuộn lên.
       *
       * Lấy max: cái nào muốn ẩn thì ẩn, nhưng cả hai đều là hàm liên tục của vị trí cuộn (khi
       * `directionExit` bật thì nó = 1 ngay, và `boundaryExit` vẫn chạy mượt ở các vùng còn lại).
       */
      const boundaryExit = ease(
        (heroHeight * 0.08 - boundary) / Math.max(1, height + top + 40),
      );
      const directionExit = navHidden ? 1 : 0;
      const exit = Math.max(boundaryExit, directionExit);
      const dark = [34, 37, 30],
        paper = [248, 243, 233],
        light = [251, 241, 226];
      ['r', 'g', 'b'].forEach((channel, index) => {
        header.style.setProperty(
          `--nav-${channel}`,
          String(
            Math.round(dark[index] + (paper[index] - dark[index]) * blend),
          ),
        );
        header.style.setProperty(
          `--nav-t${channel}`,
          String(
            Math.round(light[index] + (dark[index] - light[index]) * blend),
          ),
        );
      });
      header.style.setProperty(
        '--nav-y',
        `${-(height + top + 28) * exit - 8 * blend}px`,
      );
      header.style.setProperty(
        '--nav-scale',
        String(1 - 0.055 * blend - 0.025 * exit),
      );
      header.style.setProperty('--nav-opacity', String(1 - exit));
      header.inert = exit > 0.98;
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Scope smooth anchor navigation to this page; do not hijack wheel/touch input
    // or change the document's scrolling styles for other routes.
    const onAnchorClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey
      )
        return;
      const anchor =
        event.target instanceof Element
          ? event.target.closest<HTMLAnchorElement>('a[href^="#"]')
          : null;
      const hash = anchor?.getAttribute('href');
      const target = hash ? document.getElementById(hash.slice(1)) : null;
      if (!target || !root.contains(target)) return;
      event.preventDefault();
      history.pushState(history.state, '', hash);
      target.scrollIntoView({ behavior: 'smooth' });
      // Match native fragment navigation's keyboard destination without another scroll.
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
    };
    const onScroll = () => {
      trackDirection();
      schedule();
    };
    update();
    root.addEventListener('click', onAnchorClick);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      observer.disconnect();
      root.removeEventListener('click', onAnchorClick);
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', schedule);
    };
  }, [rootRef]);
}
