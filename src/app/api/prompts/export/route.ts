import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { AgentFormat } from '@/types/prompt';
import { withAuth, AuthContext } from '@/lib/api-utils';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

export const GET = withAuth(async (request: NextRequest, context: AuthContext) => {
  const { userId } = context;
  const searchParams = request.nextUrl.searchParams;
  const ids = searchParams.get('ids')?.split(',').filter(Boolean);

  const prompts = await prisma.prompt.findMany({
    where: {
      userId,
      ...(ids && ids.length > 0 ? { id: { in: ids } } : {})
    }
  });

  // 转换为 Agent 格式
  const agents: AgentFormat[] = prompts.map((p) => ({
    id: p.id,
    name: p.name,
    prompt: p.prompt,
    emoji: p.emoji,
    description: p.description,
    group: p.groups
  }));

  return agents;
});
