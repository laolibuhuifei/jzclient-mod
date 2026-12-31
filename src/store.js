'use strict';

// 配置与设备标识持久化（独立 SDK 精简版）。
// 默认目录仍是 ~/.watch-parent-cli，与 JZClientForNode CLI/WebUI 的配置格式兼容；
// 也支持自定义 configDir，或 dir=null（内存模式，不读写磁盘）。

const fs = require('fs');
const os = require('os');
const path = require('path');
const crypto = require('crypto');

const CONFIG_DIR = path.join(os.homedir(), '.watch-parent-cli');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

const DEFAULTS = {
  deviceId: null,        // SSO 设备标识（同时用作 SSO 的 mac）
  nDeviceId: null,       // SSO nDeviceId 头/业务参数
  ssoMac: null,          // SSO 公共参数 mac
  machineId: null,       // 业务层 machineId
  mac: null,             // 业务层 mac
  token: null,           // 登录 ticket
  mobileId: null,        // 业务账号 ID
  authId: null,          // SSO authId（业务头）
  userName: null,        // 登录账号
  areaCode: '86',        // 区号
  ssoRsaKey: null,       // SSO RSA 公钥缓存
  bizRsaKey: null,       // 业务 RSA 公钥缓存
  bizDeviceId: null,     // 业务设备 ID
  bizMac: null,          // 业务 mac
  bizMachineId: null,    // 业务 machineId
  registId: null,        // 推送 registId
  apiHost: null,         // 业务网关（默认取 site.config.js）
  imDeviceId: null,      // IM 设备标识
  imSyncKey: 0,          // IM 已同步到的 syncKey
  imAccountId: null,     // 自己的 IM 账号 ID
  watchStatus: {},       // 推送缓存的手表状态 { watchId: { battery, lastLat, lastLng, ... } }
};

function resolveConfigDir(dir) {
  if (dir === false || dir === null) return null;
  if (dir) return path.resolve(String(dir));
  return CONFIG_DIR;
}

function configFile(dir) {
  const d = resolveConfigDir(dir);
  return d ? path.join(d, 'config.json') : null;
}

function freshDefaults() {
  return Object.assign({}, DEFAULTS, { watchStatus: {} });
}

function load(dir) {
  try {
    const file = configFile(dir);
    if (file && fs.existsSync(file)) {
      const raw = JSON.parse(fs.readFileSync(file, 'utf8'));
      const cfg = Object.assign({}, DEFAULTS, raw);
      if (!cfg.watchStatus || typeof cfg.watchStatus !== 'object') cfg.watchStatus = {};
      return cfg;
    }
  } catch (e) { /* 损坏则用默认 */ }
  return freshDefaults();
}

function save(cfg, dir) {
  const d = resolveConfigDir(dir);
  if (!d) return;
  if (!fs.existsSync(d)) fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, 'config.json'), JSON.stringify(cfg, null, 2), 'utf8');
}

// 确保设备标识存在；persist=false 时只补内存字段，不写盘
function ensureIdentity(cfg, dir, persist) {
  const shouldSave = persist !== false;
  let changed = false;
  if (!cfg.deviceId) {
    cfg.deviceId = crypto.randomUUID().replace(/-/g, '');
    changed = true;
  }
  if (!cfg.nDeviceId) {
    cfg.nDeviceId = cfg.deviceId;
    changed = true;
  }
  if (!cfg.machineId) {
    cfg.machineId = crypto.randomUUID().replace(/-/g, '').substring(0, 16);
    changed = true;
  }
  if (!cfg.ssoMac) {
    cfg.ssoMac = crypto.randomBytes(16).toString('hex');
    changed = true;
  }
  if (!cfg.mac) {
    const b = crypto.randomBytes(6);
    b[0] = (b[0] & 0xfc) | 0x02;
    cfg.mac = Array.from(b).map((x) => x.toString(16).padStart(2, '0')).join(':').toUpperCase();
    changed = true;
  }
  if (!cfg.imDeviceId) {
    cfg.imDeviceId = crypto.randomUUID().replace(/-/g, '').toUpperCase();
    changed = true;
  }
  if (changed && shouldSave) save(cfg, dir);
  return cfg;
}

module.exports = {
  DEFAULTS,
  load, save, ensureIdentity,
  CONFIG_DIR, CONFIG_FILE, configFile, resolveConfigDir,
};
