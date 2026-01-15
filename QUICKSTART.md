# 🚀 快速开始指南

本文档提供最简洁的步骤，帮助您快速启动餐厅管理系统。

## ⚡ 5分钟快速启动

### 前置条件检查

- ✅ 已安装 Conda (Anaconda 或 Miniconda)
- ✅ 已安装 MySQL 5.7+ 或 MySQL 8.0+
- ✅ MySQL 服务正在运行

### 步骤 1: 创建 Conda 环境（1分钟）

```bash
# 创建环境
conda env create -f environment.yml

# 激活环境
conda activate canteen
```

### 步骤 2: 配置环境变量（30秒）

```bash
# Windows PowerShell
Copy-Item env.example .env

# Windows CMD
copy env.example .env

# Linux/Mac
cp env.example .env
```

编辑 `.env` 文件，修改数据库密码：

```env
DB_PASSWORD=your_mysql_password
```

### 步骤 3: 安装依赖（1分钟）

```bash
npm install
```

> 如果需要从管理端上传本地菜品图片，请确保安装 `multer`（服务器用于处理文件上传）：

```bash
npm install multer
```

### 步骤 4: 初始化数据库（1分钟）

```bash
npm run init-db
```

### 步骤 5: 启动服务器（10秒）

```bash
npm start
```

### 步骤 6: 访问系统

打开浏览器访问：http://localhost:3000

## ✅ 验证安装

访问健康检查接口：http://localhost:3000/api/health

应该看到类似以下响应：

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2024-01-01T12:00:00.000Z"
}
```

## 🐛 常见问题快速解决

### 问题1: Conda 环境创建失败

**解决方案**: 确保 Conda 已正确安装并添加到 PATH

```bash
conda --version  # 检查版本
```

### 问题2: 数据库连接失败

**检查清单**:
1. MySQL 服务是否启动？
   ```bash
   # Windows
   net start MySQL
   
   # Linux/Mac
   sudo systemctl start mysql
   ```

2. 数据库用户和密码是否正确？
   - 检查 `.env` 文件中的配置

3. 数据库用户是否有足够权限？
   ```sql
   GRANT ALL PRIVILEGES ON *.* TO 'root'@'localhost';
   FLUSH PRIVILEGES;
   ```

### 问题3: npm install 失败

**解决方案**: 确保已激活 Conda 环境

```bash
conda activate canteen
npm install
```

### 问题4: 端口 3000 被占用

**解决方案**: 修改 `.env` 文件中的端口号

```env
PORT=3001
```

## 📚 下一步

- 查看 [README.md](README.md) 了解完整文档
- 查看 API 接口文档了解如何使用接口
- 查看 `database/schema.sql` 了解数据库设计

## 💡 开发模式

使用 nodemon 自动重启（开发时推荐）：

```bash
npm run dev
```

---

**遇到问题？** 请查看 README.md 中的详细说明。

