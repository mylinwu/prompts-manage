import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import {
  withAuth,
  validateObjectId,
  ensureOwnership,
  getRouteParams,
  serializeDocuments,
  validateBody,
  ApiError,
  withRateLimit,
  AuthContext
} from '@/lib/api-utils';
import { z } from 'zod';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

const createVersionSchema = z.object({
  description: z.string().default('')
});

export const GET = withAuth(
  async (request: NextRequest, context: AuthContext & { params?: Promise<{ id: string }> }) => {
    const { id } = await getRouteParams(context);
    validateObjectId(id, '提示词ID');

    // 验证提示词所有权
    const prompt = await prisma.prompt.findUnique({
      where: { id }
    });

    if (!prompt) {
      throw new ApiError(404, '提示词不存在', 'PROMPT_NOT_FOUND');
    }

    ensureOwnership(prompt.userId, context.userId, '提示词');

    // 获取版本列表
    const versions = await prisma.promptVersion.findMany({
      where: { promptId: id },
      orderBy: { version: 'desc' }
    });

    return { versions: serializeDocuments(versions) };
  }
);

// 限流：每个用户每小时最多 60 次创建版本请求
export const POST = withAuth(
  withRateLimit(
    async (request: NextRequest, context: AuthContext & { params?: Promise<{ id: string }> }) => {
      const { id } = await getRouteParams(context);
      validateObjectId(id, '提示词ID');
      const { description } = await validateBody(request, createVersionSchema);

      // 验证提示词所有权
      const prompt = await prisma.prompt.findUnique({
        where: { id }
      });

      if (!prompt) {
        throw new ApiError(404, '提示词不存在', 'PROMPT_NOT_FOUND');
      }

      ensureOwnership(prompt.userId, context.userId, '提示词');

      // 获取当前最大版本号
      const lastVersion = await prisma.promptVersion.findFirst({
        where: { promptId: id },
        orderBy: { version: 'desc' }
      });

      const newVersionNum = lastVersion ? lastVersion.version + 1 : 1;

      const version = await prisma.promptVersion.create({
        data: {
          promptId: id,
          version: newVersionNum,
          name: prompt.name,
          prompt: prompt.prompt,
          description: description || `版本 ${newVersionNum}`,
          createdBy: context.userId
        }
      });

      return {
        id: version.id,
        promptId: version.promptId,
        version: version.version,
        name: version.name,
        prompt: version.prompt,
        description: version.description,
        createdAt: version.createdAt.toISOString(),
        createdBy: version.createdBy,
        message: `版本 ${newVersionNum} 创建成功`
      };
    },
    {
      windowMs: 60 * 60 * 1000, // 1 小时
      max: 60, // 最多 60 次
      keyType: 'user', // 按用户限流
      identifier: 'create-version',
      message: '创建版本请求过于频繁，请稍后再试'
    }
  )
);
