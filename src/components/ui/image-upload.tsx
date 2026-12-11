'use client';

import * as React from 'react';
import { CloudUpload, ImagePlus, Loader2, X } from 'lucide-react';

import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';

/**
 * Ô chọn ảnh có xem trước, dựng theo mẫu REUI `c-empty-6`.
 *
 * Một chỗ duy nhất cho việc "chọn ảnh" trên toàn bộ màn quản lý: kéo-thả hoặc bấm để chọn, xem
 * trước ngay bằng blob URL (chưa cần upload), xoá từng ảnh. Trước đây mỗi form tự dựng một `<input
 * type="file">` ẩn + một nút mũi tên, không có xem trước, và mỗi nơi nhớ/không nhớ `revokeObjectURL`
 * một kiểu — rò rỉ bộ nhớ cho tới khi tải lại trang.
 *
 * Component **không** gọi API. Nó chỉ báo file cho người gọi (`onFilesChange` / `onRemove`), vì mỗi
 * màn upload một đích khác nhau (`/media/image/upload`, `/media/upload`) và thời điểm upload cũng
 * khác nhau (ngay khi chọn, hay lúc bấm Lưu).
 */
export type ImageUploadValue = {
  /** URL đã có trên hệ thống (ảnh cũ khi sửa) — không xoá được khỏi server ở đây. */
  url?: string;
  /** File người dùng vừa chọn, chưa upload. */
  file?: File;
};

export type ImageUploadProps = {
  /** Ảnh đang có: URL sẵn có và/hoặc file vừa chọn. */
  value?: ImageUploadValue[];
  /** File mới được chọn (đã lọc theo `accept`/`maxSizeMb`). */
  onFilesChange?: (files: File[]) => void;
  /** Xoá một ảnh theo vị trí trong `value`. */
  onRemove?: (index: number) => void;
  multiple?: boolean;
  maxFiles?: number;
  /** Dung lượng tối đa mỗi ảnh, tính bằng MB. */
  maxSizeMb?: number;
  accept?: string;
  disabled?: boolean;
  /** Đang upload lên server: hiện vòng xoay và chặn chọn thêm. */
  uploading?: boolean;
  /** Lỗi hiển thị dưới ô chọn (thường là lỗi BE trả về). */
  error?: string | null;
  /** Câu mô tả dưới tiêu đề; mặc định nói rõ kéo-thả và định dạng cho phép. */
  hint?: string;
  className?: string;
  id?: string;
};

const MIME_LABEL: Record<string, string> = {
  'image/*': 'PNG, JPG, WEBP',
};

/** Kích thước tối đa mặc định: 5MB, đúng bằng giới hạn BE đang áp cho ảnh món. */
const DEFAULT_MAX_MB = 5;

