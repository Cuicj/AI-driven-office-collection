/* ============================================================
   页面控制器：共享壳层 + 各页面初始化
   加载顺序：mock.js -> api.js -> app.js（经典脚本，支持 file:// 直接打开）
   ============================================================ */

/* ---------------- 基础工具 ---------------- */

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

// 统一转义，避免样例数据或用户输入破坏结构
function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

// 轻量线性图标（内联 SVG，不依赖外部资源）
const ICONS = {
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.2-3.2"/>',
  arrow: '<path d="M5 12h14"/><path d="m13 6 6 6-6 6"/>',
  wallet:
    '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M16 13h.01"/>',
  package:
    '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/>',
  clipboard:
    '<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
  sparkles:
    '<path d="m12 3 1.6 4.4L18 9l-4.4 1.6L12 15l-1.6-4.4L6 9l4.4-1.6L12 3Z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/>',
  bot: '<rect x="4" y="8" width="16" height="12" rx="3"/><path d="M12 4v4"/><circle cx="9" cy="14" r="1"/><circle cx="15" cy="14" r="1"/>',
  user: '<path d="M20 21a8 8 0 0 0-16 0"/><circle cx="12" cy="7" r="4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  check: '<path d="m5 12 4.5 4.5L19 7"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7Z"/><path d="M22 2 11 13"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  alert: '<path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5"/><path d="M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5"/><path d="M12 8h.01"/>',
  file: '<path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/><path d="M9 13h6M9 17h4"/>',
  message:
    '<path d="M21 12a8 8 0 0 1-8 8H5l-2 2V12a8 8 0 0 1 16 0Z"/>',
  shield:
    '<path d="M12 3 5 6v6c0 4 3 7 7 9 4-2 7-5 7-9V6l-7-3Z"/><path d="m9.5 12 1.8 1.8 3.4-3.4"/>',
  trend: '<path d="m3 17 6-6 4 4 8-8"/><path d="M14 7h7v7"/>',
  calendar:
    '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  factory:
    '<path d="M3 20V9l6 4V9l6 4V5h6v15H3Z"/><path d="M7 20v-3M12 20v-3M17 20v-3"/>'
};

function icon(name, size = 16) {
  const path = ICONS[name];
  if (!path) return "";
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${path}</svg>`;
}

// 金额展示：元，保留两位，右对齐列使用
const fmtYuan = (value) => money(Number(value) || 0);

// 对话内的时间戳
function chatTime() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
}

/* ---------------- 轻提示 ---------------- */

let toastTimer = null;

function toast(message) {
  const el = $("#appToast");
  if (!el) return;
  el.textContent = message;
  el.classList.add("show");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => el.classList.remove("show"), 2400);
}

/* ---------------- 壳层与浮层 ---------------- */

const overlayHTML = `
  <div class="drawer-backdrop" id="drawerBackdrop"></div>
  <aside class="drawer" id="appDrawer" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="drawer-head">
      <div>
        <h2 class="drawer-title" id="drawerTitle"></h2>
        <p class="drawer-sub" id="drawerSub"></p>
      </div>
      <button class="icon-btn" type="button" data-close-drawer aria-label="关闭">${icon("close", 16)}</button>
    </div>
    <div class="drawer-body" id="drawerBody"></div>
    <div class="drawer-foot" id="drawerFoot"></div>
  </aside>

  <div class="modal-backdrop" id="modalBackdrop"></div>
  <div class="modal" id="appModal" role="dialog" aria-modal="true" aria-hidden="true">
    <div class="modal-head"><h3 class="modal-title" id="modalTitle"></h3></div>
    <div class="modal-body" id="modalBody"></div>
    <div class="modal-foot" id="modalFoot"></div>
  </div>

  <div class="toast" id="appToast" role="status" aria-live="polite"></div>
`;

function injectOverlays() {
  if ($("#appDrawer")) return;
  const holder = document.createElement("div");
  holder.innerHTML = overlayHTML;
  while (holder.firstElementChild) {
    document.body.appendChild(holder.firstElementChild);
  }
}

function syncScrollLock() {
  const drawerOpen = $("#appDrawer") && $("#appDrawer").classList.contains("open");
  const modalOpen = $("#appModal") && $("#appModal").classList.contains("open");
  document.body.style.overflow = drawerOpen || modalOpen ? "hidden" : "";
}

function openDrawer({ title, sub = "", body = "", foot = "" }) {
  $("#drawerTitle").textContent = title;
  $("#drawerSub").textContent = sub;
  $("#drawerBody").innerHTML = body;
  const footEl = $("#drawerFoot");
  footEl.innerHTML = foot;
  footEl.hidden = !foot;
  $("#drawerBackdrop").classList.add("open");
  $("#appDrawer").classList.add("open");
  $("#appDrawer").setAttribute("aria-hidden", "false");
  syncScrollLock();
}

function closeDrawer() {
  $("#appDrawer").classList.remove("open");
  $("#drawerBackdrop").classList.remove("open");
  $("#appDrawer").setAttribute("aria-hidden", "true");
  syncScrollLock();
}

function openModal({ title, body = "", warning = "", confirmText = "确认", onConfirm }) {
  $("#modalTitle").textContent = title;
  $("#modalBody").innerHTML =
    body + (warning ? `<div class="modal-warning">${icon("alert", 14)}<span>${warning}</span></div>` : "");
  $("#modalFoot").innerHTML = `
    <button class="btn btn-ghost btn-sm" type="button" data-close-modal>取消</button>
    <button class="btn btn-primary btn-sm" type="button" id="modalConfirmBtn">${esc(confirmText)}</button>
  `;
  $("#modalBackdrop").classList.add("open");
  $("#appModal").classList.add("open");
  $("#appModal").setAttribute("aria-hidden", "false");
  syncScrollLock();

  const btn = $("#modalConfirmBtn");
  // 使用 onclick 赋值，避免重复打开时叠加监听
  btn.onclick = async () => {
    const original = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>处理中';
    try {
      const shouldClose = await onConfirm();
      if (shouldClose !== false) closeModal();
    } catch (error) {
      toast("执行失败，请重试");
    } finally {
      btn.disabled = false;
      btn.innerHTML = original;
    }
  };
}

function closeModal() {
  $("#appModal").classList.remove("open");
  $("#modalBackdrop").classList.remove("open");
  $("#appModal").setAttribute("aria-hidden", "true");
  syncScrollLock();
}

/* ---------------- 导航与全局提问 ---------------- */

function initShell() {
  injectOverlays();

  // 当前页高亮：菜单文字保持纯黑不加粗，只用小圆点标记
  const page = document.body.dataset.page || "";
  $$(".main-nav a").forEach((link) => {
    link.classList.toggle("active", link.dataset.page === page);
  });

  // 顶部提问条：任意页面提交后进入问一句并携带问题
  document.addEventListener("submit", (event) => {
    const form = event.target.closest(".askbar");
    if (!form) return;
    event.preventDefault();
    const input = form.querySelector("input");
    const question = (input.value || "").trim();
    if (!question) {
      input.focus();
      return;
    }
    window.location.href = `assistant.html?q=${encodeURIComponent(question)}`;
  });

  // 全局点击代理：关闭浮层、详情、提案
  document.addEventListener("click", (event) => {
    if (event.target.closest("[data-close-drawer]")) {
      closeDrawer();
      return;
    }
    if (event.target.closest("[data-close-modal]")) {
      closeModal();
      return;
    }
    const proposeEl = event.target.closest("[data-drawer-propose]");
    if (proposeEl) {
      openProposalDrawer(proposeEl.dataset.drawerPropose);
      return;
    }
    // 货线处置：提案 / 回执，两种入口共用同一套浮层
    const goodsEl = event.target.closest("[data-goods-action]");
    if (goodsEl) {
      const mode = goodsEl.dataset.goodsAction;
      if (mode === "propose") {
        openGoodsProposalDrawer(goodsEl.dataset.goodsKind, goodsEl.dataset.goodsId);
      }
      if (mode === "receipt") {
        openGoodsReceiptDrawer(goodsEl.dataset.goodsKind, goodsEl.dataset.goodsId);
      }
      return;
    }
    // 事线处置：审批通过 / 驳回 / 催办，与货线共用提案与回执浮层
    const approvalEl = event.target.closest("[data-approval-action]");
    if (approvalEl) {
      const mode = approvalEl.dataset.approvalAction;
      if (mode === "propose") {
        openApprovalProposalDrawer(approvalEl.dataset.approvalKind, approvalEl.dataset.approvalId);
      }
      if (mode === "receipt") {
        openApprovalReceiptDrawer(approvalEl.dataset.approvalKind, approvalEl.dataset.approvalId);
      }
      return;
    }
    // 生产 / 委外处置：工序报工、催办、异常、外协发料验收结算与在岗处理
    const prodEl = event.target.closest("[data-prod-action]");
    if (prodEl) {
      const mode = prodEl.dataset.prodAction;
      if (mode === "propose") {
        openProdProposalDrawer(
          prodEl.dataset.prodKind,
          prodEl.dataset.prodId,
          prodEl.dataset.prodStep || ""
        );
      }
      if (mode === "receipt") {
        openProdReceiptDrawer(
          prodEl.dataset.prodKind,
          prodEl.dataset.prodId,
          prodEl.dataset.prodStep || ""
        );
      }
      return;
    }
    // 图纸与库存处置：发放、回收、盘点、调账、对账共用同一套浮层
    const docEl = event.target.closest("[data-doc-action]");
    if (docEl) {
      const mode = docEl.dataset.docAction;
      if (mode === "propose") {
        openDocProposalDrawer(docEl.dataset.docKind, docEl.dataset.docId);
      }
      if (mode === "receipt") {
        openDocReceiptDrawer(docEl.dataset.docKind, docEl.dataset.docId);
      }
      return;
    }
    const invEl = event.target.closest("[data-inv-action]");
    if (invEl) {
      const mode = invEl.dataset.invAction;
      if (mode === "propose") {
        openInvProposalDrawer(invEl.dataset.invKind, invEl.dataset.invId);
      }
      if (mode === "receipt") {
        openInvReceiptDrawer(invEl.dataset.invKind, invEl.dataset.invId);
      }
      return;
    }
    const actionEl = event.target.closest("[data-action]");
    if (actionEl) {
      const action = actionEl.dataset.action;
      if (action === "propose") openProposalDrawer(actionEl.dataset.id);
      if (action === "detail") openCustomerDrawer(actionEl.dataset.id);
    }
  });

  $("#drawerBackdrop").addEventListener("click", closeDrawer);
  $("#modalBackdrop").addEventListener("click", closeModal);

  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if ($("#appModal").classList.contains("open")) {
      closeModal();
      return;
    }
    if ($("#appDrawer").classList.contains("open")) closeDrawer();
  });
}

/* ---------------- 今日页 ---------------- */

async function initToday() {
  const [summaryRes, customersRes, approvalsRes, activityRes, goodsRes, productionRes, drawingsRes, inventoryRes] =
    await Promise.all([
      API.fetchSummary(),
      API.fetchCustomers(),
      API.fetchApprovals(),
      API.fetchActivity(),
      API.fetchGoods(),
      API.fetchProduction(),
      API.fetchDrawings(),
      API.fetchInventory()
    ]);
  if (summaryRes.code !== 0) {
    toast("今日数据读取失败");
    return;
  }
  const summary = summaryRes.data;
  const customers = customersRes.data;
  const approvals = approvalsRes.code === 0 ? approvalsRes.data.items : [];
  const activity = activityRes.code === 0 ? activityRes.data : [];
  const goods = goodsRes.code === 0 ? goodsRes.data : { shortages: [], delayedOrders: [] };
  const production =
    productionRes.code === 0 ? productionRes.data : { orders: [], exceptions: [] };
  const drawings = drawingsRes.code === 0 ? drawingsRes.data : { drawings: [], summary: {} };
  const inventory = inventoryRes.code === 0 ? inventoryRes.data : { summary: {} };

  renderTodayMetrics(summary);
  renderLineCards(summary, customers, approvals, goods, production, drawings, inventory);
  renderTodayTable(customers);
  renderTodayInsight(summary, customers);
  renderActivity(activity);
}

function renderTodayMetrics(summary) {
  const config = readConfig();
  // 四个指标各自受配置页开关控制，全部关闭时给出空态
  const metrics = [
    {
      key: "receivable",
      html: `
      <div class="metric">
        <div class="metric-label">${icon("wallet", 13)}应收余额</div>
        <div class="metric-value">${toWan(summary.receivableTotal)}<small>万</small></div>
        <div class="metric-hint">含税、未收款、不含未开票</div>
      </div>`
    },
    {
      key: "overdue",
      html: `
      <div class="metric">
        <div class="metric-label">${icon("alert", 13)}逾期金额</div>
        <div class="metric-value tone-rose">${toWan(summary.overdueTotal)}<small>万</small></div>
        <div class="metric-hint">${summary.creditOverCustomers} 家已超信用额度</div>
      </div>`
    },
    {
      key: "dueChase",
      html: `
      <div class="metric">
        <div class="metric-label">${icon("clock", 13)}今日应催</div>
        <div class="metric-value tone-clay">${summary.remainingChase}<small>家</small></div>
        <div class="metric-hint">已催 ${summary.chasedToday} 家，完成后再刷新</div>
      </div>`
    },
    {
      key: "collected",
      html: `
      <div class="metric">
        <div class="metric-label">${icon("trend", 13)}本周已回款</div>
        <div class="metric-value tone-blue">${toWan(summary.weekCollected)}<small>万</small></div>
        <div class="metric-hint">周一至今天累计</div>
      </div>`
    }
  ].filter((item) => config.today[item.key] !== false);

  const holder = $("#todayMetrics");
  if (!metrics.length) {
    holder.style.gridTemplateColumns = "1fr";
    holder.innerHTML = '<div class="empty">今日页指标已在配置页全部关闭</div>';
    return;
  }
  holder.style.gridTemplateColumns = `repeat(${metrics.length}, 1fr)`;
  holder.innerHTML = metrics.map((item) => item.html).join("");
}

function renderLineCards(summary, customers, approvals, goods, production, drawings, inventory) {
  const overdueCustomers = customers
    .filter((item) => item.overdue > 0)
    .sort((a, b) => b.overdue - a.overdue);
  // 事线只统计仍未处置的审批，已通过/驳回的会从今日页收敛
  const openApprovals = approvals.filter((item) => !item.decided);
  const paymentCount = openApprovals.filter((item) => item.type === "付款申请").length;
  const purchaseCount = openApprovals.filter((item) => item.type === "采购申请").length;
  const overTwoApprovals = openApprovals.filter((item) => waitingDays(item.waiting) >= 2).length;
  // 只展示仍未处置的缺料，处置后今日页同步收敛
  const openShortages = (goods.shortages || []).filter((item) => !item.handled).slice(0, 2);
  // 生产卡点：未催办的卡点工序优先展示，处置后从卡片上收敛
  const stuckSteps = (production.orders || [])
    .reduce((list, order) => {
      order.steps.forEach((step) => {
        if (step.status === "stuck" && !step.expedited) {
          list.push({ order, step });
        }
      });
      return list;
    }, [])
    .sort((a, b) => b.step.stuckHours - a.step.stuckHours)
    .slice(0, 2);

  $("#lineCards").innerHTML = `
    <article class="line-card money reveal" style="--i:0">
      <div class="line-card-head">
        <div class="line-card-title"><span class="line-card-icon">${icon("wallet", 18)}</span>钱线</div>
        <span class="tag tag-rose">${summary.remainingChase} 家待催</span>
      </div>
      <div class="line-card-number">${toWan(summary.overdueTotal)}<small>万逾期</small></div>
      <ul class="line-card-list">
        ${overdueCustomers
          .slice(0, 2)
          .map((item) => `<li><span>${esc(item.name)}</span><span>${toWan(item.overdue)} 万</span></li>`)
          .join("")}
      </ul>
      <div class="line-card-foot">
        <a class="text-link" href="money.html">去钱线 ${icon("arrow", 14)}</a>
        <span class="metric-hint">已催 ${summary.chasedToday} 家</span>
      </div>
    </article>

    <article class="line-card goods reveal" style="--i:1">
      <div class="line-card-head">
        <div class="line-card-title"><span class="line-card-icon">${icon("package", 18)}</span>货线</div>
        <span class="tag tag-blue">${summary.delayedOrders} 个延期</span>
      </div>
      <div class="line-card-number">${summary.materialShortages}<small>项缺料</small></div>
      <ul class="line-card-list">
        ${
          openShortages.length
            ? openShortages
                .map(
                  (item) =>
                    `<li><span>${esc(item.name)}</span><span>缺口 ${item.gap} ${esc(item.unit)}</span></li>`
                )
                .join("")
            : '<li><span>今日缺料已处置</span><span>回执已记录</span></li>'
        }
      </ul>
      <div class="line-card-foot">
        <a class="text-link blue" href="goods.html">去货线 ${icon("arrow", 14)}</a>
        <span class="metric-hint">${summary.dispatchPending} 项待派工 · 已处置 ${summary.goodsHandledToday} 项</span>
      </div>
    </article>

    <article class="line-card production reveal" style="--i:2">
      <div class="line-card-head">
        <div class="line-card-title"><span class="line-card-icon">${icon("factory", 18)}</span>生产与外协</div>
        <span class="tag tag-blue">${summary.outsourcingPending} 项外协待办</span>
      </div>
      <div class="line-card-number">${summary.productionPending}<small>个卡点待处理</small></div>
      <ul class="line-card-list">
        ${
          stuckSteps.length
            ? stuckSteps
                .map(
                  ({ order, step }) =>
                    `<li><span>${esc(order.id)} ${esc(step.name)}</span><span>卡 ${step.stuckHours} 小时</span></li>`
                )
                .join("")
            : '<li><span>卡点已全部协调</span><span>等责任人反馈</span></li>'
        }
      </ul>
      <div class="line-card-foot">
        <a class="text-link blue" href="production.html">去生产 ${icon("arrow", 14)}</a>
        <span class="metric-hint">${summary.stuckProcesses} 道工序卡住 · 已处置 ${
          (summary.productionHandledToday || 0) + (summary.outsourcingHandledToday || 0)
        } 项</span>
      </div>
    </article>

    <article class="line-card warehouse reveal" style="--i:3">
      <div class="line-card-head">
        <div class="line-card-title"><span class="line-card-icon">${icon("file", 18)}</span>图纸与库存</div>
        <span class="tag tag-amber">${summary.inventoryPending} 项物控待办</span>
      </div>
      <div class="line-card-number">${summary.docPending}<small>张图纸待发放或回收</small></div>
      <ul class="line-card-list">
        <li><span>待发放 ${drawings.summary.issuePending || 0} 张</span><span>待回收 ${drawings.summary.reclaimPending || 0} 张</span></li>
        <li><span>库值 ${toWan(summary.inventoryValue || 0)} 万</span><span>对账差 ${fmtYuan(summary.reconcileDiff || 0)} 元</span></li>
      </ul>
      <div class="line-card-foot">
        <a class="text-link blue" href="drawings.html">去图纸 ${icon("arrow", 14)}</a>
        <span class="metric-hint">盘点待处理 ${(inventory.summary && inventory.summary.stocktakePending) || 0} 张 · 已处置 ${
          (summary.docHandledToday || 0) + (summary.inventoryHandledToday || 0)
        } 项</span>
      </div>
    </article>

    <article class="line-card affairs reveal" style="--i:4">
      <div class="line-card-head">
        <div class="line-card-title"><span class="line-card-icon">${icon("clipboard", 18)}</span>事线</div>
        <span class="tag tag-amber">${summary.pendingApprovals} 个待办</span>
      </div>
      <div class="line-card-number">${summary.pendingApprovals}<small>个待审批</small></div>
      <ul class="line-card-list">
        <li><span>付款申请</span><span>${paymentCount} 个</span></li>
        <li><span>采购申请</span><span>${purchaseCount} 个</span></li>
      </ul>
      <div class="line-card-foot">
        <a class="text-link" href="affairs.html">去事线 ${icon("arrow", 14)}</a>
        <span class="metric-hint">${overTwoApprovals} 个已超 2 天 · 已处置 ${summary.affairsHandledToday || 0} 项</span>
      </div>
    </article>
  `;
}

function renderTodayTable(customers) {
  const rows = customers
    .filter((item) => item.overdue > 0)
    .sort((a, b) => b.overdue - a.overdue)
    .slice(0, 6);

  $("#todayTableBody").innerHTML = rows
    .map(
      (item) => `
      <tr data-customer="${esc(item.id)}">
        <td>
          <div class="cell-main">${esc(item.name)}</div>
          <div class="cell-sub">${esc(item.id)} · ${esc(item.terms)}</div>
        </td>
        <td>${esc(item.contact)}<div class="cell-sub">${esc(item.role)}</div></td>
        <td class="amount">${fmtYuan(item.receivable)}</td>
        <td class="amount" style="color:var(--rose-deep)">${fmtYuan(item.overdue)}</td>
        <td>${item.overdueDays} 天</td>
        <td>${
          item.chasedToday
            ? '<span class="tag tag-blue">今日已催</span>'
            : '<span class="tag tag-amber">待催</span>'
        }</td>
        <td>
          <div class="cell-actions">
            <button class="text-link muted" type="button" data-action="detail" data-id="${esc(
              item.id
            )}">详情</button>
            <button class="text-link" type="button" data-action="propose" data-id="${esc(
              item.id
            )}">${item.chasedToday ? "再催一次" : "生成催款"}</button>
          </div>
        </td>
      </tr>
    `
    )
    .join("");

  // 双击整行查看详情
  $("#todayTableBody").ondblclick = (event) => {
    const tr = event.target.closest("tr[data-customer]");
    if (tr) openCustomerDrawer(tr.dataset.customer);
  };
}

function renderTodayInsight(summary, customers) {
  const priority = customers.find((item) => item.receivable > item.creditLimit && item.overdue > 0);
  const name = priority ? priority.name : "华东智造";
  const id = priority ? priority.id : "C-1023";

  $("#todayInsight").innerHTML = `
    <div class="side-card">
      <h3 class="side-title">今天先做这件事</h3>
      <p class="side-note">
        ${esc(name)}逾期 ${
    priority ? priority.overdueDays : 12
  } 天，且应收已超过信用额度。建议先催这一家，再处理其余 ${
    summary.remainingChase > 0 ? summary.remainingChase - 1 : 0
  } 家。
      </p>
      <div class="answer-actions" style="margin-top:12px;padding-top:10px">
        <button class="text-link" type="button" data-action="propose" data-id="${esc(
          id
        )}">生成催款提案 ${icon("arrow", 13)}</button>
        <a class="text-link muted" href="money.html">看全部</a>
      </div>
    </div>
    <div class="side-card">
      <h3 class="side-title">口径与数据</h3>
      <p class="side-note">数据截至今天 ${DB.meta.dataTime}。应收口径：含税、未收款、不含未开票；逾期按自然日计算。仅展示你有权限查看的客户。</p>
    </div>
  `;
}

function renderActivity(activity) {
  const toneMap = { clay: "var(--clay)", blue: "var(--blue)", amber: "var(--amber)", rose: "var(--rose)" };
  $("#todayActivity").innerHTML = activity
    .map(
      (item) => `
      <li class="timeline-item">
        <span class="timeline-dot" style="background:${toneMap[item.tone] || "var(--clay)"}"></span>
        <div>
          <div class="timeline-time">${esc(item.time)}</div>
          <div class="timeline-text"><strong>${esc(item.title)}</strong><br>${esc(item.desc)}</div>
        </div>
      </li>
    `
    )
    .join("");
}

/* ---------------- 钱线 ---------------- */

const moneyState = {
  summary: null,
  customers: [],
  filters: { keyword: "", status: "all", sort: "overdue" }
};

const plannedCopy = {
  payable: "应付款视图将在 P2 开放：到期提醒、付款申请与账期占用。",
  payroll: "工资结算视图将在 P2 开放：应发/实发、计件确认、扣款说明。",
  reconcile: "对账视图将在 P2 开放：对账单生成、差异定位与推送客户。"
};

async function initMoney() {
  bindMoneyFilters();
  bindMoneySubnav();

  // 表格内双击查看详情
  $("#moneyTableBody").ondblclick = (event) => {
    const tr = event.target.closest("tr[data-customer]");
    if (tr) openCustomerDrawer(tr.dataset.customer);
  };

  await loadMoneyData();

  // 支持从今日页/对话页深链到某个客户
  const focusId = new URLSearchParams(window.location.search).get("customer");
  if (focusId) openCustomerDrawer(focusId);
}

async function loadMoneyData() {
  const [summaryRes, customersRes] = await Promise.all([API.fetchSummary(), API.fetchCustomers()]);
  if (summaryRes.code !== 0 || customersRes.code !== 0) {
    toast("钱线数据读取失败");
    return;
  }
  moneyState.summary = summaryRes.data;
  moneyState.customers = customersRes.data;
  renderMoneyMetrics();
  renderMoneyTable();
}

function bindMoneyFilters() {
  const keyword = $("#moneyKeyword");
  const status = $("#moneyStatus");
  const sort = $("#moneySort");
  if (!keyword) return;

  keyword.addEventListener("input", () => {
    moneyState.filters.keyword = keyword.value.trim();
    renderMoneyTable();
  });
  status.addEventListener("change", () => {
    moneyState.filters.status = status.value;
    renderMoneyTable();
  });
  sort.addEventListener("change", () => {
    moneyState.filters.sort = sort.value;
    renderMoneyTable();
  });
}

function bindMoneySubnav() {
  $$("#moneySubnav button").forEach((btn) => {
    btn.addEventListener("click", () => {
      $$("#moneySubnav button").forEach((item) => item.classList.toggle("active", item === btn));
      const tab = btn.dataset.tab;
      $("#moneyReceivable").hidden = tab !== "receivable";
      $("#moneyPlanned").hidden = tab === "receivable";
      if (tab !== "receivable") {
        $("#moneyPlannedTitle").textContent = `${btn.textContent.trim()} · P2 开放`;
        $("#moneyPlannedDesc").textContent = plannedCopy[tab] || "该视图将在后续版本开放。";
      }
    });
  });
}

function renderMoneyMetrics() {
  const summary = moneyState.summary;
  if (!summary) return;
  $("#moneyMetrics").innerHTML = `
    <div class="metric">
      <div class="metric-label">${icon("wallet", 13)}应收余额</div>
      <div class="metric-value">${toWan(summary.receivableTotal)}<small>万</small></div>
      <div class="metric-hint">${moneyState.customers.length} 个客户</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("alert", 13)}逾期合计</div>
      <div class="metric-value tone-rose">${toWan(summary.overdueTotal)}<small>万</small></div>
      <div class="metric-hint">${summary.creditOverCustomers} 家超信用额度</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("clock", 13)}今日应催</div>
      <div class="metric-value tone-clay">${summary.remainingChase}<small>家</small></div>
      <div class="metric-hint">已催 ${summary.chasedToday} 家</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("trend", 13)}本周已回款</div>
      <div class="metric-value tone-blue">${toWan(summary.weekCollected)}<small>万</small></div>
      <div class="metric-hint">数据截至 ${DB.meta.dataTime}</div>
    </div>
  `;
}

function filteredCustomers() {
  const { keyword, status, sort } = moneyState.filters;
  let list = moneyState.customers.slice();

  if (status === "overdue") list = list.filter((item) => item.overdue > 0);
  if (status === "normal") list = list.filter((item) => item.overdue === 0);
  if (status === "chased") list = list.filter((item) => item.chasedToday);

  if (keyword) {
    const key = keyword.toLowerCase();
    list = list.filter((item) =>
      `${item.name}${item.short}${item.contact}${item.id}`.toLowerCase().includes(key)
    );
  }

  list.sort((a, b) => (sort === "days" ? b.overdueDays - a.overdueDays : b.overdue - a.overdue));
  return list;
}

function renderMoneyTable() {
  const list = filteredCustomers();
  const body = $("#moneyTableBody");
  if (!body) return;

  const overdueSum = list.reduce((total, item) => total + item.overdue, 0);
  $("#moneyCount").textContent = `共 ${list.length} 家 · 逾期合计 ${toWan(overdueSum)} 万`;

  if (!list.length) {
    body.innerHTML = `<tr><td colspan="8"><div class="empty"><p class="empty-title">没有匹配的客户</p>换个关键字或筛选项试试。</div></td></tr>`;
    return;
  }

  body.innerHTML = list
    .map((item) => {
      const overCredit = item.receivable > item.creditLimit;
      return `
      <tr data-customer="${esc(item.id)}">
        <td>
          <div class="cell-main">${esc(item.name)}</div>
          <div class="cell-sub">${esc(item.id)} · ${esc(item.terms)}</div>
        </td>
        <td>${esc(item.contact)}<div class="cell-sub">${esc(item.role)}</div></td>
        <td class="amount">${fmtYuan(item.receivable)}</td>
        <td class="amount" style="${item.overdue ? "color:var(--rose-deep)" : ""}">${
        item.overdue ? fmtYuan(item.overdue) : "—"
      }</td>
        <td>${item.overdue ? `${item.overdueDays} 天` : "—"}</td>
        <td>${
          overCredit
            ? '<span class="tag tag-rose">超额度</span>'
            : '<span class="tag tag-neutral">额度内</span>'
        }</td>
        <td>${
          item.chasedToday
            ? '<span class="tag tag-blue">今日已催</span>'
            : item.overdue
            ? '<span class="tag tag-amber">待催</span>'
            : '<span class="tag tag-neutral">无需催</span>'
        }</td>
        <td>
          <div class="cell-actions">
            <button class="text-link muted" type="button" data-action="detail" data-id="${esc(
              item.id
            )}">详情</button>
            ${
              item.overdue
                ? `<button class="text-link" type="button" data-action="propose" data-id="${esc(
                    item.id
                  )}">${item.chasedToday ? "再催一次" : "生成催款"}</button>`
                : ""
            }
          </div>
        </td>
      </tr>
    `;
    })
    .join("");
}

/* ---------------- 客户详情抽屉 ---------------- */

async function openCustomerDrawer(customerId) {
  openDrawer({
    title: "客户详情",
    sub: "正在读取客户与回执…",
    body: '<div class="empty">正在读取…</div>'
  });

  const res = await API.fetchCustomerDetail(customerId);
  if (res.code !== 0) {
    toast(res.message || "客户不存在");
    closeDrawer();
    return;
  }
  const customer = res.data.customer;
  const receipt = res.data.receipt;

  const historyHTML = (customer.history || [])
    .map(
      (item) => `
      <li class="timeline-item">
        <span class="timeline-dot"></span>
        <div>
          <div class="timeline-time">${esc(item.date)} · ${esc(item.channel)}</div>
          <div class="timeline-text">${esc(item.text)}</div>
        </div>
      </li>
    `
    )
    .join("");

  openDrawer({
    title: customer.name,
    sub: `${customer.id} · ${customer.contact}（${customer.role}）`,
    body: `
      <div class="notice">${icon("info", 15)}<div>${esc(res.data.explanation)}</div></div>

      <div class="answer-metrics" style="margin-top:16px">
        <div class="answer-metric">
          <div class="answer-metric-label">应收余额</div>
          <div class="answer-metric-value">${toWan(customer.receivable)} <small>万</small></div>
        </div>
        <div class="answer-metric">
          <div class="answer-metric-label">逾期金额</div>
          <div class="answer-metric-value">${toWan(customer.overdue)} <small>万</small></div>
        </div>
        <div class="answer-metric">
          <div class="answer-metric-label">逾期天数</div>
          <div class="answer-metric-value">${customer.overdueDays} <small>天</small></div>
        </div>
      </div>

      <div class="section" style="margin-top:22px">
        <div class="section-title" style="font-size:16px">基础信息</div>
        <ul class="mini-list">
          <li>
            <div><div class="mini-main">账期</div><div class="mini-sub">到期日 ${esc(customer.dueDate)}</div></div>
            <div class="mini-value" style="font-size:13px">${esc(customer.terms)}</div>
          </li>
          <li>
            <div><div class="mini-main">信用额度</div><div class="mini-sub">应收 ${fmtYuan(customer.receivable)} 元</div></div>
            <div class="mini-value" style="font-size:13px">${toWan(customer.creditLimit)} 万</div>
          </li>
          <li>
            <div><div class="mini-main">偏好渠道</div><div class="mini-sub">最近跟进 ${esc(customer.lastFollowUp)}</div></div>
            <div class="mini-value" style="font-size:13px">${esc(customer.channel)}</div>
          </li>
          <li>
            <div><div class="mini-main">今日回执</div><div class="mini-sub">${
              receipt ? `回执号 ${esc(receipt.receiptId)}` : "今天还未发送"
            }</div></div>
            <div class="mini-value" style="font-size:13px">${receipt ? esc(receipt.status) : "—"}</div>
          </li>
        </ul>
      </div>

      <div class="section" style="margin-top:22px">
        <div class="section-title" style="font-size:16px">跟进历史</div>
        <ul class="timeline" style="margin-top:12px">${historyHTML}</ul>
      </div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <button class="btn btn-primary btn-sm" type="button" data-drawer-propose="${esc(
        customer.id
      )}">${receipt ? "再催一次" : "生成催款提案"}</button>
    `
  });
}

/* ---------------- 催款提案与执行 ---------------- */

async function openProposalDrawer(customerId) {
  openDrawer({
    title: "催款提案",
    sub: "M2AI · 正在组装参数与话术…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createDunningProposal(customerId);
  if (res.code !== 0) {
    toast(res.message || "提案生成失败");
    closeDrawer();
    return;
  }
  const proposal = res.data;
  renderProposalDrawer(proposal);
}

function renderProposalDrawer(proposal) {
  openDrawer({
    title: "催款提案",
    sub: `${proposal.risk} · ${proposal.actionId}`,
    body: `
      ${
        proposal.alreadyChased
          ? `<div class="notice amber">${icon("alert", 15)}<div>今天 ${esc(
              proposal.lastSentAt
            )} 已发送过一次催款，再发可能打扰对方。建议明天再催，或确认后再发。</div></div>`
          : `<div class="notice">${icon("shield", 15)}<div>参数已补齐，未发现规则冲突。发送前由你确认，发送后生成回执。</div></div>`
      }

      <div class="proposal-grid" style="margin:16px 0 0">
        <div><span>对象</span><strong>${esc(proposal.customerName)} · ${esc(proposal.contact)}</strong></div>
        <div><span>应收 / 逾期</span><strong>${toWan(proposal.receivable)} 万 / ${toWan(
      proposal.overdue
    )} 万</strong></div>
        <div><span>逾期</span><strong>${proposal.overdueDays} 天</strong></div>
        <div><span>账期</span><strong>${esc(proposal.terms)}</strong></div>
        <div><span>渠道</span><strong>${esc(proposal.channel)}</strong></div>
        <div><span>风险级</span><strong>${esc(proposal.risk)}</strong></div>
      </div>

      ${
        proposal.needsConfirm === false
          ? `<div class="notice blue" style="margin-top:14px">${icon(
              "info",
              15
            )}<div>当前配置已关闭催款的二次确认，点击下方按钮会直接执行并生成回执。</div></div>`
          : ""
      }

      <div class="script-field">
        <label for="proposalScript">话术（可修改）</label>
        <textarea class="script-input" id="proposalScript">${esc(proposal.script)}</textarea>
      </div>

      <div class="proposal-impact" style="margin:14px 0 0">
        ${icon("shield", 13)}
        <span>影响面：${esc(proposal.impact)}<br>幂等键：${esc(proposal.idempotency)}</span>
      </div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
      <button class="btn btn-primary btn-sm" type="button" id="drawerProposalConfirm">${esc(
        proposal.confirmText || "确认发送"
      )}</button>
    `
  });

  $("#drawerProposalConfirm").onclick = () => {
    const script = $("#proposalScript").value.trim();
    if (!script) {
      toast("话术不能为空");
      return;
    }
    requestSendConfirm({ ...proposal, script });
  };
}

// 二次确认：展示对象、渠道与不可撤回提示；配置关闭确认时直接执行
function requestSendConfirm(proposal) {
  const run = async () => {
    const receipt = await executeDunning({
      customerId: proposal.customerId,
      channel: proposal.channel,
      script: proposal.script
    });
    if (!receipt) return false;
    closeDrawer();
    showReceiptDrawer(receipt);
    return true;
  };

  if (!confirmRequired("dunning")) {
    run();
    return;
  }

  openModal({
    title: "确认发送催款消息？",
    body: `
      <p>将向 <strong>${esc(proposal.customerName)}</strong>（${esc(
      proposal.contact
    )}）发送一条${esc(proposal.channel)}消息。</p>
      <p class="muted" style="margin-top:8px">应收 ${toWan(proposal.receivable)} 万，其中逾期 ${toWan(
      proposal.overdue
    )} 万，已逾期 ${proposal.overdueDays} 天。</p>
    `,
    warning: "发送后不可撤回；同一客户今天不会重复发送（幂等键已记录）。",
    confirmText: "确认发送",
    onConfirm: run
  });
}

async function executeDunning(payload) {
  const res = await API.sendDunning(payload);
  if (res.code !== 0) {
    toast(res.message || "发送失败，请重试");
    return null;
  }
  toast("催款消息已发送");

  // 发送后刷新当前页数据，让“今日已催/剩余应催”立即更新
  const page = document.body.dataset.page;
  if (page === "today") await initToday();
  if (page === "money") await loadMoneyData();
  return res.data;
}

function showReceiptDrawer(receipt) {
  openDrawer({
    title: "催款已发送",
    sub: "回执已记录，可继续问“回了吗”",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">发送成功</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>发送时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>渠道</span><strong>${esc(receipt.channel)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">下一步：${esc(
          receipt.nextFollowUp
        )} 再跟进；同一客户今天不会重复发送（幂等键已记录）。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("message", 15)}<div>想确认对方是否回复，可以问一句“${esc(
      receipt.customerName
    )}回了吗”。</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="assistant.html?q=${encodeURIComponent(
        receipt.customerName + "回了吗"
      )}">问回执</a>
    `
  });
}

