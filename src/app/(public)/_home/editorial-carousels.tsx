'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useGetProducts } from '@/app/queries/useProducts';
import { Photo } from './editorial-sections';
import { scrollRail, useRailDrag } from './editorial-motion';

const illustrations = [
  {
    file: 'pho.jpg',
    name: 'Phở bò',
    description: 'Nước dùng thơm, bánh phở mềm.',
  },
  {
    file: 'bun.jpg',
    name: 'Bún chả',
    description: 'Thịt nướng, bún và rau thơm.',
  },
  {
    file: 'xao.jpg',
    name: 'Bánh xèo',
    description: 'Vỏ vàng giòn, hương vị thân quen.',
  },
  {
    file: 'chef.jpg',
    name: 'Từ bàn tay người nấu',
    description: 'Chăm chút từ những điều giản dị.',
  },
];

export function FoodCarousel({ search }: { search: string }) {
  const { data, isLoading, isError, refetch } = useGetProducts();
  const railRef = useRef<HTMLDivElement>(null);
  const drag = useRailDrag();
  const [progress, setProgress] = useState(0);
  const products = (data?.payload?.data ?? []).filter(
    (product) => product.status === 'ACTIVE',
  );
  const query = search.trim().toLocaleLowerCase('vi');
  const matches = products.filter((product) =>
    product.name.toLocaleLowerCase('vi').includes(query),
  );
  const editorial = illustrations.filter((item) =>
    item.name.toLocaleLowerCase('vi').includes(query),
  );
  const realMenu = products.length > 0;

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) return;
    const update = () =>
      setProgress(
        rail.scrollWidth <= rail.clientWidth
          ? 1
          : rail.scrollLeft / (rail.scrollWidth - rail.clientWidth),
      );
    const observer = new ResizeObserver(update);
    observer.observe(rail);
    update();
    return () => observer.disconnect();
  }, [data, search]);

  const move = (direction: number) => {
    const rail = railRef.current;
    if (rail)
      scrollRail(rail, rail.scrollLeft + direction * rail.clientWidth * 0.7);
  };
  return (
    <section id="menu" className="menu" aria-labelledby="menu-title">
      <div className="section-heading reveal">
        <div>
          <small>THỰC ĐƠN / KHÁM PHÁ</small>
          <h2 id="menu-title">
            Những vị <em>thân quen.</em>
          </h2>
        </div>
        <div className="controls">
          <button
            type="button"
            aria-label="Món trước"
            onClick={() => move(-1)}
            disabled={progress <= 0}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Món tiếp"
            onClick={() => move(1)}
            disabled={progress >= 0.99}
          >
            →
          </button>
        </div>
      </div>
      <p className="menu-note" role="status">
        {isLoading
          ? 'Đang tải thực đơn…'
          : realMenu
            ? 'Món ăn từ thực đơn hiện tại. Quét mã QR tại bàn để xem lựa chọn và gọi món.'
            : isError
              ? 'Chưa thể tải thực đơn. Các hình bên dưới chỉ minh họa văn hóa ẩm thực, không phải món đang bán.'
              : 'Thực đơn đang được cập nhật. Các hình bên dưới là minh họa ẩm thực, không phải món đang bán.'}
        {isError && (
          <button
            type="button"
            className="text-action"
            onClick={() => void refetch()}
          >
            Thử tải lại
          </button>
        )}
      </p>
      {/*
       * Vùng cuộn bằng phím mũi tên nên phải nhận được focus — đây là "scrollable region" đúng
       * chuẩn ARIA APG: `role="region"` + `tabIndex=0` + phím mũi tên. ESLint `jsx-a11y` không có
       * khái niệm "scrollable region" nên báo `no-noninteractive-element-interactions`; đây là giới
       * hạn của rule, không phải lỗi thật. Tắt rule ở đúng ba dòng này thay vì đổi role thành thứ
       * sai nghĩa (`group`/`application`) chỉ để lọt lint.
       */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        ref={railRef}
        className="rail"
        role="region"
        aria-label="Danh sách món — dùng phím mũi tên để cuộn"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        {...drag}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            move(event.key === 'ArrowLeft' ? -1 : 1);
          }
          if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            scrollRail(
              railRef.current,
              event.key === 'Home' ? 0 : event.currentTarget.scrollWidth,
            );
          }
        }}
        onScroll={(event) => {
          const rail = event.currentTarget;
          setProgress(
            rail.scrollWidth <= rail.clientWidth
              ? 1
              : rail.scrollLeft / (rail.scrollWidth - rail.clientWidth),
          );
        }}
      >
        {realMenu
          ? matches.map((product) => (
              <article className="dish" key={product.id}>
                <div className="photo">
                  {product.images[0] ? (
                    <Image
                      src={product.images[0]}
                      alt={product.name}
                      width={640}
                      height={640}
                      sizes="(max-width: 700px) 76vw, 33vw"
                      unoptimized
                      draggable={false}
                    />
                  ) : (
                    <span className="image-unavailable">Ảnh đang cập nhật</span>
                  )}
                </div>
                <h3>{product.name}</h3>
                <p>Từ thực đơn nhà hàng</p>
                <div className="dish-bottom">
                  <strong>
                    {new Intl.NumberFormat('vi-VN', {
                      style: 'currency',
                      currency: 'VND',
                    }).format(product.basePrice)}
                  </strong>
                  <span>Giá tham khảo</span>
                </div>
              </article>
            ))
          : editorial.map((item) => (
              <article className="dish" key={item.file}>
                <div className="photo">
                  <Photo file={item.file} alt={`Minh họa ${item.name}`} />
                </div>
                <h3>{item.name}</h3>
                <p>{item.description}</p>
                <small>ẢNH MINH HỌA · KHÔNG BÁN TẠI ĐÂY</small>
              </article>
            ))}
      </div>
      {(realMenu ? matches.length === 0 : editorial.length === 0) && (
        <p role="status">Không tìm thấy món phù hợp với “{search}”.</p>
      )}
      <div className="line" aria-hidden="true">
        <i style={{ width: `${35 + 65 * progress}%` }} />
      </div>
    </section>
  );
}

