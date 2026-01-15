-- 餐厅数据库应用系统
-- 数据库初始化脚本

-- 创建数据库
CREATE DATABASE IF NOT EXISTS canteen_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE canteen_db;

-- 1. 员工表 (Employees)
CREATE TABLE IF NOT EXISTS employees (
    employee_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    gender ENUM('男', '女') NOT NULL,
    phone VARCHAR(20) UNIQUE,
    email VARCHAR(100),
    position VARCHAR(50) NOT NULL COMMENT '职位：经理、厨师、服务员、收银员等',
    salary DECIMAL(10, 2),
    hire_date DATE NOT NULL,
    status ENUM('在职', '离职') DEFAULT '在职',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_position (position),
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='员工信息表';

-- 2. 菜品表 (Dishes)
CREATE TABLE IF NOT EXISTS dishes (
    dish_id INT PRIMARY KEY AUTO_INCREMENT,
    name VARCHAR(100) NOT NULL,
    category VARCHAR(50) NOT NULL COMMENT '分类：主食、菜品、汤品、饮品、甜品等',
    price DECIMAL(10, 2) NOT NULL,
    description TEXT,
    image_url VARCHAR(255),
    inventory_id INT COMMENT '关联的库存项ID',
    status ENUM('在售', '停售') DEFAULT '在售',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_status (status),
    FOREIGN KEY (inventory_id) REFERENCES inventory(inventory_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='菜品信息表';

-- 3. 餐桌表 (Tables)
CREATE TABLE IF NOT EXISTS tables (
    table_id INT PRIMARY KEY AUTO_INCREMENT,
    table_number VARCHAR(20) UNIQUE NOT NULL,
    capacity INT NOT NULL COMMENT '容纳人数',
    location VARCHAR(50) COMMENT '位置：大厅、包间等',
    status ENUM('空闲', '使用中', '已预订', '维护中') DEFAULT '空闲',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='餐桌信息表';

-- 4. 顾客表 (Customers)
CREATE TABLE IF NOT EXISTS customers (
    customer_id INT PRIMARY KEY AUTO_INCREMENT,
    username VARCHAR(50) UNIQUE NOT NULL COMMENT '登录用户名',
    password VARCHAR(255) NOT NULL COMMENT '登录密码',
    name VARCHAR(50),
    phone VARCHAR(20),
    email VARCHAR(100),
    membership_level ENUM('普通', '银卡', '金卡', '钻石') DEFAULT '普通',
    points INT DEFAULT 0 COMMENT '积分',
    balance DECIMAL(10, 2) DEFAULT 0 COMMENT '账户余额',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_username (username),
    INDEX idx_phone (phone),
    INDEX idx_membership (membership_level)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='顾客信息表';

-- 5. 订单表 (Orders)
CREATE TABLE IF NOT EXISTS orders (
    order_id INT PRIMARY KEY AUTO_INCREMENT,
    order_number VARCHAR(50) UNIQUE NOT NULL COMMENT '订单号',
    customer_id INT,
    table_id INT,
    employee_id INT COMMENT '服务员ID',
    order_date DATETIME NOT NULL,
    total_amount DECIMAL(10, 2) NOT NULL,
    discount DECIMAL(10, 2) DEFAULT 0,
    final_amount DECIMAL(10, 2) NOT NULL,
    status ENUM('待支付', '已支付', '已取消', '已完成') DEFAULT '待支付',
    payment_method ENUM('现金', '刷卡', '银行卡', '会员卡') NULL,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (customer_id) REFERENCES customers(customer_id) ON DELETE SET NULL,
    FOREIGN KEY (table_id) REFERENCES tables(table_id) ON DELETE SET NULL,
    FOREIGN KEY (employee_id) REFERENCES employees(employee_id) ON DELETE SET NULL,
    INDEX idx_order_date (order_date),
    INDEX idx_status (status),
    INDEX idx_customer (customer_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='订单主表';

-- 6. 订单明细表 (Order_Items)
CREATE TABLE IF NOT EXISTS order_items (
    item_id INT PRIMARY KEY AUTO_INCREMENT,
    order_id INT NOT NULL,
    dish_id INT NOT NULL,
    quantity INT NOT NULL DEFAULT 1,
    unit_price DECIMAL(10, 2) NOT NULL COMMENT '下单时的单价',
    subtotal DECIMAL(10, 2) NOT NULL COMMENT '小计',
    notes VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (order_id) REFERENCES orders(order_id) ON DELETE CASCADE,
    FOREIGN KEY (dish_id) REFERENCES dishes(dish_id) ON DELETE RESTRICT,
    INDEX idx_order (order_id),
    INDEX idx_dish (dish_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='订单明细表';

-- 7. 预订表 (Reservations)
CREATE TABLE IF NOT EXISTS reservations (
    reservation_id INT PRIMARY KEY AUTO_INCREMENT,
    customer_name VARCHAR(50) NOT NULL COMMENT '顾客姓名',
    phone VARCHAR(20) NOT NULL COMMENT '联系电话',
    table_id INT NOT NULL,
    reservation_date DATE NOT NULL,
    reservation_time TIME NOT NULL,
    people_count INT NOT NULL COMMENT '用餐人数',
    status ENUM('待确认', '已确认', '已完成', '已取消') DEFAULT '待确认',
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (table_id) REFERENCES tables(table_id) ON DELETE RESTRICT,
    INDEX idx_reservation_date (reservation_date),
    INDEX idx_status (status),
    INDEX idx_customer_name (customer_name),
    INDEX idx_phone (phone)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='预订信息表';

-- 8. 库存表 (Inventory)
CREATE TABLE IF NOT EXISTS inventory (
    inventory_id INT PRIMARY KEY AUTO_INCREMENT,
    item_name VARCHAR(100) NOT NULL,
    category VARCHAR(50) COMMENT '分类：蔬菜、肉类、调料、饮品等',
    unit VARCHAR(20) NOT NULL COMMENT '单位：斤、个、瓶等',
    current_stock DECIMAL(10, 2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10, 2) DEFAULT 0 COMMENT '最低库存',
    unit_price DECIMAL(10, 2),
    supplier VARCHAR(100),
    last_restock_date DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_category (category),
    INDEX idx_stock (current_stock)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE utf8mb4_unicode_ci COMMENT='库存信息表';

-- 创建视图：订单详情视图
CREATE OR REPLACE VIEW v_order_details AS
SELECT 
    o.order_id,
    o.order_number,
    o.order_date,
    c.name AS customer_name,
    c.phone AS customer_phone,
    t.table_number,
    e.name AS employee_name,
    o.total_amount,
    o.discount,
    o.final_amount,
    o.status,
    o.payment_method,
    COUNT(oi.item_id) AS item_count
FROM orders o
LEFT JOIN customers c ON o.customer_id = c.customer_id
LEFT JOIN tables t ON o.table_id = t.table_id
LEFT JOIN employees e ON o.employee_id = e.employee_id
LEFT JOIN order_items oi ON o.order_id = oi.order_id
GROUP BY o.order_id;

-- 创建视图：菜品销售统计视图
CREATE OR REPLACE VIEW v_dish_sales AS
SELECT 
    d.dish_id,
    d.name AS dish_name,
    d.category,
    d.price,
    SUM(oi.quantity) AS total_sold,
    SUM(oi.subtotal) AS total_revenue
FROM dishes d
LEFT JOIN order_items oi ON d.dish_id = oi.dish_id
LEFT JOIN orders o ON oi.order_id = o.order_id AND o.status IN ('已支付', '已完成')
GROUP BY d.dish_id;

-- 创建存储过程：生成订单号
DELIMITER //
CREATE PROCEDURE IF NOT EXISTS sp_generate_order_number(OUT order_num VARCHAR(50))
BEGIN
    DECLARE date_str VARCHAR(8);
    DECLARE seq_num INT;
    SET date_str = DATE_FORMAT(NOW(), '%Y%m%d');
    SELECT COALESCE(MAX(CAST(SUBSTRING(order_number, 9) AS UNSIGNED)), 0) + 1 
    INTO seq_num
    FROM orders 
    WHERE order_number LIKE CONCAT(date_str, '%');
    SET order_num = CONCAT('ORD', date_str, LPAD(seq_num, 4, '0'));
END //
DELIMITER ;

-- 创建触发器：订单支付后更新餐桌状态
DELIMITER //
CREATE TRIGGER trg_order_paid
AFTER UPDATE ON orders
FOR EACH ROW
BEGIN
    IF NEW.status = '已支付' AND OLD.status != '已支付' THEN
        UPDATE tables SET status = '空闲' WHERE table_id = NEW.table_id;
    END IF;
END //
DELIMITER ;

-- 创建触发器：订单明细插入时自动计算小计
DELIMITER //
CREATE TRIGGER trg_order_item_subtotal
BEFORE INSERT ON order_items
FOR EACH ROW
BEGIN
    SET NEW.subtotal = NEW.quantity * NEW.unit_price;
END //
DELIMITER ;

-- 创建触发器：订单明细更新时自动计算小计
DELIMITER //
CREATE TRIGGER trg_order_item_subtotal_update
BEFORE UPDATE ON order_items
FOR EACH ROW
BEGIN
    SET NEW.subtotal = NEW.quantity * NEW.unit_price;
END //
DELIMITER ;

