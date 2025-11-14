import { getCollection } from '@/lib/db';
import { MarketPrompt } from '@/types/prompt';
import agentsData from '@/data/agents.json';
import { logger } from '@/lib/logger';

async function initMarket() {
  try {
    logger.info('开始初始化市场数据...');

    const users = await getCollection<any>('users');
    const prompts = await getCollection<any>('prompts');
    const favorites = await getCollection<any>('favorites');
    const market = await getCollection<MarketPrompt>('market_prompts');

    try {
      await users.createIndex({ email: 1 }, { unique: true, name: 'users_email_unique' });
      logger.info('已创建 users.email 唯一索引');
    } catch (e) {
      logger.warn('创建 users 索引失败', e);
    }

    try {
      await prompts.createIndex({ userId: 1, updatedAt: -1 }, { name: 'prompts_userId_updatedAt' });
      await prompts.createIndex(
        { name: 'text', description: 'text' },
        { name: 'prompts_text_index' }
      );
      logger.info('已创建 prompts 复合索引与文本索引');
    } catch (e) {
      logger.warn('创建 prompts 索引失败', e);
    }

    try {
      await market.createIndex(
        { favoriteCount: -1, publishedAt: -1 },
        { name: 'market_favorite_published' }
      );
      await market.createIndex(
        { name: 'text', description: 'text' },
        { name: 'market_text_index' }
      );
      logger.info('已创建 market_prompts 复合索引与文本索引');
    } catch (e) {
      logger.warn('创建 market_prompts 索引失败', e);
    }

    try {
      await favorites.createIndex(
        { userId: 1, marketPromptId: 1 },
        { unique: true, name: 'favorites_user_market_unique' }
      );
      logger.info('已创建 favorites 复合唯一索引');
    } catch (e) {
      logger.warn('创建 favorites 索引失败', e);
    }

    const collection = market;

    // 清空现有数据
    await collection.deleteMany({});
    logger.info('已清空现有市场数据');

    // 转换数据格式
    const marketPrompts: Omit<MarketPrompt, '_id'>[] = agentsData.map(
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
        publishedAt: new Date(),
        favoriteCount: 0
      })
    );

    // 批量插入
    const result = await collection.insertMany(marketPrompts as MarketPrompt[]);
    logger.info(`成功导入 ${result.insertedCount} 个市场提示词`);

    logger.info('市场数据初始化完成！');
    process.exit(0);
  } catch (error) {
    logger.error('初始化失败:', error);
    process.exit(1);
  }
}

initMarket();
