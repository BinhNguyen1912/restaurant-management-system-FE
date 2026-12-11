'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Check,
  ChefHat,
  Loader2,
  Printer,
  RefreshCw,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { toast } from 'react-toastify';

import { KitchenItemStatusType, KitchenItemType } from '@/apiRequest/kitchen';
import { useAppStore } from '@/components/app-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import {
  useGetKitchenSnapshot,
  useServeOrder,
  useUpdateKitchenItemStatus,
} from '@/app/queries/useKitchen';
import { printKitchenCard } from '@/app/manage/orders/kitchen-ticket';

type ColumnKey = 'PENDING' | 'COOKING' | 'READY';

const COLUMNS: { status: ColumnKey; labelKey: string }[] = [
  { status: 'PENDING', labelKey: 'Chờ làm' },
  { status: 'COOKING', labelKey: 'Đang làm' },
  { status: 'READY', labelKey: 'Xong' },
];

/** Một đơn trên bảng bếp: card hiển thị TRỌN các món của đơn, không phải từng dòng rời rạc. */
type KitchenCard = {
  orderId: number;
  tableName: string | null;
  guestName: string | null;
  orderStatus: string;
  items: KitchenItemType[];
  /** giờ gửi sớm nhất của đơn: card chờ lâu nhất nằm trên */
  oldestSentAt: string;
  column: ColumnKey;
};

/**
 * Cột của card suy từ trạng thái các MÓN, không lưu riêng.
 *
 * Bếp làm từng món (dữ liệu là dòng món), nhưng nhìn theo đơn để bưng cả bàn một lượt. Đơn có món
 * xong + món đang làm thì nằm ở "Đang làm": nó còn việc, và đặt ở "Xong" là báo bàn đã ra đủ.
 */
const columnOf = (items: KitchenItemType[]): ColumnKey => {
  if (items.every((item) => item.kitchenStatus === 'READY')) return 'READY';
  if (items.some((item) => item.kitchenStatus !== 'PENDING')) return 'COOKING';
  return 'PENDING';
};

/** Gom dòng món thành card theo đơn, giữ thứ tự gửi bếp. */
const groupByOrder = (items: KitchenItemType[]): KitchenCard[] => {
  const byOrder = new Map<number, KitchenItemType[]>();
  for (const item of items) {
    const rows = byOrder.get(item.orderId);
    if (rows) rows.push(item);
    else byOrder.set(item.orderId, [item]);
  }

  return Array.from(byOrder.entries())
    .map(([orderId, rows]) => {
      const sorted = [...rows].sort(
        (left, right) =>
          new Date(left.sentToKitchenAt).getTime() -
          new Date(right.sentToKitchenAt).getTime(),
      );
      return {
        orderId,
        tableName: sorted[0].tableName,
        guestName: sorted[0].guestName,
        orderStatus: sorted[0].orderStatus,
        items: sorted,
        oldestSentAt: sorted[0].sentToKitchenAt,
        column: columnOf(sorted),
      } satisfies KitchenCard;
    })
    .sort(
      (left, right) =>
        new Date(left.oldestSentAt).getTime() -
        new Date(right.oldestSentAt).getTime(),
    );
};

/**
 * Màn hình bếp (vé #11, F5) — bảng Kanban theo ĐƠN.
 *
 * Cách nó giữ trạng thái đúng — phần dễ làm sai nhất:
 *  - Lúc mở, và **mỗi lần socket nối lại**, gọi `GET /kitchen/items` (snapshot). Chuỗi sự kiện chỉ
 *    là phần thêm vào; món gửi bếp trong lúc màn hình mất mạng không nằm trong chuỗi đó, nên tin
 *    sự kiện là màn hình bếp mất đúng những món ấy.
 *  - Sự kiện đến sau đó thì áp vào bản sao cục bộ: thêm món, đổi trạng thái, hoặc bỏ dòng bị huỷ.
 *  - Đồng hồ đếm "chờ bao lâu" chạy theo giờ MÁY CHỦ (`serverTime`), không theo đồng hồ máy tính
 *    bảng của bếp.
 */