/* ---------------- 货线（P2 可处置） ---------------- */

// 货线动作的中文文案，页面与抽屉共用
const GOODS_DRAWER_META = {
  purchase: { title: "采购申请提案", doneTitle: "采购草稿已生成" },
  delivery: { title: "交期说明提案", doneTitle: "交期说明已发送" },
  dispatch: { title: "派工提案", doneTitle: "派工已确认" }
};

// 表格/列表内的处置按钮，统一走全局点击代理
function goodsActionButton(kind, itemId, label) {
  return `<button class="text-link" type="button" data-goods-action="propose" data-goods-kind="${esc(
    kind
  )}" data-goods-id="${esc(itemId)}">${esc(label)}</button>`;
}

function goodsReceiptButton(kind, itemId) {
  return `<button class="text-link muted" type="button" data-goods-action="receipt" data-goods-kind="${esc(
    kind
  )}" data-goods-id="${esc(itemId)}">看回执</button>`;
}

function goodsEmptyRow(colspan, title, desc) {
  return `<tr><td colspan="${colspan}"><div class="empty"><p class="empty-title">${esc(
    title
  )}</p>${esc(desc)}</div></td></tr>`;
}

async function initGoods() {
  const res = await API.fetchGoods();
  if (res.code !== 0) {
    toast("货线数据读取失败");
    return;
  }
  renderGoods(res.data);
}

function renderGoods(goods) {
  const lowStock = goods.inventory.filter((item) => item.available < item.safety).length;
  const summary = goods.summary;

  $("#goodsMetrics").innerHTML = `
    <div class="metric">
      <div class="metric-label">${icon("alert", 13)}缺料</div>
      <div class="metric-value tone-rose">${summary.shortages}<small>项</small></div>
      <div class="metric-hint">低于安全库存，可生成采购草稿</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("clock", 13)}延期工单</div>
      <div class="metric-value tone-clay">${summary.delayedOrders}<small>个</small></div>
      <div class="metric-hint">需给客户明确交期</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("user", 13)}待派工</div>
      <div class="metric-value tone-blue">${summary.dispatchPending}<small>项</small></div>
      <div class="metric-hint">确认后即生成派工回执</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("check", 13)}今日已处置</div>
      <div class="metric-value">${summary.handledToday}<small>项</small></div>
      <div class="metric-hint">${lowStock} 个库存低于安全线</div>
    </div>
  `;

  // 缺料预警：未处置可生成采购草稿，已处置可看回执
  $("#goodsShortages").innerHTML = goods.shortages.length
    ? goods.shortages
        .map((item) => {
          const status = item.handled
            ? `<span class="tag tag-blue">${esc(item.receipt.status)}</span>`
            : '<span class="tag tag-rose">待补货</span>';
          const action = item.handled
            ? goodsReceiptButton("purchase", item.code)
            : goodsActionButton("purchase", item.code, "创建采购草稿");
          return `
      <tr>
        <td><div class="cell-main">${esc(item.name)}</div><div class="cell-sub">${esc(
            item.code
          )} · 建议供应商 ${esc(item.supplier)}</div></td>
        <td class="num">${item.available} ${esc(item.unit)}</td>
        <td class="num">${item.safety} ${esc(item.unit)}</td>
        <td class="num" style="color:var(--rose-deep)">${item.gap} ${esc(item.unit)}</td>
        <td>${item.affected.map((id) => `<span class="tag tag-neutral">${esc(id)}</span>`).join(" ")}</td>
        <td>${status}</td>
        <td>${action}</td>
      </tr>
    `;
        })
        .join("")
    : goodsEmptyRow(7, "今天的缺料已处置", "采购申请草稿已生成，可在下方处置记录查看回执。");

  // 待派工：确认后直接给负责人派工
  $("#goodsDispatch").innerHTML = goods.dispatchPending.length
    ? goods.dispatchPending
        .map((item) => {
          const status = item.handled
            ? `<span class="tag tag-blue">${esc(item.receipt.status)}</span>`
            : '<span class="tag tag-amber">待派</span>';
          const action = item.handled
            ? goodsReceiptButton("dispatch", item.id)
            : goodsActionButton("dispatch", item.id, "确认派工");
          return `
      <li>
        <div>
          <div class="mini-main">${esc(item.task)}</div>
          <div class="mini-sub">${esc(item.id)} · ${item.people} 人 · 负责人 ${esc(
            item.owner
          )} · ${esc(item.need)}</div>
        </div>
        <div class="mini-side">${status}${action}</div>
      </li>
    `;
        })
        .join("")
    : `<li>
        <div><div class="mini-main">今天的派工已确认</div><div class="mini-sub">负责人接单后状态会回写到货线</div></div>
        <span class="tag tag-blue">已处置</span>
      </li>`;

  // 延期工单：先给客户明确新交期，再发送说明
  $("#goodsDelayed").innerHTML = goods.delayedOrders.length
    ? goods.delayedOrders
        .map((item) => {
          const status = item.handled
            ? `<span class="tag tag-blue">${esc(item.receipt.status)}</span>`
            : '<span class="tag tag-amber">待通知</span>';
          const action = item.handled
            ? goodsReceiptButton("delivery", item.id)
            : goodsActionButton("delivery", item.id, "发送交期说明");
          return `
      <tr>
        <td><div class="cell-main">${esc(item.id)}</div><div class="cell-sub">${esc(
            item.product
          )}</div></td>
        <td>${esc(item.customer)}</td>
        <td><div class="cell-main">${esc(item.plan)}</div><div class="cell-sub">新交期 ${esc(
            item.promised
          )}</div></td>
        <td class="num" style="color:var(--rose-deep)">${item.delayDays} 天</td>
        <td>${esc(item.reason)}</td>
        <td>${status}</td>
        <td>${action}</td>
      </tr>
    `;
        })
        .join("")
    : goodsEmptyRow(7, "延期工单都已通知", "交期说明已发送，可在下方处置记录查看回执。");

  // 库存快照
  $("#goodsInventory").innerHTML = goods.inventory
    .map((item) => {
      const low = item.available < item.safety;
      return `
      <tr>
        <td><div class="cell-main">${esc(item.name)}</div><div class="cell-sub">${esc(item.code)}</div></td>
        <td class="num">${item.available} ${esc(item.unit)}</td>
        <td class="num">${item.safety} ${esc(item.unit)}</td>
        <td>${
          low
            ? '<span class="tag tag-rose">低于安全线</span>'
            : '<span class="tag tag-blue">正常</span>'
        }</td>
      </tr>
    `;
    })
    .join("");

  // 今日处置记录：三类动作的回执都汇总在这里
  $("#goodsReceipts").innerHTML = goods.receipts.length
    ? goods.receipts
        .map(
          (row) => `
      <li>
        <div>
          <div class="mini-main">${esc(row.itemTitle)}</div>
          <div class="mini-sub">${esc(row.actionName)} · ${esc(row.receiptId)} · 今天 ${esc(
            row.sentAt
          )}</div>
        </div>
        <div class="mini-side">
          <span class="tag tag-blue">${esc(row.status)}</span>
          ${goodsReceiptButton(row.kind, row.itemId)}
        </div>
      </li>
    `
        )
        .join("")
    : `<li>
        <div><div class="mini-main">今天还没有处置记录</div><div class="mini-sub">缺料、延期、待派工处置后会在这里留下回执</div></div>
        <span class="tag tag-neutral">待处置</span>
      </li>`;
}

/* ---------------- 货线提案 / 确认 / 回执 ---------------- */

