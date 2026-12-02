'use client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useForm } from 'react-hook-form';
import { Form, FormField, FormItem, FormMessage } from '@/components/ui/form';
import { zodResolver } from '@hookform/resolvers/zod';

import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useGuestLoginMutation } from '@/app/queries/useGuest';
import { useAppStore } from '@/components/app-provider';
import { generateSocketIo, handleErrorApi } from '@/lib/utils';
import { useEffect } from 'react';
import { Loader } from 'lucide-react';
import { useI18n } from '@/i18n/locale-provider';
import {
  guestLoginSchema,
  GuestLoginType,
} from '@/app/ValidationSchemas/guest.schema';

export default function GuestLoginForm() {
  const { t } = useI18n();
  const setRole = useAppStore((state) => state.setRole);
  const setSocket = useAppStore((state) => state.setSocket);

  //Lấy ra Path name là dyamic route [number]
  const path = useParams();
  const searchParams = useSearchParams();
  const tableNodeId = Number(path.number);
  const token = searchParams.get('token');
  const loginMutation = useGuestLoginMutation();
  const route = useRouter();

  useEffect(() => {
    if (!token) {
      route.push('/');
    }
  }, [token, route]);
  const form = useForm<GuestLoginType>({
    resolver: zodResolver(guestLoginSchema),
    defaultValues: {
      name: '',
      token: token ?? '',
      tableNodeId,
    },
  });

  async function onSubmit(data: GuestLoginType) {
    if (loginMutation.isPending) return;

    try {
      const resuft = await loginMutation.mutateAsync(data);
      // Lưu thông tin guest vào localStorage để sử dụng ở các màn khác
      try {
        if (typeof window !== 'undefined') {
          localStorage.setItem(
            'guestInfo',
            JSON.stringify(resuft?.payload?.guest),
          );
        }
      } catch {}
      setRole(resuft?.payload?.guest.role);
      // PHẢI dùng chung `generateSocketIo`: BE đọc token ở `socket.handshake.auth.authorization`
      // (xem `WebSocketAuthAdapter.authMiddleware`). `extraHeaders` chỉ đi vào HTTP header của
      // lần handshake và **không** vào `handshake.auth`, nên BE trả
      // `Error.MissingAccessTokenInHeaders` và socket khách không bao giờ kết nối được.
      const accessToken = resuft?.payload?.accessToken;
      if (!accessToken) {
        throw new Error('Guest login không trả accessToken');
      }
      const socket = generateSocketIo(accessToken);
      setSocket(socket);
      socket.connect();
      route.push('/guest/menu');
    } catch (error) {
      handleErrorApi({
        error,
        setError: form.setError,
      });
    }
  }

  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle className="text-2xl">{t("Đăng nhập gọi món")}</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form
            className="space-y-2 max-w-[600px] flex-shrink-0 w-full"
            noValidate
            onSubmit={form.handleSubmit(onSubmit, console.log)}
          >
            <div className="grid gap-4">
              <FormField
                control={form.control}
                name="name"
                render={({ field }) => (
                  <FormItem>
                    <div className="grid gap-2">
                      <Label htmlFor="name">{t("Tên khách hàng")}</Label>
                      <Input id="name" type="text" required {...field} />
                      <FormMessage />
                    </div>
                  </FormItem>
                )}
              />

              <Button type="submit" className="w-full">
                {loginMutation.isPending && (
                  <Loader className="w-5 h-5 mr-2 animate-spin" />
                )}
                Đăng nhập
              </Button>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
