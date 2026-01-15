// 用户认证路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// Ensure a simple users table exists to map usernames to roles and references
async function ensureUsersTable() {
    try {
        await query(`
            CREATE TABLE IF NOT EXISTS users (
                id INT PRIMARY KEY AUTO_INCREMENT,
                username VARCHAR(100) UNIQUE NOT NULL,
                password VARCHAR(255) NOT NULL,
                role VARCHAR(50) NOT NULL,
                ref_id INT DEFAULT NULL,
                name VARCHAR(100),
                phone VARCHAR(50),
                email VARCHAR(100),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
        `);
    } catch (e) {
        console.warn('无法创建 users 表（如果已存在可忽略）:', e.message);
    }
}

// 保证表在路由被首次引用时存在
ensureUsersTable().catch(() => {});

// 测试用户数据（生产环境应该从数据库获取）
const testUsers = [
    {
        id: 1,
        username: 'customer01',
        password: '123456',
        role: 'customer',
        name: '陈先生',
        phone: '13900139001',
        level: '金卡会员'
    },
    {
        id: 2,
        username: 'customer02',
        password: '123456',
        role: 'customer',
        name: '刘女士',
        phone: '13900139002',
        level: '银卡会员'
    },
    {
        id: 3,
        username: 'customer03',
        password: '123456',
        role: 'customer',
        name: '周先生',
        phone: '13900139003',
        level: '普通会员'
    },
    {
        id: 4,
        username: 'customer04',
        password: '123456',
        role: 'customer',
        name: '吴女士',
        phone: '13900139004',
        level: '钻石会员'
    },
    {
        id: 5,
        username: 'frontdesk01',
        password: '123456',
        role: 'frontdesk',
        name: '前台工作人员',
        phone: '13800138002',
        position: '前台接待'
    },
    {
        id: 6,
        username: 'admin01',
        password: '123456',
        role: 'admin',
        name: '系统管理员',
        phone: '13800138003',
        position: '管理员'
    }
];

// 登录接口
router.post('/login', async (req, res) => {
    const { username, password, role } = req.body;

    try {
        // 首先检查 users 表（通用认证表）
        try {
            const users = await query('SELECT * FROM users WHERE username = ? AND password = ? AND role = ?', [username, password, role]);
            if (Array.isArray(users) && users.length > 0) {
                const u = users[0];
                const userInfo = {
                    id: u.ref_id || u.id,
                    username: u.username,
                    name: u.name,
                    role: u.role,
                    phone: u.phone
                };

                // 如果是顾客，补充余额/积分/等级
                if (u.role === 'customer') {
                    try {
                        // 首先尝试通过 ref_id 查找（大多数由注册创建的用户会有 ref_id）
                        let cust = null;
                        if (u.ref_id) {
                            const rows = await query('SELECT customer_id, balance, points, membership_level FROM customers WHERE customer_id = ?', [u.ref_id]);
                            if (Array.isArray(rows) && rows.length > 0) cust = rows[0];
                        }

                        // 如果没有 ref_id 或通过 ref_id 未找到记录，回退按 username 查找（兼容手动或历史数据）
                        if (!cust) {
                            const rows2 = await query('SELECT customer_id, balance, points, membership_level FROM customers WHERE username = ?', [u.username]);
                            if (Array.isArray(rows2) && rows2.length > 0) cust = rows2[0];
                        }

                        if (cust) {
                            userInfo.balance = parseFloat(cust.balance || 0);
                            userInfo.points = parseInt(cust.points || 0);
                            userInfo.level = cust.membership_level;
                        }
                    } catch (e) {
                        console.warn('读取顾客额外信息失败:', e.message);
                    }
                }

                // 如果是前台或管理员，尝试从 employees 表补充职位信息
                if (u.role === 'frontdesk' || u.role === 'admin') {
                    try {
                        const [emp] = await query('SELECT position FROM employees WHERE employee_id = ?', [u.ref_id]);
                        if (emp) userInfo.position = emp.position;
                    } catch (e) {
                        // ignore
                    }
                }

                return res.json({ success: true, message: '登录成功', user: userInfo, token: 'mock_token_' + Date.now() });
            }
        } catch (e) {
            console.error('查询 users 表失败:', e);
        }

        // 兼容早期直接在 customers 表创建的账户（未在 users 表同步的情况）
        if (role === 'customer') {
            try {
                const custs = await query('SELECT customer_id, username, name, phone, membership_level, balance, points FROM customers WHERE username = ? AND password = ?', [username, password]);
                if (Array.isArray(custs) && custs.length > 0) {
                    const u = custs[0];
                    const userInfo = {
                        id: u.customer_id,
                        username: u.username,
                        name: u.name,
                        role: 'customer',
                        phone: u.phone,
                        level: u.membership_level || null,
                        balance: parseFloat(u.balance || 0),
                        points: parseInt(u.points || 0)
                    };
                    return res.json({ success: true, message: '登录成功', user: userInfo, token: 'mock_token_' + Date.now() });
                }
            } catch (ce) {
                console.error('兼容 customers 表登录查询失败:', ce);
            }
        }

        // 回退到内置测试用户（保持兼容）
        const user = testUsers.find(u => u.username === username && u.password === password && u.role === role);
        if (user) {
            const userInfo = { id: user.id, username: user.username, name: user.name, role: user.role, phone: user.phone };
            if (user.role === 'customer') userInfo.level = user.level;
            if (user.role === 'frontdesk' || user.role === 'admin') userInfo.position = user.position;

            // 对于本地测试用户，尝试从 customers 表读取余额/积分/等级（如果存在）以避免显示默认0
            if (user.role === 'customer') {
                try {
                    const rows = await query('SELECT balance, points, membership_level FROM customers WHERE username = ?', [user.username]);
                    if (Array.isArray(rows) && rows.length > 0) {
                        const c = rows[0];
                        userInfo.balance = parseFloat(c.balance || 0);
                        userInfo.points = parseInt(c.points || 0);
                        userInfo.level = c.membership_level || userInfo.level;
                    }
                } catch (e) {
                    // ignore DB errors for test users
                }
            }

            return res.json({ success: true, message: '登录成功', user: userInfo, token: 'mock_token_' + Date.now() });
        }

        res.status(401).json({ success: false, message: '用户名、密码或角色错误' });
    } catch (error) {
        console.error('登录失败:', error);
        res.status(500).json({
            success: false,
            message: '登录失败，请重试'
        });
    }
});

