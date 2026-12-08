'use client';

import { useEffect, useRef, useState } from 'react';
import './home.css';
import './mockups/mockups.css';
import { HeroSection } from './hero-section';
import { WorkflowSection } from './workflow-section';
import { ProductShowcase } from './product-showcase';
import { SystemSuite } from './system-suite';
import { ClosingSection } from './closing-section';
import { useReveal, useScrollStory } from './use-scroll-story';

/**
 * Trang chủ Qrder — dựng lại từ bản bàn giao UI (xem `public/qrder-assets/README.md`).
 *
 * Vì sao là client component: các khu tương tác (tab luồng vận hành, bản đồ sản
 * phẩm, nghiêng theo con trỏ, hiệu ứng theo cuộn) đều cần DOM đo được. Trang
 * không gọi API nên không cần dữ liệu từ server.
 *
 * Khác bản giao: bỏ thanh "ca minh hoạ" cố định bên trái (`.story-rail`) — chủ quán
 * không muốn hiện nó; mọi thứ còn lại giữ nguyên.
 *
 * Font khai báo bằng `@font-face` trong `home.css` (tự host, đủ subset tiếng Việt),
 * không dùng `next/font` — lý do ghi ở public/fonts/qrder/README.md.
 */
export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [motionReady, setMotionReady] = useState(false);

  // Bản gốc bật `motion-ready` sau khi gắn JS. Giữ nguyên thời điểm: bật từ lần
  // vẽ đầu thì các khối "hé lộ" đã chạy xong trước khi người dùng thấy.
  useEffect(() => setMotionReady(true), []);
  useReveal(rootRef);
  useScrollStory();

  return (
    <div
      ref={rootRef}
      className={`qrder-home${motionReady ? ' motion-ready' : ''}`}
    >
      <main id="top">
        <HeroSection />
        <WorkflowSection />
        <ProductShowcase />
        <SystemSuite />
        <ClosingSection />
      </main>
    </div>
  );
}
