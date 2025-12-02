import { prisma } from '@/lib/prisma';
import { NextRequest } from 'next/server';
import {
  withAuth,
  validateObjectId,
  ensureOwnership,
  getRouteParams,
  serializeDocument,
  ApiError,
  AuthContext
} from '@/lib/api-utils';

// 强制动态渲染，因为使用了认证相关的 headers
export const dynamic = 'force-dynamic';

export const POST = withAuth(
  async (
    request: NextRequest,
    context: AuthContext & { params?: Promise<{ id: string; versionId: string }> }
  ) => {
    const { id, versionId } = await getRouteParams(context);
    validateObjectId(id, '提示词ID');
    validateObjectId(versionId, '版本ID');

    // 验证提示词所有权
    const prompt = await prisma.prompt.findUnique({
      where: { id }
    });

    if (!prompt) {
      throw new ApiError(404, '提示词不存在', 'PROMPT_NOT_FOUND');
    }

    ensureOwnership(prompt.userId, context.userId, '提示词');

    // 获取版本数据
    const version = await prisma.promptVersion.findFirst({
      where: {
        id: versionId,
        promptId: id
      }
    });

    if (!version) {
      throw new ApiError(404, '版本不存在', 'VERSION_NOT_FOUND');
    }

    // 恢复提示词内容
    const updated = await prisma.prompt.update({
      where: { id },
      data: {
        name: version.name,
        prompt: version.prompt
      }
    });

    return {
      ...serializeDocument(updated),
      message: `已恢复到版本 ${version.version}`
    };
  }
);
