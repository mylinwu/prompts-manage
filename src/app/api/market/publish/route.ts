import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { revalidatePath } from 'next/cache';
import {
  withAuth,
  validateBody,
  validateObjectId,
  ApiError,
  withRateLimit,
  AuthContext
} from '@/lib/api-utils';
import { z } from 'zod';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

const publishSchema = z.object({
  promptId: z.string().min(1, '提示词ID不能为空')
});

// 限流：每个用户每天最多 30 次发布请求
export const POST = withAuth(
  withRateLimit(
    async (request: NextRequest, context: AuthContext) => {
      const { userId } = context;
      // 验证请求体
      const { promptId } = await validateBody(request, publishSchema);
      validateObjectId(promptId, '提示词ID');

      // 验证提示词所有权
      const prompt = await prisma.prompt.findFirst({
        where: {
          id: promptId,
          userId
        }
      });

      if (!prompt) {
        throw new ApiError(404, '提示词不存在', 'PROMPT_NOT_FOUND');
      }

      // 检查是否已发布
      const existing = await prisma.marketPrompt.findFirst({
        where: {
          originalPromptId: promptId,
          userId
        }
      });

      if (existing) {
        // 更新已发布的提示词
        await prisma.marketPrompt.update({
          where: { id: existing.id },
          data: {
            name: prompt.name,
            prompt: prompt.prompt,
            emoji: prompt.emoji,
            description: prompt.description,
            groups: prompt.groups,
            publishedAt: new Date()
          }
        });

        // 使市场 API 缓存失效
        revalidatePath('/api/market/prompts');

        return {
          id: existing.id,
          message: '提示词已更新到市场'
        };
      } else {
        // 新发布
        const [marketPrompt] = await prisma.$transaction([
          prisma.marketPrompt.create({
            data: {
              originalPromptId: promptId,
              userId,
              name: prompt.name,
              prompt: prompt.prompt,
              emoji: prompt.emoji || '',
              description: prompt.description || '',
              groups: prompt.groups || [],
              favoriteCount: 0
            }
          }),
          prisma.prompt.update({
            where: { id: promptId },
            data: { isPublished: true }
          })
        ]);

        // 使市场 API 缓存失效
        revalidatePath('/api/market/prompts');
        revalidatePath('/api/market/prompts/groups');

        return {
          id: marketPrompt.id,
          message: '提示词已发布到市场'
        };
      }
    },
    {
      windowMs: 24 * 60 * 60 * 1000, // 24 小时
      max: 30, // 最多 30 次
      keyType: 'user', // 按用户限流
      identifier: 'market-publish',
      message: '发布请求过于频繁，请明天再试'
    }
  )
);
