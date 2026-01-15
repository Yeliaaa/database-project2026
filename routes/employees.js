// 员工管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有员工
router.get('/', async (req, res) => {
    try {
        const { search, position, status } = req.query;
        let sql = 'SELECT * FROM employees WHERE 1=1';
        const params = [];

        if (search) {
            sql += ' AND name LIKE ?';
            params.push(`%${search}%`);
        }
        if (position) {
            sql += ' AND position = ?';
            params.push(position);
        }
        if (status) {
            sql += ' AND status = ?';
            params.push(status);
        }
        sql += ' ORDER BY employee_id DESC';

        const employees = await query(sql, params);
        res.json({ success: true, data: employees });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取员工
router.get('/:id', async (req, res) => {
    try {
        const [employee] = await query(
            'SELECT * FROM employees WHERE employee_id = ?',
            [req.params.id]
        );
        if (!employee) {
            return res.status(404).json({ success: false, error: '员工不存在' });
        }
        res.json({ success: true, data: employee });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建员工
router.post('/', async (req, res) => {
    try {
        const { name, gender, phone, email, position, salary, hire_date, status } = req.body;
        const result = await query(
            `INSERT INTO employees (name, gender, phone, email, position, salary, hire_date, status) 
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, gender, phone, email, position, salary, hire_date, status || '在职']
        );
        res.json({ success: true, data: { employee_id: result.insertId } });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 更新员工
router.put('/:id', async (req, res) => {
    try {
        const { name, gender, phone, email, position, salary, hire_date, status } = req.body;

        // 验证必填字段
        if (!name || !gender || !position || !hire_date) {
            return res.status(400).json({
                success: false,
                error: '员工姓名、性别、职位、入职日期为必填字段'
            });
        }

        // 确保所有参数都有适当的值，避免undefined
        const params = [
            name.trim(),
            gender,
            phone || null,
            email || null,
            position,
            salary !== undefined ? parseFloat(salary) : null,
            hire_date,
            status || '在职',
            req.params.id
        ];

        await query(
            `UPDATE employees SET name=?, gender=?, phone=?, email=?, position=?, salary=?, hire_date=?, status=?
             WHERE employee_id=?`,
            params
        );
        res.json({ success: true, message: '员工信息更新成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除员工
router.delete('/:id', async (req, res) => {
    try {
        await query('DELETE FROM employees WHERE employee_id = ?', [req.params.id]);
        res.json({ success: true, message: '员工删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