async function openGoodsProposalDrawer(kind, itemId) {
  const meta = GOODS_DRAWER_META[kind];
  openDrawer({
    title: meta ? meta.title : "货线提案",
    sub: "M2AI · 正在组装参数…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createGoodsProposal(kind, itemId);
  if (res.code !== 0) {
    toast(res.message || "提案生成失败");
    closeDrawer();
    return;
  }
  renderGoodsProposal(res.data);
}

function renderGoodsProposal(proposal) {
  const meta = GOODS_DRAWER_META[proposal.kind];
  const fields = proposal.fields
    .map((item) => `<div><span>${esc(item.label)}</span><strong>${esc(item.value)}</strong></div>`)
    .join("");
  const scriptField = proposal.script
    ? `
      <div class="script-field">
        <label for="goodsProposalScript">话术（可修改）</label>
        <textarea class="script-input" id="goodsProposalScript">${esc(proposal.script)}</textarea>
      </div>`
    : "";

  openDrawer({
    title: meta ? meta.title : "货线提案",
    sub: `${proposal.risk} · ${proposal.actionId}`,
    body: `
      ${
        proposal.handled
          ? `<div class="notice amber">${icon("alert", 15)}<div>该事项今天 ${esc(
              proposal.lastHandledAt
            )} 已处置过，重复执行会返回同一张回执。建议直接看回执，或明天再处理。</div></div>`
          : `<div class="notice">${icon("shield", 15)}<div>参数已补齐，未发现规则冲突。${esc(
              proposal.submitHint
            )}</div></div>`
      }

      ${
        proposal.needsConfirm === false && !proposal.handled
          ? `<div class="notice blue" style="margin-top:12px">${icon(
              "info",
              15
            )}<div>当前配置已关闭该动作的二次确认，点击下方按钮会直接执行并生成回执。</div></div>`
          : ""
      }

      <div class="proposal-grid" style="margin:16px 0 0">${fields}</div>
      ${scriptField}

      <div class="proposal-impact" style="margin:14px 0 0">
        ${icon("shield", 13)}
        <span>影响面：${esc(proposal.impact)}<br>幂等键：${esc(proposal.idempotency)}</span>
      </div>
    `,
    foot: proposal.handled
      ? `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
         <button class="btn btn-primary btn-sm" type="button" data-goods-action="receipt" data-goods-kind="${esc(
           proposal.kind
         )}" data-goods-id="${esc(proposal.itemId)}">查看回执</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
         <button class="btn btn-primary btn-sm" type="button" id="goodsProposalConfirm">${esc(
           proposal.confirmText
         )}</button>`
  });

  const confirmBtn = $("#goodsProposalConfirm");
  if (!confirmBtn) return;
  confirmBtn.onclick = () => {
    const scriptEl = $("#goodsProposalScript");
    const script = scriptEl ? scriptEl.value.trim() : "";
    if (scriptEl && !script) {
      toast("话术不能为空");
      return;
    }
    requestGoodsConfirm({ ...proposal, script });
  };
}

// 二次确认：展示对象与不可撤回提示；配置关闭确认时直接执行
function requestGoodsConfirm(proposal) {
  const config = {
    purchase: {
      title: "确认生成采购申请草稿？",
      body: `<p>将为 <strong>${esc(proposal.itemTitle)}</strong>（${esc(
        proposal.itemSub
      )}）生成一张采购申请草稿。</p>
        <p class="muted" style="margin-top:8px">${esc(proposal.impact)}</p>`,
      warning: "只生成草稿，不会直接下单；提交审批仍需你操作。同一物料今天不会重复生成。",
      confirmText: "生成草稿"
    },
    delivery: {
      title: "确认发送交期说明？",
      body: `<p>将向 <strong>${esc(proposal.itemTitle)}</strong> 的客户发送一条${esc(
        proposal.channel
      )}消息。</p>
        <p class="muted" style="margin-top:8px">${esc(proposal.itemSub)}</p>`,
      warning: "发送后不可撤回；同一工单今天不会重复发送（幂等键已记录）。",
      confirmText: "确认发送"
    },
    dispatch: {
      title: "确认派工？",
      body: `<p>将把 <strong>${esc(proposal.itemTitle)}</strong> 派给 <strong>${esc(
        proposal.owner
      )}</strong>。</p>
        <p class="muted" style="margin-top:8px">${esc(proposal.impact)}</p>`,
      warning: "确认后工人会收到任务；同一任务今天不会重复派工。",
      confirmText: "确认派工"
    }
  }[proposal.kind];
  if (!config) return;

  const run = async () => {
    const receipt = await executeGoodsAction({
      kind: proposal.kind,
      itemId: proposal.itemId,
      channel: proposal.channel,
      script: proposal.script
    });
    if (!receipt) return false;
    closeDrawer();
    showGoodsReceiptDrawer(receipt);
    return true;
  };

  if (!confirmRequired(proposal.kind)) {
    run();
    return;
  }

  openModal({
    title: config.title,
    body: config.body,
    warning: config.warning,
    confirmText: config.confirmText,
    onConfirm: run
  });
}

async function executeGoodsAction(payload) {
  const res = await API.sendGoodsAction(payload);
  if (res.code !== 0) {
    toast(res.message || "处置失败，请重试");
    return null;
  }
  toast(
    payload.kind === "purchase"
      ? "采购申请草稿已生成"
      : payload.kind === "delivery"
      ? "交期说明已发送"
      : "派工已确认"
  );

  // 处置后刷新当前页，让货线指标和今日页同步收敛
  const page = document.body.dataset.page;
  if (page === "goods") await initGoods();
  if (page === "today") await initToday();
  return res.data;
}

function showGoodsReceiptDrawer(receipt) {
  const meta = GOODS_DRAWER_META[receipt.kind];
  const hint =
    receipt.kind === "purchase"
      ? "草稿不会自动下单，提交审批后才会进入采购流程。"
      : receipt.kind === "delivery"
      ? "同一工单今天不会重复发送；客户回复后可再做一次交期说明。"
      : "派工回执已记录，工人接单后状态会回写到货线。";

  openDrawer({
    title: meta ? meta.doneTitle : "处置已完成",
    sub: "回执已记录，今日页指标同步更新",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">${esc(receipt.status)}</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>处置时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>动作</span><strong>${esc(receipt.actionName)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">${esc(receipt.message)}</p>
        <p class="receipt-next">下一步：${esc(receipt.nextFollowUp)}。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("info", 15)}<div>${esc(
        hint
      )}</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="goods.html">去货线查看</a>
    `
  });
}

async function openGoodsReceiptDrawer(kind, itemId) {
  const res = await API.fetchGoodsReceipt(kind, itemId);
  if (res.code !== 0) {
    toast(res.message || "该事项今天还没有回执");
    return;
  }
  showGoodsReceiptDrawer(res.data);
}

/* ---------------- 事线（P3 可处置） ---------------- */

const APPROVAL_DRAWER_META = {
  approve: { title: "审批通过提案", doneTitle: "审批已通过" },
  reject: { title: "审批驳回提案", doneTitle: "审批已驳回" },
  remind: { title: "审批催办提案", doneTitle: "催办已发送" }
};

// 表格/列表内的事线处置入口，统一走全局点击代理
function approvalActionButton(kind, approvalId, label) {
  return `<button class="text-link" type="button" data-approval-action="propose" data-approval-kind="${esc(
    kind
  )}" data-approval-id="${esc(approvalId)}">${esc(label)}</button>`;
}

function approvalReceiptButton(kind, approvalId) {
  return `<button class="text-link muted" type="button" data-approval-action="receipt" data-approval-kind="${esc(
    kind
  )}" data-approval-id="${esc(approvalId)}">看回执</button>`;
}

async function initAffairs() {
  const res = await API.fetchApprovals();
  if (res.code !== 0) {
    toast("事线数据读取失败");
    return;
  }
  const items = res.data.items;
  const summary = res.data.summary;
  const openItems = items.filter((item) => !item.decided);
  const paymentTotal = openItems
    .filter((item) => item.type === "付款申请")
    .reduce((total, item) => total + item.amount, 0);

  $("#affairsMetrics").innerHTML = `
    <div class="metric">
      <div class="metric-label">${icon("clipboard", 13)}待我审批</div>
      <div class="metric-value tone-clay">${summary.pending}<small>个</small></div>
      <div class="metric-hint">逐单确认，不会自动过</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("clock", 13)}超 2 天</div>
      <div class="metric-value tone-rose">${summary.overTwoDays}<small>个</small></div>
      <div class="metric-hint">建议今天处理</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("check", 13)}今日已批</div>
      <div class="metric-value tone-blue">${summary.approvedToday}<small>个</small></div>
      <div class="metric-hint">含你今天手动通过的</div>
    </div>
    <div class="metric">
      <div class="metric-label">${icon("wallet", 13)}待付款金额</div>
      <div class="metric-value">${toWan(paymentTotal)}<small>万</small></div>
      <div class="metric-hint">未处置的付款申请</div>
    </div>
  `;

  $("#affairsTableBody").innerHTML = items
    .map((item) => {
      const status = item.decided
        ? `<span class="tag tag-blue">${esc(item.decision.status)}</span>`
        : item.reminded
        ? '<span class="tag tag-amber">今日已催</span>'
        : `<span class="tag ${item.urgent ? "tag-rose" : "tag-neutral"}">${esc(item.status)}</span>`;

      const actions = item.decided
        ? `<div class="cell-actions">${approvalReceiptButton(item.decision.kind, item.id)}</div>`
        : `<div class="cell-actions">
            <button class="text-link muted" type="button" data-approval-detail="${esc(
              item.id
            )}">详情</button>
            ${approvalActionButton("approve", item.id, "通过")}
            ${approvalActionButton("reject", item.id, "驳回")}
            ${approvalActionButton("remind", item.id, item.reminded ? "再催一次" : "催办")}
          </div>`;

      return `
      <tr data-approval="${esc(item.id)}">
        <td><div class="cell-main">${esc(item.id)}</div><div class="cell-sub">${esc(item.type)}</div></td>
        <td>${esc(item.title)}${item.urgent ? ' <span class="tag tag-rose">急</span>' : ""}</td>
        <td>${esc(item.submitter)}</td>
        <td class="amount">${fmtYuan(item.amount)}</td>
        <td>${esc(item.waiting)}</td>
        <td>${status}</td>
        <td>${actions}</td>
      </tr>
    `;
    })
    .join("");

  $("#affairsTableBody").onclick = (event) => {
    const btn = event.target.closest("[data-approval-detail]");
    if (btn) {
      openApprovalDrawer(btn.dataset.approvalDetail);
      return;
    }
  };
  $("#affairsTableBody").ondblclick = (event) => {
    const tr = event.target.closest("tr[data-approval]");
    if (tr) openApprovalDrawer(tr.dataset.approval);
  };

  // 今日处置记录：审批通过、驳回、催办回执都汇总在这里
  $("#affairsReceipts").innerHTML = res.data.receipts.length
    ? res.data.receipts
        .map(
          (row) => `
      <li>
        <div>
          <div class="mini-main">${esc(row.itemTitle)}</div>
          <div class="mini-sub">${esc(row.actionName)} · ${esc(row.receiptId)} · 今天 ${esc(
            row.sentAt
          )}</div>
        </div>
        <div class="mini-side">
          <span class="tag tag-blue">${esc(row.status)}</span>
          ${approvalReceiptButton(row.kind, row.approvalId)}
        </div>
      </li>
    `
        )
        .join("")
    : `<li>
        <div><div class="mini-main">今天还没有处置记录</div><div class="mini-sub">审批通过、驳回、催办后会在这里留下回执</div></div>
        <span class="tag tag-neutral">待处置</span>
      </li>`;

  // 常用建单不在本期范围，点击给出明确边界（用 onclick 避免重复绑定）
  $$("[data-affairs-action]").forEach((btn) => {
    btn.onclick = () => {
      toast(`${btn.dataset.affairsAction}草稿将在后续迭代开放`);
    };
  });
}

function openApprovalDrawer(approvalId) {
  const item = DB.approvals.find((approval) => approval.id === approvalId);
  if (!item) {
    toast("审批单不存在");
    return;
  }
  const decision = decisionFor(item.id);
  const remind = remindReceiptFor(item.id);
  const config = readConfig();
  const overLimit = config.approval.bossConfirm && item.amount > config.approval.limit;
  const largeNotice =
    overLimit && !decision
      ? `<div class="notice amber" style="margin-top:16px">${icon(
          "alert",
          15
        )}<div>金额 ${toWan(item.amount)} 万，超过限额 ${toWan(
          config.approval.limit
        )} 万，按当前配置需老板确认；通过时请在确认弹窗逐单拍板。</div></div>`
      : "";
  const stateNotice = decision
    ? `<div class="notice blue" style="margin-top:16px">${icon(
        "check",
        15
      )}<div>今天 ${esc(decision.sentAt)} 已${esc(decision.actionName)}，回执号 ${esc(
        decision.receiptId
      )}。</div></div>`
    : remind
    ? `<div class="notice amber" style="margin-top:16px">${icon(
        "clock",
        15
      )}<div>今天 ${esc(remind.sentAt)} 已催办过；仍未推进可继续催办或直接审批。</div></div>`
    : `<div class="notice" style="margin-top:16px">${icon("info", 15)}<div>${esc(
        item.note
      )}</div></div>`;

  const footer = decision
    ? `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
       <button class="btn btn-primary btn-sm" type="button" data-approval-action="receipt" data-approval-kind="${esc(
         decision.kind
       )}" data-approval-id="${esc(item.id)}">查看回执</button>`
    : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
       <button class="btn btn-ghost btn-sm" type="button" data-approval-action="propose" data-approval-kind="remind" data-approval-id="${esc(
         item.id
       )}">${remind ? "再催一次" : "催办"}</button>
       <button class="btn btn-primary btn-sm" type="button" data-approval-action="propose" data-approval-kind="approve" data-approval-id="${esc(
         item.id
       )}">${overLimit ? "通过并请老板确认" : "审批通过"}</button>`;

  openDrawer({
    title: item.title,
    sub: `${item.id} · ${item.type}`,
    body: `
      <div class="answer-metrics" style="margin-top:0">
        <div class="answer-metric">
          <div class="answer-metric-label">金额</div>
          <div class="answer-metric-value">${toWan(item.amount)} <small>万</small></div>
        </div>
        <div class="answer-metric">
          <div class="answer-metric-label">已等待</div>
          <div class="answer-metric-value">${esc(item.waiting)}</div>
        </div>
        <div class="answer-metric">
          <div class="answer-metric-label">当前节点</div>
          <div class="answer-metric-value" style="font-size:15px">${esc(item.node)}</div>
        </div>
      </div>

      ${stateNotice}
      ${largeNotice}

      <ul class="mini-list" style="margin-top:8px">
        <li><div><div class="mini-main">提交人</div></div><div class="mini-value" style="font-size:13px">${esc(
          item.submitter
        )}</div></li>
        <li><div><div class="mini-main">当前状态</div></div><div class="mini-value" style="font-size:13px">${esc(
          decision ? decision.status : item.status
        )}</div></li>
        <li><div><div class="mini-main">单号</div></div><div class="mini-value" style="font-size:13px">${esc(
          item.id
        )}</div></li>
      </ul>

      ${
        decision
          ? ""
          : `<div class="notice amber" style="margin-top:16px">${icon(
              "shield",
              15
            )}<div>审批通过、驳回、催办都会先出提案并二次确认；系统不会批量自动通过。</div></div>`
      }
    `,
    foot: footer
  });
}

/* ---------------- 事线提案 / 确认 / 回执 ---------------- */

async function openApprovalProposalDrawer(kind, approvalId) {
  const meta = APPROVAL_DRAWER_META[kind];
  openDrawer({
    title: meta ? meta.title : "审批提案",
    sub: "M2AI · 正在组装参数…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createApprovalProposal(kind, approvalId);
  if (res.code !== 0) {
    toast(res.message || "提案生成失败");
    closeDrawer();
    return;
  }
  renderApprovalProposal(res.data);
}

function renderApprovalProposal(proposal) {
  const meta = APPROVAL_DRAWER_META[proposal.kind];
  const fields = proposal.fields
    .map((item) => `<div><span>${esc(item.label)}</span><strong>${esc(item.value)}</strong></div>`)
    .join("");
  const scriptLabel = proposal.kind === "reject" ? "驳回理由（必填）" : "催办消息（可修改）";
  const scriptField = proposal.script
    ? `
      <div class="script-field">
        <label for="approvalProposalScript">${scriptLabel}</label>
        <textarea class="script-input" id="approvalProposalScript">${esc(proposal.script)}</textarea>
      </div>`
    : "";

  // 超限提示随配置限额变化，仍保留人工逐单拍板
  const largeNotice =
    proposal.kind === "approve" && proposal.largeAmount && !proposal.handled
      ? `<div class="notice amber" style="margin-top:12px">${icon(
          "alert",
          15
        )}<div>金额超过 ${toWan(
          proposal.limit
        )} 万，按当前配置需老板确认。本次仍需你在确认弹窗手动拍板，系统不会自动通过。</div></div>`
      : "";

  openDrawer({
    title: meta ? meta.title : "审批提案",
    sub: `${proposal.risk} · ${proposal.actionId}`,
    body: `
      ${
        proposal.handled
          ? `<div class="notice amber">${icon("alert", 15)}<div>该审批单今天 ${esc(
              proposal.lastHandledAt
            )} 已处置过，重复执行会返回同一张回执。建议直接看回执。</div></div>`
          : `<div class="notice">${icon("shield", 15)}<div>参数已补齐，未发现规则冲突。${esc(
              proposal.submitHint
            )}</div></div>`
      }

      <div class="proposal-grid" style="margin:16px 0 0">${fields}</div>
      ${scriptField}
      ${largeNotice}

      ${
        proposal.needsConfirm === false && !proposal.handled
          ? `<div class="notice blue" style="margin-top:12px">${icon(
              "info",
              15
            )}<div>当前配置已关闭该动作的二次确认，点击下方按钮会直接执行并生成回执。</div></div>`
          : ""
      }

      <div class="proposal-impact" style="margin:14px 0 0">
        ${icon("shield", 13)}
        <span>影响面：${esc(proposal.impact)}<br>幂等键：${esc(proposal.idempotency)}</span>
      </div>
    `,
    foot: proposal.handled
      ? `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
         <button class="btn btn-primary btn-sm" type="button" data-approval-action="receipt" data-approval-kind="${esc(
           proposal.receiptKind
         )}" data-approval-id="${esc(proposal.approvalId)}">查看回执</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
         <button class="btn btn-primary btn-sm" type="button" id="approvalProposalConfirm">${esc(
           proposal.confirmText
         )}</button>`
  });

  const confirmBtn = $("#approvalProposalConfirm");
  if (!confirmBtn) return;
  confirmBtn.onclick = () => {
    const scriptEl = $("#approvalProposalScript");
    const script = scriptEl ? scriptEl.value.trim() : "";
    if (scriptEl && !script) {
      toast(proposal.kind === "reject" ? "驳回理由不能为空" : "催办消息不能为空");
      return;
    }
    requestApprovalConfirm({ ...proposal, script });
  };
}

// 二次确认：审批类动作逐单人工拍板；配置关闭确认时直接执行
function requestApprovalConfirm(proposal) {
  const config = {
    approve: {
      title: "确认通过这张审批？",
      body: `<p>将通过 <strong>${esc(proposal.itemTitle)}</strong>（${esc(
        proposal.itemSub
      )}）。</p>
        <p class="muted" style="margin-top:8px">${esc(proposal.impact)}</p>`,
      warning: proposal.largeAmount
        ? `金额超过 ${toWan(proposal.limit)} 万，按当前配置需老板确认；本次由你在弹窗中手动拍板，系统不会自动通过。`
        : "通过后进入下一节点；系统不会批量自动通过，同一张单今天只留一个最终决定。",
      confirmText: proposal.largeAmount ? "确认通过并请老板确认" : "确认通过"
    },
    reject: {
      title: "确认驳回这张审批？",
      body: `<p>将驳回 <strong>${esc(proposal.itemTitle)}</strong>（${esc(
        proposal.itemSub
      )}）。</p>
        <p class="muted" style="margin-top:8px">驳回理由：${esc(proposal.script)}</p>`,
      warning: "驳回后提交人需补充材料；同一张单今天不会重复驳回。",
      confirmText: "确认驳回"
    },
    remind: {
      title: "确认发送催办？",
      body: `<p>将向 <strong>${esc(proposal.itemSub)}</strong> 的当前节点发送一条${esc(
        proposal.channel
      )}催办。</p>
        <p class="muted" style="margin-top:8px">${esc(proposal.script)}</p>`,
      warning: "催办只提醒当前节点，不改变审批结果；同一张单今天不会重复催办。",
      confirmText: "确认催办"
    }
  }[proposal.kind];
  if (!config) return;

  const run = async () => {
    const receipt = await executeApprovalAction({
      kind: proposal.kind,
      approvalId: proposal.approvalId,
      channel: proposal.channel,
      script: proposal.script
    });
    if (!receipt) return false;
    closeDrawer();
    showApprovalReceiptDrawer(receipt);
    return true;
  };

  if (!confirmRequired(proposal.kind)) {
    run();
    return;
  }

  openModal({
    title: config.title,
    body: config.body,
    warning: config.warning,
    confirmText: config.confirmText,
    onConfirm: run
  });
}

async function executeApprovalAction(payload) {
  const res = await API.sendApprovalAction(payload);
  if (res.code !== 0) {
    toast(res.message || "处置失败，请重试");
    return null;
  }
  toast(
    payload.kind === "approve"
      ? "审批已通过"
      : payload.kind === "reject"
      ? "审批已驳回"
      : "催办已发送"
  );

  // 处置后刷新当前页，让事线指标和今日页同步收敛
  const page = document.body.dataset.page;
  if (page === "affairs") await initAffairs();
  if (page === "today") await initToday();
  return res.data;
}

function showApprovalReceiptDrawer(receipt) {
  const meta = APPROVAL_DRAWER_META[receipt.kind];
  const hint =
    receipt.kind === "approve"
      ? "正式版会把审批结果回写 OA；本原型只记录本地回执。"
      : receipt.kind === "reject"
      ? "驳回理由会随通知发给提交人，提交人补充材料后可重新提交。"
      : "同一张单今天不会重复催办；如仍未推进，可明天再催。";

  openDrawer({
    title: meta ? meta.doneTitle : "处置已完成",
    sub: "回执已记录，今日页指标同步更新",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">${esc(receipt.status)}</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>处置时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>动作</span><strong>${esc(receipt.actionName)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">${esc(receipt.message)}</p>
        <p class="receipt-next">下一步：${esc(receipt.nextFollowUp)}。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("info", 15)}<div>${esc(
        hint
      )}</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="affairs.html">去事线查看</a>
    `
  });
}

async function openApprovalReceiptDrawer(kind, approvalId) {
  const res = await API.fetchApprovalReceipt(kind, approvalId);
  if (res.code !== 0) {
    toast(res.message || "该审批单今天还没有回执");
    return;
  }
  showApprovalReceiptDrawer(res.data);
}

/* ---------------- 问一句 ---------------- */

const chatState = {
  busy: false,
  context: {},
  seq: 0,
  proposals: new Map()
};

function welcomeAnswer() {
  // 欢迎卡按当前未处置量展示，三条线处置后同步收敛
  const remaining = remainingGoods();
  const remainingChase = Math.max(0, DB.summary.todayChase - chasedCount());
  const approvals = remainingApprovals().length;
  return {
    kind: "today",
    conclusion: `早上好，${DB.meta.user}。今天还有 ${remainingChase} 家客户需要催款，逾期合计 ${toWan(
      DB.summary.overdueTotal
    )} 万；另有 ${remaining.delayedOrders.length} 个工单延期、${approvals} 个审批待办。你可以直接问，也可以说“帮我催一下华东”。`,
    metrics: [
      { label: "今日应催", value: `${remainingChase} 家` },
      { label: "延期工单", value: `${remaining.delayedOrders.length} 个` },
      { label: "待审批", value: `${approvals} 个` }
    ],
    basis: "样例数据；正式版接入 ERP / OA 只读接口。",
    risk: "",
    riskTone: "amber",
    details:
      "能查：应收、库存、工单、审批。能办：催款、采购申请草稿、交期说明、派工、审批通过/驳回/催办；都会先出提案，由你确认后执行并记录回执。",
    actions: [
      { label: "华东还欠多少", kind: "ask", query: "华东还欠多少" },
      { label: "库存还够吗", kind: "ask", query: "库存还够吗" },
      { label: "审批卡在哪", kind: "ask", query: "审批卡在哪" }
    ]
  };
}

function initAssistant() {
  const stream = $("#chatStream");
  appendAssistantCard(welcomeAnswer());
  updateContextTags();

  $("#chatForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const input = $("#chatInput");
    sendChat(input.value);
    input.value = "";
  });

  // 对话内所有操作：提案、详情、继续追问、取消与回执
  stream.addEventListener("click", (event) => {
    const chatAction = event.target.closest("[data-chat-action]");
    if (chatAction) {
      const kind = chatAction.dataset.chatAction;
      if (kind === "proposal") createInlineProposal(chatAction.dataset.id);
      if (kind === "detail") openCustomerDrawer(chatAction.dataset.id);
      if (kind === "ask") sendChat(chatAction.dataset.query);
      return;
    }

    const confirmEl = event.target.closest("[data-proposal-confirm]");
    if (confirmEl) {
      confirmInlineProposal(confirmEl.dataset.proposalConfirm);
      return;
    }

    const cancelEl = event.target.closest("[data-proposal-cancel]");
    if (cancelEl) {
      cancelInlineProposal(cancelEl.dataset.proposalCancel);
      return;
    }

    const receiptEl = event.target.closest("[data-receipt-ask]");
    if (receiptEl) sendChat(receiptEl.dataset.receiptAsk);
  });

  // 建议问题与提示条
  document.addEventListener("click", (event) => {
    const askEl = event.target.closest("[data-chat-ask]");
    if (askEl) sendChat(askEl.dataset.chatAsk);
  });

  // 支持从今日页/钱线带问题进入
  const preset = new URLSearchParams(window.location.search).get("q");
  if (preset) {
    $("#chatInput").value = preset;
    sendChat(preset);
  }
}

function scrollChat() {
  const stream = $("#chatStream");
  if (stream) stream.scrollTop = stream.scrollHeight;
}

function appendUserMsg(text) {
  const el = document.createElement("div");
  el.className = "msg user";
  el.innerHTML = `
    <div class="msg-body">
      <div class="bubble-user">${esc(text)}</div>
      <div class="msg-meta">${DB.meta.user} · ${chatTime()}</div>
    </div>
    <span class="msg-avatar">${icon("user", 15)}</span>
  `;
  $("#chatStream").appendChild(el);
  scrollChat();
}

function appendAssistantCard(answer) {
  const el = document.createElement("div");
  el.className = "msg";
  el.innerHTML = `
    <span class="msg-avatar">${icon("sparkles", 15)}</span>
    <div class="msg-body">${answerCardHtml(answer)}</div>
  `;
  $("#chatStream").appendChild(el);
  scrollChat();
}

function appendLoadingMsg() {
  const el = document.createElement("div");
  el.className = "msg";
  el.innerHTML = `
    <span class="msg-avatar">${icon("sparkles", 15)}</span>
    <div class="msg-body">
      <div class="answer-card">
        <div class="meta-line" style="margin-top:0">
          <span class="spinner dark"></span>
          <span>正在查数据…</span>
        </div>
      </div>
    </div>
  `;
  $("#chatStream").appendChild(el);
  scrollChat();
  return el;
}

function answerCardHtml(answer) {
  const metrics = (answer.metrics || [])
    .map(
      (item) => `
      <div class="answer-metric">
        <div class="answer-metric-label">${esc(item.label)}</div>
        <div class="answer-metric-value">${esc(item.value)}</div>
      </div>
    `
    )
    .join("");

  const actions = (answer.actions || [])
    .map((action) => {
      if (action.kind === "link") {
        return `<a class="text-link" href="${esc(action.href)}">${esc(action.label)} ${icon(
          "arrow",
          13
        )}</a>`;
      }
      if (action.kind === "detail") {
        return `<button class="text-link muted" type="button" data-chat-action="detail" data-id="${esc(
          action.customerId
        )}">${esc(action.label)}</button>`;
      }
      if (action.kind === "proposal") {
        return `<button class="btn btn-primary btn-sm" type="button" data-chat-action="proposal" data-id="${esc(
          action.customerId
        )}">${esc(action.label)}</button>`;
      }
      // 货线处置：与货线页面共用同一套提案/回执抽屉
      if (action.kind === "goodsAction") {
        return `<button class="btn btn-primary btn-sm" type="button" data-goods-action="propose" data-goods-kind="${esc(
          action.goodsKind
        )}" data-goods-id="${esc(action.itemId)}">${esc(action.label)}</button>`;
      }
      if (action.kind === "goodsReceipt") {
        return `<button class="text-link muted" type="button" data-goods-action="receipt" data-goods-kind="${esc(
          action.goodsKind
        )}" data-goods-id="${esc(action.itemId)}">${esc(action.label)}</button>`;
      }
      // 事线处置：审批通过与催办复用同一套提案/回执抽屉
      if (action.kind === "approvalAction") {
        return `<button class="btn btn-primary btn-sm" type="button" data-approval-action="propose" data-approval-kind="${esc(
          action.approvalKind
        )}" data-approval-id="${esc(action.approvalId)}">${esc(action.label)}</button>`;
      }
      if (action.kind === "approvalReceipt") {
        return `<button class="text-link muted" type="button" data-approval-action="receipt" data-approval-kind="${esc(
          action.approvalKind
        )}" data-approval-id="${esc(action.approvalId)}">${esc(action.label)}</button>`;
      }
      // 生产 / 委外处置：与生产页共用同一套提案与回执抽屉
      if (action.kind === "prodAction") {
        return `<button class="btn btn-primary btn-sm" type="button" data-prod-action="propose" data-prod-kind="${esc(
          action.prodKind
        )}" data-prod-id="${esc(action.itemId)}" data-prod-step="${esc(action.step || "")}">${esc(
          action.label
        )}</button>`;
      }
      if (action.kind === "prodReceipt") {
        return `<button class="text-link muted" type="button" data-prod-action="receipt" data-prod-kind="${esc(
          action.prodKind
        )}" data-prod-id="${esc(action.itemId)}" data-prod-step="${esc(
          action.step || ""
        )}">${esc(action.label)}</button>`;
      }
      // 图纸处置：发放 / 回收，与图纸页共用同一套提案与回执抽屉
      if (action.kind === "docAction") {
        return `<button class="btn btn-primary btn-sm" type="button" data-doc-action="propose" data-doc-kind="${esc(
          action.docKind
        )}" data-doc-id="${esc(action.itemId)}">${esc(action.label)}</button>`;
      }
      // 库存处置：发起盘点 / 差异调账 / 对账确认
      if (action.kind === "invAction") {
        return `<button class="btn btn-primary btn-sm" type="button" data-inv-action="propose" data-inv-kind="${esc(
          action.invKind
        )}" data-inv-id="${esc(action.itemId)}">${esc(action.label)}</button>`;
      }
      return `<button class="text-link" type="button" data-chat-action="ask" data-query="${esc(
        action.query
      )}">${esc(action.label)}</button>`;
    })
    .join("");

  return `
    <div class="answer-card">
      <p class="answer-conclusion">${esc(answer.conclusion)}</p>
      ${metrics ? `<div class="answer-metrics">${metrics}</div>` : ""}
      ${answer.basis ? `<div class="meta-line">${icon("info", 13)}<span>${esc(answer.basis)}</span></div>` : ""}
      ${
        answer.risk
          ? `<div class="risk-note ${answer.riskTone === "amber" ? "amber" : ""}">${icon(
              "alert",
              13
            )}<span>${esc(answer.risk)}</span></div>`
          : ""
      }
      ${
        answer.details
          ? `<details class="answer-details"><summary>口径与依据</summary><p>${esc(
              answer.details
            )}</p></details>`
          : ""
      }
      ${actions ? `<div class="answer-actions">${actions}</div>` : ""}
    </div>
  `;
}

