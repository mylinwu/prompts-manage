import { prisma } from '@/lib/prisma';
import agentsData from '@/data/agents.json';
import { logger } from '@/lib/logger';

async function initMarket() {
  try {
    logger.info('开始初始化市场数据...');

    // 清空现有市场数据
    await prisma.marketPrompt.deleteMany({});
    logger.info('已清空现有市场数据');

    // 转换数据格式并批量插入
    const result = await prisma.marketPrompt.createMany({
      data: agentsData.map(
        (agent: {
          name: string;
          prompt: string;
          emoji?: string;
          description?: string;
          group?: string[];
        }) => ({
          name: agent.name,
          prompt: agent.prompt,
          emoji: agent.emoji || '',
          description: agent.description || '',
          groups: agent.group || [],
          favoriteCount: 0
        })
      )
    });

    logger.info(`成功导入 ${result.count} 个市场提示词`);
    logger.info('市场数据初始化完成！');

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    logger.error('初始化失败:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

initMarket();
