// 库存管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有库存
router.get('/', async (req, res) => {
    try {
        const { category, low_stock } = req.query;
        let sql = 'SELECT * FROM inventory WHERE 1=1';
        const params = [];
        
        if (category) {
            sql += ' AND category = ?';
            params.push(category);
        }
        if (low_stock === 'true') {
            // Only consider strictly less than min_stock as "不足"
            sql += ' AND current_stock < min_stock';
        }
        sql += ' ORDER BY inventory_id';
        
        let inventory = await query(sql, params);
        // Ensure numeric fields are numbers (mysql may return DECIMAL as strings)
        inventory = (inventory || []).map(i => ({
            ...i,
            current_stock: i.current_stock !== null ? Number(i.current_stock) : 0,
            min_stock: i.min_stock !== null ? Number(i.min_stock) : 0,
            unit_price: i.unit_price !== null ? Number(i.unit_price) : i.unit_price
        }));
        res.json({ success: true, data: inventory });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新库存
router.put('/:id/stock', async (req, res) => {
    try {
        const { quantity, operation } = req.body; // operation: 'add' or 'subtract'
        const [item] = await query('SELECT current_stock FROM inventory WHERE inventory_id = ?', [req.params.id]);
        
        if (!item) {
            return res.status(404).json({ success: false, error: '库存项不存在' });
        }
        
        let newStock = item.current_stock;
        if (operation === 'add') {
            newStock += quantity;
        } else if (operation === 'subtract') {
            newStock -= quantity;
            if (newStock < 0) {
                return res.status(400).json({ success: false, error: '库存不足' });
            }
        } else {
            newStock = quantity;
        }
        
        await query(
            'UPDATE inventory SET current_stock = ?, last_restock_date = CURDATE() WHERE inventory_id = ?',
            [newStock, req.params.id]
        );
        
        res.json({ success: true, message: '库存更新成功', data: { current_stock: newStock } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建库存项
router.post('/', async (req, res) => {
    try {
        const { item_name, category, unit, current_stock, min_stock, unit_price, supplier } = req.body;
        const result = await query(
            `INSERT INTO inventory (item_name, category, unit, current_stock, min_stock, unit_price, supplier, last_restock_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, CURDATE())`,
            [item_name, category, unit, current_stock || 0, min_stock || 0, unit_price, supplier]
        );
        res.json({ success: true, data: { inventory_id: result.insertId } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 获取单个库存项
router.get('/:id', async (req, res) => {
    try {
        const [inventory] = await query('SELECT * FROM inventory WHERE inventory_id = ?', [req.params.id]);
        if (!inventory) {
            return res.status(404).json({ success: false, error: '库存项不存在' });
        }
        res.json({ success: true, data: inventory });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新库存项
router.put('/:id', async (req, res) => {
    try {
        const { item_name, category, unit, current_stock, min_stock, unit_price, supplier, last_restock_date } = req.body;

        // 确保所有参数都有适当的值，避免undefined
        const params = [
            item_name ? item_name.trim() : null,
            category || null,
            unit ? unit.trim() : null,
            current_stock !== undefined ? parseFloat(current_stock) : null,
            min_stock !== undefined ? parseFloat(min_stock) : null,
            unit_price !== undefined ? parseFloat(unit_price) : null,
            supplier || null,
            last_restock_date || null,
            req.params.id
        ];

        await query(
            `UPDATE inventory SET item_name=?, category=?, unit=?, current_stock=?, min_stock=?, unit_price=?, supplier=?, last_restock_date=?
             WHERE inventory_id=?`,
            params
        );
        res.json({ success: true, message: '库存项更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除库存项
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM inventory WHERE inventory_id = ?', [req.params.id]);
        res.json({ success: true, message: '库存项删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

