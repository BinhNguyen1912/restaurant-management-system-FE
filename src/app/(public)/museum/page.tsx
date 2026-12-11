import Link from 'next/link';
import type { Metadata } from 'next';
import {
  chapters,
  chapterHref,
  certaintyLabels,
} from '@/content/museum/chapters';
import { getLocaleFromCookies } from '@/i18n/server';

/**
 * Tiêu đề phải theo ngôn ngữ người đọc, giống trang từng phòng. Trước đây là hằng
 * số tiếng Việt nên tab trình duyệt và kết quả tìm kiếm vẫn ra tiếng Việt khi người
 * dùng chọn EN.
 */
export function generateMetadata(): Metadata {
  const english = getLocaleFromCookies() === 'en';
  return {
    title: english
      ? 'Vietnamese food museum | B’Restaurant'
      : 'Bảo tàng ẩm thực Việt Nam | B’Restaurant',
    description: english
      ? 'Eight rooms telling Vietnamese food history through sourced objects, each labelled with the certainty of its claims.'
      : 'Tám phòng kể chuyện ẩm thực Việt qua hiện vật có nguồn, kèm nhãn mức độ chắc chắn của từng nhận định.',
  };
}

export default function MuseumIndexPage() {
  const locale = getLocaleFromCookies();
  const l = locale === 'en' ? 'en' : 'vi';

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-12 md:px-6">
      <header className="mb-10">
        <p className="text-sm font-medium uppercase tracking-widest text-amber-700 dark:text-amber-400">
          {l === 'vi' ? 'Bảo tàng ẩm thực' : 'A food museum'}
        </p>
        <h1 className="mt-3 text-3xl font-bold md:text-5xl">
          {l === 'vi'
            ? 'Ẩm thực Việt Nam qua hiện vật'
            : 'Vietnamese food, told through objects'}
        </h1>
        <p className="mt-4 max-w-3xl leading-8 text-muted-foreground">
          {l === 'vi'
            ? 'Tám phòng dưới đây là tám chủ đề, không phải tám thời kỳ nối tiếp. Mỗi phòng mở bằng một hiện vật có nguồn và ghi rõ mức độ chắc chắn của từng nhận định: đã xác minh, có nguồn cần lưu ý, truyền thuyết, đang tranh luận, hoặc chưa xác minh.'
            : 'The eight rooms below are themes, not eight consecutive periods. Each opens with a sourced object and labels the certainty of every claim: verified, qualified, legend, disputed, or unverified.'}
        </p>
      </header>

      <ol className="grid gap-4 md:grid-cols-2">
        {chapters.map((chapter) => (
          <li key={chapter.slug}>
            <Link
              href={chapterHref(chapter.slug)}
              className="group flex h-full flex-col rounded-xl border p-5 transition-colors hover:border-amber-600 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <span className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                {l === 'vi'
                  ? `Phòng ${chapter.index}`
                  : `Room ${chapter.index}`}
              </span>
              <span className="mt-2 text-xl font-bold group-hover:text-amber-700 dark:group-hover:text-amber-400">
                {chapter.title[l]}
              </span>
              <span className="mt-1 text-sm font-medium text-muted-foreground">
                {chapter.subtitle[l]}
              </span>
              <span className="mt-3 text-sm leading-6">{chapter.lead[l]}</span>
              <span className="mt-4 inline-flex w-fit rounded-full bg-muted px-3 py-1 text-xs font-medium">
                {certaintyLabels[chapter.exhibit.certainty][l]}
              </span>
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
