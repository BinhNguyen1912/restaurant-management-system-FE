'use client';

import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  CircleAlert,
  Loader2,
  Megaphone,
  Send,
  Users,
} from 'lucide-react';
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
import { cn } from '@/lib/utils';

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
 * Chiến dịch quảng cáo.
 *
 * Luồng: chọn phân khúc → xem trước số người thật sự nhận → đặt tên/nội dung → chốt danh sách.
 *
 * Hai điều màn hình này phải nói thật:
 *  1. Hệ thống **không gửi tin** (không có cổng SMS/email/push). Nút cuối chốt danh sách và ghi
 *     log từng người; danh sách kèm SĐT lấy ra để gửi qua kênh ngoài. Ghi "đã gửi" là nói dối.
 *  2. Con số xem trước là con số sẽ ghi log. Đổi phân khúc/ngưỡng sau khi xem trước thì nút chốt
 *     tắt — nếu không, người dùng bấm dựa trên một con số vừa thành sai.
 *
 * Bố cục: ba bước có đánh số, và MỌI hành động nằm ở một thanh duy nhất dưới cùng. Bản trước để
 * nút "Xem trước" lẫn trong hàng lọc (trông như một ô nhập) còn nút "Chốt" ở tận đáy, nên người
 * dùng phải dò hai nơi mới đi hết được một luồng.
 */
