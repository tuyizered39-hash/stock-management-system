// =====================================================
// PRODUCT CONTROLLER
// Handles: Get Products, Get Single Product, Update, Delete
// =====================================================

const { query } = require('../config/db');

// =====================================================
// 1. GET ALL PRODUCTS (with filtering & search)
// =====================================================
exports.getProducts = async (req, res) => {
    try {
        const { zone, category, search, lowStock } = req.query;
        
        let sql = `
            SELECT 
                p.id,
                p.product_id,
                p.name,
                p.quantity,
                p.purchase_price,
                p.supplier_name,
                p.supplier_company,
                p.country,
                p.arrival_date,
                p.created_at,
                z.name AS zone_name,
                z.id AS zone_id,
                c.name AS category_name,
                c.id AS category_id,
                CASE 
                    WHEN p.quantity = 0 THEN 'OUT OF STOCK'
                    WHEN p.quantity < 10 THEN 'LOW STOCK'
                    ELSE 'IN STOCK'
                END AS stock_status
            FROM products p
            LEFT JOIN zones z ON p.zone_id = z.id
            LEFT JOIN categories c ON p.category_id = c.id
            WHERE 1=1
        `;
        
        const params = [];
        let paramCount = 1;
        
        // Filter by zone
        if (zone) {
            sql += ` AND z.name = $${paramCount}`;
            params.push(zone);
            paramCount++;
        }
        
        // Filter by category
        if (category) {
            sql += ` AND c.name = $${paramCount}`;
            params.push(category);
            paramCount++;
        }
        
        // Search by product name
        if (search) {
            sql += ` AND p.name ILIKE $${paramCount}`;
            params.push(`%${search}%`);
            paramCount++;
        }
        
        // Filter low stock only
        if (lowStock === 'true') {
            sql += ` AND p.quantity < 10`;
        }
        
        sql += ' ORDER BY p.created_at DESC';
        
        const result = await query(sql, params);
        
        res.json({
            success: true,
            count: result.rows.length,
            products: result.rows
        });
        
    } catch (error) {
        console.error('❌ Get products error:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch products',
            message: error.message 
        });
    }
};

// =====================================================
// 2. GET SINGLE PRODUCT BY ID
// =====================================================
exports.getProductById = async (req, res) => {
    try {
        const { id } = req.params;
        
        const result = await query(
            `SELECT 
                p.*,
                z.name AS zone_name,
                c.name AS category_name
             FROM products p
             LEFT JOIN zones z ON p.zone_id = z.id
             LEFT JOIN categories c ON p.category_id = c.id
             WHERE p.id = $1`,
            [id]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                error: 'Product not found' 
            });
        }
        
        res.json(result.rows[0]);
        
    } catch (error) {
        console.error('❌ Get product error:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch product',
            message: error.message 
        });
    }
};

// =====================================================
// 3. UPDATE PRODUCT
// =====================================================
exports.updateProduct = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, quantity, purchase_price, supplier_name, supplier_company, country } = req.body;
        
        // Check if product exists
        const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        // Build dynamic update query
        let updateQuery = 'UPDATE products SET ';
        const updates = [];
        const values = [];
        let paramCount = 1;
        
        if (name) {
            updates.push(`name = $${paramCount++}`);
            values.push(name);
        }
        if (quantity !== undefined) {
            updates.push(`quantity = $${paramCount++}`);
            values.push(quantity);
        }
        if (purchase_price !== undefined) {
            updates.push(`purchase_price = $${paramCount++}`);
            values.push(purchase_price);
        }
        if (supplier_name) {
            updates.push(`supplier_name = $${paramCount++}`);
            values.push(supplier_name);
        }
        if (supplier_company) {
            updates.push(`supplier_company = $${paramCount++}`);
            values.push(supplier_company);
        }
        if (country) {
            updates.push(`country = $${paramCount++}`);
            values.push(country);
        }
        
        if (updates.length === 0) {
            return res.status(400).json({ error: 'No fields to update' });
        }
        
        values.push(id);
        updateQuery += updates.join(', ') + ` WHERE id = $${paramCount}`;
        
        await query(updateQuery, values);
        
        // Log activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'UPDATE_PRODUCT', 'Product updated', 'product', $2)`,
            [req.admin.id, id]
        );
        
        res.json({ message: 'Product updated successfully' });
        
    } catch (error) {
        console.error('❌ Update product error:', error.message);
        res.status(500).json({ 
            error: 'Failed to update product',
            message: error.message 
        });
    }
};

// =====================================================
// 4. DELETE PRODUCT
// =====================================================
exports.deleteProduct = async (req, res) => {
    try {
        const { id } = req.params;
        
        // Check if product exists
        const existing = await query('SELECT id FROM products WHERE id = $1', [id]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ error: 'Product not found' });
        }
        
        // Delete product (imports/exports will cascade delete)
        await query('DELETE FROM products WHERE id = $1', [id]);
        
        // Log activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'DELETE_PRODUCT', 'Product deleted', 'product', $2)`,
            [req.admin.id, id]
        );
        
        res.json({ message: 'Product deleted successfully' });
        
    } catch (error) {
        console.error('❌ Delete product error:', error.message);
        res.status(500).json({ 
            error: 'Failed to delete product',
            message: error.message 
        });
    }
};