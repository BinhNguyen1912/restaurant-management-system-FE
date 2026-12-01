/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { authApiRequests } from '@/apiRequest/auth';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';
import { guestApiRequests } from '@/apiRequest/guest';
import { isSecureRequest } from '@/lib/cookie-options';
export async function POST(request: Request) {
  const cookieStore = cookies();
  const refreshToken = cookieStore.get('refreshToken')?.value;
  if (!refreshToken) {
    return Response.json(
      {
        message: 'Không tìm thấy Refresh Token',
      },
      {
        status: 401,
      },
    );
  }
  try {
    const res = await guestApiRequests.sRefreshToken({ refreshToken });
    const payload = res.payload;
    if (!payload) {
      return Response.json(
        { message: 'Không làm mới được phiên đăng nhập' },
        { status: 401 },
      );
    }
    const decodeAccessToken = jwt.decode(payload.accessToken) as {
      exp: number;
    };
    const decodeRefreshToken = jwt.decode(payload.refreshToken) as {
      exp: number;
    };
    cookieStore.set({
      value: payload.accessToken,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      name: 'accessToken',
      secure: isSecureRequest(request),
      expires: new Date(decodeAccessToken.exp * 1000),
    });
    cookieStore.set({
      value: payload.refreshToken,
      path: '/',
      httpOnly: true,
      sameSite: 'lax',
      name: 'refreshToken',
      secure: isSecureRequest(request),
      expires: new Date(decodeRefreshToken.exp * 1000),
    });
    return Response.json(payload);
  } catch (error: any) {
    return Response.json(
      {
        message: 'Lỗi khi gọi từ Server Backend',
      },
      {
        status: 401,
      },
    );
  }
}
