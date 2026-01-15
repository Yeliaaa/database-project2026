# 餐厅数据库应用系统

一个基于 Node.js + Express + MySQL 的餐厅管理系统，用于数据库课程大作业。

## 📋 项目简介

本项目是一个完整的餐厅数据库应用系统，实现了员工管理、菜品管理、订单管理、预订管理、库存管理等核心功能。

### 主要功能模块

- 👥 **员工管理** - 员工信息、职位、薪资管理
- 🍽️ **菜品管理** - 菜品信息、分类、价格管理
- 🪑 **餐桌管理** - 餐桌状态、位置、容量管理
- 👤 **顾客管理** - 顾客信息、会员等级、积分管理
- 📝 **订单管理** - 订单创建、支付、明细管理
- 📅 **预订管理** - 餐桌预订、时间管理
- 📦 **库存管理** - 库存信息、供应商管理
- 📊 **统计分析** - 销售统计、菜品统计

## 🛠️ 技术栈

- **后端**: Node.js + Express
- **数据库**: MySQL
- **环境管理**: Conda
- **包管理**: npm

## 📦 环境要求

- Conda (Anaconda 或 Miniconda)
- MySQL 5.7+ 或 MySQL 8.0+
- Node.js 18.x (通过 Conda 安装)

## 🚀 快速开始

> 💡 **想要最快速度启动？** 查看 [QUICKSTART.md](QUICKSTART.md) 获取5分钟快速启动指南！

> 🪟 **Windows 用户**：可以直接双击 `start.bat` 启动系统，或双击 `init-db.bat` 初始化数据库。

### 1. 创建 Conda 环境

```bash
# 使用 environment.yml 创建名为 canteen 的 conda 环境
conda env create -f environment.yml

# 激活环境
conda activate canteen
```

### 2. 配置 MySQL 数据库

确保 MySQL 服务已启动，并创建一个数据库用户（或使用 root 用户）。

### 3. 配置环境变量

复制环境变量示例文件并修改配置：

```bash
# Windows PowerShell
Copy-Item env.example .env

# Linux/Mac
cp env.example .env
```

编辑 `.env` 文件，修改数据库连接信息：

```env
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_password
DB_NAME=canteen_db

PORT=3000
NODE_ENV=development
```

### 4. 安装 Node.js 依赖

```bash
# 确保已激活 conda 环境
conda activate canteen

# 安装项目依赖
npm install
```

### 5. 初始化数据库

```bash
# 运行数据库初始化脚本
npm run init-db
```

此脚本会：
- 创建数据库 `canteen_db`
- 创建所有数据表
- 创建视图、存储过程、触发器
- 插入初始测试数据

### 6. 启动服务器

```bash
# 开发模式（使用 nodemon，自动重启）
npm run dev

# 或生产模式
npm start
```

服务器将在 `http://localhost:3000` 启动。

### 7. 验证安装

访问以下 URL 检查服务状态：

- 健康检查: http://localhost:3000/api/health
- 主页: http://localhost:3000/

## 🪟 Windows 快速启动（推荐）

如果您使用 Windows 系统，可以使用提供的批处理脚本快速启动：

1. **初始化数据库**：双击 `init-db.bat`
   - 自动检查环境
   - 自动创建数据库和表
   - 插入测试数据

2. **启动服务器**：双击 `start.bat`
   - 自动检查并激活 Conda 环境
   - 自动安装依赖（如需要）
   - 启动服务器

## 📁 项目结构

```
canteen/
├── config/                 # 配置文件
│   └── database.js        # 数据库连接配置
├── database/              # 数据库脚本
│   ├── schema.sql         # 数据库结构定义
│   └── init-data.sql      # 初始测试数据
├── routes/                # API 路由
│   ├── employees.js       # 员工管理路由
│   ├── dishes.js          # 菜品管理路由
│   ├── tables.js          # 餐桌管理路由
│   ├── customers.js       # 顾客管理路由
│   ├── orders.js          # 订单管理路由
│   ├── reservations.js    # 预订管理路由
│   ├── inventory.js       # 库存管理路由
│   └── statistics.js     # 统计分析路由
├── scripts/               # 工具脚本
│   └── init-database.js  # 数据库初始化脚本
├── public/                # 静态文件（前端页面）
├── server.js              # 主服务器文件
├── package.json           # Node.js 依赖配置
├── environment.yml        # Conda 环境配置
├── env.example            # 环境变量示例
└── README.md              # 项目说明文档
```

## 🔌 API 接口

### 健康检查
- `GET /api/health` - 检查服务器和数据库连接状态

### 员工管理
- `GET /api/employees` - 获取所有员工
- `GET /api/employees/:id` - 获取指定员工
- `POST /api/employees` - 创建新员工
- `PUT /api/employees/:id` - 更新员工信息
- `DELETE /api/employees/:id` - 删除员工

