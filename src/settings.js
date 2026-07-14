const DEFAULT_BINGO_GRID = [8, 0, 7, 1, 9, 10, 12, 11, 2, 3, 13, 14, 4, 16, 17, 5, 18, 19, 21, 22, 20, 6, 23, 24, 15];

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

  // Backward-compatible property access (used by pipeline and server.js)
  // Fallback chain: DB value → env var → hardcoded default
  get startTime() {
    if (this._values.startTime != null) return this._values.startTime;
    return parseStartTime(process.env.CONTEST_START_TIME, process.env.CONTEST_TIMEZONE || "+05:30") || 0;
  }
  get duration() {
    if (this._values.duration != null) return this._values.duration;
    return (parseFloat(process.env.CONTEST_DURATION) || 90) * 60 * 1000;
  }
  get rateLimit() {
    if (this._values.rateLimit != null) return this._values.rateLimit;
    return (parseInt(process.env.SUBMISSION_RATE_LIMIT, 10) || 30) * 1000;
  }
  get timezone() {
    return this._values.timezone ?? process.env.CONTEST_TIMEZONE ?? "+05:30";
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
    for (const [key, value] of Object.entries(entries)) {
      if (allowed.includes(key) && value !== undefined) {
        await this.set(key, value);
      }
    }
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
      this._values.duration = parseFloat(row.contest_duration) * 60 * 1000;
    }
    if (row.submission_rate_limit !== undefined && row.submission_rate_limit !== "submission_rate_limit") {
      this._values.rateLimit = parseInt(row.submission_rate_limit, 10) * 1000;
    }
    if (row.bingo_grid !== undefined) {
      this._values.bingoGrid = row.bingo_grid.toString();
    }
  }

  getBingoGrid() {
    const str = this._values.bingoGrid;
    if (str) {
      const arr = str.split(",").map(Number).filter(n => !isNaN(n));
      if (arr.length === 25) return arr;
    }
    return DEFAULT_BINGO_GRID;
  }
}

module.exports = { ContestSettings };
