'use client';

import { useMemo, useRef, useState } from 'react';
import { Bot, Send, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { useAssistantMessageMutation } from '@/app/queries/useAssistant';
import { useMeProfile } from '@/app/queries/useAccount';
import { AssistantResponseType } from '@/app/ValidationSchemas/assistant.schema';
import { HttpError } from '@/lib/http';
import { cn } from '@/lib/utils';

type Entry = { id: number; question: string } & (
  | { state: 'pending' }
  | { state: 'error'; message: string }
  | { state: 'done'; result: AssistantResponseType }
);

const MAX_MESSAGE_LENGTH = 2000;
const QUICK_PROMPTS = [
  'Trợ lý này làm được gì?',
  'Doanh thu thuần hôm nay so với hôm qua?',
  'Phân biệt doanh thu thuần và tổng tiền khách thanh toán?',
];

/**
 * Trợ lý tra cứu nội bộ, tách khỏi hộp thoại khách ↔ nhân viên.
 *
 * - Chỉ hiện khi tài khoản có quyền POST /assistant/messages (fail closed khi
 *   profile chưa tải xong).
 * - Không gửi branchId: backend tự lấy chi nhánh của tài khoản, sai chi nhánh sẽ
 *   bị server từ chối. Muốn xem chi nhánh khác, ADMIN dùng màn hình báo cáo.
 * - Không lưu lịch sử: đóng hộp thoại là lời nhắn biến mất, backend cũng không lưu.
 * - Câu trả lời render dạng text thuần (`whitespace-pre-line`), không HTML.
 */
export default function AssistantDialog({ className }: { className?: string }) {
  const { data: profile, isLoading: profileLoading } = useMeProfile();
  const mutation = useAssistantMessageMutation();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const [entries, setEntries] = useState<Entry[]>([]);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const nextId = useRef(1);

  const allowed = useMemo(() => {
    const permissions = profile?.payload?.role?.permissions;
    if (!permissions) return false;
    return permissions.some(
      (permission) =>
        permission.method?.toUpperCase() === 'POST' &&
        permission.path === '/assistant/messages',
    );
  }, [profile]);

  if (profileLoading || !allowed) return null;

  const submit = () => {
    const message = draft.trim();
    if (!message || mutation.isPending) return;
    const id = nextId.current++;
    setEntries((prev) => [
      ...prev,
      { id, question: message, state: 'pending' },
    ]);
    setDraft('');
    mutation.mutate(
      { message },
      {
        onSuccess: (response) => {
          const payload = response.payload;
          if (!payload) {
            setEntries((prev) =>
              prev.map((entry) =>
                entry.id === id
                  ? {
                      id,
                      question: entry.question,
                      state: 'error',
                      message: 'Trợ lý trả về dữ liệu rỗng.',
                    }
                  : entry,
              ),
            );
            return;
          }
          setEntries((prev) =>
            prev.map((entry) =>
              entry.id === id
                ? {
                    id,
                    question: entry.question,
                    state: 'done',
                    result: payload,
                  }
                : entry,
            ),
          );
        },
        onError: (error) => {
          const message =
            error instanceof HttpError
              ? (error.payload?.message ?? 'Không gọi được trợ lý.')
              : 'Không gọi được trợ lý.';
          setEntries((prev) =>
            prev.map((entry) =>
              entry.id === id
                ? { id, question: entry.question, state: 'error', message }
                : entry,
            ),
          );
        },
      },
    );
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) setTimeout(() => inputRef.current?.focus(), 0);
      }}
    >
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className={cn('h-9 w-9', className)}
          aria-label="Mở trợ lý AI"
          title="Trợ lý AI (tra cứu)"
        >
          <Bot className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="flex max-h-[85vh] w-[min(42rem,calc(100vw-2rem))] flex-col gap-3">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-left">
            <Bot className="h-4 w-4" /> Trợ lý tra cứu
            <Badge variant="outline" className="ml-auto mr-6 text-[10px]">
              không lưu hội thoại
            </Badge>
          </DialogTitle>
          <DialogDescription className="text-left text-xs">
            Chỉ tra doanh thu/top món theo quyền và hướng dẫn. Không đặt bàn,
            thu tiền, hoàn tiền hay sửa dữ liệu. Đừng nhập SĐT, tên khách, mã
            thanh toán hoặc API key.
          </DialogDescription>
        </DialogHeader>

        <div
          className="min-h-[10rem] flex-1 space-y-3 overflow-y-auto rounded-md border bg-muted/20 p-3"
          aria-live="polite"
        >
          {entries.length === 0 ? (
            <div className="flex flex-wrap gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <Button
                  key={prompt}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-auto whitespace-normal text-left text-xs"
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
            entries.map((entry) => (
              <div key={entry.id} className="space-y-2">
                <p className="ml-auto w-fit max-w-[90%] rounded-lg bg-primary px-3 py-2 text-sm text-primary-foreground">
                  {entry.question}
                </p>
                <div className="max-w-[95%] rounded-lg border bg-background px-3 py-2 text-sm">
                  {entry.state === 'pending' ? (
                    <span className="text-muted-foreground">Đang tra cứu…</span>
                  ) : entry.state === 'error' ? (
                    <span className="text-destructive">{entry.message}</span>
                  ) : (
                    <div className="space-y-2">
                      {/* Plain text only: backend text (including menu names) must never be rendered as HTML. */}
                      <p className="whitespace-pre-line">
                        {entry.result.answer}
                      </p>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                        <span>Phạm vi: {entry.result.scope.label}</span>
                        <span aria-hidden>·</span>
                        <span>{entry.result.model}</span>
                        {entry.result.budgetSource ? (
                          <>
                            <span aria-hidden>·</span>
                            <span>{entry.result.budgetSource}</span>
                          </>
                        ) : null}
                        {entry.result.sources.map((source) => (
                          <span key={source.id} title={source.path}>
                            · {source.title}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="flex items-end gap-2">
          <Textarea
            ref={inputRef}
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={2}
            placeholder="Hỏi về doanh thu hoặc cách dùng hệ thống…"
            className="min-h-[2.75rem] resize-none"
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
            <Send className="h-4 w-4" />
          </Button>
          {entries.length > 0 ? (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              onClick={() => setEntries([])}
              aria-label="Xoá nội dung hội thoại trên màn hình"
              disabled={mutation.isPending}
            >
              <X className="h-4 w-4" />
            </Button>
          ) : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