### 菜品管理
- `GET /api/dishes` - 获取所有菜品
- `GET /api/dishes/:id` - 获取指定菜品
- `POST /api/dishes` - 创建新菜品
- `PUT /api/dishes/:id` - 更新菜品信息
- `DELETE /api/dishes/:id` - 删除菜品

### 餐桌管理
- `GET /api/tables` - 获取所有餐桌
- `GET /api/tables/:id` - 获取指定餐桌
- `POST /api/tables` - 创建新餐桌
- `PUT /api/tables/:id` - 更新餐桌信息
- `DELETE /api/tables/:id` - 删除餐桌

### 顾客管理
- `GET /api/customers` - 获取所有顾客
- `GET /api/customers/:id` - 获取指定顾客
- `POST /api/customers` - 创建新顾客
- `PUT /api/customers/:id` - 更新顾客信息
- `DELETE /api/customers/:id` - 删除顾客

### 订单管理
- `GET /api/orders` - 获取所有订单
- `GET /api/orders/:id` - 获取指定订单
- `POST /api/orders` - 创建新订单
- `PUT /api/orders/:id` - 更新订单信息
- `DELETE /api/orders/:id` - 删除订单

### 预订管理
- `GET /api/reservations` - 获取所有预订
- `GET /api/reservations/:id` - 获取指定预订
- `POST /api/reservations` - 创建新预订
- `PUT /api/reservations/:id` - 更新预订信息
- `DELETE /api/reservations/:id` - 删除预订

### 库存管理
- `GET /api/inventory` - 获取所有库存
- `GET /api/inventory/:id` - 获取指定库存
- `POST /api/inventory` - 创建新库存项
- `PUT /api/inventory/:id` - 更新库存信息
- `DELETE /api/inventory/:id` - 删除库存项

### 统计分析
- `GET /api/statistics/sales` - 销售统计
- `GET /api/statistics/dishes` - 菜品统计
- `GET /api/statistics/revenue` - 收入统计

## 🗄️ 数据库设计

### 核心数据表

1. **employees** - 员工表
2. **dishes** - 菜品表
3. **tables** - 餐桌表
4. **customers** - 顾客表
5. **orders** - 订单主表
6. **order_items** - 订单明细表
7. **reservations** - 预订表
8. **inventory** - 库存表

### 数据库特性

- ✅ 外键约束保证数据完整性
- ✅ 索引优化查询性能
- ✅ 视图简化复杂查询
- ✅ 存储过程自动生成订单号
- ✅ 触发器自动更新相关数据

详细数据库设计请参考 `database/schema.sql`。

## 🧪 测试数据

项目包含初始测试数据，包括：
- 6 名员工（经理、厨师、服务员、收银员）
- 12 道菜品（主食、菜品、汤品、饮品、甜品）
- 8 张餐桌（大厅和包间）
- 4 位顾客（不同会员等级）
- 3 个示例订单
- 7 种库存物品

## 📝 开发说明

### 添加新功能

1. 在 `routes/` 目录创建新的路由文件
2. 在 `server.js` 中注册路由
3. 如需新表，更新 `database/schema.sql`
4. 更新 `database/init-data.sql` 添加测试数据

### 数据库迁移

如需修改数据库结构：

1. 修改 `database/schema.sql`
2. 运行 `npm run init-db` 重新初始化（**注意：会清空现有数据**）

## ⚠️ 注意事项

1. **环境变量**: 确保 `.env` 文件已正确配置，且不会被提交到版本控制
2. **数据库密码**: 生产环境请使用强密码
3. **端口占用**: 确保 3000 端口未被占用
4. **MySQL 版本**: 建议使用 MySQL 5.7+ 或 MySQL 8.0+
5. **字符编码**: 数据库使用 utf8mb4 字符集，支持中文和 emoji

## 🐛 常见问题

### 数据库连接失败

- 检查 MySQL 服务是否启动
- 验证 `.env` 文件中的数据库配置是否正确
- 确认数据库用户有足够权限

### Conda 环境问题

- 确保已安装 Conda
- 使用 `conda env list` 查看所有环境
- 使用 `conda activate canteen` 激活环境

### 端口被占用

- 修改 `.env` 文件中的 `PORT` 值
- 或关闭占用 3000 端口的其他程序

## 📚 相关文档

### 项目文档
- [系统调查报告](docs/SYSTEM_SURVEY.md) - 业务流程分析和用户需求
- [需求清单](docs/REQUIREMENTS.md) - 详细功能需求列表
- [数据初始化说明](docs/DATA_INITIALIZATION.md) - 数据库初始化指南
- [快速开始指南](QUICKSTART.md) - 5分钟快速启动
- [项目总结](PROJECT_SUMMARY.md) - 项目概述和总结

### 技术文档
- [Express.js 文档](https://expressjs.com/)
- [MySQL2 文档](https://github.com/sidorares/node-mysql2)
- [Conda 文档](https://docs.conda.io/)





