// 数据库初始化脚本
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
require('dotenv').config();

async function initDatabase() {
    let connection;
    
    try {
        // 连接到MySQL（不指定数据库）
        connection = await mysql.createConnection({
            host: process.env.DB_HOST || 'localhost',
            port: process.env.DB_PORT || 3306,
            user: process.env.DB_USER || 'root',
            password: process.env.DB_PASSWORD || '',
            multipleStatements: true
        });
        
        console.log('✅ 已连接到MySQL服务器');
        
        // 读取SQL文件
        const schemaPath = path.join(__dirname, '../database/schema.sql');
        const dataPath = path.join(__dirname, '../database/init-data.sql');
        
        let schemaSQL = fs.readFileSync(schemaPath, 'utf8');
        const dataSQL = fs.readFileSync(dataPath, 'utf8');
        
        // 处理SQL：移除DELIMITER语句并转换存储过程和触发器
    console.log('📝 正在执行数据库结构脚本...');

        // 确保使用正确的数据库
        const dbName = process.env.DB_NAME || 'canteen_db';
        try {
            await connection.query(`CREATE DATABASE IF NOT EXISTS ${dbName} CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`);
            await connection.query(`USE ${dbName}`);
            console.log(`  已切换到数据库: ${dbName}`);

            console.log('📝 正在准备数据库结构...');
            // 注意：表结构将在后面的CREATE TABLE语句中处理
        } catch (error) {
            console.warn('⚠️ 数据库切换警告:', error.message);
        }
        
        // 提取存储过程和触发器
        const procedures = [];
        
        // 使用正则表达式匹配 DELIMITER // ... END // DELIMITER ; 块
        // 匹配模式：DELIMITER // 后面跟任意内容，直到 END //，然后是 DELIMITER ;
        const delimiterRegex = /DELIMITER\s+\/\/\s*\n([\s\S]*?)END\s*\/\/\s*\nDELIMITER\s*;/g;
        let match;
        let matchCount = 0;
        
        while ((match = delimiterRegex.exec(schemaSQL)) !== null) {
            matchCount++;
            let procSQL = match[1].trim();
            // 移除末尾的 END //（如果存在）
            procSQL = procSQL.replace(/\s+END\s*\/\/\s*$/, '');
            // 添加 END; 结尾
            procSQL += ' END;';
            procedures.push(procSQL);
        }
        
        if (matchCount > 0) {
            console.log(`  找到 ${matchCount} 个存储过程/触发器`);
        }
        
        // 从原始SQL中移除所有DELIMITER块
        schemaSQL = schemaSQL.replace(delimiterRegex, '');
        
        // 执行普通SQL语句（表、视图等）
        const statements = schemaSQL.split(';').filter(s => s.trim().length > 0);
        
        for (const statement of statements) {
            const trimmed = statement.trim();
            if (trimmed && !trimmed.startsWith('--')) {
                try {
                    await connection.query(trimmed);
                } catch (error) {
                    // 忽略已存在的错误
                    if (!error.message.includes('already exists') && 
                        !error.message.includes('Duplicate') &&
                        !error.message.includes('Unknown database')) {
                        console.warn('⚠️ SQL执行警告:', error.message.substring(0, 100));
                    }
                }
            }
        }
        
        // 执行存储过程和触发器
        if (procedures.length > 0) {
            console.log('📝 正在创建存储过程和触发器...');
            for (let i = 0; i < procedures.length; i++) {
                const proc = procedures[i];
                if (proc.trim()) {
                    try {
                        await connection.query(proc);
                        // 提取名称用于显示
                        const nameMatch = proc.match(/(?:PROCEDURE|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)/i);
                        const name = nameMatch ? nameMatch[1] : `#${i + 1}`;
                        console.log(`  ✅ ${name} 创建成功`);
                    } catch (error) {
                        const nameMatch = proc.match(/(?:PROCEDURE|TRIGGER)\s+(?:IF\s+NOT\s+EXISTS\s+)?(\w+)/i);
                        const name = nameMatch ? nameMatch[1] : `#${i + 1}`;
                        
                        if (error.message.includes('already exists') || 
                            error.message.includes('Duplicate') ||
                            error.message.includes('already have this trigger')) {
                            console.log(`  ℹ️  ${name} 已存在，跳过`);
                        } else {
                            console.error(`  ❌ ${name} 创建失败:`, error.message);
                            // 只在详细模式下显示SQL
                            if (process.env.DEBUG) {
                                console.error('  SQL:', proc.substring(0, 200));
                            }
                        }
                    }
                }
            }
        }

        // 检查并添加缺失的inventory_id字段
        console.log('  📝 检查并添加缺失的字段...');
        try {
            const checkColumnSql = `
                SELECT COLUMN_NAME
                FROM INFORMATION_SCHEMA.COLUMNS
                WHERE TABLE_SCHEMA = '${dbName}' AND TABLE_NAME = 'dishes' AND COLUMN_NAME = 'inventory_id'
            `;
            const [columnResult] = await connection.query(checkColumnSql);

            if (!columnResult || columnResult.length === 0) {
                console.log('    添加inventory_id字段到dishes表...');
                await connection.query(`
                    ALTER TABLE dishes
                    ADD COLUMN inventory_id INT COMMENT '关联的库存项ID',
                    ADD FOREIGN KEY (inventory_id) REFERENCES inventory(inventory_id) ON DELETE SET NULL
                `);
                console.log('    ✅ inventory_id字段添加成功');
            } else {
                console.log('    ℹ️  inventory_id字段已存在');
            }
        } catch (alterError) {
            console.log(`⚠️  添加字段警告: ${alterError.message}`);
        }

        // 执行初始化数据
        console.log('📝 正在执行初始化数据脚本...');
        
        // 确保使用正确的数据库（再次确认）
        await connection.query(`USE ${dbName}`);
        console.log(`  已确认切换到数据库: ${dbName}`);
        
        // 移除 dataSQL 中的 USE 语句和注释行
        let processedDataSQL = dataSQL
            .replace(/^\s*USE\s+\w+\s*;?\s*/gmi, '')
            .replace(/^\s*--.*$/gmi, ''); // 移除单行注释

        // 如果设置了强制清空标志，则先清空指定表（仅在明确要求时）
        if (process.env.FORCE_TRUNCATE === 'true') {
            console.log('⚠️ FORCE_TRUNCATE=true，正在清空 dishes 与 inventory（以及相关 order_items）...');
            try {
                // 关闭外键检查以便安全清空
                await connection.query('SET FOREIGN_KEY_CHECKS=0');
                await connection.query('TRUNCATE TABLE order_items');
            } catch (e) {
                // 若 order_items 不存在或无法清空，继续尝试清空其它表
                console.warn('  ⚠️ 清空 order_items 失败（可能不存在）：', e.message);
            }
            try {
                await connection.query('TRUNCATE TABLE dishes');
            } catch (e) {
                console.warn('  ⚠️ 清空 dishes 失败：', e.message);
            }
            try {
                await connection.query('TRUNCATE TABLE inventory');
            } catch (e) {
                console.warn('  ⚠️ 清空 inventory 失败：', e.message);
            }
            try {
                await connection.query('SET FOREIGN_KEY_CHECKS=1');
            } catch (e) {}
            console.log('⚠️ 清空完成，请注意这会删除表中现有数据。');
        }
        
        // 按分号分割，但保留多行语句
        const dataStatements = processedDataSQL
            .split(';')
            .map(s => s.trim())
            .filter(s => s.length > 0 && !s.startsWith('--'));
        
        console.log(`  找到 ${dataStatements.length} 条SQL语句待执行`);
        
        let successCount = 0;
        let skipCount = 0;
        let errorCount = 0;
        const errors = [];
        
        // 跳过已存在表的批量插入，避免重复插入同一初始化数据
        const tableHasData = {};
        for (let i = 0; i < dataStatements.length; i++) {
            const statement = dataStatements[i];
            const trimmed = statement.trim();

            if (!trimmed || trimmed.startsWith('--')) {
                continue;
            }

            // 识别语句类型
            const statementType = trimmed.split(/\s+/)[0].toUpperCase();
            const isInsert = statementType === 'INSERT';

            try {
                if (isInsert) {
                    // 尝试提取表名：INSERT INTO tableName ...
                    const m = trimmed.match(/^INSERT\s+INTO\s+`?([a-zA-Z0-9_]+)`?/i);
                    const tableName = m ? m[1] : null;

                    if (tableName) {
                        if (tableHasData[tableName] === undefined) {
                            try {
                                const [cntRows] = await connection.query(`SELECT COUNT(*) AS cnt FROM \`${tableName}\``);
                                tableHasData[tableName] = (cntRows && cntRows[0] && cntRows[0].cnt > 0);
                            } catch (e) {
                                // 如果查询表失败（表不存在或无权限），则不跳过
                                tableHasData[tableName] = false;
                            }
                        }

                        if (tableHasData[tableName]) {
                            skipCount++;
                            console.log(`  ℹ️  [${i + 1}/${dataStatements.length}] INSERT 跳过（表 ${tableName} 已有数据）`);
                            continue; // 跳过此 INSERT
                        }
                    }
                }

                const [result] = await connection.query(trimmed);

                if (isInsert) {
                    const affectedRows = result.affectedRows || 0;
                    successCount++;
                    if (affectedRows > 0) {
                        console.log(`  ✅ [${i + 1}/${dataStatements.length}] ${statementType} 成功，影响 ${affectedRows} 行`);
                    }
                }
            } catch (error) {
                if (error.message.includes('Duplicate entry') || 
                    error.message.includes('Duplicate key') ||
                    error.message.includes('already exists')) {
                    skipCount++;
                    if (isInsert) {
                        console.log(`  ℹ️  [${i + 1}/${dataStatements.length}] ${statementType} 跳过（数据已存在）`);
                    }
                } else {
                    errorCount++;
                    errors.push({
                        index: i + 1,
                        statement: trimmed.substring(0, 100),
                        error: error.message
                    });
                    console.error(`  ❌ [${i + 1}/${dataStatements.length}] ${statementType} 失败:`, error.message.substring(0, 100));
                    if (trimmed.length < 300) {
                        console.error(`     SQL: ${trimmed}`);
                    }
                }
            }
        }
        
        // 输出统计信息
        console.log('\n📊 数据插入统计:');
        console.log(`  ✅ 成功: ${successCount} 条`);
        if (skipCount > 0) {
            console.log(`  ℹ️  跳过: ${skipCount} 条（数据已存在）`);
        }
        if (errorCount > 0) {
            console.error(`  ❌ 错误: ${errorCount} 条`);
            console.error('\n详细错误信息:');
            errors.forEach((err, idx) => {
                console.error(`  ${idx + 1}. 语句 ${err.index}: ${err.error}`);
            });
        }
        
        // 确保reservations表存在
        console.log('\n🔧 确保reservations表存在...');
        try {
            await connection.query(`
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
                ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COMMENT='预订信息表'
            `);
            console.log('  ✅ reservations表已确认存在');
        } catch (error) {
            console.warn('  ⚠️ 创建reservations表失败:', error.message);
        }

        // 验证数据是否插入成功
        console.log('\n🔍 验证数据插入结果...');
        try {
            const [employees] = await connection.query('SELECT COUNT(*) as count FROM employees');
            const [dishes] = await connection.query('SELECT COUNT(*) as count FROM dishes');
            const [tables] = await connection.query('SELECT COUNT(*) as count FROM tables');
            const [customers] = await connection.query('SELECT COUNT(*) as count FROM customers');
            const [orders] = await connection.query('SELECT COUNT(*) as count FROM orders');
            const [inventory] = await connection.query('SELECT COUNT(*) as count FROM inventory');
            const [reservations] = await connection.query('SELECT COUNT(*) as count FROM reservations');

            console.log(`  员工表: ${employees[0].count} 条记录`);
            console.log(`  菜品表: ${dishes[0].count} 条记录`);
            console.log(`  餐桌表: ${tables[0].count} 条记录`);
            console.log(`  顾客表: ${customers[0].count} 条记录`);
            console.log(`  订单表: ${orders[0].count} 条记录`);
            console.log(`  库存表: ${inventory[0].count} 条记录`);
            console.log(`  预订表: ${reservations[0].count} 条记录`);
        } catch (error) {
            console.warn('  ⚠️  验证查询失败:', error.message);
        }
        
        console.log('\n✅ 数据库初始化完成！');
        console.log('📊 数据库名称:', process.env.DB_NAME || 'canteen_db');
        console.log('\n🎉 可以开始使用系统了！运行 npm start 启动服务器。');
        // 不再自动修改已存在的物料分类，避免意外日志输出或修改
        
    } catch (error) {
        console.error('❌ 数据库初始化失败:', error.message);
        console.error('详细错误:', error);
        process.exit(1);
    } finally {
        if (connection) {
            await connection.end();
        }
    }
}

initDatabase();
