'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Check, ChefHat, Loader2, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'react-toastify';

import { KitchenItemStatusType, KitchenItemType } from '@/apiRequest/kitchen';
import { useAppStore } from '@/components/app-provider';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Loading, Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import { useGetKitchenSnapshot, useUpdateKitchenItemStatus } from '@/app/queries/useKitchen';

const COLUMNS: { status: KitchenItemStatusType; labelKey: string }[] = [
  { status: 'PENDING', labelKey: 'Chờ làm' },
  { status: 'COOKING', labelKey: 'Đang làm' },
  { status: 'READY', labelKey: 'Xong' },
];

/**
 * Màn hình bếp (vé #11, F5).
 *
 * Cách nó giữ trạng thái đúng — đây là phần dễ làm sai nhất:
 *  - Lúc mở, và **mỗi lần socket nối lại**, gọi `GET /kitchen/items` (snapshot). Chuỗi sự kiện chỉ
 *    là phần thêm vào; món gửi bếp trong lúc màn hình mất mạng không nằm trong chuỗi đó, nên tin
 *    sự kiện là màn hình bếp mất đúng những món ấy.
 *  - Sự kiện đến sau đó thì áp vào bản sao cục bộ: thêm món, đổi trạng thái, hoặc bỏ dòng bị huỷ.
 *  - Đồng hồ đếm "chờ bao lâu" chạy theo giờ MÁY CHỦ (`serverTime`), không theo đồng hồ máy tính
 *    bảng của bếp.
 */
