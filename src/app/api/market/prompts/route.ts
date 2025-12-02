import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import { withOptionalAuth, getPaginationParams, AuthContext } from '@/lib/api-utils';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

// 启用 Next.js 缓存，60秒后重新验证
export const revalidate = 600;

export const GET = withOptionalAuth(async (request: NextRequest, context: Partial<AuthContext>) => {
  const { userId } = context;
  const searchParams = request.nextUrl.searchParams;
  const group = searchParams.get('group');
  const search = searchParams.get('search');
  const { page, pageSize: limit, skip } = getPaginationParams(request, 50, 100);

  const where = {
    ...(group && group !== '全部' ? { groups: { has: group } } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' as const } },
            { description: { contains: search, mode: 'insensitive' as const } }
          ]
        }
      : {})
  };

  const [total, prompts] = await Promise.all([
    prisma.marketPrompt.count({ where }),
    prisma.marketPrompt.findMany({
      where,
      orderBy: [{ favoriteCount: 'desc' }, { publishedAt: 'desc' }],
      skip,
      take: limit
    })
  ]);

  // 如果用户已登录，检查收藏状态
  let favoriteIds: Set<string> = new Set();
  if (userId) {
    const favorites = await prisma.favorite.findMany({
      where: { userId },
      select: { marketPromptId: true }
    });
    favoriteIds = new Set(favorites.map((f) => f.marketPromptId));
  }

  const data = prompts.map((p) => ({
    id: p.id,
    originalPromptId: p.originalPromptId,
    userId: p.userId,
    name: p.name,
    prompt: p.prompt,
    emoji: p.emoji,
    description: p.description,
    groups: p.groups,
    publishedAt: p.publishedAt.toISOString(),
    favoriteCount: p.favoriteCount,
    isFavorited: userId ? favoriteIds.has(p.id) : false
  }));

  return {
    prompts: data,
    total,
    page,
    limit,
    totalPages: Math.ceil(total / limit)
  };
});
