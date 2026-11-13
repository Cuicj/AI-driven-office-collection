/* ============================================================
   API stub 层
   真实接入时按函数签名替换实现，页面层不需要改。
   约定：返回 { code, data, message }，并保留网络延迟以演示 loading。
   ============================================================ */

const DUNNING_STORAGE_KEY = "xm_dunning_2026-11-13";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const ok = (data) => ({ code: 0, data, message: "ok" });
const toWan = (value) => (value / 10000).toFixed(2);
const money = (value) =>
  Number(value).toLocaleString("zh-CN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

function readSentMap() {
  try {
    return JSON.parse(localStorage.getItem(DUNNING_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeSentMap(map) {
  try {
    localStorage.setItem(DUNNING_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

function sentFor(customerId) {
  return readSentMap()[customerId] || null;
}

function chasedCount() {
  return Object.keys(readSentMap()).length;
}

/* ---------------- 配置中心：规则与开关 ---------------- */

const CONFIG_STORAGE_KEY = "xm_config_2026-11-13";

// 默认配置：与 P1–P3 的口径保持一致，改坏后可一键恢复
const DEFAULT_CONFIG = {
  approval: {
    limit: 50000, // 单笔审批限额（元）
    bossConfirm: true // 超限是否需老板确认
  },
  actions: {
    dunning: { risk: "L2", confirm: true },
    purchase: { risk: "L1", confirm: true },
    delivery: { risk: "L2", confirm: true },
    dispatch: { risk: "L2", confirm: true },
    approve: { risk: "L2", confirm: true },
    reject: { risk: "L2", confirm: true },
    remind: { risk: "L2", confirm: true },
    // 生产加工：工序层动作
    reportWork: { risk: "L1", confirm: true },
    expediteWork: { risk: "L2", confirm: true },
    handleException: { risk: "L2", confirm: true },
    // 委外外协：全流程动作
    issueMaterial: { risk: "L2", confirm: true },
    acceptReturn: { risk: "L2", confirm: true },
    settleOutsource: { risk: "L3", confirm: true },
    adjustStaff: { risk: "L2", confirm: true },
    // 图纸与溯源
    issueDrawing: { risk: "L2", confirm: true },
    reclaimDrawing: { risk: "L2", confirm: true },
    // 库存与盘点
    startStocktake: { risk: "L2", confirm: true },
    adjustStock: { risk: "L3", confirm: true },
    reconcileStock: { risk: "L3", confirm: true }
  },
  // 生产良率预警线与外协验收容许不良率，直接影响页面标红与验收结论
  production: {
    yieldAlert: 95
  },
  outsourcing: {
    acceptTolerance: 2
  },
  // 库存对账容许差异（元），超过后对账结论转为“需追查”
  inventory: {
    valueTolerance: 1500
  },
  role: "boss",
  dunning: {
    channel: "follow",
    template:
      "{contact}您好，我是{company}的小崔。贵司{terms}的货款应收 {receivable} 万元，其中 {overdue} 万元已逾期 {overdueDays} 天。麻烦您安排一下付款时间，如需对账单我可以马上发您。谢谢。"
  },
  today: {
    receivable: true,
    overdue: true,
    dueChase: true,
    collected: true
  }
};

// 风险等级：数值越高，人工介入越重
const RISK_LEVELS = {
  L1: { label: "L1 · 草稿与建议", hint: "只生成草稿或建议，不直接对外" },
  L2: { label: "L2 · 单对象确认", hint: "一次只处理一个对象，需要人工确认" },
  L3: { label: "L3 · 关键动作", hint: "影响面较大，建议叠加双人确认" }
};

// 动作清单：配置页、权限校验与提案共用
const ACTION_CATALOG = {
  dunning: { name: "发送催款消息", group: "钱线" },
  purchase: { name: "创建采购申请草稿", group: "货线" },
  delivery: { name: "发送交期说明", group: "货线" },
  dispatch: { name: "确认派工", group: "货线" },
  approve: { name: "审批通过", group: "事线" },
  reject: { name: "审批驳回", group: "事线" },
  remind: { name: "发送审批催办", group: "事线" },
  reportWork: { name: "报工登记", group: "生产" },
  expediteWork: { name: "工序催办", group: "生产" },
  handleException: { name: "异常处置", group: "生产" },
  issueMaterial: { name: "外协发料", group: "委外" },
  acceptReturn: { name: "回厂验收", group: "委外" },
  settleOutsource: { name: "外协对账结算", group: "委外" },
  adjustStaff: { name: "外派在岗处理", group: "委外" },
  issueDrawing: { name: "图纸发放", group: "图纸" },
  reclaimDrawing: { name: "图纸回收", group: "图纸" },
  startStocktake: { name: "发起盘点", group: "库存" },
  adjustStock: { name: "盘点差异调账", group: "库存" },
  reconcileStock: { name: "库存对账确认", group: "库存" }
};

// 角色模板：决定当前操作人能用哪些动作
const ROLE_TEMPLATES = {
  boss: {
    name: "老板 / 管理员",
    desc: "全部动作可用；超限审批与外协结算由本人拍板",
    actions: [
      "dunning",
      "purchase",
      "delivery",
      "dispatch",
      "approve",
      "reject",
      "remind",
      "reportWork",
      "expediteWork",
      "handleException",
      "issueMaterial",
      "acceptReturn",
      "settleOutsource",
      "adjustStaff",
      "issueDrawing",
      "reclaimDrawing",
      "startStocktake",
      "adjustStock",
      "reconcileStock"
    ]
  },
  finance: {
    name: "财务负责人",
    desc: "负责催款、审批、外协对账结算与库存调账；超限单据只能催办或转交老板",
    actions: [
      "dunning",
      "approve",
      "reject",
      "remind",
      "acceptReturn",
      "settleOutsource",
      "adjustStock",
      "reconcileStock"
    ]
  },
  sales: {
    name: "销售 / 客户经理",
    desc: "可催款、发交期说明与催办，不参与审批与生产处置",
    actions: ["dunning", "delivery", "remind"]
  },
  ops: {
    name: "运营 / 生产主管",
    desc: "负责报工、工序协调、异常处置、外协发料验收、外派在岗与图纸发放回收；不处理结算与调账",
    actions: [
      "purchase",
      "delivery",
      "dispatch",
      "reportWork",
      "expediteWork",
      "handleException",
      "issueMaterial",
      "acceptReturn",
      "adjustStaff",
      "issueDrawing",
      "reclaimDrawing",
      "startStocktake"
    ]
  }
};

const DUNNING_CHANNELS = {
  follow: { name: "跟随客户档案", hint: "按客户档案里的常用渠道发送" },
  wecom: { name: "企业微信", hint: "统一走企业微信发送" },
  sms: { name: "短信", hint: "统一走短信发送" },
  phone: { name: "电话提醒", hint: "只生成电话提醒任务，不发送文字" }
};

function cloneConfig(config) {
  return JSON.parse(JSON.stringify(config));
}

// 读取配置时逐项校验，坏值回落到默认值
function normalizeConfig(saved) {
  const config = cloneConfig(DEFAULT_CONFIG);
  if (!saved || typeof saved !== "object") return config;

  const approval = saved.approval || {};
  const limit = Number(approval.limit);
  if (Number.isFinite(limit) && limit >= 0) config.approval.limit = Math.round(limit);
  if (typeof approval.bossConfirm === "boolean") config.approval.bossConfirm = approval.bossConfirm;

  Object.keys(config.actions).forEach((key) => {
    const row = (saved.actions || {})[key];
    if (!row || typeof row !== "object") return;
    if (RISK_LEVELS[row.risk]) config.actions[key].risk = row.risk;
    if (typeof row.confirm === "boolean") config.actions[key].confirm = row.confirm;
  });

  if (ROLE_TEMPLATES[saved.role]) config.role = saved.role;

  const dunning = saved.dunning || {};
  if (DUNNING_CHANNELS[dunning.channel]) config.dunning.channel = dunning.channel;
  if (typeof dunning.template === "string" && dunning.template.trim()) {
    config.dunning.template = dunning.template;
  }

  Object.keys(config.today).forEach((key) => {
    if (typeof (saved.today || {})[key] === "boolean") config.today[key] = saved.today[key];
  });

  // 判定参数：超出 0–100 的坏值直接回落默认值
  const yieldAlert = Number((saved.production || {}).yieldAlert);
  if (Number.isFinite(yieldAlert) && yieldAlert >= 0 && yieldAlert <= 100) {
    config.production.yieldAlert = Math.round(yieldAlert * 10) / 10;
  }
  const tolerance = Number((saved.outsourcing || {}).acceptTolerance);
  if (Number.isFinite(tolerance) && tolerance >= 0 && tolerance <= 100) {
    config.outsourcing.acceptTolerance = Math.round(tolerance * 10) / 10;
  }
  const valueTolerance = Number((saved.inventory || {}).valueTolerance);
  if (Number.isFinite(valueTolerance) && valueTolerance >= 0) {
    config.inventory.valueTolerance = Math.round(valueTolerance);
  }

  return config;
}

function readConfig() {
  try {
    return normalizeConfig(JSON.parse(localStorage.getItem(CONFIG_STORAGE_KEY) || "null"));
  } catch (error) {
    return cloneConfig(DEFAULT_CONFIG);
  }
}

function writeConfig(config) {
  const next = normalizeConfig(config);
  try {
    localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(next));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
  return next;
}

function resetConfig() {
  try {
    localStorage.removeItem(CONFIG_STORAGE_KEY);
  } catch (error) {
    // 忽略存储异常，直接返回默认值
  }
  return cloneConfig(DEFAULT_CONFIG);
}

function currentRole() {
  return ROLE_TEMPLATES[readConfig().role] || ROLE_TEMPLATES.boss;
}

function canPerform(actionKey) {
  return currentRole().actions.indexOf(actionKey) !== -1;
}

// 二次确认开关：默认开启，配置为 false 时直接执行
function confirmRequired(actionKey) {
  const row = readConfig().actions[actionKey];
  return !row || row.confirm !== false;
}

function actionRiskLabel(actionKey) {
  const level = (readConfig().actions[actionKey] || {}).risk || "L2";
  return (RISK_LEVELS[level] || RISK_LEVELS.L2).label;
}

// 超限审批的风险提示随限额变化
function approvalRiskLabel(actionKey, largeAmount, limit) {
  const base = actionRiskLabel(actionKey);
  return largeAmount ? `${base} · 超 ${toWan(limit)} 万需老板确认` : base;
}

function resolveDunningChannel(customer) {
  const channel = readConfig().dunning.channel;
  if (channel === "wecom") return "企业微信";
  if (channel === "sms") return "短信";
  if (channel === "phone") return "电话提醒";
  return customer.channel === "短信" ? "短信" : "企业微信";
}

// 权限不足统一返回 403，页面层照常弹出提示
function permissionDenied(actionKey) {
  return {
    code: 403,
    data: null,
    message: `当前角色模板「${currentRole().name}」没有「${
      (ACTION_CATALOG[actionKey] || {}).name || "该动作"
    }」权限，可在配置页切换角色模板。`
  };
}

// 超限审批：非老板角色且开启“超限需老板确认”时拦截
function approvalLimitDenied(approvalId) {
  const config = readConfig();
  if (!config.approval.bossConfirm || config.role === "boss") return null;
  const item = DB.approvals.find((row) => row.id === approvalId);
  if (!item || item.amount <= config.approval.limit) return null;
  return {
    code: 403,
    data: null,
    message: `该单金额 ${toWan(item.amount)} 万，超过限额 ${toWan(
      config.approval.limit
    )} 万，需老板确认；当前角色模板为「${currentRole().name}」，请转交老板或切换角色模板。`
  };
}

/* ---------------- 生产与委外：本地状态 ---------------- */

const PROD_STORAGE_KEY = "xm_prod_2026-11-13";

// 外协阶段顺序固定，页面与提案都按这条链路推进
const OUTSOURCE_STAGES = ["发料", "加工", "回厂", "验收", "对账", "结算"];

// 生产 / 委外动作元信息：提案、回执与权限判断共用
const PROD_ACTION_META = {
  reportWork: {
    actionId: "MF_REPORT_WORK",
    actionName: "报工登记",
    prefix: "RP",
    doneStatus: "已报工",
    nextFollowUp: "今天 18:00 前核对当日工时",
    confirmText: "确认报工"
  },
  expediteWork: {
    actionId: "MF_EXPEDITE_STEP",
    actionName: "工序催办",
    prefix: "EX",
    doneStatus: "已协调",
    nextFollowUp: "今天 16:00 前等责任人反馈",
    confirmText: "确认协调"
  },
  handleException: {
    actionId: "MF_EXCEPTION_HANDLE",
    actionName: "异常处置",
    prefix: "EX",
    doneStatus: "已处置",
    nextFollowUp: "明天 10:00 前复查良率",
    confirmText: "确认处置"
  },
  issueMaterial: {
    actionId: "OS_MATERIAL_ISSUE",
    actionName: "外协发料",
    prefix: "OS",
    doneStatus: "已发料",
    nextFollowUp: "等外协回厂后验收",
    confirmText: "确认发料"
  },
  acceptReturn: {
    actionId: "OS_RETURN_ACCEPT",
    actionName: "回厂验收",
    prefix: "IQC",
    doneStatus: "已验收",
    nextFollowUp: "进入对账，等供应商确认数量",
    confirmText: "确认验收"
  },
  settleOutsource: {
    actionId: "OS_SETTLE_SUBMIT",
    actionName: "外协对账结算",
    prefix: "ST",
    doneStatus: "已发起对账",
    nextFollowUp: "等财务确认后进入付款审批",
    confirmText: "发起对账"
  },
  adjustStaff: {
    actionId: "OS_STAFF_ADJUST",
    actionName: "外派在岗处理",
    prefix: "HR",
    doneStatus: "已处理",
    nextFollowUp: "明天 09:00 前确认是否到岗",
    confirmText: "确认处理"
  }
};

function readProdMap() {
  try {
    return JSON.parse(localStorage.getItem(PROD_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeProdMap(map) {
  try {
    localStorage.setItem(PROD_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

// 幂等键：动作 + 对象 + 工序，避免同一卡点重复催办
function prodKey(kind, itemId, step = "") {
  return [kind, itemId, step].join(":");
}

function prodReceiptFor(kind, itemId, step = "") {
  return readProdMap()[prodKey(kind, itemId, step)] || null;
}

function hasProdReceipt(kind, itemId, step = "") {
  return Boolean(prodReceiptFor(kind, itemId, step));
}

function allProdReceipts() {
  return Object.values(readProdMap()).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}

// 外协阶段按回执推进，页面不直接改样例数据
function outsourceStage(order) {
  let stage = order.stage;
  if (stage === "发料" && hasProdReceipt("issueMaterial", order.id)) stage = "加工";
  if (stage === "验收" && hasProdReceipt("acceptReturn", order.id)) stage = "对账";
  if (stage === "对账" && hasProdReceipt("settleOutsource", order.id)) stage = "结算";
  return stage;
}

function outsourceActionFor(stage) {
  if (stage === "发料") return "issueMaterial";
  if (stage === "验收") return "acceptReturn";
  if (stage === "对账") return "settleOutsource";
  return null;
}

function outsourceBadRate(order) {
  if (!order.returnedQty) return 0;
  return Math.round((order.badQty / order.returnedQty) * 1000) / 10;
}

// 验收结论由配置页的容许不良率决定
function outsourceVerdict(order) {
  return outsourceBadRate(order) > readConfig().outsourcing.acceptTolerance
    ? "建议退回返工"
    : "可让步接收";
}

// 生产待处理：未催办的卡点工序 + 未处置的异常
function productionPending() {
  const stuck = [];
  DB.production.orders.forEach((order) => {
    order.steps.forEach((step) => {
      if (step.status === "stuck" && !hasProdReceipt("expediteWork", order.id, step.name)) {
        stuck.push({ order, step });
      }
    });
  });
  const exceptions = DB.production.exceptions.filter(
    (item) => !hasProdReceipt("handleException", item.id)
  );
  const handled = allProdReceipts().filter((row) =>
    ["reportWork", "expediteWork", "handleException"].includes(row.kind)
  ).length;
  return { stuck, exceptions, pending: stuck.length + exceptions.length, handled };
}

// 委外待处理：每个阶段只有一个待办动作 + 未到岗外派人员
function outsourcingPending() {
  const orders = DB.outsourcing.orders.map((order) => {
    const stage = outsourceStage(order);
    const action = outsourceActionFor(stage);
    return {
      order,
      stage,
      action,
      pending: Boolean(action) && !hasProdReceipt(action, order.id)
    };
  });
  const staff = DB.outsourcing.staff.filter(
    (person) => person.status !== "在岗" && !hasProdReceipt("adjustStaff", person.id)
  );
  const handled = allProdReceipts().filter((row) =>
    ["issueMaterial", "acceptReturn", "settleOutsource", "adjustStaff"].includes(row.kind)
  ).length;
  return {
    orders,
    pendingOrders: orders.filter((row) => row.pending),
    staff,
    pending: orders.filter((row) => row.pending).length + staff.length,
    handled
  };
}

/* 生产 / 委外提案：一个函数覆盖 7 类动作 */
function buildProdProposal(kind, itemId, stepName = "") {
  const meta = PROD_ACTION_META[kind];
  const catalog = ACTION_CATALOG[kind];
  if (!meta || !catalog) {
    return { code: 404, data: null, message: "未知的生产/委外动作" };
  }

  const config = readConfig();
  const needsConfirm = confirmRequired(kind);
  const confirmText = needsConfirm
    ? meta.confirmText
    : "直接" + meta.confirmText.replace(/^确认/, "");

  let title = "";
  let sub = "";
  let fields = [];
  let script = "";
  let impact = "";
  let extra = {};

  if (kind === "reportWork" || kind === "expediteWork") {
    const order = DB.production.orders.find((row) => row.id === itemId);
    const step = order && order.steps.find((row) => row.name === stepName);
    if (!order || !step) {
      return { code: 404, data: null, message: "工单或工序不存在" };
    }

    if (kind === "reportWork") {
      const remain = Math.max(step.qty - step.done, 0);
      const qty = Math.min(remain, Math.max(10, Math.round(step.qty * 0.15)));
      const bad = qty >= 20 ? 1 : 0;
      const good = qty - bad;
      const hours = 4;
      title = `${order.id} ${step.name} · 报工登记`;
      sub = `${order.product} · ${order.customer} · 负责人 ${step.owner}`;
      fields = [
        { label: "工单", value: `${order.id} · ${order.product}` },
        { label: "当前工序", value: `${step.name}（已完成 ${step.done}/${step.qty}）` },
        { label: "本次报工", value: `${qty} 件 · 良品 ${good} · 不良 ${bad}` },
        { label: "投入工时", value: `${hours.toFixed(1)} 小时` },
        { label: "报工人", value: step.owner }
      ];
      impact = `1 条报工记录 · ${qty} 件 · 良品 ${good} / 不良 ${bad} · ${hours.toFixed(1)} 小时`;
      script = `${step.owner}报工：${order.id} ${step.name} 本次完成 ${qty} 件，良品 ${good} 件、不良 ${bad} 件，投入 ${hours.toFixed(1)} 小时。`;
      extra = { orderId: order.id, step: step.name, qty, good, bad, hours, person: step.owner };
    } else {
      title = `${order.id} ${step.name} · 工序催办`;
      sub = `${order.product} · ${order.customer} · 已卡 ${step.stuckHours} 小时`;
      fields = [
        { label: "工单", value: `${order.id} · ${order.product}` },
        { label: "卡点工序", value: `${step.name}（${step.done}/${step.qty}）` },
        { label: "已卡时长", value: `${step.stuckHours} 小时` },
        { label: "责任人", value: `${step.owner} · ${order.team}` },
        { label: "卡点原因", value: step.reason || "等待前道或人员" },
        { label: "催办方式", value: "企业微信 + 今日 16:00 前反馈" }
      ];
      impact = `1 条催办 · 责任人 ${step.owner} · 要求今天 16:00 前反馈`;
      script = `${step.owner}，${order.id}（${order.product}）的${step.name}已卡 ${step.stuckHours} 小时：${step.reason}。请今天 16:00 前反馈处理方案，需要协调人员或设备直接在群里说。`;
      extra = { orderId: order.id, step: step.name };
    }
  } else if (kind === "handleException") {
    const item = DB.production.exceptions.find((row) => row.id === itemId);
    if (!item) {
      return { code: 404, data: null, message: "异常记录不存在" };
    }
    title = `${item.id} · ${item.type}处置`;
    sub = `${item.orderId} · ${item.step} · 已卡 ${item.waitHours} 小时`;
    fields = [
      { label: "异常编号", value: item.id },
      { label: "影响工单", value: `${item.orderId} · ${item.step}` },
      { label: "异常类型", value: item.type },
      { label: "异常描述", value: item.desc },
      { label: "责任人", value: item.owner },
      { label: "处置建议", value: item.type === "设备停机" ? "停线报修 + 改排到备用设备" : "隔离返修 + 今日复检" }
    ];
    impact = `1 条异常处置指令 · ${item.id} · 影响 ${item.orderId} ${item.step}`;
    script = `${item.owner}，${item.orderId} ${item.step} 的${item.type}已挂 ${item.waitHours} 小时：${item.desc}。请先按隔离/停机方案处理，今天下班前回填处置结果。`;
    extra = { exceptionId: item.id };
  } else if (kind === "issueMaterial") {
    const order = DB.outsourcing.orders.find((row) => row.id === itemId);
    if (!order) {
      return { code: 404, data: null, message: "外协单不存在" };
    }
    title = `${order.id} · 外协发料`;
    sub = `${order.supplier} · ${order.item} · 对应 ${order.orderId}`;
    fields = [
      { label: "外协单", value: order.id },
      { label: "供应商", value: order.supplier },
      { label: "外协工序", value: order.item },
      { label: "发料数量", value: `${order.qty} ${order.unit}` },
      { label: "要求回厂", value: order.due },
      { label: "发料人", value: order.owner }
    ];
    impact = `1 张发料单 · ${order.qty} ${order.unit} · ${order.supplier}`;
    script = `${order.supplier}您好，${order.id}（${order.item}）今天发出 ${order.qty} ${order.unit}，图纸与检验要求随货，请按 ${order.due} 前回厂安排。`;
  } else if (kind === "acceptReturn") {
    const order = DB.outsourcing.orders.find((row) => row.id === itemId);
    if (!order) {
      return { code: 404, data: null, message: "外协单不存在" };
    }
    const badRate = outsourceBadRate(order);
    const verdict = outsourceVerdict(order);
    title = `${order.id} · 回厂验收`;
    sub = `${order.supplier} · 回厂 ${order.returnedQty} ${order.unit} · 不良率 ${badRate}%`;
    fields = [
      { label: "外协单", value: `${order.id} · ${order.item}` },
      { label: "回厂数量", value: `${order.returnedQty} ${order.unit}` },
      { label: "良品 / 不良", value: `${order.goodQty} / ${order.badQty}` },
      { label: "不良率", value: `${badRate}%` },
      { label: "容许不良率", value: `${config.outsourcing.acceptTolerance}%` },
      { label: "验收结论", value: verdict }
    ];
    impact = `1 条验收记录 · 良品 ${order.goodQty} / 不良 ${order.badQty} · ${verdict}`;
    extra = { badRate, verdict };
  } else if (kind === "settleOutsource") {
    const order = DB.outsourcing.orders.find((row) => row.id === itemId);
    if (!order) {
      return { code: 404, data: null, message: "外协单不存在" };
    }
    title = `${order.id} · 对账结算`;
    sub = `${order.supplier} · ${toWan(order.amount)} 万 · 对应 ${order.orderId}`;
    fields = [
      { label: "外协单", value: order.id },
      { label: "供应商", value: order.supplier },
      { label: "对账金额", value: `${toWan(order.amount)} 万` },
      { label: "验收数量", value: `${order.goodQty} ${order.unit} 良品` },
      { label: "结算方式", value: "月结 30 天，转入付款审批" },
      { label: "说明", value: "只发起对账，不直接付款" }
    ];
    impact = `1 张对账单 · ${toWan(order.amount)} 万 · 进入付款审批`;
    script = `${order.supplier}您好，${order.id} 本期对账数量 ${order.goodQty} ${order.unit}，金额 ${toWan(order.amount)} 万元，请确认后回传盖章对账单。`;
  } else if (kind === "adjustStaff") {
    const person = DB.outsourcing.staff.find((row) => row.id === itemId);
    if (!person) {
      return { code: 404, data: null, message: "外派人员不存在" };
    }
    title = `${person.name} · 外派在岗处理`;
    sub = `${person.supplier} · ${person.site}`;
    fields = [
      { label: "姓名", value: person.name },
      { label: "驻点", value: person.site },
      { label: "当前状态", value: person.status },
      { label: "今日工时", value: `${person.hoursToday} / ${person.planHours} 小时` },
      { label: "已外派", value: `${person.days} 天` },
      { label: "任务", value: person.task }
    ];
    impact = `1 条人员协调 · ${person.name} · ${person.supplier}`;
    script = `${person.name}，今天 ${person.site} 的「${person.task}」还没打卡到岗。请确认是请假还是调班，10 点前回复；如无法到岗我这边安排替班。`;
  }

  const handled = prodReceiptFor(kind, itemId, stepName);

  return {
    code: 0,
    data: {
      kind,
      itemId,
      step: stepName || "",
      actionId: meta.actionId,
      actionName: catalog.name,
      title,
      sub,
      fields,
      script,
      impact,
      risk: actionRiskLabel(kind),
      needsConfirm,
      confirmText,
      handled: Boolean(handled),
      handledAt: handled ? handled.sentAt : "",
      idempotency: `${itemId}${stepName ? " · " + stepName : ""} · ${DB.meta.date} · ${meta.actionId}`,
      extra
    },
    message: "ok"
  };
}

/* 生成生产 / 委外回执，按幂等键写回本地状态 */
function buildProdReceipt(payload) {
  const meta = PROD_ACTION_META[payload.kind];
  if (!meta) return null;

  const existing = prodReceiptFor(payload.kind, payload.itemId, payload.step || "");
  if (existing) return existing;

  const proposalRes = buildProdProposal(payload.kind, payload.itemId, payload.step || "");
  if (proposalRes.code !== 0) return null;
  const proposal = proposalRes.data;
  const map = readProdMap();
  const sameKind = Object.values(map).filter((row) => row.kind === payload.kind).length + 1;
  const now = new Date();
  const sentAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const extra = proposal.extra || {};

  let message = "";
  if (payload.kind === "reportWork") {
    message = `${extra.person} 报工 ${extra.qty} 件，良品 ${extra.good}、不良 ${extra.bad}，已计入 ${extra.orderId} ${extra.step}。`;
  } else if (payload.kind === "expediteWork") {
    message = `已向 ${extra.step} 责任人发出催办，要求今天 16:00 前反馈。`;
  } else if (payload.kind === "handleException") {
    message = `${extra.exceptionId} 已转责任人处置，生产主管同步跟进。`;
  } else if (payload.kind === "issueMaterial") {
    const order = DB.outsourcing.orders.find((row) => row.id === payload.itemId);
    message = `已确认向 ${order.supplier} 发料 ${order.qty} ${order.unit}，要求 ${order.due} 前回厂。`;
  } else if (payload.kind === "acceptReturn") {
    const order = DB.outsourcing.orders.find((row) => row.id === payload.itemId);
    message = `回厂 ${order.returnedQty} ${order.unit} 已验收：良品 ${order.goodQty}、不良 ${order.badQty}，结论「${extra.verdict}」。`;
  } else if (payload.kind === "settleOutsource") {
    const order = DB.outsourcing.orders.find((row) => row.id === payload.itemId);
    message = `已向 ${order.supplier} 发起对账，金额 ${toWan(order.amount)} 万，等待对方确认。`;
  } else if (payload.kind === "adjustStaff") {
    const person = DB.outsourcing.staff.find((row) => row.id === payload.itemId);
    message = `已联系 ${person.name}（${person.supplier}），在岗情况已登记并安排今日跟进。`;
  }

  const receipt = {
    kind: payload.kind,
    itemId: payload.itemId,
    step: payload.step || "",
    actionId: meta.actionId,
    actionName: proposal.actionName,
    itemTitle: proposal.title,
    receiptId: `${meta.prefix}-${DB.meta.date.replace(/-/g, "")}-${String(sameKind).padStart(3, "0")}`,
    sentAt,
    createdAt: Date.now(),
    status: meta.doneStatus,
    nextFollowUp: meta.nextFollowUp,
    risk: proposal.risk,
    impact: proposal.impact,
    extra,
    message
  };

  map[prodKey(payload.kind, payload.itemId, payload.step || "")] = receipt;
  writeProdMap(map);
  return receipt;
}

/* ---------------- 图纸、溯源与库存：本地状态 ---------------- */

const DOC_STORAGE_KEY = "xm_doc_2026-11-13";
const INV_STORAGE_KEY = "xm_inv_2026-11-13";

// 图纸动作：发放与回收都走同一套提案 / 回执
const DOC_ACTION_META = {
  issueDrawing: {
    actionId: "DOC_DRAWING_ISSUE",
    prefix: "DR",
    doneStatus: "已发放",
    nextFollowUp: "3 天内确认签收，旧版同步作废",
    confirmText: "确认发放"
  },
  reclaimDrawing: {
    actionId: "DOC_DRAWING_RECLAIM",
    prefix: "RC",
    doneStatus: "已回收",
    nextFollowUp: "旧版归档，等新版本发放",
    confirmText: "确认回收"
  }
};

// 库存动作：发起盘点、差异调账、对账确认
const INV_ACTION_META = {
  startStocktake: {
    actionId: "INV_STOCKTAKE_START",
    prefix: "SC",
    doneStatus: "盘点已发起",
    nextFollowUp: "今天 18:00 前录入实盘数",
    confirmText: "确认发起"
  },
  adjustStock: {
    actionId: "INV_STOCKTAKE_ADJUST",
    prefix: "AD",
    doneStatus: "已调账",
    nextFollowUp: "调账后重跑库值报表与对账",
    confirmText: "确认调账"
  },
  reconcileStock: {
    actionId: "INV_RECONCILE_CONFIRM",
    prefix: "CL",
    doneStatus: "已确认",
    nextFollowUp: "下月 1 日重新对账",
    confirmText: "确认对账"
  }
};

function readDocMap() {
  try {
    return JSON.parse(localStorage.getItem(DOC_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeDocMap(map) {
  try {
    localStorage.setItem(DOC_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

function docKey(kind, itemId) {
  return `${kind}:${itemId}`;
}

function docReceiptFor(kind, itemId) {
  return readDocMap()[docKey(kind, itemId)] || null;
}

function hasDocReceipt(kind, itemId) {
  return Boolean(docReceiptFor(kind, itemId));
}

function allDocReceipts() {
  return Object.values(readDocMap());
}

function readInvMap() {
  try {
    return JSON.parse(localStorage.getItem(INV_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeInvMap(map) {
  try {
    localStorage.setItem(INV_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

function invKey(kind, itemId) {
  return `${kind}:${itemId}`;
}

function invReceiptFor(kind, itemId) {
  return readInvMap()[invKey(kind, itemId)] || null;
}

function hasInvReceipt(kind, itemId) {
  return Boolean(invReceiptFor(kind, itemId));
}

function allInvReceipts() {
  return Object.values(readInvMap());
}

/* ---- 图纸：状态由回执推进 ---- */

// 待发放 → 已发放；待回收 → 已回收，其余静态状态不变
function drawingStatus(drawing) {
  if (drawing.status === "待发放" && hasDocReceipt("issueDrawing", drawing.id)) return "已发放";
  if (drawing.status === "待回收" && hasDocReceipt("reclaimDrawing", drawing.id)) return "已回收";
  return drawing.status;
}

function docPending() {
  const drawings = DB.engineering.drawings.map((drawing) => ({
    ...drawing,
    status: drawingStatus(drawing),
    issueReceipt: docReceiptFor("issueDrawing", drawing.id),
    reclaimReceipt: docReceiptFor("reclaimDrawing", drawing.id)
  }));
  const issue = drawings.filter((row) => row.status === "待发放");
  const reclaim = drawings.filter((row) => row.status === "待回收");
  return {
    drawings,
    issue,
    reclaim,
    pending: issue.length + reclaim.length,
    handled: allDocReceipts().length
  };
}

/* ---- 库存：批次、流水、盘点、对账共用同一份数量 ---- */

// 盘点调账回执带来的批次增减，按批次累加
function stockAdjustments() {
  const map = {};
  allInvReceipts().forEach((row) => {
    if (row.kind !== "adjustStock" || !row.extra || !row.extra.batchId) return;
    map[row.extra.batchId] = (map[row.extra.batchId] || 0) + Number(row.extra.delta || 0);
  });
  return map;
}

// 现存量与库值都由批次数量派生，保证台账、库值、对账三处一致
function inventorySnapshot() {
  const adjust = stockAdjustments();
  const byCode = {};
  DB.warehouse.materials.forEach((material) => {
    byCode[material.code] = { ...material, qty: 0, value: 0, batchCount: 0, below: false };
  });

  const batches = DB.warehouse.batches.map((batch) => {
    const delta = adjust[batch.id] || 0;
    const qty = batch.qty + delta;
    const material = byCode[batch.material];
    const value = Math.round(qty * material.cost);
    material.qty += qty;
    material.value += value;
    material.batchCount += 1;
    return { ...batch, baseQty: batch.qty, adjust: delta, qty, value };
  });

  const materials = DB.warehouse.materials.map((material) => {
    const row = byCode[material.code];
    return { ...row, below: row.qty < material.safety };
  });
  const value = materials.reduce((sum, material) => sum + material.value, 0);
  return { materials, batches, value };
}

// 流水台账：静态流水 + 调账流水，逐条计算批次结存
function inventoryMovements() {
  const list = DB.warehouse.movements.map((row) => ({ ...row }));

  allInvReceipts().forEach((row) => {
    if (row.kind !== "adjustStock" || !row.extra) return;
    list.push({
      id: `ADJ-${row.receiptId}`,
      date: DB.meta.date,
      time: row.sentAt,
      type: row.extra.delta < 0 ? "盘亏调账" : "盘盈调账",
      direction: row.extra.delta < 0 ? "out" : "in",
      doc: row.receiptId,
      material: row.extra.material,
      batch: row.extra.batchId,
      qty: Math.abs(Number(row.extra.delta) || 0),
      location: row.extra.location,
      ref: row.extra.stocktakeId,
      owner: row.extra.owner,
      createdAt: row.createdAt || 0
    });
  });

  list.sort((a, b) => {
    const left = `${a.date} ${a.time}`;
    const right = `${b.date} ${b.time}`;
    if (left === right) return (a.createdAt || 0) - (b.createdAt || 0);
    return left.localeCompare(right);
  });

  // 结存按批次滚动，最后再倒序给页面展示
  const balance = {};
  return list
    .map((row) => {
      const sign = row.direction === "in" ? 1 : -1;
      balance[row.batch] = (balance[row.batch] || 0) + sign * row.qty;
      return { ...row, balance: balance[row.batch] };
    })
    .reverse();
}

function stocktakeState() {
  const snapshot = inventorySnapshot();
  return DB.warehouse.stocktakes.map((row) => {
    const start = invReceiptFor("startStocktake", row.id);
    const adjust = invReceiptFor("adjustStock", row.id);
    let status = row.status;
    if (status === "待发起" && start) status = "盘点中";
    if (status === "待调账" && adjust) status = "已调账";
    const batch = snapshot.batches.find((item) => item.id === row.batchId);
    return {
      ...row,
      status,
      started: Boolean(start),
      adjusted: Boolean(adjust),
      currentQty: batch ? batch.qty : row.bookQty,
      startReceipt: start,
      adjustReceipt: adjust
    };
  });
}

// 对账：库存账由快照实时算出，财务账是固定样例
function reconcileState() {
  const snapshot = inventorySnapshot();
  const config = readConfig();
  const diff = Math.round(DB.warehouse.reconcile.financeValue - snapshot.value);
  const verdict = Math.abs(diff) > config.inventory.valueTolerance ? "需追查" : "可确认";
  const receipt = invReceiptFor("reconcileStock", DB.warehouse.reconcile.warehouse);
  return {
    ...DB.warehouse.reconcile,
    stockValue: snapshot.value,
    diff,
    tolerance: config.inventory.valueTolerance,
    verdict,
    confirmed: Boolean(receipt),
    receipt
  };
}

function inventoryPending() {
  const stocktakes = stocktakeState().filter(
    (row) => row.status === "待发起" || row.status === "待调账"
  );
  const reconcile = reconcileState();
  return {
    stocktakes,
    reconcile,
    pending: stocktakes.length + (reconcile.confirmed ? 0 : 1),
    handled: allInvReceipts().length
  };
}

/* 溯源：在节点图上做正 / 反向遍历 */
function traceNode(nodeId) {
  return DB.trace.nodes.find((node) => node.id === nodeId) || null;
}

function tracePath(nodeId, direction) {
  const start = traceNode(nodeId);
  if (!start) return null;
  const reverse = direction === "reverse";
  const seen = { [nodeId]: true };
  const levels = [];
  let frontier = [{ ...start, relation: reverse ? "倒查起点" : "追溯起点", qty: null, unit: "" }];

  while (frontier.length) {
    levels.push(frontier);
    const next = [];
    frontier.forEach((current) => {
      DB.trace.edges.forEach((edge) => {
        const from = reverse ? edge.to : edge.from;
        const to = reverse ? edge.from : edge.to;
        if (from !== current.id || seen[to]) return;
        const node = traceNode(to);
        if (!node) return;
        seen[to] = true;
        next.push({
          ...node,
          relation: edge.relation,
          qty: edge.qty,
          unit: edge.unit,
          from: current.id
        });
      });
    });
    frontier = next;
  }

  return { start, direction: reverse ? "reverse" : "forward", levels };
}

/* 图纸 / 库存提案：一个函数覆盖 5 类动作 */
function buildDocProposal(kind, itemId) {
  const meta = DOC_ACTION_META[kind];
  const catalog = ACTION_CATALOG[kind];
  if (!meta || !catalog) {
    return { code: 404, data: null, message: "未知的图纸动作" };
  }

  const drawing = DB.engineering.drawings.find((row) => row.id === itemId);
  if (!drawing) {
    return { code: 404, data: null, message: "图纸不存在" };
  }

  const needsConfirm = confirmRequired(kind);
  const confirmText = needsConfirm ? meta.confirmText : "直接" + meta.confirmText.replace(/^确认/, "");
  const status = drawingStatus(drawing);
  let title = "";
  let sub = "";
  let fields = [];
  let script = "";
  let impact = "";

  if (kind === "issueDrawing") {
    title = `${drawing.id} ${drawing.name} · 图纸发放`;
    sub = `${drawing.product} · ${drawing.version} · 受控发放`;
    fields = [
      { label: "图号 / 名称", value: `${drawing.id} · ${drawing.name}` },
      { label: "版本", value: `${drawing.prevVersion || "首版"} → ${drawing.version}` },
      { label: "关联对象", value: `${drawing.relationType} · ${drawing.relation}` },
      { label: "发放对象", value: drawing.issuedTo },
      { label: "发放份数", value: `${drawing.copies} 份 · ${drawing.confidential}` },
      { label: "备注", value: drawing.note }
    ];
    impact = `1 条发放记录 · ${drawing.id} ${drawing.version} · ${drawing.copies} 份 · ${drawing.issuedTo}`;
    script = `${drawing.issuedTo}您好，随件为 ${drawing.id} ${drawing.name} ${drawing.version}（${drawing.copies} 份，受控）。请签收后按图执行；旧版 ${drawing.prevVersion || "—"} 同时作废，请勿继续使用。`;
  } else {
    title = `${drawing.id} ${drawing.name} · 图纸回收`;
    sub = `${drawing.issuedTo} · 已发放 ${drawing.copies} 份 · ${drawing.note}`;
    fields = [
      { label: "图号 / 名称", value: `${drawing.id} · ${drawing.name}` },
      { label: "当前版本", value: `${drawing.version}（替代 ${drawing.prevVersion || "—"}）` },
      { label: "发放对象", value: drawing.issuedTo },
      { label: "发放时间", value: drawing.issuedAt },
      { label: "回收份数", value: `${drawing.copies} 份` },
      { label: "回收原因", value: drawing.note }
    ];
    impact = `1 条回收记录 · ${drawing.id} · ${drawing.copies} 份 · 回收后旧版归档`;
    script = `${drawing.issuedTo}你好，${drawing.id} ${drawing.name} 的旧版图纸请今天交回（共 ${drawing.copies} 份），我这边做回收登记后再发新版。`;
  }

  const handled = docReceiptFor(kind, itemId);
  return {
    code: 0,
    data: {
      kind,
      itemId,
      step: "",
      actionId: meta.actionId,
      actionName: catalog.name,
      title,
      sub,
      fields,
      script,
      impact,
      risk: actionRiskLabel(kind),
      needsConfirm,
      confirmText,
      handled: Boolean(handled),
      handledAt: handled ? handled.sentAt : "",
      idempotency: `${itemId} · ${DB.meta.date} · ${meta.actionId}`,
      extra: { drawingId: drawing.id, version: drawing.version, copies: drawing.copies, target: drawing.issuedTo, status }
    },
    message: "ok"
  };
}

function buildInvProposal(kind, itemId) {
  const meta = INV_ACTION_META[kind];
  const catalog = ACTION_CATALOG[kind];
  if (!meta || !catalog) {
    return { code: 404, data: null, message: "未知的库存动作" };
  }

  const needsConfirm = confirmRequired(kind);
  const confirmText = needsConfirm ? meta.confirmText : "直接" + meta.confirmText.replace(/^确认/, "");
  let title = "";
  let sub = "";
  let fields = [];
  let script = "";
  let impact = "";
  let extra = {};

  if (kind === "reconcileStock") {
    const state = reconcileState();
    title = `${state.warehouse} · 库存对账确认`;
    sub = `库存账 ${money(state.stockValue)} 元 · 财务账 ${money(state.financeValue)} 元`;
    fields = [
      { label: "对账范围", value: state.warehouse },
      { label: "库存账", value: `${money(state.stockValue)} 元` },
      { label: "财务账", value: `${money(state.financeValue)} 元` },
      { label: "差异", value: `${state.diff >= 0 ? "+" : ""}${money(state.diff)} 元（容许 ${money(state.tolerance)} 元）` },
      { label: "对账结论", value: state.verdict },
      { label: "上次对账", value: state.checkedAt }
    ];
    impact = `1 条对账确认 · 差异 ${money(Math.abs(state.diff))} 元 · ${state.verdict}`;
    script = `${state.warehouse}库存账 ${money(state.stockValue)} 元，财务账 ${money(state.financeValue)} 元，差异 ${money(state.diff)} 元，${state.verdict}。确认后进入下月对账周期。`;
    extra = { diff: state.diff, stockValue: state.stockValue, verdict: state.verdict };
  } else {
    const st = stocktakeState().find((row) => row.id === itemId);
    if (!st) {
      return { code: 404, data: null, message: "盘点单不存在" };
    }
    const material = DB.warehouse.materials.find((row) => row.code === st.material);
    if (kind === "startStocktake") {
      title = `${st.id} · 发起盘点`;
      sub = `${st.name} ${st.material} · ${st.location} · 账面 ${st.bookQty}`;
      fields = [
        { label: "盘点单", value: st.id },
        { label: "物料 / 批次", value: `${st.material} ${st.name} · ${st.batchId}` },
        { label: "库位", value: st.location },
        { label: "账面数量", value: `${st.bookQty} ${material.unit}` },
        { label: "盘点人", value: st.owner },
        { label: "盘点说明", value: st.note }
      ];
      impact = `1 张盘点单 · ${st.id} · ${st.material} · 账面 ${st.bookQty} ${material.unit}`;
      script = `${st.owner}，${st.id} 盘点任务已发起：${st.name}（${st.batchId}，库位 ${st.location}）账面 ${st.bookQty} ${material.unit}，请在今天 18:00 前录入实盘数。`;
      extra = { stocktakeId: st.id, batchId: st.batchId, material: st.material, location: st.location, owner: st.owner };
    } else {
      const delta = Number(st.diff) || 0;
      const valueDelta = Math.round(delta * material.cost);
      title = `${st.id} · 盘点差异调账`;
      sub = `${st.material} ${st.name} · 账面 ${st.bookQty} / 实盘 ${st.countedQty} · 差异 ${delta}`;
      fields = [
        { label: "盘点单", value: `${st.id} · ${st.date}` },
        { label: "物料 / 批次", value: `${st.material} ${st.name} · ${st.batchId}` },
        { label: "账面 / 实盘", value: `${st.bookQty} / ${st.countedQty} ${material.unit}` },
        { label: "差异", value: `${delta > 0 ? "+" : ""}${delta} ${material.unit}` },
        { label: "库值影响", value: `${valueDelta >= 0 ? "+" : ""}${money(valueDelta)} 元` },
        { label: "差异说明", value: st.note }
      ];
      impact = `1 条调账 · ${st.material} ${delta} ${material.unit} · 库值 ${valueDelta} 元 · 流水与对账同步更新`;
      script = `${st.id} 盘亏 ${Math.abs(delta)} ${material.unit}（${st.note}），本次按实盘数调账，库值减少 ${money(Math.abs(valueDelta))} 元，调账流水同步进入台账。`;
      extra = {
        stocktakeId: st.id,
        batchId: st.batchId,
        material: st.material,
        location: st.location,
        owner: st.owner,
        delta,
        bookQty: st.bookQty,
        countedQty: st.countedQty,
        valueDelta
      };
    }
  }

  const handled = invReceiptFor(kind, itemId);
  return {
    code: 0,
    data: {
      kind,
      itemId,
      step: "",
      actionId: meta.actionId,
      actionName: catalog.name,
      title,
      sub,
      fields,
      script,
      impact,
      risk: actionRiskLabel(kind),
      needsConfirm,
      confirmText,
      handled: Boolean(handled),
      handledAt: handled ? handled.sentAt : "",
      idempotency: `${itemId} · ${DB.meta.date} · ${meta.actionId}`,
      extra
    },
    message: "ok"
  };
}

// 图纸 / 库存回执：同一套结构，写入各自的本地状态
function buildDocReceipt(payload) {
  const meta = DOC_ACTION_META[payload.kind];
  if (!meta) return null;
  const existing = docReceiptFor(payload.kind, payload.itemId);
  if (existing) return existing;

  const proposalRes = buildDocProposal(payload.kind, payload.itemId);
  if (proposalRes.code !== 0) return null;
  const proposal = proposalRes.data;
  const map = readDocMap();
  const sameKind = Object.values(map).filter((row) => row.kind === payload.kind).length + 1;
  const now = new Date();
  const sentAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const extra = proposal.extra || {};
  const message =
    payload.kind === "issueDrawing"
      ? `${extra.drawingId} ${extra.version} 已发放给 ${extra.target}，共 ${extra.copies} 份，等签收。`
      : `${extra.drawingId} 已从 ${extra.target} 回收 ${extra.copies} 份，旧版已归档。`;

  const receipt = {
    kind: payload.kind,
    itemId: payload.itemId,
    step: "",
    actionId: meta.actionId,
    actionName: proposal.actionName,
    itemTitle: proposal.title,
    receiptId: `${meta.prefix}-${DB.meta.date.replace(/-/g, "")}-${String(sameKind).padStart(3, "0")}`,
    sentAt,
    createdAt: Date.now(),
    status: meta.doneStatus,
    nextFollowUp: meta.nextFollowUp,
    risk: proposal.risk,
    impact: proposal.impact,
    extra,
    message
  };
  map[docKey(payload.kind, payload.itemId)] = receipt;
  writeDocMap(map);
  return receipt;
}

function buildInvReceipt(payload) {
  const meta = INV_ACTION_META[payload.kind];
  if (!meta) return null;
  const existing = invReceiptFor(payload.kind, payload.itemId);
  if (existing) return existing;

  const proposalRes = buildInvProposal(payload.kind, payload.itemId);
  if (proposalRes.code !== 0) return null;
  const proposal = proposalRes.data;
  const map = readInvMap();
  const sameKind = Object.values(map).filter((row) => row.kind === payload.kind).length + 1;
  const now = new Date();
  const sentAt = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const extra = proposal.extra || {};

  let message = "";
  if (payload.kind === "startStocktake") {
    message = `${extra.stocktakeId} 已发起，${extra.owner} 将在今天 18:00 前录入 ${extra.material} 实盘数。`;
  } else if (payload.kind === "adjustStock") {
    message = `${extra.stocktakeId} 已按实盘调账：${extra.material} ${extra.delta}，库值影响 ${money(
      extra.valueDelta
    )} 元。`;
  } else {
    message = `对账已确认：库存账与财务账差异 ${money(extra.diff)} 元，${extra.verdict}。`;
  }

  const receipt = {
    kind: payload.kind,
    itemId: payload.itemId,
    step: "",
    actionId: meta.actionId,
    actionName: proposal.actionName,
    itemTitle: proposal.title,
    receiptId: `${meta.prefix}-${DB.meta.date.replace(/-/g, "")}-${String(sameKind).padStart(3, "0")}`,
    sentAt,
    createdAt: Date.now(),
    status: meta.doneStatus,
    nextFollowUp: meta.nextFollowUp,
    risk: proposal.risk,
    impact: proposal.impact,
    extra,
    message
  };
  map[invKey(payload.kind, payload.itemId)] = receipt;
  writeInvMap(map);
  return receipt;
}

/* ---------------- 货线处置：本地状态 ---------------- */

const GOODS_STORAGE_KEY = "xm_goods_2026-11-13";

// 三类货线动作的元信息，页面与提案共用
const GOODS_ACTION_META = {
  purchase: {
    actionId: "PO_DRAFT_CREATE",
    actionName: "创建采购申请草稿",
    risk: "L1 · 生成草稿，需人工提交",
    prefix: "PO",
    doneStatus: "草稿待提交",
    nextFollowUp: "今天 14:00 前提交审批",
    confirmText: "生成草稿"
  },
  delivery: {
    actionId: "DL_NOTICE_SEND",
    actionName: "发送交期说明",
    risk: "L2 · 发送前确认",
    prefix: "DL",
    doneStatus: "已发送",
    nextFollowUp: "明天 10:00 再跟进",
    confirmText: "确认发送"
  },
  dispatch: {
    actionId: "WO_DISPATCH_ASSIGN",
    actionName: "确认派工",
    risk: "L2 · 单对象确认",
    prefix: "DP",
    doneStatus: "待接单",
    nextFollowUp: "今晚 18:00 前确认接单",
    confirmText: "确认派工"
  }
};

function readGoodsMap() {
  try {
    return JSON.parse(localStorage.getItem(GOODS_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeGoodsMap(map) {
  try {
    localStorage.setItem(GOODS_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

function goodsKey(kind, itemId) {
  return `${kind}:${itemId}`;
}

function goodsReceiptFor(kind, itemId) {
  return readGoodsMap()[goodsKey(kind, itemId)] || null;
}

// 当前仍未处置的货线事项
function remainingGoods() {
  const map = readGoodsMap();
  const handled = (kind, itemId) => Boolean(map[goodsKey(kind, itemId)]);
  return {
    shortages: DB.goods.shortages.filter((item) => !handled("purchase", item.code)),
    delayedOrders: DB.goods.delayedOrders.filter((item) => !handled("delivery", item.id)),
    dispatchPending: DB.goods.dispatchPending.filter((item) => !handled("dispatch", item.id)),
    handledToday: Object.keys(map).length
  };
}

/* ---------------- 事线处置：本地状态 ---------------- */

const AFFAIRS_STORAGE_KEY = "xm_affairs_2026-11-13";

// 审批与催办的元信息，提案、回执和页面共用
const APPROVAL_ACTION_META = {
  approve: {
    actionId: "OA_APPROVE",
    actionName: "审批通过",
    risk: "L2 · 单对象确认",
    prefix: "AP",
    doneStatus: "已通过",
    nextFollowUp: "已进入下一审批节点",
    confirmText: "确认通过"
  },
  reject: {
    actionId: "OA_REJECT",
    actionName: "审批驳回",
    risk: "L2 · 单对象确认",
    prefix: "RJ",
    doneStatus: "已驳回",
    nextFollowUp: "已通知提交人补充材料",
    confirmText: "确认驳回"
  },
  remind: {
    actionId: "OA_REMIND",
    actionName: "发送审批催办",
    risk: "L2 · 发送前确认",
    prefix: "UR",
    doneStatus: "已催办",
    nextFollowUp: "今天 16:00 前再看进展",
    confirmText: "确认催办"
  }
};

function readApprovalMap() {
  try {
    return JSON.parse(localStorage.getItem(AFFAIRS_STORAGE_KEY) || "{}");
  } catch (error) {
    return {};
  }
}

function writeApprovalMap(map) {
  try {
    localStorage.setItem(AFFAIRS_STORAGE_KEY, JSON.stringify(map));
  } catch (error) {
    // 隐私模式下 localStorage 可能不可用，原型仍然可演示
  }
}

function approvalKey(kind, approvalId) {
  return `${kind}:${approvalId}`;
}

function approvalReceiptFor(kind, approvalId) {
  return readApprovalMap()[approvalKey(kind, approvalId)] || null;
}

// 通过/驳回互斥，一张单每天只留一个最终决定
function decisionFor(approvalId) {
  return approvalReceiptFor("approve", approvalId) || approvalReceiptFor("reject", approvalId) || null;
}

function remindReceiptFor(approvalId) {
  return approvalReceiptFor("remind", approvalId);
}

// 等待时长转天数，用于“超 2 天”指标
function waitingDays(waiting) {
  const match = /(\d+)\s*天/.exec(String(waiting || ""));
  return match ? Number(match[1]) : 0;
}

function remainingApprovals() {
  return DB.approvals.filter((item) => !decisionFor(item.id));
}

function nowTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

// 按配置的渠道与话术模板生成催款内容
function buildScript(customer) {
  const config = readConfig();
  const values = {
    contact: customer.contact,
    company: DB.meta.company,
    customer: customer.name,
    terms: customer.terms,
    receivable: toWan(customer.receivable),
    overdue: toWan(customer.overdue),
    overdueDays: customer.overdueDays,
    dueDate: customer.dueDate
  };
  const template = config.dunning.template || DEFAULT_CONFIG.dunning.template;
  return template.replace(/\{(\w+)\}/g, (match, key) =>
    values[key] != null ? String(values[key]) : match
  );
}

function makeProposal(customer) {
  const sent = sentFor(customer.id);
  const config = readConfig();
  return {
    actionId: "AR_DUNNING_SEND",
    actionName: "发送催款消息",
    customerId: customer.id,
    customerName: customer.name,
    contact: customer.contact,
    receivable: customer.receivable,
    overdue: customer.overdue,
    overdueDays: customer.overdueDays,
    creditLimit: customer.creditLimit,
    terms: customer.terms,
    dueDate: customer.dueDate,
    script: buildScript(customer),
    channel: resolveDunningChannel(customer),
    channelHint: (DUNNING_CHANNELS[config.dunning.channel] || DUNNING_CHANNELS.follow).name,
    impact: DEMO_SCRIPTS.impactLabel,
    risk: actionRiskLabel("dunning"),
    needsConfirm: confirmRequired("dunning"),
    confirmText: confirmRequired("dunning") ? "确认发送" : "直接发送",
    idempotency: `${customer.id} · ${DB.meta.date} · AR_DUNNING_SEND`,
    alreadyChased: Boolean(sent),
    lastSentAt: sent ? sent.sentAt : ""
  };
}

/* 组装货线动作提案：采购草稿 / 交期说明 / 派工 */
function buildGoodsProposal(kind, itemId) {
  const meta = GOODS_ACTION_META[kind];
  if (!meta) return null;
  const receipt = goodsReceiptFor(kind, itemId);
  const common = {
    kind,
    itemId,
    actionId: meta.actionId,
    actionName: meta.actionName,
    risk: actionRiskLabel(kind),
    needsConfirm: confirmRequired(kind),
    confirmText: confirmRequired(kind)
      ? meta.confirmText
      : "直接" + meta.confirmText.replace(/^确认/, ""),
    impact: "",
    idempotency: `${itemId} · ${DB.meta.date} · ${meta.actionId}`,
    handled: Boolean(receipt),
    lastHandledAt: receipt ? receipt.sentAt : "",
    script: "",
    channel: ""
  };

  if (kind === "purchase") {
    const item = DB.goods.shortages.find((row) => row.code === itemId);
    if (!item) return null;
    const amount = item.gap * item.price;
    return {
      ...common,
      itemTitle: item.name,
      itemSub: `${item.code} · 缺口 ${item.gap} ${item.unit}`,
      impact: `1 张采购申请草稿 · ${item.gap} ${item.unit} · 预计 ${toWan(amount)} 万`,
      submitHint: "生成的是采购申请草稿，不会直接下单；需你提交后才进入审批。",
      amount,
      quantity: item.gap,
      fields: [
        { label: "物料", value: `${item.name}（${item.code}）` },
        { label: "采购数量", value: `${item.gap} ${item.unit}` },
        { label: "建议供应商", value: item.supplier },
        { label: "预计金额", value: `${toWan(amount)} 万` },
        { label: "影响工单", value: item.affected.join("、") },
        { label: "风险级", value: actionRiskLabel("purchase") }
      ]
    };
  }

  if (kind === "delivery") {
    const order = DB.goods.delayedOrders.find((row) => row.id === itemId);
    if (!order) return null;
    const customer = DB.customers.find((row) => row.name === order.customer);
    const contact = customer ? customer.contact : "对接人";
    const channel = customer && customer.channel === "短信" ? "短信" : "企业微信";
    return {
      ...common,
      itemTitle: `${order.id} · ${order.product}`,
      itemSub: `${order.customer} · 延期 ${order.delayDays} 天`,
      impact: `1 个客户 · 1 条交期说明 · ${channel}`,
      channel,
      submitHint: "发送前请确认新交期；发送后不可撤回，同一工单今天不会重复发送。",
      script: `${contact}您好，我是${DB.meta.company}的小崔。贵司的 ${order.id}（${order.product}）原计划 ${order.plan} 交付，因${order.reason}，预计调整到 ${order.promised}。我们会持续跟进生产进度，交付前再和您确认。给您带来不便，抱歉。`,
      fields: [
        { label: "工单", value: `${order.id}（${order.product}）` },
        { label: "客户", value: order.customer },
        { label: "原计划", value: order.plan },
        { label: "新交期", value: order.promised },
        { label: "卡点", value: order.reason },
        { label: "渠道", value: channel }
      ]
    };
  }

  const task = DB.goods.dispatchPending.find((row) => row.id === itemId);
  if (!task) return null;
  return {
    ...common,
    itemTitle: task.task,
    itemSub: `${task.id} · ${task.people} 人`,
    impact: `1 条派工单 · ${task.people} 人 · ${task.need}`,
    submitHint: "确认后工人会收到任务；同一任务今天不会重复派工。",
    owner: task.owner,
    fields: [
      { label: "任务", value: task.task },
      { label: "编号", value: task.id },
      { label: "人数", value: `${task.people} 人` },
      { label: "负责人", value: task.owner },
      { label: "要求完成", value: task.need },
      { label: "风险级", value: actionRiskLabel("dispatch") }
    ]
  };
}

/* 生成货线处置回执，并按幂等键写回本地状态 */
function buildGoodsReceipt(payload) {
  const proposal = buildGoodsProposal(payload.kind, payload.itemId);
  if (!proposal) return null;

  const existing = goodsReceiptFor(payload.kind, payload.itemId);
  if (existing) return existing;

  const meta = GOODS_ACTION_META[payload.kind];
  const map = readGoodsMap();
  const sameKind = Object.values(map).filter((row) => row.kind === payload.kind).length + 1;
  const receipt = {
    kind: payload.kind,
    itemId: payload.itemId,
    actionId: meta.actionId,
    actionName: meta.actionName,
    itemTitle: proposal.itemTitle,
    receiptId: `${meta.prefix}-${DB.meta.date.replace(/-/g, "")}-${String(sameKind).padStart(3, "0")}`,
    sentAt: nowTime(),
    createdAt: Date.now(),
    status: meta.doneStatus,
    nextFollowUp: meta.nextFollowUp,
    channel: payload.channel || proposal.channel || "",
    script: payload.script || "",
    message:
      payload.kind === "purchase"
        ? `采购申请草稿已生成，${proposal.itemSub}，待你提交审批。`
        : payload.kind === "delivery"
        ? `交期说明已通过${payload.channel || proposal.channel}发送，回执已记录。`
        : `派工已确认，${proposal.owner} 将收到任务。`
  };

  map[goodsKey(payload.kind, payload.itemId)] = receipt;
  writeGoodsMap(map);
  return receipt;
}

/* 组装事线动作提案：审批通过 / 驳回 / 催办 */
function buildApprovalProposal(kind, approvalId) {
  const meta = APPROVAL_ACTION_META[kind];
  if (!meta) return null;
  const item = DB.approvals.find((row) => row.id === approvalId);
  if (!item) return null;

  const decision = decisionFor(approvalId);
  const remind = remindReceiptFor(approvalId);
  const config = readConfig();
  const limit = config.approval.limit;
  // 催办在审批完成后不再有意义；披露当前回执状态供抽屉展示
  const handled = kind === "remind" ? Boolean(remind || decision) : Boolean(decision);
  const lastReceipt = kind === "remind" ? remind || decision : decision;
  // 审批类动作按配置限额判断是否超限；关闭“超限需老板确认”后不再提示
  const largeAmount =
    kind === "approve" && config.approval.bossConfirm && item.amount > limit;

  const common = {
    kind,
    approvalId,
    actionId: meta.actionId,
    actionName: meta.actionName,
    risk: approvalRiskLabel(kind, largeAmount, limit),
    needsConfirm: confirmRequired(kind),
    confirmText: confirmRequired(kind)
      ? meta.confirmText
      : "直接" + meta.confirmText.replace(/^确认/, ""),
    limit,
    bossConfirm: config.approval.bossConfirm,
    impact: "",
    idempotency: `${approvalId} · ${DB.meta.date} · ${meta.actionId}`,
    handled,
    lastHandledAt: lastReceipt ? lastReceipt.sentAt : "",
    receiptKind: kind === "remind" ? (remind ? "remind" : decision ? decision.kind : "remind") : decision ? decision.kind : kind,
    script: "",
    channel: ""
  };

  // 催办：只提醒当前节点，不改变审批结果
  if (kind === "remind") {
    return {
      ...common,
      itemTitle: item.title,
      itemSub: `${item.id} · ${item.node} · 已等待 ${item.waiting}`,
      impact: "1 张审批单 · 1 条催办 · 企业微信",
      channel: "企业微信",
      submitHint: "催办只提醒当前节点负责人，不改变审批结果；发送后不可撤回。",
      script: `${item.id} ${item.title}已等待 ${item.waiting}，当前卡在${item.node}节点，麻烦今天安排一下。`,
      fields: [
        { label: "单号", value: item.id },
        { label: "事项", value: item.title },
        { label: "当前节点", value: item.node },
        { label: "已等待", value: item.waiting },
        { label: "提交人", value: item.submitter },
        { label: "渠道", value: "企业微信" }
      ]
    };
  }

  // 超限提示与风险级都跟随配置限额
  return {
    ...common,
    itemTitle: item.title,
    itemSub: `${item.id} · ${item.type}`,
    impact: `1 张审批单 · ${kind === "approve" ? "进入下一节点" : "退回提交人"}`,
    submitHint:
      kind === "approve"
        ? "通过后单据进入下一节点；本动作需你逐单确认，不会批量自动通过。"
        : "驳回后提交人需补充材料；驳回理由会随回执发送。",
    largeAmount,
    script: kind === "reject" ? "金额与附件不一致，请补充对账单/发票后再提交。" : "",
    fields: [
      { label: "单号", value: item.id },
      { label: "事项", value: item.title },
      { label: "提交人", value: item.submitter },
      { label: "金额", value: `${toWan(item.amount)} 万` },
      { label: "当前节点", value: item.node },
      { label: "风险级", value: approvalRiskLabel(kind, largeAmount, limit) }
    ]
  };
}

/* 生成事线处置回执，并按幂等键写回本地状态 */
function buildApprovalReceipt(payload) {
  const proposal = buildApprovalProposal(payload.kind, payload.approvalId);
  if (!proposal) return null;

  // 通过/驳回互斥；催办按单天幂等
  const existing =
    payload.kind === "remind" ? remindReceiptFor(payload.approvalId) : decisionFor(payload.approvalId);
  if (existing) return existing;

  const item = DB.approvals.find((row) => row.id === payload.approvalId);
  const meta = APPROVAL_ACTION_META[payload.kind];
  const map = readApprovalMap();
  const sameKind = Object.values(map).filter((row) => row.kind === payload.kind).length + 1;
  const receipt = {
    kind: payload.kind,
    approvalId: payload.approvalId,
    actionId: meta.actionId,
    actionName: meta.actionName,
    itemTitle: proposal.itemTitle,
    receiptId: `${meta.prefix}-${DB.meta.date.replace(/-/g, "")}-${String(sameKind).padStart(3, "0")}`,
    sentAt: nowTime(),
    createdAt: Date.now(),
    status: meta.doneStatus,
    nextFollowUp: meta.nextFollowUp,
    channel: payload.channel || proposal.channel || "",
    script: payload.script || "",
    message:
      payload.kind === "approve"
        ? `审批已通过，${item.id}（${item.title}）进入下一节点。`
        : payload.kind === "reject"
        ? `审批已驳回，已通知 ${item.submitter} 补充材料。`
        : `催办已通过${payload.channel || proposal.channel}发送，当前节点：${item.node}。`
  };

  map[approvalKey(payload.kind, payload.approvalId)] = receipt;
  writeApprovalMap(map);
  return receipt;
}

/* ---------------- 数据概览：五条主线同源聚合 ---------------- */

// 以数据日为终点偏移日期，返回 YYYY-MM-DD
function shiftDate(dateStr, offset) {
  const [year, month, day] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + offset));
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-${String(
    date.getUTCDate()
  ).padStart(2, "0")}`;
}

// 计算两个日期之间的自然日差
function dayDiff(start, end) {
  const [y1, m1, d1] = start.split("-").map(Number);
  const [y2, m2, d2] = end.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

// 概览页时间窗口：近 7 天 / 近 30 天 / 本季，统一以数据日为终点
function overviewRange(key) {
  const end = DB.meta.date;
  let start = end;
  let days = 1;

  if (key === "7d" || key === "30d") {
    days = key === "7d" ? 7 : 30;
    start = shiftDate(end, -(days - 1));
  } else {
    // 本季从季度首月 1 日开始，终点仍是数据日
    const month = Number(end.slice(5, 7));
    const quarterStartMonth = Math.floor((month - 1) / 3) * 3 + 1;
    start = `${end.slice(0, 4)}-${String(quarterStartMonth).padStart(2, "0")}-01`;
    days = dayDiff(start, end) + 1;
  }

  const label = key === "7d" ? "近 7 天" : key === "30d" ? "近 30 天" : "本季";
  return { key: key === "7d" || key === "30d" ? key : "q", label, start, end, days };
}

// 日期字段可能带时间，统一截取到日
function datePart(value) {
  return String(value || "").slice(0, 10);
}

// 严格落在窗口内（含首尾）
function inRangeDate(value, range) {
  const date = datePart(value);
  return date >= range.start && date <= range.end;
}

// 只约束起点，用于交期在当前或未来的在制 / 待办记录
function sinceStart(value, range) {
  return datePart(value) >= range.start;
}

// 出入库按窗口分桶：7 天按日、30 天按 5 天、本季按 15 天
function movementBuckets(range) {
  const size = range.key === "7d" ? 1 : range.key === "30d" ? 5 : 15;
  const buckets = [];
  for (let index = 0; index < range.days; index += size) {
    const start = shiftDate(range.start, index);
    const end = shiftDate(range.start, Math.min(index + size - 1, range.days - 1));
    buckets.push({ id: start, label: start.slice(5), start, end });
  }
  return buckets;
}

// 汇总概览页所有区块，数据全部来自现有样例与本地回执
function buildOverview(rangeKey) {
  const range = overviewRange(rangeKey);
  const config = readConfig();
  const snapshot = inventorySnapshot();
  const allMovements = inventoryMovements();
  const movements = allMovements.filter((row) => inRangeDate(row.date, range));
  const costByCode = {};
  DB.warehouse.materials.forEach((material) => {
    costByCode[material.code] = material.cost;
  });

  /* 钱线：窗口内最近有跟进的客户，账期与回款口径和钱线页一致 */
  const moneyCustomers = DB.customers
    .filter((row) => sinceStart(row.lastFollowUp, range))
    .map((row) => ({ ...row }));
  const moneyReceivable = moneyCustomers.reduce((sum, row) => sum + row.receivable, 0);
  const moneyOverdue = moneyCustomers.reduce((sum, row) => sum + row.overdue, 0);
  const termMap = {};
  moneyCustomers.forEach((row) => {
    if (!termMap[row.terms]) {
      termMap[row.terms] = { id: row.terms, label: row.terms, value: 0, count: 0 };
    }
    termMap[row.terms].value += row.receivable;
    termMap[row.terms].count += 1;
  });
  const terms = Object.values(termMap).sort((left, right) => right.value - left.value);
  const receivableAll = DB.customers.reduce((sum, row) => sum + row.receivable, 0);
  const overdueAll = DB.customers.reduce((sum, row) => sum + row.overdue, 0);

  /* 货线：在制工单、外协阶段与未处置缺料 */
  const remaining = remainingGoods();
  const goodsOrders = DB.production.orders
    .filter((row) => sinceStart(row.plan, range))
    .map((row) => ({ ...row }));
  const outsourcing = outsourcingPending()
    .orders.map((row) => ({ ...row.order, stage: row.stage }))
    .filter((row) => sinceStart(row.due, range));
  const stages = OUTSOURCE_STAGES.map((stage) => {
    const rows = outsourcing.filter((row) => row.stage === stage);
    return {
      id: stage,
      label: stage,
      value: rows.length,
      amount: rows.reduce((sum, row) => sum + row.amount, 0)
    };
  });

  /* 质量：按工序汇总报工数量与良率，样本来自生产工单 */
  const samples = [];
  goodsOrders.forEach((order) => {
    order.steps.forEach((step) => {
      if (step.yieldRate == null) return;
      const qty = Number(step.done) || Number(step.qty) || 0;
      if (!qty) return;
      const good = Math.round((qty * step.yieldRate) / 100);
      samples.push({
        orderId: order.id,
        customer: order.customer,
        product: order.product,
        step: step.name,
        qty,
        good,
        bad: qty - good,
        yieldRate: step.yieldRate,
        owner: step.owner
      });
    });
  });
  const qualityMap = {};
  samples.forEach((row) => {
    if (!qualityMap[row.step]) {
      qualityMap[row.step] = { id: row.step, label: row.step, qty: 0, good: 0, bad: 0, count: 0 };
    }
    const target = qualityMap[row.step];
    target.qty += row.qty;
    target.good += row.good;
    target.bad += row.bad;
    target.count += 1;
  });
  const qualityByStep = Object.values(qualityMap)
    .map((row) => ({
      ...row,
      yieldRate: row.qty ? Math.round((row.good / row.qty) * 1000) / 10 : 0,
      badRate: row.qty ? Math.round((row.bad / row.qty) * 1000) / 10 : 0
    }))
    .sort((left, right) => right.qty - left.qty);
  const qualityQty = samples.reduce((sum, row) => sum + row.qty, 0);
  const qualityGood = samples.reduce((sum, row) => sum + row.good, 0);
  const qualityBad = qualityQty - qualityGood;

  /* 事线：待办账龄与类型，处置量按回执时间落在窗口内统计 */
  const approvalMap = readApprovalMap();
  const affairsItems = DB.approvals
    .map((item) => {
      const decision = decisionFor(item.id);
      const remind = remindReceiptFor(item.id);
      return {
        ...item,
        waitingDays: waitingDays(item.waiting),
        decided: Boolean(decision),
        decision,
        reminded: Boolean(remind),
        remindReceipt: remind
      };
    })
    .filter((item) => !item.decided);
  const affairsByTypeMap = {};
  affairsItems.forEach((row) => {
    if (!affairsByTypeMap[row.type]) {
      affairsByTypeMap[row.type] = { id: row.type, label: row.type, value: 0, amount: 0 };
    }
    affairsByTypeMap[row.type].value += 1;
    affairsByTypeMap[row.type].amount += row.amount;
  });
  const ageDefs = [
    { id: "lt1", label: "<1 天", match: (days) => days < 1 },
    { id: "1to2", label: "1-2 天", match: (days) => days >= 1 && days < 2 },
    { id: "gte2", label: "≥2 天", match: (days) => days >= 2 }
  ];
  const affairsByAge = ageDefs.map((def) => ({
    id: def.id,
    label: def.label,
    value: affairsItems.filter((row) => def.match(row.waitingDays)).length
  }));
  const rangeStartTs = new Date(`${range.start}T00:00:00`).getTime();
  const rangeReceipts = Object.values(approvalMap).filter(
    (row) => (row.createdAt || 0) >= rangeStartTs
  );
  const approvesInRange = rangeReceipts.filter((row) => row.kind === "approve").length;
  const remindsInRange = rangeReceipts.filter((row) => row.kind === "remind").length;

  /* 库存：库值取当前快照，周转与盘点按窗口过滤 */
  const stocktakes = stocktakeState().filter((row) => inRangeDate(row.date, range));
  const buckets = movementBuckets(range).map((bucket) => {
    const rows = movements.filter((row) => inRangeDate(row.date, bucket));
    const inValue = rows
      .filter((row) => row.direction === "in")
      .reduce((sum, row) => sum + (Number(row.qty) || 0) * (costByCode[row.material] || 0), 0);
    const outValue = rows
      .filter((row) => row.direction === "out")
      .reduce((sum, row) => sum + (Number(row.qty) || 0) * (costByCode[row.material] || 0), 0);
    return {
      ...bucket,
      inValue: Math.round(inValue),
      outValue: Math.round(outValue),
      count: rows.length
    };
  });
  const outValue = buckets.reduce((sum, row) => sum + row.outValue, 0);
  const inValue = buckets.reduce((sum, row) => sum + row.inValue, 0);
  const turnoverTimes = snapshot.value
    ? Math.round((outValue / snapshot.value) * 100) / 100
    : 0;
  const turnoverDays = turnoverTimes ? Math.round(range.days / turnoverTimes) : 0;
  const diffQty = stocktakes.reduce((sum, row) => sum + (Number(row.diff) || 0), 0);
  const diffValue = stocktakes.reduce(
    (sum, row) => sum + Math.abs(Number(row.diff) || 0) * (costByCode[row.material] || 0),
    0
  );

  return {
    range,
    money: {
      customers: moneyCustomers,
      terms,
      collected: DB.summary.weekCollected,
      receivable: moneyReceivable,
      overdue: moneyOverdue,
      receivableAll,
      overdueAll,
      countAll: DB.customers.length
    },
    goods: {
      orders: goodsOrders,
      outsourcing,
      stages,
      shortages: remaining.shortages,
      delayed: remaining.delayedOrders,
      dispatchPending: remaining.dispatchPending
    },
    quality: {
      samples,
      byStep: qualityByStep,
      qty: qualityQty,
      good: qualityGood,
      bad: qualityBad,
      yieldRate: qualityQty ? Math.round((qualityGood / qualityQty) * 1000) / 10 : 0,
      yieldAlert: config.production.yieldAlert
    },
    affairs: {
      items: affairsItems,
      byType: Object.values(affairsByTypeMap),
      byAge: affairsByAge,
      processed: rangeReceipts.length,
      approves: approvesInRange,
      reminds: remindsInRange,
      approvedToday: DB.approvalsSummary.approvedToday + approvesInRange
    },
    inventory: {
      materials: snapshot.materials,
      batches: snapshot.batches,
      movements,
      buckets,
      stocktakes,
      value: snapshot.value,
      inValue,
      outValue,
      turnoverTimes,
      turnoverDays,
      diffQty,
      diffValue,
      reconcile: reconcileState()
    }
  };
}

const API = {
  /* TODO: GET /api/config -> Config */
  async fetchConfig() {
    await delay(160);
    return ok(readConfig());
  },

  /* TODO: PUT /api/config -> Config */
  async saveConfig(config) {
    await delay(300);
    return ok(writeConfig(config));
  },

  /* TODO: POST /api/config/reset -> Config */
  async resetConfig() {
    await delay(220);
    return ok(resetConfig());
  },

  /* TODO: GET /api/summary -> { receivableTotal, overdueTotal, ... } */
  async fetchSummary() {
    await delay(260);
    const goods = remainingGoods();
    const approvalMap = readApprovalMap();
    const prodPending = productionPending();
    const osPending = outsourcingPending();
    const docPend = docPending();
    const invPend = inventoryPending();
    return ok({
      ...DB.summary,
      // 各条线的指标都按“未处置”实时计算，处置后今日页同步收敛
      materialShortages: goods.shortages.length,
      delayedOrders: goods.delayedOrders.length,
      dispatchPending: goods.dispatchPending.length,
      goodsHandledToday: goods.handledToday,
      pendingApprovals: remainingApprovals().length,
      affairsHandledToday: Object.keys(approvalMap).length,
      chasedToday: chasedCount(),
      remainingChase: Math.max(0, DB.summary.todayChase - chasedCount()),
      stuckProcesses: prodPending.stuck.length,
      productionPending: prodPending.pending,
      productionHandledToday: prodPending.handled,
      outsourcingPending: osPending.pending,
      outsourcingHandledToday: osPending.handled,
      docPending: docPend.pending,
      docHandledToday: docPend.handled,
      inventoryPending: invPend.pending,
      inventoryHandledToday: invPend.handled,
      inventoryValue: invPend.reconcile.stockValue,
      reconcileDiff: invPend.reconcile.diff
    });
  },

  /* TODO: GET /api/overview?range=7d|30d|q -> 同源聚合 */
  async fetchOverview(range = "30d") {
    await delay(360);
    return ok(buildOverview(range));
  },

  /* TODO: GET /api/customers -> Customer[] */
  async fetchCustomers() {
    await delay(420);
    const data = DB.customers.map((customer) => {
      const receipt = sentFor(customer.id);
      return {
        ...customer,
        chasedToday: Boolean(receipt),
        receipt
      };
    });
    return ok(data);
  },

  /* TODO: GET /api/customers/{id} -> { customer, receipt, explanation } */
  async fetchCustomerDetail(customerId) {
    await delay(300);
    const customer = DB.customers.find((item) => item.id === customerId);
    if (!customer) {
      return { code: 404, data: null, message: "客户不存在" };
    }
    const over = Math.max(0, customer.receivable - customer.creditLimit);
    return ok({
      customer,
      receipt: sentFor(customer.id),
      explanation:
        `${customer.name}的账期是${customer.terms}，最近一张应收单到期日为 ${customer.dueDate}，` +
        `当前已逾期 ${customer.overdueDays} 天。` +
        (over > 0 ? `该客户应收已超过信用额度 ${toWan(over)} 万。` : "")
    });
  },

  /* TODO: GET /api/goods/overview -> { shortages, delayedOrders, dispatchPending, inventory, summary, receipts } */
  async fetchGoods() {
    await delay(380);
    const map = readGoodsMap();
    const remaining = remainingGoods();
    const decorate = (kind, item, itemId) => {
      const receipt = map[goodsKey(kind, itemId)] || null;
      return { ...item, handled: Boolean(receipt), receipt };
    };

    return ok({
      shortages: DB.goods.shortages.map((item) => decorate("purchase", item, item.code)),
      delayedOrders: DB.goods.delayedOrders.map((item) => decorate("delivery", item, item.id)),
      dispatchPending: DB.goods.dispatchPending.map((item) => decorate("dispatch", item, item.id)),
      inventory: DB.goods.inventory,
      summary: {
        shortages: remaining.shortages.length,
        delayedOrders: remaining.delayedOrders.length,
        dispatchPending: remaining.dispatchPending.length,
        handledToday: remaining.handledToday
      },
      receipts: Object.values(map).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    });
  },

  /* TODO: GET /api/production -> { orders, exceptions, bottlenecks, labor, summary } */
  async fetchProduction() {
    await delay(340);
    const config = readConfig();
    const pending = productionPending();
    const receipts = allProdReceipts();
    const orders = DB.production.orders.map((order) => ({
      ...order,
      steps: order.steps.map((step) => ({
        ...step,
        expedited: Boolean(prodReceiptFor("expediteWork", order.id, step.name)),
        reported: Boolean(prodReceiptFor("reportWork", order.id, step.name)),
        lowYield: step.yieldRate != null && step.yieldRate < config.production.yieldAlert
      }))
    }));

    // 本次新增的报工回执并入报工记录，页面按时间倒序展示
    const newReports = receipts
      .filter((row) => row.kind === "reportWork" && row.extra)
      .map((row) => ({
        id: row.receiptId,
        orderId: row.extra.orderId,
        step: row.extra.step,
        qty: row.extra.qty,
        good: row.extra.good,
        bad: row.extra.bad,
        hours: row.extra.hours,
        person: row.extra.person,
        time: row.sentAt
      }));

    const lowYieldCount = orders.reduce(
      (total, order) => total + order.steps.filter((step) => step.lowYield).length,
      0
    );

    return ok({
      orders,
      exceptions: DB.production.exceptions.map((item) => {
        const receipt = prodReceiptFor("handleException", item.id);
        return { ...item, handled: Boolean(receipt), receipt };
      }),
      bottlenecks: DB.production.bottlenecks,
      labor: DB.production.labor,
      reports: [...newReports, ...DB.production.reports],
      yieldAlert: config.production.yieldAlert,
      summary: {
        pending: pending.pending,
        stuckCount: pending.stuck.length,
        exceptionCount: pending.exceptions.length,
        handledToday: pending.handled,
        lowYieldCount,
        reportedHours:
          DB.production.labor.reportedHours +
          newReports.reduce((total, row) => total + (Number(row.hours) || 0), 0)
      },
      receipts
    });
  },

  /* TODO: GET /api/outsourcing -> { orders, staff, summary } */
  async fetchOutsourcing() {
    await delay(320);
    const pending = outsourcingPending();
    const receipts = allProdReceipts().filter((row) =>
      ["issueMaterial", "acceptReturn", "settleOutsource", "adjustStaff"].includes(row.kind)
    );
    return ok({
      orders: pending.orders.map((row) => ({
        ...row.order,
        stage: row.stage,
        stageIndex: OUTSOURCE_STAGES.indexOf(row.stage),
        action: row.action,
        pendingAction: row.pending,
        receipt: row.action ? prodReceiptFor(row.action, row.order.id) : null,
        badRate: outsourceBadRate(row.order),
        verdict: row.order.returnedQty ? outsourceVerdict(row.order) : "",
        sortStage: OUTSOURCE_STAGES.indexOf(row.stage)
      })),
      staff: DB.outsourcing.staff.map((person) => {
        const receipt = prodReceiptFor("adjustStaff", person.id);
        return { ...person, adjusted: Boolean(receipt), receipt };
      }),
      summary: {
        pending: pending.pending,
        pendingOrders: pending.pendingOrders.length,
        staffOff: pending.staff.length,
        handledToday: pending.handled
      },
      receipts
    });
  },

  /* TODO: POST /api/production/proposal -> Proposal */
  async createProdProposal(kind, itemId, step = "") {
    await delay(260);
    if (!canPerform(kind)) return permissionDenied(kind);
    return buildProdProposal(kind, itemId, step);
  },

  /* TODO: POST /api/production/action -> Receipt */
  async sendProdAction(payload) {
    await delay(420);
    if (!canPerform(payload.kind)) return permissionDenied(payload.kind);
    const receipt = buildProdReceipt(payload);
    if (!receipt) {
      return { code: 404, data: null, message: "对象不存在或已完成处置" };
    }
    return ok(receipt);
  },

  /* TODO: GET /api/production/receipt -> Receipt */
  async fetchProdReceipt(kind, itemId, step = "") {
    await delay(200);
    const receipt = prodReceiptFor(kind, itemId, step);
    if (!receipt) return { code: 404, data: null, message: "暂无回执" };
    return ok(receipt);
  },

  /* TODO: GET /api/drawings -> { drawings, records, trace, summary } */
  async fetchDrawings() {
    await delay(340);
    const pending = docPending();
    const receipts = allDocReceipts();

    // 新回执转成发放 / 回收记录，与静态记录合并
    const newRecords = receipts
      .sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
      .map((row) => ({
        date: `${DB.meta.date} ${row.sentAt}`,
        type: row.kind === "issueDrawing" ? "发放" : "回收",
        drawingId: row.extra.drawingId,
        version: row.extra.version,
        target: row.extra.target,
        copies: row.extra.copies,
        operator: "崔",
        receiptId: row.receiptId
      }));

    return ok({
      drawings: pending.drawings,
      records: [...newRecords, ...DB.engineering.records],
      summary: {
        total: pending.drawings.length,
        issuePending: pending.issue.length,
        reclaimPending: pending.reclaim.length,
        linked: pending.drawings.filter((row) => row.relation).length,
        handledToday: pending.handled
      },
      receipts
    });
  },

  /* TODO: GET /api/trace?node=&direction= -> 追溯链路 */
  async fetchTrace(nodeId, direction) {
    await delay(240);
    const path = tracePath(nodeId, direction);
    if (!path) {
      return { code: 404, data: null, message: "没有找到这个批次或单据" };
    }
    return ok(path);
  },

  /* TODO: GET /api/warehouse -> { materials, batches, movements, stocktakes, reconcile, summary } */
  async fetchInventory() {
    await delay(360);
    const snapshot = inventorySnapshot();
    const movements = inventoryMovements();
    const stocktakes = stocktakeState();
    const reconcile = reconcileState();
    const pending = inventoryPending();

    return ok({
      materials: snapshot.materials,
      batches: snapshot.batches,
      movements,
      stocktakes,
      reconcile,
      summary: {
        sku: snapshot.materials.length,
        batchCount: snapshot.batches.length,
        value: snapshot.value,
        below: snapshot.materials.filter((row) => row.below).length,
        stocktakePending: pending.stocktakes.length,
        reconcilePending: reconcile.confirmed ? 0 : 1,
        pending: pending.pending,
        handledToday: pending.handled,
        diff: reconcile.diff
      },
      receipts: allInvReceipts()
    });
  },

  /* TODO: POST /api/drawings/proposal -> Proposal */
  async createDocProposal(kind, itemId) {
    await delay(260);
    if (!canPerform(kind)) return permissionDenied(kind);
    return buildDocProposal(kind, itemId);
  },

  /* TODO: POST /api/drawings/action -> Receipt */
  async sendDocAction(payload) {
    await delay(420);
    if (!canPerform(payload.kind)) return permissionDenied(payload.kind);
    const receipt = buildDocReceipt(payload);
    if (!receipt) {
      return { code: 404, data: null, message: "对象不存在或已完成处置" };
    }
    return ok(receipt);
  },

  /* TODO: GET /api/drawings/receipt -> Receipt */
  async fetchDocReceipt(kind, itemId) {
    await delay(200);
    const receipt = docReceiptFor(kind, itemId);
    if (!receipt) return { code: 404, data: null, message: "暂无回执" };
    return ok(receipt);
  },

  /* TODO: POST /api/warehouse/proposal -> Proposal */
  async createInvProposal(kind, itemId) {
    await delay(260);
    if (!canPerform(kind)) return permissionDenied(kind);
    return buildInvProposal(kind, itemId);
  },

  /* TODO: POST /api/warehouse/action -> Receipt */
  async sendInvAction(payload) {
    await delay(420);
    if (!canPerform(payload.kind)) return permissionDenied(payload.kind);
    const receipt = buildInvReceipt(payload);
    if (!receipt) {
      return { code: 404, data: null, message: "对象不存在或已完成处置" };
    }
    return ok(receipt);
  },

  /* TODO: GET /api/warehouse/receipt -> Receipt */
  async fetchInvReceipt(kind, itemId) {
    await delay(200);
    const receipt = invReceiptFor(kind, itemId);
    if (!receipt) return { code: 404, data: null, message: "暂无回执" };
    return ok(receipt);
  },

  /* TODO: GET /api/approvals -> { items, summary } */
  async fetchApprovals() {
    await delay(360);
    const map = readApprovalMap();
    const items = DB.approvals.map((item) => {
      const decision = decisionFor(item.id);
      const remind = remindReceiptFor(item.id);
      return {
        ...item,
        decided: Boolean(decision),
        decision,
        reminded: Boolean(remind),
        remindReceipt: remind
      };
    });
    const remaining = remainingApprovals();
    const approves = Object.values(map).filter((row) => row.kind === "approve").length;
    return ok({
      items,
      summary: {
        pending: remaining.length,
        overTwoDays: remaining.filter((item) => waitingDays(item.waiting) >= 2).length,
        approvedToday: DB.approvalsSummary.approvedToday + approves,
        remindedToday: Object.values(map).filter((row) => row.kind === "remind").length
      },
      receipts: Object.values(map).sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0))
    });
  },

  /* TODO: GET /api/activity -> Activity[] */
  async fetchActivity() {
    await delay(220);
    // 本地回执（催款 / 货线处置）优先展示，再接样例静态动态
    const goodsList = Object.values(readGoodsMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.actionName} · ${row.itemTitle}`,
      desc: `${row.receiptId} · ${row.status}`,
      tone: row.kind === "purchase" ? "clay" : "blue",
      createdAt: row.createdAt || 0
    }));
    const dunningList = Object.values(readSentMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.customerName}催款已发送`,
      desc: `${row.channel} · ${row.status}`,
      tone: "blue",
      createdAt: row.createdAt || 0
    }));
    const affairsList = Object.values(readApprovalMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.actionName} · ${row.itemTitle}`,
      desc: `${row.receiptId} · ${row.status}`,
      tone: row.kind === "approve" ? "blue" : row.kind === "reject" ? "rose" : "amber",
      createdAt: row.createdAt || 0
    }));
    // 生产 / 委外回执同样进入最新动态，处置后立刻可见
    const prodList = Object.values(readProdMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.actionName} · ${row.itemTitle}`,
      desc: `${row.receiptId} · ${row.status}`,
      tone:
        row.kind === "reportWork" || row.kind === "issueMaterial"
          ? "blue"
          : row.kind === "settleOutsource"
          ? "amber"
          : "clay",
      createdAt: row.createdAt || 0
    }));
    // 图纸发放 / 回收与库存盘点、调账回执同样进入最新动态
    const docList = Object.values(readDocMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.actionName} · ${row.itemTitle}`,
      desc: `${row.receiptId} · ${row.status}`,
      tone: row.kind === "issueDrawing" ? "blue" : "clay",
      createdAt: row.createdAt || 0
    }));
    const invList = Object.values(readInvMap()).map((row) => ({
      time: row.sentAt,
      title: `${row.actionName} · ${row.itemTitle}`,
      desc: `${row.receiptId} · ${row.status}`,
      tone: row.kind === "adjustStock" ? "rose" : row.kind === "reconcileStock" ? "amber" : "blue",
      createdAt: row.createdAt || 0
    }));
    const local = [...goodsList, ...dunningList, ...affairsList, ...prodList, ...docList, ...invList].sort(
      (a, b) => b.createdAt - a.createdAt
    );
    return ok([...local, ...DB.activity].slice(0, 8));
  },

  /* TODO: POST /api/actions/dunning/proposal -> ActionProposal */
  async createDunningProposal(customerId) {
    await delay(340);
    if (!canPerform("dunning")) return permissionDenied("dunning");
    const customer = DB.customers.find((item) => item.id === customerId);
    if (!customer) {
      return { code: 404, data: null, message: "客户不存在" };
    }
    return ok(makeProposal(customer));
  },

  /* TODO: POST /api/actions/dunning/send -> Receipt */
  async sendDunning(payload) {
    await delay(900);
    if (!canPerform("dunning")) return permissionDenied("dunning");
    const customer = DB.customers.find((item) => item.id === payload.customerId);
    if (!customer) {
      return { code: 404, data: null, message: "客户不存在" };
    }

    const map = readSentMap();
    const receipt = {
      receiptId: `DUN-${DB.meta.date.replace(/-/g, "")}-${String(
        Object.keys(map).length + 1
      ).padStart(3, "0")}`,
      customerId: customer.id,
      customerName: customer.name,
      sentAt: nowTime(),
      createdAt: Date.now(),
      channel: payload.channel || "企业微信",
      status: "待读",
      nextFollowUp: "明天 10:00",
      script: payload.script
    };

    map[customer.id] = receipt;
    writeSentMap(map);

    // 同步内存中的样例数据，保证页面切换后一致
    customer.lastFollowUp = DB.meta.date;
    customer.channel = receipt.channel;

    return ok(receipt);
  },

  /* TODO: POST /api/actions/goods/proposal -> ActionProposal */
  async createGoodsProposal(kind, itemId) {
    await delay(320);
    if (!canPerform(kind)) return permissionDenied(kind);
    const proposal = buildGoodsProposal(kind, itemId);
    if (!proposal) {
      return { code: 404, data: null, message: "货线事项不存在" };
    }
    return ok(proposal);
  },

  /* TODO: POST /api/actions/goods/execute -> Receipt */
  async sendGoodsAction(payload) {
    await delay(820);
    if (!canPerform(payload.kind)) return permissionDenied(payload.kind);
    const receipt = buildGoodsReceipt(payload);
    if (!receipt) {
      return { code: 404, data: null, message: "货线事项不存在" };
    }
    return ok(receipt);
  },

  /* TODO: GET /api/actions/goods/receipt?kind=&itemId= -> Receipt */
  async fetchGoodsReceipt(kind, itemId) {
    await delay(200);
    const receipt = goodsReceiptFor(kind, itemId);
    if (!receipt) {
      return { code: 404, data: null, message: "该事项今天还没有回执" };
    }
    return ok(receipt);
  },

  /* TODO: POST /api/actions/approvals/proposal -> ActionProposal */
  async createApprovalProposal(kind, approvalId) {
    await delay(320);
    if (!canPerform(kind)) return permissionDenied(kind);
    if (kind === "approve") {
      const denied = approvalLimitDenied(approvalId);
      if (denied) return denied;
    }
    const proposal = buildApprovalProposal(kind, approvalId);
    if (!proposal) {
      return { code: 404, data: null, message: "审批单不存在" };
    }
    return ok(proposal);
  },

  /* TODO: POST /api/actions/approvals/execute -> Receipt */
  async sendApprovalAction(payload) {
    await delay(780);
    if (!canPerform(payload.kind)) return permissionDenied(payload.kind);
    if (payload.kind === "approve") {
      const denied = approvalLimitDenied(payload.approvalId);
      if (denied) return denied;
    }
    const receipt = buildApprovalReceipt(payload);
    if (!receipt) {
      return { code: 404, data: null, message: "审批单不存在" };
    }
    return ok(receipt);
  },

  /* TODO: GET /api/actions/approvals/receipt?kind=&approvalId= -> Receipt */
  async fetchApprovalReceipt(kind, approvalId) {
    await delay(200);
    const receipt = approvalReceiptFor(kind, approvalId);
    if (!receipt) {
      return { code: 404, data: null, message: "该审批单今天还没有回执" };
    }
    return ok(receipt);
  },

  /* 对话式问答：关键词匹配的 canned reply，不对接真实模型 */
  async askAssistant(question, context = {}) {
    await delay(720);
    return ok(buildAnswer(question, context));
  }
};

/* ---------------- 对话回答构造 ---------------- */

function findCustomer(text, context) {
  const direct = DB.customers.find(
    (item) =>
      text.includes(item.name) ||
      text.includes(item.short) ||
      text.includes(item.id)
  );
  if (direct) return direct;
  if (context && context.customerId) {
    return DB.customers.find((item) => item.id === context.customerId) || null;
  }
  return null;
}

function customerAnswer(customer) {
  const sent = sentFor(customer.id);
  const over = Math.max(0, customer.receivable - customer.creditLimit);
  const actions = [];
  if (customer.overdue > 0) {
    actions.push({
      label: sent ? "再催一次" : "帮我催一下",
      kind: "proposal",
      customerId: customer.id
    });
  }
  actions.push({
    label: "看客户详情",
    kind: "detail",
    customerId: customer.id
  });

  return {
    kind: "money",
    customerId: customer.id,
    conclusion: `${customer.name}当前应收 ${toWan(customer.receivable)} 万，其中逾期 ${toWan(
      customer.overdue
    )} 万，已逾期 ${customer.overdueDays} 天。`,
    metrics: [
      { label: "应收余额", value: `${toWan(customer.receivable)} 万` },
      { label: "逾期金额", value: `${toWan(customer.overdue)} 万` },
      { label: "逾期天数", value: `${customer.overdueDays} 天` }
    ],
    basis: `应收单、账期规则：${customer.terms}；数据截至今天 ${DB.meta.dataTime}。`,
    risk: over > 0 ? `该客户已超信用额度 ${toWan(over)} 万，建议优先跟进。` : "",
    riskTone: "rose",
    details:
      `口径：含税、未收款、不含未开票；逾期天数按自然日计算。` +
      (sent ? `今天 ${sent.sentAt} 已发送过一次催款，当前状态：${sent.status}。` : ""),
    actions
  };
}

function receiptAnswer(customer) {
  const sent = sentFor(customer.id);
  if (!sent) {
    return {
      kind: "receipt",
      customerId: customer.id,
      conclusion: `今天还没有给${customer.name}发送过催款消息。要不要先生成一条提案？`,
      metrics: [
        { label: "发送", value: "0 次" },
        { label: "已读", value: "0" },
        { label: "回复", value: "0 条" }
      ],
      basis: `消息回执；数据截至刚刚。`,
      risk: `该客户已逾期 ${customer.overdueDays} 天，建议今天跟进。`,
      riskTone: "amber",
      details: "发送前会展示话术、渠道和影响面，由你确认后才执行。",
      actions: [
        { label: "生成催款提案", kind: "proposal", customerId: customer.id },
        { label: "看客户详情", kind: "detail", customerId: customer.id }
      ]
    };
  }

  return {
    kind: "receipt",
    customerId: customer.id,
    conclusion: `${customer.name}的催款消息今天 ${sent.sentAt} 已发送，当前状态为${sent.status}，暂无回复。`,
    metrics: [
      { label: "发送", value: "1 次" },
      { label: "已读", value: sent.status === "已读" ? "1" : "0" },
      { label: "回复", value: "0 条" }
    ],
    basis: `消息回执；数据截至刚刚。`,
    risk: `已逾期 ${customer.overdueDays} 天，建议明天 10:00 再跟进一次。`,
    riskTone: "amber",
    details: `渠道：${sent.channel}；回执号：${sent.receiptId}；幂等键：${customer.id} · ${DB.meta.date} · AR_DUNNING_SEND。`,
    actions: [
      {
        label: "明天再催",
        kind: "ask",
        query: `明天再催一下${customer.name}`
      },
      {
        label: "看客户详情",
        kind: "detail",
        customerId: customer.id
      }
    ]
  };
}

function moneyOverviewAnswer() {
  const top = [...DB.customers]
    .filter((item) => item.overdue > 0)
    .sort((a, b) => b.overdue - a.overdue)
    .slice(0, 3);

  return {
    kind: "money",
    conclusion: `今天有 ${DB.summary.todayChase} 家客户需要催款，逾期合计 ${toWan(
      DB.summary.overdueTotal
    )} 万；其中${top
      .map((item) => `${item.name} ${toWan(item.overdue)} 万`)
      .join("、")}。`,
    metrics: [
      { label: "今日应催", value: `${DB.summary.todayChase} 家` },
      { label: "逾期金额", value: `${toWan(DB.summary.overdueTotal)} 万` },
      { label: "已超额度", value: `${DB.summary.creditOverCustomers} 家` }
    ],
    basis: `应收单、账期规则；数据截至今天 ${DB.meta.dataTime}。`,
    risk: `北方重工逾期 21 天，且已超信用额度，建议优先处理。`,
    riskTone: "rose",
    details:
      "口径：含税、未收款、不含未开票；逾期按自然日计算。仅展示你有权限查看的客户。",
    actions: [
      { label: "看今日应催", kind: "link", href: "money.html" },
      { label: "先催华东", kind: "proposal", customerId: "C-1023" },
      { label: "问货线", kind: "ask", query: "库存还够吗" }
    ]
  };
}

function goodsOverviewAnswer() {
  const remaining = remainingGoods();
  const shortage = remaining.shortages[0];
  const delayed = remaining.delayedOrders[0];
  const allDone =
    !shortage && !delayed && remaining.dispatchPending.length === 0 && remaining.handledToday > 0;

  // 全部处置完时收敛结论，避免继续提示已不存在的待办
  const parts = [];
  if (shortage) {
    parts.push(
      `${shortage.name}可用 ${shortage.available} ${shortage.unit}，低于安全库存 ${shortage.safety} ${shortage.unit}`
    );
  }
  if (delayed) parts.push(`${delayed.id} 等 ${remaining.delayedOrders.length} 个工单延期`);
  if (remaining.dispatchPending.length) {
    parts.push(`${remaining.dispatchPending.length} 项待派工`);
  }

  const actions = [{ label: "看货线", kind: "link", href: "goods.html" }];
  if (shortage) {
    actions.push({
      label: "创建采购草稿",
      kind: "goodsAction",
      goodsKind: "purchase",
      itemId: shortage.code
    });
  }
  if (delayed) {
    actions.push({
      label: "发送交期说明",
      kind: "goodsAction",
      goodsKind: "delivery",
      itemId: delayed.id
    });
  }
  if (remaining.dispatchPending.length) {
    actions.push({
      label: "确认派工",
      kind: "goodsAction",
      goodsKind: "dispatch",
      itemId: remaining.dispatchPending[0].id
    });
  }
  if (!shortage && !delayed) {
    actions.push({ label: "问库存", kind: "ask", query: "不锈钢板还够吗" });
  }

  return {
    kind: "goods",
    conclusion: allDone
      ? `今天 ${remaining.handledToday} 项货线事项都已处置，采购草稿、交期说明和派工回执都已记录。`
      : parts.join("；") + "。",
    metrics: [
      { label: "缺料", value: `${remaining.shortages.length} 项` },
      { label: "延期工单", value: `${remaining.delayedOrders.length} 个` },
      { label: "待派工", value: `${remaining.dispatchPending.length} 项` }
    ],
    basis: `库存表、工单、外派单；数据截至今天 ${DB.meta.dataTime}。`,
    risk: delayed
      ? `${delayed.id}（${delayed.customer}）因${delayed.reason}已延期 ${delayed.delayDays} 天。`
      : "",
    riskTone: "amber",
    details:
      "能办：生成采购申请草稿（L1）、发送交期说明（L2）、确认派工（L2）；都会先出提案，由你确认后执行并记录回执。",
    actions
  };
}

function goodsOrderAnswer(order) {
  const receipt = goodsReceiptFor("delivery", order.id);
  const actions = [
    receipt
      ? {
          label: "看回执",
          kind: "goodsReceipt",
          goodsKind: "delivery",
          itemId: order.id
        }
      : {
          label: "发送交期说明",
          kind: "goodsAction",
          goodsKind: "delivery",
          itemId: order.id
        },
    { label: "看货线", kind: "link", href: "goods.html" },
    { label: "问缺料", kind: "ask", query: "不锈钢板还够吗" }
  ];

  return {
    kind: "goods",
    conclusion: `${order.id}（${order.customer} · ${order.product}）计划 ${order.plan} 交付，已延期 ${order.delayDays} 天，卡在${order.reason}。`,
    metrics: [
      { label: "工单", value: order.id },
      { label: "延期", value: `${order.delayDays} 天` },
      { label: "原因", value: order.reason }
    ],
    basis: `工单、工序报工；数据截至今天 ${DB.meta.dataTime}。`,
    risk: receipt
      ? `新交期 ${order.promised}，今天 ${receipt.sentAt} 已发送交期说明。`
      : `建议今天给客户一个明确交期，避免二次催办。`,
    riskTone: "amber",
    details: receipt
      ? `回执号 ${receipt.receiptId}，状态：${receipt.status}；下一步 ${receipt.nextFollowUp}。`
      : "发送前会展示新交期、话术和渠道，由你确认后才执行。",
    actions
  };
}

function goodsMaterialAnswer(material) {
  const receipt = goodsReceiptFor("purchase", material.code);
  const actions = [
    receipt
      ? {
          label: "看回执",
          kind: "goodsReceipt",
          goodsKind: "purchase",
          itemId: material.code
        }
      : {
          label: "创建采购草稿",
          kind: "goodsAction",
          goodsKind: "purchase",
          itemId: material.code
        },
    { label: "看货线", kind: "link", href: "goods.html" },
    { label: "问延期工单", kind: "ask", query: "WO-2401 为什么延期" }
  ];

  return {
    kind: "goods",
    conclusion: `${material.name}（${material.code}）可用 ${material.available} ${material.unit}，安全库存 ${material.safety} ${material.unit}，缺口 ${material.gap} ${material.unit}。`,
    metrics: [
      { label: "可用", value: `${material.available} ${material.unit}` },
      { label: "安全库存", value: `${material.safety} ${material.unit}` },
      { label: "缺口", value: `${material.gap} ${material.unit}` }
    ],
    basis: `库存表；数据截至今天 ${DB.meta.dataTime}。`,
    risk: receipt
      ? `影响工单：${material.affected.join("、")}；采购草稿已生成，待提交审批。`
      : `影响工单：${material.affected.join("、")}；建议尽快补货。`,
    riskTone: "amber",
    details: receipt
      ? `回执号 ${receipt.receiptId}，状态：${receipt.status}；草稿不会直接下单。`
      : "生成的是采购申请草稿，需你提交后才进入审批。",
    actions
  };
}

function affairsAnswer() {
  const remaining = remainingApprovals();
  const urgent = remaining.find((item) => item.urgent) || remaining[0];
  const handled = Object.keys(readApprovalMap()).length;
  const overTwo = remaining.filter((item) => waitingDays(item.waiting) >= 2).length;

  const actions = [{ label: "看事线", kind: "link", href: "affairs.html" }];
  if (urgent) {
    actions.push({
      label: "审批通过",
      kind: "approvalAction",
      approvalKind: "approve",
      approvalId: urgent.id
    });
    actions.push({
      label: "催办",
      kind: "approvalAction",
      approvalKind: "remind",
      approvalId: urgent.id
    });
  } else {
    actions.push({ label: "问卡点", kind: "ask", query: "审批卡在哪" });
  }

  return {
    kind: "affairs",
    conclusion: urgent
      ? `还有 ${remaining.length} 个审批待你处理，其中 ${urgent.id} ${urgent.title}已卡在${urgent.node} ${urgent.waiting}。`
      : `今天 ${handled} 项审批与催办都已处置，结果和回执都已记录。`,
    metrics: [
      { label: "待审批", value: `${remaining.length} 个` },
      { label: "超 2 天", value: `${overTwo} 个` },
      { label: "今日已处置", value: `${handled} 项` }
    ],
    basis: `OA 审批；数据截至今天 ${DB.meta.dataTime}。`,
    risk: urgent ? `${urgent.id} 金额 ${toWan(urgent.amount)} 万，建议先逐单确认。` : "",
    riskTone: "amber",
    details:
      "能办：审批通过、驳回、催办；每张单都会先出提案，由你在确认弹窗手动拍板，不会批量自动通过。",
    actions
  };
}

function payrollAnswer() {
  return {
    kind: "payroll",
    conclusion: `本月工资应发 18.60 万，计件部分已确认 92%，2 人有扣款待说明。`,
    metrics: [
      { label: "应发", value: "18.60 万" },
      { label: "计件确认", value: "92%" },
      { label: "待说明", value: "2 人" }
    ],
    basis: `工资单、报工记录；数据截至今天 ${DB.meta.dataTime}。`,
    risk: `扣款未说明会影响发放，建议先处理。`,
    riskTone: "amber",
    details: "口径：应发 = 基本 + 计件 + 补贴 − 扣款；计件数据来自报工。",
    actions: [
      { label: "看钱线", kind: "link", href: "money.html" },
      { label: "问扣款明细", kind: "ask", query: "谁有扣款" }
    ]
  };
}

function todayAnswer() {
  const remaining = remainingGoods();
  const remainingChase = Math.max(0, DB.summary.todayChase - chasedCount());
  const approvals = remainingApprovals().length;
  return {
    kind: "today",
    conclusion: `今天还有 ${remainingChase} 家客户需要催款，逾期合计 ${toWan(
      DB.summary.overdueTotal
    )} 万；另有 ${remaining.delayedOrders.length} 个工单延期、${approvals} 个审批待办。`,
    metrics: [
      { label: "今日应催", value: `${remainingChase} 家` },
      { label: "延期工单", value: `${remaining.delayedOrders.length} 个` },
      { label: "待审批", value: `${approvals} 个` }
    ],
    basis: `应收单、工单、OA 审批；数据截至今天 ${DB.meta.dataTime}。`,
    risk: `华东智造、北方重工已超信用额度，建议优先催款。`,
    riskTone: "rose",
    details: "先处理钱线，再看货线和事线；每条线都有一个今日视图，处置后指标会同步收敛。",
    actions: [
      { label: "看今日应催", kind: "link", href: "money.html" },
      { label: "问库存", kind: "ask", query: "库存还够吗" },
      { label: "问审批", kind: "ask", query: "审批卡在哪" }
    ]
  };
}

function defaultAnswer() {
  return {
    kind: "default",
    conclusion:
      "我可以帮你查钱、货、事三条线：查余额和逾期、问库存与工单进度、解释审批卡点。能办的事会先给你一张提案卡。",
    metrics: [
      { label: "钱线", value: "应收 / 应付" },
      { label: "货线", value: "库存 / 工单" },
      { label: "事线", value: "审批 / 建单" }
    ],
    basis: `当前为样例数据，正式版接入 ERP / OA。`,
    risk: "",
    details:
      "你可以直接问：“华东还欠多少？”“库存还够吗？”“审批卡在哪？”“工资怎么算？”",
    actions: [
      { label: "华东还欠多少", kind: "ask", query: "华东还欠多少" },
      { label: "库存还够吗", kind: "ask", query: "库存还够吗" },
      { label: "审批卡在哪", kind: "ask", query: "审批卡在哪" }
    ]
  };
}

/* 生产工序：卡点、报工、良率与瓶颈 */
function productionAnswer() {
  const pending = productionPending();
  const top = pending.stuck[0];
  const low = [];
  DB.production.orders.forEach((order) => {
    order.steps.forEach((step) => {
      if (step.yieldRate != null && step.yieldRate < readConfig().production.yieldAlert) {
        low.push(`${order.id} ${step.name} ${step.yieldRate}%`);
      }
    });
  });

  const actions = [];
  if (top) {
    actions.push({
      label: `催办 ${top.order.id} ${top.step.name}`,
      kind: "prodAction",
      prodKind: "expediteWork",
      itemId: top.order.id,
      step: top.step.name
    });
  }
  actions.push(
    { label: "去生产页", kind: "link", href: "production.html" },
    { label: "外协卡在哪", kind: "ask", query: "外协卡在哪" }
  );

  return {
    kind: "production",
    conclusion: top
      ? `${top.order.id} 的${top.step.name}卡了 ${top.step.stuckHours} 小时，责任人 ${top.step.owner}；当前还有 ${pending.pending} 个生产卡点待处理。`
      : `生产卡点已全部协调，今天已处置 ${pending.handled} 项。`,
    metrics: [
      { label: "待处理卡点", value: `${pending.pending} 个` },
      { label: "卡点工序", value: `${pending.stuck.length} 道` },
      { label: "未处置异常", value: `${pending.exceptions.length} 条` }
    ],
    basis: `工单工序、报工记录与异常台账；数据截至今天 ${DB.meta.dataTime}。`,
    risk: top
      ? `最久卡点：${top.order.id} ${top.step.name} · ${top.step.reason}`
      : low.length
      ? `低于良率预警线：${low.join("、")}`
      : "",
    riskTone: "amber",
    details:
      "卡点口径：工序状态为“卡住”且今天未催办；催办后从待处理里收敛。良率 = 良品 / 报工数量，预警线在配置页可调。",
    actions
  };
}

/* 委外：外协单阶段、验收结论与外派在岗 */
function outsourcingAnswer() {
  const pending = outsourcingPending();
  const top = pending.pendingOrders[0];
  const staff = pending.staff[0];
  const config = readConfig();

  const actions = [];
  if (top) {
    actions.push({
      label: ACTION_CATALOG[top.action].name,
      kind: "prodAction",
      prodKind: top.action,
      itemId: top.order.id,
      step: ""
    });
  } else if (staff) {
    actions.push({
      label: `联系 ${staff.name}`,
      kind: "prodAction",
      prodKind: "adjustStaff",
      itemId: staff.id,
      step: ""
    });
  }
  actions.push(
    { label: "去委外页", kind: "link", href: "production.html" },
    { label: "工序卡在哪", kind: "ask", query: "哪道工序卡住了" }
  );

  return {
    kind: "outsourcing",
    conclusion: top
      ? `${top.order.id}（${top.order.supplier}）停在「${top.stage}」，下一步是${ACTION_CATALOG[top.action].name}；委外还有 ${pending.pending} 项待办。`
      : `委外单据已全部推进到结算，外派人员均在岗。`,
    metrics: [
      { label: "在制外协", value: `${DB.outsourcing.orders.length} 单` },
      { label: "待办", value: `${pending.pending} 项` },
      { label: "外派未到岗", value: `${pending.staff.length} 人` }
    ],
    basis: `外协单、回厂验收与外派考勤；验收容许不良率 ${config.outsourcing.acceptTolerance}%。`,
    risk:
      DB.outsourcing.orders[0].returnedQty
        ? `${DB.outsourcing.orders[0].id} 回厂 ${DB.outsourcing.orders[0].returnedQty} 件，不良 ${DB.outsourcing.orders[0].badQty} 件（${outsourceBadRate(
            DB.outsourcing.orders[0]
          )}%），当前结论：${outsourceVerdict(DB.outsourcing.orders[0])}。`
        : "",
    riskTone: "amber",
    details:
      "外协阶段固定为 发料 → 加工 → 回厂 → 验收 → 对账 → 结算；发料、验收、对账在页面处置后自动推进。验收结论按配置页的容许不良率判断。",
    actions
  };
}

/* 图纸：版本、发放与回收 */
function drawingAnswer() {
  const pending = docPending();
  const topIssue = pending.issue[0];
  const topReclaim = pending.reclaim[0];
  const focus = topIssue || topReclaim;

  const actions = [];
  if (topIssue) {
    actions.push({
      label: `发放 ${topIssue.id}`,
      kind: "docAction",
      docKind: "issueDrawing",
      itemId: topIssue.id
    });
  } else if (topReclaim) {
    actions.push({
      label: `回收 ${topReclaim.id}`,
      kind: "docAction",
      docKind: "reclaimDrawing",
      itemId: topReclaim.id
    });
  }
  actions.push(
    { label: "去图纸与溯源", kind: "link", href: "drawings.html" },
    { label: "查一批次溯源", kind: "ask", query: "RM-A102-1018 追到哪" }
  );

  return {
    kind: "drawing",
    conclusion: focus
      ? `${pending.issue.length} 张图纸待发放、${pending.reclaim.length} 张待回收；最早一张是 ${focus.id} ${focus.name} ${focus.version}，关联 ${focus.relation}。`
      : `图纸发放与回收都已处理完，今天已处置 ${pending.handled} 项。`,
    metrics: [
      { label: "受控图纸", value: `${pending.drawings.length} 张` },
      { label: "待发放", value: `${pending.issue.length} 张` },
      { label: "待回收", value: `${pending.reclaim.length} 张` }
    ],
    basis: `图纸台账、发放 / 回收记录；数据截至今天 ${DB.meta.dataTime}。`,
    risk: topReclaim
      ? `${topReclaim.id} ${topReclaim.version} 已被新版替代，旧图仍在 ${topReclaim.issuedTo} 手上。`
      : "",
    riskTone: "amber",
    details:
      "口径：待发放 = 已受控但未签收；待回收 = 旧版仍在现场。发放与回收都会先出提案，确认后写入记录。",
    actions
  };
}

/* 库存：现存量、库值、盘点与对账 */
function inventoryAnswer() {
  const snapshot = inventorySnapshot();
  const pending = inventoryPending();
  const reconcile = pending.reconcile;
  const topStocktake = pending.stocktakes[0];
  const below = snapshot.materials.filter((row) => row.below);

  const actions = [];
  if (topStocktake) {
    actions.push({
      label:
        topStocktake.status === "待调账"
          ? `调账 ${topStocktake.id}`
          : `发起盘点 ${topStocktake.id}`,
      kind: "invAction",
      invKind: topStocktake.status === "待调账" ? "adjustStock" : "startStocktake",
      itemId: topStocktake.id
    });
  }
  actions.push(
    { label: "去库存页", kind: "link", href: "inventory.html" },
    { label: "问库值对账", kind: "ask", query: "库值和财务账对得上吗" }
  );

  return {
    kind: "inventory",
    conclusion: `库存账 ${money(snapshot.value)} 元，财务账 ${money(
      reconcile.financeValue
    )} 元，差异 ${money(reconcile.diff)} 元（${reconcile.verdict}）；${below.length} 个物料低于安全库存，${pending.stocktakes.length} 张盘点单待处理。`,
    metrics: [
      { label: "库存库值", value: `${toWan(snapshot.value)} 万` },
      { label: "对账差异", value: `${money(reconcile.diff)} 元` },
      { label: "待处理", value: `${pending.pending} 项` }
    ],
    basis: `批次台账、出入库流水、盘点单与财务对账；数据截至今天 ${DB.meta.dataTime}。`,
    risk: below.length
      ? `低于安全库存：${below.map((row) => `${row.code}（${row.qty}/${row.safety}）`).join("、")}。`
      : "",
    riskTone: "amber",
    details:
      "口径：现存量 = 批次数量合计；库值 = 现存量 × 单位成本；盘点调账会同时改现存量、库值、流水与对账差异。",
    actions
  };
}

/* 溯源：批次正反向追 */
function traceAnswer(question) {
  const matched = String(question || "").match(/[A-Z]{2,3}-[A-Z0-9]+(?:-[A-Z0-9]+)*/);
  const nodeId = matched ? matched[0] : "RM-A102-1018";
  const path = tracePath(nodeId, /倒查|反向|从成品|倒推/.test(question) ? "reverse" : "forward");
  if (!path) {
    return {
      kind: "trace",
      conclusion: `没有找到 ${nodeId} 的批次链路，换一个批次号或单据号试试。`,
      metrics: [
        { label: "可查节点", value: `${DB.trace.nodes.length} 个` },
        { label: "链路关系", value: `${DB.trace.edges.length} 条` },
        { label: "示例", value: "RM-A102-1018" }
      ],
      basis: "批次图数据。",
      risk: "",
      details: "支持从原料批次正向追到出货，也支持从成品批次或出货单反向倒查。",
      actions: [{ label: "去图纸与溯源", kind: "link", href: "drawings.html" }]
    };
  }

  const flat = path.levels.flat();
  const last = flat[flat.length - 1];
  return {
    kind: "trace",
    conclusion: `从 ${path.start.id} ${path.start.title} 出发，${
      path.direction === "forward" ? "正向" : "反向"
    }追到 ${flat.length} 个节点，最远一层是 ${last.type} ${last.id}。`,
    metrics: [
      { label: "链路层级", value: `${path.levels.length} 层` },
      { label: "关联节点", value: `${flat.length} 个` },
      { label: "方向", value: path.direction === "forward" ? "正向" : "反向" }
    ],
    basis: `批次、工单、外协单、成品批次与出货单；数据截至今天 ${DB.meta.dataTime}。`,
    risk: "",
    details: "每一层都保留数量与关系，可继续往下追或换方向倒查。",
    actions: [
      { label: "看完整链路", kind: "link", href: "drawings.html" },
      { label: "倒查这支出货", kind: "ask", query: "SO-2411 倒查" }
    ]
  };
}

function buildAnswer(question, context) {
  const q = String(question || "").trim();
  const customer = findCustomer(q, context);

  // 回执类问题优先
  if (/回了吗|回了没|回执|已读|回复/.test(q)) {
    return receiptAnswer(customer || DB.customers[0]);
  }

  if (/工资|计件|扣款/.test(q)) {
    return payrollAnswer();
  }

  if (/图纸|图号|签收|图纸回收/.test(q)) {
    return drawingAnswer();
  }

  if (/溯源|批次|倒查|正向追|反向追|追到哪/.test(q)) {
    return traceAnswer(q);
  }

  if (/库存|库位|安全库存|盘点|盘亏|调账|库值|库存对账/.test(q)) {
    return inventoryAnswer();
  }

  if (/外协|委外|外派|到岗|回厂|发料|验收|对账/.test(q)) {
    return outsourcingAnswer();
  }

  if (/工序|报工|良率|瓶颈|卡住|卡在哪|哪道工序/.test(q)) {
    return productionAnswer();
  }

  if (/审批|卡在|卡点|待办/.test(q)) {
    return affairsAnswer();
  }

  if (/库存|缺料|物料|工单|延期|生产|货在哪|派工|待派/.test(q)) {
    const order = DB.goods.delayedOrders.find((item) => q.includes(item.id));
    if (order) return goodsOrderAnswer(order);
    const material = DB.goods.shortages.find(
      (item) => q.includes(item.code) || q.includes(item.name)
    );
    if (material) return goodsMaterialAnswer(material);
    return goodsOverviewAnswer();
  }

  if (/今日|今天|应催/.test(q) && !customer) {
    return todayAnswer();
  }

  if (customer) {
    return customerAnswer(customer);
  }

  if (/欠|应收|账期|催款|催一下|回款|信用|超额度|超额/.test(q)) {
    return moneyOverviewAnswer();
  }

  return defaultAnswer();
}
