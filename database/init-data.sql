-- 餐厅数据库应用系统
-- 初始化测试数据

USE canteen_db;

-- 插入员工数据
INSERT INTO employees (name, gender, phone, email, position, salary, hire_date, status) VALUES
('张三', '男', '13800138001', 'zhangsan@canteen.com', '经理', 8000.00, '2023-01-15', '在职'),
('李四', '女', '13800138002', 'lisi@canteen.com', '厨师', 6000.00, '2023-02-01', '在职'),
('王五', '男', '13800138003', 'wangwu@canteen.com', '厨师', 6000.00, '2023-02-01', '在职'),
('赵六', '女', '13800138004', 'zhaoliu@canteen.com', '服务员', 4500.00, '2023-03-01', '在职'),
('钱七', '女', '13800138005', 'qianqi@canteen.com', '服务员', 4500.00, '2023-03-01', '在职'),
('孙八', '男', '13800138006', 'sunba@canteen.com', '收银员', 4000.00, '2023-03-15', '在职');

-- 插入菜品数据（inventory_id将在库存数据插入后更新）
INSERT INTO dishes (name, category, price, description, status) VALUES
('宫保鸡丁', '菜品', 38.00, '经典川菜，鸡肉配花生米', '在售'),
('麻婆豆腐', '菜品', 28.00, '四川传统名菜，麻辣鲜香', '在售'),
('红烧肉', '菜品', 48.00, '肥而不腻，入口即化', '在售'),
('糖醋里脊', '菜品', 42.00, '酸甜可口，老少皆宜', '在售'),
('清蒸鲈鱼', '菜品', 68.00, '新鲜鲈鱼，清淡鲜美', '在售'),
('白米饭', '主食', 3.00, '优质大米', '在售'),
('蛋炒饭', '主食', 15.00, '鸡蛋配米饭', '在售'),
('西红柿鸡蛋汤', '汤品', 18.00, '家常汤品', '在售'),
('紫菜蛋花汤', '汤品', 16.00, '清淡汤品', '在售'),
('可乐', '饮品', 8.00, '冰镇可乐', '在售'),
('橙汁', '饮品', 12.00, '鲜榨橙汁', '在售'),
('提拉米苏', '甜品', 25.00, '经典意式甜品', '在售');

-- 更新菜品与库存的关联
UPDATE dishes SET inventory_id = (SELECT inventory_id FROM inventory WHERE item_name = '可乐' LIMIT 1) WHERE name = '可乐';
UPDATE dishes SET inventory_id = (SELECT inventory_id FROM inventory WHERE item_name = '橙汁' LIMIT 1) WHERE name = '橙汁';

-- 插入餐桌数据
INSERT INTO tables (table_number, capacity, location, status) VALUES
('T01', 4, '大厅', '空闲'),
('T02', 4, '大厅', '空闲'),
('T03', 6, '大厅', '空闲'),
('T04', 2, '大厅', '空闲'),
('T05', 8, '大厅', '空闲'),
('V01', 10, '包间', '空闲'),
('V02', 12, '包间', '空闲'),
('V03', 8, '包间', '空闲');

-- 插入顾客数据
INSERT INTO customers (username, password, name, phone, email, membership_level, points, balance) VALUES
('customer01', '$2a$10$UeUOVULdXvgvS2p5lp.fIu45hl8NWJU8dwW4SvAqCkRmrt4ishzU.', '陈先生', '13900139001', 'chen@example.com', '金卡', 1500, 500.00),
('customer02', '$2a$10$c2KNbYCA6HppQs99.z3aXe6KVLVkygeFUA34qUCOBy97hazkmCjQ2', '刘女士', '13900139002', 'liu@example.com', '银卡', 800, 300.00),
('customer03', '$2a$10$Y25qhns9ac4nPi.l8YGq0.bdA1vWXud3PsNmUh4n/qzMPt/uOcgH.', '周先生', '13900139003', 'zhou@example.com', '普通', 200, 100.00),
('customer04', '$2a$10$uHtIhz8YAH3U169OD67K4uJGLP0Q3PwsjkD2PyRnDjdGm0U9pSKAm', '吴女士', '13900139004', 'wu@example.com', '钻石', 3000, 1000.00);

-- 插入库存数据
INSERT INTO inventory (item_name, category, unit, current_stock, min_stock, unit_price, supplier) VALUES
('大米', '粮食', '袋', 50.00, 10.00, 45.00, '粮食供应商A'),
('鸡肉', '肉类', '斤', 100.00, 20.00, 18.00, '肉类供应商B'),
('猪肉', '肉类', '斤', 80.00, 15.00, 25.00, '肉类供应商B'),
('豆腐', '蔬菜', '斤', 30.00, 5.00, 4.00, '蔬菜供应商C'),
('鸡蛋', '蛋类', '个', 500.00, 100.00, 0.80, '蛋类供应商D'),
('西红柿', '蔬菜', '斤', 40.00, 10.00, 6.00, '蔬菜供应商C'),
('橙子', '水果', '斤', 80.00, 15.00, 8.00, '水果供应商F'),
('可乐', '饮品', '瓶', 200.00, 50.00, 3.50, '饮料供应商E'),
('橙汁', '饮品', '瓶', 150.00, 30.00, 5.00, '饮料供应商E');

-- 示例订单和订单明细数据将在应用中使用时动态创建

-- 预订数据将在应用中使用时动态创建

