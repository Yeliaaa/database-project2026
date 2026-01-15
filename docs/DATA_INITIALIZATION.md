# 数据库初始化说明

## 📊 初始化数据说明

系统已经准备了完整的测试数据，包括：

### 1. 员工数据（6条）
- 经理：张三
- 厨师：李四、王五
- 服务员：赵六、钱七
- 收银员：孙八

### 2. 菜品数据（12条）
- **菜品**：宫保鸡丁、麻婆豆腐、红烧肉、糖醋里脊、清蒸鲈鱼
- **主食**：白米饭、蛋炒饭
- **汤品**：西红柿鸡蛋汤、紫菜蛋花汤
- **饮品**：可乐、橙汁
- **甜品**：提拉米苏

### 3. 餐桌数据（8条）
- **大厅**：T01-T05（容纳2-8人）
- **包间**：V01-V03（容纳8-12人）

### 4. 顾客数据（4条）
- 陈先生（金卡会员，1500积分）
- 刘女士（银卡会员，800积分）
- 周先生（普通会员，200积分）
- 吴女士（钻石会员，3000积分）

### 5. 库存数据（7条）
- 大米、鸡肉、猪肉、豆腐、鸡蛋、西红柿、可乐

### 6. 示例订单数据（3条）
- 包含完整的订单明细
- 已支付状态

### 7. 预订数据（2条）
- 已确认的预订记录

---

## 🚀 初始化步骤

### 方法1：使用批处理脚本（Windows推荐）

```bash
# 双击运行
init-db.bat
```

### 方法2：使用npm命令

```bash
# 确保已激活conda环境
conda activate canteen

# 确保已配置.env文件
# 运行初始化脚本
npm run init-db
```

### 方法3：手动执行SQL脚本

如果自动脚本失败，可以手动执行：

1. 打开MySQL客户端（Navicat、DBeaver、MySQL Workbench等）
2. 连接到MySQL服务器
3. 执行 `database/schema.sql`（创建表结构）
4. 执行 `database/init-data.sql`（插入测试数据）

---

## ✅ 验证初始化

初始化完成后，可以通过以下方式验证：

### 1. 检查数据库
```sql
USE canteen_db;
SELECT COUNT(*) FROM employees;  -- 应该返回 6
SELECT COUNT(*) FROM dishes;      -- 应该返回 12
SELECT COUNT(*) FROM tables;      -- 应该返回 8
SELECT COUNT(*) FROM customers;   -- 应该返回 4
SELECT COUNT(*) FROM orders;      -- 应该返回 3
```

### 2. 通过API检查
启动服务器后访问：
- http://localhost:3000/api/employees - 查看员工列表
- http://localhost:3000/api/dishes - 查看菜品列表
- http://localhost:3000/api/tables - 查看餐桌列表
- http://localhost:3000/api/customers - 查看顾客列表
- http://localhost:3000/api/orders - 查看订单列表

### 3. 通过前端页面检查
访问 http://localhost:3000，点击各个API卡片查看数据

---

## 🔄 重新初始化

如果需要重新初始化数据库（会清空现有数据）：

### 方法1：删除数据库后重新初始化
```sql
DROP DATABASE IF EXISTS canteen_db;
```
然后重新运行 `npm run init-db`

### 方法2：手动清理数据
```sql
USE canteen_db;
SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE order_items;
TRUNCATE TABLE orders;
TRUNCATE TABLE reservations;
TRUNCATE TABLE customers;
TRUNCATE TABLE tables;
TRUNCATE TABLE dishes;
TRUNCATE TABLE employees;
TRUNCATE TABLE inventory;
SET FOREIGN_KEY_CHECKS = 1;
```
然后重新执行 `database/init-data.sql`

---

## 📝 注意事项

1. **数据备份**：初始化前如果有重要数据，请先备份
2. **外键约束**：删除数据时注意外键约束，先删除子表数据
3. **存储过程**：初始化脚本会自动创建存储过程和触发器
4. **字符编码**：确保数据库使用 utf8mb4 字符集

---

## 🐛 常见问题

### 问题1：初始化失败，提示表已存在
**解决**：删除数据库后重新初始化，或手动删除表

### 问题2：外键约束错误
**解决**：确保先执行 schema.sql 创建表结构，再执行 init-data.sql

### 问题3：存储过程创建失败
**解决**：检查MySQL版本（需要5.7+），确保有足够权限

---

**文档版本**：v1.0  
**最后更新**：2024年

