// 顾客管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有顾客
router.get('/', async (req, res) => {
    try {
        const { search, level } = req.query;
        let sql = `SELECT customer_id, name, phone, email, membership_level, points,
                          created_at, updated_at
                   FROM customers WHERE 1=1`;
        const params = [];

        if (search) {
            sql += ' AND (name LIKE ? OR phone LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (level) {
            sql += ' AND membership_level = ?';
            params.push(level);
        }
        sql += ' ORDER BY customer_id DESC';

        const customers = await query(sql, params);
        res.json({ success: true, data: customers });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取顾客
router.get('/:id', async (req, res) => {
    try {
        const [customer] = await query(
            'SELECT * FROM customers WHERE customer_id = ?',
            [req.params.id]
        );
        if (!customer) {
            return res.status(404).json({ success: false, error: '顾客不存在' });
        }
        res.json({ success: true, data: customer });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据手机号查找顾客
router.get('/phone/:phone', async (req, res) => {
    try {
        const [customer] = await query(
            'SELECT * FROM customers WHERE phone = ?',
            [req.params.phone]
        );
        res.json({ success: true, data: customer || null });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建顾客
router.post('/', async (req, res) => {
    try {
        const { name, phone, email, membership_level, points } = req.body;
        const result = await query(
            `INSERT INTO customers (name, phone, email, membership_level, points) 
             VALUES (?, ?, ?, ?, ?)`,
            [name, phone, email, membership_level || '普通', points || 0]
        );
        res.json({ success: true, data: { customer_id: result.insertId } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新顾客
router.put('/:id', async (req, res) => {
    try {
        const { name, phone, email, membership_level, points } = req.body;

        // 确保所有参数都有适当的值，避免undefined
        const params = [
            name ? name.trim() : null,
            phone ? phone.trim() : null,
            email ? email.trim() : null,
            membership_level || '普通',
            points !== undefined ? parseInt(points) : 0,
            req.params.id
        ];

        await query(
            `UPDATE customers SET name=?, phone=?, email=?, membership_level=?, points=?
             WHERE customer_id=?`,
            params
        );
        res.json({ success: true, message: '顾客信息更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除顾客
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM customers WHERE customer_id = ?', [req.params.id]);
        res.json({ success: true, message: '顾客删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

