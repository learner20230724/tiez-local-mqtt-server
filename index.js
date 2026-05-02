const Aedes = require('aedes');
const net = require('net');
const http = require('http');
const WebSocket = require('ws');
const os = require('os');
const { execSync } = require('child_process');

// 允许匿名连接（局域网内无需用户名密码）
const aedes = new Aedes();
aedes.authenticate = (client, username, password, callback) => {
  callback(null, true);
};

// === 获取本机局域网 IP（尽量匹配 TieZ 客户端的选择逻辑）===
function getLocalIPs() {
  const interfaces = os.networkInterfaces();
  const candidates = [];

  for (const [name, addrs] of Object.entries(interfaces)) {
    const nameLower = name.toLowerCase();

    // 过滤虚拟网卡（与 TieZ 保持一致）
    const isVirtual = [
      'vnet', 'vbox', 'virtual', 'vmnet', 'tailscale',
      'zerotier', 'pseudo', 'clash', 'wsl', 'vethernet',
      'docker', 'hyper-v', 'radmin', 'loopback'
    ].some(v => nameLower.includes(v));
    if (isVirtual) continue;

    for (const iface of addrs) {
      if (iface.family !== 'IPv4' || iface.internal) continue;

      const ip = iface.address;
      // 只保留局域网网段
      if (ip.startsWith('192.168.') || ip.startsWith('10.') || ip.startsWith('172.')) {
        let score = 0;
        // 优先 Wi-Fi / 无线网卡
        if (nameLower.includes('wi-fi') || nameLower.includes('wlan') || nameLower.includes('无线')) score += 10;
        // 其次有线网卡
        if (nameLower.includes('ethernet') || nameLower.includes('以太网')) score += 5;
        // 优先 192.168.x.x 网段
        if (ip.startsWith('192.168.')) score += 3;
        if (ip.startsWith('10.')) score += 2;
        candidates.push({ name, ip, score });
      }
    }
  }

  // 按分数降序排列
  candidates.sort((a, b) => b.score - a.score);
  return candidates;
}

const ipCandidates = getLocalIPs();
const primaryIP = ipCandidates.length > 0 ? ipCandidates[0].ip : '127.0.0.1';

let tcpServer;
let httpServer;
let isShuttingDown = false;

// === 端口占用自动清理 ===

function getPidByPort(port) {
  try {
    const output = execSync(`netstat -ano | findstr :${port}`, { encoding: 'utf8' });
    const lines = output.trim().split('\n');
    for (const line of lines) {
      const parts = line.trim().split(/\s+/);
      if (parts.length >= 5 && parts[1].endsWith(`:${port}`) && parts[3] === 'LISTENING') {
        const pid = parseInt(parts[4], 10);
        if (!isNaN(pid) && pid > 0 && pid !== process.pid) return pid;
      }
    }
  } catch (e) {
    // 端口未被占用
  }
  return null;
}

function getProcessNameByPid(pid) {
  try {
    const output = execSync(`tasklist /FI "PID eq ${pid}" /FO CSV /NH`, { encoding: 'utf8' });
    const firstLine = output.trim().split('\n')[0];
    const match = firstLine.match(/^"([^"]+)"/);
    return match ? match[1] : null;
  } catch (e) {
    return null;
  }
}

function killProcess(pid) {
  try {
    execSync(`taskkill /F /PID ${pid}`, { stdio: 'ignore' });
    return true;
  } catch (e) {
    return false;
  }
}

function cleanupPort(port) {
  const pid = getPidByPort(port);
  if (!pid) return true;

  const processName = getProcessNameByPid(pid);
  if (processName && processName.toLowerCase() === 'node.exe') {
    console.log(`[INFO] 发现端口 ${port} 被 node.exe (PID: ${pid}) 占用，正在自动结束进程...`);
    if (killProcess(pid)) {
      console.log(`[OK] 已结束进程 (PID: ${pid})，端口 ${port} 已释放。`);
      return true;
    }
  }

  console.error(`[警告] 端口 ${port} 被 "${processName || '未知进程'}" (PID: ${pid}) 占用，无法自动结束。`);
  return false;
}

function printBanner() {
  console.log('');
  console.log('========================================');
  console.log('   TieZ Local MQTT Server');
  console.log('   局域网剪贴板同步服务器');
  console.log('========================================');
  console.log('');
  
  if (ipCandidates.length === 0) {
    console.log('[警告] 未检测到局域网 IP，请检查网络连接。');
  } else {
    console.log('检测到的局域网 IP 列表（按优先级排序）：');
    ipCandidates.forEach((c, i) => {
      const marker = i === 0 ? '  <-- 推荐' : '';
      console.log(`  ${i + 1}. ${c.ip}  (${c.name})${marker}`);
    });
  }
  console.log('');
  console.log('【电脑端 TieZ 配置】');
  console.log(`  协议: mqtt://`);
  console.log(`  地址: ${primaryIP}`);
  console.log(`  端口: 1883`);
  console.log(`  主题: tiez/sync  (或任意自定义，需与手机端一致)`);
  console.log('');
  console.log('【手机端 TieZ Mobile 配置】');
  console.log(`  协议: ws://`);
  console.log(`  地址: ${primaryIP}`);
  console.log(`  端口: 8083`);
  console.log(`  WebSocket 路径: /  (注意：不是 /mqtt，请填 / 或留空)`);
  console.log(`  主题: tiez/sync  (必须与电脑端一致)`);
  console.log('');
  console.log('按 Ctrl+C 停止服务器');
  console.log('');
}

