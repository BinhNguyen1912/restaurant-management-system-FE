import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  chapters,
  chapterHref,
  certaintyLabels,
  claimLabels,
  getChapter,
} from '@/content/museum/chapters';
import { getLocaleFromCookies } from '@/i18n/server';

type PageProps = { params: { slug: string } };

/**
 * Trang phòng phải render theo cookie `locale` của từng người dùng, nên không được
 * prerender tĩnh: nếu tĩnh, bản build chụp ngôn ngữ mặc định và bản EN sẽ luôn ra
 * tiếng Việt dù người dùng đã chọn EN. Đây là lỗi do test trình duyệt bắt.
 */
export const dynamic = 'force-dynamic';

/** Màu nhãn luận điểm: truyền thuyết và tranh luận phải khác hẳn "có nguồn". */
const CLAIM_STYLES: Record<'legend' | 'disputed' | 'supported', string> = {
  legend:
    'bg-purple-100 text-purple-900 dark:bg-purple-900/40 dark:text-purple-100',
  disputed:
    'bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-100',
  supported:
    'bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-100',
};

export function generateMetadata({ params }: PageProps): Metadata {
  const chapter = getChapter(params.slug);
  if (!chapter) return { title: 'Bảo tàng | B’Restaurant' };
  const l = getLocaleFromCookies() === 'en' ? 'en' : 'vi';
  return {
    title: `${chapter.title[l]} — Bảo tàng ẩm thực | B’Restaurant`,
    description: chapter.lead[l],
  };
}

export default function MuseumChapterPage({ params }: PageProps) {
  const chapter = getChapter(params.slug);
  if (!chapter) notFound();

  const l = getLocaleFromCookies() === 'en' ? 'en' : 'vi';
  const previous = chapters[chapter.index - 2];
  const next = chapters[chapter.index];

  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-10 md:px-6">
      <nav
        className="mb-6 text-sm"
        aria-label={l === 'vi' ? 'Điều hướng bảo tàng' : 'Museum navigation'}
      >
        <Link
          className="underline underline-offset-4 hover:text-amber-700"
          href="/museum"
        >
          {l === 'vi' ? '← Tất cả các phòng' : '← All rooms'}
        </Link>
      </nav>

      <header>
        <p className="text-xs font-semibold uppercase tracking-widest text-amber-700 dark:text-amber-400">
          {l === 'vi'
            ? `Phòng ${chapter.index} / 8`
            : `Room ${chapter.index} / 8`}
        </p>
        <h1 className="mt-3 text-3xl font-bold md:text-4xl">
          {chapter.title[l]}
        </h1>
        <p className="mt-2 text-lg text-muted-foreground">
          {chapter.subtitle[l]}
        </p>
        <p className="mt-5 text-lg leading-8">{chapter.lead[l]}</p>
      </header>

      <figure className="mt-8 rounded-xl border p-5">
        {chapter.exhibit.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- ảnh CC0 tự lưu, không cần tối ưu hoá qua Next Image
          <img
            src={chapter.exhibit.image.src}
            alt={chapter.exhibit.image.alt[l]}
            loading="lazy"
            decoding="async"
            className="mx-auto h-auto w-full max-w-md rounded-lg"
          />
        ) : null}
        <figcaption className="mt-4">
          <p className="text-base font-semibold">{chapter.exhibit.title[l]}</p>
          <p className="mt-2 text-sm leading-6 text-muted-foreground">
            {chapter.exhibit.tombstone[l]}
          </p>
          {chapter.exhibit.image ? (
            <p className="mt-2 text-xs text-muted-foreground">
              {chapter.exhibit.image.credit[l]}
            </p>
          ) : null}
          <p className="mt-3 inline-flex rounded-full bg-muted px-3 py-1 text-xs font-medium">
            {certaintyLabels[chapter.exhibit.certainty][l]}
          </p>
        </figcaption>
      </figure>

      <div className="mt-8 space-y-5 leading-8">
        {chapter.body.map((paragraph, index) => (
          <div key={index}>
            {paragraph.claim ? (
              <p className="mb-1">
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${CLAIM_STYLES[paragraph.claim]}`}
                >
                  {claimLabels[paragraph.claim][l]}
                </span>
              </p>
            ) : null}
            <p>{paragraph[l]}</p>
          </div>
        ))}
      </div>

      <aside className="mt-8 rounded-xl border-l-4 border-amber-600 bg-muted/40 p-4">
        <p className="text-sm font-semibold">
          {l === 'vi' ? 'Điều chúng ta chưa biết' : 'What we don’t know'}
        </p>
        <p className="mt-1 text-sm leading-6">{chapter.unknown[l]}</p>
      </aside>

      {chapter.exhibit.sources.length > 0 ? (
        <section className="mt-6" aria-label={l === 'vi' ? 'Nguồn' : 'Sources'}>
          <h2 className="text-sm font-semibold">
            {l === 'vi' ? 'Nguồn của phòng này' : 'Sources for this room'}
          </h2>
          <ul className="mt-2 space-y-1 text-sm">
            {chapter.exhibit.sources.map((source) => (
              <li key={source}>
                <a
                  className="break-all underline underline-offset-4"
                  href={source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {source}
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {chapter.cta ? (
        <p className="mt-8">
          <Link
            href={chapter.cta.href}
            className="inline-flex rounded-lg bg-amber-600 px-5 py-3 font-semibold text-white transition-colors hover:bg-amber-700"
          >
            {chapter.cta.label[l]}
          </Link>
        </p>
      ) : null}

      <nav
        className="mt-10 flex justify-between gap-4 border-t pt-6 text-sm"
        aria-label={
          l === 'vi' ? 'Phòng trước và sau' : 'Previous and next room'
        }
      >
        {previous ? (
          <Link
            className="max-w-[45%] underline underline-offset-4"
            href={chapterHref(previous.slug)}
          >
            ← {previous.title[l]}
          </Link>
        ) : (
          <span />
        )}
        {next ? (
          <Link
            className="max-w-[45%] text-right underline underline-offset-4"
            href={chapterHref(next.slug)}
          >
            {next.title[l]} →
          </Link>
        ) : (
          <span />
        )}
      </nav>
    </article>
  );
}
