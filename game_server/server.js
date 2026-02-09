console.log("SERVER VERSION:porfile-only leaderboard"); 
const express = require("express");
const jwt=require("jsonwebtoken");
const app = express();

//密钥
const JWT_SECRET="dev-secret-change-me";
// 让服务器能读懂 JSON（Unity 之后也会用这个）

app.use(express.json());

// ====== 1) 假登录：先用名字当玩家ID（不安全但方便练习）======
// 我们约定：提交分数时带 playerName
// 后面接 Google 登录时，这里会换成 googleSub / token

//用内存存储玩家档案key=userId
//value={userId,name,stage,power}
const players=new Map();

// ====== 2) 健康检查 ======
app.get("/", (req, res) => {
  res.send("Server is running!");
});

app.get("/ping", (req, res) => {
  res.send("pong");
});

// ====== 3) 提交分数 ======

app.post("/score/submit", requireAuth,(req, res) => {
console.log("BODY:", req.body);
console.log("typeof name:",typeof req.body.name);

const userId=req.user.userId;
console.log("DEBUG body:", req.body);
console.log("DEBUG typeof name:", typeof req.body.name, req.body.name);
console.log("DEBUG typeof stage:", typeof req.body.stage, req.body.stage);
console.log("DEBUG typeof power:", typeof req.body.power, req.body.power);

 const {  name,stage,power } = req.body;
//后面用userID 来存分数


  // 简单校验
  if (!userId|| typeof name !== "string") {
    return res.status(400).json({ ok:false,error: "Name must be a string" });
  }
  if (typeof stage !== "string") {
    return res.status(400).json({ok:false, error: "stage must like 2-6" });
  }
if(typeof power!="number"||!Number.isFinite(power)){
   return res.status(400).json({ok:false,error:"power must be a number"});
}

const updated={
userId,
name,
stage,
power,
};

players.set(userId,updated);

    return res.json({
    ok: true,
    userId, 
  });
});

// ====== 4) 获取排行榜 TopN ======
// /leaderboard/top?limit=10  (limit 可选，默认 10，最大 100)
app.get("/leaderboard/top", (req, res) => {
  let limit = Number(req.query.limit ?? 10);
  if (!Number.isFinite(limit)) limit = 10;
  limit = Math.max(1, Math.min(100, Math.floor(limit)));

  const top = [...players.values()]
    .sort((a,b)=>b.power-a.power)
.slice(0,limit)
.map(p=>({
name:p.name,
stage:p.stage,
power:p.power,
}));
  return res.json({ top, count: top.length });
});
//开发用“假登录”
//===开发用登录接口（将来会换成google 登录）===

app.post("/auth/dev-login", (req, res) => {
  const { playerName } = req.body;

  if (!playerName || typeof playerName !== "string") {
    return res.status(400).json({ ok: false, error: "playerName must be a string" });
  }

  // 登录成功：服务器发一个 token（里面装着 playerName）
//改正：使用googleID登录 之类的
//暂时： 就是使用userID
const userId=`dev_${playerName}`;
const token = jwt.sign({ userId } ,JWT_SECRET, {expiresIn:"7d" });
// const token = jwt.sign({ playerName }, JWT_SECRET, { expiresIn: "7d" });

  return res.json({ ok: true, token });
});

//认证中间件+me
//身份验证是在这里被解析的 不是在业务窗口当中
function requireAuth(req, res, next) {
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ ok: false, error: "Missing token" });

  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    return res.status(401).json({ ok: false, error: "Bad token" });
  }
}

//console.log("DEV LOGIN:",playerName,"->",userId);

app.get("/me", requireAuth, (req, res) => {
  return res.json({ ok: true, user: req.user });
});

app.listen(3000, () => {
  console.log("Server started on http://localhost:3000");
});
