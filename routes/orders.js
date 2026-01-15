// 订单管理路由
const express = require('express');
const router = express.Router();
const { query, pool } = require('../config/database');

// 获取所有订单
router.get('/', async (req, res) => {
    try {
        const { search, status, customer_id, start_date, end_date } = req.query;
        // If filtering by customer_id, query the orders table directly (view doesn't expose customer_id)
        if (customer_id) {
            let sql = `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone, t.table_number, e.name AS employee_name
                       FROM orders o
                       LEFT JOIN customers c ON o.customer_id = c.customer_id
                       LEFT JOIN tables t ON o.table_id = t.table_id
                       LEFT JOIN employees e ON o.employee_id = e.employee_id
                       WHERE o.customer_id = ?`;
            const params = [customer_id];

            if (status) {
                sql += ' AND o.status = ?';
                params.push(status);
            }
            if (start_date) {
                sql += ' AND DATE(o.order_date) >= ?';
                params.push(start_date);
            }
            if (end_date) {
                sql += ' AND DATE(o.order_date) <= ?';
                params.push(end_date);
            }
            if (search) {
                sql += ' AND (o.order_number LIKE ?)';
                params.push(`%${search}%`);
            }

            sql += ' ORDER BY o.order_date DESC';

            let orders = await query(sql, params);
            orders = (orders || []).map(o => ({ ...o, created_at: o.created_at || o.order_date }));
            return res.json({ success: true, data: orders });
        }

        // Default: query the view for broader admin listing
        let sql = 'SELECT * FROM v_order_details WHERE 1=1';
        const params = [];

        if (search) {
            sql += ' AND (order_number LIKE ? OR customer_name LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        if (start_date) {
            sql += ' AND DATE(order_date) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            sql += ' AND DATE(order_date) <= ?';
            params.push(end_date);
        }
        sql += ' ORDER BY order_date DESC';

        let orders = await query(sql, params);
        orders = (orders || []).map(o => ({ ...o, created_at: o.created_at || o.order_date }));
        res.json({ success: true, data: orders });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取订单详情（包含订单项）
router.get('/:id', async (req, res) => {
    try {
        const [order] = await query(
            `SELECT o.*, c.name AS customer_name, c.phone AS customer_phone,
                    t.table_number, e.name AS employee_name
             FROM orders o
             LEFT JOIN customers c ON o.customer_id = c.customer_id
             LEFT JOIN tables t ON o.table_id = t.table_id
             LEFT JOIN employees e ON o.employee_id = e.employee_id
             WHERE o.order_id = ?`,
            [req.params.id]
        );
        if (!order) {
            return res.status(404).json({ success: false, error: '订单不存在' });
        }

        // 如果订单没有绑定餐桌，但该顾客最近的订单含有餐桌，则尝试映射该餐桌号给当前订单（便于客户端展示）
        if ((!order.table_number || order.table_number === null) && order.customer_id) {
            try {
                const recent = await query(
                    `SELECT t.table_number FROM orders o2 LEFT JOIN tables t ON o2.table_id = t.table_id
                     WHERE o2.customer_id = ? AND o2.table_id IS NOT NULL
                     ORDER BY o2.order_date DESC LIMIT 1`,
                    [order.customer_id]
                );
                if (recent && recent.length > 0 && recent[0].table_number) {
                    order.table_number = recent[0].table_number;
                }
            } catch (e) {
                // 非致命：忽略错误，仅记录
                console.error('映射顾客最近餐桌失败:', e.message);
            }
        }

        const items = await query(
            `SELECT oi.*, d.name AS dish_name, d.category
             FROM order_items oi
             JOIN dishes d ON oi.dish_id = d.dish_id
             WHERE oi.order_id = ?`,
            [req.params.id]
        );

        res.json({ success: true, data: { ...order, items } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建订单
router.post('/', async (req, res) => {
    try {
        // 兼容前端多种命名：items 或 order_items
        const { customer_id, table_id, employee_id, discount, notes } = req.body;
        const items = req.body.items || req.body.order_items || req.body.cart || [];
        
        // 生成唯一订单号：使用日期+随机后缀以避免并发冲突（不依赖存储过程）
        const dateStr = new Date().toISOString().slice(0,10).replace(/-/g,'');
        function genOrderNumber() {
            // 6-8 位随机数后缀
            const suffix = Math.floor(Math.random() * 9000000) + 1000000; // 7 digits
            return `ORD${dateStr}${suffix}`;
        }
        let order_number = genOrderNumber();
        
        // 计算总金额（以数据库为准，忽略前端传入的金额以防篡改）
        let total_amount = 0;
        for (const item of items) {
            const dishRows = await query('SELECT price FROM dishes WHERE dish_id = ?', [item.dish_id]);
            const dish = dishRows && dishRows[0];
            if (!dish) {
                return res.status(400).json({ success: false, error: `菜品ID ${item.dish_id} 不存在` });
            }
            total_amount += dish.price * item.quantity;
        }

        const final_amount = total_amount - (discount || 0);

        // 如果前端没有提供餐桌或服务员，自动分配空闲餐桌与在职服务员
        let assigned_table_id = table_id == undefined ? null : table_id;
        let assigned_employee_id = employee_id == undefined ? null : employee_id;

        if (!assigned_table_id) {
            const freeTables = await query("SELECT table_id FROM tables WHERE status = '空闲' LIMIT 1");
            if (freeTables && freeTables.length > 0) {
                assigned_table_id = freeTables[0].table_id;
                // 标记为使用中
                await query('UPDATE tables SET status = ? WHERE table_id = ?', ['使用中', assigned_table_id]);
            }
        }

        if (!assigned_employee_id) {
            // 随机从在职服务员中选择一个，避免总是分配到同一人
            const staff = await query("SELECT employee_id FROM employees WHERE position = '服务员' AND status = '在职' ORDER BY RAND() LIMIT 1");
            if (staff && staff.length > 0) {
                assigned_employee_id = staff[0].employee_id;
            }
        }
        
        // 创建订单 - 使用重试以避免 order_number 冲突
        let orderResult;
        for (let attempt = 0; attempt < 5; attempt++) {
            try {
                orderResult = await query(
                    `INSERT INTO orders (order_number, customer_id, table_id, employee_id, order_date, total_amount, discount, final_amount, notes, status) 
                     VALUES (?, ?, ?, ?, NOW(), ?, ?, ?, ?, '待支付')`,
                    [
                        order_number,
                        customer_id == undefined ? null : customer_id,
                        assigned_table_id == undefined ? null : assigned_table_id,
                        assigned_employee_id == undefined ? null : assigned_employee_id,
                        typeof total_amount === 'number' ? total_amount : 0,
                        discount == undefined ? 0 : discount,
                        typeof final_amount === 'number' ? final_amount : 0,
                        notes == undefined ? null : notes
                    ]
                );
                break; // success
            } catch (err) {
                // 如果是重复键冲突（order_number），生成新的 order_number 并重试
                if (err && err.code === 'ER_DUP_ENTRY' && err.sqlMessage && err.sqlMessage.indexOf('order_number') !== -1) {
                    order_number = genOrderNumber();
                    continue;
                }
                throw err;
            }
        }
        
        const order_id = orderResult.insertId;
        
        // 插入订单项
        for (const item of items) {
            const dishRows = await query('SELECT price FROM dishes WHERE dish_id = ?', [item.dish_id]);
            const dish = dishRows && dishRows[0];
            const quantity = item.quantity == undefined ? 1 : item.quantity;
            const unitPrice = typeof dish.price === 'number' ? dish.price : 0;
            const subtotal = unitPrice * quantity;

            await query(
                `INSERT INTO order_items (order_id, dish_id, quantity, unit_price, subtotal, notes)
                 VALUES (?, ?, ?, ?, ?, ?)`,
                [
                    order_id,
                    item.dish_id == undefined ? null : item.dish_id,
                    quantity,
                    unitPrice,
                    subtotal,
                    item.notes == undefined ? null : item.notes
                ]
            );
        }

        // 减少库存
        for (const item of items) {
            const dishRows = await query('SELECT inventory_id FROM dishes WHERE dish_id = ?', [item.dish_id]);
            const dish = dishRows && dishRows[0];
            if (dish && dish.inventory_id) {
                // 检查库存是否足够
                const [inventoryRows] = await query('SELECT current_stock FROM inventory WHERE inventory_id = ?', [dish.inventory_id]);
                const inventory = inventoryRows && inventoryRows[0];
                if (inventory && inventory.current_stock >= item.quantity) {
                    // 减少库存
                    await query(
                        'UPDATE inventory SET current_stock = current_stock - ? WHERE inventory_id = ?',
                        [item.quantity, dish.inventory_id]
                    );
                } else {
                    console.warn(`库存不足：菜品 ${item.dish_id} 的库存项 ${dish.inventory_id} 库存不足`);
                    // 可以选择继续处理或返回错误，这里选择继续处理并记录警告
                }
            }
        }

        // 更新餐桌状态（使用分配到的餐桌）
        if (assigned_table_id) {
            await query('UPDATE tables SET status = ? WHERE table_id = ?', ['使用中', assigned_table_id]);
        }
        
        res.json({ success: true, data: { order_id, order_number } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新订单状态（支付）
router.put('/:id/pay', async (req, res) => {
    try {
        const { payment_method, customer_id } = req.body;
        // Use transaction to safely deduct balance and update order
        const connection = await pool.getConnection();
        try {
            await connection.beginTransaction();

            const [orderRows] = await connection.execute('SELECT * FROM orders WHERE order_id = ? FOR UPDATE', [req.params.id]);
            if (!orderRows || orderRows.length === 0) {
                await connection.rollback();
                connection.release();
                return res.status(404).json({ success: false, error: '订单不存在' });
            }
            const order = orderRows[0];

            if (payment_method === '刷卡') {
                if (!customer_id) {
                    await connection.rollback();
                    connection.release();
                    return res.status(400).json({ success: false, error: '刷卡支付需要提供顾客ID' });
                }

                const [custRows] = await connection.execute('SELECT customer_id, balance FROM customers WHERE customer_id = ? FOR UPDATE', [customer_id]);
                if (!custRows || custRows.length === 0) {
                    await connection.rollback();
                    connection.release();
                    return res.status(404).json({ success: false, error: '顾客不存在' });
                }

                const customer = custRows[0];
                const custBalance = Number(customer.balance || 0);
                const orderAmount = Number(order.final_amount || order.total_amount || 0);

                if (isNaN(orderAmount) || isNaN(custBalance)) {
                    await connection.rollback();
                    connection.release();
                    return res.status(500).json({ success: false, error: '金额数据异常' });
                }

                if (custBalance < orderAmount) {
                    await connection.rollback();
                    connection.release();
                    return res.status(400).json({ success: false, error: '余额不足' });
                }

                // 扣减余额
                const newBalance = (custBalance - orderAmount).toFixed(2);
                // 计算奖励积分（每消费1元 +1积分，向下取整）
                const pointsToAdd = Math.floor(orderAmount);

                await connection.execute('UPDATE customers SET balance = ?, points = points + ? WHERE customer_id = ?', [newBalance, pointsToAdd, customer_id]);

                // 更新订单状态和支付方式
                await connection.execute('UPDATE orders SET status = ?, payment_method = ? WHERE order_id = ?', ['已支付', payment_method, req.params.id]);

                // 减少库存：根据订单项减少对应库存
                const [orderItems] = await connection.execute(`
                    SELECT oi.quantity, d.name AS dish_name, d.category
                    FROM order_items oi
                    JOIN dishes d ON oi.dish_id = d.dish_id
                    WHERE oi.order_id = ?
                `, [req.params.id]);

                for (const item of orderItems) {
                    // 根据菜品名称匹配库存项并减少库存
                    // 对于饮品类，直接匹配名称；对于其他类，可以根据需要扩展匹配逻辑
                    if (item.category === '饮品') {
                        await connection.execute(`
                            UPDATE inventory
                            SET current_stock = current_stock - ?
                            WHERE item_name = ? AND current_stock >= ?
                        `, [item.quantity, item.dish_name, item.quantity]);
                    }
                    // 可以根据需要为其他类别添加库存减少逻辑
                }

                await connection.commit();
                connection.release();

                return res.json({ success: true, message: '订单支付成功', balance: Number(newBalance), pointsAdded: pointsToAdd });
            } else {
                // 非刷卡支付：只更新订单状态/payment_method
                await connection.execute('UPDATE orders SET status = ?, payment_method = ? WHERE order_id = ?', ['已支付', payment_method || null, req.params.id]);

                // 减少库存：根据订单项减少对应库存
                const [orderItems] = await connection.execute(`
                    SELECT oi.quantity, d.name AS dish_name, d.category
                    FROM order_items oi
                    JOIN dishes d ON oi.dish_id = d.dish_id
                    WHERE oi.order_id = ?
                `, [req.params.id]);

                for (const item of orderItems) {
                    // 根据菜品名称匹配库存项并减少库存
                    // 对于饮品类，直接匹配名称；对于其他类，可以根据需要扩展匹配逻辑
                    if (item.category === '饮品') {
                        await connection.execute(`
                            UPDATE inventory
                            SET current_stock = current_stock - ?
                            WHERE item_name = ? AND current_stock >= ?
                        `, [item.quantity, item.dish_name, item.quantity]);
                    }
                    // 可以根据需要为其他类别添加库存减少逻辑
                }

                await connection.commit();
                connection.release();
                return res.json({ success: true, message: '订单已标记为已支付' });
            }
        } catch (txErr) {
            try { await connection.rollback(); } catch (e) {}
            connection.release();
            throw txErr;
        }
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新订单状态
router.put('/:id/status', async (req, res) => {
    try {
        const { status, payment_method, table_id, employee_id } = req.body;
        // Build update dynamically to include optional payment_method
        if (payment_method || table_id || employee_id) {
            // build dynamic set clause
            const sets = [];
            const params = [];
            sets.push('status = ?'); params.push(status);
            if (payment_method) { sets.push('payment_method = ?'); params.push(payment_method); }
            if (table_id !== undefined) { sets.push('table_id = ?'); params.push(table_id); }
            if (employee_id !== undefined) { sets.push('employee_id = ?'); params.push(employee_id); }
            const sql = `UPDATE orders SET ${sets.join(', ')} WHERE order_id = ?`;
            params.push(req.params.id);
            await query(sql, params);
        } else {
            await query('UPDATE orders SET status = ? WHERE order_id = ?', [status, req.params.id]);
        }

        // 如果订单被标记为已完成或已取消，释放餐桌
        if (status === '已完成' || status === '已取消') {
            try {
                const orders = await query('SELECT table_id FROM orders WHERE order_id = ?', [req.params.id]);
                if (orders && orders.length > 0 && orders[0].table_id) {
                    await query('UPDATE tables SET status = ? WHERE table_id = ?', ['空闲', orders[0].table_id]);
                }
            } catch (e) {
                // non-fatal
                console.error('释放餐桌失败:', e.message);
            }
        }

        // 如果订单被标记为已支付（通过 status endpoint），为顾客发放积分
        if (status === '已支付') {
            try {
                const ord = await query('SELECT final_amount, total_amount, customer_id FROM orders WHERE order_id = ?', [req.params.id]);
                if (ord && ord.length > 0 && ord[0].customer_id) {
                    const amount = Number(ord[0].final_amount || ord[0].total_amount || 0);
                    const pointsToAdd = Math.floor(amount);
                    if (pointsToAdd > 0) {
                        await query('UPDATE customers SET points = points + ? WHERE customer_id = ?', [pointsToAdd, ord[0].customer_id]);
                    }
                }
            } catch (e) {
                console.error('发放积分失败:', e.message);
            }
        }

        res.json({ success: true, message: '订单状态更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除订单
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM orders WHERE order_id = ?', [req.params.id]);
        res.json({ success: true, message: '订单删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

