// 支付相关路由
const express = require('express');
const router = express.Router();
const db = require('../config/database');

// 获取用户余额
router.get('/balance/:customerId', async (req, res) => {
    const { customerId } = req.params;

    try {
        const [customers] = await db.pool.execute(
            'SELECT balance FROM customers WHERE customer_id = ?',
            [customerId]
        );

        if (customers.length === 0) {
            return res.status(404).json({
                success: false,
                message: '用户不存在'
            });
        }

        res.json({
            success: true,
            balance: customers[0].balance
        });
    } catch (error) {
        console.error('获取余额失败:', error);
        res.status(500).json({
            success: false,
            message: '获取余额失败'
        });
    }
});

// 获取支付记录
router.get('/records/:customerId', async (req, res) => {
    const { customerId } = req.params;

    try {
        const [records] = await db.pool.execute(
            `SELECT pr.*, o.order_number, o.total_amount, o.final_amount
             FROM payment_records pr
             LEFT JOIN orders o ON pr.order_id = o.order_id
             WHERE pr.customer_id = ?
             ORDER BY pr.payment_time DESC`,
            [customerId]
        );

        res.json({
            success: true,
            records: records
        });
    } catch (error) {
        console.error('获取支付记录失败:', error);
        res.status(500).json({
            success: false,
            message: '获取支付记录失败'
        });
    }
});

// 获取充值记录
router.get('/recharge-records/:customerId', async (req, res) => {
    const { customerId } = req.params;

    try {
        const [records] = await db.pool.execute(
            'SELECT * FROM recharge_records WHERE customer_id = ? ORDER BY recharge_time DESC',
            [customerId]
        );

        res.json({
            success: true,
            records: records
        });
    } catch (error) {
        console.error('获取充值记录失败:', error);
        res.status(500).json({
            success: false,
            message: '获取充值记录失败'
        });
    }
});

module.exports = router;