async function sendChat(text) {
  const question = String(text || "").trim();
  if (!question || chatState.busy) return;

  chatState.busy = true;
  setChatDisabled(true);

  appendUserMsg(question);
  const loading = appendLoadingMsg();

  try {
    const res = await API.askAssistant(question, chatState.context);
    loading.remove();
    if (res.code !== 0) {
      toast(res.message || "暂时无法回答");
      return;
    }
    if (res.data.customerId) chatState.context.customerId = res.data.customerId;
    appendAssistantCard(res.data);
    updateContextTags();
  } finally {
    chatState.busy = false;
    setChatDisabled(false);
    const input = $("#chatInput");
    if (input) input.focus();
  }
}

function setChatDisabled(disabled) {
  const input = $("#chatInput");
  const send = $(".chat-send");
  if (input) input.disabled = disabled;
  if (send) send.disabled = disabled;
}

async function createInlineProposal(customerId) {
  if (chatState.busy) return;
  chatState.busy = true;
  setChatDisabled(true);
  const loading = appendLoadingMsg();

  try {
    const res = await API.createDunningProposal(customerId);
    loading.remove();
    if (res.code !== 0) {
      toast(res.message || "提案生成失败");
      return;
    }
    chatState.context.customerId = customerId;
    updateContextTags();
    appendProposalMsg(res.data);
  } finally {
    chatState.busy = false;
    setChatDisabled(false);
  }
}

function appendProposalMsg(proposal) {
  const pid = `p${++chatState.seq}`;
  chatState.proposals.set(pid, proposal);

  const el = document.createElement("div");
  el.className = "msg";
  el.innerHTML = `
    <span class="msg-avatar">${icon("shield", 15)}</span>
    <div class="msg-body">
      <div class="proposal-card" data-pid="${pid}">
        <div class="proposal-head">
          <div>
            <h4 class="proposal-title">催款提案</h4>
            <p class="proposal-sub">${esc(proposal.risk)} · ${esc(proposal.actionId)}</p>
          </div>
          <span class="tag tag-clay">待确认</span>
        </div>

        <div class="proposal-grid">
          <div><span>对象</span><strong>${esc(proposal.customerName)} · ${esc(
    proposal.contact
  )}</strong></div>
          <div><span>应收 / 逾期</span><strong>${toWan(proposal.receivable)} 万 / ${toWan(
    proposal.overdue
  )} 万</strong></div>
          <div><span>逾期</span><strong>${proposal.overdueDays} 天</strong></div>
          <div><span>账期</span><strong>${esc(proposal.terms)}</strong></div>
          <div><span>渠道</span><strong>${esc(proposal.channel)}</strong></div>
          <div><span>影响面</span><strong>1 个客户 · 1 条消息</strong></div>
        </div>

        <div class="proposal-script">${esc(proposal.script)}</div>

        <div class="proposal-impact">
          ${icon("shield", 13)}
          <span>发送后不可撤回；幂等键：${esc(proposal.idempotency)}</span>
        </div>

        ${
          proposal.alreadyChased
            ? `<div class="proposal-impact" style="color:var(--amber-deep)">${icon(
                "alert",
                13
              )}<span>今天 ${esc(proposal.lastSentAt)} 已发送过一次，再发可能打扰对方。</span></div>`
            : ""
        }

        <div class="proposal-actions">
          <span class="metric-hint">人保留最终确认权</span>
          <button class="text-link muted" type="button" data-proposal-cancel="${pid}">取消</button>
          <button class="btn btn-primary btn-sm" type="button" data-proposal-confirm="${pid}">确认发送</button>
        </div>
      </div>
    </div>
  `;
  $("#chatStream").appendChild(el);
  scrollChat();
}

function cancelInlineProposal(pid) {
  const card = document.querySelector(`.proposal-card[data-pid="${pid}"]`);
  if (!card) return;
  card.classList.add("proposal-cancelled");
  const tag = card.querySelector(".proposal-head .tag");
  if (tag) {
    tag.className = "tag tag-neutral";
    tag.textContent = "已取消";
  }
  const actions = card.querySelector(".proposal-actions");
  if (actions) actions.innerHTML = '<span class="metric-hint">已取消，未发送</span>';
}

function confirmInlineProposal(pid) {
  const proposal = chatState.proposals.get(pid);
  const card = document.querySelector(`.proposal-card[data-pid="${pid}"]`);
  if (!proposal || !card) return;

  const run = async () => {
    const receipt = await executeDunning({
      customerId: proposal.customerId,
      channel: proposal.channel,
      script: proposal.script
    });
    if (!receipt) return false;

    card.classList.add("proposal-cancelled");
    const tag = card.querySelector(".proposal-head .tag");
    if (tag) {
      tag.className = "tag tag-blue";
      tag.textContent = "已执行";
    }
    const actions = card.querySelector(".proposal-actions");
    if (actions) {
      actions.innerHTML = `<span class="metric-hint">已于今天 ${esc(
        receipt.sentAt
      )} 发送，回执 ${esc(receipt.receiptId)}</span>`;
    }
    appendReceiptMsg(receipt);
    return true;
  };

  // 配置关闭催款二次确认时，对话内提案直接执行
  if (!confirmRequired("dunning")) {
    run();
    return;
  }

  openModal({
    title: "确认发送催款消息？",
    body: `
      <p>将向 <strong>${esc(proposal.customerName)}</strong>（${esc(
      proposal.contact
    )}）发送一条${esc(proposal.channel)}消息。</p>
      <p class="muted" style="margin-top:8px">应收 ${toWan(proposal.receivable)} 万，其中逾期 ${toWan(
      proposal.overdue
    )} 万。</p>
    `,
    warning: "发送后不可撤回；同一客户今天不会重复发送（幂等键已记录）。",
    confirmText: "确认发送",
    onConfirm: run
  });
}

function appendReceiptMsg(receipt) {
  const el = document.createElement("div");
  el.className = "msg";
  el.innerHTML = `
    <span class="msg-avatar">${icon("check", 15)}</span>
    <div class="msg-body">
      <div class="receipt-card">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h4 class="receipt-title">已发送</h4>
            <p class="receipt-sub">${esc(receipt.receiptId)} · 回执已记录</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>发送时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>渠道</span><strong>${esc(receipt.channel)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">下一步：${esc(
          receipt.nextFollowUp
        )} 再跟进。你可以问“${esc(receipt.customerName)}回了吗”。</p>
        <div class="answer-actions" style="margin-top:12px;padding-top:10px">
          <button class="text-link" type="button" data-receipt-ask="${esc(
            receipt.customerName
          )}回了吗">问回执</button>
          <a class="text-link muted" href="money.html?customer=${encodeURIComponent(
            receipt.customerId
          )}">看客户详情</a>
        </div>
      </div>
    </div>
  `;
  $("#chatStream").appendChild(el);
  scrollChat();
}

function updateContextTags() {
  const holder = $("#contextTags");
  if (!holder) return;
  const customer = DB.customers.find((item) => item.id === chatState.context.customerId);
  holder.innerHTML = `
    <span class="tag">问一句</span>
    <span class="tag">${customer ? esc(customer.name) : "未指定客户"}</span>
  `;
}

/* ---------------- 配置页：规则与开关 ---------------- */

// 动作配置的展示顺序
const SETTINGS_ACTION_KEYS = [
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
];

// 当前已保存的配置，用于区分“默认值 / 当前生效 / 本次编辑”
let settingsSavedConfig = null;

// 每个动作对应的页面位置、管辖范围与示例，配置页直接展示给客户看
const ACTION_GUIDES = {
  dunning: {
    page: "钱线 · 催款提案",
    governs: "管的是：催款消息的风险标签，以及点发送前是否再弹一次确认框。",
    example: (on) =>
      on
        ? "二次确认开着：点「确认发送」先弹确认框，写明客户、渠道与金额，并提示发送后不可撤回。"
        : "二次确认关着：点「直接发送」跳过确认框，直接发送并弹出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  purchase: {
    page: "货线 · 缺料清单",
    governs: "管的是：生成采购草稿前，是否停下来让你核对物料、缺口数量与供应商。",
    example: (on) =>
      on
        ? "二次确认开着：点「生成草稿」先弹确认框，列明物料、缺口与供应商，只生成草稿不下单。"
        : "二次确认关着：点「直接生成草稿」立即出回执，不再弹确认框。",
    defaultNote: "默认：L1 · 草稿与建议，需要二次确认"
  },
  delivery: {
    page: "货线 · 延期工单",
    governs: "管的是：给客户发交期说明前，是否再确认一遍收件人与说明内容。",
    example: (on) =>
      on
        ? "二次确认开着：点「确认发送」先弹确认框，写明客户、工单与新交期。"
        : "二次确认关着：点「直接发送」立即发出交期说明并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  dispatch: {
    page: "货线 · 待派工",
    governs: "管的是：把任务派给工人前，是否确认负责人、人数与完成时间。",
    example: (on) =>
      on
        ? "二次确认开着：点「确认派工」先弹确认框，写明负责人、人数与要求完成时间。"
        : "二次确认关着：点「直接派工」立即生成派工回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  approve: {
    page: "事线 · 待我审批",
    governs: "管的是：审批通过前是否二次确认；超限时主按钮会变成“通过并请老板确认”。",
    example: (on) =>
      on
        ? "二次确认开着：点「审批通过」先弹确认框，写明单据、金额与进入的下一节点。"
        : "二次确认关着：点「直接通过」立即进入下一节点并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  reject: {
    page: "事线 · 待我审批",
    governs: "管的是：驳回前是否再确认一次理由，避免误驳回。",
    example: (on) =>
      on
        ? "二次确认开着：点「驳回」先弹确认框，展示驳回理由后再执行。"
        : "二次确认关着：点「直接驳回」立即退回提交人并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  remind: {
    page: "事线 · 待我审批",
    governs: "管的是：给当前审批节点发催办前，是否再确认一次对象与话术。",
    example: (on) =>
      on
        ? "二次确认开着：点「催办」先弹确认框，写明单据与当前节点。"
        : "二次确认关着：点「直接催办」立即发出并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  reportWork: {
    page: "生产 · 工序进度",
    governs: "管的是：工序报工前是否核对数量、良品、不良与投入工时；报工会进入当班工时和进度。",
    example: (on) =>
      on
        ? "二次确认开着：点「报工」先弹确认框，列明 WO-2401 焊接、本次 18 件、良品 17、不良 1、工时 4.0h。"
        : "二次确认关着：点「直接报工」立即记录并出回执，不再弹框。",
    defaultNote: "默认：L1 · 草稿与建议，需要二次确认"
  },
  expediteWork: {
    page: "生产 · 工序进度",
    governs: "管的是：卡点工序催办前，是否确认责任人、卡点原因与反馈时限。",
    example: (on) =>
      on
        ? "二次确认开着：点「催办卡点」先弹确认框，把卡了 26 小时、卡在焊接、找李伟写清楚。"
        : "二次确认关着：点「直接协调」立即发出催办并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  handleException: {
    page: "生产 · 异常与良率",
    governs: "管的是：异常处置指令发出前，是否核对影响工单、责任人与处置方案。",
    example: (on) =>
      on
        ? "二次确认开着：点「处置异常」先弹确认框，写明 EX-1101 影响 WO-2401 焊接、返修 8 件、转李伟。"
        : "二次确认关着：点「直接处置」立即下发指令并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  issueMaterial: {
    page: "委外 · 外协单",
    governs: "管的是：外协发料前，是否确认供应商、发料数量与要求回厂日。",
    example: (on) =>
      on
        ? "二次确认开着：点「发料确认」先弹确认框，写明 OS-2402 宏远金属、60 件、11-13 回厂。"
        : "二次确认关着：点「直接发料」立即生成发料单并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  acceptReturn: {
    page: "委外 · 外协单",
    governs: "管的是：回厂验收结论是否二次确认；结论会按容许不良率自动给出“可让步接收 / 建议退回返工”。",
    example: (on) =>
      on
        ? "二次确认开着：点「回厂验收」先弹确认框，写明 OS-2401 回厂 120 件、不良 3 件（2.5%）、结论“建议退回返工”。"
        : "二次确认关着：点「直接验收」立即记录结论并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  settleOutsource: {
    page: "委外 · 外协对账",
    governs: "管的是：发起外协对账前是否二次确认；只发起对账，不直接付款。",
    example: (on) =>
      on
        ? "二次确认开着：点「发起对账」先弹确认框，写明 OS-2404 华彩喷涂、1.24 万、良品 79 件。"
        : "二次确认关着：点「直接发起对账」立即生成对账单并出回执。",
    defaultNote: "默认：L3 · 关键动作，需要二次确认"
  },
  adjustStaff: {
    page: "委外 · 外派人员",
    governs: "管的是：外派人员未到岗时，联系与调班处理是否再确认一次。",
    example: (on) =>
      on
        ? "二次确认开着：点「联系到岗」先弹确认框，写明刘洋、宏远金属、未到岗 0/8 小时。"
        : "二次确认关着：点「直接处理」立即记录并安排跟进。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  issueDrawing: {
    page: "图纸 · 图纸台账",
    governs: "管的是：图纸发放前是否核对版本、关联工单或外协单、份数与签收人；发放后旧版自动作废。",
    example: (on) =>
      on
        ? "二次确认开着：点「发放」先弹确认框，写明 DW-1002 底座焊接图 V2、关联 WO-2412 / OS-2402、2 份、签收人周岚。"
        : "二次确认关着：点「直接发放」立即写入发放记录并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  reclaimDrawing: {
    page: "图纸 · 图纸台账",
    governs: "管的是：旧版图纸回收前是否确认份数、持有人与回收原因；回收后旧版归档，不再留在现场。",
    example: (on) =>
      on
        ? "二次确认开着：点「回收」先弹确认框，写明 DW-1003 传动组件图被 V2 替代、王强手上 2 份。"
        : "二次确认关着：点「直接回收」立即登记并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  startStocktake: {
    page: "库存 · 盘点与对账",
    governs: "管的是：发起盘点前是否确认物料、批次、库位与盘点人；发起后进入实盘录入，不直接改账。",
    example: (on) =>
      on
        ? "二次确认开着：点「发起盘点」先弹确认框，写明 SC-1104 B-207 包装膜、库位与盘点人。"
        : "二次确认关着：点「直接发起」立即生成盘点单并出回执。",
    defaultNote: "默认：L2 · 单对象确认，需要二次确认"
  },
  adjustStock: {
    page: "库存 · 盘点与对账",
    governs: "管的是：盘点差异调账前是否确认账面、实盘、差异与调后数量；调账会改批次数量，库值与对账差异一起变。",
    example: (on) =>
      on
        ? "二次确认开着：点「差异调账」先弹确认框，写明 SC-1101 A-102 账面 50、实盘 46、差异 -4，调后 116。"
        : "二次确认关着：点「直接调账」立即改批次数量并出回执。",
    defaultNote: "默认：L3 · 关键动作，需要二次确认"
  },
  reconcileStock: {
    page: "库存 · 盘点与对账",
    governs: "管的是：库存对账确认前是否再看一眼库存账、财务账与差异；差异超过容许值会标“需追查”。",
    example: (on) =>
      on
        ? "二次确认开着：点「确认对账」先弹确认框，写明库存账、财务账、差异与对账结论。"
        : "二次确认关着：点「直接确认」立即锁定本月对账并出回执。",
    defaultNote: "默认：L3 · 关键动作，需要二次确认"
  }
};

// 今日页指标样例：用固定数据让客户一眼看到开关效果
const TODAY_METRIC_META = [
  { key: "receivable", label: "应收余额", value: () => `${toWan(DB.summary.receivableTotal)} 万` },
  { key: "overdue", label: "逾期金额", value: () => `${toWan(DB.summary.overdueTotal)} 万` },
  { key: "dueChase", label: "今日应催", value: () => `${DB.summary.todayChase} 家` },
  { key: "collected", label: "本周已回款", value: () => `${toWan(DB.summary.weekCollected)} 万` }
];

const ROLE_SHORT = { boss: "老板", finance: "财务", sales: "销售", ops: "运营" };

const ROLE_EXAMPLES = {
  boss: "用老板身份点生产、委外、图纸、库存、钱线、货线、事线：19 个动作都能发起；超限审批、外协结算与库存调账仍由本人逐单拍板。",
  finance: "用财务身份点事线 8.20 万审批：会被限额拦住，要求转交老板；外协对账结算、盘点调账与库存对账可发起，报工、工序催办与图纸发放没有权限。",
  sales: "用销售身份点事线审批：会被拦下；点钱线催款、货线延期说明仍可正常发起。",
  ops: "用运营身份点库存对账：会被拦下；报工、工序催办、异常处置、外协发料验收、外派在岗、图纸发放回收、发起盘点都可正常发起。"
};

// 统计可见指标数量
function visibleMetricCount(config) {
  return TODAY_METRIC_META.filter((metric) => config.today[metric.key] !== false).length;
}

// 对比两套配置，返回可用于“保存前影响面”的差异清单
function configChangeList(current, base) {
  const changes = [];
  const push = (label, from, to, pages) => {
    if (String(from) !== String(to)) changes.push({ label, from, to, pages });
  };

  push(
    "审批限额",
    `${toWan(base.approval.limit)} 万`,
    `${toWan(current.approval.limit)} 万`,
    "事线审批抽屉、审批按钮文案"
  );
  push(
    "超限需老板确认",
    base.approval.bossConfirm ? "开启" : "关闭",
    current.approval.bossConfirm ? "开启" : "关闭",
    "事线审批抽屉"
  );

  SETTINGS_ACTION_KEYS.forEach((key) => {
    const before = base.actions[key] || DEFAULT_CONFIG.actions[key];
    const after = current.actions[key] || DEFAULT_CONFIG.actions[key];
    if (before.risk !== after.risk) {
      push(
        `${ACTION_CATALOG[key].name} · 风险等级`,
        (RISK_LEVELS[before.risk] || RISK_LEVELS.L2).label,
        (RISK_LEVELS[after.risk] || RISK_LEVELS.L2).label,
        "对应提案抽屉的风险标签"
      );
    }
    if ((before.confirm !== false) !== (after.confirm !== false)) {
      push(
        `${ACTION_CATALOG[key].name} · 二次确认`,
        before.confirm !== false ? "需要" : "免确认",
        after.confirm !== false ? "需要" : "免确认",
        "对应动作的确认弹窗"
      );
    }
  });

  push(
    "角色模板",
    ROLE_TEMPLATES[base.role].name,
    ROLE_TEMPLATES[current.role].name,
    "所有页面的动作权限"
  );
  push(
    "催款渠道",
    DUNNING_CHANNELS[base.dunning.channel].name,
    DUNNING_CHANNELS[current.dunning.channel].name,
    "钱线催款提案、问一句催款卡、回执"
  );
  if (base.dunning.template !== current.dunning.template) {
    push("催款话术", "原模板", "已自定义", "钱线催款提案、问一句催款卡、回执");
  }

  TODAY_METRIC_META.forEach((metric) => {
    const before = base.today[metric.key] !== false;
    const after = current.today[metric.key] !== false;
    if (before !== after) {
      push(
        `今日页 · ${metric.label}`,
        before ? "显示" : "隐藏",
        after ? "显示" : "隐藏",
        "今日页指标带"
      );
    }
  });

  push(
    "生产良率预警线",
    `${base.production.yieldAlert}%`,
    `${current.production.yieldAlert}%`,
    "生产页工序标红、良率统计、异常处置提案"
  );
  push(
    "外协验收容许不良率",
    `${base.outsourcing.acceptTolerance}%`,
    `${current.outsourcing.acceptTolerance}%`,
    "委外回厂验收结论、对账前置判断"
  );
  push(
    "库存对账容许差异",
    `${fmtYuan(base.inventory.valueTolerance)} 元`,
    `${fmtYuan(current.inventory.valueTolerance)} 元`,
    "库存页对账结论、今日页「图纸与库存」卡片对账差"
  );

  return changes;
}

// 按当前表单值预览催款话术，不写库
function previewDunningScript(template) {
  const customer = DB.customers[0];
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
  return String(template || "").replace(/\{(\w+)\}/g, (match, key) =>
    values[key] != null ? String(values[key]) : match
  );
}

function settingsRiskOptions(current) {
  return Object.keys(RISK_LEVELS)
    .map(
      (level) =>
        `<option value="${level}" ${level === current ? "selected" : ""}>${esc(
          RISK_LEVELS[level].label
        )}</option>`
    )
    .join("");
}

// 动作规则卡：写清管什么、改了会怎样、默认值是什么
function actionRuleHtml(key, row) {
  const guide = ACTION_GUIDES[key];
  const def = DEFAULT_CONFIG.actions[key];
  const changed = row.risk !== def.risk || (row.confirm !== false) !== (def.confirm !== false);
  return `
    <div class="rule-card" data-rule="${esc(key)}">
      <div class="rule-head">
        <div>
          <div class="rule-title">${esc(ACTION_CATALOG[key].name)}<span class="rule-page">${esc(
    guide.page
  )}</span></div>
          <p class="rule-governs">${esc(guide.governs)}</p>
        </div>
        <span class="diff-badge" ${changed ? "" : "hidden"}>已改自默认</span>
      </div>
      <div class="rule-controls">
        <label class="rule-control">风险等级
          <select class="select settings-select" data-risk-key="${esc(key)}" aria-label="${esc(
    ACTION_CATALOG[key].name
  )}风险等级">
            ${settingsRiskOptions(row.risk)}
          </select>
        </label>
        <label class="switch-row compact" for="confirm-${esc(key)}">
          <input type="checkbox" id="confirm-${esc(key)}" data-confirm-key="${esc(key)}" ${
    row.confirm !== false ? "checked" : ""
  }>
          <span class="switch" aria-hidden="true"></span>
          <span class="switch-text">${row.confirm !== false ? "需要二次确认" : "免二次确认"}</span>
        </label>
      </div>
      <p class="rule-example" data-example-for="${esc(key)}">风险标签显示为「${esc(
    (RISK_LEVELS[row.risk] || RISK_LEVELS.L2).label
  )}」。${esc(guide.example(row.confirm !== false))}</p>
      <p class="rule-default">${esc(guide.defaultNote)}</p>
    </div>
  `;
}

function renderActionRules(config) {
  const groups = {
    money: ["dunning"],
    approval: ["approve", "reject", "remind"],
    goods: ["purchase", "delivery", "dispatch"],
    prod: ["reportWork", "expediteWork", "handleException"],
    os: ["issueMaterial", "acceptReturn", "settleOutsource", "adjustStaff"],
    doc: ["issueDrawing", "reclaimDrawing"],
    inv: ["startStocktake", "adjustStock", "reconcileStock"]
  };
  Object.keys(groups).forEach((holder) => {
    const el = $(`#${holder}ActionRules`);
    if (!el) return;
    el.innerHTML = groups[holder]
      .map((key) => actionRuleHtml(key, config.actions[key] || DEFAULT_CONFIG.actions[key]))
      .join("");
  });
}