const gallery = [
  ['hero.jpg', 'Không gian bàn ăn'],
  ['chef.jpg', 'Bàn tay người đầu bếp'],
  ['story.jpg', 'Căn bếp truyền thống'],
  ['pho.jpg', 'Hương phở Việt'],
  ['bun.jpg', 'Hương vị bún chả'],
  ['xao.jpg', 'Bánh xèo vàng giòn'],
] as const;

export function EditorialGallery() {
  const mainRef = useRef<HTMLDivElement>(null);
  const thumbsRef = useRef<HTMLDivElement>(null);
  const drag = useRailDrag();
  const [selected, setSelected] = useState(0);
  const selectedRef = useRef(0);
  useEffect(() => {
    selectedRef.current = selected;
  }, [selected]);
  const select = (index: number) => {
    const rail = mainRef.current;
    if (rail) {
      markAnimating();
      scrollRail(
        rail,
        Math.max(0, Math.min(gallery.length - 1, index)) * rail.clientWidth,
      );
    }
  };
  /**
   * Có đang chạy cuộn mượt do `select` không.
   *
   * Cần vì `ResizeObserver` bên dưới nhảy `instant` về `selectedRef.current`; nếu nó bắn GIỮA lúc
   * đang cuộn mượt (ảnh vừa decode xong làm đổi kích thước, đúng lúc bấm “Ảnh tiếp theo”) thì nó
   * kéo rail về chỗ cũ và cú bấm coi như mất. Đây là race thật của trang, không phải của test.
   */
  const animatingRef = useRef(false);
  const scrollTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const markAnimating = () => {
    animatingRef.current = true;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    // Cuộn mượt của trình duyệt không có sự kiện “xong”; 500ms là trên mức quan sát được.
    scrollTimeoutRef.current = setTimeout(() => {
      animatingRef.current = false;
    }, 500);
  };
  useEffect(
    () => () => {
      if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    },
    [],
  );
  useEffect(() => {
    const thumbs = thumbsRef.current;
    const button = thumbs?.children[selected] as HTMLElement | undefined;
    if (thumbs && button)
      scrollRail(
        thumbs,
        button.offsetLeft -
          thumbs.offsetLeft -
          (thumbs.clientWidth - button.clientWidth) / 2,
      );
  }, [selected]);
  useEffect(() => {
    const rail = mainRef.current;
    if (!rail) return;
    // Keep the selected slide on resize without animating through its neighbours.
    //
    // Bỏ qua khi đang có cú cuộn mượt từ `select`: ảnh decode xong làm rail đổi kích thước, và
    // nhảy `instant` về `selectedRef.current` GIỮA lúc đó sẽ kéo rail về chỗ cũ — cú bấm mất.
    const observer = new ResizeObserver(() => {
      if (animatingRef.current) return;
      rail.scrollTo({
        left: selectedRef.current * rail.clientWidth,
        behavior: 'instant',
      });
    });
    observer.observe(rail);
    return () => observer.disconnect();
  }, []);

  return (
    <section id="gallery" className="gallery">
      <small>NHỮNG KHOẢNH KHẮC / ẢNH MINH HỌA</small>
      <h2 className="reveal">
        Từng góc nhỏ,
        <br />
        <em>từng câu chuyện.</em>
      </h2>
      {/* Cùng lý do như băng chuyền món ở trên: scrollable region đúng chuẩn ARIA APG. */}
      {/* eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions */}
      <div
        className="gallery-carousel reveal"
        role="region"
        aria-label="Khoảnh khắc Qrder — ảnh minh họa"
        aria-roledescription="băng chuyền ảnh"
        // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
        tabIndex={0}
        onKeyDown={(event) => {
          if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
            event.preventDefault();
            select(selected + (event.key === 'ArrowLeft' ? -1 : 1));
          }
          if (event.key === 'Home' || event.key === 'End') {
            event.preventDefault();
            select(event.key === 'Home' ? 0 : gallery.length - 1);
          }
        }}
      >
        <div
          ref={mainRef}
          className="gallery-main"
          {...drag}
          onScroll={(event) => {
            const rail = event.currentTarget;
            setSelected(
              Math.round(rail.scrollLeft / Math.max(1, rail.clientWidth)),
            );
          }}
        >
          {gallery.map(([file, label], index) => (
            <div
              className="gallery-slide"
              key={file}
              role="group"
              aria-roledescription="slide"
              aria-label={`${index + 1} / ${gallery.length}: ${label}`}
            >
              <Photo file={file} alt={`Minh họa: ${label}`} />
            </div>
          ))}
        </div>
        <div className="gallery-overlay">
          <div className="gallery-info">
            <span
              className="gallery-caption"
              aria-live="polite"
              aria-atomic="true"
            >
              {gallery[selected]?.[1]}
            </span>
            <div className="gallery-controls">
              <button
                type="button"
                aria-label="Ảnh trước"
                disabled={selected === 0}
                onClick={() => select(selected - 1)}
              >
                ‹
              </button>
              <span>{String(selected + 1).padStart(2, '0')} / 06</span>
              <button
                type="button"
                aria-label="Ảnh tiếp theo"
                disabled={selected === gallery.length - 1}
                onClick={() => select(selected + 1)}
              >
                ›
              </button>
            </div>
          </div>
          <div ref={thumbsRef} className="gallery-thumbs">
            {gallery.map(([file, label], index) => (
              <button
                type="button"
                className="gallery-thumb"
                key={file}
                aria-label={`Xem ${label}`}
                aria-current={selected === index ? 'true' : 'false'}
                onClick={() => select(index)}
              >
                <Photo file={file} alt="" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
