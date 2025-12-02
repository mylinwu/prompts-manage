import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import {
  withOptionalAuth,
  withAuth,
  getRouteParams,
  withRateLimit,
  AuthContext
} from '@/lib/api-utils';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

export const GET = withOptionalAuth(
  async (
    request: NextRequest,
    context: Partial<AuthContext> & { params?: Promise<{ id: string }> }
  ) => {
    const { id } = await getRouteParams(context);

    // 未登录用户返回未收藏
    if (!context.userId) {
      return { isFavorited: false };
    }

    const favorite = await prisma.favorite.findUnique({
      where: {
        userId_marketPromptId: {
          userId: context.userId,
          marketPromptId: id
        }
      }
    });

    return { isFavorited: !!favorite };
  }
);

// 限流：每个用户每小时最多 60 次收藏操作
export const POST = withAuth(
  withRateLimit(
    async (request: NextRequest, context: AuthContext & { params?: Promise<{ id: string }> }) => {
      const { id } = await getRouteParams(context);

      // 检查是否已收藏
      const existing = await prisma.favorite.findUnique({
        where: {
          userId_marketPromptId: {
            userId: context.userId,
            marketPromptId: id
          }
        }
      });

      if (existing) {
        // 取消收藏
        await prisma.$transaction([
          prisma.favorite.delete({
            where: { id: existing.id }
          }),
          prisma.marketPrompt.update({
            where: { id },
            data: { favoriteCount: { decrement: 1 } }
          })
        ]);
        return { isFavorited: false, message: '已取消收藏' };
      } else {
        // 添加收藏
        await prisma.$transaction([
          prisma.favorite.create({
            data: {
              userId: context.userId,
              marketPromptId: id
            }
          }),
          prisma.marketPrompt.update({
            where: { id },
            data: { favoriteCount: { increment: 1 } }
          })
        ]);
        return { isFavorited: true, message: '收藏成功' };
      }
    },
    {
      windowMs: 60 * 60 * 1000, // 1 小时
      max: 60, // 最多 60 次
      keyType: 'user', // 按用户限流
      identifier: 'market-favorite',
      message: '收藏操作过于频繁，请稍后再试'
    }
  )
);
