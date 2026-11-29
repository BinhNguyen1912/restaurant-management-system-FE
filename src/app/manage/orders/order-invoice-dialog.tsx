'use client';

import { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import { Ban, ArrowRightLeft, Download, Printer, ReceiptText } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useGetOrderDetailQuery, useTransferOrderTableMutation } from '@/app/queries/useOrder';
import { useListTableNode } from '@/app/queries/useTableNode';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  useGetInvoiceByOrder,
  useIssueInvoice,
  useVoidOrderItem,
} from '@/app/queries/useInvoice';
import { buildReceiptHtml, receiptFileName } from '@/app/manage/orders/receipt-html';
import { getApiErrorMessage } from '@/lib/api-error';
import { formatCurrency } from '@/lib/utils';
import { OrderStatus } from '@/app/constants/type';
import { T } from '@/components/t';

/**
 * Một hộp thoại làm hai việc liên quan tới "tờ giấy đưa khách":
 *
 * - **Huỷ món** (khi đơn chưa thu tiền): từng dòng có nút huỷ + ô lý do. Dòng bị huỷ vẫn nằm lại
 *   trong danh sách nhưng gạch ngang — xoá khỏi màn hình thì không ai giải trình được vì sao hoá
 *   đơn nhỏ hơn số món khách gọi.
 * - **Cấp phiếu tính tiền** (khi đơn đã thu tiền): nhập tên/SĐT khách, BE cấp số phiếu, xem trước
 *   rồi in hoặc tải về. Cấp lại trả đúng phiếu cũ nên đây cũng là màn hình in lại.
 */
