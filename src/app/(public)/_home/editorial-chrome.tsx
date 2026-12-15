'use client';

import Link from 'next/link';
import { useEffect, useRef, type ReactNode } from 'react';
import './editorial.css';
import { useEditorialMotion } from './editorial-motion';

/**
 * The public site's editorial chrome, shared by `/` and the text pages linked from
 * it (`/about`, `/privacy-policy`, `/term-of-service`).
 *
 * Why one component instead of each page repeating the markup: the pill header,
 * palette and type scale are a single design, and the text pages used to carry a
 * separate Tailwind chrome, so moving between them read as two different products.
 * Everything is scoped under `.qrder-editorial`/`.editorial-content` in
 * `editorial.css`, so sharing it cannot leak into `/manage` or `/guest`.
 *
 * `homeAnchors` separates the two cases. On `/` the nav's own sections exist, so the
 * brand and the ordering button are in-page anchors; on a text page the same labels
 * must point at the homepage, otherwise the anchor is dead.
 */
export const editorialNavigation = [
  ['/', 'Trang chủ'],
  ['/booking', 'Đặt bàn'],
  ['/auth/login', 'Đăng nhập'],
  ['/privacy-policy', 'Chính sách bảo mật'],
  ['/term-of-service', 'Điều khoản dịch vụ'],
  ['/about', 'Giới thiệu'],
] as const;

/** The homepage's menu search; a text page has no menu to search. */
function EditorialSearch({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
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
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Tìm món ăn…"
        aria-label="Tìm món ăn"
      />
    </form>
  );
}

export function EditorialHeader({
  homeAnchors,
  search,
  onSearchChange,
}: {
  homeAnchors: boolean;
  /* Controlled from the page: the same query filters `FoodCarousel`'s dishes. */
  search?: string;
  onSearchChange?: (value: string) => void;
}) {
  return (
    <header className="editorial-header">
      <nav aria-label="Điều hướng chính">
        {editorialNavigation.map(([href, label]) => (
          <Link key={href} href={href}>
            {label}
          </Link>
        ))}
      </nav>
      <Link
        className="brand"
        href={homeAnchors ? '#home' : '/'}
        aria-label="Qrder, về đầu trang"
      >
        qrder<span>.</span>
      </Link>
      <div className="header-actions">
        {search !== undefined && onSearchChange && (
          <EditorialSearch value={search} onChange={onSearchChange} />
        )}
        <Link className="bag" href={homeAnchors ? '#workflow' : '/#workflow'}>
          Cách gọi món
        </Link>
      </div>
    </header>
  );
}

/**
 * Footer biên tập.
 *
 * Bản trước là một hàng `justify-content: space-between` gồm bốn thứ rời rạc (thương hiệu, một câu
 * giới thiệu + ghi chú ảnh AI, link "Về đầu trang", rồi một `<nav>` 5 link) cộng thêm nav đó tràn
 * xuống một hàng riêng. Kết quả: footer lặp LẠI đúng 5 link của thanh điều hướng ở đầu trang (chỉ
 * thiếu "Trang chủ"), xếp thành hai hàng không liên quan gì tới nhau — nhìn như header bị dán lần
 * thứ hai ở cuối trang, và ở màn 390px nó vỡ thành năm hàng lẻ.
 *
 * Bản này nhóm link theo mục đích (khám phá / nhà hàng / pháp lý) và đặt nhãn cho từng nhóm, nên
 * nó không còn là bản sao của nav: nav là "đi đâu", footer là "trang này có gì". Thương hiệu, câu
 * giới thiệu và ghi chú ảnh AI xuống hàng đáy cùng nút về đầu trang.
 *
 * Dùng chung cho `/` và các trang chữ, nên `homeAnchors` quyết định link trỏ trong trang hay về
 * trang chủ — giống `EditorialHeader`.
 */
export function EditorialFooter({ homeAnchors }: { homeAnchors: boolean }) {
  const home = homeAnchors ? '#' : '/#';
  const groups: { title: string; links: [string, string][] }[] = [
    {
      title: 'Khám phá',
      links: [
        [homeAnchors ? '#home' : '/', 'Trang chủ'],
        [`${home}story`, 'Nguồn cội'],
        [`${home}menu`, 'Thực đơn'],
        [`${home}workflow`, 'Cách gọi món'],
      ],
    },
    {
      title: 'Nhà hàng',
      links: [
        ['/booking', 'Đặt bàn'],
        ['/about', 'Giới thiệu'],
        ['/auth/login', 'Đăng nhập'],
      ],
    },
    {
      title: 'Pháp lý',
      links: [
        ['/privacy-policy', 'Chính sách bảo mật'],
        ['/term-of-service', 'Điều khoản dịch vụ'],
      ],
    },
  ];

  return (
    <footer className="editorial-footer">
      <div className="footer-top">
        <div className="footer-brand">
          <Link className="brand" href={homeAnchors ? '#home' : '/'}>
            qrder.
          </Link>
          <p>
            Hương vị Việt, kết nối những bữa ăn — từ căn bếp đến bàn ăn, mỗi lần
            gọi món là một câu chuyện.
          </p>
        </div>
        <nav className="footer-groups" aria-label="Liên kết cuối trang">
          {groups.map((group) => (
            <div className="footer-group" key={group.title}>
              <h2>{group.title}</h2>
              <ul>
                {group.links.map(([href, label]) => (
                  <li key={href + label}>
                    <Link href={href}>{label}</Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
      </div>
      <div className="footer-bottom">
        <p className="image-disclosure">
          Ảnh biên tập được tạo bằng AI, không phải ảnh nhà hàng hay món bán
          thực tế.
        </p>
        <a className="footer-top-link" href={homeAnchors ? '#home' : '/'}>
          Về đầu trang <span aria-hidden="true">↑</span>
        </a>
      </div>
    </footer>
  );
}

/**
 * Wraps a plain document in the editorial root, palette and reveal-on-scroll.
 *
 * The homepage composes the same pieces itself because it also owns the intro
 * overlay, hero, pinned story and the retained workflow module; everything the
 * motion hook does with a hero or story is already guarded against them missing.
 */
export default function EditorialChrome({ children }: { children: ReactNode }) {
  const rootRef = useRef<HTMLDivElement>(null);
  useEditorialMotion(rootRef);

  // Same reason as the homepage: `overflow-x: hidden` on body breaks `sticky`.
  useEffect(() => {
    document.body.classList.add('qrder-home-body');
    return () => document.body.classList.remove('qrder-home-body');
  }, []);

  // The pill header is fixed and wraps onto a second row under 1100px, so the text
  // pages reserve its measured height rather than a guessed constant.
  useEffect(() => {
    const header =
      rootRef.current?.querySelector<HTMLElement>('.editorial-header');
    if (!header) return;
    const apply = () => {
      rootRef.current?.style.setProperty(
        '--editorial-header-height',
        `${header.offsetHeight}px`,
      );
    };
    apply();
    const observer = new ResizeObserver(apply);
    observer.observe(header);
    window.addEventListener('resize', apply);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', apply);
    };
  }, []);

  return (
    <div ref={rootRef} className="qrder-editorial">
      <div className="editorial-content">
        <EditorialHeader homeAnchors={false} />
        {children}
        <EditorialFooter homeAnchors={false} />
      </div>
    </div>
  );
}
