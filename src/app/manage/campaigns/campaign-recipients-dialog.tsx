'use client';

import { useEffect, useState } from 'react';
import { Copy } from 'lucide-react';
import { toast } from 'react-toastify';

import { CampaignType } from '@/apiRequest/campaign';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { useGetCampaignRecipients } from '@/app/queries/useCampaign';

/**
 * Danh sách người nhận của một chiến dịch — có tên và SĐT, vì đây là thứ quán mang đi gửi qua kênh
 * ngoài (Zalo/SMS). Đọc danh sách này là một lần ĐỌC dữ liệu cá nhân: BE ghi `AccessLog` cho mỗi lần
 * mở, nên hộp thoại nói rõ điều đó thay vì để người dùng tưởng đây là dữ liệu vô chủ.
 */
export default function CampaignRecipientsDialog({
  campaign,
  onClose,
}: {
  campaign: CampaignType | null;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const [page, setPage] = useState(1);
  const limit = 50;

  // Mở chiến dịch khác thì quay về trang 1 — giữ trang cũ sẽ ra một trang trống của danh sách mới.
  useEffect(() => {
    setPage(1);
  }, [campaign?.id]);

  const recipients = useGetCampaignRecipients(
    campaign?.id ?? null,
    page,
    limit,
  );
  const rows = recipients.data?.data ?? [];
  const total = recipients.data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / limit));

  const copyPhones = async () => {
    const phones = rows.map((row) => row.phone).join('\n');
    try {
      await navigator.clipboard.writeText(phones);
      toast.success(
        t('Đã sao chép {count} số điện thoại', { count: rows.length }),
      );
    } catch {
      toast.error(t('Trình duyệt không cho sao chép — chọn tay trong bảng'));
    }
  };

  return (
    <Dialog
      open={campaign !== null}
      onOpenChange={(open) => !open && onClose()}
    >
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{campaign?.name ?? ''}</DialogTitle>
          <DialogDescription>
            {t(
              '{count} người nhận. Mỗi lần mở danh sách đều được ghi vào nhật ký truy cập dữ liệu cá nhân.',
              {
                count: campaign?.recipientCount ?? 0,
              },
            )}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {t('Trang')} {page}/{lastPage}
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page <= 1}
              onClick={() => setPage((value) => value - 1)}
            >
              {t('Trước')}
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= lastPage}
              onClick={() => setPage((value) => value + 1)}
            >
              {t('Sau')}
            </Button>
            <Button
              size="sm"
              data-testid="campaign-copy-phones"
              disabled={rows.length === 0}
              onClick={() => void copyPhones()}
            >
              <Copy className="mr-2 h-4 w-4" />
              {t('Sao chép SĐT')}
            </Button>
          </div>
        </div>

        <div className="max-h-[50vh] overflow-y-auto rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Khách')}</TableHead>
                <TableHead>{t('Số điện thoại')}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow
                  key={row.customerId}
                  data-testid={`campaign-recipient-${row.customerId}`}
                >
                  <TableCell className="font-medium">{row.name}</TableCell>
                  <TableCell>{row.phone}</TableCell>
                </TableRow>
              ))}
              {recipients.isFetching && !rows.length && (
                <SkeletonRows
                  columns={2}
                  rows={4}
                  label={t('Đang tải danh sách người nhận…')}
                />
              )}
            </TableBody>
          </Table>
        </div>
      </DialogContent>
    </Dialog>
  );
}
