'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bot, GripHorizontal, Send, Trash2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useAssistantMessageMutation } from '@/app/queries/useAssistant';
import { useMeProfile } from '@/app/queries/useAccount';
import type { AssistantResponseType } from '@/app/ValidationSchemas/assistant.schema';
import { HttpError } from '@/lib/http';
import { cn } from '@/lib/utils';

/**
 * Trợ lý cá nhân dạng bong bóng nổi.
 *
 * Vì sao bong bóng chứ không phải icon trên header: người dùng vận hành đứng ở màn Bếp, Bàn ăn,
 * Đơn hàng — họ cần hỏi nhanh mà không phải quay về Dashboard. Bong bóng nằm trên mọi trang
 * `/manage`, kéo được tới chỗ không che số liệu, và nhớ vị trí giữa các lần tải trang.
 *
 * Quy ước an toàn giữ nguyên như bản trong `assistant-dialog.tsx`:
 * - Chỉ hiện khi tài khoản có `POST /assistant/messages` (fail closed khi profile đang tải).
 * - Không gửi role/user/branch từ client; server tự gán chi nhánh.
 * - `retry: false` — mỗi lần gửi tiêu budget, không bao giờ tự gửi lại.
 * - Không lưu hội thoại ở đâu cả; đóng/mở lại là mất.
 * - Câu trả lời render text thuần, không HTML.
 */

const POSITION_KEY = 'assistant-bubble-pos';
const SIZE = 56;
const EDGE = 12;
const PANEL_W = 380;
const PANEL_H = 540;

type Anchor = { x: number; y: number };

type Entry =
  | { id: number; role: 'user'; text: string }
  | { id: number; role: 'assistant'; result: AssistantResponseType }
  | { id: number; role: 'error'; text: string };

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), Math.max(min, max));