function printFirewallHint() {
  console.log('');
  console.log('========================================');
  console.log('  [提示] 如果手机无法连接，请检查：');
  console.log('========================================');
  console.log('');
  console.log('  1. 手机和电脑必须连接同一个 WiFi');
  console.log('  2. Windows 防火墙可能阻止了外部连接');
  console.log('     临时关闭测试：Windows 安全中心 -> 防火墙 -> 关闭');
  console.log('  3. 某些路由器开启了 AP 隔离（访客模式）');
  console.log('  4. 手机端协议必须是 ws://，端口 8083');
  console.log('  5. 手机端 WebSocket 路径必须是 / (不是 /mqtt)');
  console.log('');
}

function handleServerError(err, port) {
  if (err.code === 'EADDRINUSE') {
    console.error('');
    console.error('========================================');
    console.error('  [错误] 端口已被占用');
    console.error('========================================');
    console.error(`  端口 ${port} 已被其他程序占用。`);
    console.error('');
    console.error('  解决方法：');
    console.error('  1. 检查任务栏或系统托盘，关闭其他 MQTT Server 窗口');
    console.error('  2. 打开任务管理器，结束所有 node.exe 进程');
    console.error('  3. 修改 index.js 中的端口，使用其他未被占用的端口');
    console.error('');
    process.exitCode = 1;
  } else if (err.code === 'EACCES') {
    console.error(`[错误] 没有权限绑定端口 ${port}，请尝试使用 1024 以上的端口。`);
    process.exitCode = 1;
  } else {
    console.error(`[错误] 服务器启动失败: ${err.message}`);
    process.exitCode = 1;
  }
}

// === 启动前检查并清理端口 ===
console.log('');
console.log('[INFO] 正在检查端口占用情况...');

let canStart = true;
if (!cleanupPort(1883)) canStart = false;
if (!cleanupPort(8083)) canStart = false;

if (!canStart) {
  console.error('[错误] 端口清理失败，无法启动服务器。');
  console.error('[提示] 请关闭占用端口的程序后重试。');
  process.exit(1);
}

// 杀掉进程后稍微等待一下，让系统释放端口
setTimeout(() => {
  startServers();
}, 500);

function startServers() {
  // === TCP (原生 MQTT，供电脑端 TieZ 使用) ===
  tcpServer = net.createServer(aedes.handle);

  tcpServer.on('error', (err) => {
    handleServerError(err, 1883);
  });

  tcpServer.listen(1883, '0.0.0.0', () => {
    console.log('[MQTT] TCP 服务器已启动');
    console.log(`[MQTT] 电脑端请连接: mqtt://${primaryIP}:1883`);
  });

  // === WebSocket (供手机端 React Native 使用) ===
  httpServer = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('TieZ Local MQTT Server is running.\n');
  });

  httpServer.on('error', (err) => {
    handleServerError(err, 8083);
  });

  const wss = new WebSocket.Server({ server: httpServer });

  wss.on('connection', (ws, req) => {
    const clientIP = req.socket.remoteAddress;
    const urlPath = req.url || '/';
    console.log(`[WS] 新连接: ${clientIP}  路径: ${urlPath}`);

    const stream = WebSocket.createWebSocketStream(ws);
    aedes.handle(stream);

    ws.on('error', (err) => {
      if (err.message && !err.message.includes('ECONNRESET')) {
        console.log('[WS] 连接错误:', err.message);
      }
    });

    ws.on('close', (code, reason) => {
      console.log(`[WS] 连接关闭: ${clientIP}  code=${code}`);
    });
  });

  wss.on('error', (err) => {
    console.error('[WS] WebSocket 服务器错误:', err.message);
  });

  httpServer.listen(8083, '0.0.0.0', () => {
    console.log('[MQTT] WebSocket 服务器已启动');
    console.log(`[MQTT] 手机端请连接: ws://${primaryIP}:8083`);
    printFirewallHint();
  });

  printBanner();
}

// === 事件日志 ===
aedes.on('client', (client) => {
  if (!isShuttingDown) {
    console.log(`[CLIENT] 已连接: ${client.id}`);
  }
});

aedes.on('clientDisconnect', (client) => {
  if (!isShuttingDown) {
    console.log(`[CLIENT] 已断开: ${client.id}`);
  }
});

aedes.on('publish', (packet, client) => {
  if (client && !isShuttingDown) {
    const payload = packet.payload.toString();
    const preview = payload.length > 60 ? payload.slice(0, 60) + '...' : payload;
    console.log(`[PUBLISH] ${client.id} -> topic: ${packet.topic}`);
    console.log(`[PAYLOAD] ${preview}`);
  }
});

aedes.on('subscribe', (subscriptions, client) => {
  if (!isShuttingDown) {
    console.log(`[SUBSCRIBE] ${client.id} -> ${subscriptions.map(s => s.topic).join(', ')}`);
  }
});

// 捕获未处理的异常，防止窗口直接关闭
process.on('uncaughtException', (err) => {
  if (err.code === 'EADDRINUSE') {
    // 已在 handleServerError 中处理
  } else {
    console.error('[错误] 发生未预期的错误:');
    console.error(err.message || err);
  }
});

process.on('unhandledRejection', (reason) => {
  console.error('[错误] 未处理的 Promise 拒绝:', reason);
});

// 优雅退出
process.on('SIGINT', () => {
  if (isShuttingDown) return;
  isShuttingDown = true;
  console.log('\n[INFO] 正在关闭服务器...');
  if (tcpServer) tcpServer.close();
  if (httpServer) httpServer.close(() => {
    process.exit(0);
  });
});
