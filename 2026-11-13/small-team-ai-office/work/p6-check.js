/* P6 逻辑自检：图纸发放回收、批次正反向溯源、库存三处数字是否互相咬得上 */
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

  const drawings = (await API.fetchDrawings()).data;
  expect(drawings.drawings.length === 5, "图纸台账 5 张");
  expect(drawings.summary.issuePending === 2, "待发放 2 张");
  expect(drawings.summary.reclaimPending === 1, "待回收 1 张");

  const inv = (await API.fetchInventory()).data;
  const qtyByMaterial = {};
  inv.batches.forEach((batch) => {
    qtyByMaterial[batch.material] = (qtyByMaterial[batch.material] || 0) + batch.qty;
  });
  const mismatch = inv.materials.filter((row) => qtyByMaterial[row.code] !== row.qty);
  expect(mismatch.length === 0, "现存量 = 批次数量合计");

  const valueSum = inv.materials.reduce((sum, row) => sum + row.value, 0);
  expect(valueSum === inv.summary.value, "库值合计 = 物料库值求和");
  expect(Math.round(inv.reconcile.financeValue - valueSum) === inv.reconcile.diff, "对账差异 = 财务账 - 库存账");

  const lastByBatch = {};
  inv.movements.forEach((row) => {
    if (!(row.batch in lastByBatch)) lastByBatch[row.batch] = row.balance;
  });
  const balanceMismatch = inv.batches.filter((batch) => lastByBatch[batch.id] !== batch.qty);
  expect(balanceMismatch.length === 0, "流水末笔结存 = 批次当前数量");

  const forward = (await API.fetchTrace("RM-A102-1018", "forward")).data;
  const forwardIds = forward.levels.flat().map((node) => node.id);
  expect(
    ["WO-2401", "OS-2401", "FG-2401-01", "SO-2411"].every((id) => forwardIds.includes(id)),
    "正向：原料 → 工单 → 委外 → 成品 → 出货"
  );

  const reverse = (await API.fetchTrace("SO-2411", "reverse")).data;
  const reverseIds = reverse.levels.flat().map((node) => node.id);
  expect(
    ["FG-2401-01", "OS-2401", "WO-2401"].every((id) => reverseIds.includes(id)) &&
      reverseIds.some((id) => id.startsWith("RM-A102")),
    "反向：出货 → 成品 → 委外 → 工单 → 原料"
  );

  const issue = await API.sendDocAction({ kind: "issueDrawing", itemId: "DW-1002" });
  expect(issue.code === 0, "发放 DW-1002 成功");
  const reclaim = await API.sendDocAction({ kind: "reclaimDrawing", itemId: "DW-1003" });
  expect(reclaim.code === 0, "回收 DW-1003 成功");

  const adj1 = await API.sendInvAction({ kind: "adjustStock", itemId: "SC-1101" });
  const adj2 = await API.sendInvAction({ kind: "adjustStock", itemId: "SC-1102" });
  expect(adj1.code === 0 && adj2.code === 0, "盘点调账 SC-1101 / SC-1102 成功");

  const after = (await API.fetchInventory()).data;
  const a102 = after.materials.find((row) => row.code === "A-102");
  expect(a102.qty === 116, `A-102 调后 116（实际 ${a102.qty}）`);
  const afterAdjQty = {};
  after.batches.forEach((batch) => {
    afterAdjQty[batch.material] = (afterAdjQty[batch.material] || 0) + batch.qty;
  });
  expect(
    after.materials.every((row) => afterAdjQty[row.code] === row.qty),
    "调账后现存量仍等于批次合计"
  );
  expect(
    Math.round(after.reconcile.financeValue - after.summary.value) === after.reconcile.diff,
    "调账后对账差异仍与库值一致"
  );

  const reconcile = await API.sendInvAction({ kind: "reconcileStock", itemId: after.reconcile.warehouse });
  expect(reconcile.code === 0, "库存对账确认成功");

  const summary = (await API.fetchSummary()).data;
  console.log(
    `指标 · 图纸待办 ${summary.docPending} · 库存待办 ${summary.inventoryPending} · 库值 ${summary.inventoryValue} · 对账差 ${summary.reconcileDiff}`
  );

  const finalDrawings = (await API.fetchDrawings()).data;
  expect(finalDrawings.summary.issuePending === 1, "发放后待发放收敛为 1");
  expect(finalDrawings.summary.reclaimPending === 0, "回收后待回收收敛为 0");

  console.log(failures.length ? `\n${failures.length} 项未通过` : "\n全部通过");
  process.exit(failures.length ? 1 : 0);
})();