export default function KitchenBoard({
  branchId,
  branchName,
}: {
  branchId?: number;
  branchName?: string;
}) {
  const { t } = useI18n();
  const socket = useAppStore((state) => state.socket);
  const snapshot = useGetKitchenSnapshot(branchId);
  const updateStatus = useUpdateKitchenItemStatus();
  const serveMutation = useServeOrder();

  const data = snapshot.data;
  const [items, setItems] = useState<KitchenItemType[]>([]);
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  /** đơn đang bấm "tất cả", để chỉ khoá đúng card đó thay vì cả bảng */
  const [busyOrderId, setBusyOrderId] = useState<number | null>(null);

  /** Lệch giữa đồng hồ quán và đồng hồ máy này; tính lại mỗi lần lấy snapshot */
  const serverOffset = useMemo(() => {
    if (!data?.serverTime) return 0;
    return new Date(data.serverTime).getTime() - Date.now();
  }, [data?.serverTime]);

  // Bản sao cục bộ lấy từ snapshot; sự kiện sau đó sửa trên bản này
  useEffect(() => {
    if (data) setItems(data.items);
  }, [data]);

  // Đồng hồ 30 giây: đủ để "chờ 12 phút" không đứng im, không quá nặng cho máy tính bảng
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const roomId = data?.branchId ? `branch:${data.branchId}` : null;
  // refetch đổi mỗi render, nên cầm qua ref để effect không phải tháo/lắp listener liên tục
  const refetchRef = useRef(snapshot.refetch);
  refetchRef.current = snapshot.refetch;

  useEffect(() => {
    if (!socket) return;

    const join = () => {
      if (roomId) socket.emit('join-room', { roomId });
    };

    const onConnect = () => {
      setConnected(true);
      join();
      // Nối lại sau khi mất mạng: phải lấy SNAPSHOT, không dựng lại bằng sự kiện đã lỡ
      void refetchRef.current();
    };
    const onDisconnect = () => setConnected(false);

    const onSent = (payload: { items?: KitchenItemType[] }) => {
      const incoming = payload?.items ?? [];
      if (incoming.length === 0) return;
      setItems((previous) => {
        const known = new Set(previous.map((item) => item.id));
        const merged = [
          ...previous,
          ...incoming.filter((item) => !known.has(item.id)),
        ];
        return merged.sort(
          (left, right) =>
            new Date(left.sentToKitchenAt).getTime() -
            new Date(right.sentToKitchenAt).getTime(),
        );
      });
    };

    const onStatus = (payload: { item?: KitchenItemType }) => {
      const item = payload?.item;
      if (!item) return;
      setItems((previous) =>
        previous.map((row) => (row.id === item.id ? item : row)),
      );
    };

    /**
     * Đơn vừa được thu tiền: snapshot loại PAID/COMPLETED/CANCELLED khỏi bảng bếp, nên thẻ phải
     * biến mất ngay. Không xoá cục bộ theo `itemId`: một đơn có nhiều dòng món và bảng bếp nhóm theo
     * đơn — tải lại snapshot là cách duy nhất không để sót dòng nào.
     */
    const onSettled = (payload: { orderIds?: number[] }) => {
      if (!Array.isArray(payload?.orderIds) || payload.orderIds.length === 0)
        return;
      void refetchRef.current();
    };

    const onVoided = (payload: { itemId?: number }) => {
      if (!payload?.itemId) return;
      setItems((previous) =>
        previous.filter((row) => row.id !== payload.itemId),
      );
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('kitchen-items-sent', onSent);
    socket.on('kitchen-item-status', onStatus);
    socket.on('kitchen-item-voided', onVoided);
    socket.on('order-status-updated', onSettled);

    setConnected(socket.connected);
    if (socket.connected) join();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('kitchen-items-sent', onSent);
      socket.off('kitchen-item-status', onStatus);
      socket.off('kitchen-item-voided', onVoided);
      socket.off('order-status-updated', onSettled);
    };
  }, [socket, roomId]);

  const advance = async (
    item: KitchenItemType,
    status: KitchenItemStatusType,
  ) => {
    try {
      await updateStatus.mutateAsync({ itemId: item.id, status });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  /**
   * Đẩy CẢ ĐƠN sang trạng thái kế tiếp, tuần tự từng món.
   *
   * Tuần tự chứ không `Promise.all`: BE ghi từng dòng và phát sự kiện; bắn song song thì màn hình
   * nhận loạt sự kiện lệch thứ tự và nháy qua lại giữa hai cột. Món nào lỗi thì báo và dừng — báo
   * "xong cả bàn" khi còn dòng chưa ghi được là nói dối người bưng bê.
   */
  const advanceOrder = async (
    card: KitchenCard,
    status: KitchenItemStatusType,
  ) => {
    const targets = card.items.filter((item) => {
      if (status === 'COOKING') return item.kitchenStatus === 'PENDING';
      return item.kitchenStatus !== 'READY';
    });
    if (targets.length === 0) return;

    setBusyOrderId(card.orderId);
    try {
      for (const item of targets) {
        await updateStatus.mutateAsync({ itemId: item.id, status });
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyOrderId(null);
    }
  };

  /**
   * "Đã lên món": phục vụ bưng ra bàn → đơn `COMPLETED`.
   *
   * BE chỉ chốt khi MỌI món của đơn đã `READY`; nếu còn món đang làm thì trả `orderStatus: null` và
   * ở đây báo cho người dùng biết chứ không nói "đã hoàn tất".
   */
  const serve = async (card: KitchenCard) => {
    setBusyOrderId(card.orderId);
    try {
      const result = await serveMutation.mutateAsync(card.orderId);
      if (result.orderStatus) {
        /*
         * KHÔNG nói "hoàn tất": đơn chuyển sang `COMPLETED`, mà `COMPLETED` vẫn CHƯA thu tiền
         * (`COMPLETED → PAID` mới là thanh toán). Báo "hoàn tất" ở đây chính là thứ khiến người
         * dùng hỏi "sao chưa thu tiền đã hoàn tất?".
         */
        toast.success(t('Đã lên món — đơn đang chờ thu tiền'));
      } else {
        toast.warning(t('Còn món chưa xong — chưa chốt được đơn'));
      }
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    } finally {
      setBusyOrderId(null);
    }
  };

  const minutesWaiting = (iso: string) => {
    const sentAt = new Date(iso).getTime();
    if (Number.isNaN(sentAt)) return 0;
    return Math.max(0, Math.floor((now + serverOffset - sentAt) / 60_000));
  };

  const cards = useMemo(() => groupByOrder(items), [items]);

  /** In lại phiếu bếp của đơn: bếp dán ở quầy, hoặc mất phiếu bản giấy. */
  const printCard = (card: KitchenCard) => {
    const printed = printKitchenCard({
      orderId: card.orderId,
      tableName: card.tableName,
      guestName: card.guestName,
      branchName: branchName ?? '',
      sentAt: card.oldestSentAt,
      items: card.items.map((item) => ({
        id: item.id,
        productName: item.productName,
        skuValue: item.skuValue,
        quantity: item.quantity,
      })),
    });
    if (!printed) {
      toast.error(t('Trình duyệt chặn cửa sổ in — cho phép popup rồi thử lại'));
    }
  };

  return (
    <div className="space-y-4" data-testid="kitchen-board">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">{t('Màn hình bếp')}</h1>
          <p className="text-sm text-muted-foreground">
            {t(
              'Mỗi thẻ là một đơn. Bấm nhận làm rồi bấm xong; huỷ món thì dòng biến mất ngay.',
            )}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={connected ? 'default' : 'destructive'}
            data-testid="kitchen-connection"
            className="gap-1"
          >
            {connected ? (
              <Wifi className="h-3 w-3" />
            ) : (
              <WifiOff className="h-3 w-3" />
            )}
            {connected ? t('Đang kết nối') : t('Mất kết nối')}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            data-testid="kitchen-refresh"
            onClick={() => void snapshot.refetch()}
            disabled={snapshot.isFetching}
          >
            <RefreshCw
              className={
                snapshot.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'
              }
            />
            <span className="ml-1">{t('Tải lại')}</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {COLUMNS.map((column) => {
          const rows = cards.filter((card) => card.column === column.status);

          return (
            <section
              key={column.status}
              className="flex min-h-[12rem] flex-col rounded-lg border bg-card"
              data-testid={`kitchen-column-${column.status}`}
            >
              <header className="flex items-center justify-between border-b px-3 py-2">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {column.status === 'COOKING' ? (
                    <ChefHat className="h-4 w-4" />
                  ) : null}
                  {column.status === 'READY' ? (
                    <Check className="h-4 w-4" />
                  ) : null}
                  {t(column.labelKey)}
                </span>
                <Badge variant="secondary">{rows.length}</Badge>
              </header>
              <div className="flex-1 space-y-2 p-2">
                {snapshot.isLoading && (
                  <Loading className="space-y-2" label={t('Đang tải món…')}>
                    {Array.from({ length: 2 }, (_, index) => (
                      <Skeleton key={index} height={120} radius={10} />
                    ))}
                  </Loading>
                )}
                {!snapshot.isLoading && rows.length === 0 && (
                  <p className="px-1 py-6 text-center text-xs text-muted-foreground">
                    {t('Chưa có đơn')}
                  </p>
                )}
                {rows.map((card) => {
                  const waiting = minutesWaiting(card.oldestSentAt);
                  const busy = busyOrderId === card.orderId;
                  const doneCount = card.items.filter(
                    (item) => item.kitchenStatus === 'READY',
                  ).length;
                  const late = waiting >= 15 && card.column !== 'READY';

                  return (
                    <article
                      key={card.orderId}
                      data-testid={`kitchen-card-${card.orderId}`}
                      className={`rounded-md border p-3 text-sm ${late ? 'border-amber-400 bg-amber-50/40' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {/* Tên bàn trong DB đã có chữ "Bàn" (Bàn 05) — ghép thêm là "Bàn Bàn 05" */}
                            {card.tableName ?? t('Mang về')}
                            <span className="ml-2 text-xs font-normal text-muted-foreground">
                              #{card.orderId}
                            </span>
                          </p>
                          {card.guestName ? (
                            <p className="truncate text-xs text-muted-foreground">
                              {card.guestName}
                            </p>
                          ) : null}
                        </div>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {waiting} {t('phút')}
                        </span>
                      </div>

                      {/* ĐẦY ĐỦ món của đơn: bếp phải thấy cả bàn, không phải một dòng */}
                      <ul
                        className="mt-2 space-y-1"
                        data-testid={`kitchen-card-items-${card.orderId}`}
                      >
                        {card.items.map((item) => (
                          <li
                            key={item.id}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="min-w-0 truncate">
                              <span className="tabular-nums font-medium">
                                {item.quantity}×
                              </span>{' '}
                              {item.productName}
                              {item.skuValue ? (
                                <span className="ml-1 text-[11px] text-muted-foreground">
                                  {item.skuValue}
                                </span>
                              ) : null}
                            </span>
                            {item.kitchenStatus === 'PENDING' ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 shrink-0 px-2 text-xs"
                                data-testid={`kitchen-pick-${item.id}`}
                                disabled={updateStatus.isPending}
                                onClick={() => void advance(item, 'COOKING')}
                              >
                                {t('Nhận')}
                              </Button>
                            ) : item.kitchenStatus === 'COOKING' ? (
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-7 shrink-0 px-2 text-xs"
                                data-testid={`kitchen-ready-${item.id}`}
                                disabled={updateStatus.isPending}
                                onClick={() => void advance(item, 'READY')}
                              >
                                {t('Xong')}
                              </Button>
                            ) : (
                              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
                            )}
                          </li>
                        ))}
                      </ul>

                      <div className="mt-2 flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          {t('{done}/{total} món xong', {
                            done: doneCount,
                            total: card.items.length,
                          })}
                        </span>
                        {card.orderStatus === 'PAID' ||
                        card.orderStatus === 'CANCELLED' ? (
                          <Badge variant="outline">{card.orderStatus}</Badge>
                        ) : null}
                      </div>

                      <div className="mt-2 flex flex-wrap gap-2">
                        {card.column === 'PENDING' && (
                          <Button
                            size="sm"
                            className="flex-1"
                            data-testid={`kitchen-order-pick-${card.orderId}`}
                            disabled={busy || updateStatus.isPending}
                            onClick={() => void advanceOrder(card, 'COOKING')}
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ArrowRight className="h-4 w-4" />
                            )}
                            <span className="ml-1">{t('Nhận cả đơn')}</span>
                          </Button>
                        )}
                        {card.column === 'COOKING' && (
                          <Button
                            size="sm"
                            className="flex-1"
                            data-testid={`kitchen-order-ready-${card.orderId}`}
                            disabled={busy || updateStatus.isPending}
                            onClick={() => void advanceOrder(card, 'READY')}
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                            <span className="ml-1">{t('Xong cả đơn')}</span>
                          </Button>
                        )}
                        {card.column === 'READY' && (
                          <Button
                            size="sm"
                            className="flex-1"
                            data-testid={`kitchen-order-served-${card.orderId}`}
                            disabled={busy || serveMutation.isPending}
                            onClick={() => void serve(card)}
                          >
                            {busy ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <Check className="h-4 w-4" />
                            )}
                            <span className="ml-1">{t('Đã lên món')}</span>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="outline"
                          data-testid={`kitchen-print-${card.orderId}`}
                          onClick={() => printCard(card)}
                        >
                          <Printer className="h-4 w-4" />
                          <span className="ml-1">{t('In phiếu')}</span>
                        </Button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
