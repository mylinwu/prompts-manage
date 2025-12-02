// 从 Prisma 重新导出类型
export type {
  Prompt,
  PromptVersion,
  MarketPrompt,
  Favorite,
  User,
  Account,
  Session,
} from '@prisma/client';

// 客户端使用的类型（序列化后的格式）
export interface PromptData {
  id: string;
  userId: string;
  name: string;
  prompt: string;
  emoji: string;
  description: string;
  groups: string[];
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PromptVersionData {
  id: string;
  promptId: string;
  version: number;
  name: string;
  prompt: string;
  description: string;
  createdAt: string;
  createdBy: string;
}

export interface MarketPromptData {
  id: string;
  originalPromptId?: string | null;
  userId?: string | null;
  name: string;
  prompt: string;
  emoji: string;
  description: string;
  groups: string[];
  publishedAt: string;
  favoriteCount: number;
  isFavorited?: boolean;
}

// Cherry Studio 导入导出格式
export interface AgentFormat {
  id: string;
  name: string;
  prompt: string;
  emoji?: string;
  description?: string;
  group?: string[];
}
