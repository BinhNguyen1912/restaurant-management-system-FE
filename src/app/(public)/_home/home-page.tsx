'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import './home.css';
import './editorial.css';
import { WorkflowSection } from './workflow-section';
import {
  EditorialClosing,
  EditorialCommitment,
  EditorialMiddle,
} from './editorial-sections';
import { EditorialGallery, FoodCarousel } from './editorial-carousels';
import { useEditorialMotion } from './editorial-motion';

const navigation = [
  ['/', 'Trang chủ'],
  ['/auth/login', 'Đăng nhập'],
  ['/privacy-policy', 'Chính sách bảo mật'],
  ['/term-of-service', 'Điều khoản dịch vụ'],
  ['/about', 'Giới thiệu'],
] as const;

/** The source intro is a timed editorial sequence, not a network-loading meter. */
function EditorialIntro({ onDone }: { onDone: () => void }) {
  const [exiting, setExiting] = useState(false);
  useEffect(() => {
    // Runs unconditionally: this repo's homepage motion is required to play even on
    // machines that report `prefers-reduced-motion: reduce` (see home.css).
    const exit = window.setTimeout(() => setExiting(true), 2200);
    const finish = window.setTimeout(onDone, 3050);
    const fallback = window.setTimeout(onDone, 4000);
    return () => {
      clearTimeout(exit);
      clearTimeout(finish);
      clearTimeout(fallback);
    };
  }, [onDone]);
  // The intro is opaque; without this the page underneath stays in the tab order.
  return (
    <div
      className={`editorial-intro${exiting ? ' exit' : ''}`}
      onFocusCapture={(event) => {
        // Focusing the skip button is intentional; anything else means the page
        // underneath received focus, so reveal it the same way a click would.
        if (
          !(event.target instanceof Element) ||
          !event.target.closest('.intro-skip')
        )
          onDone();
      }}
    >
      <div aria-hidden="true" className="intro-art">
        <div className="intro-brand">
          {'Qrder.'.split('').map((letter, index) => (
            <span key={index} style={{ animationDelay: `${index * 0.12}s` }}>
              {letter}
            </span>
          ))}
        </div>
        <p>HƯƠNG VỊ CỦA KÝ ỨC</p>
        <div className="loading-track">
          <i />
        </div>
        <small>MỘT CÂU CHUYỆN ẨM THỰC</small>
      </div>
      <button type="button" className="intro-skip" onClick={onDone}>
        Bỏ qua mở đầu
      </button>
    </div>
  );
}

export default function HomePage() {
  const rootRef = useRef<HTMLDivElement>(null);
  const [intro, setIntro] = useState(true);
  const [search, setSearch] = useState('');
  const [motionReady, setMotionReady] = useState(false);
  useEditorialMotion(rootRef);
  useEffect(() => setMotionReady(true), []);
  // globals.css sets `overflow-x: hidden` on body, which turns it into a scroll
  // container and breaks the story's `position: sticky` (a large blank gap while
  // scrolling). `clip` prevents sideways overflow without that side effect. The
  // class is added only while this page is mounted and removed on navigation.
  useEffect(() => {
    document.body.classList.add('qrder-home-body');
    return () => document.body.classList.remove('qrder-home-body');
  }, []);
  // Stable identity keeps the intro timeout independent of menu/query renders.
  const finishIntro = useRef(() => setIntro(false)).current;
  // react-dom 18.3 drops a literal `inert={true}` on a DOM element; the empty-string
  // form is what actually renders the attribute the browser honours.
  const behindIntro = intro ? ({ inert: '' } as Record<string, unknown>) : {};

  return (
    <div
      ref={rootRef}
      className={`qrder-editorial${intro ? ' intro-running' : ''}`}
    >
      {intro && <EditorialIntro onDone={finishIntro} />}
      {/* Everything under the opaque intro is hidden from tab order until it ends. */}
      <div className="editorial-content" {...behindIntro}>
        <a className="editorial-skip" href="#menu">
          Đến thực đơn
        </a>
        <header className="editorial-header">
          <nav aria-label="Điều hướng chính">
            {navigation.map(([href, label]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
          <a className="brand" href="#home" aria-label="Qrder, về đầu trang">
            qrder<span>.</span>
          </a>
          <div className="header-actions">
            <form
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                document.getElementById('menu')?.scrollIntoView({
                  behavior: 'smooth',
                });
              }}
            >
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tìm món ăn…"
                aria-label="Tìm món ăn"
              />
            </form>
            <a className="bag" href="#workflow">
              Cách gọi món
            </a>
          </div>
        </header>
        <section className="hero" id="home" aria-labelledby="hero-title">
          <div className="hero-photo">
            <Image
              src="/qrder-editorial/hero.jpg"
              alt="Minh họa không gian bàn ăn Việt với ánh sáng ấm"
              fill
              sizes="(max-aspect-ratio: 1672/941) 178vh, 100vw"
              priority
            />
          </div>
          <div className="hero-copy">
            <small>ẨM THỰC VIỆT NAM / QRDER</small>
            <h1 id="hero-title">
              Hương vị<em>của ký ức.</em>
            </h1>
            <p>Mỗi bữa ăn là một cuộc gặp gỡ với những điều thân thuộc.</p>
            <a className="cta" href="#story">
              Bắt đầu khám phá
            </a>
          </div>
          <div className="hero-index">
            <span />
            CUỘN ĐỂ KHÁM PHÁ
          </div>
        </section>
        <section id="story" className="story" aria-labelledby="story-title">
          <div className="story-frame">
            <div className="story-picture">
              <div className="story-image" />
              <article className="story-copy">
                <small>NGUỒN CỘI</small>
                <h2 id="story-title">
                  Từ căn bếp
                  <br />
                  <em>đến bàn ăn.</em>
                </h2>
                <div className="story-lines">
                  <p>
                    Từ <mark>hạt gạo</mark>, bếp lửa và những nguyên liệu gần
                    gũi.
                  </p>
                  <p>
                    Qua từng thế hệ, <mark>hương vị Việt</mark> được gìn giữ
                    trong mỗi bữa cơm.
                  </p>
                  <p>
                    Và mỗi bàn ăn trở thành nơi <mark>ký ức</mark> được tiếp
                    nối.
                  </p>
                </div>
              </article>
            </div>
          </div>
        </section>
        <FoodCarousel search={search} />
        <EditorialMiddle />
        <EditorialGallery />
        <EditorialCommitment />
      </div>
      <div
        className={`qrder-home${motionReady ? ' motion-ready' : ''}`}
        {...behindIntro}
      >
        <WorkflowSection />
      </div>
      <div className="editorial-content" {...behindIntro}>
        <EditorialClosing />
        <footer>
          <a className="brand" href="#home">
            qrder.
          </a>
          <div>
            <span>Hương vị Việt · Kết nối những bữa ăn</span>
            <p className="image-disclosure">
              Ảnh biên tập được tạo bằng AI, không phải ảnh nhà hàng hay món bán
              thực tế.
            </p>
          </div>
          <a href="#home">Về đầu trang ↑</a>
          <nav aria-label="Liên kết cuối trang">
            {navigation.slice(1).map(([href, label]) => (
              <Link key={href} href={href}>
                {label}
              </Link>
            ))}
          </nav>
        </footer>
      </div>
    </div>
  );
}