/** Góc dưới-phải mặc định; đọc vị trí đã lưu nếu có và còn nằm trong màn hình. */
function readSavedPosition(): Anchor | null {
  try {
    const raw = window.localStorage.getItem(POSITION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Anchor;
    if (typeof parsed?.x !== 'number' || typeof parsed?.y !== 'number')
      return null;
    const maxX = window.innerWidth - SIZE - EDGE;
    const maxY = window.innerHeight - SIZE - EDGE;
    if (
      parsed.x < EDGE ||
      parsed.y < EDGE ||
      parsed.x > maxX ||
      parsed.y > maxY
    )
      return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function AssistantBubble() {
  const { data: profile, isLoading: profileLoading } = useMeProfile();
  const mutation = useAssistantMessageMutation();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<Anchor | null>(null);
  const [dragging, setDragging] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [draft, setDraft] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const bubbleRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nextId = useRef(1);
  const dragState = useRef<{ dx: number; dy: number; moved: boolean } | null>(
    null,
  );

  const allowed = useMemo(() => {
    const permissions = profile?.payload?.role?.permissions;
    if (!permissions) return false;
    return permissions.some(
      (permission) =>
        permission.method?.toUpperCase() === 'POST' &&
        permission.path === '/assistant/messages',
    );
  }, [profile]);

  // Vị trí chỉ đọc được ở client; đặt mặc định góc dưới-phải.
  useEffect(() => {
    setPos(
      readSavedPosition() ?? {
        x: window.innerWidth - SIZE - EDGE - 8,
        y: window.innerHeight - SIZE - EDGE - 8,
      },
    );
  }, []);

  // Giữ bong bóng trong khung khi đổi kích thước cửa sổ / xoay máy.
  useEffect(() => {
    const onResize = () => {
      setPos((current) =>
        current
          ? {
              x: clamp(current.x, EDGE, window.innerWidth - SIZE - EDGE),
              y: clamp(current.y, EDGE, window.innerHeight - SIZE - EDGE),
            }
          : current,
      );
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (open) setTimeout(() => inputRef.current?.focus(), 50);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({
      top: scrollRef.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [entries, mutation.isPending]);

  const onPointerDown = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      if (event.button !== 0) return;
      const rect = bubbleRef.current?.getBoundingClientRect();
      if (!rect) return;
      dragState.current = {
        dx: event.clientX - rect.left,
        dy: event.clientY - rect.top,
        moved: false,
      };
      setDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    [],
  );

  const onPointerMove = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const state = dragState.current;
      if (!state) return;
      const x = clamp(
        event.clientX - state.dx,
        EDGE,
        window.innerWidth - SIZE - EDGE,
      );
      const y = clamp(
        event.clientY - state.dy,
        EDGE,
        window.innerHeight - SIZE - EDGE,
      );
      if (Math.abs(event.movementX) + Math.abs(event.movementY) > 1)
        state.moved = true;
      setPos({ x, y });
    },
    [],
  );

  const onPointerUp = useCallback(
    (event: React.PointerEvent<HTMLButtonElement>) => {
      const state = dragState.current;
      dragState.current = null;
      setDragging(false);
      event.currentTarget.releasePointerCapture?.(event.pointerId);
      if (!state) return;
      if (state.moved) {
        // Kéo thì chỉ lưu vị trí, KHÔNG mở chat (tránh bấm nhầm sau khi kéo).
        setPos((current) => {
          if (current) {
            try {
              window.localStorage.setItem(
                POSITION_KEY,
                JSON.stringify(current),
              );
            } catch {
              /* localStorage bị chặn (chế độ riêng tư) — vẫn dùng được trong phiên này */
            }
          }
          return current;
        });
      } else {
        setOpen((value) => !value);
      }
    },
    [],
  );

  if (profileLoading || !allowed || !pos) return null;

  const submit = () => {
    const text = draft.trim();
    if (!text || mutation.isPending) return;
    const id = nextId.current++;
    setEntries((prev) => [...prev, { id, role: 'user', text }]);
    setDraft('');
    mutation.mutate(
      { message: text },
      {
        onSuccess: (response) => {
          const payload = response.payload;
          if (!payload) {
            setEntries((prev) => [
              ...prev,
              {
                id: nextId.current++,
                role: 'error',
                text: 'Trợ lý trả về dữ liệu rỗng.',
              },
            ]);
            return;
          }
          setEntries((prev) => [
            ...prev,
            { id: nextId.current++, role: 'assistant', result: payload },
          ]);
        },
        onError: (error) => {
          const message =
            error instanceof HttpError
              ? (error.payload?.message ?? 'Không gọi được trợ lý.')
              : 'Không gọi được trợ lý.';
          setEntries((prev) => [
            ...prev,
            { id: nextId.current++, role: 'error', text: message },
          ]);
        },
      },
    );
  };

  /*
   * Panel KHÔNG được chồng lên bong bóng.
   *
   * Bản trước đặt panel cùng toạ độ bong bóng nên phần đầu panel (tiêu đề, tin nhắn đầu) bị chính
   * bong bóng che — người dùng thấy chữ bị đè. Cách sửa: panel chiếm phần màn hình phía TRÊN bong
   * bóng (nếu đủ chỗ), nếu không thì phía DƯỚI, và bề cao bị cắt đúng tại mép bong bóng.
   */
  const gap = 12;
  const panelWidth = Math.min(PANEL_W, window.innerWidth - EDGE * 2);
  const spaceAbove = pos.y - EDGE - gap;
  const spaceBelow = window.innerHeight - (pos.y + SIZE) - EDGE - gap;
  const placeAbove = spaceAbove >= 220 || spaceAbove >= spaceBelow;
  const maxHeight = Math.max(200, placeAbove ? spaceAbove : spaceBelow);
  const preferredHeight = Math.min(PANEL_H, maxHeight);
  const panelTop = placeAbove
    ? pos.y - gap - preferredHeight
    : pos.y + SIZE + gap;
  const panelStyle = {
    left: clamp(
      pos.x + SIZE / 2 - panelWidth / 2,
      EDGE,
      window.innerWidth - panelWidth - EDGE,
    ),
    top: clamp(panelTop, EDGE, window.innerHeight - preferredHeight - EDGE),
    width: panelWidth,
    height: preferredHeight,
  };

  return (
    <>
      {open ? (
        <div
          role="dialog"
          aria-label="Trợ lý cá nhân"
          className="fixed z-[70] flex flex-col overflow-hidden rounded-xl border bg-background shadow-2xl"
          style={panelStyle}
        >
          <header className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2">
            <GripHorizontal
              className="size-4 shrink-0 text-muted-foreground"
              aria-hidden
            />
            <span className="text-sm font-semibold">Trợ lý</span>
            <Badge variant="outline" className="text-[10px]">
              không lưu hội thoại
            </Badge>
            <div className="ml-auto flex items-center gap-1">
              {entries.length > 0 ? (
                <Button
                  type="button"
                  size="icon"
                  variant="ghost"
                  className="size-7"
                  onClick={() => setEntries([])}
                  disabled={mutation.isPending}
                  aria-label="Xoá nội dung đang hiện"
                >
                  <Trash2 className="size-3.5" />
                </Button>
              ) : null}
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="size-7"
                onClick={() => setOpen(false)}
                aria-label="Đóng trợ lý"
              >
                <X className="size-4" />
              </Button>
            </div>
          </header>

          <div
            ref={scrollRef}
            className="flex-1 space-y-3 overflow-y-auto p-3"
            aria-live="polite"
          >
            {entries.length === 0 ? (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  Hỏi về doanh thu, món bán chạy hoặc cách dùng hệ thống. Đừng
                  nhập SĐT, tên khách hay API key.
                </p>
                {[
                  'Trợ lý này làm được gì?',
                  'Doanh thu thuần hôm nay so với hôm qua?',
                  'Làm sao để chuyển bàn?',
                ].map((prompt) => (
                  <Button
                    key={prompt}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-auto w-full justify-start whitespace-normal text-left text-xs"
                    onClick={() => {
                      setDraft(prompt);
                      inputRef.current?.focus();
                    }}
                  >
                    {prompt}
                  </Button>
                ))}
              </div>
            ) : (
              entries.map((entry) =>
                entry.role === 'user' ? (
                  <p
                    key={entry.id}
                    className="ml-auto w-fit max-w-[85%] rounded-2xl rounded-br-sm bg-primary px-3 py-2 text-sm text-primary-foreground"
                  >
                    {entry.text}
                  </p>
                ) : entry.role === 'error' ? (
                  <p
                    key={entry.id}
                    className="w-fit max-w-[90%] rounded-2xl rounded-bl-sm border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
                  >
                    {entry.text}
                  </p>
                ) : (
                  <div key={entry.id} className="max-w-[92%] space-y-1">
                    <div className="w-fit rounded-2xl rounded-bl-sm border bg-muted/40 px-3 py-2 text-sm">
                      {/* Text thuần: tên món từ DB không bao giờ được render thành HTML. */}
                      <p className="whitespace-pre-line">
                        {entry.result.answer}
                      </p>
                    </div>
                    {/* Chỉ hiện phạm vi chi nhánh. Model và nguồn budget là chi tiết kỹ thuật,
                        người dùng quán không cần thấy. */}
                    <p className="text-[10px] text-muted-foreground">
                      {entry.result.scope.label}
                    </p>
                  </div>
                ),
              )
            )}
            {mutation.isPending ? (
              <p className="w-fit rounded-2xl rounded-bl-sm border bg-muted/40 px-3 py-2 text-sm text-muted-foreground">
                Đang tra cứu…
              </p>
            ) : null}
          </div>

          <div className="flex items-end gap-2 border-t p-2">
            <Textarea
              ref={inputRef}
              value={draft}
              maxLength={2000}
              rows={2}
              placeholder="Hỏi trợ lý…"
              className="min-h-[2.5rem] resize-none"
              disabled={mutation.isPending}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && !event.shiftKey) {
                  event.preventDefault();
                  submit();
                }
              }}
            />
            <Button
              type="button"
              size="icon"
              disabled={mutation.isPending || !draft.trim()}
              onClick={submit}
              aria-label="Gửi câu hỏi"
            >
              <Send className="size-4" />
            </Button>
          </div>
        </div>
      ) : null}

      {/*
        Bong bóng: `touch-none` là bắt buộc để kéo được trên điện thoại — thiếu nó trình duyệt
        nuốt thao tác kéo thành cuộn trang. `select-none` chặn bôi đen khi kéo nhanh.
      */}
      <button
        ref={bubbleRef}
        type="button"
        aria-label={open ? 'Đóng trợ lý AI' : 'Mở trợ lý AI'}
        aria-expanded={open}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        style={{ left: pos.x, top: pos.y }}
        className={cn(
          'fixed z-[61] flex size-14 touch-none select-none items-center justify-center rounded-full',
          'bg-gradient-to-br from-primary to-primary/80 text-primary-foreground shadow-lg ring-1 ring-black/5',
          'transition-transform hover:scale-105 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40',
          dragging ? 'cursor-grabbing scale-105' : 'cursor-grab',
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/assistant/robot.svg"
          alt=""
          width={34}
          height={34}
          draggable={false}
          className="pointer-events-none select-none"
        />
        {hovered && !dragging ? (
          <span
            className="pointer-events-none absolute -right-1 -top-1 flex size-5 items-center justify-center rounded-full bg-background text-foreground shadow ring-1 ring-border"
            aria-hidden
          >
            <X className="size-3" />
          </span>
        ) : null}
      </button>
    </>
  );
}
