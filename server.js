// 餐厅管理系统 - 主服务器文件
const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const path = require('path');
require('dotenv').config();

// 尝试加载multer，如果失败则跳过文件上传功能
let multer, upload;
try {
    multer = require('multer');
    upload = multer({
        storage: multer.diskStorage({
            destination: function (req, file, cb) {
                cb(null, 'pictures/');
            },
            filename: function (req, file, cb) {
                const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
                cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
            }
        }),
            limits: {
                fileSize: 20 * 1024 * 1024 // 20MB 限制
            },
        fileFilter: function (req, file, cb) {
            if (file.mimetype.startsWith('image/')) {
                cb(null, true);
            } else {
                cb(new Error('只允许上传图片文件'), false);
            }
        }
    });
    console.log('✅ Multer 已加载，文件上传功能已启用');
} catch (error) {
    console.warn('⚠️ Multer 未安装，文件上传功能将被禁用。请运行: npm install multer');
    upload = null;
}

const { testConnection } = require('./config/database');

// 导入路由
const authRoutes = require('./routes/auth');
const employeesRoutes = require('./routes/employees');
const dishesRoutes = require('./routes/dishes');
const tablesRoutes = require('./routes/tables');
const customersRoutes = require('./routes/customers');
const ordersRoutes = require('./routes/orders');
const reservationsRoutes = require('./routes/reservations');
const inventoryRoutes = require('./routes/inventory');
const statisticsRoutes = require('./routes/statistics');

const app = express();
const PORT = process.env.PORT || 3000;

// 中间件
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// 静态文件服务（前端页面和上传文件）
app.use(express.static('public'));
app.use('/pictures', express.static('pictures'));

// 文件上传路由（仅在multer可用时启用）
if (upload) {
    // 使用 multer 中间件处理单文件上传
    app.post('/api/upload/image', upload.single('image'), (req, res) => {
        try {
            if (!req.file) {
                return res.status(400).json({ success: false, error: '没有上传文件' });
            }

            const imageUrl = `/pictures/${req.file.filename}`;
            res.json({
                success: true,
                data: {
                    imageUrl: imageUrl,
                    filename: req.file.filename
                }
            });
        } catch (error) {
            res.status(500).json({ success: false, error: error.message });
        }
    });

    // 全局错误处理：对 Multer 的错误返回友好 JSON
    app.use((err, req, res, next) => {
        if (err && err.name === 'MulterError') {
            // 常见的 Multer 错误信息会包含具体原因，如 File too large
            return res.status(400).json({ success: false, error: err.message });
        }
        next(err);
    });
} else {
    // 如果multer不可用，返回错误信息
    app.post('/api/upload/image', (req, res) => {
        res.status(503).json({
            success: false,
            error: '文件上传功能不可用，请先安装multer: npm install multer'
        });
    });
}

// API 路由
app.use('/api/auth', authRoutes);
app.use('/api/employees', employeesRoutes);
app.use('/api/dishes', dishesRoutes);
app.use('/api/tables', tablesRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/reservations', reservationsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/statistics', statisticsRoutes);

// 根路径
app.get('/', (req, res) => {
    res.sendFile(__dirname + '/public/index.html');
});

// 健康检查
app.get('/api/health', async (req, res) => {
    const dbConnected = await testConnection();
    res.json({
        status: 'ok',
        database: dbConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
    });
});

// 启动服务器
async function startServer() {
    // 测试数据库连接
    await testConnection();
    
    app.listen(PORT, () => {
        console.log(`🚀 服务器运行在 http://localhost:${PORT}`);
        console.log(`📊 API文档: http://localhost:${PORT}/api/health`);
    });
}

startServer().catch(console.error);

