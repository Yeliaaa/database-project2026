// 菜品管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有菜品
router.get('/', async (req, res) => {
    try {
        const { search, category, status } = req.query;
        let sql = 'SELECT * FROM dishes WHERE 1=1';
        const params = [];

        if (search) {
            sql += ' AND name LIKE ?';
            params.push(`%${search}%`);
        }
        if (category) {
            sql += ' AND category = ?';
            params.push(category);
        }
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        sql += ' ORDER BY dish_id DESC';

        const dishes = await query(sql, params);
        res.json({ success: true, data: dishes });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取菜品
router.get('/:id', async (req, res) => {
    try {
        const [dish] = await query(
            'SELECT * FROM dishes WHERE dish_id = ?',
            [req.params.id]
        );
        if (!dish) {
            return res.status(404).json({ success: false, error: '菜品不存在' });
        }
        res.json({ success: true, data: dish });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建菜品
router.post('/', async (req, res) => {
    try {
        const { name, category, price, description, image_url, status } = req.body;
        const result = await query(
            `INSERT INTO dishes (name, category, price, description, image_url, status) 
             VALUES (?, ?, ?, ?, ?, ?)`,
            [name, category, price, description, image_url, status || '在售']
        );
        res.json({ success: true, data: { dish_id: result.insertId } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新菜品状态
router.put('/:id/status', async (req, res) => {
    try {
        const { status } = req.body;

        if (!status || !['在售', '停售'].includes(status)) {
            return res.status(400).json({
                success: false,
                error: '状态值无效'
            });
        }

        await query(
            'UPDATE dishes SET status = ? WHERE dish_id = ?',
            [status, req.params.id]
        );
        res.json({ success: true, message: '菜品状态更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新菜品
router.put('/:id', async (req, res) => {
    try {
        const { name, category, price, description, image_url, status } = req.body;

        // 验证必填字段
        if (!name || !category || price === undefined || price === null) {
            return res.status(400).json({
                success: false,
                error: '菜品名称、分类和价格为必填字段'
            });
        }

        // 确保所有参数都有适当的值，避免undefined
        const params = [
            name.trim(),
            category,
            parseFloat(price),
            description || null,
            image_url || null,
            status || '在售',
            req.params.id
        ];

        await query(
            `UPDATE dishes SET name=?, category=?, price=?, description=?, image_url=?, status=?
             WHERE dish_id=?`,
            params
        );
        res.json({ success: true, message: '菜品更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除菜品
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM dishes WHERE dish_id = ?', [req.params.id]);
        res.json({ success: true, message: '菜品删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

