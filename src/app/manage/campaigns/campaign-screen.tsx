'use client';

import { useMemo, useState } from 'react';
import { Loader2, Megaphone, Send, Users } from 'lucide-react';
import { toast } from 'react-toastify';

import {
  CampaignChannelType,
  CampaignSegmentInfoType,
  CampaignSegmentType,
  CampaignType,
} from '@/apiRequest/campaign';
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
import { SkeletonRows } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n/locale-provider';
import { getApiErrorMessage } from '@/lib/api-error';
import { HttpError } from '@/lib/http';
import {
  useGetCampaignList,
  useGetCampaignSegments,
  usePreviewCampaign,
  useSendCampaign,
} from '@/app/queries/useCampaign';
import CampaignRecipientsDialog from '@/app/manage/campaigns/campaign-recipients-dialog';

const SEGMENT_LABELS: Record<CampaignSegmentType, string> = {
  NEW: 'Khách mới',
  RETURNING: 'Khách quay lại',
  HIGH_SPENDER: 'Chi tiêu cao',
  DORMANT: 'Lâu không tới',
};

const CHANNELS: { value: CampaignChannelType; label: string }[] = [
  { value: 'SMS', label: 'Tin nhắn SMS' },
  { value: 'ZALO', label: 'Zalo' },
  { value: 'OTHER', label: 'Kênh khác' },
];

type Selection = {
  segment: CampaignSegmentType;
  days?: number;
  amount?: number;
};

const numberFormat = new Intl.NumberFormat('vi-VN');

/**
 * Chiến dịch quảng cáo (vé #14, F6).
 *
 * Luồng: chọn phân khúc → **xem trước số người thật sự nhận** → đặt tên/nội dung → chốt danh sách.
 *
 * Hai điều màn hình này phải nói thật:
 *  1. Hệ thống **không gửi tin** (không có cổng SMS/email/push). Nút dưới đây chốt danh sách và ghi
 *     log từng người; danh sách kèm SĐT lấy ra để gửi qua kênh ngoài. Ghi "đã gửi" là nói dối.
 *  2. Con số xem trước là con số sẽ ghi log. Đổi phân khúc/ngưỡng sau khi xem trước thì nút gửi tắt
 *     — nếu không, người dùng bấm gửi dựa trên một con số vừa thành sai.
 */
