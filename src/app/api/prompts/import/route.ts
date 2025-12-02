import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { withAuth, validateBody, withRateLimit, AuthContext } from '@/lib/api-utils';
import { z } from 'zod';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

const importSchema = z.object({
  agents: z
    .array(
      z.object({
        id: z.string().optional(), // id 是可选的，导入时可能没有
        name: z.string(),
        prompt: z.string(),
        emoji: z.string().optional(),
        description: z.string().optional(),
        group: z.array(z.string()).optional()
      })
    )
    .min(1, '导入数据不能为空')
});

// 限流：每个用户每小时最多 10 次导入请求
export const POST = withAuth(
  withRateLimit(
    async (request: NextRequest, context: AuthContext) => {
      const { userId } = context;
      // 验证请求体
      const { agents } = await validateBody(request, importSchema);

      // 批量创建提示词
      const result = await prisma.prompt.createMany({
        data: agents.map((agent) => ({
          userId,
          name: agent.name,
          prompt: agent.prompt,
          emoji: agent.emoji || '',
          description: agent.description || '',
          groups: agent.group || [],
          isPublished: false
        }))
      });

      return {
        success: true,
        count: result.count,
        message: `成功导入 ${result.count} 个提示词`
      };
    },
    {
      windowMs: 60 * 60 * 1000, // 1 小时
      max: 10, // 最多 10 次
      keyType: 'user', // 按用户限流
      identifier: 'import-prompts',
      message: '导入请求过于频繁，请稍后再试'
    }
  )
);
