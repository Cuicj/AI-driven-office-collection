// P5 逻辑自检：在 Node 中以假 localStorage 运行 mock.js + api.js，验证外协阶段推进与统计收敛
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const dir = path.join(__dirname, "..", "outputs", "prototype");
const code = ["mock.js", "api.js"].map((file) => fs.readFileSync(path.join(dir, file), "utf8")).join("\n");

const store = {};
const sandbox = {
  console,
  Date,
  JSON,
  Math,
  Number,
  String,
  Object,
  Array,
  setTimeout,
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
vm.runInContext(code, sandbox);

const API = vm.runInContext("API", sandbox);
const run = async () => {
  const before = (await API.fetchOutsourcing()).data;
  console.log("初始外协待办", before.summary, before.orders.map((o) => `${o.id}:${o.stage}`));

  await API.sendProdAction({ kind: "issueMaterial", itemId: "OS-2402", step: "" });
  await API.sendProdAction({ kind: "acceptReturn", itemId: "OS-2401", step: "" });
  await API.sendProdAction({ kind: "settleOutsource", itemId: "OS-2404", step: "" });
  await API.sendProdAction({ kind: "adjustStaff", itemId: "ST-09", step: "" });

  const after = (await API.fetchOutsourcing()).data;
  const stages = Object.fromEntries(after.orders.map((o) => [o.id, o.stage]));
  const staff = after.staff.find((p) => p.id === "ST-09");
  console.log("处置后阶段", stages);
  console.log("OS-2401 验收结论", after.orders.find((o) => o.id === "OS-2401").verdict);
  console.log("ST-09", staff.status, staff.adjusted);
  console.log("处置后外协统计", after.summary);

  await API.sendProdAction({ kind: "expediteWork", itemId: "WO-2401", step: "焊接" });
  await API.sendProdAction({ kind: "reportWork", itemId: "WO-2418", step: "装配" });
  const prod = (await API.fetchProduction()).data;
  console.log("生产统计", prod.summary, "报工条数", prod.reports.length);
  const summary = (await API.fetchSummary()).data;
  console.log("今日页汇总", {
    productionPending: summary.productionPending,
    productionHandledToday: summary.productionHandledToday,
    outsourcingPending: summary.outsourcingPending,
    outsourcingHandledToday: summary.outsourcingHandledToday
  });
};

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
