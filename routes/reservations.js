// 预订管理路由
const express = require('express');
const router = express.Router();
const { query } = require('../config/database');

// 获取所有预订
router.get('/', async (req, res) => {
    try {
        const { search, status } = req.query;
        let sql = `SELECT r.reservation_id, r.customer_name, r.phone, r.reservation_date,
                  r.reservation_time, r.people_count, r.people_count AS guest_count, t.table_number, r.status,
                  r.notes, r.created_at
                   FROM reservations r
                   JOIN tables t ON r.table_id = t.table_id
                   WHERE 1=1`;
        const params = [];

        if (search) {
            sql += ' AND (r.customer_name LIKE ? OR r.phone LIKE ?)';
            params.push(`%${search}%`, `%${search}%`);
        }
        if (status) {
            sql += ' AND r.status = ?';
            params.push(status);
        }
        sql += ' ORDER BY r.reservation_date DESC, r.reservation_time DESC';

        const reservations = await query(sql, params);
        res.json({ success: true, data: reservations });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 根据ID获取预订详情
router.get('/:id', async (req, res) => {
    try {
        const sql = `SELECT r.reservation_id, r.customer_name, r.phone, r.reservation_date,
                    r.reservation_time, r.people_count, r.people_count AS guest_count, r.table_id, t.table_number,
                    r.status, r.notes, r.created_at
                     FROM reservations r
                     JOIN tables t ON r.table_id = t.table_id
                     WHERE r.reservation_id = ?`;

        const [reservation] = await query(sql, [req.params.id]);
        if (!reservation) {
            return res.status(404).json({ success: false, error: '预订不存在' });
        }

        res.json({ success: true, data: reservation });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 创建预订
router.post('/', async (req, res) => {
    try {
        const { customer_name, phone, reservation_date, reservation_time, people_count, table_id, notes } = req.body;

        // 强制类型并避免 undefined 传入 SQL
        const pc = Number(people_count);
        const tid = Number(table_id);

        // 验证必填字段
        if (!customer_name || !phone || !reservation_date || !reservation_time || !pc || !tid) {
            return res.status(400).json({ success: false, error: '请填写所有必填字段' });
        }

        // 检查餐桌是否存在
        const [table] = await query('SELECT capacity, status FROM tables WHERE table_id = ?', [tid]);
        if (!table) {
            return res.status(404).json({ success: false, error: '餐桌不存在' });
        }

        // 检查餐桌容量
        if (pc > table.capacity) {
            return res.status(400).json({ success: false, error: `餐桌容量不足，该桌最多容纳${table.capacity}人` });
        }

        // 检查餐桌是否可用
        if (table.status !== '空闲') {
            return res.status(400).json({ success: false, error: '餐桌当前不可用' });
        }

        // 检查时间冲突（简化版：同一餐桌同一时间只能有一个预订）
        const [conflict] = await query(`
            SELECT COUNT(*) as count FROM reservations
            WHERE table_id = ? AND reservation_date = ? AND reservation_time = ? AND status != '已取消'
        `, [tid, reservation_date, reservation_time]);

        if (conflict.count > 0) {
            return res.status(400).json({ success: false, error: '该时间段餐桌已被预订' });
        }

        const result = await query(
            `INSERT INTO reservations (customer_name, phone, reservation_date, reservation_time, people_count, table_id, notes, status, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, '待确认', NOW())`,
            [customer_name, phone, reservation_date, reservation_time, pc, tid, (typeof notes === 'undefined' ? null : notes)]
        );

        // 更新餐桌状态
        await query('UPDATE tables SET status = ? WHERE table_id = ?', ['已预订', tid]);

        res.json({ success: true, data: { reservation_id: result.insertId }, message: '预订创建成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 取消预订
router.put('/:id/cancel', async (req, res) => {
    try {
        const [reservation] = await query('SELECT table_id, status FROM reservations WHERE reservation_id = ?', [req.params.id]);

        if (!reservation) {
            return res.status(404).json({ success: false, error: '预订不存在' });
        }

        if (reservation.status === '已取消') {
            return res.status(400).json({ success: false, error: '预订已取消' });
        }

        await query('UPDATE reservations SET status = ? WHERE reservation_id = ?', ['已取消', req.params.id]);

        // 恢复餐桌状态
        await query('UPDATE tables SET status = ? WHERE table_id = ?', ['空闲', reservation.table_id]);

        res.json({ success: true, message: '预订取消成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 修改预订
router.put('/:id', async (req, res) => {
    try {
        const { customer_name, phone, reservation_date, reservation_time, people_count, table_id, notes, status } = req.body;

        // 如果前台仅传 status（确认/取消），走快速更新路径，避免要求其它字段
        if (typeof status !== 'undefined' && [customer_name, phone, reservation_date, reservation_time, people_count, table_id, notes].every(v => typeof v === 'undefined')) {
            const [reservation] = await query('SELECT table_id, status FROM reservations WHERE reservation_id = ?', [req.params.id]);
            if (!reservation) return res.status(404).json({ success: false, error: '预订不存在' });

            await query('UPDATE reservations SET status = ? WHERE reservation_id = ?', [status, req.params.id]);

            // 如确认则将餐桌设为已预订，取消则释放餐桌
            if (status === '已确认') {
                await query('UPDATE tables SET status = ? WHERE table_id = ?', ['已预订', reservation.table_id]);
            } else if (status === '已取消') {
                await query('UPDATE tables SET status = ? WHERE table_id = ?', ['空闲', reservation.table_id]);
            }

            return res.json({ success: true, message: '预订状态已更新' });
        }

        const pc = typeof people_count === 'undefined' ? null : Number(people_count);
        const tid = typeof table_id === 'undefined' ? null : Number(table_id);

        const [reservation] = await query('SELECT status, table_id FROM reservations WHERE reservation_id = ?', [req.params.id]);
        if (!reservation) {
            return res.status(404).json({ success: false, error: '预订不存在' });
        }

        if (reservation.status === '已取消' || reservation.status === '已完成') {
            return res.status(400).json({ success: false, error: '不能修改已取消或已完成的预订' });
        }

        // 如果餐桌改变，需要检查新餐桌
        if (tid !== Number(reservation.table_id)) {
            const [newTable] = await query('SELECT capacity, status FROM tables WHERE table_id = ?', [tid]);
            if (!newTable) {
                return res.status(404).json({ success: false, error: '新餐桌不存在' });
            }
            if (pc > newTable.capacity) {
                return res.status(400).json({ success: false, error: `新餐桌容量不足，最多容纳${newTable.capacity}人` });
            }
            if (newTable.status !== '空闲') {
                return res.status(400).json({ success: false, error: '新餐桌当前不可用' });
            }

            // 恢复原餐桌状态
            await query('UPDATE tables SET status = ? WHERE table_id = ?', ['空闲', reservation.table_id]);
            // 更新新餐桌状态
            await query('UPDATE tables SET status = ? WHERE table_id = ?', ['已预订', tid]);
        }

        await query(
            `UPDATE reservations SET customer_name = ?, phone = ?, reservation_date = ?,
                                    reservation_time = ?, people_count = ?, table_id = ?, notes = ?
             WHERE reservation_id = ?`,
            [customer_name, phone, reservation_date, reservation_time, pc, tid, (typeof notes === 'undefined' ? null : notes), req.params.id]
        );

        res.json({ success: true, message: '预订修改成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

// 删除预订
router.delete('/:id', async (req, res) => {
    try {
        const [reservation] = await query('SELECT table_id FROM reservations WHERE reservation_id = ?', [req.params.id]);

        if (!reservation) {
            return res.status(404).json({ success: false, error: '预订不存在' });
        }

        await query('DELETE FROM reservations WHERE reservation_id = ?', [req.params.id]);

        // 恢复餐桌状态
        await query('UPDATE tables SET status = ? WHERE table_id = ?', ['空闲', reservation.table_id]);

        res.json({ success: true, message: '预订删除成功' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
});

module.exports = router;

