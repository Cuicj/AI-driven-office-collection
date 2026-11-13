/* ============================================================
   样例数据：集中维护，页面只读 DB，不散落硬编码。
   正式接入时替换为 ERP / OA / 工资系统的只读接口。
   ============================================================ */

const DB = {
  meta: {
    company: "小满制造",
    user: "崔",
    date: "2026-11-13",
    weekday: "周五",
    dataTime: "09:00"
  },

  summary: {
    receivableTotal: 1286000,
    overdueTotal: 235800,
    todayChase: 8,
    weekCollected: 184000,
    delayedOrders: 3,
    pendingApprovals: 5,
    materialShortages: 2,
    dispatchPending: 4,
    creditOverCustomers: 2
  },

  customers: [
    {
      id: "C-1023",
      name: "华东智造",
      short: "华东",
      contact: "王建国",
      role: "采购经理",
      receivable: 236000,
      overdue: 82000,
      overdueDays: 12,
      creditLimit: 200000,
      lastFollowUp: "2026-11-10",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-10-31",
      status: "overdue",
      history: [
        { date: "2026-11-10", channel: "企业微信", text: "发送账期提醒，对方回复本周安排。" },
        { date: "2026-11-03", channel: "电话", text: "沟通付款计划，称财务在走流程。" },
        { date: "2026-10-28", channel: "企业微信", text: "发送对账单，对方已读。" }
      ]
    },
    {
      id: "C-1045",
      name: "华南精工",
      short: "华南",
      contact: "李敏",
      role: "财务主管",
      receivable: 158000,
      overdue: 54000,
      overdueDays: 7,
      creditLimit: 180000,
      lastFollowUp: "2026-11-11",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-11-06",
      status: "overdue",
      history: [
        { date: "2026-11-11", channel: "企业微信", text: "回复“周五安排付款”。" },
        { date: "2026-11-04", channel: "企业微信", text: "发送催款提醒，对方已读。" }
      ]
    },
    {
      id: "C-1088",
      name: "北方重工",
      short: "北方",
      contact: "赵磊",
      role: "采购总监",
      receivable: 96000,
      overdue: 38000,
      overdueDays: 21,
      creditLimit: 80000,
      lastFollowUp: "2026-11-05",
      channel: "电话",
      terms: "月结 45 天",
      dueDate: "2026-10-23",
      status: "overdue",
      history: [
        { date: "2026-11-05", channel: "电话", text: "对方称集团付款流程较长，未给明确日期。" },
        { date: "2026-10-30", channel: "企业微信", text: "发送对账单，未回复。" }
      ]
    },
    {
      id: "C-1102",
      name: "西区新材",
      short: "西区",
      contact: "周岚",
      role: "采购专员",
      receivable: 72000,
      overdue: 24000,
      overdueDays: 5,
      creditLimit: 90000,
      lastFollowUp: "2026-11-12",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-11-08",
      status: "overdue",
      history: [
        { date: "2026-11-12", channel: "企业微信", text: "发送提醒，对方回复“这周内”。" }
      ]
    },
    {
      id: "C-1120",
      name: "东岸包装",
      short: "东岸",
      contact: "陈涛",
      role: "总经理",
      receivable: 64000,
      overdue: 18000,
      overdueDays: 3,
      creditLimit: 70000,
      lastFollowUp: "2026-11-12",
      channel: "短信",
      terms: "月结 15 天",
      dueDate: "2026-11-10",
      status: "overdue",
      history: [
        { date: "2026-11-12", channel: "短信", text: "发送账期提醒，未回复。" }
      ]
    },
    {
      id: "C-1136",
      name: "中原机电",
      short: "中原",
      contact: "孙悦",
      role: "财务经理",
      receivable: 43000,
      overdue: 9000,
      overdueDays: 9,
      creditLimit: 60000,
      lastFollowUp: "2026-11-08",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-11-04",
      status: "overdue",
      history: [
        { date: "2026-11-08", channel: "企业微信", text: "对方称发票未收到，已补发。" }
      ]
    },
    {
      id: "C-1150",
      name: "江南纺织",
      short: "江南",
      contact: "吴斌",
      role: "采购主管",
      receivable: 31000,
      overdue: 6000,
      overdueDays: 2,
      creditLimit: 50000,
      lastFollowUp: "2026-11-13",
      channel: "企业微信",
      terms: "月结 15 天",
      dueDate: "2026-11-11",
      status: "overdue",
      history: [
        { date: "2026-11-13", channel: "企业微信", text: "早上已发提醒，待读。" }
      ]
    },
    {
      id: "C-1167",
      name: "海西电子",
      short: "海西",
      contact: "郑霞",
      role: "采购专员",
      receivable: 28000,
      overdue: 4800,
      overdueDays: 1,
      creditLimit: 40000,
      lastFollowUp: "2026-11-13",
      channel: "短信",
      terms: "月结 15 天",
      dueDate: "2026-11-12",
      status: "overdue",
      history: [
        { date: "2026-11-13", channel: "短信", text: "首次提醒，待读。" }
      ]
    },
    {
      id: "C-1180",
      name: "恒昌实业",
      short: "恒昌",
      contact: "何静",
      role: "财务主管",
      receivable: 186000,
      overdue: 0,
      overdueDays: 0,
      creditLimit: 220000,
      lastFollowUp: "2026-11-09",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-12-05",
      status: "normal",
      history: [
        { date: "2026-11-09", channel: "企业微信", text: "确认本期对账无误。" }
      ]
    },
    {
      id: "C-1192",
      name: "远山科技",
      short: "远山",
      contact: "马超",
      role: "采购经理",
      receivable: 142000,
      overdue: 0,
      overdueDays: 0,
      creditLimit: 160000,
      lastFollowUp: "2026-11-07",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-12-08",
      status: "normal",
      history: [
        { date: "2026-11-07", channel: "企业微信", text: "确认下月排产计划。" }
      ]
    },
    {
      id: "C-1205",
      name: "明达五金",
      short: "明达",
      contact: "罗成",
      role: "总经理",
      receivable: 118000,
      overdue: 0,
      overdueDays: 0,
      creditLimit: 130000,
      lastFollowUp: "2026-11-06",
      channel: "电话",
      terms: "月结 45 天",
      dueDate: "2026-12-10",
      status: "normal",
      history: [
        { date: "2026-11-06", channel: "电话", text: "沟通年底备货计划。" }
      ]
    },
    {
      id: "C-1218",
      name: "新禾家居",
      short: "新禾",
      contact: "叶青",
      role: "采购专员",
      receivable: 112000,
      overdue: 0,
      overdueDays: 0,
      creditLimit: 120000,
      lastFollowUp: "2026-11-05",
      channel: "企业微信",
      terms: "月结 30 天",
      dueDate: "2026-12-12",
      status: "normal",
      history: [
        { date: "2026-11-05", channel: "企业微信", text: "发送新品报价，待确认。" }
      ]
    }
  ],

  goods: {
    shortages: [
      {
        code: "A-102",
        name: "不锈钢板",
        available: 120,
        safety: 420,
        gap: 300,
        unit: "件",
        supplier: "宏远金属",
        price: 86,
        affected: ["WO-2401", "WO-2412"]
      },
      {
        code: "B-207",
        name: "包装膜",
        available: 80,
        safety: 200,
        gap: 120,
        unit: "卷",
        supplier: "华彩包装",
        price: 12,
        affected: ["WO-2407"]
      }
    ],
    delayedOrders: [
      {
        id: "WO-2401",
        customer: "华东智造",
        product: "定制机架",
        plan: "2026-11-12",
        promised: "2026-11-14",
        delayDays: 1,
        reason: "焊接工序瓶颈"
      },
      {
        id: "WO-2407",
        customer: "华南精工",
        product: "传动组件",
        plan: "2026-11-10",
        promised: "2026-11-15",
        delayDays: 3,
        reason: "缺料 A-102"
      },
      {
        id: "WO-2412",
        customer: "北方重工",
        product: "设备底座",
        plan: "2026-11-11",
        promised: "2026-11-14",
        delayDays: 2,
        reason: "外协回签延迟"
      }
    ],
    dispatchPending: [
      { id: "DP-01", task: "装配线 A 夜班", people: 2, need: "今晚 18:00 前", owner: "李伟", status: "待派" },
      { id: "DP-02", task: "外协打磨", people: 1, need: "明天上午", owner: "王强", status: "待派" },
      { id: "DP-03", task: "包装线加班", people: 2, need: "明天 14:00 前", owner: "赵敏", status: "待派" },
      { id: "DP-04", task: "质检复检", people: 1, need: "本周内", owner: "陈洁", status: "待派" }
    ],
    inventory: [
      { code: "A-102", name: "不锈钢板", available: 120, safety: 420, unit: "件" },
      { code: "B-207", name: "包装膜", available: 80, safety: 200, unit: "卷" },
      { code: "C-311", name: "驱动电机", available: 46, safety: 40, unit: "台" },
      { code: "D-405", name: "标准螺栓", available: 8600, safety: 5000, unit: "个" },
      { code: "E-512", name: "密封圈", available: 340, safety: 300, unit: "个" }
    ]
  },

  // 生产加工：工单 → 工序 → 报工 / 异常 / 工时瓶颈
  production: {
    orders: [
      {
        id: "WO-2401",
        customer: "华东智造",
        product: "定制机架",
        qty: 120,
        unit: "件",
        plan: "2026-11-12",
        due: "2026-11-14",
        owner: "李伟",
        team: "焊接一班",
        progress: 62,
        steps: [
          { name: "下料", status: "done", done: 120, qty: 120, hours: 6.5, yieldRate: 99, owner: "王强" },
          {
            name: "焊接",
            status: "stuck",
            done: 64,
            qty: 120,
            hours: 18,
            yieldRate: 92,
            owner: "李伟",
            stuckHours: 26,
            reason: "焊工仅 2 人在岗，另有 8 件返修"
          },
          { name: "装配", status: "todo", done: 0, qty: 120, hours: 0, yieldRate: null, owner: "赵敏" },
          { name: "调试", status: "todo", done: 0, qty: 120, hours: 0, yieldRate: null, owner: "陈洁" }
        ]
      },
      {
        id: "WO-2407",
        customer: "华南精工",
        product: "传动组件",
        qty: 200,
        unit: "件",
        plan: "2026-11-10",
        due: "2026-11-15",
        owner: "王强",
        team: "热处理班",
        progress: 45,
        steps: [
          { name: "下料", status: "done", done: 200, qty: 200, hours: 8, yieldRate: 99, owner: "王强" },
          {
            name: "热处理",
            status: "stuck",
            done: 120,
            qty: 200,
            hours: 22,
            yieldRate: 96,
            owner: "陈洁",
            stuckHours: 18,
            reason: "回火炉温控异常，停机待修"
          },
          { name: "精磨", status: "todo", done: 0, qty: 200, hours: 0, yieldRate: null, owner: "赵敏" },
          { name: "装配", status: "todo", done: 0, qty: 200, hours: 0, yieldRate: null, owner: "李伟" }
        ]
      },
      {
        id: "WO-2412",
        customer: "北方重工",
        product: "设备底座",
        qty: 60,
        unit: "件",
        plan: "2026-11-11",
        due: "2026-11-14",
        owner: "周岚",
        team: "外协跟进",
        progress: 78,
        steps: [
          { name: "下料", status: "done", done: 60, qty: 60, hours: 4, yieldRate: 98, owner: "王强" },
          { name: "焊接", status: "done", done: 60, qty: 60, hours: 12, yieldRate: 97, owner: "李伟" },
          {
            name: "外协打磨",
            status: "stuck",
            done: 0,
            qty: 60,
            hours: 0,
            yieldRate: null,
            owner: "周岚",
            stuckHours: 6,
            reason: "OS-2402 发料未确认，外协尚未开工"
          },
          { name: "喷涂", status: "todo", done: 0, qty: 60, hours: 0, yieldRate: null, owner: "赵敏" }
        ]
      },
      {
        id: "WO-2418",
        customer: "恒昌实业",
        product: "控制柜",
        qty: 80,
        unit: "件",
        plan: "2026-11-13",
        due: "2026-11-18",
        owner: "赵敏",
        team: "装配二班",
        progress: 30,
        steps: [
          { name: "下料", status: "done", done: 80, qty: 80, hours: 5, yieldRate: 100, owner: "王强" },
          { name: "装配", status: "doing", done: 24, qty: 80, hours: 9.5, yieldRate: 98, owner: "赵敏" },
          { name: "接线", status: "todo", done: 0, qty: 80, hours: 0, yieldRate: null, owner: "陈洁" },
          { name: "调试", status: "todo", done: 0, qty: 80, hours: 0, yieldRate: null, owner: "陈洁" }
        ]
      }
    ],
    reports: [
      { id: "RP-1104", orderId: "WO-2418", step: "装配", qty: 24, good: 24, bad: 0, hours: 9.5, person: "赵敏", time: "08:40" },
      { id: "RP-1103", orderId: "WO-2407", step: "热处理", qty: 120, good: 115, bad: 5, hours: 22, person: "陈洁", time: "08:10" },
      { id: "RP-1102", orderId: "WO-2401", step: "焊接", qty: 64, good: 59, bad: 5, hours: 18, person: "李伟", time: "07:55" },
      { id: "RP-1101", orderId: "WO-2401", step: "下料", qty: 120, good: 119, bad: 1, hours: 6.5, person: "王强", time: "07:20" }
    ],
    exceptions: [
      {
        id: "EX-1101",
        orderId: "WO-2401",
        step: "焊接",
        type: "良率异常",
        desc: "焊缝气孔，已隔离返修 8 件",
        waitHours: 5,
        owner: "李伟",
        level: "高"
      },
      {
        id: "EX-1102",
        orderId: "WO-2407",
        step: "热处理",
        type: "设备停机",
        desc: "回火炉温控异常，停机待修",
        waitHours: 3,
        owner: "王强",
        level: "高"
      },
      {
        id: "EX-1103",
        orderId: "WO-2412",
        step: "外协打磨",
        type: "外协待料",
        desc: "OS-2402 发料数量与图纸未确认",
        waitHours: 6,
        owner: "周岚",
        level: "中"
      }
    ],
    bottlenecks: [
      { step: "焊接", load: 92, backlogHours: 26, people: 2, need: 4, orders: ["WO-2401"], note: "焊机 1 台待修" },
      { step: "热处理", load: 78, backlogHours: 18, people: 3, need: 3, orders: ["WO-2407"], note: "回火炉停机" },
      { step: "装配", load: 64, backlogHours: 9, people: 4, need: 4, orders: ["WO-2418"], note: "等待前道齐套" }
    ],
    labor: { onDuty: 18, total: 20, reportedHours: 86.5, planHours: 96, overtimeHours: 12 }
  },

  // 委外外协：外协单全流程 + 外派人员在岗与工时
  outsourcing: {
    orders: [
      {
        id: "OS-2401",
        supplier: "宏远金属",
        item: "机架表面处理",
        qty: 120,
        unit: "件",
        orderId: "WO-2401",
        stage: "验收",
        owner: "周岚",
        due: "2026-11-14",
        amount: 18600,
        sentQty: 120,
        returnedQty: 120,
        goodQty: 117,
        badQty: 3
      },
      {
        id: "OS-2402",
        supplier: "宏远金属",
        item: "底座打磨",
        qty: 60,
        unit: "件",
        orderId: "WO-2412",
        stage: "发料",
        owner: "周岚",
        due: "2026-11-13",
        amount: 9800,
        sentQty: 0,
        returnedQty: 0,
        goodQty: 0,
        badQty: 0
      },
      {
        id: "OS-2403",
        supplier: "德昌热处理",
        item: "齿轮热处理",
        qty: 200,
        unit: "件",
        orderId: "WO-2407",
        stage: "加工",
        owner: "陈洁",
        due: "2026-11-15",
        amount: 26400,
        sentQty: 200,
        returnedQty: 0,
        goodQty: 0,
        badQty: 0
      },
      {
        id: "OS-2404",
        supplier: "华彩喷涂",
        item: "柜体喷涂",
        qty: 80,
        unit: "件",
        orderId: "WO-2418",
        stage: "对账",
        owner: "周天",
        due: "2026-11-12",
        amount: 12400,
        sentQty: 80,
        returnedQty: 80,
        goodQty: 79,
        badQty: 1
      }
    ],
    staff: [
      { id: "ST-07", name: "王强", supplier: "宏远金属", site: "宏远金属 · 打磨车间", status: "在岗", hoursToday: 8, planHours: 8, days: 6, task: "机架打磨" },
      { id: "ST-09", name: "刘洋", supplier: "宏远金属", site: "宏远金属 · 打磨车间", status: "未到岗", hoursToday: 0, planHours: 8, days: 2, task: "机架打磨" },
      { id: "ST-12", name: "陈洁", supplier: "德昌热处理", site: "德昌热处理 · 生产现场", status: "在岗", hoursToday: 6.5, planHours: 8, days: 9, task: "齿轮热处理抽检" },
      { id: "ST-15", name: "周天", supplier: "华彩喷涂", site: "华彩喷涂 · 喷涂线", status: "在岗", hoursToday: 7.5, planHours: 8, days: 3, task: "柜体喷涂跟单" }
    ]
  },

  // 图纸管理：版本、发放 / 回收与工单 / 外协关联
  engineering: {
    drawings: [
      {
        id: "DW-1001",
        name: "机架总装图",
        product: "定制机架",
        version: "V3",
        prevVersion: "V2",
        status: "已发放",
        relation: "WO-2401 定制机架",
        relationType: "工单",
        issuedTo: "焊接一班 · 李伟",
        issuedAt: "2026-11-08 09:20",
        copies: 2,
        confidential: "受控",
        needReclaim: true,
        note: "含焊缝探伤要求"
      },
      {
        id: "DW-1002",
        name: "底座焊接图",
        product: "设备底座",
        version: "V2",
        prevVersion: "V1",
        status: "待发放",
        relation: "WO-2412 / OS-2402",
        relationType: "工单与外协",
        issuedTo: "宏远金属 · 周岚",
        issuedAt: "",
        copies: 1,
        confidential: "受控",
        needReclaim: true,
        note: "外协打磨需随货图纸"
      },
      {
        id: "DW-1003",
        name: "传动组件图",
        product: "传动组件",
        version: "V2",
        prevVersion: "V1",
        status: "待回收",
        relation: "WO-2407",
        relationType: "工单",
        issuedTo: "热处理班 · 王强",
        issuedAt: "2026-11-04 14:10",
        copies: 2,
        confidential: "受控",
        needReclaim: true,
        note: "V1 已被 V2 替代，旧版须回收"
      },
      {
        id: "DW-1004",
        name: "控制柜接线图",
        product: "控制柜",
        version: "V4",
        prevVersion: "V3",
        status: "已发放",
        relation: "WO-2418",
        relationType: "工单",
        issuedTo: "装配二班 · 赵敏",
        issuedAt: "2026-11-12 08:40",
        copies: 3,
        confidential: "受控",
        needReclaim: false,
        note: "产线长期借用"
      },
      {
        id: "DW-1005",
        name: "柜体喷涂图",
        product: "控制柜",
        version: "V1",
        prevVersion: "",
        status: "待发放",
        relation: "OS-2404",
        relationType: "外协",
        issuedTo: "华彩喷涂 · 周天",
        issuedAt: "",
        copies: 1,
        confidential: "受控",
        needReclaim: true,
        note: "对账前需补齐签收"
      }
    ],
    records: [
      { date: "2026-11-12 08:40", type: "发放", drawingId: "DW-1004", version: "V4", target: "装配二班 · 赵敏", copies: 3, operator: "崔" },
      { date: "2026-11-08 09:20", type: "发放", drawingId: "DW-1001", version: "V3", target: "焊接一班 · 李伟", copies: 2, operator: "崔" },
      { date: "2026-11-06 10:05", type: "回收", drawingId: "DW-1001", version: "V2", target: "焊接一班 · 李伟", copies: 2, operator: "崔" },
      { date: "2026-11-04 14:10", type: "发放", drawingId: "DW-1003", version: "V2", target: "热处理班 · 王强", copies: 2, operator: "崔" }
    ]
  },

  // 批次溯源：原料批次 → 工单 → 外协 → 成品批次 → 出货
  trace: {
    nodes: [
      { id: "RM-A102-1018", type: "原料批次", title: "不锈钢板 A-102", meta: "宏远金属 · 200 件 · 10-18 入库" },
      { id: "RM-A102-1026", type: "原料批次", title: "不锈钢板 A-102", meta: "宏远金属 · 120 件 · 10-26 入库" },
      { id: "RM-B207-1101", type: "原料批次", title: "包装膜 B-207", meta: "华彩包装 · 100 卷 · 11-01 入库" },
      { id: "WO-2401", type: "工单", title: "定制机架 120 件", meta: "华东智造 · 计划 11-14 交付" },
      { id: "WO-2418", type: "工单", title: "控制柜 80 件", meta: "恒昌实业 · 计划 11-18 交付" },
      { id: "OS-2401", type: "外协单", title: "机架表面处理 120 件", meta: "宏远金属 · 已回厂验收" },
      { id: "FG-2401-01", type: "成品批次", title: "定制机架 117 件", meta: "成品库 A-01 · 11-12 入库" },
      { id: "FG-2418-01", type: "成品批次", title: "控制柜 24 件", meta: "成品库 A-02 · 11-13 入库" },
      { id: "SO-2411", type: "出货单", title: "华东智造 117 件", meta: "11-12 出库 · 顺达物流" },
      { id: "SO-2419", type: "出货单", title: "恒昌实业 24 件", meta: "11-13 出库 · 自提" }
    ],
    edges: [
      { from: "RM-A102-1018", to: "WO-2401", relation: "领料投产", qty: 130, unit: "件" },
      { from: "RM-A102-1026", to: "WO-2401", relation: "领料投产", qty: 50, unit: "件" },
      { from: "WO-2401", to: "OS-2401", relation: "委外发出", qty: 120, unit: "件" },
      { from: "OS-2401", to: "FG-2401-01", relation: "回厂入库", qty: 117, unit: "件" },
      { from: "FG-2401-01", to: "SO-2411", relation: "出货", qty: 117, unit: "件" },
      { from: "RM-B207-1101", to: "WO-2418", relation: "领料投产", qty: 50, unit: "卷" },
      { from: "WO-2418", to: "FG-2418-01", relation: "完工入库", qty: 24, unit: "件" },
      { from: "FG-2418-01", to: "SO-2419", relation: "出货", qty: 24, unit: "件" }
    ]
  },

  // 库存：物料、批次、流水、盘点、对账共用同一套数量
  warehouse: {
    materials: [
      { code: "A-102", name: "不锈钢板", spec: "304 · 2mm", unit: "件", safety: 420, cost: 86, location: "A-01" },
      { code: "B-207", name: "包装膜", spec: "1200mm", unit: "卷", safety: 200, cost: 12, location: "B-02" },
      { code: "C-311", name: "驱动电机", spec: "2.2kW", unit: "台", safety: 40, cost: 1280, location: "C-03" },
      { code: "D-405", name: "标准螺栓", spec: "M8×40", unit: "个", safety: 5000, cost: 0.8, location: "D-05" },
      { code: "E-512", name: "密封圈", spec: "φ80", unit: "个", safety: 300, cost: 3.5, location: "E-01" }
    ],
    batches: [
      { id: "B-A102-1018", material: "A-102", qty: 70, location: "A-01-02", supplier: "宏远金属", date: "2026-10-18" },
      { id: "B-A102-1026", material: "A-102", qty: 50, location: "A-01-03", supplier: "宏远金属", date: "2026-10-26" },
      { id: "B-B207-1101", material: "B-207", qty: 50, location: "B-02-01", supplier: "华彩包装", date: "2026-11-01" },
      { id: "B-B207-1108", material: "B-207", qty: 30, location: "B-02-02", supplier: "华彩包装", date: "2026-11-08" },
      { id: "B-C311-0905", material: "C-311", qty: 26, location: "C-03-01", supplier: "德昌电机", date: "2026-09-05" },
      { id: "B-C311-1030", material: "C-311", qty: 20, location: "C-03-02", supplier: "德昌电机", date: "2026-10-30" },
      { id: "B-D405-0512", material: "D-405", qty: 3600, location: "D-05-01", supplier: "明达五金", date: "2026-05-12" },
      { id: "B-D405-0920", material: "D-405", qty: 5000, location: "D-05-02", supplier: "明达五金", date: "2026-09-20" },
      { id: "B-E512-0920", material: "E-512", qty: 140, location: "E-01-02", supplier: "海西橡塑", date: "2026-09-20" },
      { id: "B-E512-1028", material: "E-512", qty: 200, location: "E-01-01", supplier: "海西橡塑", date: "2026-10-28" }
    ],
    movements: [
      { id: "MV-1001", date: "2026-10-18", time: "10:20", type: "采购入库", direction: "in", doc: "PO-1001", material: "A-102", batch: "B-A102-1018", qty: 200, location: "A-01-02", ref: "宏远金属", owner: "陈涛" },
      { id: "MV-1002", date: "2026-10-25", time: "14:05", type: "生产领料", direction: "out", doc: "MO-2401", material: "A-102", batch: "B-A102-1018", qty: 130, location: "A-01-02", ref: "WO-2401", owner: "李伟" },
      { id: "MV-1003", date: "2026-10-26", time: "09:40", type: "采购入库", direction: "in", doc: "PO-1008", material: "A-102", batch: "B-A102-1026", qty: 120, location: "A-01-03", ref: "宏远金属", owner: "陈涛" },
      { id: "MV-1004", date: "2026-11-02", time: "11:10", type: "生产领料", direction: "out", doc: "MO-2412", material: "A-102", batch: "B-A102-1026", qty: 70, location: "A-01-03", ref: "WO-2412", owner: "周岚" },
      { id: "MV-1005", date: "2026-11-01", time: "15:30", type: "采购入库", direction: "in", doc: "PO-1015", material: "B-207", batch: "B-B207-1101", qty: 100, location: "B-02-01", ref: "华彩包装", owner: "陈涛" },
      { id: "MV-1006", date: "2026-11-05", time: "08:50", type: "生产领料", direction: "out", doc: "MO-2407", material: "B-207", batch: "B-B207-1101", qty: 50, location: "B-02-01", ref: "WO-2407", owner: "王强" },
      { id: "MV-1007", date: "2026-11-08", time: "10:15", type: "采购入库", direction: "in", doc: "PO-1022", material: "B-207", batch: "B-B207-1108", qty: 80, location: "B-02-02", ref: "华彩包装", owner: "陈涛" },
      { id: "MV-1008", date: "2026-11-12", time: "16:40", type: "生产领料", direction: "out", doc: "MO-2418", material: "B-207", batch: "B-B207-1108", qty: 50, location: "B-02-02", ref: "WO-2418", owner: "赵敏" },
      { id: "MV-1009", date: "2026-09-05", time: "09:30", type: "采购入库", direction: "in", doc: "PO-0905", material: "C-311", batch: "B-C311-0905", qty: 30, location: "C-03-01", ref: "德昌电机", owner: "陈涛" },
      { id: "MV-1010", date: "2026-11-10", time: "13:20", type: "生产领料", direction: "out", doc: "MO-2418", material: "C-311", batch: "B-C311-0905", qty: 4, location: "C-03-01", ref: "WO-2418", owner: "赵敏" },
      { id: "MV-1011", date: "2026-10-30", time: "10:05", type: "采购入库", direction: "in", doc: "PO-1030", material: "C-311", batch: "B-C311-1030", qty: 20, location: "C-03-02", ref: "德昌电机", owner: "陈涛" },
      { id: "MV-1012", date: "2026-05-12", time: "09:10", type: "采购入库", direction: "in", doc: "PO-0512", material: "D-405", batch: "B-D405-0512", qty: 4000, location: "D-05-01", ref: "明达五金", owner: "陈涛" },
      { id: "MV-1013", date: "2026-11-03", time: "15:45", type: "生产领料", direction: "out", doc: "MO-2418", material: "D-405", batch: "B-D405-0512", qty: 400, location: "D-05-01", ref: "WO-2418", owner: "赵敏" },
      { id: "MV-1014", date: "2026-09-20", time: "11:25", type: "采购入库", direction: "in", doc: "PO-0920", material: "D-405", batch: "B-D405-0920", qty: 5600, location: "D-05-02", ref: "明达五金", owner: "陈涛" },
      { id: "MV-1015", date: "2026-11-06", time: "09:35", type: "生产领料", direction: "out", doc: "MO-2412", material: "D-405", batch: "B-D405-0920", qty: 600, location: "D-05-02", ref: "WO-2412", owner: "周岚" },
      { id: "MV-1016", date: "2026-09-20", time: "16:10", type: "采购入库", direction: "in", doc: "PO-0921", material: "E-512", batch: "B-E512-0920", qty: 300, location: "E-01-02", ref: "海西橡塑", owner: "陈涛" },
      { id: "MV-1017", date: "2026-10-28", time: "10:50", type: "生产领料", direction: "out", doc: "MO-2401", material: "E-512", batch: "B-E512-0920", qty: 160, location: "E-01-02", ref: "WO-2401", owner: "李伟" },
      { id: "MV-1018", date: "2026-10-28", time: "14:30", type: "采购入库", direction: "in", doc: "PO-1028", material: "E-512", batch: "B-E512-1028", qty: 200, location: "E-01-01", ref: "海西橡塑", owner: "陈涛" }
    ],
    stocktakes: [
      { id: "SC-1101", date: "2026-11-12", batchId: "B-A102-1026", material: "A-102", name: "不锈钢板", location: "A-01-03", bookQty: 50, countedQty: 46, diff: -4, status: "待调账", owner: "陈涛", note: "边角锈蚀 4 件，待报废" },
      { id: "SC-1102", date: "2026-11-12", batchId: "B-D405-0512", material: "D-405", name: "标准螺栓", location: "D-05-01", bookQty: 3600, countedQty: 3580, diff: -20, status: "待调账", owner: "陈涛", note: "散落损耗 20 个" },
      { id: "SC-1103", date: "2026-11-10", batchId: "B-E512-0920", material: "E-512", name: "密封圈", location: "E-01-02", bookQty: 140, countedQty: 140, diff: 0, status: "已核对", owner: "陈洁", note: "账实相符" },
      { id: "SC-1104", date: "2026-11-13", batchId: "B-B207-1108", material: "B-207", name: "包装膜", location: "B-02-02", bookQty: 30, countedQty: null, diff: null, status: "待发起", owner: "陈涛", note: "月度循环盘点" }
    ],
    reconcile: { warehouse: "主仓", financeValue: 79500, checkedAt: "2026-10-31", owner: "李敏" }
  },

  approvals: [
    {
      id: "AP-2401",
      type: "付款申请",
      title: "华东智造 10 月货款",
      submitter: "李敏",
      amount: 82000,
      waiting: "2 天 3 小时",
      status: "待财务复核",
      node: "财务复核",
      urgent: true,
      note: "客户已催款两次，建议今天完成复核。"
    },
    {
      id: "AP-2402",
      type: "付款申请",
      title: "华南精工 运费结算",
      submitter: "周岚",
      amount: 32000,
      waiting: "6 小时",
      status: "待老板审批",
      node: "老板审批",
      urgent: false,
      note: "运费对账单已附，金额与合同一致。"
    },
    {
      id: "AP-2403",
      type: "采购申请",
      title: "A-102 不锈钢板补货",
      submitter: "陈涛",
      amount: 54200,
      waiting: "1 天",
      status: "待部门确认",
      node: "部门确认",
      urgent: false,
      note: "库存低于安全线，影响 2 个工单。"
    },
    {
      id: "AP-2404",
      type: "采购申请",
      title: "B-207 包装膜补货",
      submitter: "陈涛",
      amount: 18600,
      waiting: "5 小时",
      status: "待财务复核",
      node: "财务复核",
      urgent: false,
      note: "常规补货，供应商账期未变。"
    },
    {
      id: "AP-2405",
      type: "采购申请",
      title: "外协打磨服务",
      submitter: "吴斌",
      amount: 9800,
      waiting: "3 小时",
      status: "待部门确认",
      node: "部门确认",
      urgent: false,
      note: "用于 WO-2412 返修，需本周内确认。"
    }
  ],

  approvalsSummary: {
    pending: 5,
    overTwoDays: 1,
    approvedToday: 3
  },

  activity: [
    { time: "09:12", title: "华东智造催款已发送", desc: "企业微信 · 待读", tone: "blue" },
    { time: "08:40", title: "华南精工回复", desc: "“周五安排付款”", tone: "clay" },
    { time: "08:05", title: "2 个工单被标记延期", desc: "WO-2407、WO-2412", tone: "amber" },
    { time: "昨天 17:20", title: "工资结算审批通过", desc: "10 月工资 · 18.60 万", tone: "blue" },
    { time: "昨天 16:05", title: "不锈钢板低于安全库存", desc: "可用 120 / 安全 420", tone: "amber" }
  ]
};

/* 供各页面共享的演示文本 */
const DEMO_SCRIPTS = {
  dunningTitle: "催款消息",
  riskLabel: "L2 · 发送前确认",
  impactLabel: "1 个客户 · 1 条消息 · 发送后不可撤回"
};
