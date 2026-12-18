'use client';

import { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import { Plus, Trash2 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { PurchaseOrderType } from '@/apiRequest/purchaseOrder';
import {
  useCreatePurchaseOrder,
  usePurchaseOrderIngredientOptions,
  useUpdatePurchaseOrder,
} from '@/app/queries/usePurchaseOrder';
import { useGetSuppliers } from '@/app/queries/useSupplier';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';

type LineForm = {
  ingredientId: number | '';
  orderedQty: string;
  unitCost: string;
};

const emptyLine: LineForm = { ingredientId: '', orderedQty: '', unitCost: '' };

/** `Date` -> `yyyy-mm-dd` cho ô nhập ngày; cố ý dùng giờ ĐỊA PHƯƠNG để không lệch một ngày */
const toDateInput = (value: string | null | undefined) => {
  if (!value) return '';
  const date = new Date(value);
  const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000);
  return local.toISOString().slice(0, 10);
};

/**
 * Tạo/sửa đơn mua (vé #08).
 *
 * Sửa chỉ mở cho đơn NHÁP — BE chặn đơn đã gửi nhà cung cấp, vì họ đang chuẩn bị theo con số đã báo.
 * Mỗi dòng là một nguyên liệu: số lượng ĐẶT và đơn giá đặt (giá thực tế ghi lúc nhận hàng).
 */
export default function OrderFormDialog({
  open,
  onOpenChange,
  order,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  order: PurchaseOrderType | null;
}) {
  const { t } = useI18n();
  const { data: suppliers } = useGetSuppliers({ isActive: true });
  const { data: ingredientOptions } = usePurchaseOrderIngredientOptions();
  const createOrder = useCreatePurchaseOrder();
  const updateOrder = useUpdatePurchaseOrder();

  const [supplierId, setSupplierId] = useState<number | ''>('');
  const [expectedAt, setExpectedAt] = useState('');
  const [note, setNote] = useState('');
  const [lines, setLines] = useState<LineForm[]>([{ ...emptyLine }]);
  const [saving, setSaving] = useState(false);

  const supplierRows = suppliers?.data ?? [];
  const ingredientRows = ingredientOptions?.data ?? [];

  useEffect(() => {
    if (!open) return;
    setSupplierId(order?.supplierId ?? '');
    setExpectedAt(toDateInput(order?.expectedAt));
    setNote(order?.note ?? '');
    setLines(
      order
        ? order.lines.map((line) => ({
            ingredientId: line.ingredientId,
            orderedQty: String(line.orderedQty),
            unitCost: String(line.unitCost),
          }))
        : [{ ...emptyLine }],
    );
  }, [open, order]);

  const total = lines.reduce((sum, line) => {
    const qty = Number(line.orderedQty || 0);
    const cost = Number(line.unitCost || 0);
    return (
      sum + (Number.isFinite(qty) && Number.isFinite(cost) ? qty * cost : 0)
    );
  }, 0);

  const save = async (status: 'DRAFT' | 'ORDERED') => {
    if (supplierId === '') {
      toast.error(t('Chọn nhà cung cấp trước khi lưu đơn'));
      return;
    }
    const payloadLines = lines
      .filter((line) => line.ingredientId !== '' && Number(line.orderedQty) > 0)
      .map((line) => ({
        ingredientId: Number(line.ingredientId),
        orderedQty: Number(line.orderedQty),
        unitCost: line.unitCost === '' ? 0 : Number(line.unitCost),
      }));
    if (payloadLines.length === 0) {
      toast.error(t('Chọn ít nhất một dòng hàng có số lượng lớn hơn 0'));
      return;
    }

    setSaving(true);
    try {
      /** gửi giờ địa phương của ngày đã chọn: `new Date('2026-12-05')` là 00:00 UTC, ở VN sẽ lùi một ngày */
      const expected = expectedAt
        ? new Date(`${expectedAt}T00:00:00`).toISOString()
        : undefined;
      const saved = order
        ? await updateOrder.mutateAsync({
            id: order.id,
            body: {
              supplierId: Number(supplierId),
              expectedAt: expected ?? null,
              note,
              lines: payloadLines,
            },
          })
        : await createOrder.mutateAsync({
            supplierId: Number(supplierId),
            expectedAt: expected,
            note: note || undefined,
            status,
            lines: payloadLines,
          });
      toast.success(t('Đã lưu đơn mua {code}', { code: saved.code }));
      onOpenChange(false);
    } catch (error) {
      toast.error(getApiErrorMessage(error, t('Không lưu được đơn mua')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="right" size="lg" className="overflow-y-auto">
        <SheetHeader className="sticky top-0 z-10 border-b bg-background">
          <SheetTitle>
            {order ? t('Sửa đơn mua hàng') : t('Tạo đơn mua hàng')}
          </SheetTitle>
          <SheetDescription>
            {t(
              'Đơn nháp còn sửa được. Bấm "Lưu và đặt luôn" là coi như đã báo nhà cung cấp — từ đó không sửa dòng được nữa.',
            )}
          </SheetDescription>
        </SheetHeader>

        <div className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="grid gap-1">
              <Label htmlFor="order-supplier">{t('Nhà cung cấp')}</Label>
              <select
                id="order-supplier"
                data-testid="order-supplier"
                className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                value={supplierId}
                onChange={(event) =>
                  setSupplierId(
                    event.target.value === '' ? '' : Number(event.target.value),
                  )
                }
              >
                <option value="">{t('Chọn nhà cung cấp')}</option>
                {supplierRows.map((supplier) => (
                  <option key={supplier.id} value={supplier.id}>
                    {supplier.code} — {supplier.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid gap-1">
              <Label htmlFor="order-expected">{t('Ngày dự kiến')}</Label>
              <Input
                id="order-expected"
                data-testid="order-expected"
                type="date"
                value={expectedAt}
                onChange={(event) => setExpectedAt(event.target.value)}
              />
            </div>
          </div>

          <div className="grid gap-2">
            <div className="flex items-center justify-between">
              <Label>{t('Dòng hàng')}</Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setLines([...lines, { ...emptyLine }])}
                data-testid="order-add-line"
              >
                <Plus className="mr-1 h-4 w-4" />
                {t('Thêm dòng')}
              </Button>
            </div>

            <div className="space-y-2">
              {lines.map((line, index) => (
                <div
                  key={index}
                  className="grid gap-2 sm:grid-cols-[2fr_1fr_1fr_auto]"
                >
                  <select
                    aria-label={t('Nguyên liệu')}
                    data-testid={`order-line-ingredient-${index}`}
                    className="h-9 rounded-md border border-input bg-background px-2 text-sm"
                    value={line.ingredientId}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = {
                        ...line,
                        ingredientId:
                          event.target.value === ''
                            ? ''
                            : Number(event.target.value),
                      };
                      setLines(next);
                    }}
                  >
                    <option value="">{t('Chọn nguyên liệu')}</option>
                    {ingredientRows.map((ingredient) => (
                      <option key={ingredient.id} value={ingredient.id}>
                        {ingredient.name} ({ingredient.unitId})
                      </option>
                    ))}
                  </select>
                  <Input
                    aria-label={t('Số lượng đặt')}
                    data-testid={`order-line-qty-${index}`}
                    type="number"
                    min="0"
                    step="0.001"
                    placeholder={t('Số lượng đặt')}
                    value={line.orderedQty}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = { ...line, orderedQty: event.target.value };
                      setLines(next);
                    }}
                  />
                  <Input
                    aria-label={t('Đơn giá')}
                    data-testid={`order-line-cost-${index}`}
                    type="number"
                    min="0"
                    step="1"
                    placeholder={t('Đơn giá')}
                    value={line.unitCost}
                    onChange={(event) => {
                      const next = [...lines];
                      next[index] = { ...line, unitCost: event.target.value };
                      setLines(next);
                    }}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    title={t('Xoá dòng')}
                    onClick={() =>
                      setLines(
                        lines.length === 1
                          ? [{ ...emptyLine }]
                          : lines.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="grid gap-1">
            <Label htmlFor="order-note">{t('Ghi chú')}</Label>
            <Textarea
              id="order-note"
              data-testid="order-note"
              rows={2}
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder={t('VD: giao buổi sáng, gọi trước 30 phút')}
            />
          </div>

          <p
            className="text-right text-sm text-muted-foreground"
            data-testid="order-total"
          >
            {t('Tổng đặt')}:{' '}
            <span className="font-medium text-foreground">
              {formatCurrency(total)}
            </span>
          </p>
        </div>

        <SheetFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={saving}
          >
            {t('Huỷ')}
          </Button>
          {order ? (
            <Button
              onClick={() => save('DRAFT')}
              disabled={saving}
              data-testid="order-save"
            >
              {saving ? t('Đang lưu…') : t('Lưu')}
            </Button>
          ) : (
            <>
              <Button
                variant="secondary"
                onClick={() => save('DRAFT')}
                disabled={saving}
                data-testid="order-save-draft"
              >
                {saving ? t('Đang lưu…') : t('Lưu nháp')}
              </Button>
              <Button
                onClick={() => save('ORDERED')}
                disabled={saving}
                data-testid="order-save-ordered"
              >
                {saving ? t('Đang lưu…') : t('Lưu và đặt luôn')}
              </Button>
            </>
          )}
        </SheetFooter>
      </SheetContent>
    </Sheet>
  );
}
