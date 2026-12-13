const crypto=require("crypto");
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function teamToken(req){const m=(req.headers.get("authorization")||"").match(/^Bearer (.+)$/i);return m&&UUID.test(m[1])?m[1]:null;}
function newRecovery(){return crypto.randomBytes(24).toString("base64url");}
function recoveryHash(code){return typeof code==="string"&&/^[A-Za-z0-9_-]{32}$/.test(code)?crypto.createHash("sha256").update(code).digest("hex"):null;}
function adminAuthorized(req){const key=req.headers.get("x-admin-key"),secret=process.env.ADMIN_SECRET_KEY;if(!key||!secret)return false;const h=v=>crypto.createHash("sha256").update(v).digest();return crypto.timingSafeEqual(h(key),h(secret));}
module.exports={teamToken,newRecovery,recoveryHash,adminAuthorized};
