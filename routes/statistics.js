// 统计信息路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 工具：将可能为字符串的数字安全转换为 Number
const safeNum = (v) => {
    if (v === null || v === undefined) return 0;
    if (typeof v === 'number') return v;
    const n = parseFloat(v);
    return Number.isNaN(n) ? 0 : n;
};

// 获取菜品销售统计
router.get('/dish-sales', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        let sql = `SELECT d.dish_id, d.name, d.category, d.price, 
                          COALESCE(SUM(oi.quantity), 0) AS total_sold,
                          COALESCE(SUM(oi.subtotal), 0) AS total_revenue
                   FROM dishes d
                   LEFT JOIN order_items oi ON d.dish_id = oi.dish_id
                   LEFT JOIN orders o ON oi.order_id = o.order_id AND o.status IN ('已支付', '已完成')`;
        
        const params = [];
        if (start_date) {
            sql += ' AND DATE(o.order_date) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            sql += ' AND DATE(o.order_date) <= ?';
            params.push(end_date);
        }
        
        sql += ' GROUP BY d.dish_id ORDER BY total_revenue DESC';
        
        const stats = await query(sql, params);
        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取每日营业额统计
router.get('/daily-revenue', async (req, res) => {
    try {
        const { start_date, end_date } = req.query;
        let sql = `SELECT DATE(order_date) AS date, 
                          COUNT(*) AS order_count,
                          SUM(final_amount) AS total_revenue
                   FROM orders 
                   WHERE status IN ('已支付', '已完成')`;
        
        const params = [];
        if (start_date) {
            sql += ' AND DATE(order_date) >= ?';
            params.push(start_date);
        }
        if (end_date) {
            sql += ' AND DATE(order_date) <= ?';
            params.push(end_date);
        }
        
        sql += ' GROUP BY DATE(order_date) ORDER BY date DESC';
        
        const stats = await query(sql, params);
        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取销售统计（用于管理端数据统计页面）
router.get('/sales', async (req, res) => {
    try {
        // 今日营业额
        const [todayRevenue] = await query(`
            SELECT COALESCE(SUM(final_amount), 0) as todayRevenue
            FROM orders
            WHERE status IN ('已支付', '已完成') AND DATE(order_date) = CURDATE()
        `);

        // 今日订单数
        const [todayOrders] = await query(`
            SELECT COUNT(*) as todayOrders
            FROM orders
            WHERE status IN ('已支付', '已完成') AND DATE(order_date) = CURDATE()
        `);

        // 本月预订数
        const [monthReservations] = await query(`
            SELECT COUNT(*) as monthReservations
            FROM reservations
            WHERE YEAR(reservation_date) = YEAR(CURDATE()) AND MONTH(reservation_date) = MONTH(CURDATE())
        `);

        // 活跃顾客数（今日有订单的顾客）
        const [activeCustomers] = await query(`
            SELECT COUNT(DISTINCT customer_id) as activeCustomers
            FROM orders
            WHERE status IN ('已支付', '已完成') AND DATE(order_date) = CURDATE() AND customer_id IS NOT NULL
        `);

        res.json({
            success: true,
            data: {
                todayRevenue: safeNum(todayRevenue.todayRevenue),
                todayOrders: parseInt(todayOrders.todayOrders) || 0,
                monthReservations: parseInt(monthReservations.monthReservations) || 0,
                activeCustomers: parseInt(activeCustomers.activeCustomers) || 0
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取总体统计
router.get('/overview', async (req, res) => {
    try {
        const period = req.query.period || 'today';
        let dateCondition = '';

        // 根据时间段设置查询条件
        const now = new Date();
        switch(period) {
            case 'today':
                dateCondition = `AND DATE(order_date) = CURDATE()`;
                break;
            case 'week':
                dateCondition = `AND YEARWEEK(order_date) = YEARWEEK(CURDATE())`;
                break;
            case 'month':
                dateCondition = `AND YEAR(order_date) = YEAR(CURDATE()) AND MONTH(order_date) = MONTH(CURDATE())`;
                break;
            case 'year':
                dateCondition = `AND YEAR(order_date) = YEAR(CURDATE())`;
                break;
        }

        // 今日数据
        const [todayStats] = await query(`
            SELECT COUNT(*) as todayOrders,
                   SUM(final_amount) as todayRevenue,
                   COUNT(DISTINCT customer_id) as activeCustomers
            FROM orders
            WHERE status IN ('已支付', '已完成') AND DATE(order_date) = CURDATE()
        `);

        // 总体数据
        const [totalOrders] = await query(
            `SELECT COUNT(*) AS count, SUM(final_amount) AS revenue FROM orders WHERE status IN ('已支付', '已完成') ${dateCondition}`
        );
        const [totalCustomers] = await query('SELECT COUNT(*) AS count FROM customers');
        const [vipCustomers] = await query("SELECT COUNT(*) AS count FROM customers WHERE membership_level IN ('银卡', '金卡', '钻石')");

        // 平均客单价
        const [avgOrderValue] = await query(`
            SELECT AVG(final_amount) as avgValue
            FROM orders
            WHERE status IN ('已支付', '已完成') ${dateCondition}
        `);

        // 餐桌统计
        const [totalTables] = await query('SELECT COUNT(*) AS count FROM tables');
        const [occupiedTables] = await query("SELECT COUNT(*) AS count FROM tables WHERE status = '使用中'");
        const [todayBookings] = await query("SELECT COUNT(*) AS count FROM reservations WHERE DATE(reservation_date) = CURDATE()");

        // 菜品统计
        const [totalDishes] = await query("SELECT COUNT(*) AS count FROM dishes WHERE status = '在售'");

        // 计算餐桌利用率
        const tableUtilization = totalTables.count > 0 ? ((occupiedTables.count / totalTables.count) * 100).toFixed(1) : 0;

        // 会员占比
        const vipPercentage = totalCustomers.count > 0 ? ((vipCustomers.count / totalCustomers.count) * 100).toFixed(1) : 0;

        res.json({
            success: true,
            data: {
                // 今日数据
                todayReservations: parseInt(todayStats.todayOrders) || 0,
                todayOrders: parseInt(todayStats.todayOrders) || 0,
                todayRevenue: safeNum(todayStats.todayRevenue),
                activeCustomers: parseInt(todayStats.activeCustomers) || 0,

                // 总体数据
                totalOrders: parseInt(totalOrders.count) || 0,
                totalRevenue: safeNum(totalOrders.revenue),
                totalCustomers: parseInt(totalCustomers.count) || 0,
                vipCustomers: parseInt(vipCustomers.count) || 0,
                vipPercentage: parseFloat(vipPercentage),

                // 平均客单价
                avgOrderValue: Math.round(safeNum(avgOrderValue.avgValue) || 0),

                // 餐桌数据
                totalTables: parseInt(totalTables.count) || 0,
                occupiedTables: parseInt(occupiedTables.count) || 0,
                tableUtilization: parseFloat(tableUtilization),
                todayBookings: parseInt(todayBookings.count) || 0,

                // 菜品数据
                totalDishes: parseInt(totalDishes.count) || 0,

                // 增长率（简化为0，后续可根据历史数据计算）
                growthRate: 0
            }
        });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取热门菜品
router.get('/popular-dishes', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        const stats = await query(`
            SELECT d.name,
                   COALESCE(SUM(oi.quantity), 0) AS sales_count,
                   COALESCE(SUM(oi.subtotal), 0) AS revenue
            FROM dishes d
            LEFT JOIN order_items oi ON d.dish_id = oi.dish_id
            LEFT JOIN orders o ON oi.order_id = o.order_id AND o.status IN ('已支付', '已完成')
            GROUP BY d.dish_id, d.name
            ORDER BY revenue DESC
            LIMIT ?
        `, [limit]);

        res.json({ success: true, data: stats });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

