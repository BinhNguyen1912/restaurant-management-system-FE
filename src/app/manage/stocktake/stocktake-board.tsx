'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { History, RefreshCw } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import {
  useCancelStocktake,
  useCloseStocktake,
  useGetStocktake,
  useGetStocktakes,
  useOpenStocktake,
  useRecordCounts,
} from '@/app/queries/useStocktake';
import {
  StockVarianceReasonType,
  StocktakeLineType,
} from '@/apiRequest/stocktake';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';
import { Loading, Skeleton, SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';

const REASONS: { value: StockVarianceReasonType; label: string }[] = [
  { value: 'LOST', label: 'Mất' },
  { value: 'DAMAGED', label: 'Hỏng' },
  { value: 'BROKEN', label: 'Đổ vỡ' },
  { value: 'WRONG_ENTRY', label: 'Nhập sai' },
];

type Draft = {
  counted: string;
  reason: StockVarianceReasonType | '';
  note: string;
};

const toNumber = (value: string | number | null | undefined) =>
  Number(value ?? 0);

const fmtQty = (value: number | null | undefined) =>
  value === null || value === undefined
    ? '—'
    : new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(
        value,
      );

const statusLabel: Record<string, string> = {
  OPEN: 'Đang mở',
  CLOSED: 'Đã chốt',
  CANCELLED: 'Đã huỷ',
};

/**
 * Bảng kiểm kê của chi nhánh đang làm việc.
 *
 * Chênh lệch hiện trên bảng là **tạm tính so với tồn lúc mở phiên** — con số có hiệu lực lại được
 * tính ở BE **tại lúc chốt**, sau khi trừ phần đã bán trong lúc kiểm kê. Vì vậy một dòng có thể
 * "không lệch" trên màn hình mà vẫn bị BE đòi lý do khi chốt; màn hình xử lý đúng ca đó: BE trả
 * `ingredientIds` của các dòng thiếu lý do và ta tô đỏ đúng những dòng ấy.
 */
export default function StocktakeBoard({ branchId }: { branchId?: number }) {
  const { t } = useI18n();

  const {
    data: openList,
    isLoading: isLoadingOpen,
    refetch: refetchOpen,
  } = useGetStocktakes({ status: 'OPEN', branchId, limit: 1 });
  const openSessionId = openList?.data?.[0]?.id ?? 0;
  const {
    data: session,
    isLoading: isLoadingSession,
    refetch: refetchDetail,
  } = useGetStocktake(openSessionId);
  const {
    data: history,
    isLoading: isLoadingHistory,
    refetch: refetchHistory,
  } = useGetStocktakes({ branchId, limit: 8 });

  const openMutation = useOpenStocktake();
  const countsMutation = useRecordCounts();
  const closeMutation = useCloseStocktake();
  const cancelMutation = useCancelStocktake();

  const [note, setNote] = useState('');
  const [draft, setDraft] = useState<Record<number, Draft>>({});
  const [missingReason, setMissingReason] = useState<number[]>([]);
  const [closed, setClosed] = useState<StocktakeLineType[] | null>(null);
  const [busy, setBusy] = useState(false);

  // Nạp số đếm từ server; giữ nguyên dòng đang gõ dở (không nuốt số người dùng vừa nhập)
  useEffect(() => {
    if (!session) {
      setDraft({});
      return;
    }
    setDraft((prev) => {
      const next: Record<number, Draft> = {};
      for (const line of session.lines) {
        next[line.ingredientId] = prev[line.ingredientId] ?? {
          counted: line.countedQty === null ? '' : String(line.countedQty),
          reason: line.reason ?? '',
          note: line.note ?? '',
        };
      }
      return next;
    });
  }, [session]);

  const countedCount = useMemo(
    () =>
      session?.lines.filter(
        (line) => (draft[line.ingredientId]?.counted ?? '') !== '',
      ).length ?? 0,
    [session, draft],
  );

  const openSession = async () => {
    if (!branchId) {
      toast.error(t('Chọn chi nhánh trước khi mở phiên kiểm kê'));
      return;
    }
    setBusy(true);
    try {
      await openMutation.mutateAsync({
        branchId,
        note: note.trim() || undefined,
      });
      setNote('');
      setClosed(null);
      setMissingReason([]);
      toast.success(t('Đã mở phiên kiểm kê: tồn sổ lúc mở đã được chụp'));
      await refetchOpen();
      await refetchHistory();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const saveCounts = async () => {
    if (!session) return;
    const lines = session.lines
      .map((line) => ({ line, item: draft[line.ingredientId] }))
      .filter(({ item }) => item !== undefined && item.counted.trim() !== '')
      .map(({ line, item }) => ({
        ingredientId: line.ingredientId,
        countedQty: Number(item.counted),
        reason: item.reason === '' ? undefined : item.reason,
        note: item.note.trim() === '' ? undefined : item.note.trim(),
      }));
    if (lines.length === 0) {
      toast.error(t('Chưa nhập số đếm nào'));
      return;
    }
    setBusy(true);
    try {
      await countsMutation.mutateAsync({ id: session.id, lines });
      toast.success(t('Đã lưu số đếm'));
      await refetchDetail();
      await refetchOpen();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const closeSession = async () => {
    if (!session) return;
    setBusy(true);
    try {
      const result = await closeMutation.mutateAsync({
        id: session.id,
        note: note.trim() || undefined,
      });
      setClosed(result.lines);
      setMissingReason([]);
      setDraft({});
      toast.success(
        t('Chốt phiên xong: tồn kho bằng số đếm và đã ghi bút toán điều chỉnh'),
      );
      await refetchOpen();
      await refetchHistory();
    } catch (error) {
      // `http` đã dịch `payload.message` sang câu hiển thị, nên nhận diện bằng `ingredientIds`:
      // chỉ lỗi "dòng lệch thiếu lý do" mới kèm danh sách dòng cần khai lý do.
      const payload = (
        error as { payload?: { message?: string; ingredientIds?: number[] } }
      ).payload;
      const ids = payload?.ingredientIds ?? [];
      if (ids.length > 0) {
        setMissingReason(ids);
        toast.error(
          t('{count} dòng lệch chưa có lý do — chọn lý do rồi chốt lại', {
            count: ids.length,
          }),
        );
      } else {
        toast.error(getApiErrorMessage(error));
      }
    } finally {
      setBusy(false);
    }
  };

  const cancelSession = async () => {
    if (!session) return;
    setBusy(true);
    try {
      await cancelMutation.mutateAsync(session.id);
      setDraft({});
      setClosed(null);
      toast.success(t('Đã huỷ phiên kiểm kê, tồn kho không đổi'));
      await refetchOpen();
      await refetchHistory();
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const refresh = async () => {
    await Promise.all([refetchOpen(), refetchDetail(), refetchHistory()]);
  };

  const lineOfDraft = (line: StocktakeLineType): Draft =>
    draft[line.ingredientId] ?? { counted: '', reason: '', note: '' };

  const hintDiff = (line: StocktakeLineType) => {
    const item = draft[line.ingredientId];
    if (!item || item.counted.trim() === '') return null;
    const counted = Number(item.counted);
    if (Number.isNaN(counted)) return null;
    return counted - line.bookQtyAtOpen;
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4 space-y-0">
        <div className="space-y-1">
          <CardTitle>
            <T>Kiểm kê kho</T>
          </CardTitle>
          <CardDescription>
            <T>
              Đếm thực tế, ghi lý do chênh lệch, chốt phiên để điều chỉnh tồn và
              ghi sổ
            </T>
          </CardDescription>
        </div>
        <Button variant="outline" size="sm" onClick={refresh} disabled={busy}>
          <RefreshCw className="mr-2 h-4 w-4" />
          <T>Làm mới</T>
        </Button>
      </CardHeader>
      <CardContent className="space-y-6">
        {(isLoadingOpen || isLoadingSession) && !session ? (
          <Loading className="grid gap-3" label={t('Đang tải phiên kiểm kê…')}>
            <Skeleton width="40%" height={20} />
            <Skeleton height={220} radius={12} />
          </Loading>
        ) : !session ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              <T>
                Chưa có phiên kiểm kê nào đang mở. Mở phiên sẽ chụp tồn sổ hiện
                tại của mọi nguyên liệu.
              </T>
            </p>
            <div className="space-y-1">
              <Label htmlFor="stocktake-note">
                <T>Ghi chú phiên (không bắt buộc)</T>
              </Label>
              <Textarea
                id="stocktake-note"
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={t('Ví dụ: kiểm kê cuối ca sáng')}
              />
            </div>
            <Button
              data-testid="stocktake-open"
              onClick={openSession}
              disabled={busy}
            >
              <T>Mở phiên kiểm kê</T>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border p-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-semibold">
                    {session.code}
                  </span>
                  <Badge variant="secondary">{t('Đang mở')}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {t('Mở lúc')}:{' '}
                  {new Date(session.openedAt).toLocaleString('vi-VN')} ·{' '}
                  {t('Đã đếm {counted}/{total} dòng', {
                    counted: countedCount,
                    total: session.lines.length,
                  })}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button
                  data-testid="stocktake-save"
                  variant="outline"
                  size="sm"
                  onClick={saveCounts}
                  disabled={busy}
                >
                  <T>Lưu số đếm</T>
                </Button>
                <Button
                  data-testid="stocktake-close"
                  size="sm"
                  onClick={closeSession}
                  disabled={busy}
                >
                  <T>Chốt phiên</T>
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={cancelSession}
                  disabled={busy}
                >
                  <T>Huỷ phiên</T>
                </Button>
              </div>
            </div>

            <p className="rounded-md bg-muted px-3 py-2 text-xs text-muted-foreground">
              <T>
                Chênh lệch chính thức được tính tại lúc chốt, sau khi trừ phần
                đã bán trong lúc kiểm kê — nên một dòng có thể hiện lệch dù số
                đếm bằng tồn lúc mở.
              </T>
            </p>

            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>
                      <T>Nguyên liệu</T>
                    </TableHead>
                    <TableHead className="w-16">
                      <T>Đơn vị</T>
                    </TableHead>
                    <TableHead className="w-28 text-right">
                      <T>Tồn sổ lúc mở</T>
                    </TableHead>
                    <TableHead className="w-32">
                      <T>Số đếm thực tế</T>
                    </TableHead>
                    <TableHead className="w-40">
                      <T>Lý do lệch</T>
                    </TableHead>
                    <TableHead className="w-28 text-right">
                      <T>Lệch tạm tính</T>
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {session.lines.map((line) => {
                    const item = lineOfDraft(line);
                    const diff = hintDiff(line);
                    const needsReason = missingReason.includes(
                      line.ingredientId,
                    );
                    return (
                      <TableRow
                        key={line.ingredientId}
                        data-testid={`line-${line.ingredientId}`}
                        className={needsReason ? 'bg-destructive/10' : ''}
                      >
                        <TableCell className="font-medium">
                          {line.ingredient.name}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {line.ingredient.unitId}
                        </TableCell>
                        <TableCell className="text-right tabular-nums">
                          {fmtQty(line.bookQtyAtOpen)}
                        </TableCell>
                        <TableCell>
                          <Input
                            data-testid={`count-${line.ingredientId}`}
                            inputMode="decimal"
                            className="h-8 text-right"
                            value={item.counted}
                            onChange={(event) =>
                              setDraft((prev) => ({
                                ...prev,
                                [line.ingredientId]: {
                                  ...item,
                                  counted: event.target.value,
                                },
                              }))
                            }
                            placeholder="—"
                          />
                        </TableCell>
                        <TableCell>
                          <select
                            data-testid={`reason-${line.ingredientId}`}
                            className="h-8 w-full rounded-md border bg-background px-2 text-sm"
                            value={item.reason}
                            onChange={(event) =>
                              setDraft((prev) => ({
                                ...prev,
                                [line.ingredientId]: {
                                  ...item,
                                  reason: event.target.value as
                                    | StockVarianceReasonType
                                    | '',
                                },
                              }))
                            }
                          >
                            <option value="">{t('Chọn lý do')}</option>
                            {REASONS.map((reason) => (
                              <option key={reason.value} value={reason.value}>
                                {t(reason.label)}
                              </option>
                            ))}
                          </select>
                        </TableCell>
                        <TableCell
                          className={`text-right tabular-nums ${diff && diff !== 0 ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}
                        >
                          {diff === null ? '—' : fmtQty(diff)}
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          </div>
        )}

        {closed && (
          <div
            data-testid="stocktake-result"
            className="space-y-2 rounded-lg border p-3"
          >
            <p className="text-sm font-semibold">
              <T>Kết quả vừa chốt</T>
            </p>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <T>Nguyên liệu</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Tồn sổ lúc chốt</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Số đếm</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Chênh lệch</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Giá trị điều chỉnh</T>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {closed.map((line) => (
                  <TableRow key={line.ingredientId}>
                    <TableCell>{line.ingredient.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(line.bookQtyAtClose)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(line.countedQty)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(line.variance)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(toNumber(line.adjustmentValue))}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}

        <div className="space-y-2">
          <p className="flex items-center gap-2 text-sm font-semibold">
            <History className="h-4 w-4" />
            <T>Lịch sử kiểm kê</T>
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>
                  <T>Mã phiên</T>
                </TableHead>
                <TableHead>
                  <T>Mở lúc</T>
                </TableHead>
                <TableHead>
                  <T>Trạng thái</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Số dòng lệch</T>
                </TableHead>
                <TableHead className="text-right">
                  <T>Bút toán</T>
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {!(history?.data ?? []).length && isLoadingHistory && (
                <SkeletonRows
                  columns={5}
                  rows={4}
                  label={t('Đang tải lịch sử kiểm kê…')}
                />
              )}
              {!isLoadingHistory && (history?.data ?? []).length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={5}
                    className="text-center text-sm text-muted-foreground"
                  >
                    <T>Chưa có phiên kiểm kê nào</T>
                  </TableCell>
                </TableRow>
              )}
              {(history?.data ?? []).map((row) => (
                <TableRow key={row.id}>
                  <TableCell className="font-mono text-xs">
                    {row.code}
                  </TableCell>
                  <TableCell>
                    {new Date(row.openedAt).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={row.status === 'OPEN' ? 'secondary' : 'outline'}
                    >
                      {t(statusLabel[row.status] ?? row.status)}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {row.variances ?? 0}
                  </TableCell>
                  <TableCell className="text-right font-mono text-xs">
                    {row.ledgerEntryId ?? '—'}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