export default function CampaignScreen() {
  const { t } = useI18n();
  const segments = useGetCampaignSegments();
  const sendCampaign = useSendCampaign();
  const [listPage, _setListPage] = useState(1);
  const campaignList = useGetCampaignList(listPage, 20);

  const [segment, setSegment] = useState<CampaignSegmentType>('NEW');
  const [paramValue, setParamValue] = useState('');
  const [previewSelection, setPreviewSelection] = useState<
    (Selection & { nonce: number }) | null
  >(null);
  const preview = usePreviewCampaign(previewSelection);

  const [name, setName] = useState('');
  const [message, setMessage] = useState('');
  const [channel, setChannel] = useState<CampaignChannelType>('SMS');
  const [recipientsOf, setRecipientsOf] = useState<CampaignType | null>(null);

  const segmentInfo: CampaignSegmentInfoType | undefined = useMemo(
    () => (segments.data ?? []).find((info) => info.segment === segment),
    [segments.data, segment],
  );

  /** Giá trị tham số đang gõ, đã ép sang số. Rỗng = dùng ngưỡng mặc định của BE. */
  const currentSelection: Selection = useMemo(() => {
    if (segmentInfo?.param === 'days' && paramValue !== '') {
      return { segment, days: Number(paramValue) };
    }
    if (segmentInfo?.param === 'amount' && paramValue !== '') {
      return { segment, amount: Number(paramValue) };
    }
    return { segment };
  }, [segment, paramValue, segmentInfo]);

  const previewStale =
    previewSelection !== null &&
    preview.data !== undefined &&
    (previewSelection.segment !== currentSelection.segment ||
      String(previewSelection.days ?? '') !==
        String(currentSelection.days ?? '') ||
      String(previewSelection.amount ?? '') !==
        String(currentSelection.amount ?? ''));

  const receivable = preview.data?.receivable ?? 0;
  const canSend =
    preview.data !== undefined &&
    !previewStale &&
    receivable > 0 &&
    name.trim().length > 0 &&
    message.trim().length > 0 &&
    !sendCampaign.isPending;

  const handlePreview = () => {
    setPreviewSelection({ ...currentSelection, nonce: Date.now() });
  };

  const handleSend = async () => {
    if (!previewSelection || !preview.data) return;
    try {
      const campaign = await sendCampaign.mutateAsync({
        name: name.trim(),
        message: message.trim(),
        channel,
        // Dùng ĐÚNG tham số của lần xem trước, không dùng giá trị đang gõ: nếu hai thứ khác nhau thì
        // con số đã duyệt không còn là con số sẽ ghi log, và BE sẽ trả 409.
        segment: previewSelection.segment,
        days: previewSelection.days,
        amount: previewSelection.amount,
        expectedCount: preview.data.receivable,
      });
      toast.success(
        t('Đã chốt danh sách {count} người nhận', {
          count: campaign.recipientCount,
        }),
      );
      setMessage('');
      setPreviewSelection(null);
    } catch (error) {
      if (error instanceof HttpError && error.status === 409) {
        toast.error(
          t('Danh sách đã đổi kể từ lúc xem trước — xem lại con số rồi gửi'),
        );
        return;
      }
      toast.error(getApiErrorMessage(error));
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5" />
            {t('Chiến dịch quảng cáo')}
          </CardTitle>
          <CardDescription>
            {t(
              'Hệ thống không gửi tin thay quán: bước cuối là chốt danh sách người nhận và ghi log từng người, rồi quán lấy danh sách ra gửi qua kênh ngoài. Chỉ khách đã đồng ý nhận tin quảng cáo mới vào danh sách.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <Label htmlFor="campaign-segment">{t('Phân khúc')}</Label>
              <select
                id="campaign-segment"
                data-testid="campaign-segment"
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={segment}
                onChange={(event) => {
                  setSegment(event.target.value as CampaignSegmentType);
                  setParamValue('');
                  // KHÔNG xoá bản xem trước: giữ lại để màn hình nói được "con số bạn vừa nhìn là
                  // của phân khúc khác" và tắt nút chốt, thay vì để người dùng tưởng số cũ vẫn đúng.
                }}
              >
                {(segments.data ?? []).map((info) => (
                  <option key={info.segment} value={info.segment}>
                    {t(SEGMENT_LABELS[info.segment])}
                  </option>
                ))}
              </select>
            </div>

            {segmentInfo && segmentInfo.param !== 'none' && (
              <div className="space-y-1">
                <Label htmlFor="campaign-param">
                  {segmentInfo.param === 'days'
                    ? t('Số ngày nhìn lại')
                    : t('Chi tiêu từ (đồng)')}
                </Label>
                <Input
                  id="campaign-param"
                  data-testid="campaign-param"
                  inputMode="numeric"
                  placeholder={String(segmentInfo.defaultValue ?? '')}
                  value={paramValue}
                  onChange={(event) => {
                    setParamValue(event.target.value.replace(/[^0-9]/g, ''));
                  }}
                />
                <p className="text-xs text-muted-foreground">
                  {t('Để trống thì dùng ngưỡng mặc định')}:{' '}
                  {numberFormat.format(segmentInfo.defaultValue ?? 0)}
                  {segmentInfo.param === 'days' ? ` ${t('ngày')}` : ' đ'}
                </p>
              </div>
            )}

            <div className="flex items-end">
              <Button
                data-testid="campaign-preview"
                variant="secondary"
                disabled={preview.isFetching}
                onClick={handlePreview}
              >
                {preview.isFetching ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Users className="mr-2 h-4 w-4" />
                )}
                {t('Xem trước người nhận')}
              </Button>
            </div>
          </div>

          {preview.data && (
            <div
              className="rounded-lg border p-3"
              data-testid="campaign-preview-panel"
            >
              <p className="text-sm text-muted-foreground">
                {t('Sẽ nhận tin')}
              </p>
              <p
                className="text-3xl font-semibold"
                data-testid="campaign-preview-count"
              >
                {numberFormat.format(preview.data.receivable)}{' '}
                <span className="text-base font-normal">{t('người')}</span>
              </p>
              <p
                className="mt-1 text-xs text-muted-foreground"
                data-testid="campaign-preview-matched"
              >
                {t('Khớp tiêu chí')}:{' '}
                {numberFormat.format(preview.data.matched)} ·{' '}
                {t('Không đồng ý nhận tin')}:{' '}
                {numberFormat.format(preview.data.excluded.neverAsked)} ·{' '}
                {t('Đã rút đồng ý')}:{' '}
                {numberFormat.format(preview.data.excluded.revoked)} ·{' '}
                {t('Đồng ý theo bản chính sách cũ')}:{' '}
                {numberFormat.format(preview.data.excluded.stale)} ·{' '}
                {t('Hồ sơ đã ẩn danh')}:{' '}
                {numberFormat.format(preview.data.excluded.anonymized)}
              </p>
              {previewStale && (
                <p
                  className="mt-2 text-sm text-destructive"
                  data-testid="campaign-preview-stale"
                >
                  {t(
                    'Bạn đã đổi phân khúc hoặc ngưỡng — bấm xem trước lại để có con số mới',
                  )}
                </p>
              )}
            </div>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label htmlFor="campaign-name">{t('Tên chiến dịch')}</Label>
              <Input
                id="campaign-name"
                data-testid="campaign-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={255}
              />
            </div>
            <div className="space-y-1">
              <Label htmlFor="campaign-channel">{t('Kênh gửi')}</Label>
              <select
                id="campaign-channel"
                data-testid="campaign-channel"
                className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                value={channel}
                onChange={(event) =>
                  setChannel(event.target.value as CampaignChannelType)
                }
              >
                {CHANNELS.map((item) => (
                  <option key={item.value} value={item.value}>
                    {t(item.label)}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <Label htmlFor="campaign-message">{t('Nội dung tin')}</Label>
            <Textarea
              id="campaign-message"
              data-testid="campaign-message"
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">
              {t(
                'Danh sách người nhận chốt xong là chốt — muốn gửi bổ sung thì tạo chiến dịch mới.',
              )}
            </p>
            <Button
              data-testid="campaign-send"
              disabled={!canSend}
              onClick={() => void handleSend()}
            >
              {sendCampaign.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Send className="mr-2 h-4 w-4" />
              )}
              {t('Chốt danh sách người nhận')}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('Chiến dịch đã ghi')}</CardTitle>
          <CardDescription>
            {t(
              'Số người nhận ở đây là số dòng log đã ghi — bằng đúng con số đã xem trước lúc gửi.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t('Chiến dịch')}</TableHead>
                <TableHead>{t('Phân khúc')}</TableHead>
                <TableHead>{t('Kênh gửi')}</TableHead>
                <TableHead>{t('Thời điểm')}</TableHead>
                <TableHead className="text-right">{t('Người nhận')}</TableHead>
                <TableHead />
              </TableRow>
            </TableHeader>
            <TableBody>
              {!(campaignList.data?.data ?? []).length &&
                campaignList.isLoading && (
                  <SkeletonRows
                    columns={6}
                    rows={4}
                    label={t('Đang tải danh sách chiến dịch…')}
                  />
                )}
              {(campaignList.data?.data ?? []).map((campaign) => (
                <TableRow
                  key={campaign.id}
                  data-testid={`campaign-row-${campaign.id}`}
                >
                  <TableCell className="font-medium">{campaign.name}</TableCell>
                  <TableCell>{t(SEGMENT_LABELS[campaign.segment])}</TableCell>
                  <TableCell>
                    {t(
                      CHANNELS.find((item) => item.value === campaign.channel)
                        ?.label ?? campaign.channel,
                    )}
                  </TableCell>
                  <TableCell>
                    {new Date(campaign.sentAt).toLocaleString('vi-VN')}
                  </TableCell>
                  <TableCell
                    className="text-right"
                    data-testid={`campaign-count-${campaign.id}`}
                  >
                    {numberFormat.format(campaign.recipientCount)}
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      data-testid={`campaign-recipients-${campaign.id}`}
                      onClick={() => setRecipientsOf(campaign)}
                    >
                      {t('Danh sách')}
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {campaignList.data && campaignList.data.data.length === 0 && (
                <TableRow>
                  <TableCell
                    colSpan={6}
                    className="text-center text-sm text-muted-foreground"
                  >
                    {t('Chưa có chiến dịch nào')}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <CampaignRecipientsDialog
        campaign={recipientsOf}
        onClose={() => setRecipientsOf(null)}
      />
    </div>
  );
}
