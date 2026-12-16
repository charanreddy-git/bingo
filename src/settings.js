const DEFAULT_BINGO_GRID = Array(25).fill(-1);

function parseStartTime(timeStr, tz) {
  if (!timeStr) return 0;
  const m = timeStr.match(/^(\d{2})-(\d{2})-(\d{4})T(\d{2}:\d{2}:\d{2})$/);
  if (m) {
    const [, dd, mm, yyyy, time] = m;
    return new Date(`${yyyy}-${mm}-${dd}T${time}${tz}`).getTime();
  }
  return new Date(timeStr).getTime() || 0;
}

class ContestSettings {
  constructor({ db }) {
    this.db = db;
    this._values = {};
    this._loaded = false;
  }

  // Fallback chain: DB value → hardcoded default
  get startTime() {
    if (this._values.startTime != null) return this._values.startTime;
    return 0;
  }
  get duration() {
    if (this._values.duration != null) return this._values.duration;
    return 90 * 60 * 1000;
  }
  get rateLimit() {
    if (this._values.rateLimit != null) return this._values.rateLimit;
    return 30 * 1000;
  }
  get timezone() {
    return this._values.timezone ?? "+05:30";
  }

  get(key) {
    if (key === "startTime") return this.startTime;
    if (key === "duration") return this.duration;
    if (key === "rateLimit") return this.rateLimit;
    if (key === "timezone") return this.timezone;
    return this._values[key];
  }

  _sanitize() {
    // Delete NaN/corrupted values so getter falls back to env → hardcoded default
    if (this._values.startTime !== undefined && (typeof this._values.startTime !== "number" || isNaN(this._values.startTime))) delete this._values.startTime;
    if (typeof this._values.duration !== "number" || isNaN(this._values.duration)) delete this._values.duration;
    if (typeof this._values.rateLimit !== "number" || isNaN(this._values.rateLimit)) delete this._values.rateLimit;
  }

  getAll() {
    return {
      startTime: this.get("startTime"),
      duration: this.get("duration"),
      rateLimit: this.get("rateLimit"),
      timezone: this.get("timezone"),
    };
  }

  async load() {
    try {
      const res = await this.db.query("SELECT key, value FROM contest_settings");
      const row = Object.fromEntries(res.rows.map(r => [r.key, r.value]));
      this._applyRow(row);
      this._sanitize();
      this._loaded = true;
    } catch (err) {
      console.error("[ContestSettings] Failed to load:", err.message);
    }
    return this;
  }

  async reload() {
    return this.load();
  }

  async set(key, value) {
    const allowed = ["contest_start_time", "contest_timezone", "contest_duration", "submission_rate_limit", "bingo_grid"];
    if (!allowed.includes(key)) throw new Error(`Unknown setting: ${key}`);

    await this.db.query(
      `INSERT INTO contest_settings (key, value, updated_at)
       VALUES ($1, $2, NOW())
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = NOW()`,
      [key, String(value)]
    );

    const row = { [key]: String(value) };
    this._applyRow(row);
    this._sanitize();
  }

  async setMany(entries) {
    const allowed = ["contest_start_time", "contest_timezone", "contest_duration", "submission_rate_limit", "bingo_grid"];
    const pairs=Object.entries(entries).filter(([key,value])=>allowed.includes(key)&&value!==undefined).map(([key,value])=>[key,String(value)]);
    if(!pairs.length)return;
    await this.db.query(
      "INSERT INTO contest_settings(key,value,updated_at) SELECT k,v,NOW() FROM unnest($1::text[],$2::text[]) AS x(k,v) ON CONFLICT(key) DO UPDATE SET value=EXCLUDED.value,updated_at=NOW()",
      [pairs.map(p=>p[0]),pairs.map(p=>p[1])]
    );
    this._applyRow(Object.fromEntries(pairs));
    this._sanitize();
  }

  _applyRow(row) {
    // Skip values corrupted by prior SQL bug (value === key name)
    const tz = row.contest_timezone && row.contest_timezone !== "contest_timezone"
      ? row.contest_timezone
      : this._values.timezone || "+05:30";

    if (row.contest_start_time !== undefined && row.contest_start_time !== "contest_start_time") {
      this._values.startTime = parseStartTime(String(row.contest_start_time), tz);
    }
    if (row.contest_timezone !== undefined && row.contest_timezone !== "contest_timezone") {
      this._values.timezone = String(row.contest_timezone);
    }
    if (row.contest_duration !== undefined && row.contest_duration !== "contest_duration") {
      const raw = String(row.contest_duration).trim();
      const minutes = raw === "" ? NaN : Number(raw);
      this._values.duration = Number.isFinite(minutes) && minutes > 0 ? minutes * 60 * 1000 : NaN;
    }
    if (row.submission_rate_limit !== undefined && row.submission_rate_limit !== "submission_rate_limit") {
      const raw = String(row.submission_rate_limit).trim();
      const seconds = raw === "" ? NaN : Number(raw);
      this._values.rateLimit = Number.isFinite(seconds) && seconds >= 0 ? seconds * 1000 : NaN;
    }
    if (row.bingo_grid !== undefined) {
      this._values.bingoGrid = row.bingo_grid.toString();
    }
  }

  getBingoGrid() {
    const str = this._values.bingoGrid;
    if (str) {
      const arr = str.split(",").map(Number).filter(n => !isNaN(n));
      if (arr.length === 25 && arr.every(Number.isSafeInteger)) return arr;
    }
    return DEFAULT_BINGO_GRID;
  }
}

module.exports = { ContestSettings };