// 限额实时试算：哪些待批单会变成超限，按钮文案怎么变
function renderLimitPreview(config) {
  const limit = Number(config.approval.limit) || 0;
  $("#limitPreview").textContent = `${toWan(limit)} 万`;
  $("#limitValuePreview").textContent = `${toWan(limit)} 万`;

  const pending = DB.approvals.filter((item) => !decisionFor(item.id) && item.amount > limit);
  const countEl = $("#limitCount");
  countEl.textContent = `${pending.length} 张超限`;
  countEl.className = `tag ${pending.length ? "tag-amber" : "tag-neutral"}`;
  $("#limitOrderList").innerHTML = pending.length
    ? pending
        .map(
          (item) =>
            `<li><span class="limit-order-main">${esc(item.id)} · ${esc(
              item.title
            )}</span><span class="limit-order-amount">${toWan(item.amount)} 万</span></li>`
        )
        .join("")
    : `<li class="limit-order-empty">当前没有超过 ${toWan(limit)} 万的待批单</li>`;

  const overCopy = config.approval.bossConfirm;
  const overSample = $("#overApproveSample");
  overSample.textContent = overCopy ? "通过并请老板确认" : "审批通过";
  overSample.classList.toggle("is-off", !overCopy);
  $("#normalApproveSample").textContent = "审批通过";
  $("#limitImpactHint").textContent = overCopy
    ? `超限单的主按钮会变成“通过并请老板确认”；非老板角色会被直接拦下，要求转交老板。`
    : "超限确认已关闭：所有单据的主按钮都是“审批通过”，非老板角色也不会被限额拦住。";
}

// 判定参数预览：良率预警线与外协验收容许不良率
function renderThresholdPreview(config) {
  const low = [];
  DB.production.orders.forEach((order) => {
    order.steps.forEach((step) => {
      if (step.yieldRate != null && step.yieldRate < config.production.yieldAlert) {
        low.push(`${order.id} ${step.name} ${step.yieldRate}%`);
      }
    });
  });

  const target = DB.outsourcing.orders.find((order) => order.stage === "验收");
  const rate = target ? Math.round((target.badQty / target.returnedQty) * 1000) / 10 : 0;
  const verdict = rate > config.outsourcing.acceptTolerance ? "建议退回返工" : "可让步接收";

  $("#thresholdPreview").innerHTML = `
    <div class="threshold-line">
      <span>良率预警</span>
      <strong>${low.length ? low.join("、") : "当前没有工序低于预警线"}</strong>
    </div>
    <div class="threshold-line">
      <span>验收试算</span>
      <strong>${
        target
          ? `${target.id} 回厂 ${target.returnedQty} 件，不良 ${target.badQty} 件（${rate}%），容许 ${config.outsourcing.acceptTolerance}% → ${verdict}`
          : "当前没有待验收外协单"
      }</strong>
    </div>
  `;
}

// 库存对账试算：容许差异一改，对账结论立刻跟着变
function renderInventoryPreview(config) {
  const holder = $("#invThresholdPreview");
  if (!holder) return;
  const snapshot = inventorySnapshot();
  const financeValue = DB.warehouse.reconcile.financeValue;
  const diff = Math.round(financeValue - snapshot.value);
  const tolerance = Number(config.inventory.valueTolerance) || 0;
  const verdict = Math.abs(diff) > tolerance ? "需追查" : "可确认";
  holder.innerHTML = `
    <div class="threshold-line">
      <span>库存账</span>
      <strong>${fmtYuan(snapshot.value)} 元 · 按批次现存量 × 单位成本实时汇总</strong>
    </div>
    <div class="threshold-line">
      <span>对账试算</span>
      <strong>财务账 ${fmtYuan(financeValue)} 元，差异 ${diff >= 0 ? "+" : ""}${fmtYuan(
    diff
  )} 元；容许 ${fmtYuan(tolerance)} 元 → ${verdict}</strong>
    </div>
  `;
}

// 角色能力矩阵与当前角色的具体例子
function renderRolePreview(config) {
  const role = ROLE_TEMPLATES[config.role] || ROLE_TEMPLATES.boss;
  $("#rolePreview").innerHTML = `
    <p class="side-note">${esc(role.desc)}</p>
    <div class="settings-chips">
      ${role.actions
        .map((key) => `<span class="tag tag-blue">${esc(ACTION_CATALOG[key].name)}</span>`)
        .join("")}
    </div>
    <p class="role-example">${esc(ROLE_EXAMPLES[config.role] || "")}</p>
  `;

  const roles = Object.keys(ROLE_TEMPLATES);
  $("#roleMatrix").innerHTML = `
    <table class="data-table role-matrix-table">
      <thead>
        <tr><th>动作</th>${roles
          .map(
            (key) =>
              `<th class="${key === config.role ? "role-active" : ""}">${esc(ROLE_SHORT[key])}</th>`
          )
          .join("")}</tr>
      </thead>
      <tbody>
        ${SETTINGS_ACTION_KEYS.map(
          (key) => `<tr>
            <td>${esc(ACTION_CATALOG[key].name)}</td>
            ${roles
              .map((roleKey) => {
                const allowed = ROLE_TEMPLATES[roleKey].actions.indexOf(key) !== -1;
                return `<td class="${roleKey === config.role ? "role-active" : ""} ${
                  allowed ? "role-yes" : "role-no"
                }">${allowed ? "✓" : "—"}</td>`;
              })
              .join("")}
          </tr>`
        ).join("")}
      </tbody>
    </table>
  `;
}

// 今日页指标带预览
function renderTodayMetricPreview(config) {
  const visible = TODAY_METRIC_META.filter((metric) => config.today[metric.key] !== false);
  const holder = $("#todayMetricPreview");
  holder.style.gridTemplateColumns = visible.length ? `repeat(${visible.length}, 1fr)` : "1fr";
  holder.innerHTML = visible.length
    ? visible
        .map(
          (metric) =>
            `<div class="today-preview-metric"><span>${esc(metric.label)}</span><strong>${esc(
              metric.value()
            )}</strong></div>`
        )
        .join("")
    : `<div class="empty">四个指标都关闭，今日页指标带显示空态</div>`;
  $("#metricsHint").textContent = visible.length
    ? `今日页将显示 ${visible.length} 个指标。`
    : "四个指标已全部关闭，今日页会显示空态。";
}

// 当前生效配置概览：和默认值分开显示
function updateCurrentOverview(config) {
  const changes = configChangeList(config, DEFAULT_CONFIG);
  $("#currentConfigLine").textContent = `${ROLE_TEMPLATES[config.role].name} · 限额 ${toWan(
    config.approval.limit
  )} 万 · 催款 ${DUNNING_CHANNELS[config.dunning.channel].name} · ${visibleMetricCount(
    config
  )} 个指标`;
  const tag = $("#currentDefaultTag");
  tag.textContent = changes.length ? `已改自默认 ${changes.length} 项` : "与默认一致";
  tag.classList.toggle("is-custom", changes.length > 0);
  $("#configStatusBadge").textContent = changes.length
    ? `当前：${ROLE_TEMPLATES[config.role].name} · 已自定义`
    : "当前：默认配置";
}

// 保存前影响面：把本次编辑与已保存配置的差异逐条列出
function updateChangePanel(current) {
  const changes = configChangeList(current, settingsSavedConfig || DEFAULT_CONFIG);
  const panel = $("#changePanel");
  if (!changes.length) {
    panel.hidden = true;
    $("#saveHint").textContent = "尚未改动，当前编辑与已保存配置一致";
    return;
  }
  panel.hidden = false;
  $("#changeTitle").textContent = `保存前确认：本次改动 ${changes.length} 项`;
  const pages = Array.from(new Set(changes.map((change) => change.pages)));
  $("#changePages").textContent = `影响：${pages.join("；")}`;
  $("#changeList").innerHTML = changes
    .map(
      (change) =>
        `<li><span>${esc(change.label)}</span><span class="change-from">${esc(
          change.from
        )} → ${esc(change.to)}</span></li>`
    )
    .join("");
  $("#saveHint").textContent = `有 ${changes.length} 项改动尚未保存`;
}

// 根据配置回填整个表单与预览
function renderSettingsForm(config) {
  $("#approvalLimit").value = String(config.approval.limit / 10000);
  $("#bossConfirm").checked = config.approval.bossConfirm !== false;
  $("#roleTemplate").value = config.role;
  $("#dunningChannel").value = config.dunning.channel;
  $("#dunningTemplate").value = config.dunning.template;
  $("#metricReceivable").checked = config.today.receivable !== false;
  $("#metricOverdue").checked = config.today.overdue !== false;
  $("#metricDueChase").checked = config.today.dueChase !== false;
  $("#metricCollected").checked = config.today.collected !== false;
  $("#yieldAlert").value = String(config.production.yieldAlert);
  $("#acceptTolerance").value = String(config.outsourcing.acceptTolerance);
  $("#valueTolerance").value = String(config.inventory.valueTolerance);

  refreshSettingsPreview(config);
}

// 预览区：动作规则、限额试算、角色矩阵、话术与今日页指标
function refreshSettingsPreview(config) {
  renderActionRules(config);
  renderLimitPreview(config);
  renderRolePreview(config);
  renderTodayMetricPreview(config);
  renderThresholdPreview(config);
  renderInventoryPreview(config);

  const channel = DUNNING_CHANNELS[config.dunning.channel] || DUNNING_CHANNELS.follow;
  $("#channelHint").textContent = channel.hint;
  $("#scriptPreview").textContent = previewDunningScript(config.dunning.template);
  $("#scriptPreviewMeta").textContent = `预计走${channel.name} · 收件人：${
    DB.customers[0].contact
  } · 样例客户：${DB.customers[0].name}`;

  updateChangePanel(config);
}

// 从表单收集配置
function collectSettingsForm() {
  const actions = {};
  SETTINGS_ACTION_KEYS.forEach((key) => {
    const riskSelect = $(`[data-risk-key="${key}"]`);
    const confirmInput = $(`[data-confirm-key="${key}"]`);
    actions[key] = {
      risk: riskSelect ? riskSelect.value : "L2",
      confirm: confirmInput ? confirmInput.checked : true
    };
  });

  return {
    approval: {
      limit: Math.round(Number($("#approvalLimit").value || 0) * 10000),
      bossConfirm: $("#bossConfirm").checked
    },
    actions,
    role: $("#roleTemplate").value,
    dunning: {
      channel: $("#dunningChannel").value,
      template: $("#dunningTemplate").value.trim()
    },
    today: {
      receivable: $("#metricReceivable").checked,
      overdue: $("#metricOverdue").checked,
      dueChase: $("#metricDueChase").checked,
      collected: $("#metricCollected").checked
    },
    production: {
      yieldAlert: Number($("#yieldAlert").value || 0)
    },
    outsourcing: {
      acceptTolerance: Number($("#acceptTolerance").value || 0)
    },
    inventory: {
      valueTolerance: Number($("#valueTolerance").value || 0)
    }
  };
}

async function initSettings() {
  const res = await API.fetchConfig();
  settingsSavedConfig = res.code === 0 ? res.data : readConfig();
  renderSettingsForm(settingsSavedConfig);
  updateCurrentOverview(settingsSavedConfig);
  updateChangePanel(settingsSavedConfig);

  // 表单变化即时刷新试算与“保存前影响面”；保存前不影响其它页面
  const form = $("#settingsForm");
  const handleChange = () => refreshSettingsPreview(collectSettingsForm());
  form.addEventListener("input", handleChange);
  form.addEventListener("change", handleChange);

  $("#saveConfigBtn").onclick = async () => {
    const config = collectSettingsForm();
    if (!Number.isFinite(config.approval.limit) || config.approval.limit < 0) {
      toast("审批限额请填写不小于 0 的数字");
      return;
    }
    if (!config.dunning.template) {
      toast("催款话术不能为空");
      return;
    }
    if (
      !Number.isFinite(config.production.yieldAlert) ||
      config.production.yieldAlert < 0 ||
      config.production.yieldAlert > 100
    ) {
      toast("良率预警线请填写 0–100 之间的数字");
      return;
    }
    if (
      !Number.isFinite(config.outsourcing.acceptTolerance) ||
      config.outsourcing.acceptTolerance < 0 ||
      config.outsourcing.acceptTolerance > 100
    ) {
      toast("验收容许不良率请填写 0–100 之间的数字");
      return;
    }
    if (!Number.isFinite(config.inventory.valueTolerance) || config.inventory.valueTolerance < 0) {
      toast("库存对账容许差异请填写不小于 0 的数字");
      return;
    }
    const btn = $("#saveConfigBtn");
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner"></span>保存中';
    try {
      const saved = await API.saveConfig(config);
      if (saved.code !== 0) {
        toast(saved.message || "保存失败，请重试");
        return;
      }
      settingsSavedConfig = saved.data;
      renderSettingsForm(saved.data);
      updateCurrentOverview(saved.data);
      updateChangePanel(saved.data);
      $("#saveHint").textContent = "已保存，前往钱线 / 货线 / 事线 / 生产 / 库存 / 图纸 / 今日页即可看到变化";
      toast("配置已保存，立即生效");
    } finally {
      btn.disabled = false;
      btn.textContent = "保存并生效";
    }
  };

  $("#resetConfigBtn").onclick = () => {
    openModal({
      title: "恢复默认配置？",
      body: "<p>限额、风险等级、二次确认、角色模板、催款渠道与话术、今日页指标都会回到默认值。</p>",
      warning: "只影响本机原型配置，不会删除已产生的催款、处置与审批回执。",
      confirmText: "恢复默认",
      onConfirm: async () => {
        const reset = await API.resetConfig();
        if (reset.code !== 0) {
          toast(reset.message || "恢复失败，请重试");
          return false;
        }
        settingsSavedConfig = reset.data;
        renderSettingsForm(reset.data);
        updateCurrentOverview(reset.data);
        updateChangePanel(reset.data);
        $("#saveHint").textContent = "已恢复默认配置";
        toast("已恢复默认配置");
        return true;
      }
    });
  };
}

/* ---------------- 生产与外协（P5 可处置） ---------------- */

const PROD_DRAWER_META = {
  reportWork: { title: "报工登记提案", doneTitle: "报工已记录" },
  expediteWork: { title: "工序催办提案", doneTitle: "催办已发出" },
  handleException: { title: "异常处置提案", doneTitle: "异常已处置" },
  issueMaterial: { title: "外协发料提案", doneTitle: "发料已确认" },
  acceptReturn: { title: "回厂验收提案", doneTitle: "验收已完成" },
  settleOutsource: { title: "对账结算提案", doneTitle: "对账已发起" },
  adjustStaff: { title: "外派在岗处理提案", doneTitle: "在岗处理已完成" }
};

const OUTSOURCE_STAGE_LABELS = ["发料", "加工", "回厂", "验收", "对账", "结算"];

let prodState = { tab: "production", production: null, outsourcing: null };

async function initProduction() {
  const [prodRes, osRes] = await Promise.all([API.fetchProduction(), API.fetchOutsourcing()]);
  if (prodRes.code !== 0) {
    toast("生产数据读取失败");
    return;
  }
  prodState.production = prodRes.data;
  prodState.outsourcing =
    osRes.code === 0 ? osRes.data : { orders: [], staff: [], receipts: [], summary: {} };
  renderProdPage();
  bindProdTabs();
}

function renderProdPage() {
  const prod = prodState.production;
  const os = prodState.outsourcing;
  renderProdMetrics(prod);
  renderProdOrders(prod.orders, prod.yieldAlert);
  renderProdExceptions(prod.exceptions);
  renderProdBottlenecks(prod.bottlenecks);
  renderProdLabor(prod.labor, prod.reports, prod.summary);
  renderOsMetrics(os);
  renderOsOrders(os.orders, os.receipts);
  renderOsStaff(os.staff);
  renderProdReceipts(prod.receipts || []);
  applyProdTab();
}

/* 页内两个场景的切换：生产加工 / 委外外协 */
function bindProdTabs() {
  const nav = $("#prodSubnav");
  if (!nav || nav.dataset.bound) return;
  nav.dataset.bound = "1";
  nav.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-prod-tab]");
    if (!btn) return;
    prodState.tab = btn.dataset.prodTab;
    applyProdTab();
  });
}

function applyProdTab() {
  $$("#prodSubnav [data-prod-tab]").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.prodTab === prodState.tab);
  });
  const production = $("#prodProduction");
  const outsourcing = $("#prodOutsourcing");
  if (production) production.hidden = prodState.tab !== "production";
  if (outsourcing) outsourcing.hidden = prodState.tab !== "outsourcing";
}

function renderProdMetrics(prod) {
  const totalSteps = prod.orders.reduce((total, order) => total + order.steps.length, 0);
  $("#prodMetrics").innerHTML = `
    <div class="metric">
      <div class="metric-label">在制工单</div>
      <div class="metric-value">${prod.orders.length}<small>单</small></div>
      <div class="metric-hint">${totalSteps} 道工序在跟进</div>
    </div>
    <div class="metric">
      <div class="metric-label">待协调卡点</div>
      <div class="metric-value tone-rose">${prod.summary.pending}<small>个</small></div>
      <div class="metric-hint">卡点工序 ${prod.summary.stuckCount} · 异常 ${prod.summary.exceptionCount}</div>
    </div>
    <div class="metric">
      <div class="metric-label">今日报工工时</div>
      <div class="metric-value">${prod.summary.reportedHours.toFixed(1)}<small>小时</small></div>
      <div class="metric-hint">计划 ${prod.labor.planHours} 小时 · 在岗 ${prod.labor.onDuty}/${prod.labor.total}</div>
    </div>
    <div class="metric">
      <div class="metric-label">低于良率线</div>
      <div class="metric-value tone-clay">${prod.summary.lowYieldCount}<small>道</small></div>
      <div class="metric-hint">预警线 ${prod.yieldAlert}%</div>
    </div>
  `;
}

/* 工序进度：每张工单一条工序轨，卡点直接给出催办入口 */
function renderProdOrders(orders, yieldAlert) {
  $("#prodOrders").innerHTML = orders
    .map((order) => {
      const stuck = order.steps.filter((step) => step.status === "stuck" && !step.expedited);
      const steps = order.steps
        .map((step) => {
          const state =
            step.status === "done"
              ? "is-done"
              : step.status === "stuck"
              ? "is-stuck"
              : step.status === "doing"
              ? "is-doing"
              : "is-todo";
          const stateLabel =
            step.status === "done"
              ? "已完成"
              : step.status === "stuck"
              ? step.expedited
                ? "已协调"
                : "卡住"
              : step.status === "doing"
              ? "进行中"
              : "未开始";
          const actions = [];
          if (step.status === "doing" || (step.status === "stuck" && step.done > 0)) {
            actions.push(
              step.reported
                ? '<span class="tag tag-blue">今日已报工</span>'
                : `<button class="text-link" type="button" data-prod-action="propose" data-prod-kind="reportWork" data-prod-id="${order.id}" data-prod-step="${step.name}">报工</button>`
            );
          }
          if (step.status === "stuck") {
            actions.push(
              step.expedited
                ? '<button class="text-link muted" type="button" data-prod-action="receipt" data-prod-kind="expediteWork" data-prod-id="' +
                  order.id +
                  '" data-prod-step="' +
                  step.name +
                  '">看催办回执</button>'
                : `<button class="text-link" type="button" data-prod-action="propose" data-prod-kind="expediteWork" data-prod-id="${order.id}" data-prod-step="${step.name}">催办卡点</button>`
            );
          }

          return `
            <div class="process-step ${state}">
              <div class="process-step-head">
                <span class="process-step-name">${esc(step.name)}</span>
                <span class="process-step-state">${stateLabel}</span>
              </div>
              <div class="process-step-meta">${step.done}/${step.qty} · 良率 ${step.yieldRate == null ? "—" : step.yieldRate + "%"}</div>
              <div class="process-step-owner">${esc(step.owner)}</div>
              ${
                step.status === "stuck"
                  ? `<div class="process-stuck">${esc(step.reason)} · 已卡 ${step.stuckHours} 小时</div>`
                  : ""
              }
              ${
                step.lowYield
                  ? `<div class="process-warn">低于 ${yieldAlert}% 预警线</div>`
                  : ""
              }
              <div class="process-step-actions">${actions.join("")}</div>
            </div>
          `;
        })
        .join("");

      return `
        <article class="prod-order ${stuck.length ? "is-blocked" : ""}">
          <div class="prod-order-head">
            <div>
              <div class="prod-order-title">${esc(order.id)} · ${esc(order.product)}</div>
              <div class="cell-sub">${esc(order.customer)} · ${order.qty} ${order.unit} · 负责人 ${esc(
        order.owner
      )} · ${order.plan} → ${order.due}</div>
            </div>
            <div class="prod-order-side">
              <span class="tag ${stuck.length ? "tag-rose" : "tag-blue"}">${
        stuck.length ? `卡住 ${stuck[0].stuckHours} 小时` : "正常推进"
      }</span>
              <div class="progress-track"><span class="progress-fill" style="width:${order.progress}%"></span></div>
              <span class="cell-sub">进度 ${order.progress}%</span>
            </div>
          </div>
          <div class="process-rail">${steps}</div>
        </article>
      `;
    })
    .join("");
}

/* 异常与良率：处置后标灰，卡点计数同步减少 */
function renderProdExceptions(items) {
  $("#prodExceptions").innerHTML = items
    .map(
      (item) => `
      <tr class="${item.handled ? "is-muted" : ""}">
        <td>
          <div class="cell-main">${esc(item.id)} · ${esc(item.type)}</div>
          <div class="cell-sub">${esc(item.orderId)} · ${esc(item.step)}</div>
        </td>
        <td>${esc(item.desc)}</td>
        <td>${item.waitHours} 小时</td>
        <td>${esc(item.owner)}</td>
        <td><span class="tag ${item.level === "高" ? "tag-rose" : "tag-amber"}">${esc(item.level)}</span></td>
        <td>
          ${
            item.handled
              ? `<span class="tag tag-blue">已处置</span> <button class="text-link muted" type="button" data-prod-action="receipt" data-prod-kind="handleException" data-prod-id="${item.id}">看回执</button>`
              : `<button class="text-link" type="button" data-prod-action="propose" data-prod-kind="handleException" data-prod-id="${item.id}">处置异常</button>`
          }
        </td>
      </tr>
    `
    )
    .join("");
}

function renderProdBottlenecks(items) {
  $("#prodBottlenecks").innerHTML = items
    .map(
      (item) => `
      <div class="bottleneck-row">
        <div class="bottleneck-head">
          <strong>${esc(item.step)}</strong>
          <span>负荷 ${item.load}% · 积压 ${item.backlogHours} 小时</span>
        </div>
        <div class="progress-track"><span class="progress-fill ${item.load >= 90 ? "is-hot" : ""}" style="width:${item.load}%"></span></div>
        <div class="cell-sub">${item.people} 人 / 建议 ${item.need} 人 · 关联 ${item.orders.join(
        "、"
      )} · ${esc(item.note)}</div>
      </div>
    `
    )
    .join("");
}

function renderProdLabor(labor, reports, summary) {
  $("#prodLabor").innerHTML = `
    <div class="labor-grid">
      <div><span>在岗</span><strong>${labor.onDuty} / ${labor.total} 人</strong></div>
      <div><span>计划工时</span><strong>${labor.planHours} 小时</strong></div>
      <div><span>已报工时</span><strong>${summary.reportedHours.toFixed(1)} 小时</strong></div>
      <div><span>加班</span><strong>${labor.overtimeHours} 小时</strong></div>
    </div>
    <div class="metric-hint" style="margin-top:12px">人均 ${(
      summary.reportedHours / labor.onDuty
    ).toFixed(1)} 小时；焊接缺 2 人，是当前最大瓶颈。</div>
  `;

  $("#prodReports").innerHTML = reports
    .slice(0, 6)
    .map(
      (row) => `
      <div class="report-row">
        <div>
          <div class="cell-main">${esc(row.orderId)} · ${esc(row.step)}</div>
          <div class="cell-sub">${esc(row.person)} · 今天 ${esc(row.time)}</div>
        </div>
        <div class="cell-sub">报工 ${row.qty} · 良 ${row.good} / 不良 ${row.bad}</div>
        <div class="cell-sub">${Number(row.hours).toFixed(1)} 小时</div>
      </div>
    `
    )
    .join("");
}

function renderOsMetrics(os) {
  const summary = os.summary || {};
  const inProgress = os.orders.filter((order) => order.stage !== "结算").length;
  $("#osMetrics").innerHTML = `
    <div class="metric">
      <div class="metric-label">在制外协</div>
      <div class="metric-value">${inProgress}<small>单</small></div>
      <div class="metric-hint">共 ${os.orders.length} 张外协单</div>
    </div>
    <div class="metric">
      <div class="metric-label">待办事项</div>
      <div class="metric-value tone-rose">${summary.pending || 0}<small>项</small></div>
      <div class="metric-hint">单据 ${summary.pendingOrders || 0} · 外派 ${summary.staffOff || 0}</div>
    </div>
    <div class="metric">
      <div class="metric-label">外派未到岗</div>
      <div class="metric-value tone-clay">${summary.staffOff || 0}<small>人</small></div>
      <div class="metric-hint">在岗 ${os.staff.filter((person) => person.status === "在岗").length} 人</div>
    </div>
    <div class="metric">
      <div class="metric-label">今日已处置</div>
      <div class="metric-value tone-blue">${summary.handledToday || 0}<small>项</small></div>
      <div class="metric-hint">发料 / 验收 / 对账 / 在岗</div>
    </div>
  `;
}

