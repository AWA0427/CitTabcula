/**
 * 工作台空态展示的三个示例案例
 *
 * 只承载展示用的元信息；真实案例内容在服务端（server/lib/demo.ts）
 */

export interface DemoMeta {
  id: string;
  index: string;
  title: string;
  meta: string;
  line: string;
  tags: string[];
}

export const DEMO_META: DemoMeta[] = [
  {
    id: 'consumer-q3',
    index: '01',
    title: '澄野生活 Q3 经营复盘',
    meta: '消费零售 · 全渠道',
    line: 'GMV 超额，但库存与同比口径埋着两颗雷',
    tags: ['品类达成', '库存风险', '同比缺基期'],
  },
  {
    id: 'saas-sprint',
    index: '02',
    title: '云栈科技 Sprint 42',
    meta: 'SaaS · 研发效能',
    line: '交付率 91.1% 不是瓶颈，14 分钟 CI 才是',
    tags: ['DORA 视角', 'CI 瓶颈', 'Safari 缺陷'],
  },
  {
    id: 'marketing-roi',
    index: '03',
    title: '远望智能 9 月获客',
    meta: 'B2B SaaS · 市场增长',
    line: 'CPL 最低的渠道，正在偷偷吃掉销售时间',
    tags: ['渠道质量', '归因污染', '预算再分配'],
  },
];