export default function KitchenBoard({ branchId }: { branchId?: number }) {
  const { t } = useI18n();
  const socket = useAppStore((state) => state.socket);
  const snapshot = useGetKitchenSnapshot(branchId);
  const updateStatus = useUpdateKitchenItemStatus();

  const data = snapshot.data;
  const [items, setItems] = useState<KitchenItemType[]>([]);
  const [connected, setConnected] = useState(false);
  const [now, setNow] = useState(() => Date.now());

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
        const merged = [...previous, ...incoming.filter((item) => !known.has(item.id))];
        return merged.sort(
          (left, right) => new Date(left.sentToKitchenAt).getTime() - new Date(right.sentToKitchenAt).getTime(),
        );
      });
    };

    const onStatus = (payload: { item?: KitchenItemType }) => {
      const item = payload?.item;
      if (!item) return;
      setItems((previous) => previous.map((row) => (row.id === item.id ? item : row)));
    };

    const onVoided = (payload: { itemId?: number }) => {
      if (!payload?.itemId) return;
      setItems((previous) => previous.filter((row) => row.id !== payload.itemId));
    };

    socket.on('connect', onConnect);
    socket.on('disconnect', onDisconnect);
    socket.on('kitchen-items-sent', onSent);
    socket.on('kitchen-item-status', onStatus);
    socket.on('kitchen-item-voided', onVoided);

    setConnected(socket.connected);
    if (socket.connected) join();

    return () => {
      socket.off('connect', onConnect);
      socket.off('disconnect', onDisconnect);
      socket.off('kitchen-items-sent', onSent);
      socket.off('kitchen-item-status', onStatus);
      socket.off('kitchen-item-voided', onVoided);
    };
  }, [socket, roomId]);

  const advance = async (item: KitchenItemType, status: KitchenItemStatusType) => {
    try {
      await updateStatus.mutateAsync({ itemId: item.id, status });
    } catch (error) {
      toast.error(getApiErrorMessage(error));
    }
  };

  const minutesWaiting = (item: KitchenItemType) => {
    const sentAt = new Date(item.sentToKitchenAt).getTime();
    if (Number.isNaN(sentAt)) return 0;
    return Math.max(0, Math.floor((now + serverOffset - sentAt) / 60_000));
  };

  return (
    <div className="space-y-4" data-testid="kitchen-board">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">{t('Màn hình bếp')}</h1>
          <p className="text-sm text-muted-foreground">
            {t('Món đã gửi bếp hiện ở đây. Bếp bấm nhận làm rồi bấm xong; huỷ món thì dòng biến mất ngay.')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge
            variant={connected ? 'default' : 'destructive'}
            data-testid="kitchen-connection"
            className="gap-1"
          >
            {connected ? <Wifi className="h-3 w-3" /> : <WifiOff className="h-3 w-3" />}
            {connected ? t('Đang kết nối') : t('Mất kết nối')}
          </Badge>
          <Button
            size="sm"
            variant="outline"
            data-testid="kitchen-refresh"
            onClick={() => void snapshot.refetch()}
            disabled={snapshot.isFetching}
          >
            <RefreshCw className={snapshot.isFetching ? 'h-4 w-4 animate-spin' : 'h-4 w-4'} />
            <span className="ml-1">{t('Tải lại')}</span>
          </Button>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {COLUMNS.map((column) => {
          const rows = items
            .filter((item) => item.kitchenStatus === column.status)
            .sort(
              (left, right) =>
                new Date(left.sentToKitchenAt).getTime() - new Date(right.sentToKitchenAt).getTime(),
            );

          return (
            <section
              key={column.status}
              className="rounded-lg border bg-card"
              data-testid={`kitchen-column-${column.status}`}
            >
              <header className="flex items-center justify-between border-b px-3 py-2">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {column.status === 'COOKING' ? <ChefHat className="h-4 w-4" /> : null}
                  {column.status === 'READY' ? <Check className="h-4 w-4" /> : null}
                  {t(column.labelKey)}
                </span>
                <Badge variant="secondary">{rows.length}</Badge>
              </header>
              <div className="space-y-2 p-2">
                {snapshot.isLoading && (
                  <Loading className="space-y-2" label={t('Đang tải món…')}>
                    {Array.from({ length: 2 }, (_, index) => (
                      <Skeleton key={index} height={84} radius={10} />
                    ))}
                  </Loading>
                )}
                {!snapshot.isLoading && rows.length === 0 && (
                  <p className="px-1 py-6 text-center text-xs text-muted-foreground">{t('Chưa có món')}</p>
                )}
                {rows.map((item) => {
                  const waiting = minutesWaiting(item);
                  return (
                    <article
                      key={item.id}
                      data-testid={`kitchen-card-${item.id}`}
                      className={`rounded-md border p-3 text-sm ${
                        waiting >= 15 && item.kitchenStatus !== 'READY' ? 'border-amber-400 bg-amber-50/40' : ''
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="truncate font-semibold">
                            {item.quantity} × {item.productName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">{item.skuValue}</p>
                        </div>
                        <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                          {waiting} {t('phút')}
                        </span>
                      </div>
                      <p className="mt-1 text-xs">
                        {item.tableName ? `${t('Bàn')}: ${item.tableName}` : t('Mang về')}
                        {item.guestName ? ` · ${item.guestName}` : ''}
                      </p>
                      <div className="mt-2 flex gap-2">
                        {item.kitchenStatus === 'PENDING' && (
                          <Button
                            size="sm"
                            className="flex-1"
                            data-testid={`kitchen-pick-${item.id}`}
                            disabled={updateStatus.isPending}
                            onClick={() => void advance(item, 'COOKING')}
                          >
                            {updateStatus.isPending ? (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            ) : (
                              <ArrowRight className="h-4 w-4" />
                            )}
                            <span className="ml-1">{t('Nhận làm')}</span>
                          </Button>
                        )}
                        {item.kitchenStatus === 'COOKING' && (
                          <Button
                            size="sm"
                            className="flex-1"
                            data-testid={`kitchen-ready-${item.id}`}
                            disabled={updateStatus.isPending}
                            onClick={() => void advance(item, 'READY')}
                          >
                            <Check className="h-4 w-4" />
                            <span className="ml-1">{t('Xong')}</span>
                          </Button>
                        )}
                        {item.kitchenStatus === 'READY' && (
                          <span className="text-xs text-muted-foreground">{t('Chờ phục vụ bưng ra')}</span>
                        )}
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