/* 外协单：发料 → 加工 → 回厂 → 验收 → 对账 → 结算 */
function renderOsOrders(orders, receipts) {
  $("#osOrders").innerHTML = orders
    .slice()
    .sort((a, b) => Number(b.pendingAction) - Number(a.pendingAction) || a.stageIndex - b.stageIndex)
    .map((order) => {
      const stages = OUTSOURCE_STAGE_LABELS.map((name, index) => {
        const done = order.stage === "结算" ? true : index < order.stageIndex;
        const doing = order.stage !== "结算" && index === order.stageIndex;
        return `<span class="stage-step ${done ? "is-done" : doing ? "is-doing" : "is-todo"}"><i></i>${name}</span>`;
      }).join('<span class="stage-sep"></span>');

      const lastReceipt = (receipts || []).find((row) => row.itemId === order.id);
      const actionLabel =
        order.action === "issueMaterial"
          ? "发料确认"
          : order.action === "acceptReturn"
          ? "回厂验收"
          : "发起对账";

      return `
        <article class="os-order ${order.pendingAction ? "is-pending" : ""}">
          <div class="os-order-head">
            <div>
              <div class="prod-order-title">${esc(order.id)} · ${esc(order.supplier)}</div>
              <div class="cell-sub">${esc(order.item)} · ${order.qty} ${order.unit} · 对应 ${esc(
        order.orderId
      )} · 负责人 ${esc(order.owner)} · 应交 ${order.due}</div>
            </div>
            <div class="os-order-amount">${toWan(order.amount)}<small>万</small></div>
          </div>

          <div class="stage-rail">${stages}</div>

          <div class="os-order-foot">
            <div class="os-stats">
              发料 ${order.sentQty} · 回厂 ${order.returnedQty} · 良品 ${order.goodQty} · 不良 ${order.badQty}
              ${order.returnedQty ? `（${order.badRate}%）` : ""}
            </div>
            <div class="os-actions">
              ${
                order.verdict
                  ? `<span class="tag ${
                      order.verdict === "可让步接收" ? "tag-blue" : "tag-amber"
                    }">${order.verdict}</span>`
                  : ""
              }
              ${
                lastReceipt && order.action !== lastReceipt.kind
                  ? `<button class="text-link muted" type="button" data-prod-action="receipt" data-prod-kind="${lastReceipt.kind}" data-prod-id="${order.id}">看${lastReceipt.actionName}回执</button>`
                  : ""
              }
              ${
                order.pendingAction
                  ? `<button class="text-link" type="button" data-prod-action="propose" data-prod-kind="${order.action}" data-prod-id="${order.id}">${actionLabel}</button>`
                  : order.stage === "结算"
                  ? '<span class="tag tag-neutral">已结算</span>'
                  : '<span class="cell-sub">加工中，等回厂</span>'
              }
            </div>
          </div>
        </article>
      `;
    })
    .join("");
}

function renderOsStaff(staff) {
  $("#osStaff").innerHTML = staff
    .map(
      (person) => `
      <tr class="${person.adjusted ? "is-muted" : ""}">
        <td>
          <div class="cell-main">${esc(person.name)}</div>
          <div class="cell-sub">${esc(person.id)}</div>
        </td>
        <td>
          <div class="cell-main">${esc(person.supplier)}</div>
          <div class="cell-sub">${esc(person.site)}</div>
        </td>
        <td>${esc(person.task)}</td>
        <td><span class="tag ${person.status === "在岗" ? "tag-blue" : "tag-rose"}">${esc(
        person.status
      )}</span></td>
        <td>${person.hoursToday} / ${person.planHours} 小时</td>
        <td>${person.days} 天</td>
        <td>
          ${
            person.status === "在岗"
              ? '<span class="cell-sub">正常</span>'
              : person.adjusted
              ? '<span class="tag tag-blue">已联系</span>'
              : `<button class="text-link" type="button" data-prod-action="propose" data-prod-kind="adjustStaff" data-prod-id="${person.id}">联系到岗</button>`
          }
        </td>
      </tr>
    `
    )
    .join("");
}

function renderProdReceipts(receipts) {
  const list = receipts.slice().sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0)).slice(0, 6);
  if (!list.length) {
    $("#prodReceipts").innerHTML =
      '<div class="empty">今天还没有生产 / 委外回执。处置任意卡点后，回执会出现在这里。</div>';
    return;
  }
  $("#prodReceipts").innerHTML = list
    .map(
      (row) => `
      <div class="receipt-row">
        <div>
          <div class="cell-main">${esc(row.actionName)} · ${esc(row.itemTitle)}</div>
          <div class="cell-sub">${esc(row.message)}</div>
        </div>
        <span class="tag tag-blue">${esc(row.status)}</span>
        <span class="cell-sub">今天 ${esc(row.sentAt)}</span>
      </div>
    `
    )
    .join("");
}

/* 提案抽屉：与钱线 / 货线 / 事线共用同一套壳层 */
async function openProdProposalDrawer(kind, itemId, step = "") {
  const meta = PROD_DRAWER_META[kind] || { title: "处置提案" };
  openDrawer({
    title: meta.title,
    sub: "正在组装参数与影响面…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createProdProposal(kind, itemId, step);
  if (res.code !== 0) {
    closeDrawer();
    toast(res.message || "提案生成失败");
    return;
  }
  renderProdProposal(res.data);
}

function renderProdProposal(proposal) {
  const meta = PROD_DRAWER_META[proposal.kind] || { title: "处置提案" };
  const verdict = proposal.extra && proposal.extra.verdict;
  const fields = proposal.fields
    .map(
      (field) => `<div><span>${esc(field.label)}</span><strong>${esc(field.value)}</strong></div>`
    )
    .join("");

  openDrawer({
    title: meta.title,
    sub: proposal.sub,
    body: `
      <div class="proposal-card">
        <div class="proposal-head">
          <div>
            <h4 class="proposal-title">${esc(proposal.title)}</h4>
            <p class="proposal-sub">${esc(proposal.risk)} · ${esc(proposal.actionId)}</p>
          </div>
          <span class="tag ${proposal.handled ? "tag-blue" : "tag-clay"}">${
      proposal.handled ? "已处置" : "待确认"
    }</span>
        </div>

        <div class="proposal-grid">${fields}</div>

        ${proposal.script ? `<div class="proposal-script">${esc(proposal.script)}</div>` : ""}

        ${
          verdict
            ? `<div class="proposal-impact" style="color:${
                verdict === "建议退回返工" ? "var(--rose-deep)" : "var(--blue-deep)"
              }">${icon("shield", 13)}<span>按当前容许不良率，验收结论为「${esc(
                verdict
              )}」。</span></div>`
            : ""
        }

        <div class="proposal-impact">${icon("info", 13)}<span>影响面：${esc(
      proposal.impact
    )}</span></div>
        <div class="proposal-impact">${icon("shield", 13)}<span>${
      proposal.needsConfirm
        ? "执行前需要你二次确认"
        : "当前配置已关闭二次确认，点击下方按钮会直接执行"
    }；幂等键：${esc(proposal.idempotency)}</span></div>
      </div>
    `,
    foot: proposal.handled
      ? `<button class="text-link muted" type="button" data-prod-action="receipt" data-prod-kind="${proposal.kind}" data-prod-id="${proposal.itemId}" data-prod-step="${proposal.step}">查看回执</button>
         <button class="btn btn-primary btn-sm" type="button" data-close-drawer>知道了</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
         <button class="btn btn-primary btn-sm" type="button" id="prodConfirmBtn">${esc(
           proposal.confirmText
         )}</button>`
  });

  const btn = $("#prodConfirmBtn");
  if (btn) btn.onclick = () => requestProdConfirm(proposal);
}

function prodConfirmCopy(proposal) {
  const map = {
    reportWork: {
      title: "确认这笔报工？",
      body: `<p>将为 <strong>${esc(proposal.title)}</strong> 记录本次报工。</p>`,
      warning: "报工计入当班工时与工序进度；同一工序今天只记一次。",
      confirmText: "确认报工"
    },
    expediteWork: {
      title: "确认发出催办？",
      body: `<p>将把卡点信息发给 <strong>${esc(proposal.sub)}</strong> 的责任人。</p>`,
      warning: "催办走企业微信，会带上卡点原因和今天 16:00 前的反馈时限。",
      confirmText: "确认催办"
    },
    handleException: {
      title: "确认处置这条异常？",
      body: "<p>将把处置指令发给责任人，并记录到生产日报。</p>",
      warning: "设备停机类异常会同时通知生产主管。",
      confirmText: "确认处置"
    },
    issueMaterial: {
      title: "确认发料？",
      body: "<p>将生成外协发料单，并把数量与回厂日期发给供应商。</p>",
      warning: "发料确认后外协单进入加工阶段，不能重复发料。",
      confirmText: "确认发料"
    },
    acceptReturn: {
      title: "确认验收结论？",
      body: `<p>将按当前容许不良率记录验收结果：<strong>${esc(
        (proposal.extra || {}).verdict || ""
      )}</strong>。</p>`,
      warning: "验收结果会进入对账；退回返工需重新约定回厂日。",
      confirmText: "确认验收"
    },
    settleOutsource: {
      title: "确认发起对账？",
      body: "<p>将生成对账单并发送给供应商确认。</p>",
      warning: "只发起对账，不直接付款；付款仍需走审批。",
      confirmText: "发起对账"
    },
    adjustStaff: {
      title: "确认处理在岗异常？",
      body: "<p>将记录联系结果，并安排今日跟进。</p>",
      warning: "连续未到岗会进入外派供应商考核。",
      confirmText: "确认处理"
    }
  };
  return (
    map[proposal.kind] || {
      title: "确认执行？",
      body: `<p>${esc(proposal.impact)}</p>`,
      warning: "",
      confirmText: "确认"
    }
  );
}

function requestProdConfirm(proposal) {
  // 配置页关闭二次确认后直接执行，与其他三条线保持一致
  if (!confirmRequired(proposal.kind)) {
    executeProdAction(proposal);
    return;
  }
  const copy = prodConfirmCopy(proposal);
  openModal({
    title: copy.title,
    body: copy.body,
    warning: copy.warning,
    confirmText: copy.confirmText,
    onConfirm: () => executeProdAction(proposal)
  });
}

async function executeProdAction(proposal) {
  const res = await API.sendProdAction({
    kind: proposal.kind,
    itemId: proposal.itemId,
    step: proposal.step
  });
  if (res.code !== 0) {
    toast(res.message || "处置失败，请重试");
    return false;
  }

  toast(`${res.data.actionName}已完成`);
  closeDrawer();
  if (document.body.dataset.page === "production") await initProduction();
  return true;
}

function showProdReceiptDrawer(receipt) {
  const hint =
    {
      reportWork: "报工已计入当班工时，工序进度会在下一次刷新时更新。",
      expediteWork: "催办已发出，16:00 前没有反馈会再次提醒。",
      handleException: "异常已转责任人，明天 10:00 复查良率。",
      issueMaterial: "发料已确认，外协单进入加工，回厂后直接做验收。",
      acceptReturn: "验收结果已记录，下一步发起对账。",
      settleOutsource: "对账已发起，等待供应商盖章回传，之后进入付款审批。",
      adjustStaff: "在岗异常已登记，明天 09:00 前确认是否到岗。"
    }[receipt.kind] || "回执已记录。";

  openDrawer({
    title: "处置回执",
    sub: "回执已记录，今日页指标同步更新",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">${esc(receipt.status)}</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>处置时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>动作</span><strong>${esc(receipt.actionName)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">${esc(receipt.message)}</p>
        <p class="receipt-next">影响面：${esc(receipt.impact)}</p>
        <p class="receipt-next">下一步：${esc(receipt.nextFollowUp)}。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("info", 15)}<div>${esc(
      hint
    )}</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="production.html">去生产页</a>
    `
  });
}

async function openProdReceiptDrawer(kind, itemId, step = "") {
  const res = await API.fetchProdReceipt(kind, itemId, step);
  if (res.code !== 0) {
    toast(res.message || "该事项今天还没有回执");
    return;
  }
  showProdReceiptDrawer(res.data);
}

/* ============================================================
   P6 · 图纸与溯源 / 库存与盘点
   两块共用同一套“提案 → 二次确认 → 回执”浮层
   ============================================================ */

const DOC_DRAWER_META = {
  issueDrawing: { title: "图纸发放提案" },
  reclaimDrawing: { title: "图纸回收提案" }
};

const INV_DRAWER_META = {
  startStocktake: { title: "发起盘点提案" },
  adjustStock: { title: "盘点差异调账提案" },
  reconcileStock: { title: "库存对账确认提案" }
};

const docState = { data: null, tab: "drawings", trace: null, direction: "forward" };
const invState = { data: null, tab: "ledger" };

/* ---------------- 图纸与溯源页 ---------------- */

async function initDrawings() {
  bindDocTabs();

  const res = await API.fetchDrawings();
  if (res.code !== 0) {
    toast("图纸数据读取失败");
    return;
  }
  docState.data = res.data;
  renderDocPage();
  await loadTrace("RM-A102-1018", "forward");
}

function bindDocTabs() {
  $$("#docSubnav button").forEach((btn) => {
    btn.addEventListener("click", () => applyDocTab(btn.dataset.tab));
  });

  const form = $("#traceForm");
  if (form) {
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const node = ($("#traceInput").value || "").trim();
      if (!node) {
        $("#traceInput").focus();
        return;
      }
      loadTrace(node, docState.direction);
    });
  }

  $$("#docTrace [data-trace-node]").forEach((btn) => {
    btn.addEventListener("click", () => {
      $("#traceInput").value = btn.dataset.traceNode;
      loadTrace(btn.dataset.traceNode, btn.dataset.traceDirection || "forward");
    });
  });
}

function applyDocTab(tab) {
  docState.tab = tab;
  $$("#docSubnav button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  const drawings = $("#docDrawings");
  const trace = $("#docTrace");
  if (drawings) drawings.hidden = tab !== "drawings";
  if (trace) trace.hidden = tab !== "trace";
}

function renderDocPage() {
  const data = docState.data;
  if (!data) return;
  const summary = data.summary;

  const metrics = [
    { label: "受控图纸", value: `${summary.total} 张`, hint: `关联工单与外协 ${summary.linked} 张` },
    { label: "待发放", value: `${summary.issuePending} 张`, hint: "未签收前不得开工", tone: "tone-amber" },
    { label: "待回收", value: `${summary.reclaimPending} 张`, hint: "旧版仍在现场", tone: "tone-rose" },
    { label: "今日已处置", value: `${summary.handledToday} 项`, hint: "发放与回收合计", tone: "tone-blue" }
  ];
  $("#docMetrics").innerHTML = metrics
    .map(
      (item) => `
      <div class="metric">
        <div class="metric-label">${esc(item.label)}</div>
        <div class="metric-value ${item.tone || ""}">${esc(item.value)}</div>
        <div class="metric-hint">${esc(item.hint)}</div>
      </div>`
    )
    .join("");

  renderDocTable(data.drawings);
  renderDocRecords(data.records);
}

function docStatusTag(status) {
  if (status === "待发放") return "tag-amber";
  if (status === "待回收") return "tag-rose";
  if (status === "已发放") return "tag-blue";
  return "";
}

function renderDocTable(drawings) {
  const holder = $("#docTableBody");
  if (!holder) return;
  holder.innerHTML = drawings
    .map((row) => {
      let actions = "";
      if (row.status === "待发放") {
        actions = `<button class="text-link" type="button" data-doc-action="propose" data-doc-kind="issueDrawing" data-doc-id="${esc(
          row.id
        )}">发放</button>`;
      } else if (row.status === "待回收") {
        actions = `<button class="text-link" type="button" data-doc-action="propose" data-doc-kind="reclaimDrawing" data-doc-id="${esc(
          row.id
        )}">回收</button>`;
      } else if (row.issueReceipt || row.reclaimReceipt) {
        const receipt = row.reclaimReceipt || row.issueReceipt;
        actions = `<button class="text-link muted" type="button" data-doc-action="receipt" data-doc-kind="${
          row.reclaimReceipt ? "reclaimDrawing" : "issueDrawing"
        }" data-doc-id="${esc(row.id)}">看回执 ${esc(receipt.receiptId)}</button>`;
      } else {
        actions = '<span class="cell-sub">无需处置</span>';
      }

      return `
      <tr>
        <td>
          <div class="mini-main">${esc(row.id)} · ${esc(row.name)}</div>
          <div class="cell-sub">${esc(row.product)} · ${esc(row.confidential)}</div>
        </td>
        <td>
          <span class="tag tag-blue">${esc(row.version)}</span>
          <div class="cell-sub">${row.prevVersion ? "替代 " + esc(row.prevVersion) : "首版"}</div>
        </td>
        <td><span class="tag ${docStatusTag(row.status)}">${esc(row.status)}</span></td>
        <td>
          <div>${esc(row.relation)}</div>
          <div class="cell-sub">${esc(row.relationType)}</div>
        </td>
        <td>
          <div>${esc(row.issuedTo)}</div>
          <div class="cell-sub">${row.issuedAt ? esc(row.issuedAt) : "尚未发放"}</div>
        </td>
        <td class="num">${row.copies} 份</td>
        <td>${actions}</td>
      </tr>`;
    })
    .join("");
}

function renderDocRecords(records) {
  const holder = $("#docRecords");
  if (!holder) return;
  holder.innerHTML = records
    .map(
      (row) => `
      <li class="record-row">
        <span class="tag ${row.type === "发放" ? "tag-blue" : "tag-amber"}">${esc(row.type)}</span>
        <div class="record-main">
          <div class="mini-main">${esc(row.drawingId)} · ${esc(row.version)} · ${esc(row.target)}</div>
          <div class="cell-sub">${esc(row.date)} · ${row.copies} 份 · 经办 ${esc(row.operator)}${
        row.receiptId ? " · " + esc(row.receiptId) : ""
      }</div>
        </div>
      </li>`
    )
    .join("");
}

async function loadTrace(nodeId, direction) {
  docState.direction = direction || "forward";
  const res = await API.fetchTrace(nodeId, docState.direction);
  if (res.code !== 0) {
    toast(res.message || "没有找到这条链路");
    return;
  }
  docState.trace = res.data;
  renderTrace(res.data);
}

function renderTrace(path) {
  const holder = $("#traceResult");
  if (!holder) return;
  const levelNames = ["起点", "第 1 层", "第 2 层", "第 3 层", "第 4 层", "第 5 层"];
  const nodes = path.levels.flat();

  holder.innerHTML = `
    <div class="trace-summary">
      <div>
        <strong>${esc(path.start.id)} · ${esc(path.start.title)}</strong>
        <span class="cell-sub">${path.direction === "forward" ? "正向追溯" : "反向倒查"} · 共 ${
    path.levels.length
  } 层 ${nodes.length} 个节点</span>
      </div>
      <span class="tag tag-blue">${path.direction === "forward" ? "原料 → 出货" : "出货 → 原料"}</span>
    </div>
    <div class="trace-rail">
      ${path.levels
        .map(
          (level, index) => `
        <div class="trace-level">
          <div class="trace-level-label">${levelNames[index] || "第 " + index + " 层"}</div>
          ${level
            .map(
              (node) => `
            <div class="trace-node ${index === 0 ? "is-start" : ""}">
              <div class="trace-node-head">
                <span class="tag ${node.type === "原料批次" ? "tag-amber" : node.type === "成品批次" ? "tag-blue" : ""}">${esc(
                node.type
              )}</span>
                <span class="trace-node-id">${esc(node.id)}</span>
              </div>
              <div class="trace-node-title">${esc(node.title)}</div>
              <div class="trace-node-meta">${esc(node.meta)}</div>
              ${
                node.relation
                  ? `<div class="trace-node-link">${esc(node.relation)}${
                      node.qty != null ? " · " + node.qty + " " + esc(node.unit) : ""
                    }</div>`
                  : ""
              }
            </div>`
            )
            .join("")}
        </div>`
        )
        .join('<div class="trace-arrow" aria-hidden="true">→</div>')}
    </div>`;
}

/* ---------------- 库存页 ---------------- */

async function initInventory() {
  bindInvTabs();

  const res = await API.fetchInventory();
  if (res.code !== 0) {
    toast("库存数据读取失败");
    return;
  }
  invState.data = res.data;
  renderInventoryPage();
}

function bindInvTabs() {
  $$("#invSubnav button").forEach((btn) => {
    btn.addEventListener("click", () => applyInvTab(btn.dataset.tab));
  });
}

function applyInvTab(tab) {
  invState.tab = tab;
  $$("#invSubnav button").forEach((btn) => {
    btn.classList.toggle("active", btn.dataset.tab === tab);
  });
  const panels = { ledger: "#invLedger", movements: "#invMovements", stocktake: "#invStocktake" };
  Object.keys(panels).forEach((key) => {
    const panel = $(panels[key]);
    if (panel) panel.hidden = key !== tab;
  });
}

function renderInventoryPage() {
  const data = invState.data;
  if (!data) return;
  const summary = data.summary;

  const metrics = [
    { label: "物料 / 批次", value: `${summary.sku} / ${summary.batchCount}`, hint: "现存量按批次汇总" },
    { label: "库存库值", value: `${toWan(summary.value)} 万`, hint: "现存量 × 单位成本", tone: "tone-blue" },
    {
      label: "低于安全库存",
      value: `${summary.below} 项`,
      hint: "需补采购或调拨",
      tone: summary.below ? "tone-rose" : ""
    },
    {
      label: "物控待处理",
      value: `${summary.pending} 项`,
      hint: `盘点 ${summary.stocktakePending} · 对账 ${summary.reconcilePending}`,
      tone: "tone-amber"
    }
  ];
  $("#invMetrics").innerHTML = metrics
    .map(
      (item) => `
      <div class="metric">
        <div class="metric-label">${esc(item.label)}</div>
        <div class="metric-value ${item.tone || ""}">${esc(item.value)}</div>
        <div class="metric-hint">${esc(item.hint)}</div>
      </div>`
    )
    .join("");

  renderInvLedger(data);
  renderInvMovements(data.movements);
  renderInvStocktake(data);
}

function renderInvLedger(data) {
  const holder = $("#invLedgerBody");
  if (!holder) return;
  holder.innerHTML = data.batches
    .map((batch) => {
      const material = data.materials.find((row) => row.code === batch.material);
      const below = material.qty < material.safety;
      return `
      <tr>
        <td>
          <div class="mini-main">${esc(material.name)}</div>
          <div class="cell-sub">${esc(material.code)} · ${esc(material.spec)}</div>
        </td>
        <td>${esc(batch.id)}<div class="cell-sub">${esc(batch.date)} 入库 · ${esc(batch.supplier)}</div></td>
        <td>${esc(batch.location)}</td>
        <td class="num">${batch.qty} ${esc(material.unit)}${
        batch.adjust ? `<div class="cell-sub">盘差 ${batch.adjust}</div>` : ""
      }</td>
        <td class="num">${material.safety} ${esc(material.unit)}</td>
        <td class="num">${fmtYuan(material.cost)}</td>
        <td class="num">${fmtYuan(batch.value)}</td>
        <td><span class="tag ${below ? "tag-rose" : "tag-blue"}">${below ? "低于安全线" : "正常"}</span></td>
      </tr>`;
    })
    .join("");
}

function renderInvMovements(movements) {
  const holder = $("#invMovementBody");
  if (!holder) return;
  holder.innerHTML = movements
    .map(
      (row) => `
      <tr>
        <td>${esc(row.date)}<div class="cell-sub">${esc(row.time)}</div></td>
        <td>${esc(row.doc)}</td>
        <td><span class="tag ${row.direction === "in" ? "tag-blue" : "tag-amber"}">${esc(row.type)}</span></td>
        <td>${esc(row.material)}<div class="cell-sub">${esc(row.batch)}</div></td>
        <td class="num ${row.direction === "in" ? "tone-blue" : "tone-rose"}">${
        row.direction === "in" ? "+" : "-"
      }${row.qty}</td>
        <td>${esc(row.location)}</td>
        <td>${esc(row.ref)}</td>
        <td class="num">${row.balance}</td>
      </tr>`
    )
    .join("");
}

function renderInvStocktake(data) {
  const reconcile = data.reconcile;
  const reconcileHolder = $("#invReconcile");
  if (reconcileHolder) {
    reconcileHolder.innerHTML = `
      <div class="reconcile-grid">
        <div><span>库存账</span><strong>${fmtYuan(reconcile.stockValue)} 元</strong></div>
        <div><span>财务账</span><strong>${fmtYuan(reconcile.financeValue)} 元</strong></div>
        <div><span>差异</span><strong class="${reconcile.verdict === "需追查" ? "tone-rose" : "tone-blue"}">${
      reconcile.diff >= 0 ? "+" : ""
    }${fmtYuan(reconcile.diff)} 元</strong></div>
        <div><span>容许差异</span><strong>${fmtYuan(reconcile.tolerance)} 元</strong></div>
      </div>
      <div class="reconcile-foot">
        <span class="tag ${reconcile.verdict === "需追查" ? "tag-rose" : "tag-blue"}">${esc(
      reconcile.confirmed ? "已确认" : reconcile.verdict
    )}</span>
        <span class="cell-sub">上次对账 ${esc(reconcile.checkedAt)} · ${esc(reconcile.owner)}</span>
        ${
          reconcile.confirmed
            ? `<button class="text-link muted" type="button" data-inv-action="receipt" data-inv-kind="reconcileStock" data-inv-id="${esc(
                reconcile.warehouse
              )}">看对账回执</button>`
            : `<button class="btn btn-primary btn-sm" type="button" data-inv-action="propose" data-inv-kind="reconcileStock" data-inv-id="${esc(
                reconcile.warehouse
              )}">确认对账</button>`
        }
      </div>`;
  }

  const holder = $("#invStocktakeBody");
  if (!holder) return;
  holder.innerHTML = data.stocktakes
    .map((row) => {
      let actions = '<span class="cell-sub">已核对</span>';
      if (row.status === "待发起") {
        actions = `<button class="text-link" type="button" data-inv-action="propose" data-inv-kind="startStocktake" data-inv-id="${esc(
          row.id
        )}">发起盘点</button>`;
      } else if (row.status === "待调账") {
        actions = `<button class="text-link" type="button" data-inv-action="propose" data-inv-kind="adjustStock" data-inv-id="${esc(
          row.id
        )}">差异调账</button>`;
      } else if (row.adjustReceipt || row.startReceipt) {
        const kind = row.adjustReceipt ? "adjustStock" : "startStocktake";
        actions = `<button class="text-link muted" type="button" data-inv-action="receipt" data-inv-kind="${kind}" data-inv-id="${esc(
          row.id
        )}">看回执</button>`;
      }

      return `
      <tr>
        <td>${esc(row.id)}<div class="cell-sub">${esc(row.date)} · ${esc(row.owner)}</div></td>
        <td>${esc(row.material)} · ${esc(row.name)}<div class="cell-sub">${esc(row.batchId)} · ${esc(
        row.location
      )}</div></td>
        <td class="num">${row.bookQty}${row.adjusted ? `<div class="cell-sub">调后 ${row.currentQty}</div>` : ""}</td>
        <td class="num">${row.countedQty == null ? "—" : row.countedQty}</td>
        <td class="num ${row.diff ? "tone-rose" : ""}">${
        row.diff == null ? "—" : (row.diff > 0 ? "+" : "") + row.diff
      }</td>
        <td><span class="tag ${
          row.status === "待调账" ? "tag-rose" : row.status === "待发起" ? "tag-amber" : "tag-blue"
        }">${esc(row.status)}</span></td>
        <td>${actions}</td>
      </tr>`;
    })
    .join("");

  const valueHolder = $("#invValueBody");
  if (!valueHolder) return;
  const total = data.summary.value || 1;
  valueHolder.innerHTML = data.materials
    .map(
      (row) => `
      <tr>
        <td>${esc(row.name)}<div class="cell-sub">${esc(row.code)}</div></td>
        <td class="num">${row.qty} ${esc(row.unit)}</td>
        <td class="num">${fmtYuan(row.cost)}</td>
        <td class="num">${fmtYuan(row.value)}</td>
        <td class="num">${((row.value / total) * 100).toFixed(1)}%</td>
      </tr>`
    )
    .join("");
}

