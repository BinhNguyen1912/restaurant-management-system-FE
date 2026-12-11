'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { PurchaseOrderType } from '@/apiRequest/purchaseOrder';
import { useReceivePurchaseOrder } from '@/app/queries/usePurchaseOrder';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';

/**
 * Nhận một đợt hàng (vé #08).
 *
 * Ô số lượng mặc định bằng SỐ CÒN LẠI — trường hợp thường gặp là nhận đủ. Người dùng sửa xuống khi
 * nhà cung cấp giao thiếu. Nhận thừa thì BE chặn kèm số cụ thể, nên ở đây không cần tự đoán trước.
 *
 * Đơn giá mặc định là giá ĐẶT; sửa được vì hoá đơn thực tế có thể khác, và giá vốn bình quân tính theo
 * giá thực nhận.
 */
export default function ReceiveDialog({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: PurchaseOrderType | null;
}) {
  const { t } = useI18n();
  const receive = useReceivePurchaseOrder();

  /** `lineId` -> số lượng nhận lần này (chuỗi để cho phép gõ dở) */
  const [quantities, setQuantities] = useState<Record<number, string>>({});
  const [costs, setCosts] = useState<Record<number, string>>({});
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open || !order) return;
    setQuantities(
      Object.fromEntries(
        order.lines.map((line) => [
          line.id,
          line.remainingQty > 0 ? String(line.remainingQty) : '',
        ]),
      ),
    );
    setCosts(
      Object.fromEntries(
        order.lines.map((line) => [line.id, String(line.unitCost)]),
      ),
    );
    setNote('');
  }, [open, order]);

  if (!order) return null;

  const linesToReceive = order.lines
    .filter((line) => Number(quantities[line.id] ?? 0) > 0)
    .map((line) => ({
      lineId: line.id,
      quantity: Number(quantities[line.id]),
      unitCost: costs[line.id] === '' ? undefined : Number(costs[line.id]),
    }));

  const previewTotal = order.lines.reduce((sum, line) => {
    const qty = Number(quantities[line.id] ?? 0);
    const cost = costs[line.id] === '' ? line.unitCost : Number(costs[line.id]);
    return (
      sum + (Number.isFinite(qty) && Number.isFinite(cost) ? qty * cost : 0)
    );
  }, 0);

  const submit = async () => {
    if (linesToReceive.length === 0) {
      toast.error(t('Nhập số lượng nhận cho ít nhất một dòng'));
      return;
    }
    setSaving(true);
    try {
      const saved = await receive.mutateAsync({
        id: order.id,
        body: { note: note || undefined, lines: linesToReceive },
      });
      toast.success(
        saved.status === 'RECEIVED'
          ? t('Đã nhận đủ đơn {code}', { code: saved.code })
          : t('Đã nhận một phần đơn {code}', { code: saved.code }),
      );
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('Không nhận được hàng')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t('Nhận hàng cho đơn {code}', { code: order.code })}
          </DialogTitle>
          <DialogDescription>
            {t(
              'Nhập số lượng thực nhận từng dòng. Mỗi dòng nhận được ghi một phiếu nhập kho và cộng vào tồn ngay.',
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-3">
          {order.lines.map((line) => (
            <div
              key={line.id}
              className="grid gap-2 rounded-md border p-3 sm:grid-cols-[2fr_1fr_1fr] sm:items-end"
              data-testid={`receive-line-${line.id}`}
            >
              <div>
                <p className="text-sm font-medium">{line.ingredientName}</p>
                <p className="text-xs text-muted-foreground">
                  {t('Đặt')} {line.orderedQty} · {t('Đã nhận')}{' '}
                  {line.receivedQty} · {t('Còn lại')}{' '}
                  <span className="font-medium text-foreground">
                    {line.remainingQty} {line.unitId}
                  </span>
                </p>
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`receive-qty-${line.id}`}>
                  {t('Nhận lần này')}
                </Label>
                <Input
                  id={`receive-qty-${line.id}`}
                  data-testid={`receive-qty-${line.id}`}
                  type="number"
                  min="0"
                  step="0.001"
                  value={quantities[line.id] ?? ''}
                  onChange={(event) =>
                    setQuantities({
                      ...quantities,
                      [line.id]: event.target.value,
                    })
                  }
                />
              </div>
              <div className="grid gap-1">
                <Label htmlFor={`receive-cost-${line.id}`}>
                  {t('Đơn giá thực nhận')}
                </Label>
                <Input
                  id={`receive-cost-${line.id}`}
                  data-testid={`receive-cost-${line.id}`}
                  type="number"
                  min="0"
                  step="1"
                  value={costs[line.id] ?? ''}
                  onChange={(event) =>
                    setCosts({ ...costs, [line.id]: event.target.value })
                  }
                />
              </div>
            </div>
          ))}

          <div className="grid gap-1">
            <Label htmlFor="receive-note">{t('Ghi chú đợt nhận')}</Label>
            <Textarea
              id="receive-note"
              data-testid="receive-note"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('VD: thiếu 1 thùng, hẹn giao bù thứ Sáu')}
            />
          </div>

          <p className="text-right text-sm text-muted-foreground">
            {t('Giá trị đợt này')}:{' '}
            <span
              className="font-medium text-foreground"
              data-testid="receive-total"
            >
              {formatCurrency(previewTotal)}
            </span>
          </p>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {t('Huỷ')}
          </Button>
          <Button
            onClick={submit}
            disabled={saving}
            data-testid="receive-submit"
          >
            {saving ? t('Đang lưu…') : t('Xác nhận nhận hàng')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
