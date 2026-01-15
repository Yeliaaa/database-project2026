// 餐桌管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有餐桌
router.get('/', async (req, res) => {
    try {
        const { status } = req.query;
        let sql = 'SELECT * FROM tables WHERE 1=1';
        const params = [];
        
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        sql += ' ORDER BY table_id';
        
        const tables = await query(sql, params);
        res.json({ success: true, data: tables });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取餐桌
router.get('/:id', async (req, res) => {
    try {
        const [table] = await query(
            'SELECT * FROM tables WHERE table_id = ?',
            [req.params.id]
        );
        if (!table) {
            return res.status(404).json({ success: false, error: '餐桌不存在' });
        }
        res.json({ success: true, data: table });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建餐桌
router.post('/', async (req, res) => {
    try {
        const { table_number, capacity, location, status } = req.body;
        const result = await query(
            `INSERT INTO tables (table_number, capacity, location, status) 
             VALUES (?, ?, ?, ?)`,
            [table_number, capacity, location, status || '空闲']
        );
        res.json({ success: true, data: { table_id: result.insertId } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新餐桌状态
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;
        await query(
            'UPDATE tables SET status = ? WHERE table_id = ?',
            [status, req.params.id]
        );
        res.json({ success: true, message: '餐桌状态更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新餐桌
router.put('/:id', async (req, res) => {
    try {
        const { table_number, capacity, location, status } = req.body;

        // 验证必填字段
        if (!table_number || capacity === undefined || capacity === null) {
            return res.status(400).json({
                success: false,
                error: '餐桌编号和容纳人数为必填字段'
            });
        }

        // 确保所有参数都有适当的值，避免undefined
        const params = [
            table_number.trim(),
            parseInt(capacity),
            location || null,
            status || '空闲',
            req.params.id
        ];

        await query(
            `UPDATE tables SET table_number=?, capacity=?, location=?, status=?
             WHERE table_id=?`,
            params
        );
        res.json({ success: true, message: '餐桌信息更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除餐桌
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM tables WHERE table_id = ?', [req.params.id]);
        res.json({ success: true, message: '餐桌删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

