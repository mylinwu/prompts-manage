import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { withAuth, validateObjectId, getRouteParams, ApiError, AuthContext } from '@/lib/api-utils';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

export const POST = withAuth(
  async (request: NextRequest, context: AuthContext & { params?: Promise<{ id: string }> }) => {
    const { id } = await getRouteParams(context);
    validateObjectId(id, '市场提示词ID');

    // 查询市场提示词
    const marketPrompt = await prisma.marketPrompt.findUnique({
      where: { id }
    });

    if (!marketPrompt) {
      throw new ApiError(404, '市场提示词不存在', 'MARKET_PROMPT_NOT_FOUND');
    }

    // 克隆到用户的提示词库
    const newPrompt = await prisma.prompt.create({
      data: {
        userId: context.userId,
        name: marketPrompt.name,
        prompt: marketPrompt.prompt,
        emoji: marketPrompt.emoji || '',
        description: marketPrompt.description || '',
        groups: marketPrompt.groups || [],
        isPublished: false
      }
    });

    return {
      id: newPrompt.id,
      userId: newPrompt.userId,
      name: newPrompt.name,
      prompt: newPrompt.prompt,
      emoji: newPrompt.emoji,
      description: newPrompt.description,
      groups: newPrompt.groups,
      isPublished: newPrompt.isPublished,
      createdAt: newPrompt.createdAt.toISOString(),
      updatedAt: newPrompt.updatedAt.toISOString(),
      message: '克隆成功'
    };
  }
);