export default function CampaignScreen() {
  const { t } = useI18n();
  const segments = useGetCampaignSegments();
  const sendCampaign = useSendCampaign();
  const [listPage] = useState(1);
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

  /** Giá trị tham số đang gõ, đã ép sang số. Rỗng = dùng ngưỡng mặc định. */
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
  const contentReady = name.trim().length > 0 && message.trim().length > 0;
  const canSend =
    preview.data !== undefined &&
    !previewStale &&
    receivable > 0 &&
    contentReady &&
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
        // Dùng ĐÚNG tham số của lần xem trước, không dùng giá trị đang gõ: nếu hai thứ khác nhau
        // thì con số đã duyệt không còn là con số sẽ ghi log, và BE sẽ trả 409.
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

  /** Vì sao nút chốt đang tắt — nói lý do thay vì để người dùng đoán. */
  const blockedReason = !preview.data
    ? t('Xem trước để biết ai sẽ nhận tin')
    : previewStale
      ? t('Phân khúc hoặc ngưỡng vừa đổi — xem trước lại')
      : receivable === 0
        ? t('Không có ai trong phân khúc này đồng ý nhận tin')
        : !contentReady
          ? t('Điền tên chiến dịch và nội dung tin')
          : null;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Megaphone className="h-5 w-5" />
            {t('Soạn chiến dịch')}
          </CardTitle>
          <CardDescription>
            {t(
              'Quán tự gửi tin qua kênh ngoài. Hệ thống ở đây chốt danh sách người nhận và ghi lại từng người, để biết chiến dịch này đã nhắm tới ai.',
            )}
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Bước 1 — chọn người nhận */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-semibold text-primary-foreground">
                1
              </span>
              <h3 className="text-sm font-semibold">{t('Chọn người nhận')}</h3>
            </div>

            <div className="grid gap-3 pl-8 sm:grid-cols-2 lg:grid-cols-3">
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
                    // KHÔNG xoá bản xem trước: giữ lại để màn hình nói được "con số bạn vừa nhìn
                    // là của phân khúc khác" và tắt nút chốt, thay vì để người dùng tưởng số cũ
                    // vẫn đúng.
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
                    {t('Để trống thì dùng mặc định')}:{' '}
                    {numberFormat.format(segmentInfo.defaultValue ?? 0)}
                    {segmentInfo.param === 'days' ? ` ${t('ngày')}` : ' đ'}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Bước 2 — xem trước */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  preview.data
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {preview.data ? <Check className="h-3.5 w-3.5" /> : 2}
              </span>
              <h3 className="text-sm font-semibold">
                {t('Xem trước người nhận')}
              </h3>
              <Button
                data-testid="campaign-preview"
                variant="outline"
                size="sm"
                className="ml-auto"
                disabled={preview.isFetching}
                onClick={handlePreview}
              >
                {preview.isFetching ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Users className="mr-2 h-4 w-4" />
                )}
                {preview.data ? t('Xem lại') : t('Xem trước')}
              </Button>
            </div>

            <div className="pl-8">
              {preview.data ? (
                <div
                  className="rounded-lg border"
                  data-testid="campaign-preview-panel"
                >
                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 border-b px-4 py-3">
                    <span
                      className="text-3xl font-semibold tabular-nums"
                      data-testid="campaign-preview-count"
                    >
                      {numberFormat.format(receivable)}
                    </span>
                    <span className="text-sm text-muted-foreground">
                      {t('người sẽ nhận tin')}
                    </span>
                    <span
                      className="ml-auto text-xs text-muted-foreground"
                      data-testid="campaign-preview-matched"
                    >
                      {t('Khớp tiêu chí')}:{' '}
                      {numberFormat.format(preview.data.matched)}
                    </span>
                  </div>

                  {/* Loại trừ tách thành lưới: đây là chỗ giải thích vì sao khớp 500 mà chỉ 320
                      người nhận, nên phải đọc được từng con số chứ không phải một dòng dài. */}
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2 px-4 py-3 text-xs sm:grid-cols-4">
                    {[
                      [
                        'Không đồng ý nhận tin',
                        preview.data.excluded.neverAsked,
                      ],
                      ['Đã rút đồng ý', preview.data.excluded.revoked],
                      [
                        'Đồng ý theo chính sách cũ',
                        preview.data.excluded.stale,
                      ],
                      ['Hồ sơ đã ẩn danh', preview.data.excluded.anonymized],
                    ].map(([label, value]) => (
                      <div key={String(label)}>
                        <dt className="text-muted-foreground">
                          {t(String(label))}
                        </dt>
                        <dd className="font-medium tabular-nums">
                          {numberFormat.format(Number(value))}
                        </dd>
                      </div>
                    ))}
                  </dl>

                  {previewStale && (
                    <p
                      className="flex items-center gap-1.5 border-t px-4 py-2 text-xs font-medium text-destructive"
                      data-testid="campaign-preview-stale"
                    >
                      <CircleAlert className="h-3.5 w-3.5" />
                      {t('Bạn đã đổi phân khúc hoặc ngưỡng — xem trước lại')}
                    </p>
                  )}
                </div>
              ) : (
                <p className="rounded-lg border border-dashed px-4 py-6 text-center text-sm text-muted-foreground">
                  {t(
                    'Chưa xem trước. Bấm "Xem trước" để biết có bao nhiêu người nhận.',
                  )}
                </p>
              )}
            </div>
          </section>

          {/* Bước 3 — nội dung */}
          <section className="space-y-3">
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold',
                  contentReady
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-muted text-muted-foreground',
                )}
              >
                {contentReady ? <Check className="h-3.5 w-3.5" /> : 3}
              </span>
              <h3 className="text-sm font-semibold">{t('Nội dung tin')}</h3>
            </div>

            <div className="grid gap-3 pl-8 sm:grid-cols-2">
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
              <div className="space-y-1 sm:col-span-2">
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
            </div>
          </section>
        </CardContent>

        {/* Một thanh hành động duy nhất: lý do chặn ở bên trái, nút chính ở bên phải. */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t px-6 py-4">
          <p className="text-xs text-muted-foreground">
            {blockedReason ?? (
              <>
                {t(
                  'Danh sách chốt xong là chốt — muốn gửi thêm thì tạo chiến dịch mới.',
                )}
              </>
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
            {t('Chốt danh sách')}
            {canSend ? <ArrowRight className="ml-1.5 h-4 w-4" /> : null}
          </Button>
        </div>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t('Chiến dịch đã chốt')}</CardTitle>
          <CardDescription>
            {t(
              'Số người nhận là số dòng đã ghi — bằng đúng con số đã xem trước lúc chốt.',
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b text-left text-xs uppercase text-muted-foreground">
                  <th className="py-2 pr-4 font-medium">{t('Chiến dịch')}</th>
                  <th className="py-2 pr-4 font-medium">{t('Phân khúc')}</th>
                  <th className="py-2 pr-4 font-medium">{t('Kênh gửi')}</th>
                  <th className="py-2 pr-4 font-medium">{t('Thời điểm')}</th>
                  <th className="py-2 pr-4 text-right font-medium">
                    {t('Người nhận')}
                  </th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {!(campaignList.data?.data ?? []).length &&
                  campaignList.isLoading && (
                    <SkeletonRows
                      columns={6}
                      rows={4}
                      label={t('Đang tải danh sách chiến dịch…')}
                    />
                  )}
                {(campaignList.data?.data ?? []).map((campaign) => (
                  <tr
                    key={campaign.id}
                    className="border-b last:border-0"
                    data-testid={`campaign-row-${campaign.id}`}
                  >
                    <td className="py-2 pr-4 font-medium">{campaign.name}</td>
                    <td className="py-2 pr-4">
                      {t(SEGMENT_LABELS[campaign.segment])}
                    </td>
                    <td className="py-2 pr-4">
                      {t(
                        CHANNELS.find((item) => item.value === campaign.channel)
                          ?.label ?? campaign.channel,
                      )}
                    </td>
                    <td className="py-2 pr-4 text-muted-foreground">
                      {new Date(campaign.sentAt).toLocaleString('vi-VN')}
                    </td>
                    <td
                      className="py-2 pr-4 text-right tabular-nums"
                      data-testid={`campaign-count-${campaign.id}`}
                    >
                      {numberFormat.format(campaign.recipientCount)}
                    </td>
                    <td className="py-2 text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        data-testid={`campaign-recipients-${campaign.id}`}
                        onClick={() => setRecipientsOf(campaign)}
                      >
                        {t('Xem danh sách')}
                      </Button>
                    </td>
                  </tr>
                ))}
                {campaignList.data && campaignList.data.data.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="py-6 text-center text-sm text-muted-foreground"
                    >
                      {t('Chưa có chiến dịch nào')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <CampaignRecipientsDialog
        campaign={recipientsOf}
        onClose={() => setRecipientsOf(null)}
      />
    </div>
  );
}
