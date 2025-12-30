function renderLogs(logs) {
  const container = document.getElementById("log-container");
  if (!logs || logs.length === 0) {
    container.innerHTML = '<div style="text-align: center; color: #999; padding: 20px;">暂无日志</div>';
    return;
  }

  container.innerHTML = "";
  logs.forEach(log => {
    const item = document.createElement("div");
    item.className = "log-item";

    let typeClass = "";
    if (log.type === "xhr_response") typeClass = "type-xhr";
    else if (log.type === "fetch_response") typeClass = "type-fetch";
    else if (log.type === "ws_message") typeClass = "type-ws";

    const typeLabel = log.type.replace("_response", "").replace("_message", "").toUpperCase();
    const time = new Date(log.timestamp).toLocaleTimeString();
    
    // 尝试格式化 JSON
    let bodyContent = log.body || log.response || log.data || "";
    if (typeof bodyContent === 'string') {
        try {
            if (bodyContent.startsWith('{') || bodyContent.startsWith('[')) {
                bodyContent = JSON.stringify(JSON.parse(bodyContent), null, 2);
            }
        } catch (e) {}
    }

    item.innerHTML = `
      <div class="log-meta">
        <span class="log-type ${typeClass}">${typeLabel}</span>
        <span style="color: #999;">${time}</span>
        <div style="margin-top: 4px; word-break: break-all;">${log.url || "Unknown URL"}</div>
      </div>
      <pre class="log-body">${bodyContent}</pre>
    `;
    container.appendChild(item);
  });
}

async function loadLogs() {
  const { logs } = await chrome.storage.local.get("logs");
  renderLogs(logs);
}

document.getElementById("refresh-btn").addEventListener("click", loadLogs);

document.getElementById("clear-btn").addEventListener("click", async () => {
  await chrome.storage.local.remove("logs");
  renderLogs([]);
});

// 初始加载
loadLogs();

// 打开 Popup 时清除未读徽标
chrome.action.setBadgeText({ text: "" });

// 监听存储变化自动更新
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === "local" && changes.logs) {
    renderLogs(changes.logs.newValue);
  }
});