export function ImageUpload({
  value = [],
  onFilesChange,
  onRemove,
  multiple = false,
  maxFiles = 10,
  maxSizeMb = DEFAULT_MAX_MB,
  accept = 'image/*',
  disabled = false,
  uploading = false,
  error,
  hint,
  className,
  id,
}: ImageUploadProps) {
  const inputRef = React.useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = React.useState(false);
  const [localError, setLocalError] = React.useState<string | null>(null);
  // Blob URL do component này tạo ra, để thu hồi đúng lúc.
  const ownedUrls = React.useRef(new Set<string>());

  React.useEffect(() => {
    const urls = ownedUrls.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  const previews = React.useMemo(
    () =>
      value.map((item, index) => {
        if (item.url)
          return {
            src: item.url,
            name: item.file?.name ?? `Ảnh ${index + 1}`,
            owned: false,
          };
        if (item.file) {
          const src = URL.createObjectURL(item.file);
          ownedUrls.current.add(src);
          return { src, name: item.file.name, owned: true };
        }
        return { src: '', name: `Ảnh ${index + 1}`, owned: false };
      }),
    [value],
  );

  // Thu hồi URL của những file đã bị bỏ khỏi `value` (xoá ảnh, hoặc đã upload xong và thay bằng URL).
  React.useEffect(() => {
    const live = new Set(previews.filter((p) => p.owned).map((p) => p.src));
    ownedUrls.current.forEach((url) => {
      if (!live.has(url)) {
        URL.revokeObjectURL(url);
        ownedUrls.current.delete(url);
      }
    });
  }, [previews]);

  const room = multiple ? Math.max(maxFiles - value.length, 0) : 1;
  const full = room === 0;
  const blocked = disabled || uploading || full;

  function accept_(files: FileList | null) {
    if (!files?.length) return;
    setLocalError(null);
    const picked = Array.from(files);
    const wrongType = picked.filter((f) => !f.type.startsWith('image/'));
    const tooBig = picked.filter((f) => f.size > maxSizeMb * 1024 * 1024);
    if (wrongType.length) {
      setLocalError(
        `Chỉ nhận ảnh. Tệp không hợp lệ: ${wrongType.map((f) => f.name).join(', ')}`,
      );
      return;
    }
    if (tooBig.length) {
      setLocalError(
        `Ảnh vượt quá ${maxSizeMb}MB: ${tooBig.map((f) => f.name).join(', ')}`,
      );
      return;
    }
    const selected = multiple ? picked.slice(0, room) : picked.slice(0, 1);
    if (picked.length > selected.length) {
      setLocalError(
        `Chỉ chọn được thêm ${selected.length} ảnh (tối đa ${maxFiles}).`,
      );
    }
    onFilesChange?.(selected);
    // Cho phép chọn lại đúng tệp vừa xoá (input giữ nguyên value thì onChange không bắn lại).
    if (inputRef.current) inputRef.current.value = '';
  }

  const shownError = localError ?? error ?? null;
  const formatHint =
    hint ??
    `${MIME_LABEL[accept] ?? 'PNG, JPG, WEBP'} · tối đa ${maxSizeMb}MB mỗi ảnh`;

  return (
    <div className={cn('space-y-3', className)}>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept={accept}
        multiple={multiple}
        disabled={blocked}
        className="sr-only"
        onChange={(event) => accept_(event.target.files)}
      />

      {value.length > 0 && (
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {previews.map((preview, index) => (
            <li
              key={`${preview.src}-${index}`}
              className="group relative aspect-square overflow-hidden rounded-md border bg-muted"
            >
              {preview.src ? (
                // eslint-disable-next-line @next/next/no-img-element -- blob: preview cannot go through next/image
                <img
                  src={preview.src}
                  alt={preview.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="text-muted-foreground flex h-full items-center justify-center text-xs">
                  {preview.name}
                </span>
              )}
              {onRemove && (
                <Button
                  type="button"
                  size="icon-xs"
                  variant="destructive"
                  className="absolute end-1 top-1 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
                  onClick={() => onRemove(index)}
                  disabled={disabled || uploading}
                  aria-label={`Xoá ${preview.name}`}
                >
                  <X aria-hidden />
                </Button>
              )}
            </li>
          ))}
        </ul>
      )}

      {!full && (
        <Empty
          className={cn(
            'cursor-pointer border py-8 transition-colors',
            dragging ? 'border-primary bg-primary/5' : 'hover:bg-muted/40',
            blocked && 'pointer-events-none opacity-60',
          )}
          onClick={() => inputRef.current?.click()}
          onDragOver={(event) => {
            if (blocked) return;
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(event) => {
            event.preventDefault();
            setDragging(false);
            if (!blocked) accept_(event.dataTransfer.files);
          }}
          aria-busy={uploading || undefined}
        >
          <EmptyHeader>
            <EmptyMedia variant="icon">
              {uploading ? (
                <Loader2 className="animate-spin" aria-hidden />
              ) : (
                <CloudUpload aria-hidden />
              )}
            </EmptyMedia>
            <EmptyTitle>
              {uploading
                ? 'Đang tải ảnh lên…'
                : value.length > 0
                  ? 'Thêm ảnh'
                  : 'Tải ảnh lên'}
            </EmptyTitle>
            <EmptyDescription>
              {uploading
                ? 'Vui lòng đợi trong giây lát.'
                : 'Kéo thả ảnh vào đây, hoặc bấm để chọn.'}
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={blocked}
              onClick={(event) => {
                // Nút nằm trong vùng bấm của khung: chặn để không mở hộp chọn hai lần.
                event.stopPropagation();
                inputRef.current?.click();
              }}
            >
              <ImagePlus className="size-4" aria-hidden />
              Chọn ảnh
            </Button>
            <EmptyDescription className="text-xs">
              {formatHint}
            </EmptyDescription>
          </EmptyContent>
        </Empty>
      )}

      {shownError && (
        <p role="alert" className="text-destructive text-sm font-medium">
          {shownError}
        </p>
      )}
    </div>
  );
}

export default ImageUpload;