export default function OrderInvoiceDialog({
  orderId,
  setOrderId,
}: {
  orderId?: number;
  setOrderId: (value: number | undefined) => void;
}) {
  const open = Boolean(orderId);
  const orderDetail = useGetOrderDetailQuery(orderId ?? 0, open);
  const order = orderDetail.data?.payload as any;

  const invoiceQuery = useGetInvoiceByOrder(orderId ?? 0, open);
  const issueInvoice = useIssueInvoice();
  const voidItem = useVoidOrderItem();
  const transferTable = useTransferOrderTableMutation();
  // Danh sách bàn để chọn bàn đích. Lọc AVAILABLE ở FE chỉ để gợi ý — BE vẫn là nơi quyết định
  // (bàn vừa bị người khác chiếm giữa lúc mở hộp thoại sẽ bị BE trả 409).
  const tableListQuery = useListTableNode({ limit: 100 });

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [note, setNote] = useState('');
  const [voidingItemId, setVoidingItemId] = useState<number | null>(null);
  const [voidReason, setVoidReason] = useState('');
  const [transferTargetId, setTransferTargetId] = useState<string>('');
  const [transferReason, setTransferReason] = useState('');

  useEffect(() => {
    if (!open) return;
    setCustomerName('');
    setCustomerPhone('');
    setNote('');
    setVoidingItemId(null);
    setVoidReason('');
    setTransferTargetId('');
    setTransferReason('');
  }, [open, orderId]);

  const invoice = invoiceQuery.data?.payload;
  const receiptHtml = useMemo(() => (invoice ? buildReceiptHtml(invoice) : ''), [invoice]);

  const orderStatus = order?.status as string | undefined;
  const paid = order?.payment?.status === 'SUCCESS' || orderStatus === OrderStatus.PAID;
  const canVoid = Boolean(order) && !paid && orderStatus !== OrderStatus.CANCELLED;
  /** Chỉ đơn đang ngồi bàn, chưa thu tiền và chưa huỷ mới chuyển bàn được (BE cũng chặn đúng vậy) */
  const canTransfer = Boolean(order?.tableNodeId) && !paid && orderStatus !== OrderStatus.CANCELLED;
  const currentTableId = order?.tableNode?.id as number | undefined;
  const availableTables = ((tableListQuery.data?.payload?.data ?? []) as any[]).filter(
    (table) => table.status === 'AVAILABLE' && table.id !== currentTableId,
  );

  const items = (order?.items ?? []) as any[];
  const liveSubtotal = items
    .filter((item) => !item.voidedAt)
    .reduce((total, item) => total + Number(item.skuPrice) * Number(item.quantity), 0);

  const handleVoid = async (itemId: number) => {
    if (!orderId) return;
    if (!voidReason.trim()) {
      toast.error('Nhập lý do huỷ món');
      return;
    }
    try {
      await voidItem.mutateAsync({ orderId, itemId, body: { reason: voidReason.trim() } });
      toast.success('Đã huỷ món');
      setVoidingItemId(null);
      setVoidReason('');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  /**
   * Chuyển bàn: chỉ đổi chỗ ngồi, tiền của đơn giữ nguyên. Bàn đích BE chọn theo trạng thái thật,
   * nên 409 "bàn vừa có khách" vẫn có thể xảy ra dù FE đã lọc — khi đó chỉ cần chọn bàn khác.
   */
  const handleTransfer = async () => {
    if (!orderId) return;
    if (!transferTargetId) {
      toast.error('Chọn bàn cần chuyển tới');
      return;
    }
    try {
      const res = (await transferTable.mutateAsync({
        id: orderId,
        body: {
          tableNodeId: Number(transferTargetId),
          reason: transferReason.trim() || undefined,
        },
      })) as { payload?: { tableName?: string; fromTableReleased?: boolean } };
      const tableName = res?.payload?.tableName ?? 'bàn mới';
      toast.success(
        res?.payload?.fromTableReleased
          ? `Đã chuyển sang ${tableName} — bàn cũ đã trống`
          : `Đã chuyển sang ${tableName} — bàn cũ vẫn còn khách`,
      );
      setTransferTargetId('');
      setTransferReason('');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const handleIssue = async () => {
    if (!orderId) return;
    if (!customerName.trim()) {
      toast.error('Nhập tên khách để in phiếu');
      return;
    }
    try {
      await issueInvoice.mutateAsync({
        orderId,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim() || undefined,
        note: note.trim() || undefined,
      });
      toast.success('Đã cấp phiếu tính tiền');
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  /** In qua cửa sổ của trình duyệt: đúng tài liệu phiếu, không kèm giao diện quản trị */
  const handlePrint = () => {
    if (!receiptHtml) return;
    const printWindow = window.open('', '_blank', 'width=520,height=760');
    if (!printWindow) {
      toast.error('Trình duyệt chặn cửa sổ in — cho phép popup rồi thử lại');
      return;
    }
    printWindow.document.open();
    printWindow.document.write(receiptHtml);
    printWindow.document.close();
    printWindow.focus();
    // chờ ảnh logo tải xong, nếu không phiếu in ra thiếu đầu
    setTimeout(() => printWindow.print(), 400);
  };

  const handleDownload = () => {
    if (!invoice || !receiptHtml) return;
    const blob = new Blob([receiptHtml], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = receiptFileName(invoice);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(value) => {
        if (!value) setOrderId(undefined);
      }}
    >
      <DialogContent className="max-h-[92vh] max-w-3xl overflow-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ReceiptText className="h-5 w-5" />
            <T>Phiếu tính tiền</T> {orderId ? `#${orderId}` : ''}
          </DialogTitle>
          <DialogDescription>
            <T>
              In phiếu cho khách hoặc huỷ món trước khi thu tiền. Phiếu này là chứng từ nội bộ,
              không thay thế hoá đơn điện tử.
            </T>
          </DialogDescription>
        </DialogHeader>

        {orderDetail.isLoading && <p className="text-sm text-muted-foreground"><T>Đang tải đơn…</T></p>}

        {order && (
          <div className="space-y-4">
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead><T>Món</T></TableHead>
                    <TableHead className="text-center"><T>SL</T></TableHead>
                    <TableHead className="text-right"><T>Đơn giá</T></TableHead>
                    <TableHead className="text-right"><T>Thành tiền</T></TableHead>
                    <TableHead className="w-[92px]" />
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id} className={item.voidedAt ? 'opacity-50' : ''}>
                      <TableCell>
                        <div className={item.voidedAt ? 'line-through' : ''}>
                          {item.productName}{' '}
                          <span className="text-xs text-muted-foreground">{item.skuValue}</span>
                        </div>
                        {item.voidedAt && (
                          <div className="text-xs text-muted-foreground">
                            <T>Đã huỷ</T>: {item.voidReason}
                          </div>
                        )}
                        {voidingItemId === item.id && (
                          <div className="mt-2 space-y-2">
                            <Input
                              autoFocus
                              value={voidReason}
                              placeholder="Lý do huỷ món"
                              onChange={(event) => setVoidReason(event.target.value)}
                            />
                            <div className="flex gap-2">
                              <Button size="sm" onClick={() => handleVoid(item.id)} disabled={voidItem.isPending}>
                                <T>Xác nhận huỷ</T>
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  setVoidingItemId(null);
                                  setVoidReason('');
                                }}
                              >
                                <T>Thôi</T>
                              </Button>
                            </div>
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="text-center">{item.quantity}</TableCell>
                      <TableCell className="text-right">{formatCurrency(Number(item.skuPrice))}</TableCell>
                      <TableCell className="text-right">
                        {item.voidedAt
                          ? '—'
                          : formatCurrency(Number(item.skuPrice) * Number(item.quantity))}
                      </TableCell>
                      <TableCell>
                        {canVoid && !item.voidedAt && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setVoidingItemId(item.id);
                              setVoidReason('');
                            }}
                          >
                            <Ban className="mr-1 h-3.5 w-3.5" />
                            <T>Huỷ món</T>
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex justify-end text-sm">
              <div className="space-y-1 text-right">
                <div>
                  <T>Tiền món hiện tại</T>: <strong>{formatCurrency(liveSubtotal)}</strong>
                </div>
                <div className="text-muted-foreground">
                  <T>Tổng trên đơn (đã tính thuế/phí)</T>:{' '}
                  <strong>{formatCurrency(Number(order.grandTotal))}</strong>
                </div>
              </div>
            </div>

            {canTransfer && (
              <div className="space-y-3 rounded-md border p-3">
                <div className="flex flex-wrap items-center gap-2 text-sm font-medium">
                  <ArrowRightLeft className="h-4 w-4" />
                  <T>Chuyển bàn</T>
                  {order.tableNode?.name && <Badge variant="secondary">{order.tableNode.name}</Badge>}
                </div>
                <p className="text-xs text-muted-foreground">
                  <T>
                    Chỉ đổi chỗ ngồi — tiền của đơn giữ nguyên, không phải huỷ đơn rồi tạo lại.
                  </T>
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label>
                      <T>Bàn cần chuyển tới</T>
                    </Label>
                    <Select value={transferTargetId} onValueChange={setTransferTargetId}>
                      <SelectTrigger>
                        <SelectValue placeholder="Chọn bàn trống" />
                      </SelectTrigger>
                      <SelectContent>
                        {availableTables.map((table) => (
                          <SelectItem key={table.id} value={String(table.id)}>
                            {table.name} · {table.seats} <T>chỗ</T>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {availableTables.length === 0 && (
                      <p className="text-xs text-muted-foreground">
                        <T>Không còn bàn trống để chuyển tới.</T>
                      </p>
                    )}
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="transfer-reason">
                      <T>Lý do (tuỳ chọn)</T>
                    </Label>
                    <Input
                      id="transfer-reason"
                      value={transferReason}
                      placeholder="Khách xin bàn gần cửa"
                      onChange={(event) => setTransferReason(event.target.value)}
                    />
                  </div>
                </div>
                <Button
                  variant="outline"
                  onClick={handleTransfer}
                  disabled={transferTable.isPending || !transferTargetId}
                >
                  <ArrowRightLeft className="mr-2 h-4 w-4" />
                  <T>Chuyển đơn sang bàn này</T>
                </Button>
              </div>
            )}

            {!invoice ? (
              <div className="space-y-3 rounded-md border p-3">
                {!paid && (
                  <p className="text-sm text-amber-600">
                    <T>Đơn chưa thu tiền — chỉ cấp phiếu sau khi thanh toán.</T>
                  </p>
                )}
                <div className="grid gap-3 sm:grid-cols-2">
                  <div className="space-y-1">
                    <Label htmlFor="invoice-customer-name"><T>Tên khách</T></Label>
                    <Input
                      id="invoice-customer-name"
                      value={customerName}
                      placeholder="Nguyễn Văn A"
                      onChange={(event) => setCustomerName(event.target.value)}
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="invoice-customer-phone"><T>Số điện thoại</T></Label>
                    <Input
                      id="invoice-customer-phone"
                      value={customerPhone}
                      placeholder="0901 234 567"
                      onChange={(event) => setCustomerPhone(event.target.value)}
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label htmlFor="invoice-note"><T>Ghi chú trên phiếu</T></Label>
                  <Textarea
                    id="invoice-note"
                    value={note}
                    rows={2}
                    onChange={(event) => setNote(event.target.value)}
                  />
                </div>
                <Button onClick={handleIssue} disabled={!paid || issueInvoice.isPending}>
                  <ReceiptText className="mr-2 h-4 w-4" />
                  <T>Cấp phiếu tính tiền</T>
                </Button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{invoice.code}</Badge>
                  <span className="text-sm text-muted-foreground">
                    {invoice.customerName}
                    {invoice.customerPhone ? ` · ${invoice.customerPhone}` : ''}
                  </span>
                  <div className="ml-auto flex gap-2">
                    <Button variant="outline" onClick={handlePrint}>
                      <Printer className="mr-2 h-4 w-4" />
                      <T>In hoá đơn</T>
                    </Button>
                    <Button variant="outline" onClick={handleDownload}>
                      <Download className="mr-2 h-4 w-4" />
                      <T>Tải hoá đơn</T>
                    </Button>
                  </div>
                </div>
                <iframe
                  title="Xem trước phiếu tính tiền"
                  srcDoc={receiptHtml}
                  className="h-[52vh] w-full rounded-md border bg-white"
                />
                <p className="text-xs text-muted-foreground">
                  <T>
                    “Tải hoá đơn” tải về một tệp HTML tự chứa (mở bằng trình duyệt là in được).
                    Cần bản PDF thì bấm In rồi chọn “Lưu thành PDF”.
                  </T>
                </p>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
