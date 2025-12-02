import { NextRequest, NextResponse } from 'next/server';

export async function POST(req: NextRequest) {
  try {
    // 处理 NextAuth 的登出逻辑
    const response = NextResponse.json({ success: true });
    
    // 清除所有认证相关的 cookies
    response.cookies.delete('next-auth.session-token');
    response.cookies.delete('next-auth.csrf-token');
    response.cookies.delete('next-auth.callback-url');
    response.cookies.delete('__Secure-next-auth.session-token'); // HTTPS 环境下的安全 cookie
    
    // 返回成功响应
    return response;
  } catch (error) {
    console.error('Signout error:', error);
    return NextResponse.json({ error: '登出失败' }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  // 也支持 GET 请求用于登出
  return POST(req);
}
