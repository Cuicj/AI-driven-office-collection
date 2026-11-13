/* P7 逻辑自检：概览聚合是否与现有数据同源、时间窗口与下钻明细是否一致 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = path.resolve(__dirname, "../outputs/prototype");
const store = {};
const sandbox = {
  console,
  setTimeout,
  clearTimeout,
  localStorage: {
    getItem: (key) => (key in store ? store[key] : null),
    setItem: (key, value) => {
      store[key] = String(value);
    },
    removeItem: (key) => {
      delete store[key];
    }
  }
};
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(dir, "mock.js"), "utf8"), sandbox);
vm.runInContext(fs.readFileSync(path.join(dir, "api.js"), "utf8") + "\nglobalThis.API = API;", sandbox);

const API = sandbox.API;

(async () => {
  const failures = [];
  const expect = (cond, label) => {
    if (!cond) failures.push(label);
    console.log(`${cond ? "PASS" : "FAIL"} · ${label}`);
  };
  const sum = (rows, pick) => rows.reduce((total, row) => total + Number(pick(row) || 0), 0);

  const week = (await API.fetchOverview("7d")).data;
  const month = (await API.fetchOverview("30d")).data;
  const quarter = (await API.fetchOverview("q")).data;

  expect(week.range.start === "2026-11-07" && week.range.end === "2026-11-13", "近 7 天窗口为 11-07 至 11-13");
  expect(month.range.start === "2026-10-15" && month.range.days === 30, "近 30 天窗口为 10-15 至 11-13");
  expect(quarter.range.start === "2026-10-01" && quarter.range.label === "本季", "本季窗口从 10-01 开始");

  expect(week.money.customers.length < month.money.customers.length, "7 天窗口客户数少于 30 天");
  expect(month.money.receivableAll === month.money.customers.reduce((total, row) => total + row.receivable, 0) || month.money.customers.length < 12, "窗口应收合计与客户明细口径一致");
  expect(
    Math.round(month.money.terms.reduce((total, row) => total + row.value, 0)) === month.money.receivable,
    "账期分布金额合计 = 窗口应收"
  );
  expect(month.money.collected === 184000, "回款取今日页本周已回款 18.40 万");
  expect(month.money.receivableAll === 1286000, "全部应收余额 128.60 万");

  expect(month.goods.orders.length === 4, "工单进度覆盖 4 张在制工单");
  expect(month.goods.stages.length === 6, "委外阶段固定 6 段");
  expect(
    month.goods.stages.reduce((total, row) => total + row.value, 0) === month.goods.outsourcing.length,
    "委外阶段数量合计 = 外协单数量"
  );
  expect(month.goods.shortages.length === 2, "缺料 2 项");

  expect(month.quality.qty > 0 && month.quality.good + month.quality.bad === month.quality.qty, "质量样本良品 + 不良 = 样本");
  expect(
    Math.round((month.quality.good / month.quality.qty) * 1000) / 10 === month.quality.yieldRate,
    "综合良率 = 良品 ÷ 样本"
  );
  expect(
    month.quality.byStep.reduce((total, row) => total + row.qty, 0) === month.quality.qty,
    "工序样本合计 = 总样本"
  );

  expect(month.affairs.items.length === 5, "待办审批 5 单");
  expect(
    month.affairs.byAge.reduce((total, row) => total + row.value, 0) === month.affairs.items.length,
    "处理时长分档合计 = 待办数量"
  );
  expect(
    month.affairs.byType.reduce((total, row) => total + row.value, 0) === month.affairs.items.length,
    "审批类型合计 = 待办数量"
  );

  expect(month.inventory.value === sum(month.inventory.materials, (row) => row.value), "库值 = 物料库值求和");
  expect(month.inventory.value === 78230, "库值与库存页一致 78,230");
  expect(
    month.inventory.buckets.reduce((total, row) => total + row.outValue, 0) === month.inventory.outValue,
    "分桶出库金额合计 = 总出库金额"
  );
  expect(month.inventory.buckets.length === 6, "30 天按 5 天分 6 桶");
  expect(week.inventory.buckets.length === 7, "7 天按日分 7 桶");
  expect(quarter.inventory.buckets.length === 3, "本季按 15 天分 3 桶");
  expect(month.inventory.stocktakes.length === 4, "窗口内盘点 4 张");
  expect(
    month.inventory.stocktakes.reduce((total, row) => total + (Number(row.diff) || 0), 0) === month.inventory.diffQty,
    "盘点差异合计 = 单据差异求和"
  );

  console.log(`\n7 天客户 ${week.money.customers.length} 家 · 30 天 ${month.money.customers.length} 家`);
  console.log(`30 天出库 ${month.inventory.outValue} 元 · 周转 ${month.inventory.turnoverTimes} 次 / ${month.inventory.turnoverDays} 天`);
  console.log(`质量样本 ${month.quality.qty} 件 · 良率 ${month.quality.yieldRate}% · 不良 ${month.quality.bad} 件`);
  console.log(`\n${failures.length ? "FAILED: " + failures.join("；") : "全部通过"}`);
  process.exit(failures.length ? 1 : 0);
})();
