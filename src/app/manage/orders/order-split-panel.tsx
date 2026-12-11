'use client';

import { Fragment, useState } from 'react';
import { HandCoins, Loader2, Printer, Scissors, X } from 'lucide-react';
import { toast } from 'react-toastify';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { formatCurrency } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/api-error';
import { useI18n } from '@/i18n/locale-provider';
import { OrdersListResType } from '@/app/ValidationSchemas/order.schema';
import {
  CreateOrderSplitBody,
  SplitPartReceiptType,
} from '@/app/ValidationSchemas/order-split.schema';
import { orderSplitApiRequest } from '@/apiRequest/orderSplit';
import {
  buildSplitReceiptHtml,
  printSplitReceipt,
  splitReceiptFileName,
} from '@/app/manage/orders/split-receipt-html';
import {
  useCreateOrderSplitMutation,
  useOpenOrderSplit,
  usePaySplitPartMutation,
} from '@/app/queries/useOrderSplit';

type Line = {
  orderId: number;
  itemId: number;
  productName: string;
  quantity: number;
};
type PickedItem = { orderId: number; itemId: number; quantity: number };

/**
 * Tách hoá đơn (ticket #05). Một bàn trả tiền riêng từng người: chọn món cho từng phần (hoặc chia
 * đều theo số khách), rồi thu từng phần.
 *
 * FE không tự tính tiền của các phần: BE là nguồn duy nhất và bảo đảm Σ các phần = hoá đơn gốc tới
 * từng đồng. Ở đây chỉ hiển thị số BE trả về — tự tính lại là mở đường cho hai con số khác nhau.
 *
 * Khối tách nằm INLINE trong panel, không dùng Dialog lồng nhau: panel này sống trong Popover của
 * bảng đơn, mà Radix đóng Popover khi một Dialog portaled mở ra — thu ngân vừa tách xong là mất
 * danh sách phần để thu. Chỉ phiếu in dùng Dialog (in xong là hết việc).
 */