/* ---------------- 图纸 / 库存提案与回执 ---------------- */

async function openDocProposalDrawer(kind, itemId) {
  const meta = DOC_DRAWER_META[kind] || { title: "图纸处置提案" };
  openDrawer({
    title: meta.title,
    sub: "正在组装参数与影响面…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createDocProposal(kind, itemId);
  if (res.code !== 0) {
    closeDrawer();
    toast(res.message || "提案生成失败");
    return;
  }
  renderDocProposal(res.data);
}

function renderDocProposal(proposal) {
  const meta = DOC_DRAWER_META[proposal.kind] || { title: "图纸处置提案" };
  const fields = proposal.fields
    .map(
      (field) => `<div><span>${esc(field.label)}</span><strong>${esc(field.value)}</strong></div>`
    )
    .join("");

  openDrawer({
    title: meta.title,
    sub: proposal.sub,
    body: `
      <div class="proposal-card">
        <div class="proposal-head">
          <div>
            <h4 class="proposal-title">${esc(proposal.title)}</h4>
            <p class="proposal-sub">${esc(proposal.risk)} · ${esc(proposal.actionId)}</p>
          </div>
          <span class="tag ${proposal.handled ? "tag-blue" : "tag-clay"}">${
      proposal.handled ? "已处置" : "待确认"
    }</span>
        </div>

        <div class="proposal-grid">${fields}</div>

        ${proposal.script ? `<div class="proposal-script">${esc(proposal.script)}</div>` : ""}

        <div class="proposal-impact">${icon("info", 13)}<span>影响面：${esc(
      proposal.impact
    )}</span></div>
        <div class="proposal-impact">${icon("shield", 13)}<span>${
      proposal.needsConfirm
        ? "执行前需要你二次确认"
        : "当前配置已关闭二次确认，点击下方按钮会直接执行"
    }；幂等键：${esc(proposal.idempotency)}</span></div>
      </div>
    `,
    foot: proposal.handled
      ? `<button class="text-link muted" type="button" data-doc-action="receipt" data-doc-kind="${proposal.kind}" data-doc-id="${proposal.itemId}">查看回执</button>
         <button class="btn btn-primary btn-sm" type="button" data-close-drawer>知道了</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
         <button class="btn btn-primary btn-sm" type="button" id="docConfirmBtn">${esc(
           proposal.confirmText
         )}</button>`
  });

  const btn = $("#docConfirmBtn");
  if (btn) btn.onclick = () => requestDocConfirm(proposal);
}

function requestDocConfirm(proposal) {
  // 执行成功后直接展示回执，与货线保持同一套闭环
  const run = async () => {
    const receipt = await executeDocAction(proposal);
    if (!receipt) return false;
    closeDrawer();
    showDocReceiptDrawer(receipt);
    return true;
  };

  // 配置页关闭二次确认后直接执行，与其他主线保持一致
  if (!confirmRequired(proposal.kind)) {
    run();
    return;
  }

  const copy =
    proposal.kind === "issueDrawing"
      ? {
          title: "确认发放图纸？",
          body: `<p>将把 <strong>${esc(proposal.title)}</strong> 发放给 ${esc(
            (proposal.extra || {}).target || ""
          )}。</p>`,
          warning: "发放后旧版同时作废；受控图纸需 3 天内确认签收。",
          confirmText: "确认发放"
        }
      : {
          title: "确认回收旧版图纸？",
          body: `<p>将从 <strong>${esc((proposal.extra || {}).target || "")}</strong> 回收 ${
            (proposal.extra || {}).copies || 0
          } 份旧图。</p>`,
          warning: "回收后旧版归档，不再参与生产；未回收会继续计入今日待办。",
          confirmText: "确认回收"
        };

  openModal({
    title: copy.title,
    body: copy.body,
    warning: copy.warning,
    confirmText: copy.confirmText,
    onConfirm: run
  });
}

async function executeDocAction(proposal) {
  const res = await API.sendDocAction({ kind: proposal.kind, itemId: proposal.itemId });
  if (res.code !== 0) {
    toast(res.message || "处置失败，请重试");
    return null;
  }

  toast(`${res.data.actionName}已完成`);
  // 处置后刷新图纸页，让台账、记录与今日页同步收敛
  if (document.body.dataset.page === "drawings") await initDrawings();
  return res.data;
}

async function openDocReceiptDrawer(kind, itemId) {
  const res = await API.fetchDocReceipt(kind, itemId);
  if (res.code !== 0) {
    toast(res.message || "该事项今天还没有回执");
    return;
  }
  showDocReceiptDrawer(res.data);
}

function showDocReceiptDrawer(receipt) {
  const hint =
    receipt.kind === "issueDrawing"
      ? "发放已登记，3 天内没有签收会再次提醒。"
      : "旧版已回收归档，新版发放后可继续生产。";

  openDrawer({
    title: "处置回执",
    sub: "回执已记录，今日页指标同步更新",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">${esc(receipt.status)}</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>处置时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>动作</span><strong>${esc(receipt.actionName)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">${esc(receipt.message)}</p>
        <p class="receipt-next">影响面：${esc(receipt.impact)}</p>
        <p class="receipt-next">下一步：${esc(receipt.nextFollowUp)}。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("info", 15)}<div>${esc(
      hint
    )}</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="drawings.html">去图纸与溯源</a>
    `
  });
}

async function openInvProposalDrawer(kind, itemId) {
  const meta = INV_DRAWER_META[kind] || { title: "库存处置提案" };
  openDrawer({
    title: meta.title,
    sub: "正在组装参数与影响面…",
    body: '<div class="empty">正在生成提案…</div>'
  });

  const res = await API.createInvProposal(kind, itemId);
  if (res.code !== 0) {
    closeDrawer();
    toast(res.message || "提案生成失败");
    return;
  }
  renderInvProposal(res.data);
}

function renderInvProposal(proposal) {
  const meta = INV_DRAWER_META[proposal.kind] || { title: "库存处置提案" };
  const fields = proposal.fields
    .map(
      (field) => `<div><span>${esc(field.label)}</span><strong>${esc(field.value)}</strong></div>`
    )
    .join("");
  const extra = proposal.extra || {};

  openDrawer({
    title: meta.title,
    sub: proposal.sub,
    body: `
      <div class="proposal-card">
        <div class="proposal-head">
          <div>
            <h4 class="proposal-title">${esc(proposal.title)}</h4>
            <p class="proposal-sub">${esc(proposal.risk)} · ${esc(proposal.actionId)}</p>
          </div>
          <span class="tag ${proposal.handled ? "tag-blue" : "tag-clay"}">${
      proposal.handled ? "已处置" : "待确认"
    }</span>
        </div>

        <div class="proposal-grid">${fields}</div>

        ${proposal.script ? `<div class="proposal-script">${esc(proposal.script)}</div>` : ""}

        ${
          extra.verdict
            ? `<div class="proposal-impact" style="color:${
                extra.verdict === "需追查" ? "var(--rose-deep)" : "var(--blue-deep)"
              }">${icon("shield", 13)}<span>按当前容许差异，对账结论为「${esc(
                extra.verdict
              )}」。</span></div>`
            : ""
        }

        <div class="proposal-impact">${icon("info", 13)}<span>影响面：${esc(
      proposal.impact
    )}</span></div>
        <div class="proposal-impact">${icon("shield", 13)}<span>${
      proposal.needsConfirm
        ? "执行前需要你二次确认"
        : "当前配置已关闭二次确认，点击下方按钮会直接执行"
    }；幂等键：${esc(proposal.idempotency)}</span></div>
      </div>
    `,
    foot: proposal.handled
      ? `<button class="text-link muted" type="button" data-inv-action="receipt" data-inv-kind="${proposal.kind}" data-inv-id="${proposal.itemId}">查看回执</button>
         <button class="btn btn-primary btn-sm" type="button" data-close-drawer>知道了</button>`
      : `<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>取消</button>
         <button class="btn btn-primary btn-sm" type="button" id="invConfirmBtn">${esc(
           proposal.confirmText
         )}</button>`
  });

  const btn = $("#invConfirmBtn");
  if (btn) btn.onclick = () => requestInvConfirm(proposal);
}

function requestInvConfirm(proposal) {
  // 执行成功后直接展示回执，与货线保持同一套闭环
  const run = async () => {
    const receipt = await executeInvAction(proposal);
    if (!receipt) return false;
    closeDrawer();
    showInvReceiptDrawer(receipt);
    return true;
  };

  // 配置页关闭二次确认后直接执行，与其他主线保持一致
  if (!confirmRequired(proposal.kind)) {
    run();
    return;
  }

  const copy = {
    startStocktake: {
      title: "确认发起盘点？",
      body: `<p>将生成 <strong>${esc(proposal.title)}</strong> 盘点任务，并通知盘点人。</p>`,
      warning: "发起后今天 18:00 前需录入实盘数，账面数会被锁定。",
      confirmText: "确认发起"
    },
    adjustStock: {
      title: "确认按实盘调账？",
      body: `<p>将按实盘数调整 <strong>${esc(proposal.title)}</strong>。</p>`,
      warning: "调账会同时改现存量、库值、出入库流水与对账差异，不能重复执行。",
      confirmText: "确认调账"
    },
    reconcileStock: {
      title: "确认这次对账？",
      body: "<p>将把当前库存账与财务账的差异记入对账结果。</p>",
      warning: "差异超过容许值时会标记“需追查”，确认后进入下月对账周期。",
      confirmText: "确认对账"
    }
  }[proposal.kind] || {
    title: "确认执行？",
    body: `<p>${esc(proposal.impact)}</p>`,
    warning: "",
    confirmText: "确认"
  };

  openModal({
    title: copy.title,
    body: copy.body,
    warning: copy.warning,
    confirmText: copy.confirmText,
    onConfirm: run
  });
}

async function executeInvAction(proposal) {
  const res = await API.sendInvAction({ kind: proposal.kind, itemId: proposal.itemId });
  if (res.code !== 0) {
    toast(res.message || "处置失败，请重试");
    return null;
  }

  toast(`${res.data.actionName}已完成`);
  // 处置后刷新库存页，让批次、库值、流水与对账同步收敛
  if (document.body.dataset.page === "inventory") await initInventory();
  return res.data;
}

async function openInvReceiptDrawer(kind, itemId) {
  const res = await API.fetchInvReceipt(kind, itemId);
  if (res.code !== 0) {
    toast(res.message || "该事项今天还没有回执");
    return;
  }
  showInvReceiptDrawer(res.data);
}

function showInvReceiptDrawer(receipt) {
  const hint =
    receipt.kind === "adjustStock"
      ? "调账已写入流水，现存量、库值与对账差异已同步。"
      : receipt.kind === "reconcileStock"
      ? "对账结论已记录，下月 1 日自动生成新一期。"
      : "盘点任务已发起，录入实盘数后差异会进入调账。";

  openDrawer({
    title: "处置回执",
    sub: "回执已记录，今日页指标同步更新",
    body: `
      <div class="receipt-card" style="margin-top:0">
        <div class="receipt-top">
          <span class="receipt-icon">${icon("check", 18)}</span>
          <div>
            <h3 class="receipt-title">${esc(receipt.status)}</h3>
            <p class="receipt-sub">${esc(receipt.receiptId)}</p>
          </div>
        </div>
        <div class="receipt-meta">
          <div><span>处置时间</span><strong>今天 ${esc(receipt.sentAt)}</strong></div>
          <div><span>动作</span><strong>${esc(receipt.actionName)}</strong></div>
          <div><span>状态</span><strong>${esc(receipt.status)}</strong></div>
        </div>
        <p class="receipt-next">${esc(receipt.message)}</p>
        <p class="receipt-next">影响面：${esc(receipt.impact)}</p>
        <p class="receipt-next">下一步：${esc(receipt.nextFollowUp)}。</p>
      </div>

      <div class="notice blue" style="margin-top:16px">${icon("info", 15)}<div>${esc(
      hint
    )}</div></div>
    `,
    foot: `
      <button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>
      <a class="btn btn-primary btn-sm" href="inventory.html">去库存页</a>
    `
  });
}

/* ---------------- 数据概览：轻量 SVG 图表与下钻 ---------------- */

const ovState = { range: "30d", data: null };

// 图表配色沿用页面现有的 clay / blue / amber / rose
const OV_DONUT_COLORS = [
  "var(--clay)",
  "var(--blue)",
  "var(--amber)",
  "var(--rose)",
  "var(--ink-3)"
];

function ovColorVar(tone) {
  if (tone === "blue") return "var(--blue)";
  if (tone === "amber") return "var(--amber)";
  if (tone === "rose") return "var(--rose)";
  if (tone === "neutral") return "var(--ink-3)";
  return "var(--clay)";
}

// 横向条形图：适合客户、工单、缺料这类带名称的对比
function ovHBars(items, options = {}) {
  if (!items.length) {
    return `<div class="empty">${esc(options.empty || "窗口内暂无数据")}</div>`;
  }
  const max = options.max || Math.max(...items.map((row) => Math.abs(Number(row.value) || 0)), 1);
  return `<div class="ov-bars">${items
    .map((item) => {
      const value = Math.abs(Number(item.value) || 0);
      const pct = value ? Math.max(2, Math.round((value / max) * 100)) : 0;
      const drill = item.drill
        ? `data-ov-drill="${item.drill}" data-ov-id="${esc(item.id)}"`
        : "";
      return `<button class="ov-bar-row" type="button" ${drill}>
        <span class="ov-bar-label"><strong>${esc(item.label)}</strong>${
        item.sub ? `<small>${esc(item.sub)}</small>` : ""
      }</span>
        <span class="ov-bar-track"><span class="ov-bar-fill" style="width:${pct}%;background:${ovColorVar(
        item.tone
      )}"></span></span>
        <span class="ov-bar-value">${esc(item.display)}</span>
      </button>`;
    })
    .join("")}</div>`;
}

// 分组横向条形：一行两组，用于应收与逾期同客户对比
function ovGroupedBars(items, options = {}) {
  if (!items.length) {
    return `<div class="empty">${esc(options.empty || "窗口内暂无数据")}</div>`;
  }
  const max =
    options.max ||
    Math.max(
      ...items.flatMap((item) => item.values.map((value) => Math.abs(Number(value.value) || 0))),
      1
    );
  return `<div class="ov-group-list">${items
    .map((item) => {
      const drill = item.drill
        ? `data-ov-drill="${item.drill}" data-ov-id="${esc(item.id)}"`
        : "";
      return `<div class="ov-group-row" ${drill} role="button" tabindex="0">
        <div class="ov-group-label"><strong>${esc(item.label)}</strong><span>${esc(
        item.sub || ""
      )}</span></div>
        ${item.values
          .map((value) => {
            const number = Math.abs(Number(value.value) || 0);
            const pct = number ? Math.max(2, Math.round((number / max) * 100)) : 0;
            return `<div class="ov-group-line">
              <span class="ov-group-key">${esc(value.label)}</span>
              <span class="ov-bar-track"><span class="ov-bar-fill" style="width:${pct}%;background:${ovColorVar(
              value.tone
            )}"></span></span>
              <span class="ov-bar-value">${esc(value.display)}</span>
            </div>`;
          })
          .join("")}
      </div>`;
    })
    .join("")}</div>`;
}

// 纵向柱状图：适合按工序、阶段、日期分桶的对比
function ovColumns(items, options = {}) {
  if (!items.length) {
    return `<div class="empty">${esc(options.empty || "窗口内暂无数据")}</div>`;
  }
  const width = 360;
  const height = 182;
  const pad = { left: 26, right: 10, top: 18, bottom: 36 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const max = options.max || Math.max(...items.map((row) => Number(row.value) || 0), 1);
  const step = innerW / items.length;
  const barW = Math.min(30, step * 0.54);
  const ticks = [0, 0.5, 1]
    .map((ratio) => {
      const y = pad.top + innerH * (1 - ratio);
      return `<line class="ov-gridline" x1="${pad.left}" y1="${y}" x2="${
      width - pad.right
    }" y2="${y}" />`;
    })
    .join("");
  const target = options.target
    ? (() => {
        const y = pad.top + innerH * (1 - Math.min(1, options.target / max));
        return `<line class="ov-target" x1="${pad.left}" y1="${y}" x2="${
        width - pad.right
      }" y2="${y}" /><text class="ov-target-label" x="${width - pad.right}" y="${
        y - 4
      }" text-anchor="end">预警线 ${options.target}${options.unit || ""}</text>`;
      })()
    : "";
  const bars = items
    .map((item, index) => {
      const value = Math.max(0, Number(item.value) || 0);
      const barH = value ? Math.max(2, (value / max) * innerH) : 0;
      const x = pad.left + step * index + (step - barW) / 2;
      const y = pad.top + innerH - barH;
      const center = x + barW / 2;
      const drill = item.drill
        ? `data-ov-drill="${item.drill}" data-ov-id="${esc(item.id)}"`
        : "";
      return `<g class="ov-col" ${drill} role="button" tabindex="0">
        <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="4" style="fill:${ovColorVar(
        item.tone
      )}" />
        <text class="ov-col-value" x="${center}" y="${Math.max(
        pad.top + 9,
        y - 5
      )}" text-anchor="middle">${esc(item.display)}</text>
        <text class="ov-col-label" x="${center}" y="${height - 16}" text-anchor="middle">${esc(
        item.label
      )}</text>
      </g>`;
    })
    .join("");
  return `<div class="ov-columns"><svg viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(
    options.label || "柱状图"
  )}">${ticks}${target}${bars}</svg></div>`;
}

// 环形图：适合账期分布与库值构成
function ovDonut(items, options = {}) {
  const rows = items.filter((item) => Number(item.value) > 0);
  if (!rows.length) {
    return `<div class="empty">${esc(options.empty || "窗口内暂无数据")}</div>`;
  }
  const total = rows.reduce((sum, item) => sum + Number(item.value), 0);
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let offset = 0;
  const segments = rows
    .map((item, index) => {
      const fraction = Number(item.value) / total;
      const dash = `${fraction * circumference} ${circumference - fraction * circumference}`;
      const color = item.tone
        ? ovColorVar(item.tone)
        : OV_DONUT_COLORS[index % OV_DONUT_COLORS.length];
      const drill = item.drill
        ? `data-ov-drill="${item.drill}" data-ov-id="${esc(item.id)}"`
        : "";
      const segment = `<circle class="ov-donut-seg" cx="80" cy="80" r="${radius}" fill="none" style="stroke:${color}" stroke-width="22" stroke-dasharray="${dash}" stroke-dashoffset="${-offset}" transform="rotate(-90 80 80)" ${drill} />`;
      offset += fraction * circumference;
      return segment;
    })
    .join("");
  const legend = rows
    .map((item, index) => {
      const color = item.tone
        ? ovColorVar(item.tone)
        : OV_DONUT_COLORS[index % OV_DONUT_COLORS.length];
      const drill = item.drill
        ? `data-ov-drill="${item.drill}" data-ov-id="${esc(item.id)}"`
        : "";
      return `<button type="button" class="ov-donut-legend-row" ${drill}>
        <span class="ov-dot" style="background:${color}"></span>
        <span>${esc(item.label)}</span>
        <strong>${esc(item.display)}</strong>
      </button>`;
    })
    .join("");
  return `<div class="ov-donut-wrap">
    <svg class="ov-donut" viewBox="0 0 160 160" role="img" aria-label="${esc(
    options.label || "环形图"
  )}">
      ${segments}
      <text class="ov-donut-total" x="80" y="76" text-anchor="middle">${esc(
    options.centerValue || ""
  )}</text>
      <text class="ov-donut-sub" x="80" y="94" text-anchor="middle">${esc(
    options.centerLabel || "合计"
  )}</text>
    </svg>
    <div class="ov-donut-legend">${legend}</div>
  </div>`;
}

async function initOverview() {
  bindOvRange();
  await loadOverview();
}

function bindOvRange() {
  $$("#ovRange button").forEach((button) => {
    button.addEventListener("click", async () => {
      if (ovState.range === button.dataset.range) return;
      ovState.range = button.dataset.range;
      $$("#ovRange button").forEach((item) => {
        item.classList.toggle("active", item === button);
      });
      await loadOverview();
    });
  });

  // 图表下钻：所有图表共用 data-ov-drill 代理
  document.addEventListener("click", (event) => {
    const hit = event.target.closest("[data-ov-drill]");
    if (!hit) return;
    openOverviewDrill(hit.dataset.ovDrill, hit.dataset.ovId);
  });
}

async function loadOverview() {
  const res = await API.fetchOverview(ovState.range);
  if (res.code !== 0) {
    toast("概览数据读取失败");
    return;
  }
  ovState.data = res.data;
  renderOverview();
}

function renderOverview() {
  const data = ovState.data;
  $("#ovRangeNote").textContent = `${data.range.label} · ${data.range.start} 至 ${
    data.range.end
  } · 数据截至 ${DB.meta.dataTime}`;
  renderOvMetrics(data);
  renderOvMoney(data.money);
  renderOvGoods(data.goods);
  renderOvQuality(data.quality);
  renderOvAffairs(data.affairs);
  renderOvInventory(data.inventory);
}

// 顶部四个时点指标：与下方图表共用同一次聚合结果
function renderOvMetrics(data) {
  const overdueAge = data.affairs.byAge.find((row) => row.id === "gte2");
  const metrics = [
    {
      label: "应收余额",
      value: `${toWan(data.money.receivableAll)} 万`,
      hint: `窗口内跟进 ${data.money.customers.length} 家 / 全部 ${data.money.countAll} 家`
    },
    {
      label: "逾期金额",
      value: `${toWan(data.money.overdueAll)} 万`,
      hint: `${DB.summary.creditOverCustomers} 家已超信用额度`,
      tone: "tone-rose"
    },
    {
      label: "待审批",
      value: `${data.affairs.items.length} 个`,
      hint: `≥2 天 ${overdueAge ? overdueAge.value : 0} 个 · 今日已批 ${
        data.affairs.approvedToday
      } 个`,
      tone: "tone-amber"
    },
    {
      label: "库存库值",
      value: `${toWan(data.inventory.value)} 万`,
      hint: `对账差 ${fmtYuan(data.inventory.reconcile.diff)} 元`,
      tone: "tone-blue"
    }
  ];
  $("#ovMetrics").innerHTML = metrics
    .map(
      (metric) => `<div class="metric">
        <div class="metric-label">${esc(metric.label)}</div>
        <div class="metric-value ${metric.tone || ""}">${esc(metric.value)}</div>
        <div class="metric-hint">${esc(metric.hint)}</div>
      </div>`
    )
    .join("");
}

