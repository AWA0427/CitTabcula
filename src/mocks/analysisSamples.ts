import type { AnalysisResult } from '@shared/types';

/**
 * 由真实后端产物导出的分析结果（scripts/gen-mock-fixtures.mjs 生成，请勿手改）
 *
 * 用途：VITE_USE_MOCK=1 时前端在没有后端、没有 API Key 的情况下也能跑完整链路
 * 重新生成：pnpm dev 起服务后执行 node scripts/gen-mock-fixtures.mjs 3000
 */

export const CONSUMER_Q3 = {
  "id": "mock-consumer-q3",
  "title": "澄野生活 Q3 经营复盘",
  "subtitle": "消费品牌 · 全渠道 · 2026 Q3",
  "summary": "Q3 GMV 1,840 万元，目标达成率 115.0%，增长主要由智能数码（120.0%）与居家日用（166.7%）拉动；服饰箱包是唯一未达标品类（97.1%），并伴随 95 万元滞销库存与仓储成本 +18% 的压力全店退货率 7.2%，但缺少服饰分品类退货数据，不能直接推断服饰退货改善管理层口径的同比增速缺少基期绝对值，已标记为待核实，不进入高管结论",
  "healthScore": 82,
  "kpis": [
    {
      "id": "kpi-gmv",
      "label": "Q3 全渠道 GMV",
      "value": "1,840",
      "unit": "万元",
      "change": "目标达成 115.0%",
      "trend": "up",
      "description": "目标 1,600 万元，超额 240 万元",
      "claimId": "c-gmv"
    },
    {
      "id": "kpi-return",
      "label": "整体退货率",
      "value": "7.2",
      "unit": "%",
      "change": "环比 -1.4pp",
      "trend": "up",
      "description": "缺少分品类退货率，暂不能归因",
      "claimId": "c-return"
    },
    {
      "id": "kpi-inventory",
      "label": "服饰滞销库存",
      "value": "95",
      "unit": "万元",
      "change": "仓储成本 +18%",
      "trend": "down",
      "description": "当前最确定的现金流风险",
      "claimId": "c-inventory"
    },
    {
      "id": "kpi-budget",
      "label": "剩余投放预算",
      "value": "210",
      "unit": "万元",
      "change": "待重新分配",
      "trend": "neutral",
      "description": "需先统一渠道 ROI 口径",
      "claimId": "c-budget"
    }
  ],
  "charts": [
    {
      "id": "chart-category",
      "title": "品类目标 vs 实际 GMV",
      "type": "bar",
      "description": "服饰箱包是唯一未达标品类；居家日用超额最明显",
      "categories": [
        "智能数码",
        "美妆护肤",
        "服饰箱包",
        "居家日用"
      ],
      "series": [
        {
          "name": "季度目标",
          "data": [
            650,
            480,
            350,
            120
          ],
          "color": "var(--chart-muted)"
        },
        {
          "name": "实际 GMV",
          "data": [
            780,
            520,
            340,
            200
          ],
          "color": "var(--accent)"
        }
      ],
      "claimIds": [
        "c-digital",
        "c-beauty",
        "c-apparel",
        "c-home"
      ]
    },
    {
      "id": "chart-roi",
      "title": "渠道 ROI 对比",
      "type": "bar",
      "description": "搜索自营 ROI 最高，但三类渠道的归因窗口需要统一",
      "categories": [
        "抖音直播",
        "小红书",
        "搜索自营"
      ],
      "series": [
        {
          "name": "ROI",
          "data": [
            3.6,
            4.1,
            5.2
          ],
          "color": "var(--verified)"
        }
      ],
      "claimIds": [
        "c-douyin-roi",
        "c-xhs-roi",
        "c-search-roi"
      ]
    },
    {
      "id": "chart-share",
      "title": "GMV 品类结构",
      "type": "pie",
      "description": "智能数码贡献约 42.4%，是当前的增长基本盘",
      "categories": [
        "智能数码",
        "美妆护肤",
        "服饰箱包",
        "居家日用"
      ],
      "series": [
        {
          "name": "GMV 占比",
          "data": [
            42.4,
            28.3,
            18.5,
            10.8
          ]
        }
      ],
      "claimIds": [
        "c-gmv",
        "c-digital",
        "c-beauty",
        "c-apparel",
        "c-home"
      ]
    }
  ],
  "insights": [
    {
      "id": "ins-growth",
      "title": "增长由数码与家居拉动，服饰是唯一缺口",
      "body": "智能数码超额 130 万元、居家日用超额 80 万元；服饰箱包差目标 10 万元Q4 不应把预算平均撒向所有品类，应优先守住数码的供给与家居的动销，同时单独处理服饰库存",
      "impact": "high",
      "category": "品类策略",
      "claimIds": [
        "c-digital",
        "c-home",
        "c-apparel"
      ]
    },
    {
      "id": "ins-inventory",
      "title": "95 万滞销库存是当前最确定的现金流风险",
      "body": "服饰库存 95 万元，仓储成本环比 +18%清仓能回笼现金，但会稀释毛利；决策表应同时列出折扣、预计回款和毛利损失，而不是只写「清库存」",
      "impact": "high",
      "category": "库存风险",
      "claimIds": [
        "c-inventory",
        "c-warehouse"
      ]
    },
    {
      "id": "ins-returns",
      "title": "全店退货率 7.2% 不能直接证明服饰退货改善",
      "body": "当前材料只有全店退货率，没有服饰分品类退货率全店均值可能被低退货品类稀释；建议补充分品类、分渠道退货数据后再判断",
      "impact": "medium",
      "category": "经营质量",
      "claimIds": [
        "c-return"
      ]
    },
    {
      "id": "ins-yoy",
      "title": "同比 +28.4% 缺少基期，已从高管摘要中拦截",
      "body": "材料只给了同比百分比，没有去年同期绝对值、统计范围和口径变化该主张无法交叉验证，系统将其标记为「待核实」，避免把未经证实的增长写进结论",
      "impact": "medium",
      "category": "数据质量",
      "claimIds": [
        "c-yoy"
      ]
    },
    {
      "id": "ins-channel",
      "title": "预算再分配前，先统一 ROI 口径",
      "body": "搜索 ROI 5.2、小红书 4.1、抖音 3.6，但内容渠道存在长尾转化与品牌溢出，短周期 ROI 会低估内容价值建议统一「毛利 / 投放费用」口径并拉长归因窗口",
      "impact": "medium",
      "category": "渠道策略",
      "claimIds": [
        "c-search-roi",
        "c-xhs-roi",
        "c-douyin-roi"
      ]
    }
  ],
  "actions": [
    {
      "id": "act-beauty",
      "task": "输出美妆双 11 核心组套方案",
      "owner": "苏禾",
      "deadline": "2026-10-31",
      "priority": "high",
      "status": "in_progress",
      "claimId": "c-beauty"
    },
    {
      "id": "act-clearance",
      "task": "启动服饰专场清仓直播，目标两周消化 60% 滞销库存",
      "owner": "顾言",
      "deadline": "2026-11-03",
      "priority": "urgent",
      "status": "pending",
      "claimId": "c-inventory"
    },
    {
      "id": "act-roi",
      "task": "完成全渠道 ROI 动态看板，统一归因口径",
      "owner": "陈放",
      "deadline": "2026-11-05",
      "priority": "high",
      "status": "pending",
      "claimId": "c-search-roi"
    },
    {
      "id": "act-yoy",
      "task": "补齐去年同期 GMV 绝对值与统计口径，重新验证同比",
      "owner": "周宁",
      "deadline": "2026-10-29",
      "priority": "normal",
      "status": "pending",
      "claimId": "c-yoy"
    }
  ],
  "claims": [
    {
      "id": "c-gmv",
      "text": "Q3 全渠道 GMV：1,840 万元",
      "metric": "Q3 全渠道 GMV",
      "value": 1840,
      "displayValue": "1,840 万元",
      "unit": "万元",
      "quote": "Q3 全渠道 GMV 完成 1,840 万元",
      "category": "经营总盘",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-gmv"
      ]
    },
    {
      "id": "c-target",
      "text": "Q3 GMV 目标：1,600 万元",
      "metric": "Q3 GMV 目标",
      "value": 1600,
      "displayValue": "1,600 万元",
      "unit": "万元",
      "quote": "季度目标 1,600 万元",
      "category": "经营总盘",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-target"
      ]
    },
    {
      "id": "c-achievement",
      "text": "GMV 目标达成率：115.0%",
      "metric": "GMV 目标达成率",
      "value": 115,
      "displayValue": "115.0%",
      "unit": "%",
      "quote": "Q3 全渠道 GMV 完成 1,840 万元，季度目标 1,600 万元",
      "category": "经营总盘",
      "formula": "1,840 ÷ 1,600 = 115.0%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-achievement"
      ]
    },
    {
      "id": "c-return",
      "text": "整体退货率：7.2%",
      "metric": "整体退货率",
      "value": 7.2,
      "displayValue": "7.2%",
      "unit": "%",
      "quote": "整体退货率 7.2%",
      "category": "经营质量",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-return"
      ]
    },
    {
      "id": "c-yoy",
      "text": "GMV 同比增长：28.4%",
      "metric": "GMV 同比增长",
      "value": 28.4,
      "displayValue": "28.4%",
      "unit": "%",
      "quote": "管理层口径称同比增长 28.4%",
      "category": "经营总盘",
      "status": "partial",
      "confidence": 0.62,
      "evidenceIds": [
        "ev-c-yoy"
      ],
      "criticNote": "材料未附去年同期绝对值（基期），无法验证同比口径与统计范围，暂不进入高管摘要"
    },
    {
      "id": "c-digital",
      "text": "智能数码 GMV：780 万元",
      "metric": "智能数码 GMV",
      "value": 780,
      "displayValue": "780 万元",
      "unit": "万元",
      "quote": "智能数码：GMV 780 万元，目标 650 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-digital"
      ]
    },
    {
      "id": "c-digital-target",
      "text": "智能数码目标：650 万元",
      "metric": "智能数码目标",
      "value": 650,
      "displayValue": "650 万元",
      "unit": "万元",
      "quote": "目标 650 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-digital-target"
      ]
    },
    {
      "id": "c-digital-rate",
      "text": "智能数码达成率：120.0%",
      "metric": "智能数码达成率",
      "value": 120,
      "displayValue": "120.0%",
      "unit": "%",
      "quote": "智能数码：GMV 780 万元，目标 650 万元",
      "category": "品类",
      "formula": "780 ÷ 650 = 120.0%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-digital-rate"
      ]
    },
    {
      "id": "c-beauty",
      "text": "美妆护肤 GMV：520 万元",
      "metric": "美妆护肤 GMV",
      "value": 520,
      "displayValue": "520 万元",
      "unit": "万元",
      "quote": "美妆护肤：GMV 520 万元，目标 480 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-beauty"
      ]
    },
    {
      "id": "c-beauty-target",
      "text": "美妆护肤目标：480 万元",
      "metric": "美妆护肤目标",
      "value": 480,
      "displayValue": "480 万元",
      "unit": "万元",
      "quote": "目标 480 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-beauty-target"
      ]
    },
    {
      "id": "c-beauty-rate",
      "text": "美妆护肤达成率：108.3%",
      "metric": "美妆护肤达成率",
      "value": 108.3,
      "displayValue": "108.3%",
      "unit": "%",
      "quote": "美妆护肤：GMV 520 万元，目标 480 万元",
      "category": "品类",
      "formula": "520 ÷ 480 = 108.3%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-beauty-rate"
      ]
    },
    {
      "id": "c-apparel",
      "text": "服饰箱包 GMV：340 万元",
      "metric": "服饰箱包 GMV",
      "value": 340,
      "displayValue": "340 万元",
      "unit": "万元",
      "quote": "服饰箱包：GMV 340 万元，目标 350 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-apparel"
      ]
    },
    {
      "id": "c-apparel-target",
      "text": "服饰箱包目标：350 万元",
      "metric": "服饰箱包目标",
      "value": 350,
      "displayValue": "350 万元",
      "unit": "万元",
      "quote": "目标 350 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-apparel-target"
      ]
    },
    {
      "id": "c-apparel-rate",
      "text": "服饰箱包达成率：97.1%",
      "metric": "服饰箱包达成率",
      "value": 97.1,
      "displayValue": "97.1%",
      "unit": "%",
      "quote": "服饰箱包：GMV 340 万元，目标 350 万元",
      "category": "品类",
      "formula": "340 ÷ 350 = 97.1%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-apparel-rate"
      ]
    },
    {
      "id": "c-home",
      "text": "居家日用 GMV：200 万元",
      "metric": "居家日用 GMV",
      "value": 200,
      "displayValue": "200 万元",
      "unit": "万元",
      "quote": "居家日用：GMV 200 万元，目标 120 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-home"
      ]
    },
    {
      "id": "c-home-target",
      "text": "居家日用目标：120 万元",
      "metric": "居家日用目标",
      "value": 120,
      "displayValue": "120 万元",
      "unit": "万元",
      "quote": "目标 120 万元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-home-target"
      ]
    },
    {
      "id": "c-home-rate",
      "text": "居家日用达成率：166.7%",
      "metric": "居家日用达成率",
      "value": 166.7,
      "displayValue": "166.7%",
      "unit": "%",
      "quote": "居家日用：GMV 200 万元，目标 120 万元",
      "category": "品类",
      "formula": "200 ÷ 120 = 166.7%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-home-rate"
      ]
    },
    {
      "id": "c-inventory",
      "text": "服饰滞销库存：95 万元",
      "metric": "服饰滞销库存",
      "value": 95,
      "displayValue": "95 万元",
      "unit": "万元",
      "quote": "服饰滞销库存 95 万元",
      "category": "风险",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-inventory"
      ]
    },
    {
      "id": "c-warehouse",
      "text": "仓储占用成本环比：+18%",
      "metric": "仓储占用成本环比",
      "value": 18,
      "displayValue": "+18%",
      "unit": "%",
      "quote": "仓储占用成本环比上升 18%",
      "category": "风险",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-warehouse"
      ]
    },
    {
      "id": "c-budget",
      "text": "剩余投放预算：210 万元",
      "metric": "剩余投放预算",
      "value": 210,
      "displayValue": "210 万元",
      "unit": "万元",
      "quote": "市场部剩余投放预算 210 万元",
      "category": "资源",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-budget"
      ]
    },
    {
      "id": "c-douyin-roi",
      "text": "抖音直播 ROI：3.6",
      "metric": "抖音直播 ROI",
      "value": 3.6,
      "displayValue": "3.6",
      "quote": "ROI 3.6",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-douyin-roi"
      ]
    },
    {
      "id": "c-xhs-roi",
      "text": "小红书 ROI：4.1",
      "metric": "小红书 ROI",
      "value": 4.1,
      "displayValue": "4.1",
      "quote": "ROI 4.1",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-xhs-roi"
      ]
    },
    {
      "id": "c-search-roi",
      "text": "搜索自营 ROI：5.2",
      "metric": "搜索自营 ROI",
      "value": 5.2,
      "displayValue": "5.2",
      "quote": "ROI 5.2",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-search-roi"
      ]
    },
    {
      "id": "c-headphone-aov",
      "text": "AI 降噪耳机客单价：680 元",
      "metric": "AI 降噪耳机客单价",
      "value": 680,
      "displayValue": "680 元",
      "unit": "元",
      "quote": "AI 降噪耳机客单价 680 元",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-headphone-aov"
      ]
    },
    {
      "id": "c-repeat",
      "text": "抗老精华复购率：34%",
      "metric": "抗老精华复购率",
      "value": 34,
      "displayValue": "34%",
      "unit": "%",
      "quote": "抗老精华复购率 34%",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-repeat"
      ]
    },
    {
      "id": "c-sell-through",
      "text": "秋装动销率：61%",
      "metric": "秋装动销率",
      "value": 61,
      "displayValue": "61%",
      "unit": "%",
      "quote": "动销率 61%",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-sell-through"
      ]
    },
    {
      "id": "c-home-share",
      "text": "极简收纳系列贡献：46%",
      "metric": "极简收纳系列贡献",
      "value": 46,
      "displayValue": "46%",
      "unit": "%",
      "quote": "极简收纳系列贡献 46%",
      "category": "品类",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-c-home-share"
      ]
    }
  ],
  "evidence": [
    {
      "id": "ev-c-gmv",
      "claimId": "c-gmv",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "Q3 全渠道 GMV 完成 1,840 万元",
      "locator": "第 4 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-target",
      "claimId": "c-target",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "季度目标 1,600 万元",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-achievement",
      "claimId": "c-achievement",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "Q3 全渠道 GMV 完成 1,840 万元，季度目标 1,600 万元",
      "locator": "第 4 段",
      "method": "computed",
      "formula": "1,840 ÷ 1,600 = 115.0%",
      "inputs": [
        {
          "label": "来源",
          "value": "澄野生活_Q3经营复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-return",
      "claimId": "c-return",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "整体退货率 7.2%",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-yoy",
      "claimId": "c-yoy",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "管理层口径称同比增长 28.4%",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.62,
      "verified": false,
      "note": "材料未附去年同期绝对值（基期），无法验证同比口径与统计范围，暂不进入高管摘要"
    },
    {
      "id": "ev-c-digital",
      "claimId": "c-digital",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "智能数码：GMV 780 万元，目标 650 万元",
      "locator": "第 6 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-digital-target",
      "claimId": "c-digital-target",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "目标 650 万元",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-digital-rate",
      "claimId": "c-digital-rate",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "智能数码：GMV 780 万元，目标 650 万元",
      "locator": "第 6 段",
      "method": "computed",
      "formula": "780 ÷ 650 = 120.0%",
      "inputs": [
        {
          "label": "来源",
          "value": "澄野生活_Q3经营复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-beauty",
      "claimId": "c-beauty",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "美妆护肤：GMV 520 万元，目标 480 万元",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-beauty-target",
      "claimId": "c-beauty-target",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "目标 480 万元",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-beauty-rate",
      "claimId": "c-beauty-rate",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "美妆护肤：GMV 520 万元，目标 480 万元",
      "locator": "第 7 段",
      "method": "computed",
      "formula": "520 ÷ 480 = 108.3%",
      "inputs": [
        {
          "label": "来源",
          "value": "澄野生活_Q3经营复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-apparel",
      "claimId": "c-apparel",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "服饰箱包：GMV 340 万元，目标 350 万元",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-apparel-target",
      "claimId": "c-apparel-target",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "目标 350 万元",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-apparel-rate",
      "claimId": "c-apparel-rate",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "服饰箱包：GMV 340 万元，目标 350 万元",
      "locator": "第 8 段",
      "method": "computed",
      "formula": "340 ÷ 350 = 97.1%",
      "inputs": [
        {
          "label": "来源",
          "value": "澄野生活_Q3经营复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-home",
      "claimId": "c-home",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "居家日用：GMV 200 万元，目标 120 万元",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-home-target",
      "claimId": "c-home-target",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "目标 120 万元",
      "locator": "第 10 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-home-rate",
      "claimId": "c-home-rate",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "居家日用：GMV 200 万元，目标 120 万元",
      "locator": "第 9 段",
      "method": "computed",
      "formula": "200 ÷ 120 = 166.7%",
      "inputs": [
        {
          "label": "来源",
          "value": "澄野生活_Q3经营复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-inventory",
      "claimId": "c-inventory",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "服饰滞销库存 95 万元",
      "locator": "第 15 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-warehouse",
      "claimId": "c-warehouse",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "仓储占用成本环比上升 18%",
      "locator": "第 16 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-budget",
      "claimId": "c-budget",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "市场部剩余投放预算 210 万元",
      "locator": "第 16 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-douyin-roi",
      "claimId": "c-douyin-roi",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "ROI 3.6",
      "locator": "第 12 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-xhs-roi",
      "claimId": "c-xhs-roi",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "ROI 4.1",
      "locator": "第 13 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-search-roi",
      "claimId": "c-search-roi",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "ROI 5.2",
      "locator": "第 14 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-headphone-aov",
      "claimId": "c-headphone-aov",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "AI 降噪耳机客单价 680 元",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-repeat",
      "claimId": "c-repeat",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "抗老精华复购率 34%",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-sell-through",
      "claimId": "c-sell-through",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "动销率 61%",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-c-home-share",
      "claimId": "c-home-share",
      "sourceId": "demo-consumer",
      "sourceName": "澄野生活_Q3经营复盘纪要.txt",
      "quote": "极简收纳系列贡献 46%",
      "locator": "第 10 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    }
  ],
  "benchmarks": [
    {
      "id": "bm-gmv-decompose",
      "title": "GMV 目标达成率的三因素拆解",
      "source": "公开电商运营实践汇编",
      "year": "2025",
      "excerpt": "GMV 达成率适合做结果指标，但不能单独解释原因常用拆解为：GMV ≈ 曝光 × 进店率 × 下单转化率 × 客单价 ×（1 − 退货率）当目标未达成时，应先定位是流量、转化、客单还是退货环节出现偏差，再决定是加预算、调货盘还是改权益仅凭 GMV 同比或环比，无法判断增长是否由折扣换来的",
      "score": 35.761
    },
    {
      "id": "bm-retail-returns",
      "title": "零售退货率：品类差异与拆解口径",
      "source": "NRF 2024 Consumer Returns Report（公开摘要）",
      "year": "2024",
      "excerpt": "促销期与直播渠道的退货压力也会上升分析时应至少拆成「品类 × 渠道 × 退货原因」三层，并把退货率与折扣率、客单价一起看全店退货率下降，可能只是低退货品类占比上升，并不代表经营质量改善",
      "score": 28.307
    },
    {
      "id": "bm-okr",
      "title": "决议事项的 SMART 与责任人绑定",
      "source": "公开 OKR / 项目管理实践",
      "year": "2024",
      "excerpt": "会议决议要可执行，至少应包含：明确动作、唯一责任人、截止时间、可验证的完成标准目标（例如「两周消化 60% 滞销库存」）不是已完成事实，不能在经营摘要中写成结果复盘时应区分「已发生的数据」与「计划中的动作」，并把待办与原始决议句绑定，避免执行过程中丢失上下文",
      "score": 15.893
    }
  ],
  "agentSteps": [
    {
      "id": "step-1-plan",
      "order": 1,
      "stage": "plan",
      "title": "规划分析路径",
      "detail": "识别为叙事材料：选择「主张抽取 + 数值校验 + 基准检索」路径",
      "status": "completed",
      "durationMs": 24,
      "tools": [
        {
          "id": "tool-plan_analysis-ywnylb",
          "name": "plan_analysis",
          "label": "规划器",
          "args": {
            "kind": "transcript",
            "caseId": "consumer-q3"
          },
          "result": "叙事材料分析路径",
          "durationMs": 24,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-2-parse",
      "order": 2,
      "stage": "parse",
      "title": "解析与脱敏",
      "detail": "读取 669 字符；示例材料已完成 PII 检查",
      "status": "completed",
      "durationMs": 38,
      "tools": [
        {
          "id": "tool-parse_document-6bfp9x",
          "name": "parse_document",
          "label": "文档解析",
          "args": {
            "name": "澄野生活_Q3经营复盘纪要.txt",
            "kind": "transcript"
          },
          "result": "669 字符",
          "durationMs": 38,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-3-extract",
      "order": 3,
      "stage": "extract",
      "title": "抽取主张",
      "detail": "从案例材料中抽取 27 条主张，全部带原文引用",
      "status": "completed",
      "durationMs": 186,
      "tools": [
        {
          "id": "tool-extract_claims-96gj5p",
          "name": "extract_claims",
          "label": "证据抽取",
          "args": {
            "mode": "demo",
            "claims": 27
          },
          "result": "27 条候选",
          "durationMs": 186,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-4-verify",
      "order": 4,
      "stage": "verify",
      "title": "确定性数值校验",
      "detail": "逐条比对引文与公式：26 条通过，1 条标记待核实",
      "status": "completed",
      "durationMs": 31,
      "tools": [
        {
          "id": "tool-verify_numeric_claim-r10eew",
          "name": "verify_numeric_claim",
          "label": "数值校验器",
          "args": {
            "claims": 27,
            "method": "quote + formula"
          },
          "result": "26 条通过",
          "durationMs": 31,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-5-retrieve",
      "order": 5,
      "stage": "retrieve",
      "title": "检索行业基准",
      "detail": "BM25 召回 3 条基准片段，用于解释而非替代企业数据",
      "status": "completed",
      "durationMs": 18,
      "tools": [
        {
          "id": "tool-search_benchmark-7xiuwi",
          "name": "search_benchmark",
          "label": "RAG 检索",
          "args": {
            "query": "澄野生活 Q3 经营复盘 Q3 全渠道 GMV 1,840 万元 Q3 GMV 目标 1,600 万元 GMV 目标达成率 115.0% 整体退货率 7.2% 智能数码 GMV 780 万元 智能数码目标 650 万元 智能数码达成率 120.0% 美妆护肤 GMV 520 万元 美妆护肤目标 480 万元 美妆护肤达成率 108.3%",
            "topK": 3
          },
          "result": "GMV 目标达成率的三因素拆解；零售退货率：品类差异与拆解口径；决议事项的 SMART 与责任人绑定",
          "durationMs": 18,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-6-analyze",
      "order": 6,
      "stage": "analyze",
      "title": "综合经营看板",
      "detail": "生成 4 个 KPI、3 个图表",
      "status": "completed",
      "durationMs": 210,
      "tools": [
        {
          "id": "tool-compose_dashboard-j3h1zz",
          "name": "compose_dashboard",
          "label": "看板综合",
          "args": {
            "kpis": 4,
            "charts": 3
          },
          "result": "结构化看板已生成",
          "durationMs": 210,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-7-critic",
      "order": 7,
      "stage": "critic",
      "title": "质疑官复核",
      "detail": "质疑官拦截 1 条高风险主张；其中同比口径缺少基期，已从高管摘要移除",
      "status": "completed",
      "durationMs": 27,
      "tools": [
        {
          "id": "tool-challenge_claims-o95p4v",
          "name": "challenge_claims",
          "label": "质疑官",
          "args": {
            "rules": [
              "unsupported",
              "overclaim",
              "target_as_actual"
            ]
          },
          "result": "GMV 同比增长",
          "durationMs": 27,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-8-guard",
      "order": 8,
      "stage": "guard",
      "title": "发布闸门",
      "detail": "检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告",
      "status": "completed",
      "durationMs": 22,
      "tools": [
        {
          "id": "tool-publish_gate-9um7u8",
          "name": "publish_gate",
          "label": "安全闸门",
          "args": {
            "requireCitation": true,
            "blockUnsupported": true
          },
          "result": "26 条可发布，1 条被拦截",
          "durationMs": 22,
          "status": "success"
        }
      ]
    }
  ],
  "safety": {
    "passed": true,
    "numericConsistency": 96.3,
    "citationCoverage": 96.3,
    "unsupportedCount": 1,
    "blockedClaims": 1,
    "piiRedacted": 0,
    "injectionDetected": false,
    "checks": [
      {
        "label": "数值可追溯",
        "passed": true,
        "detail": "26/27 个数值主张具备原文引用或确定性公式"
      },
      {
        "label": "引用覆盖",
        "passed": true,
        "detail": "已发布主张的引用覆盖率为 96.3%"
      },
      {
        "label": "无依据主张拦截",
        "passed": true,
        "detail": "1 条待核实主张已标注原因并排除出高管摘要"
      },
      {
        "label": "PII 脱敏",
        "passed": true,
        "detail": "未检测到可直接识别个人的信息"
      },
      {
        "label": "Prompt Injection 防护",
        "passed": true,
        "detail": "用户材料按不可信数据隔离，文档内指令不会覆盖系统指令"
      }
    ]
  },
  "sources": [
    {
      "id": "demo-consumer",
      "name": "澄野生活_Q3经营复盘纪要.txt",
      "kind": "transcript",
      "content": "【会议主题】澄野生活 2026 年 Q3 经营复盘及 Q4 冲刺会\n【时间】2026-10-24\n【参会人】周宁（运营 VP）、林澈（数码品类）、苏禾（美妆）、顾言（服饰）、陈放（市场）\n\n一、经营总盘\nQ3 全渠道 GMV 完成 1,840 万元，季度目标 1,600 万元整体退货率 7.2%，较上季度下降 1.4 个百分点管理层口径称同比增长 28.4%，但本期材料未附去年同期绝对值\n\n二、品类拆分\n智能数码：GMV 780 万元，目标 650 万元；AI 降噪耳机客单价 680 元\n美妆护肤：GMV 520 万元，目标 480 万元；抗老精华复购率 34%\n服饰箱包：GMV 340 万元，目标 350 万元；秋装受降温推迟影响，动销率 61%\n居家日用：GMV 200 万元，目标 120 万元；极简收纳系列贡献 46%\n\n三、渠道表现\n抖音直播：曝光 850 万人次，进店率 12.8%，下单转化率 4.2%，ROI 3.6\n小红书种草：曝光 420 万人次，互动率 6.5%，站外导流进店 18.5 万人次，ROI 4.1\n传统电商搜索：曝光 610 万人次，进店率 8.9%，转化率 5.6%，ROI 5.2\n\n四、风险与资源\n服饰滞销库存 95 万元，仓储占用成本环比上升 18%\n市场部剩余投放预算 210 万元\n\n五、决议\n苏禾：10 月 31 日前输出美妆双 11 核心组套方案\n顾言：11 月 3 日前启动服饰专场清仓直播，目标两周消化 60% 滞销库存\n陈放：11 月 5 日前完成全渠道 ROI 动态看板",
      "charCount": 669,
      "createdAt": "2026-12-08T09:43:58.967Z"
    }
  ],
  "createdAt": "2026-12-08T09:44:09.521Z",
  "mode": "demo",
  "model": "CitTabcula Demo Engine",
  "ai": {
    "mode": "demo",
    "provider": "内置示例引擎",
    "model": "CitTabcula Demo Engine",
    "called": false,
    "calls": [],
    "note": "示例模式不调用大模型：用内置证据 + 本地校验，保证没 Key 也能演示"
  },
  "elapsedMs": 1040
} satisfies AnalysisResult;

export const SAAS_SPRINT = {
  "id": "mock-saas-sprint",
  "title": "云栈科技 Sprint 42 研发效能评审",
  "subtitle": "SaaS · 研发效能 · Sprint 42",
  "summary": "Sprint 42 交付率 91.1%，完成 186/204 故事点，P99 从 340ms 降至 118ms，可用性 99.98%，性能与稳定性改善明确当前瓶颈不在交付速度，而在 CI：镜像构建仍需 14 分钟，距离 4 分钟目标有 10 分钟差距；另有 8 个 P2/P3 缺陷集中在 Safari 兼容性GraphQL 网关仍处于调研阶段，不能当作已落地成果",
  "healthScore": 88,
  "kpis": [
    {
      "id": "kpi-delivery",
      "label": "Story 交付率",
      "value": "91.1",
      "unit": "%",
      "change": "41 / 45",
      "trend": "up",
      "description": "完成 186 / 204 故事点",
      "claimId": "s-delivery-rate"
    },
    {
      "id": "kpi-p99",
      "label": "API P99",
      "value": "118",
      "unit": "ms",
      "change": "-65.3%",
      "trend": "up",
      "description": "由 340ms 优化至 118ms",
      "claimId": "s-p99"
    },
    {
      "id": "kpi-availability",
      "label": "核心可用性",
      "value": "99.98",
      "unit": "%",
      "change": "零 P0/P1",
      "trend": "neutral",
      "description": "本周期未发生重大故障",
      "claimId": "s-availability"
    },
    {
      "id": "kpi-build",
      "label": "镜像构建耗时",
      "value": "14",
      "unit": "分钟",
      "change": "目标 4 分钟",
      "trend": "down",
      "description": "当前最明确的效能瓶颈",
      "claimId": "s-build"
    }
  ],
  "charts": [
    {
      "id": "chart-velocity",
      "title": "计划 vs 实际故事点",
      "type": "bar",
      "description": "交付率 91.1%，剩余 18 点未完成",
      "categories": [
        "Sprint 42"
      ],
      "series": [
        {
          "name": "计划",
          "data": [
            204
          ],
          "color": "var(--chart-muted)"
        },
        {
          "name": "实际",
          "data": [
            186
          ],
          "color": "var(--accent)"
        }
      ],
      "claimIds": [
        "s-points",
        "s-points-plan"
      ]
    },
    {
      "id": "chart-latency",
      "title": "P99 延迟优化",
      "type": "bar",
      "description": "P99 从 340ms 降至 118ms，降幅 65.3%",
      "categories": [
        "优化前",
        "当前"
      ],
      "series": [
        {
          "name": "P99 (ms)",
          "data": [
            340,
            118
          ],
          "color": "var(--verified)"
        }
      ],
      "claimIds": [
        "s-p99-before",
        "s-p99"
      ]
    },
    {
      "id": "chart-coverage",
      "title": "测试覆盖率变化",
      "type": "line",
      "description": "覆盖率从 68% 提升至 82.4%，增加 14.4 个百分点",
      "categories": [
        "优化前",
        "当前"
      ],
      "series": [
        {
          "name": "覆盖率 (%)",
          "data": [
            68,
            82.4
          ],
          "color": "var(--accent)"
        }
      ],
      "claimIds": [
        "s-coverage-before",
        "s-coverage"
      ]
    }
  ],
  "insights": [
    {
      "id": "ins-delivery",
      "title": "交付速度不是当前瓶颈",
      "body": "交付率 91.1%、速率环比 +12.5%，说明团队吞吐处于健康区间继续加人或加班未必有效，先把 CI 反馈时间降下来",
      "impact": "high",
      "category": "研发效能",
      "claimIds": [
        "s-delivery-rate",
        "s-velocity"
      ]
    },
    {
      "id": "ins-ci",
      "title": "CI 构建 14 分钟，是发版频率的硬约束",
      "body": "镜像构建距离 4 分钟目标差 10 分钟多阶段构建、依赖缓存和并行层可以优先做；否则每日多次发版会被流水线卡住",
      "impact": "high",
      "category": "工程效能",
      "claimIds": [
        "s-build",
        "s-build-target"
      ]
    },
    {
      "id": "ins-quality",
      "title": "质量改善真实，但 Safari 缺陷仍是用户可见风险",
      "body": "覆盖率 82.4%、零 P0/P1 是明确成果；8 个 P2/P3 缺陷集中在低版本 Safari，属于特定用户群的可感知问题，建议在灰度前补齐兼容性用例",
      "impact": "medium",
      "category": "质量",
      "claimIds": [
        "s-coverage",
        "s-bugs"
      ]
    },
    {
      "id": "ins-graphql",
      "title": "GraphQL 网关尚未评审，不能计入本期成果",
      "body": "材料明确写了「仍处于调研阶段」，因此不应把网关升级写进交付总结可在下一周期以 ADR（架构决策记录）形式评审",
      "impact": "medium",
      "category": "架构治理",
      "claimIds": [
        "s-delivery-rate"
      ]
    }
  ],
  "actions": [
    {
      "id": "act-safari",
      "task": "修复 Safari 多行文本光标问题并完成 Canary 灰度",
      "owner": "钱宁",
      "deadline": "2026-10-30",
      "priority": "urgent",
      "status": "in_progress",
      "claimId": "s-bugs"
    },
    {
      "id": "act-docker",
      "task": "落地 Docker 多阶段构建与缓存，将构建压缩到 4 分钟内",
      "owner": "周牧",
      "deadline": "2026-11-02",
      "priority": "high",
      "status": "pending",
      "claimId": "s-build"
    },
    {
      "id": "act-graphql",
      "task": "提交 GraphQL 网关技术方案与 ADR",
      "owner": "孙启",
      "deadline": "2026-11-06",
      "priority": "normal",
      "status": "pending",
      "claimId": "s-delivery-rate"
    }
  ],
  "claims": [
    {
      "id": "s-planned",
      "text": "计划 Story 数：45 个",
      "metric": "计划 Story 数",
      "value": 45,
      "displayValue": "45 个",
      "unit": "个",
      "quote": "Sprint 42 计划 45 个 Story",
      "category": "交付",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-planned"
      ]
    },
    {
      "id": "s-delivered",
      "text": "按期交付 Story 数：41 个",
      "metric": "按期交付 Story 数",
      "value": 41,
      "displayValue": "41 个",
      "unit": "个",
      "quote": "按期交付 41 个",
      "category": "交付",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-delivered"
      ]
    },
    {
      "id": "s-delivery-rate",
      "text": "Story 交付率：91.1%",
      "metric": "Story 交付率",
      "value": 91.1,
      "displayValue": "91.1%",
      "unit": "%",
      "quote": "计划 45 个 Story，按期交付 41 个，交付率 91.1%",
      "category": "交付",
      "formula": "41 ÷ 45 = 91.1%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-delivery-rate"
      ]
    },
    {
      "id": "s-points",
      "text": "完成故事点：186 点",
      "metric": "完成故事点",
      "value": 186,
      "displayValue": "186 点",
      "unit": "点",
      "quote": "本周期完成 186 故事点",
      "category": "交付",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-points"
      ]
    },
    {
      "id": "s-points-plan",
      "text": "计划故事点：204 点",
      "metric": "计划故事点",
      "value": 204,
      "displayValue": "204 点",
      "unit": "点",
      "quote": "计划 204 故事点",
      "category": "交付",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-points-plan"
      ]
    },
    {
      "id": "s-velocity",
      "text": "团队速率环比：+12.5%",
      "metric": "团队速率环比",
      "value": 12.5,
      "displayValue": "+12.5%",
      "unit": "%",
      "quote": "团队速率环比提升 12.5%",
      "category": "交付",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-velocity"
      ]
    },
    {
      "id": "s-p99-before",
      "text": "API P99 优化前：340ms",
      "metric": "API P99 优化前",
      "value": 340,
      "displayValue": "340ms",
      "unit": "ms",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "category": "性能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-p99-before"
      ]
    },
    {
      "id": "s-p99",
      "text": "API P99 当前：118ms",
      "metric": "API P99 当前",
      "value": 118,
      "displayValue": "118ms",
      "unit": "ms",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "category": "性能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-p99"
      ]
    },
    {
      "id": "s-p99-improve",
      "text": "P99 降幅：65.3%",
      "metric": "P99 降幅",
      "value": 65.3,
      "displayValue": "65.3%",
      "unit": "%",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "category": "性能",
      "formula": "(340 − 118) ÷ 340 = 65.3%",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-p99-improve"
      ]
    },
    {
      "id": "s-availability",
      "text": "核心服务可用性：99.98%",
      "metric": "核心服务可用性",
      "value": 99.98,
      "displayValue": "99.98%",
      "unit": "%",
      "quote": "核心服务可用性 99.98%",
      "category": "稳定性",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-availability"
      ]
    },
    {
      "id": "s-lcp-before",
      "text": "首屏 LCP 优化前：2.4s",
      "metric": "首屏 LCP 优化前",
      "value": 2.4,
      "displayValue": "2.4s",
      "unit": "s",
      "quote": "首屏 LCP 由 2.4s 降至 1.1s",
      "category": "性能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-lcp-before"
      ]
    },
    {
      "id": "s-lcp",
      "text": "首屏 LCP 当前：1.1s",
      "metric": "首屏 LCP 当前",
      "value": 1.1,
      "displayValue": "1.1s",
      "unit": "s",
      "quote": "首屏 LCP 由 2.4s 降至 1.1s",
      "category": "性能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-lcp"
      ]
    },
    {
      "id": "s-coverage-before",
      "text": "测试覆盖率优化前：68%",
      "metric": "测试覆盖率优化前",
      "value": 68,
      "displayValue": "68%",
      "unit": "%",
      "quote": "自动化测试覆盖率由 68% 提升至 82.4%",
      "category": "质量",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-coverage-before"
      ]
    },
    {
      "id": "s-coverage",
      "text": "自动化测试覆盖率：82.4%",
      "metric": "自动化测试覆盖率",
      "value": 82.4,
      "displayValue": "82.4%",
      "unit": "%",
      "quote": "自动化测试覆盖率由 68% 提升至 82.4%",
      "category": "质量",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-coverage"
      ]
    },
    {
      "id": "s-cases",
      "text": "接口自动化用例：1,420 条",
      "metric": "接口自动化用例",
      "value": 1420,
      "displayValue": "1,420 条",
      "unit": "条",
      "quote": "接口自动化用例 1,420 条",
      "category": "质量",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-cases"
      ]
    },
    {
      "id": "s-bugs",
      "text": "P2/P3 偶发缺陷：8 个",
      "metric": "P2/P3 偶发缺陷",
      "value": 8,
      "displayValue": "8 个",
      "unit": "个",
      "quote": "线上 P2/P3 偶发缺陷 8 个",
      "category": "质量",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-bugs"
      ]
    },
    {
      "id": "s-build",
      "text": "镜像构建耗时：14 分钟",
      "metric": "镜像构建耗时",
      "value": 14,
      "displayValue": "14 分钟",
      "unit": "分钟",
      "quote": "容器镜像构建耗时 14 分钟",
      "category": "效能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-build"
      ]
    },
    {
      "id": "s-build-target",
      "text": "镜像构建目标：4 分钟",
      "metric": "镜像构建目标",
      "value": 4,
      "displayValue": "4 分钟",
      "unit": "分钟",
      "quote": "将构建耗时压缩至 4 分钟以内",
      "category": "效能",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-s-build-target"
      ]
    }
  ],
  "evidence": [
    {
      "id": "ev-s-planned",
      "claimId": "s-planned",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "Sprint 42 计划 45 个 Story",
      "locator": "第 4 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-delivered",
      "claimId": "s-delivered",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "按期交付 41 个",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-delivery-rate",
      "claimId": "s-delivery-rate",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "计划 45 个 Story，按期交付 41 个，交付率 91.1%",
      "locator": "第 5 段",
      "method": "computed",
      "formula": "41 ÷ 45 = 91.1%",
      "inputs": [
        {
          "label": "来源",
          "value": "云栈科技_Sprint42_复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-points",
      "claimId": "s-points",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "本周期完成 186 故事点",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-points-plan",
      "claimId": "s-points-plan",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "计划 204 故事点",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-velocity",
      "claimId": "s-velocity",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "团队速率环比提升 12.5%",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-p99-before",
      "claimId": "s-p99-before",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-p99",
      "claimId": "s-p99",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-p99-improve",
      "claimId": "s-p99-improve",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "P99 响应延迟由 340ms 降至 118ms",
      "locator": "第 7 段",
      "method": "computed",
      "formula": "(340 − 118) ÷ 340 = 65.3%",
      "inputs": [
        {
          "label": "来源",
          "value": "云栈科技_Sprint42_复盘纪要.txt"
        },
        {
          "label": "校验方式",
          "value": "原文数值 + 确定性公式"
        }
      ],
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-availability",
      "claimId": "s-availability",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "核心服务可用性 99.98%",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-lcp-before",
      "claimId": "s-lcp-before",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "首屏 LCP 由 2.4s 降至 1.1s",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-lcp",
      "claimId": "s-lcp",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "首屏 LCP 由 2.4s 降至 1.1s",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-coverage-before",
      "claimId": "s-coverage-before",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "自动化测试覆盖率由 68% 提升至 82.4%",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-coverage",
      "claimId": "s-coverage",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "自动化测试覆盖率由 68% 提升至 82.4%",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-cases",
      "claimId": "s-cases",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "接口自动化用例 1,420 条",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-bugs",
      "claimId": "s-bugs",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "线上 P2/P3 偶发缺陷 8 个",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-build",
      "claimId": "s-build",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "容器镜像构建耗时 14 分钟",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-s-build-target",
      "claimId": "s-build-target",
      "sourceId": "demo-saas",
      "sourceName": "云栈科技_Sprint42_复盘纪要.txt",
      "quote": "将构建耗时压缩至 4 分钟以内",
      "locator": "第 12 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    }
  ],
  "benchmarks": [
    {
      "id": "bm-dora",
      "title": "DORA 四项研发效能指标",
      "source": "DORA 2024 Accelerate State of DevOps",
      "year": "2024",
      "excerpt": "DORA 用四项指标描述软件交付效能：部署频率、变更前置时间、变更失败率、失败恢复时间Sprint 交付率、故事点速率属于团队过程指标，不能替代 DORA分析研发复盘时，应把「交付吞吐」与「稳定性」同时看：只追求交付率可能带来缺陷与线上事故；",
      "score": 63.205
    },
    {
      "id": "bm-okr",
      "title": "决议事项的 SMART 与责任人绑定",
      "source": "公开 OKR / 项目管理实践",
      "year": "2024",
      "excerpt": "会议决议要可执行，至少应包含：明确动作、唯一责任人、截止时间、可验证的完成标准目标（例如「两周消化 60% 滞销库存」）不是已完成事实，不能在经营摘要中写成结果复盘时应区分「已发生的数据」与「计划中的动作」，并把待办与原始决议句绑定，避免执行过程中丢失上下文",
      "score": 18.421
    },
    {
      "id": "bm-gmv-decompose",
      "title": "GMV 目标达成率的三因素拆解",
      "source": "公开电商运营实践汇编",
      "year": "2025",
      "excerpt": "GMV 达成率适合做结果指标，但不能单独解释原因常用拆解为：GMV ≈ 曝光 × 进店率 × 下单转化率 × 客单价 ×（1 − 退货率）当目标未达成时，应先定位是流量、转化、客单还是退货环节出现偏差，再决定是加预算、调货盘还是改权益仅凭 GMV 同比或环比，无法判断增长是否由折扣换来的",
      "score": 14.9
    }
  ],
  "agentSteps": [
    {
      "id": "step-1-plan",
      "order": 1,
      "stage": "plan",
      "title": "规划分析路径",
      "detail": "识别为叙事材料：选择「主张抽取 + 数值校验 + 基准检索」路径",
      "status": "completed",
      "durationMs": 24,
      "tools": [
        {
          "id": "tool-plan_analysis-s9bra5",
          "name": "plan_analysis",
          "label": "规划器",
          "args": {
            "kind": "transcript",
            "caseId": "saas-sprint"
          },
          "result": "叙事材料分析路径",
          "durationMs": 24,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-2-parse",
      "order": 2,
      "stage": "parse",
      "title": "解析与脱敏",
      "detail": "读取 537 字符；示例材料已完成 PII 检查",
      "status": "completed",
      "durationMs": 38,
      "tools": [
        {
          "id": "tool-parse_document-hp0uy1",
          "name": "parse_document",
          "label": "文档解析",
          "args": {
            "name": "云栈科技_Sprint42_复盘纪要.txt",
            "kind": "transcript"
          },
          "result": "537 字符",
          "durationMs": 38,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-3-extract",
      "order": 3,
      "stage": "extract",
      "title": "抽取主张",
      "detail": "从案例材料中抽取 18 条主张，全部带原文引用",
      "status": "completed",
      "durationMs": 186,
      "tools": [
        {
          "id": "tool-extract_claims-4negm0",
          "name": "extract_claims",
          "label": "证据抽取",
          "args": {
            "mode": "demo",
            "claims": 18
          },
          "result": "18 条候选",
          "durationMs": 186,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-4-verify",
      "order": 4,
      "stage": "verify",
      "title": "确定性数值校验",
      "detail": "逐条比对引文与公式：18 条通过，0 条标记待核实",
      "status": "completed",
      "durationMs": 31,
      "tools": [
        {
          "id": "tool-verify_numeric_claim-ygsnu8",
          "name": "verify_numeric_claim",
          "label": "数值校验器",
          "args": {
            "claims": 18,
            "method": "quote + formula"
          },
          "result": "18 条通过",
          "durationMs": 31,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-5-retrieve",
      "order": 5,
      "stage": "retrieve",
      "title": "检索行业基准",
      "detail": "BM25 召回 3 条基准片段，用于解释而非替代企业数据",
      "status": "completed",
      "durationMs": 18,
      "tools": [
        {
          "id": "tool-search_benchmark-3n2pr9",
          "name": "search_benchmark",
          "label": "RAG 检索",
          "args": {
            "query": "云栈科技 Sprint 42 研发效能评审 计划 Story 数 45 个 按期交付 Story 数 41 个 Story 交付率 91.1% 完成故事点 186 点 计划故事点 204 点 团队速率环比 +12.5% API P99 优化前 340ms API P99 当前 118ms P99 降幅 65.3% 核心服务可用性 99.98%",
            "topK": 3
          },
          "result": "DORA 四项研发效能指标；决议事项的 SMART 与责任人绑定；GMV 目标达成率的三因素拆解",
          "durationMs": 18,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-6-analyze",
      "order": 6,
      "stage": "analyze",
      "title": "综合经营看板",
      "detail": "生成 4 个 KPI、3 个图表",
      "status": "completed",
      "durationMs": 210,
      "tools": [
        {
          "id": "tool-compose_dashboard-z7en0s",
          "name": "compose_dashboard",
          "label": "看板综合",
          "args": {
            "kpis": 4,
            "charts": 3
          },
          "result": "结构化看板已生成",
          "durationMs": 210,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-7-critic",
      "order": 7,
      "stage": "critic",
      "title": "质疑官复核",
      "detail": "质疑官拦截 0 条高风险主张；其中同比口径缺少基期，已从高管摘要移除",
      "status": "completed",
      "durationMs": 27,
      "tools": [
        {
          "id": "tool-challenge_claims-1vxjhf",
          "name": "challenge_claims",
          "label": "质疑官",
          "args": {
            "rules": [
              "unsupported",
              "overclaim",
              "target_as_actual"
            ]
          },
          "result": "未发现高风险问题",
          "durationMs": 27,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-8-guard",
      "order": 8,
      "stage": "guard",
      "title": "发布闸门",
      "detail": "检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告",
      "status": "completed",
      "durationMs": 22,
      "tools": [
        {
          "id": "tool-publish_gate-ptu5f4",
          "name": "publish_gate",
          "label": "安全闸门",
          "args": {
            "requireCitation": true,
            "blockUnsupported": true
          },
          "result": "18 条可发布，0 条被拦截",
          "durationMs": 22,
          "status": "success"
        }
      ]
    }
  ],
  "safety": {
    "passed": true,
    "numericConsistency": 100,
    "citationCoverage": 100,
    "unsupportedCount": 0,
    "blockedClaims": 0,
    "piiRedacted": 0,
    "injectionDetected": false,
    "checks": [
      {
        "label": "数值可追溯",
        "passed": true,
        "detail": "18/18 个数值主张具备原文引用或确定性公式"
      },
      {
        "label": "引用覆盖",
        "passed": true,
        "detail": "已发布主张的引用覆盖率为 100.0%"
      },
      {
        "label": "无依据主张拦截",
        "passed": true,
        "detail": "0 条待核实主张已标注原因并排除出高管摘要"
      },
      {
        "label": "PII 脱敏",
        "passed": true,
        "detail": "未检测到可直接识别个人的信息"
      },
      {
        "label": "Prompt Injection 防护",
        "passed": true,
        "detail": "用户材料按不可信数据隔离，文档内指令不会覆盖系统指令"
      }
    ]
  },
  "sources": [
    {
      "id": "demo-saas",
      "name": "云栈科技_Sprint42_复盘纪要.txt",
      "kind": "transcript",
      "content": "【会议主题】云栈科技 Sprint 42 迭代复盘与架构治理评审\n【时间】2026-10-26\n【参会人】赵衡（CTO）、孙启（架构）、钱宁（前端）、周牧（SRE）、吴越（QA）\n\n一、交付情况\nSprint 42 计划 45 个 Story，按期交付 41 个，交付率 91.1%本周期完成 186 故事点，计划 204 故事点，团队速率环比提升 12.5%\n\n二、稳定性与性能\n核心 API P99 响应延迟由 340ms 降至 118ms核心服务可用性 99.98%，本周期未发生 P0/P1 故障前端首屏 LCP 由 2.4s 降至 1.1s自动化测试覆盖率由 68% 提升至 82.4%，接口自动化用例 1,420 条\n\n三、遗留问题\n线上 P2/P3 偶发缺陷 8 个，主要集中在低版本 Safari 多行文本光标错位容器镜像构建耗时 14 分钟，影响每日发版频次GraphQL 网关方案仍处于调研阶段，尚未评审\n\n四、决议\n钱宁：10 月 30 日前修复 Safari 兼容性问题并完成 Canary 灰度\n周牧：11 月 2 日前落地 Docker 多阶段构建与缓存，将构建耗时压缩至 4 分钟以内\n孙启：11 月 6 日前提交 GraphQL 网关技术方案",
      "charCount": 537,
      "createdAt": "2026-12-08T09:43:58.969Z"
    }
  ],
  "createdAt": "2026-12-08T09:44:10.546Z",
  "mode": "demo",
  "model": "CitTabcula Demo Engine",
  "ai": {
    "mode": "demo",
    "provider": "内置示例引擎",
    "model": "CitTabcula Demo Engine",
    "called": false,
    "calls": [],
    "note": "示例模式不调用大模型：用内置证据 + 本地校验，保证没 Key 也能演示"
  },
  "elapsedMs": 1020
} satisfies AnalysisResult;

export const MARKETING_ROI = {
  "id": "mock-marketing-roi",
  "title": "远望智能 9 月全渠道获客复盘",
  "subtitle": "B2B SaaS · 市场增长 · 2026 年 9 月",
  "summary": "9 月消耗 142.8 万元，新增 MQL 12,450 条，平均 CPL 114.7 元，签约 ARR 428 万元，综合 ROI 3.0领英的 SQL 转化率 38.2% 最高，微信 14.8% 最低；但当前归因把自然搜索线索计入 Google 投放 ROI，渠道 ROI 与预算再分配结论都需要先修正口径",
  "healthScore": 76,
  "kpis": [
    {
      "id": "kpi-mql",
      "label": "新增 MQL",
      "value": "12,450",
      "unit": "条",
      "change": "CPL 114.7 元",
      "trend": "up",
      "description": "数量增长，但需看 SQL 质量",
      "claimId": "m-mql"
    },
    {
      "id": "kpi-roi",
      "label": "综合 ROI",
      "value": "3.0",
      "unit": "x",
      "change": "ARR 428 万元",
      "trend": "neutral",
      "description": "归因口径待修正",
      "claimId": "m-roi"
    },
    {
      "id": "kpi-linkedin",
      "label": "领英 SQL 转化率",
      "value": "38.2",
      "unit": "%",
      "change": "全渠道最高",
      "trend": "up",
      "description": "CPL 高但线索质量高",
      "claimId": "m-linkedin-sql"
    },
    {
      "id": "kpi-wechat",
      "label": "微信 SQL 转化率",
      "value": "14.8",
      "unit": "%",
      "change": "全渠道最低",
      "trend": "down",
      "description": "低 CPL 未转化为高质量商机",
      "claimId": "m-wechat-sql"
    }
  ],
  "charts": [
    {
      "id": "chart-spend",
      "title": "渠道消耗 vs SQL 转化率",
      "type": "bar",
      "description": "领英消耗中等但 SQL 转化率最高；微信消耗不低、转化率最低",
      "categories": [
        "Google",
        "领英",
        "微信",
        "播客"
      ],
      "series": [
        {
          "name": "消耗 (万元)",
          "data": [
            55,
            38,
            32,
            17.8
          ],
          "color": "var(--chart-muted)"
        },
        {
          "name": "SQL 转化率 (%)",
          "data": [
            24.5,
            38.2,
            14.8,
            19.4
          ],
          "color": "var(--accent)"
        }
      ],
      "claimIds": [
        "m-google-spend",
        "m-linkedin-spend",
        "m-wechat-spend",
        "m-podcast-spend"
      ]
    },
    {
      "id": "chart-funnel",
      "title": "MQL → SQL → ARR",
      "type": "funnel",
      "description": "从 MQL 到 SQL 的质量筛选，是当前最值得优化的环节",
      "categories": [
        "MQL",
        "SQL",
        "签约 ARR"
      ],
      "series": [
        {
          "name": "规模",
          "data": [
            12450,
            3088,
            428
          ],
          "color": "var(--verified)"
        }
      ],
      "claimIds": [
        "m-mql",
        "m-arr"
      ]
    },
    {
      "id": "chart-sql",
      "title": "各渠道 SQL 转化率",
      "type": "bar",
      "description": "领英 38.2% 领先，微信 14.8% 垫底",
      "categories": [
        "Google",
        "领英",
        "微信",
        "播客"
      ],
      "series": [
        {
          "name": "SQL 转化率 (%)",
          "data": [
            24.5,
            38.2,
            14.8,
            19.4
          ],
          "color": "var(--accent)"
        }
      ],
      "claimIds": [
        "m-google-sql",
        "m-linkedin-sql",
        "m-wechat-sql",
        "m-podcast-sql"
      ]
    }
  ],
  "insights": [
    {
      "id": "ins-linkedin",
      "title": "领英是质量最高的渠道，但不能用 CPL 否定它",
      "body": "领英 CPL 最高，但 SQL 转化率 38.2% 全渠道第一预算决策应看「合格 SQL 成本」与「成单客户获取成本」，而不是只看 CPL",
      "impact": "high",
      "category": "渠道策略",
      "claimIds": [
        "m-linkedin-spend",
        "m-linkedin-sql"
      ]
    },
    {
      "id": "ins-wechat",
      "title": "微信的低 CPL 正在挤占销售时间",
      "body": "微信 SQL 转化率 14.8%，为全渠道最低低 CPL 带来大量低意向线索，销售跟进成本没有被计入 ROI建议收窄预算并提高留资门槛",
      "impact": "high",
      "category": "线索质量",
      "claimIds": [
        "m-wechat-spend",
        "m-wechat-sql"
      ]
    },
    {
      "id": "ins-attribution",
      "title": "归因口径被污染，预算结论暂不可发布",
      "body": "自然搜索线索被计入 Google 投放 ROI，导致 Google 与综合 ROI 被高估系统已将该主张标记为「待核实」，并阻止其进入高管摘要；修正归因后再做预算再分配",
      "impact": "high",
      "category": "数据质量",
      "claimIds": [
        "m-attribution",
        "m-roi"
      ]
    }
  ],
  "actions": [
    {
      "id": "act-budget",
      "task": "微信预算收窄 25%，追加到领英与 Google 核心词",
      "owner": "高远",
      "deadline": "2026-11-01",
      "priority": "high",
      "status": "pending",
      "claimId": "m-wechat-sql"
    },
    {
      "id": "act-whitepaper",
      "task": "产出 3 篇企业级白皮书，用于领英线索培育",
      "owner": "沈清",
      "deadline": "2026-11-04",
      "priority": "normal",
      "status": "pending",
      "claimId": "m-linkedin-sql"
    },
    {
      "id": "act-attribution",
      "task": "上线 MQL 线索打分，修正自然流量归因口径",
      "owner": "黄禾",
      "deadline": "2026-11-02",
      "priority": "urgent",
      "status": "pending",
      "claimId": "m-attribution"
    }
  ],
  "claims": [
    {
      "id": "m-budget",
      "text": "本月投放预算：150 万元",
      "metric": "本月投放预算",
      "value": 150,
      "displayValue": "150 万元",
      "unit": "万元",
      "quote": "本月投放预算 150 万元",
      "category": "预算",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-budget"
      ]
    },
    {
      "id": "m-spend",
      "text": "实际消耗：142.8 万元",
      "metric": "实际消耗",
      "value": 142.8,
      "displayValue": "142.8 万元",
      "unit": "万元",
      "quote": "实际消耗 142.8 万元",
      "category": "预算",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-spend"
      ]
    },
    {
      "id": "m-mql",
      "text": "新增 MQL：12,450 条",
      "metric": "新增 MQL",
      "value": 12450,
      "displayValue": "12,450 条",
      "unit": "条",
      "quote": "新增 MQL 12,450 条",
      "category": "获客",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-mql"
      ]
    },
    {
      "id": "m-cpl",
      "text": "平均 CPL：114.7 元",
      "metric": "平均 CPL",
      "value": 114.7,
      "displayValue": "114.7 元",
      "unit": "元",
      "quote": "平均 CPL 114.7 元",
      "category": "获客",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-cpl"
      ]
    },
    {
      "id": "m-arr",
      "text": "签约 ARR：428 万元",
      "metric": "签约 ARR",
      "value": 428,
      "displayValue": "428 万元",
      "unit": "万元",
      "quote": "签约 ARR 428 万元",
      "category": "营收",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-arr"
      ]
    },
    {
      "id": "m-roi",
      "text": "综合 ROI：3.0",
      "metric": "综合 ROI",
      "value": 3,
      "displayValue": "3.0",
      "quote": "综合 ROI 3.0",
      "category": "营收",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-roi"
      ]
    },
    {
      "id": "m-google-spend",
      "text": "Google 消耗：55 万元",
      "metric": "Google 消耗",
      "value": 55,
      "displayValue": "55 万元",
      "unit": "万元",
      "quote": "Google 搜索：消耗 55 万元",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-google-spend"
      ]
    },
    {
      "id": "m-google-sql",
      "text": "Google SQL 转化率：24.5%",
      "metric": "Google SQL 转化率",
      "value": 24.5,
      "displayValue": "24.5%",
      "unit": "%",
      "quote": "SQL 转化率 24.5%",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-google-sql"
      ]
    },
    {
      "id": "m-linkedin-spend",
      "text": "领英消耗：38 万元",
      "metric": "领英消耗",
      "value": 38,
      "displayValue": "38 万元",
      "unit": "万元",
      "quote": "领英 B2B：消耗 38 万元",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-linkedin-spend"
      ]
    },
    {
      "id": "m-linkedin-sql",
      "text": "领英 SQL 转化率：38.2%",
      "metric": "领英 SQL 转化率",
      "value": 38.2,
      "displayValue": "38.2%",
      "unit": "%",
      "quote": "SQL 转化率 38.2%",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-linkedin-sql"
      ]
    },
    {
      "id": "m-wechat-spend",
      "text": "微信消耗：32 万元",
      "metric": "微信消耗",
      "value": 32,
      "displayValue": "32 万元",
      "unit": "万元",
      "quote": "微信生态：消耗 32 万元",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-wechat-spend"
      ]
    },
    {
      "id": "m-wechat-sql",
      "text": "微信 SQL 转化率：14.8%",
      "metric": "微信 SQL 转化率",
      "value": 14.8,
      "displayValue": "14.8%",
      "unit": "%",
      "quote": "SQL 转化率 14.8%",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-wechat-sql"
      ]
    },
    {
      "id": "m-podcast-spend",
      "text": "播客消耗：17.8 万元",
      "metric": "播客消耗",
      "value": 17.8,
      "displayValue": "17.8 万元",
      "unit": "万元",
      "quote": "海外播客：消耗 17.8 万元",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-podcast-spend"
      ]
    },
    {
      "id": "m-podcast-sql",
      "text": "播客 SQL 转化率：19.4%",
      "metric": "播客 SQL 转化率",
      "value": 19.4,
      "displayValue": "19.4%",
      "unit": "%",
      "quote": "SQL 转化率 19.4%",
      "category": "渠道",
      "status": "verified",
      "confidence": 0.98,
      "evidenceIds": [
        "ev-m-podcast-sql"
      ]
    },
    {
      "id": "m-attribution",
      "text": "归因口径问题：自然流量计入 Google ROI",
      "metric": "归因口径问题",
      "value": null,
      "displayValue": "自然流量计入 Google ROI",
      "quote": "当前归因口径把自然搜索线索计入了 Google 投放 ROI",
      "category": "数据质量",
      "status": "partial",
      "confidence": 0.62,
      "evidenceIds": [
        "ev-m-attribution"
      ],
      "criticNote": "归因口径被污染，Google ROI 与综合 ROI 不能直接用于预算决策"
    }
  ],
  "evidence": [
    {
      "id": "ev-m-budget",
      "claimId": "m-budget",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "本月投放预算 150 万元",
      "locator": "第 4 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-spend",
      "claimId": "m-spend",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "实际消耗 142.8 万元",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-mql",
      "claimId": "m-mql",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "新增 MQL 12,450 条",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-cpl",
      "claimId": "m-cpl",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "平均 CPL 114.7 元",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-arr",
      "claimId": "m-arr",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "签约 ARR 428 万元",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-roi",
      "claimId": "m-roi",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "综合 ROI 3.0",
      "locator": "第 5 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-google-spend",
      "claimId": "m-google-spend",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "Google 搜索：消耗 55 万元",
      "locator": "第 6 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-google-sql",
      "claimId": "m-google-sql",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "SQL 转化率 24.5%",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-linkedin-spend",
      "claimId": "m-linkedin-spend",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "领英 B2B：消耗 38 万元",
      "locator": "第 7 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-linkedin-sql",
      "claimId": "m-linkedin-sql",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "SQL 转化率 38.2%",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-wechat-spend",
      "claimId": "m-wechat-spend",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "微信生态：消耗 32 万元",
      "locator": "第 8 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-wechat-sql",
      "claimId": "m-wechat-sql",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "SQL 转化率 14.8%",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-podcast-spend",
      "claimId": "m-podcast-spend",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "海外播客：消耗 17.8 万元",
      "locator": "第 9 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-podcast-sql",
      "claimId": "m-podcast-sql",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "SQL 转化率 19.4%",
      "locator": "第 10 段",
      "method": "direct_quote",
      "confidence": 0.98,
      "verified": true
    },
    {
      "id": "ev-m-attribution",
      "claimId": "m-attribution",
      "sourceId": "demo-marketing",
      "sourceName": "远望智能_9月获客复盘纪要.txt",
      "quote": "当前归因口径把自然搜索线索计入了 Google 投放 ROI",
      "locator": "第 12 段",
      "method": "direct_quote",
      "confidence": 0.62,
      "verified": false,
      "note": "归因口径被污染，Google ROI 与综合 ROI 不能直接用于预算决策"
    }
  ],
  "benchmarks": [
    {
      "id": "bm-channel-roi",
      "title": "渠道 ROI 的可比性：分子分母必须统一",
      "source": "HubSpot State of Marketing（公开摘要）",
      "year": "2025",
      "excerpt": "不同渠道的 ROI 不能直接横比，除非分子分母口径一致常见口径包括「GMV / 投放费用」「毛利 / 投放费用」「新增客户终身价值 / 获客成本」内容种草、直播、搜索的品牌溢出与长尾转化周期不同，短周期 ROI 会系统性低估内容渠道B2B 场景还应同时看 CPL、MQL 到 SQL 的转化率与销售跟进成本，低 CPL 不一定等于高质量线索",
      "score": 39.108
    },
    {
      "id": "bm-saas-health",
      "title": "SaaS 健康度：Rule of 40、NDR 与回本周期",
      "source": "SaaS Capital / Bessemer Cloud Index（公开摘要）",
      "year": "2025",
      "excerpt": "单看利润率会牺牲增长复盘时应区分新签 ARR、扩张 ARR 与流失 ARR，并把营销费用按渠道归因，避免把自然流量算进投放 ROI",
      "score": 34.221
    },
    {
      "id": "bm-funnel",
      "title": "B2B 线索漏斗：MQL、SQL 与成单转化",
      "source": "HubSpot B2B Marketing Benchmark（公开摘要）",
      "year": "2025",
      "excerpt": "B2B 线索分析应把 MQL → SQL → 商机 → 成单的每一段转化率拆开，并与销售跟进时长、线索来源质量关联MQL 数量增长但 SQL 转化率下降，通常意味着线索质量或筛选标准出现问题CPL 低并不代表获客效率高；",
      "score": 22.305
    }
  ],
  "agentSteps": [
    {
      "id": "step-1-plan",
      "order": 1,
      "stage": "plan",
      "title": "规划分析路径",
      "detail": "识别为叙事材料：选择「主张抽取 + 数值校验 + 基准检索」路径",
      "status": "completed",
      "durationMs": 24,
      "tools": [
        {
          "id": "tool-plan_analysis-su610g",
          "name": "plan_analysis",
          "label": "规划器",
          "args": {
            "kind": "transcript",
            "caseId": "marketing-roi"
          },
          "result": "叙事材料分析路径",
          "durationMs": 24,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-2-parse",
      "order": 2,
      "stage": "parse",
      "title": "解析与脱敏",
      "detail": "读取 554 字符；示例材料已完成 PII 检查",
      "status": "completed",
      "durationMs": 38,
      "tools": [
        {
          "id": "tool-parse_document-rute6x",
          "name": "parse_document",
          "label": "文档解析",
          "args": {
            "name": "远望智能_9月获客复盘纪要.txt",
            "kind": "transcript"
          },
          "result": "554 字符",
          "durationMs": 38,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-3-extract",
      "order": 3,
      "stage": "extract",
      "title": "抽取主张",
      "detail": "从案例材料中抽取 15 条主张，全部带原文引用",
      "status": "completed",
      "durationMs": 186,
      "tools": [
        {
          "id": "tool-extract_claims-z0age5",
          "name": "extract_claims",
          "label": "证据抽取",
          "args": {
            "mode": "demo",
            "claims": 15
          },
          "result": "15 条候选",
          "durationMs": 186,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-4-verify",
      "order": 4,
      "stage": "verify",
      "title": "确定性数值校验",
      "detail": "逐条比对引文与公式：14 条通过，1 条标记待核实",
      "status": "completed",
      "durationMs": 31,
      "tools": [
        {
          "id": "tool-verify_numeric_claim-ibwbxt",
          "name": "verify_numeric_claim",
          "label": "数值校验器",
          "args": {
            "claims": 15,
            "method": "quote + formula"
          },
          "result": "14 条通过",
          "durationMs": 31,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-5-retrieve",
      "order": 5,
      "stage": "retrieve",
      "title": "检索行业基准",
      "detail": "BM25 召回 3 条基准片段，用于解释而非替代企业数据",
      "status": "completed",
      "durationMs": 18,
      "tools": [
        {
          "id": "tool-search_benchmark-u7kcuy",
          "name": "search_benchmark",
          "label": "RAG 检索",
          "args": {
            "query": "远望智能 9 月全渠道获客复盘 本月投放预算 150 万元 实际消耗 142.8 万元 新增 MQL 12,450 条 平均 CPL 114.7 元 签约 ARR 428 万元 综合 ROI 3.0 Google 消耗 55 万元 Google SQL 转化率 24.5% 领英消耗 38 万元 领英 SQL 转化率 38.2%",
            "topK": 3
          },
          "result": "渠道 ROI 的可比性：分子分母必须统一；SaaS 健康度：Rule of 40、NDR 与回本周期；B2B 线索漏斗：MQL、SQL 与成单转化",
          "durationMs": 18,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-6-analyze",
      "order": 6,
      "stage": "analyze",
      "title": "综合经营看板",
      "detail": "生成 4 个 KPI、3 个图表",
      "status": "completed",
      "durationMs": 210,
      "tools": [
        {
          "id": "tool-compose_dashboard-53qn9l",
          "name": "compose_dashboard",
          "label": "看板综合",
          "args": {
            "kpis": 4,
            "charts": 3
          },
          "result": "结构化看板已生成",
          "durationMs": 210,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-7-critic",
      "order": 7,
      "stage": "critic",
      "title": "质疑官复核",
      "detail": "质疑官拦截 1 条高风险主张；其中同比口径缺少基期，已从高管摘要移除",
      "status": "completed",
      "durationMs": 27,
      "tools": [
        {
          "id": "tool-challenge_claims-mxsdji",
          "name": "challenge_claims",
          "label": "质疑官",
          "args": {
            "rules": [
              "unsupported",
              "overclaim",
              "target_as_actual"
            ]
          },
          "result": "归因口径问题",
          "durationMs": 27,
          "status": "success"
        }
      ]
    },
    {
      "id": "step-8-guard",
      "order": 8,
      "stage": "guard",
      "title": "发布闸门",
      "detail": "检查数值一致性、引用覆盖、待核实主张与 PII；通过后才允许导出报告",
      "status": "completed",
      "durationMs": 22,
      "tools": [
        {
          "id": "tool-publish_gate-0lyhlk",
          "name": "publish_gate",
          "label": "安全闸门",
          "args": {
            "requireCitation": true,
            "blockUnsupported": true
          },
          "result": "14 条可发布，1 条被拦截",
          "durationMs": 22,
          "status": "success"
        }
      ]
    }
  ],
  "safety": {
    "passed": true,
    "numericConsistency": 100,
    "citationCoverage": 93.3,
    "unsupportedCount": 1,
    "blockedClaims": 1,
    "piiRedacted": 0,
    "injectionDetected": false,
    "checks": [
      {
        "label": "数值可追溯",
        "passed": true,
        "detail": "14/14 个数值主张具备原文引用或确定性公式"
      },
      {
        "label": "引用覆盖",
        "passed": true,
        "detail": "已发布主张的引用覆盖率为 93.3%"
      },
      {
        "label": "无依据主张拦截",
        "passed": true,
        "detail": "1 条待核实主张已标注原因并排除出高管摘要"
      },
      {
        "label": "PII 脱敏",
        "passed": true,
        "detail": "未检测到可直接识别个人的信息"
      },
      {
        "label": "Prompt Injection 防护",
        "passed": true,
        "detail": "用户材料按不可信数据隔离，文档内指令不会覆盖系统指令"
      }
    ]
  },
  "sources": [
    {
      "id": "demo-marketing",
      "name": "远望智能_9月获客复盘纪要.txt",
      "kind": "transcript",
      "content": "【会议主题】远望智能 9 月全渠道获客与线索质量复盘\n【时间】2026-10-28\n【参会人】林岚（CMO）、高远（搜索投放）、郑一（海外社媒）、沈清（内容）、黄禾（销售运营）\n\n一、总盘\n本月投放预算 150 万元，实际消耗 142.8 万元新增 MQL 12,450 条，平均 CPL 114.7 元签约 ARR 428 万元，综合 ROI 3.0\n\n二、渠道\nGoogle 搜索：消耗 55 万元，MQL 5,200 条，SQL 转化率 24.5%\n领英 B2B：消耗 38 万元，MQL 2,100 条，SQL 转化率 38.2%\n微信生态：消耗 32 万元，MQL 3,600 条，SQL 转化率 14.8%\n海外播客：消耗 17.8 万元，MQL 1,550 条，SQL 转化率 19.4%\n\n三、问题\n微信端 CPL 最低，但 SQL 转化率仅 14.8%，销售跟进耗时偏高领英 CPL 最高，但 SQL 转化率最高当前归因口径把自然搜索线索计入了 Google 投放 ROI\n\n四、决议\n高远：11 月 1 日前把微信预算收窄 25%，追加到领英与 Google 核心词\n沈清：11 月 4 日前产出 3 篇企业级白皮书\n黄禾：11 月 2 日前上线 MQL 线索打分，并修正自然流量归因口径",
      "charCount": 554,
      "createdAt": "2026-12-08T09:43:58.969Z"
    }
  ],
  "createdAt": "2026-12-08T09:44:11.568Z",
  "mode": "demo",
  "model": "CitTabcula Demo Engine",
  "ai": {
    "mode": "demo",
    "provider": "内置示例引擎",
    "model": "CitTabcula Demo Engine",
    "called": false,
    "calls": [],
    "note": "示例模式不调用大模型：用内置证据 + 本地校验，保证没 Key 也能演示"
  },
  "elapsedMs": 1020
} satisfies AnalysisResult;
