#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""X Views Badge —— 下载统计 + 更新发布服务（仅作者后台可见统计）

部署路径：/opt/x-views-badge/
  server.py        本文件
  admin.html       后台页面（输入管理密钥后查看统计）
  config.json      {"admin_key": "...", "ip_salt": "..."}（chmod 600）
  releases/        x-views-chrome-<版本>.zip 与 latest.json
  data/stats.db    SQLite 下载记录（自动创建）

路由（由 Caddy 以 /xviews/* 反代到本服务 127.0.0.1:8098 或 0.0.0.0:8098）：
  GET /xviews/latest.json     更新元数据（供扩展检查更新）
  GET /xviews/download        下载最新 zip，并记录一次下载
  GET /xviews/admin           后台页面（无密钥看不到任何数据）
  GET /xviews/api/stats       统计 JSON（需请求头 X-Admin-Key 或 ?key=）
  GET /xviews/health          健康检查
"""
import hashlib
import hmac
import json
import os
import sqlite3
import threading
from datetime import datetime, timedelta
from zoneinfo import ZoneInfo

from flask import Flask, Response, jsonify, request, send_file

BASE = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE, "data")
RELEASE_DIR = os.path.join(BASE, "releases")
DB_PATH = os.path.join(DATA_DIR, "stats.db")
CONFIG_PATH = os.path.join(BASE, "config.json")
LATEST_PATH = os.path.join(RELEASE_DIR, "latest.json")
ADMIN_HTML = os.path.join(BASE, "admin.html")
TZ = ZoneInfo("Asia/Shanghai")

app = Flask(__name__)
app.config["JSON_AS_ASCII"] = False
DB_LOCK = threading.Lock()


def load_json(path):
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


def load_config():
    return load_json(CONFIG_PATH)


def db():
    conn = sqlite3.connect(DB_PATH, timeout=10)
    conn.row_factory = sqlite3.Row
    return conn


def init_db():
    os.makedirs(DATA_DIR, exist_ok=True)
    with DB_LOCK:
      with db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS downloads (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                ts TEXT NOT NULL,
                day TEXT NOT NULL,
                version TEXT NOT NULL,
                ip_hash TEXT NOT NULL,
                ua TEXT,
                referer TEXT
            )
            """
        )
        conn.execute("CREATE INDEX IF NOT EXISTS idx_downloads_day ON downloads(day)")
        conn.commit()


def client_ip():
    xff = request.headers.get("X-Forwarded-For", "")
    if xff:
        return xff.split(",")[0].strip()
    return request.remote_addr or ""


def hash_ip(ip, salt):
    return hashlib.sha256((salt + "|" + ip).encode("utf-8")).hexdigest()[:16]


def read_latest_meta():
    """读取 releases/latest.json，并按其 file 字段补充实际大小与 sha256。"""
    meta = load_json(LATEST_PATH)
    fname = str(meta.get("file") or "")
    fpath = os.path.join(RELEASE_DIR, os.path.basename(fname))
    if fname and os.path.isfile(fpath):
        h = hashlib.sha256()
        with open(fpath, "rb") as f:
            for chunk in iter(lambda: f.read(1 << 20), b""):
                h.update(chunk)
        meta["size"] = os.path.getsize(fpath)
        meta["sha256"] = h.hexdigest()
    return meta


def public_meta(meta):
    out = {
        "name": meta.get("name", "X Views Badge"),
        "version": meta.get("version", ""),
        "publishedAt": meta.get("publishedAt", ""),
        "notes": meta.get("notes", ""),
        "downloadUrl": meta.get("downloadUrl", ""),
        "size": meta.get("size", 0),
        "sha256": meta.get("sha256", ""),
    }
    return out


@app.after_request
def no_cache_admin(resp):
    if request.path.startswith("/xviews/admin") or request.path.startswith("/xviews/api/"):
        resp.headers["Cache-Control"] = "no-store"
        resp.headers["X-Robots-Tag"] = "noindex, nofollow"
    return resp


@app.get("/xviews/health")
def health():
    return jsonify({"ok": True, "service": "xviews-stats"})


@app.get("/xviews/latest.json")
def latest_json():
    try:
        meta = read_latest_meta()
    except FileNotFoundError:
        return jsonify({"error": "no release yet"}), 404
    resp = jsonify(public_meta(meta))
    resp.headers["Access-Control-Allow-Origin"] = "*"
    return resp


@app.get("/xviews/download")
def download():
    try:
        meta = read_latest_meta()
    except FileNotFoundError:
        return jsonify({"error": "no release yet"}), 404
    fname = os.path.basename(str(meta.get("file") or ""))
    fpath = os.path.join(RELEASE_DIR, fname)
    if not fname or not os.path.isfile(fpath):
        return jsonify({"error": "release file missing"}), 404

    cfg = load_config()
    ip = client_ip()
    now = datetime.now(TZ)
    version = str(meta.get("version") or "unknown")
    row = (
        now.isoformat(timespec="seconds"),
        now.strftime("%Y-%m-%d"),
        version,
        hash_ip(ip, str(cfg.get("ip_salt") or "xviews")),
        (request.headers.get("User-Agent") or "")[:300],
        (request.headers.get("Referer") or "")[:300],
    )
    try:
        with DB_LOCK:
            with db() as conn:
                conn.execute(
                    "INSERT INTO downloads (ts, day, version, ip_hash, ua, referer) VALUES (?, ?, ?, ?, ?, ?)",
                    row,
                )
                conn.commit()
    except Exception:
        pass  # 统计失败不影响下载

    resp = send_file(
        fpath,
        mimetype="application/zip",
        as_attachment=True,
        download_name="x-views-chrome-%s.zip" % version,
        max_age=0,
    )
    resp.headers["Cache-Control"] = "no-store"
    return resp


def check_admin():
    cfg = load_config()
    expect = str(cfg.get("admin_key") or "")
    got = request.headers.get("X-Admin-Key") or request.args.get("key") or ""
    if not expect or not got:
        return False
    return hmac.compare_digest(expect, got)


def stats_payload():
    now = datetime.now(TZ)
    today = now.date()
    with DB_LOCK:
        conn = db()
        total = conn.execute("SELECT COUNT(*) FROM downloads").fetchone()[0]
        today_cnt = conn.execute("SELECT COUNT(*) FROM downloads WHERE day = ?", (today.strftime("%Y-%m-%d"),)).fetchone()[0]
        week_from = (today - timedelta(days=6)).strftime("%Y-%m-%d")
        week_cnt = conn.execute("SELECT COUNT(*) FROM downloads WHERE day >= ?", (week_from,)).fetchone()[0]
        month_from = (today - timedelta(days=29)).strftime("%Y-%m-%d")
        month_cnt = conn.execute("SELECT COUNT(*) FROM downloads WHERE day >= ?", (month_from,)).fetchone()[0]
        uniq = conn.execute("SELECT COUNT(DISTINCT ip_hash) FROM downloads").fetchone()[0]
        uniq7 = conn.execute(
            "SELECT COUNT(DISTINCT ip_hash) FROM downloads WHERE day >= ?", (week_from,)
        ).fetchone()[0]

        days = []
        for i in range(13, -1, -1):
            d = (today - timedelta(days=i)).strftime("%Y-%m-%d")
            c = conn.execute("SELECT COUNT(*) FROM downloads WHERE day = ?", (d,)).fetchone()[0]
            days.append({"date": d, "count": c})

        by_version = [
            {"version": r["version"], "count": r["c"]}
            for r in conn.execute(
                "SELECT version, COUNT(*) AS c FROM downloads GROUP BY version ORDER BY c DESC"
            ).fetchall()
        ]

        recent = []
        for r in conn.execute(
            "SELECT ts, version, ip_hash, ua, referer FROM downloads ORDER BY id DESC LIMIT 30"
        ).fetchall():
            ua = r["ua"] or ""
            os_name = "其他"
            ual = ua.lower()
            if "windows" in ual:
                os_name = "Windows"
            elif "mac os" in ual or "macintosh" in ual:
                os_name = "macOS"
            elif "android" in ual:
                os_name = "Android"
            elif "iphone" in ual or "ipad" in ual:
                os_name = "iOS"
            elif "linux" in ual:
                os_name = "Linux"
            recent.append(
                {
                    "ts": r["ts"],
                    "version": r["version"],
                    "ip": (r["ip_hash"] or "")[:8],
                    "os": os_name,
                    "ua": ua[:120],
                    "referer": (r["referer"] or "")[:120],
                }
            )
    return {
        "ok": True,
        "generatedAt": now.isoformat(timespec="seconds"),
        "latestVersion": None,
        "total": total,
        "today": today_cnt,
        "last7": week_cnt,
        "last30": month_cnt,
        "uniqueIps": uniq,
        "uniqueIps7": uniq7,
        "byDay": days,
        "byVersion": by_version,
        "recent": recent,
    }


@app.get("/xviews/api/stats")
def api_stats():
    if not check_admin():
        return jsonify({"ok": False, "error": "unauthorized"}), 401
    data = stats_payload()
    try:
        data["latestVersion"] = read_latest_meta().get("version")
    except Exception:
        pass
    return jsonify(data)


@app.get("/xviews/admin")
def admin_page():
    try:
        with open(ADMIN_HTML, "r", encoding="utf-8") as f:
            html = f.read()
    except FileNotFoundError:
        html = "<h1>x-views admin</h1>"
    return Response(html, mimetype="text/html; charset=utf-8")


init_db()

if __name__ == "__main__":
    port = int(os.environ.get("XV_PORT", "8098"))
    app.run(host="0.0.0.0", port=port, debug=False, threaded=True)