function renderOvMoney(money) {
  const top = [...money.customers].sort((left, right) => right.receivable - left.receivable).slice(0, 6);
  const maxReceivable = Math.max(...top.map((row) => row.receivable), 1);
  $("#ovMoneyReceivable").innerHTML = top.length
    ? `<div class="ov-legend">
        <span><i class="ov-dot" style="background:var(--clay)"></i>应收</span>
        <span><i class="ov-dot" style="background:var(--rose)"></i>逾期</span>
        <span class="ov-legend-note">窗口内 ${money.customers.length} 家 · 展示前 ${top.length} 家</span>
      </div>
      ${ovGroupedBars(
        top.map((row) => ({
          id: row.id,
          label: row.name,
          sub: `${row.id} · ${row.terms}`,
          drill: "money:customer",
          values: [
            {
              label: "应收",
              value: row.receivable,
              display: `${toWan(row.receivable)} 万`,
              tone: "clay"
            },
            {
              label: "逾期",
              value: row.overdue,
              display: `${toWan(row.overdue)} 万`,
              tone: "rose"
            }
          ]
        })),
        { max: maxReceivable }
      )}`
    : `<div class="empty">当前窗口没有跟进记录，试试切到近 30 天或本季。</div>`;

  $("#ovMoneyTerms").innerHTML = money.terms.length
    ? ovDonut(
        money.terms.map((row) => ({
          id: row.label,
          label: row.label,
          value: row.value,
          display: `${toWan(row.value)} 万`,
          drill: "money:terms"
        })),
        {
          centerValue: toWan(money.receivable),
          centerLabel: "万应收",
          label: "账期分布"
        }
      )
    : `<div class="empty">当前窗口没有应收记录。</div>`;

  const rate = money.receivableAll
    ? Math.round((money.collected / money.receivableAll) * 1000) / 10
    : 0;
  $("#ovMoneyCollected").innerHTML = `
    ${ovHBars(
      [
        {
          id: "collected",
          label: "本周已回款",
          sub: "今日页同源",
          value: money.collected,
          display: `${toWan(money.collected)} 万`,
          tone: "blue",
          drill: "money:collected"
        },
        {
          id: "receivableAll",
          label: "应收余额",
          sub: "全部客户",
          value: money.receivableAll,
          display: `${toWan(money.receivableAll)} 万`,
          tone: "clay",
          drill: "money:collected"
        },
        {
          id: "overdueAll",
          label: "逾期余额",
          sub: "其中已逾期",
          value: money.overdueAll,
          display: `${toWan(money.overdueAll)} 万`,
          tone: "rose",
          drill: "money:collected"
        }
      ],
      { max: money.receivableAll || 1 }
    )}
    <div class="ov-panel-note">回款口径与今日页「本周已回款」一致，占应收余额 ${rate}%；原型只提供本周累计，切换范围不另造回款流水。</div>
  `;
}

function renderOvGoods(goods) {
  const orders = [...goods.orders].sort((left, right) => left.progress - right.progress);
  $("#ovGoodsOrders").innerHTML = orders.length
    ? `<div class="ov-panel-note" style="margin-top:0;margin-bottom:10px">延期 ${
        goods.delayed.length
      } 个 · 待派工 ${goods.dispatchPending.length} 项</div>` +
      ovHBars(
        orders.map((row) => ({
          id: row.id,
          label: row.id,
          sub: `${row.product} · ${row.customer}`,
          value: row.progress,
          display: `${row.progress}%`,
          tone: row.progress < 40 ? "rose" : row.progress < 70 ? "amber" : "blue",
          drill: "goods:order"
        })),
        { max: 100, empty: "窗口内没有在制工单。" }
      )
    : `<div class="empty">窗口内没有在制工单。</div>`;

  $("#ovGoodsStages").innerHTML = goods.stages.some((row) => row.value)
    ? ovColumns(
        goods.stages.map((row) => ({
          id: row.id,
          label: row.label,
          value: row.value,
          display: `${row.value}`,
          tone: row.value ? "blue" : "neutral",
          drill: "goods:stage"
        })),
        {
          max: Math.max(...goods.stages.map((row) => row.value), 1),
          label: "委外阶段分布",
          empty: "窗口内没有外协单。"
        }
      ) +
      `<div class="ov-panel-note">外协单 ${goods.outsourcing.length} 张 · 合同金额 ${toWan(
        goods.outsourcing.reduce((sum, row) => sum + row.amount, 0)
      )} 万</div>`
    : `<div class="empty">窗口内没有外协单。</div>`;

  const shortages = goods.shortages;
  $("#ovGoodsShortages").innerHTML = shortages.length
    ? ovHBars(
        shortages.map((row) => ({
          id: row.code,
          label: row.name,
          sub: `${row.code} · 可用 ${row.available} / 安全 ${row.safety} ${row.unit}`,
          value: row.gap,
          display: `缺口 ${row.gap} ${row.unit}`,
          tone: "rose",
          drill: "goods:shortage"
        })),
        { max: Math.max(...shortages.map((row) => row.gap), 1) }
      ) +
      `<div class="ov-panel-note">缺料会同时影响工单与外协发料；点击条目看受影响工单与供应商。</div>`
    : `<div class="empty">今日缺料已处置，暂无未结缺口。</div>`;
}

function renderOvQuality(quality) {
  $("#ovQualityYield").innerHTML = quality.byStep.length
    ? ovColumns(
        quality.byStep.map((row) => ({
          id: row.id,
          label: row.label,
          value: row.yieldRate,
          display: `${row.yieldRate}%`,
          tone: row.yieldRate < quality.yieldAlert ? "rose" : "blue",
          drill: "quality:step"
        })),
        { max: 100, target: quality.yieldAlert, unit: "%", label: "工序良率" }
      ) +
      `<div class="ov-panel-note">综合良率 ${quality.yieldRate}% · 预警线 ${
        quality.yieldAlert
      }% · 样本 ${quality.qty} 件</div>`
    : `<div class="empty">窗口内没有报工样本。</div>`;

  $("#ovQualityBad").innerHTML = quality.byStep.length
    ? ovColumns(
        quality.byStep.map((row) => ({
          id: row.id,
          label: row.label,
          value: row.badRate,
          display: `${row.badRate}%`,
          tone: row.badRate > 3 ? "rose" : "amber",
          drill: "quality:step"
        })),
        {
          max: Math.max(...quality.byStep.map((row) => row.badRate), 5),
          label: "工序不良率"
        }
      ) +
      `<div class="ov-panel-note">不良 ${quality.bad} 件 / 样本 ${quality.qty} 件；按工序报工数量加权。</div>`
    : `<div class="empty">窗口内没有报工样本。</div>`;
}

function renderOvAffairs(affairs) {
  $("#ovAffairsVolume").innerHTML = affairs.byType.length
    ? ovColumns(
        affairs.byType.map((row) => ({
          id: row.type,
          label: row.type,
          value: row.value,
          display: `${row.value} 单`,
          tone: row.type === "付款申请" ? "clay" : "amber",
          drill: "affairs:type"
        })),
        {
          max: Math.max(...affairs.byType.map((row) => row.value), 1),
          label: "待办审批量"
        }
      ) +
      `<div class="ov-panel-note">待办 ${affairs.items.length} 单 · 今日已批 ${
        affairs.approvedToday
      } 单 · 窗口内已处置 ${affairs.processed} 项</div>`
    : `<div class="empty">当前没有待办审批。</div>`;

  $("#ovAffairsAge").innerHTML = affairs.items.length
    ? ovColumns(
        affairs.byAge.map((row) => ({
          id: row.id,
          label: row.label,
          value: row.value,
          display: `${row.value} 单`,
          tone: row.id === "gte2" ? "rose" : row.id === "1to2" ? "amber" : "blue",
          drill: "affairs:age"
        })),
        {
          max: Math.max(...affairs.byAge.map((row) => row.value), 1),
          label: "处理时长分布"
        }
      ) +
      `<div class="ov-panel-note">按当前等待时长分档；≥2 天的单建议先催办或转交。</div>`
    : `<div class="empty">当前没有待办审批。</div>`;
}

function renderOvInventory(inventory) {
  const materials = [...inventory.materials].sort((left, right) => right.value - left.value);
  $("#ovInvValue").innerHTML = materials.length
    ? ovDonut(
        materials.map((row) => ({
          id: row.code,
          label: row.name,
          value: row.value,
          display: `${toWan(row.value)} 万`,
          drill: "inventory:material"
        })),
        {
          centerValue: toWan(inventory.value),
          centerLabel: "万库值",
          label: "库值构成"
        }
      ) +
      `<div class="ov-panel-note">物料 ${materials.length} 项 · 批次 ${
        inventory.batches.length
      } 个 · 低于安全线 ${inventory.materials.filter((row) => row.below).length} 项</div>`
    : `<div class="empty">暂无库存数据。</div>`;

  $("#ovInvTurnover").innerHTML = inventory.buckets.length
    ? ovColumns(
        inventory.buckets.map((row) => ({
          id: row.id,
          label: row.label,
          value: row.outValue,
          display: row.outValue ? `${toWan(row.outValue)} 万` : "0",
          tone: row.outValue ? "blue" : "neutral",
          drill: "inventory:bucket"
        })),
        {
          max: Math.max(...inventory.buckets.map((row) => row.outValue), 1),
          label: "出库金额与周转"
        }
      ) +
      `<div class="ov-panel-note">出库 ${toWan(inventory.outValue)} 万 · 入库 ${toWan(
        inventory.inValue
      )} 万 · 周转 ${inventory.turnoverTimes} 次 / ${
        inventory.turnoverDays
      } 天（出库金额 ÷ 当前库值）</div>`
    : `<div class="empty">窗口内没有出入库流水。</div>`;

  const stocktakes = inventory.stocktakes;
  const maxDiff = Math.max(...stocktakes.map((row) => Math.abs(Number(row.diff) || 0)), 1);
  $("#ovInvStocktake").innerHTML = stocktakes.length
    ? ovColumns(
        stocktakes.map((row) => ({
          id: row.id,
          label: row.id,
          value: Math.abs(Number(row.diff) || 0),
          display:
            row.diff == null ? "待录入" : `${row.diff > 0 ? "+" : ""}${row.diff} 件`,
          tone:
            row.diff == null
              ? "amber"
              : Number(row.diff) < 0
              ? "rose"
              : Number(row.diff) > 0
              ? "blue"
              : "neutral",
          drill: "inventory:stocktake"
        })),
        { max: maxDiff, label: "盘点差异" }
      ) +
      `<div class="ov-panel-note">盘点 ${stocktakes.length} 张 · 差异合计 ${
        inventory.diffQty
      } 件 / ${fmtYuan(inventory.diffValue)} 元；调账后库值和对账差会一起变。</div>`
    : `<div class="empty">窗口内没有盘点单。</div>`;
}

// 图表下钻：统一打开抽屉，落到客户、工单、外协单、批次或单据
function openOverviewDrill(kind, id) {
  const data = ovState.data;
  if (!data) return;
  const closeBtn = '<button class="btn btn-ghost btn-sm" type="button" data-close-drawer>关闭</button>';

  if (kind === "money:customer") {
    openCustomerDrawer(id);
    return;
  }

  if (kind === "money:terms") {
    const rows = data.money.customers.filter((row) => row.terms === id);
    const amount = rows.reduce((sum, row) => sum + row.receivable, 0);
    const overdue = rows.reduce((sum, row) => sum + row.overdue, 0);
    openDrawer({
      title: `账期 · ${id}`,
      sub: `${rows.length} 家 · 应收 ${toWan(amount)} 万 · 逾期 ${toWan(overdue)} 万`,
      body: rows.length
        ? `<div class="notice">${icon("info", 15)}<div>按窗口内最近跟进的客户汇总；点客户可继续看钱线详情。</div></div>
          <ul class="mini-list" style="margin-top:14px">${rows
            .map(
              (row) => `<li class="ov-click-row" data-ov-drill="money:customer" data-ov-id="${esc(
                row.id
              )}">
              <div><div class="mini-main">${esc(row.name)}</div><div class="mini-sub">${esc(
                row.id
              )} · 到期 ${esc(row.dueDate)} · 逾期 ${row.overdueDays} 天</div></div>
              <div class="mini-value">${toWan(row.receivable)} 万<small> 应收</small></div>
            </li>`
            )
            .join("")}</ul>`
        : `<div class="empty">该账期当前没有客户。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="money.html">去钱线</a>`
    });
    return;
  }

  if (kind === "money:collected") {
    const rate = data.money.receivableAll
      ? Math.round((data.money.collected / data.money.receivableAll) * 1000) / 10
      : 0;
    openDrawer({
      title: "回款与应收",
      sub: "本周口径 · 与今日页同源",
      body: `<div class="notice">${icon("info", 15)}<div>回款只取今日页的「本周已回款」，原型没有逐笔回款流水；此处不另造样例。</div></div>
        <div class="answer-metrics" style="margin-top:16px">
          <div class="answer-metric"><div class="answer-metric-label">本周已回款</div><div class="answer-metric-value">${toWan(
            data.money.collected
          )} <small>万</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">应收余额</div><div class="answer-metric-value">${toWan(
            data.money.receivableAll
          )} <small>万</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">逾期余额</div><div class="answer-metric-value">${toWan(
            data.money.overdueAll
          )} <small>万</small></div></div>
        </div>
        <div class="ov-panel-note">回款率 ${rate}%。如需按周 / 按月回款趋势，需要接入收款流水后再补充。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="money.html">去钱线</a>`
    });
    return;
  }

  if (kind === "goods:order") {
    const order = data.goods.orders.find((row) => row.id === id);
    if (!order) {
      toast("工单不在当前窗口");
      return;
    }
    const statusMap = {
      done: ["已完成", "tag-blue"],
      doing: ["进行中", "tag-blue"],
      stuck: ["卡住", "tag-rose"],
      todo: ["待开始", "tag-neutral"]
    };
    openDrawer({
      title: `${order.id} · ${order.product}`,
      sub: `${order.customer} · 计划 ${order.plan} · 交期 ${order.due}`,
      body: `<div class="answer-metrics">
          <div class="answer-metric"><div class="answer-metric-label">当前进度</div><div class="answer-metric-value">${order.progress}<small>%</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">计划数量</div><div class="answer-metric-value">${order.qty}<small> ${esc(
        order.unit
      )}</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">责任人</div><div class="answer-metric-value" style="font-size:20px">${esc(
            order.owner
          )}</div></div>
        </div>
        <div class="section" style="margin-top:20px">
          <div class="section-title" style="font-size:16px">工序进度</div>
          <div class="table-wrap"><table class="data-table"><thead><tr><th>工序</th><th>状态</th><th class="num">完成 / 计划</th><th class="num">工时</th><th class="num">良率</th><th>责任人</th></tr></thead><tbody>
            ${order.steps
              .map((step) => {
                const status = statusMap[step.status] || ["待开始", "tag-neutral"];
                return `<tr><td>${esc(step.name)}</td><td><span class="tag ${
                  status[1]
                }">${status[0]}</span></td><td class="num">${step.done}/${step.qty}</td><td class="num">${
                  step.hours
                }h</td><td class="num">${
                  step.yieldRate == null ? "—" : `${step.yieldRate}%`
                }</td><td>${esc(step.owner)}</td></tr>`;
              })
              .join("")}
          </tbody></table></div>
        </div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="production.html">去生产</a>`
    });
    return;
  }

  if (kind === "goods:stage") {
    const rows = data.goods.outsourcing.filter((row) => row.stage === id);
    openDrawer({
      title: `委外阶段 · ${id}`,
      sub: `${rows.length} 张外协单`,
      body: rows.length
        ? `<ul class="mini-list">${rows
            .map(
              (row) => `<li>
              <div><div class="mini-main">${esc(row.id)} · ${esc(row.item)}</div><div class="mini-sub">${esc(
                row.supplier
              )} · 交期 ${esc(row.due)} · 关联 ${esc(row.orderId || "—")}</div></div>
              <div class="mini-value">${toWan(row.amount)} 万<small> 合同</small></div>
            </li>`
            )
            .join("")}</ul>`
        : `<div class="empty">该阶段当前没有外协单。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="production.html">去生产</a>`
    });
    return;
  }

  if (kind === "goods:shortage") {
    const row = data.goods.shortages.find((item) => item.code === id);
    if (!row) {
      toast("该缺料已处置");
      return;
    }
    openDrawer({
      title: `缺料 · ${row.name}`,
      sub: `${row.code} · 可用 ${row.available} / 安全 ${row.safety} ${row.unit}`,
      body: `<div class="notice">${icon("alert", 15)}<div>缺口 ${row.gap} ${esc(
        row.unit
      )}，会同时影响在制工单与外协发料。</div></div>
        <div class="answer-metrics" style="margin-top:16px">
          <div class="answer-metric"><div class="answer-metric-label">可用</div><div class="answer-metric-value">${row.available}<small> ${esc(
        row.unit
      )}</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">安全库存</div><div class="answer-metric-value">${row.safety}<small> ${esc(
        row.unit
      )}</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">采购单价</div><div class="answer-metric-value">${fmtYuan(
            row.price
          )}<small> 元</small></div></div>
        </div>
        <div class="ov-panel-note">影响工单：${esc((row.affected || []).join("、") || "—")}；建议供应商：${esc(
        row.supplier || "—"
      )}。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="goods.html">去货线</a>`
    });
    return;
  }

  if (kind === "quality:step") {
    const rows = data.quality.samples.filter((row) => row.step === id);
    const qty = rows.reduce((sum, row) => sum + row.qty, 0);
    const good = rows.reduce((sum, row) => sum + row.good, 0);
    const bad = qty - good;
    openDrawer({
      title: `工序质量 · ${id}`,
      sub: `${rows.length} 条报工样本 · 良率 ${
        qty ? Math.round((good / qty) * 1000) / 10 : 0
      }%`,
      body: rows.length
        ? `<div class="answer-metrics">
            <div class="answer-metric"><div class="answer-metric-label">样本</div><div class="answer-metric-value">${qty}<small> 件</small></div></div>
            <div class="answer-metric"><div class="answer-metric-label">良品</div><div class="answer-metric-value">${good}<small> 件</small></div></div>
            <div class="answer-metric"><div class="answer-metric-label">不良</div><div class="answer-metric-value tone-rose">${bad}<small> 件</small></div></div>
          </div>
          <ul class="mini-list" style="margin-top:16px">${rows
            .map(
              (row) => `<li>
              <div><div class="mini-main">${esc(row.orderId)} · ${esc(row.customer)}</div><div class="mini-sub">${esc(
                row.product
              )} · 责任人 ${esc(row.owner)}</div></div>
              <div class="mini-value">${row.yieldRate}%<small> 良率</small></div>
            </li>`
            )
            .join("")}</ul>`
        : `<div class="empty">该工序当前没有报工样本。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="production.html">去生产</a>`
    });
    return;
  }

  if (kind === "affairs:type") {
    const rows = data.affairs.items.filter((row) => row.type === id);
    const amount = rows.reduce((sum, row) => sum + row.amount, 0);
    openDrawer({
      title: `审批 · ${id}`,
      sub: `${rows.length} 单待办 · 合计 ${toWan(amount)} 万`,
      body: rows.length
        ? `<ul class="mini-list">${rows
            .map(
              (row) => `<li>
              <div><div class="mini-main">${esc(row.id)} · ${esc(row.title)}</div><div class="mini-sub">${esc(
                row.submitter
              )} · ${esc(row.node)} · 等待 ${esc(row.waiting)}</div></div>
              <div class="mini-side"><span class="tag ${
                row.urgent ? "tag-rose" : "tag-amber"
              }">${esc(row.status)}</span><span class="mini-value">${toWan(
                row.amount
              )} 万</span></div>
            </li>`
            )
            .join("")}</ul>`
        : `<div class="empty">该类型当前没有待办。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="affairs.html">去事线</a>`
    });
    return;
  }

  if (kind === "affairs:age") {
    const rows = data.affairs.items.filter((row) => {
      if (id === "lt1") return row.waitingDays < 1;
      if (id === "1to2") return row.waitingDays >= 1 && row.waitingDays < 2;
      return row.waitingDays >= 2;
    });
    const label = (data.affairs.byAge.find((row) => row.id === id) || {}).label || "处理时长";
    openDrawer({
      title: `处理时长 · ${label}`,
      sub: `${rows.length} 单`,
      body: rows.length
        ? `<ul class="mini-list">${rows
            .map(
              (row) => `<li>
              <div><div class="mini-main">${esc(row.id)} · ${esc(row.title)}</div><div class="mini-sub">${esc(
                row.submitter
              )} · ${esc(row.type)} · 等待 ${esc(row.waiting)}</div></div>
              <div class="mini-value">${toWan(row.amount)} 万</div>
            </li>`
            )
            .join("")}</ul>`
        : `<div class="empty">该时长档当前没有待办。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="affairs.html">去事线</a>`
    });
    return;
  }

  if (kind === "inventory:material") {
    const material = data.inventory.materials.find((row) => row.code === id);
    const batches = data.inventory.batches.filter((row) => row.material === id);
    if (!material) {
      toast("物料不存在");
      return;
    }
    openDrawer({
      title: `${material.name} · ${material.code}`,
      sub: `现存量 ${material.qty} ${material.unit} · 库值 ${fmtYuan(material.value)} 元`,
      body: `<div class="notice">${icon("info", 15)}<div>库值按批次数量 × 单位成本汇总；批次数量已含盘点调账。</div></div>
        <ul class="mini-list" style="margin-top:14px">${batches
          .map(
            (row) => `<li>
            <div><div class="mini-main">${esc(row.id)}</div><div class="mini-sub">${esc(
              row.location
            )} · ${esc(row.date)} 入库 · ${esc(row.supplier)}</div></div>
            <div class="mini-value">${row.qty} ${esc(
              material.unit
            )}<small> ${fmtYuan(row.value)} 元</small></div>
          </li>`
          )
          .join("")}</ul>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="inventory.html">去库存</a>`
    });
    return;
  }

  if (kind === "inventory:bucket") {
    const bucket = data.inventory.buckets.find((row) => row.id === id);
    if (!bucket) {
      toast("该时间桶没有流水");
      return;
    }
    const rows = data.inventory.movements.filter((row) => {
      const date = String(row.date || "").slice(0, 10);
      return date >= bucket.start && date <= bucket.end;
    });
    openDrawer({
      title: `出入库流水 · ${bucket.start}${bucket.end === bucket.start ? "" : ` 至 ${bucket.end}`}`,
      sub: `${rows.length} 条 · 出库 ${toWan(bucket.outValue)} 万 · 入库 ${toWan(
        bucket.inValue
      )} 万`,
      body: rows.length
        ? `<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>类型</th><th>物料 / 批次</th><th class="num">数量</th><th>来源</th></tr></thead><tbody>
            ${rows
              .map(
                (row) => `<tr><td>${esc(row.date)} ${esc(row.time || "")}</td><td>${esc(
                  row.type
                )}</td><td>${esc(row.material)} · ${esc(row.batch)}</td><td class="num">${
                  row.direction === "out" ? "-" : "+"
                }${row.qty}</td><td>${esc(row.doc)}</td></tr>`
              )
              .join("")}
          </tbody></table></div>`
        : `<div class="empty">该时间桶没有流水。</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="inventory.html">去库存</a>`
    });
    return;
  }

  if (kind === "inventory:stocktake") {
    const row = data.inventory.stocktakes.find((item) => item.id === id);
    if (!row) {
      toast("盘点单不在当前窗口");
      return;
    }
    openDrawer({
      title: `盘点 · ${row.id}`,
      sub: `${row.material} · ${row.name} · ${row.date}`,
      body: `<div class="answer-metrics">
          <div class="answer-metric"><div class="answer-metric-label">账面</div><div class="answer-metric-value">${row.bookQty}<small> ${esc(
        row.unit
      )}</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">实盘</div><div class="answer-metric-value">${
            row.countedQty == null ? "待录入" : row.countedQty
          }<small> ${esc(row.unit)}</small></div></div>
          <div class="answer-metric"><div class="answer-metric-label">差异</div><div class="answer-metric-value ${
            Number(row.diff) < 0 ? "tone-rose" : ""
          }">${row.diff == null ? "—" : `${row.diff > 0 ? "+" : ""}${row.diff}`}<small> ${esc(
        row.unit
      )}</small></div></div>
        </div>
        <div class="ov-panel-note">状态：${esc(row.status)} · 批次 ${esc(
        row.batchId
      )} · 库位 ${esc(row.location || "—")} · 备注：${esc(row.note || "—")}</div>`,
      foot: `${closeBtn}<a class="btn btn-primary btn-sm" href="inventory.html">去库存</a>`
    });
    return;
  }

  toast("该图表暂无可下钻的数据");
}

/* ---------------- 启动 ---------------- */

const PAGE_INIT = {
  today: initToday,
  overview: initOverview,
  money: initMoney,
  goods: initGoods,
  production: initProduction,
  drawings: initDrawings,
  inventory: initInventory,
  affairs: initAffairs,
  assistant: initAssistant,
  settings: initSettings
};

document.addEventListener("DOMContentLoaded", () => {
  initShell();
  const page = document.body.dataset.page;
  const init = PAGE_INIT[page];
  if (!init) return;
  init().catch(() => {
    toast("页面加载失败，请刷新重试");
  });
});