// 验证登录状态接口
router.get('/verify', (req, res) => {
    // 简化版验证，生产环境应该验证JWT token
    const token = req.headers.authorization;

    if (token && token.startsWith('mock_token_')) {
        res.json({
            success: true,
            message: '验证成功'
        });
    } else {
        res.status(401).json({
            success: false,
            message: '未授权访问'
        });
    }
});

// 登出接口
router.post('/logout', (req, res) => {
    res.json({
        success: true,
        message: '登出成功'
    });
});

// 注册接口 - 创建新顾客账号
router.post('/register', async (req, res) => {
    const { username, password, name, phone, email, role } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: '用户名和密码为必填项' });
    }

    const acctRole = (role || 'customer').toLowerCase();

    try {
        // 检查 users 表中是否存在相同用户名
        const existing = await query('SELECT id FROM users WHERE username = ?', [username]);
        if (existing && existing.length > 0) {
            return res.status(409).json({ success: false, message: '用户名已存在' });
        }

        // 根据角色创建相应的引用记录
        let refId = null;
        if (acctRole === 'customer') {
            // 在 customers 表创建记录
            const custRes = await query(
                `INSERT INTO customers (username, password, name, phone, email, membership_level, points, balance) VALUES (?, ?, ?, ?, ?, '普通', 0, 0)`,
                [username, password, name || null, phone || null, email || null]
            );
            refId = custRes.insertId;
        } else if (acctRole === 'frontdesk' || acctRole === 'admin') {
            // 在 employees 表中创建一个最小记录
            const position = acctRole === 'admin' ? '管理员' : '前台接待';
            const hireDate = new Date().toISOString().slice(0,10);
            const empRes = await query(
                `INSERT INTO employees (name, gender, phone, email, position, salary, hire_date, status) VALUES (?, '男', ?, ?, ?, 0, ?, '在职')`,
                [name || username, phone || null, email || null, position, hireDate]
            );
            refId = empRes.insertId;
        } else {
            // 其他角色也可以直接写入 users 表 without ref
            refId = null;
        }

        // 最后在 users 表中创建账户映射
        const userRes = await query(
            `INSERT INTO users (username, password, role, ref_id, name, phone, email) VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [username, password, acctRole, refId, name || null, phone || null, email || null]
        );

        res.json({ success: true, message: '注册成功', data: { user_id: userRes.insertId, ref_id: refId, role: acctRole } });
    } catch (error) {
        console.error('注册失败:', error);
        res.status(500).json({ success: false, message: '注册失败，请重试' });
    }
});

module.exports = router;