export default function OrderSplitPanel({
  guestId,
  orders,
}: {
  guestId: number;
  orders: OrdersListResType['data'];
}) {
  const { t } = useI18n();
  const openSplitQuery = useOpenOrderSplit(guestId);
  const createSplit = useCreateOrderSplitMutation();
  const payPart = usePaySplitPartMutation();

  const [builderOpen, setBuilderOpen] = useState(false);
  const [mode, setMode] = useState<'BY_GUESTS' | 'BY_ITEMS'>('BY_GUESTS');
  const [partCount, setPartCount] = useState(2);
  const [parts, setParts] = useState<{ items: PickedItem[] }[]>([]);
  const [picked, setPicked] = useState<Record<number, number>>({});
  const [receipt, setReceipt] = useState<SplitPartReceiptType | null>(null);
  const [receiptLoading, setReceiptLoading] = useState(false);

  const split = openSplitQuery.data?.payload?.split ?? null;
  const allLines: Line[] = orders.flatMap((order) =>
    (order.items ?? [])
      .filter((item) => item.orderId)
      .map((item) => ({
        orderId: order.id,
        itemId: item.id,
        productName: item.productName,
        quantity: item.quantity,
      })),
  );
  // món đã đưa vào phần nào thì biến khỏi danh sách chọn
  const takenByItem = new Map<number, number>();
  for (const part of parts) {
    for (const item of part.items) {
      takenByItem.set(
        item.itemId,
        (takenByItem.get(item.itemId) ?? 0) + item.quantity,
      );
    }
  }
  const pool = allLines.filter(
    (line) => (takenByItem.get(line.itemId) ?? 0) < line.quantity,
  );
  // nhóm theo đơn: một phần chỉ lấy món trong MỘT đơn, vì BE chia tiền theo từng đơn
  const poolByOrder = orders
    .map((order) => ({
      orderId: order.id,
      lines: pool.filter((line) => line.orderId === order.id),
    }))
    .filter((group) => group.lines.length > 0);

  const reset = () => {
    setParts([]);
    setPicked({});
    setMode('BY_GUESTS');
    setPartCount(2);
  };

  const addPart = () => {
    const items = Object.entries(picked)
      .map(([itemId, quantity]) => ({ itemId: Number(itemId), quantity }))
      .filter((item) => item.quantity > 0);
    if (items.length === 0) {
      toast.info(t('Chọn ít nhất một món cho phần này'));
      return;
    }
    const withOrder = items.map((item) => ({
      ...item,
      orderId: pool.find((line) => line.itemId === item.itemId)
        ?.orderId as number,
    }));
    if (new Set(withOrder.map((item) => item.orderId)).size > 1) {
      toast.info(
        t('Mỗi phần chỉ lấy món trong một đơn — tách đơn kia thành phần khác'),
      );
      return;
    }
    setParts((current) => [...current, { items: withOrder }]);
    setPicked({});
  };

  const submit = () => {
    const body: CreateOrderSplitBody = { guestId, mode };
    if (mode === 'BY_GUESTS') {
      body.partCount = partCount;
    } else {
      if (parts.length === 0) {
        toast.info(
          t('Chọn món cho ít nhất một phần, phần còn lại tự thành phần cuối'),
        );
        return;
      }
      // mỗi lần "thêm phần" là MỘT phần riêng, gửi đúng thứ tự; món còn lại BE tự thành phần cuối
      body.selections = parts.map((part) => ({
        orderId: part.items[0].orderId,
        items: part.items.map((item) => ({
          itemId: item.itemId,
          quantity: item.quantity,
        })),
      }));
    }

    createSplit.mutate(body, {
      onSuccess: () => {
        toast.success(t('Đã tách hoá đơn'));
        reset();
        setBuilderOpen(false);
        // KHÔNG gọi refetch của bảng đơn ở đây: bảng dựng lại là popover đang làm việc bị đóng,
        // thu ngân mất danh sách phần vừa tách. Query của panel tự làm mới qua invalidate.
      },
      onError: (error) =>
        toast.error(getApiErrorMessage(error, t('Không tách được hoá đơn'))),
    });
  };

  const pay = (partIndex: number) => {
    if (!split) return;
    payPart.mutate(
      { id: split.id, partIndex },
      {
        onSuccess: () => {
          toast.success(t('Đã thu xong phần này'));
          // cùng lý do: bảng đơn refetch làm đóng popover, nên chỉ làm mới query tiền của panel
        },
        onError: (error) =>
          toast.error(getApiErrorMessage(error, t('Không thu được phần này'))),
      },
    );
  };

  const openReceipt = async (partIndex: number) => {
    if (!split) return;
    setReceiptLoading(true);
    try {
      const res = await orderSplitApiRequest.receipt(split.id, partIndex);
      setReceipt(res.payload);
    } catch (error) {
      toast.error(
        getApiErrorMessage(error, t('Không in được phiếu của phần này')),
      );
    } finally {
      setReceiptLoading(false);
    }
  };

  return (
    <div className="space-y-2 rounded-md border p-3" data-testid="split-panel">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Scissors className="h-4 w-4" />
          {t('Tách hoá đơn')}
        </div>
        {split ? (
          <Badge variant="secondary" data-testid="split-progress">
            {split.parts.filter((part) => part.status === 'PAID').length}/
            {split.partCount} {t('phần đã thu')}
          </Badge>
        ) : (
          <Button
            size="sm"
            variant="outline"
            data-testid="split-open-builder"
            onClick={() => setBuilderOpen((open) => !open)}
          >
            {t('Chia hoá đơn')}
          </Button>
        )}
      </div>

      {split ? (
        <div className="space-y-1">
          {split.parts.map((part) => (
            <div
              key={part.id}
              className="flex items-center justify-between rounded border px-2 py-1 text-sm"
              data-testid={`split-part-${part.partIndex}`}
            >
              <span>
                {t('Phần')} {part.partIndex}/{split.partCount} —{' '}
                <b>{formatCurrency(part.amount)}</b>
              </span>
              <span className="flex items-center gap-1">
                {part.status === 'PAID' ? (
                  <>
                    <Badge variant="outline">{t('Đã thu')}</Badge>
                    <Button
                      size="sm"
                      variant="ghost"
                      data-testid={`split-receipt-${part.partIndex}`}
                      disabled={receiptLoading}
                      onClick={() => openReceipt(part.partIndex)}
                    >
                      <Printer className="h-4 w-4" />
                    </Button>
                  </>
                ) : (
                  <Button
                    size="sm"
                    data-testid={`split-pay-${part.partIndex}`}
                    disabled={payPart.isPending}
                    onClick={() => pay(part.partIndex)}
                  >
                    {payPart.isPending ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <HandCoins className="mr-1 h-4 w-4" />
                    )}
                    {t('Thu phần này')}
                  </Button>
                )}
              </span>
            </div>
          ))}
          {split.status === 'OPEN' ? (
            <p className="text-xs text-muted-foreground">
              {t(
                'Đang tách thì không thu cả hoá đơn một lần được — thu từng phần ở trên.',
              )}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">
              {t(
                'Đã thu đủ các phần — bấm nút in để in lại phiếu của từng phần.',
              )}
            </p>
          )}
        </div>
      ) : null}

      {!split && builderOpen ? (
        <div className="space-y-2" data-testid="split-builder">
          <div className="flex gap-2">
            <Button
              size="sm"
              variant={mode === 'BY_GUESTS' ? 'default' : 'outline'}
              onClick={() => setMode('BY_GUESTS')}
            >
              {t('Chia đều')}
            </Button>
            <Button
              size="sm"
              variant={mode === 'BY_ITEMS' ? 'default' : 'outline'}
              onClick={() => setMode('BY_ITEMS')}
            >
              {t('Theo món')}
            </Button>
          </div>

          {mode === 'BY_GUESTS' ? (
            <div className="space-y-1">
              <Label htmlFor="split-part-count">
                {t('Số khách trả riêng')}
              </Label>
              <Input
                id="split-part-count"
                type="number"
                min={2}
                max={50}
                value={partCount}
                onChange={(event) => setPartCount(Number(event.target.value))}
              />
            </div>
          ) : (
            <div className="space-y-2">
              <div className="max-h-56 space-y-2 overflow-auto">
                {poolByOrder.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    {t('Đã chọn hết món. Phần còn lại tự thành phần cuối.')}
                  </p>
                ) : (
                  poolByOrder.map((group) => (
                    <div key={group.orderId} className="space-y-1">
                      <p className="text-xs font-medium text-muted-foreground">
                        {t('Đơn')} #{group.orderId}
                      </p>
                      {group.lines.map((line) => (
                        <div
                          key={line.itemId}
                          className="flex items-center justify-between gap-2 text-sm"
                        >
                          <span className="truncate">
                            {line.productName}{' '}
                            <span className="text-muted-foreground">
                              ({line.quantity})
                            </span>
                          </span>
                          <Input
                            className="w-20"
                            type="number"
                            min={0}
                            max={line.quantity}
                            value={picked[line.itemId] ?? 0}
                            onChange={(event) =>
                              setPicked((current) => ({
                                ...current,
                                [line.itemId]: Math.min(
                                  Number(event.target.value),
                                  line.quantity,
                                ),
                              }))
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center gap-2">
                <Button size="sm" variant="secondary" onClick={addPart}>
                  {t('Thêm phần đang chọn')}
                </Button>
                <span className="text-xs text-muted-foreground">
                  {parts.length} {t('phần đã chọn')}
                </span>
              </div>

              {parts.map((part, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between rounded border px-2 py-1 text-xs"
                >
                  <span>
                    {t('Phần')} {index + 1}: {part.items.length} {t('món')}
                  </span>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setParts((current) =>
                        current.filter((_, i) => i !== index),
                      )
                    }
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
            </div>
          )}

          <div className="flex gap-2">
            <Button
              size="sm"
              data-testid="split-submit"
              onClick={submit}
              disabled={createSplit.isPending}
            >
              {createSplit.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : null}
              {t('Tách')}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setBuilderOpen(false);
                reset();
              }}
            >
              {t('Huỷ')}
            </Button>
          </div>
        </div>
      ) : null}

      <Dialog
        open={Boolean(receipt)}
        onOpenChange={(open) => (open ? null : setReceipt(null))}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {t('Phiếu')} {receipt?.code}
            </DialogTitle>
            <DialogDescription>
              {receipt?.branch.name} — {receipt?.branch.address}
            </DialogDescription>
          </DialogHeader>
          {receipt ? (
            <div className="space-y-2 text-sm">
              <p>
                {t('Khách')}: <b>{receipt.guestName ?? t('Khách vãng lai')}</b>{' '}
                — {t('Phần')} {receipt.partIndex}/{receipt.partCount}
              </p>
              {receipt.allocations.map((allocation) => (
                <Fragment key={allocation.orderId}>
                  {allocation.lines?.map((line) => (
                    <div key={line.itemId} className="flex justify-between">
                      <span>
                        {line.productName} × {line.quantity}
                      </span>
                      <span>{formatCurrency(line.amount)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between text-muted-foreground">
                    <span>
                      {t('Đơn')} #{allocation.orderId}
                    </span>
                    <span>
                      {t('VAT')}: {formatCurrency(allocation.taxTotal)}
                    </span>
                  </div>
                </Fragment>
              ))}
              <div className="flex justify-between border-t pt-2 font-semibold">
                <span>{t('Tổng phần này')}</span>
                <span>{formatCurrency(receipt.amount)}</span>
              </div>
            </div>
          ) : null}
          <DialogFooter className="gap-2 sm:justify-end">
            <Button
              variant="outline"
              onClick={() => {
                if (!receipt) return;
                if (!printSplitReceipt(receipt)) {
                  toast.error(
                    t(
                      'Trình duyệt chặn cửa sổ in — cho phép popup rồi thử lại',
                    ),
                  );
                }
              }}
            >
              <Printer className="mr-1 h-4 w-4" />
              {t('In')}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                if (!receipt) return;
                const blob = new Blob([buildSplitReceiptHtml(receipt)], {
                  type: 'text/html;charset=utf-8',
                });
                const url = URL.createObjectURL(blob);
                const link = document.createElement('a');
                link.href = url;
                link.download = splitReceiptFileName(receipt);
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
              }}
            >
              {t('Tải phiếu')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
