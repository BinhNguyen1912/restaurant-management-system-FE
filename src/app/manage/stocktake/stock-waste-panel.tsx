'use client';

import { useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Trash2 } from 'lucide-react';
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
  useCreateStockWaste,
  useGetStocktakeIngredients,
  useGetStockWastes,
  useGetWasteReport,
} from '@/app/queries/useStocktake';
import { StockVarianceReasonType } from '@/apiRequest/stocktake';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';
import { SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { T } from '@/components/t';

const REASONS: { value: StockVarianceReasonType; label: string }[] = [
  { value: 'LOST', label: 'Mất' },
  { value: 'DAMAGED', label: 'Hỏng' },
  { value: 'BROKEN', label: 'Đổ vỡ' },
  { value: 'WRONG_ENTRY', label: 'Nhập sai' },
];

const localDate = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const fmtQty = (value: number) =>
  new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 3 }).format(value);

const fmtRate = (value: number) => `${(value * 100).toFixed(1)}%`;

/**
 * Hao hụt ngoài phiên kiểm kê (rơi vỡ, hỏng, hết hạn): ghi là trừ kho ngay + một bút toán ngay,
 * không đợi tới phiên kiểm kê. Báo cáo tỉ lệ tính trên **dòng chảy trong kỳ** (nhập + hao hụt),
 * vì hệ thống không giữ bảng phát sinh tồn để dựng tồn đầu kỳ.
 */
