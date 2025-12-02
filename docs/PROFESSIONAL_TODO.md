# 系统架构专业化待办清单

> 目标：以系统架构为核心，提升安全性、性能、可维护性与工程化水平。任务按领域分组，含可交付成果与落地指引。

## 架构基础

- [ ] 梳理分层：引入服务层 `src/services/**` 与仓储层 `src/repos/**`，路由仅编排调用。
- [ ] 统一配置入口：新增 `src/lib/config.ts`，用 `zod` 校验环境变量并导出类型安全配置。
- [ ] 明确运行时：区分 Node/Edge 路由并设置 `runtime` 与缓存策略，减少不必要 `dynamic`。
- [ ] 端到端错误模型：统一错误码与响应结构，复用 `ApiError`，移除分散 `console.error`。
- [ ] 模块边界约定：禁止 UI/服务层直接访问 Mongo 集合，仅通过仓储接口调用。

## 安全与合规

- [ ] 登录限流与失败惩罚：为凭证登录增加用户/IP 限流与锁定窗口（参考 `src/lib/auth.ts:30-45`）。
- [ ] 安全响应头：在 `next.config.ts` 配置 `CSP/X-Frame-Options/Referrer-Policy/Permissions-Policy`。
- [ ] 环境变量强校验：生产构建校验 OAuth 必填（`GOOGLE/GITHUB`），缺参阻止部署。
- [ ] 会话安全：设置 Cookie `SameSite=strict`、`secure`，确认 NextAuth JWT 签名与过期策略。
- [ ] 依赖安全：集成 `eslint-plugin-security` 与供应链扫描（如 GitHub 审查或 Snyk）。

## 数据与持久化

- [ ] 索引与唯一约束迁移脚本：新增 `scripts/migrate-indexes.ts` 与命令 `pnpm migrate-indexes`。
- [ ] 建立关键索引：
  - [ ] `users.email` 唯一索引
  - [ ] `favorites.userId + marketPromptId` 复合唯一索引
  - [ ] `prompts.userId + updatedAt` 复合索引
  - [ ] `market_prompts.favoriteCount + publishedAt` 复合索引
  - [ ] 文本索引：`name/description`（市场与搜索）
- [ ] 数据模型类型化：移除集合的 `any`，补齐域类型（参考 `src/types/prompt.ts:27-45` 的风格）。
- [ ] 连接生命周期治理：以 `clientPromise` 统一初始化，避免重复 `connect` 调用（`src/lib/mongodb-client.ts:3-6`）。
- [ ] 备份与清洗：定义数据备份策略与匿名化流程（隐私与合规）。

## API 与领域层

- [ ] 统一限流存储：将 `withRateLimit` 从内存迁移 Redis，保持相同调用接口（`src/lib/api-utils.ts:448-504`）。
- [ ] CORS 策略：为公开接口限定来源与方法。
- [ ] 契约与文档：生成 OpenAPI 规范，使用代码生成共享类型到客户端。
- [ ] 权限策略：补充资源级授权规则（市场发布/克隆/删除的细化约束）。
- [ ] 入参/出参 Schema：路由入参出参统一 zod 校验并类型推导（复用 `validateBody`）。

## 性能与可扩展性

- [ ] 搜索优化：市场列表切换 `$text` 查询与文本索引（替换正则匹配，`src/app/api/market/prompts/route.ts:26-31`）。
- [ ] 缓存策略：针对半静态数据配置 `revalidate/stale-while-revalidate` 与 `ETag`/`Cache-Control`。
- [ ] 批量与分页治理：统一分页默认与上限，避免高成本查询（参考 `getPaginationParams`）。
- [ ] 热路径剖析：识别高频接口，增加索引与缓存；必要时引入队列处理耗时任务。
- [ ] 资源配额与降级：限流后用户提示与重试策略，提供功能降级路径。

## 可观测性

- [ ] 错误监控：接入 Sentry（前后端），统一错误上报与用户可读提示。
- [ ] 结构化日志：使用 `pino`，注入 `request-id`，替代分散的 `console.error`（如 `src/lib/api-utils.ts:496-502`）。
- [ ] 指标与追踪：接入 OpenTelemetry，记录关键 API 延迟、错误率与依赖健康。
- [ ] 审计日志：对敏感操作（注册、改密、删除）记录审计事件并持久化。

## 测试与质量保障

- [ ] 单元测试：引入 `Vitest`，覆盖中间件与工具（`withAuth/withOptionalAuth/withRateLimit/serializeDocument/getPaginationParams`）。
- [ ] 合约测试：使用 `supertest` 验证 API 契约（授权/限流/错误码）。
- [ ] 前端测试：`@testing-library/react` 覆盖关键交互组件（版本历史、导入导出）。
- [ ] 端到端测试：Playwright 跑核心用户流程（登录/创建/版本/市场/收藏）。
- [ ] 质量门槛：设定覆盖率阈值与变更保护（测试与 lint 必须通过）。

## CI/CD 与发布

- [ ] GitHub Actions：`install → lint → build → test → typecheck`，主干保护与合并策略。
- [ ] 预览环境：PR 预览部署（Vercel），注入必需环境（`NEXTAUTH_URL` 等）。
- [ ] 安全扫描：依赖漏洞与 Secret 检测。
- [ ] 版本与变更日志：Conventional Commits 与自动生成 changelog。
- [ ] 回滚策略：构建产物与环境版本化，提供快速回滚能力。

## 开发者体验

- [ ] 规范统一：引入 Prettier 与 `lint-staged`，提交前自动修复与格式化。
- [ ] 提交规范：Husky + Commitlint，提升协作一致性。
- [ ] 依赖治理：开启 Renovate，定期升级依赖与安全修复。
- [ ] 文档增强：补充生产配置与部署说明到 `README.md`。
- [ ] 脚手架：新增 `pnpm generate:route` 快速生成标准化路由模板（含校验与错误处理）。

## 前端体验与可维护性

- [ ] RSC 边界梳理：明确 Client 组件与 Server 组件边界，最小化 `'use client'` 范围。
- [ ] 可访问性：引入 `eslint-plugin-jsx-a11y`，修正组件的可访问性问题。
- [ ] 交互与状态：增强加载/骨架/错误边界，统一 Toast 文案与兜底策略。
- [ ] 性能优化：长列表分页与虚拟化，静态资源缓存与图片优化。
- [ ] 国际化：提取中文文案与日期格式，预留多语言支持。

## 运维与部署

- [ ] 环境矩阵：区分 dev/staging/prod 的环境变量、数据库与观测配置。
- [ ] 数据库池策略：确认连接池参数与地区部署策略（`src/lib/mongodb.ts:13-31`）。
- [ ] 作业与队列：为重任务接入队列（Redis + BullMQ），避免阻塞请求链路。
- [ ] 灰度发布：按路由/功能开关进行灰度并配合指标自动回退。
- [ ] 成本与容量：为集合大小、索引与查询成本建立监控与告警。

## 里程碑与优先级

- 第一阶段（2–3 周）：规范与类型、索引与唯一约束、登录限流、基础测试与 CI。
- 第二阶段（2–4 周）：Redis 限流迁移、OpenAPI 契约、日志与观测、搜索优化与缓存策略。
- 第三阶段（持续）：DX 提升、运维与灰度、国际化与前端体验优化。
