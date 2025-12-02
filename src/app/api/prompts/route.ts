import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import {
  withAuth,
  getPaginationParams,
  serializeDocuments,
  validateBody,
  AuthContext
} from '@/lib/api-utils';
import { z } from 'zod';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

const createPromptSchema = z.object({
  name: z.string().min(1, '名称不能为空'),
  prompt: z.string().min(1, '提示词内容不能为空'),
  emoji: z.string().default(''),
  description: z.string().default(''),
  groups: z.array(z.string()).default([])
});

export const GET = withAuth(async (request: NextRequest, context: AuthContext) => {
  const { userId } = context;
  const searchParams = request.nextUrl.searchParams;
  const group = searchParams.get('group');
  const { page, pageSize, skip, limit } = getPaginationParams(request, 30, 30);

  const where = {
    userId,
    ...(group && group !== '全部' ? { groups: { has: group } } : {})
  };

  const [total, prompts] = await Promise.all([
    prisma.prompt.count({ where }),
    prisma.prompt.findMany({
      where,
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit
    })
  ]);

  return {
    prompts: serializeDocuments(prompts),
    total,
    page,
    pageSize,
    totalPages: Math.ceil(total / pageSize)
  };
});

export const POST = withAuth(async (request: NextRequest, context: AuthContext) => {
  const { userId } = context;
  // 验证请求体
  const { name, prompt, emoji, description, groups } = await validateBody(
    request,
    createPromptSchema
  );

  // 创建提示词和初始版本
  const newPrompt = await prisma.prompt.create({
    data: {
      userId,
      name,
      prompt,
      emoji,
      description,
      groups,
      isPublished: false,
      versions: {
        create: {
          version: 1,
          name,
          prompt,
          description: '初始版本',
          createdBy: userId
        }
      }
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
    updatedAt: newPrompt.updatedAt.toISOString()
  };
});