export default function StockWastePanel({ branchId }: { branchId?: number }) {
  const { t } = useI18n();
  const today = useMemo(() => new Date(), []);
  const [fromDate, setFromDate] = useState(() => {
    const start = new Date(today);
    start.setDate(start.getDate() - 29);
    return localDate(start);
  });
  const [toDate, setToDate] = useState(() => localDate(today));

  const { data: ingredients } = useGetStocktakeIngredients();
  const ingredientRows = ingredients?.data ?? [];
  const {
    data: wastes,
    isLoading: isLoadingWastes,
    refetch: refetchWastes,
  } = useGetStockWastes({ fromDate, toDate, branchId, limit: 50 });
  const {
    data: report,
    isLoading: isLoadingReport,
    refetch: refetchReport,
  } = useGetWasteReport({ fromDate, toDate, branchId });
  const createWaste = useCreateStockWaste();

  const [ingredientId, setIngredientId] = useState<number | ''>('');
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState<StockVarianceReasonType>('BROKEN');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  const selected = ingredientRows.find((row) => row.id === ingredientId);

  const submit = async () => {
    if (ingredientId === '') {
      toast.error(t('Chọn nguyên liệu bị hao hụt'));
      return;
    }
    const parsed = Number(quantity);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      toast.error(t('Số lượng hao hụt phải lớn hơn 0'));
      return;
    }
    setBusy(true);
    try {
      await createWaste.mutateAsync({
        branchId,
        ingredientId,
        quantity: parsed,
        reason,
        note: note.trim() || undefined,
      });
      toast.success(t('Đã ghi hao hụt, trừ kho và ghi bút toán'));
      setQuantity('');
      setNote('');
      await Promise.all([refetchWastes(), refetchReport()]);
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <T>Hao hụt và báo cáo</T>
        </CardTitle>
        <CardDescription>
          <T>
            Ghi nhận hao hụt ngoài phiên kiểm kê và xem tỉ lệ hao hụt theo
            nguyên liệu
          </T>
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-1">
            <Label htmlFor="waste-ingredient">
              <T>Nguyên liệu</T>
            </Label>
            <select
              id="waste-ingredient"
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              value={ingredientId}
              onChange={(event) =>
                setIngredientId(
                  event.target.value === '' ? '' : Number(event.target.value),
                )
              }
            >
              <option value="">{t('Chọn nguyên liệu')}</option>
              {ingredientRows.map((row) => (
                <option key={row.id} value={row.id}>
                  {row.name} ({fmtQty(row.stock)} {row.unitId})
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label htmlFor="waste-quantity">
              <T>Số lượng</T>
            </Label>
            <Input
              id="waste-quantity"
              inputMode="decimal"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder={selected ? `tối đa ${fmtQty(selected.stock)}` : '0'}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="waste-reason">
              <T>Lý do</T>
            </Label>
            <select
              id="waste-reason"
              className="h-9 w-full rounded-md border bg-background px-2 text-sm"
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as StockVarianceReasonType)
              }
            >
              {REASONS.map((item) => (
                <option key={item.value} value={item.value}>
                  {t(item.label)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1 sm:col-span-2">
            <Label htmlFor="waste-note">
              <T>Ghi chú</T>
            </Label>
            <Textarea
              id="waste-note"
              rows={1}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('Ví dụ: rơi vỡ khi bưng bàn 5')}
            />
          </div>
        </div>
        <Button data-testid="waste-submit" onClick={submit} disabled={busy}>
          <Trash2 className="mr-2 h-4 w-4" />
          <T>Ghi hao hụt</T>
        </Button>

        <div className="flex flex-wrap items-end gap-3">
          <div className="space-y-1">
            <Label htmlFor="waste-from">
              <T>Từ ngày</T>
            </Label>
            <Input
              id="waste-from"
              type="date"
              className="w-40"
              value={fromDate}
              onChange={(event) => setFromDate(event.target.value)}
            />
          </div>
          <div className="space-y-1">
            <Label htmlFor="waste-to">
              <T>Đến ngày</T>
            </Label>
            <Input
              id="waste-to"
              type="date"
              className="w-40"
              value={toDate}
              onChange={(event) => setToDate(event.target.value)}
            />
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">
            <T>Hao hụt đã ghi</T>
          </p>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <T>Thời điểm</T>
                  </TableHead>
                  <TableHead>
                    <T>Nguyên liệu</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Số lượng</T>
                  </TableHead>
                  <TableHead>
                    <T>Lý do</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Giá trị</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Tồn sau khi trừ</T>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!(wastes?.data ?? []).length && isLoadingWastes && (
                  <SkeletonRows
                    columns={6}
                    rows={4}
                    label={t('Đang tải danh sách hao hụt…')}
                  />
                )}
                {!isLoadingWastes && (wastes?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={6}
                      className="text-center text-sm text-muted-foreground"
                    >
                      <T>Chưa có hao hụt trong khoảng này</T>
                    </TableCell>
                  </TableRow>
                )}
                {(wastes?.data ?? []).map((row) => (
                  <TableRow key={row.id}>
                    <TableCell>
                      {new Date(row.occurredAt).toLocaleString('vi-VN')}
                    </TableCell>
                    <TableCell className="font-medium">
                      {row.ingredient?.name ?? `#${row.ingredientId}`}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(row.quantity)} {row.ingredient?.unitId ?? ''}
                    </TableCell>
                    <TableCell>
                      {t(
                        REASONS.find((item) => item.value === row.reason)
                          ?.label ?? row.reason,
                      )}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(Number(row.value))}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(row.stockAfter)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-sm font-semibold">
            <T>Tỉ lệ hao hụt theo nguyên liệu</T>
          </p>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>
                    <T>Nguyên liệu</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Đã nhập trong kỳ</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Hao hụt</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Giá trị hao hụt</T>
                  </TableHead>
                  <TableHead className="text-right">
                    <T>Tỉ lệ hao hụt</T>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {!(report?.data ?? []).length && isLoadingReport && (
                  <SkeletonRows
                    columns={5}
                    rows={3}
                    label={t('Đang tải tỉ lệ hao hụt…')}
                  />
                )}
                {!isLoadingReport && (report?.data ?? []).length === 0 && (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="text-center text-sm text-muted-foreground"
                    >
                      <T>Chưa có dữ liệu hao hụt trong khoảng này</T>
                    </TableCell>
                  </TableRow>
                )}
                {(report?.data ?? []).map((row) => (
                  <TableRow key={row.ingredientId}>
                    <TableCell className="font-medium">
                      {row.name}{' '}
                      <span className="text-xs text-muted-foreground">
                        ({row.unitId})
                      </span>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(row.receivedQty)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(row.wasteQty)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(row.wasteValue)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtRate(row.wasteRate)}
                    </TableCell>
                  </TableRow>
                ))}
                {(report?.data ?? []).length > 0 && (
                  <TableRow className="font-semibold">
                    <TableCell>
                      <T>Tổng</T>
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(report?.totals.receivedQty ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {fmtQty(report?.totals.wasteQty ?? 0)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatCurrency(report?.totals.wasteValue ?? 0)}
                    </TableCell>
                    <TableCell />
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
          {report?.denominator && (
            <p className="text-xs text-muted-foreground">
              {report.denominator}
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
