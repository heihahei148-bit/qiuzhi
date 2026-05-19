import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'; // Node 内置加密工具。

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'dev-only-secret-change-me'; // Token 签名密钥；生产环境必须换成环境变量。
const ONE_WEEK = 1000 * 60 * 60 * 24 * 7; // Token 有效期：7 天，单位是毫秒。

function toBase64Url(value) {
  return Buffer.from(JSON.stringify(value)).toString('base64url'); // 把对象转成 URL 安全的 base64 字符串。
}

function fromBase64Url(value) {
  return JSON.parse(Buffer.from(value, 'base64url').toString('utf8')); // 把 base64 字符串还原成 JS 对象。
}

function sign(value) {
  return createHmac('sha256', TOKEN_SECRET).update(value).digest('base64url'); // 用 HMAC 给内容签名，防止 Token 被篡改。
}

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex'); // salt 是随机盐，同样的密码也会生成不同结果。
  const hash = scryptSync(password, salt, 64).toString('hex'); // scrypt 是适合密码存储的慢哈希算法。
  return `${salt}:${hash}`; // 把 salt 和 hash 存在一起，登录校验时需要用同一个 salt。
}

export function verifyPassword(password, storedPassword) {
  const [salt, storedHash] = storedPassword.split(':'); // 拆出注册时保存的 salt 和 hash。
  const enteredHash = scryptSync(password, salt, 64); // 用用户输入的密码和旧 salt 再算一次 hash。
  const savedHash = Buffer.from(storedHash, 'hex'); // 把数据库中的 hash 字符串转成 Buffer。

  if (enteredHash.length !== savedHash.length) {
    return false; // 长度不同直接失败，避免 timingSafeEqual 报错。
  }

  return timingSafeEqual(enteredHash, savedHash); // 用恒定时间比较，降低时序攻击风险。
}

export function createToken(user) {
  const payload = {
    id: user.id, // 用户 id 会在鉴权中间件里取出来查询数据。
    email: user.email, // 邮箱放进 Token 方便前端展示和调试。
    name: user.name, // 用户名同上。
    exp: Date.now() + ONE_WEEK // 过期时间，超过这个时间需要重新登录。
  };
  const body = toBase64Url(payload); // 把 payload 编码成字符串。
  const signature = sign(body); // 对 body 进行签名。
  return `${body}.${signature}`; // 最终 Token 由内容和签名两部分组成。
}

export function verifyToken(token) {
  const [body, signature] = token.split('.'); // 拆出 Token 内容和签名。

  if (!body || !signature || sign(body) !== signature) {
    return null; // 内容缺失或签名不一致，说明 Token 无效。
  }

  const payload = fromBase64Url(body); // 签名通过后再解析内容。

  if (payload.exp < Date.now()) {
    return null; // Token 已过期，需要重新登录。
  }

  return payload; // 返回用户信息，后续接口通过它知道“是谁在请求”。
}

export function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization || ''; // 前端会发送 Authorization: Bearer token。
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''; // 去掉 Bearer 前缀，拿到真正的 Token。
  const user = token ? verifyToken(token) : null; // 校验 Token，失败时返回 null。

  if (!user) {
    return res.status(401).json({ message: '请先登录后再访问这个接口。' }); // 401 表示未认证。
  }

  req.user = user; // 把用户信息挂到 req 上，后面的路由都可以使用。
  return next(); // 放行请求，进入真正的业务接口。
}
