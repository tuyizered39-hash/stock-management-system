// =====================================================
// EXPORT CONTROLLER
// Handles: Export products from warehouse
// =====================================================

const { query, pool } = require('../config/db');

exports.exportProduct = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { 
            product_id, 
            quantity, 
            selling_price, 
            destination, 
            customer_name 
        } = req.body;
        
        // Validation
        if (!product_id || !quantity || !selling_price) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Product ID, quantity, and selling price are required.' 
            });
        }
        
        if (quantity <= 0) {
            return res.status(400).json({ 
                error: 'Invalid quantity',
                message: 'Quantity must be greater than 0.' 
            });
        }
        
        if (selling_price < 0) {
            return res.status(400).json({ 
                error: 'Invalid price',
                message: 'Selling price cannot be negative.' 
            });
        }
        
        await client.query('BEGIN');
        
        // Check current stock
        const stockResult = await client.query(
            'SELECT id, name, quantity FROM products WHERE id = $1',
            [product_id]
        );
        
        if (stockResult.rows.length === 0) {
            throw new Error('Product not found');
        }
        
        const product = stockResult.rows[0];
        
        // CRITICAL: Prevent overselling
        if (product.quantity < quantity) {
            throw new Error(
                `Insufficient stock! Available: ${product.quantity}, Requested: ${quantity}`
            );
        }
        
        // Update product quantity (decrease stock)
        await client.query(
            'UPDATE products SET quantity = quantity - $1 WHERE id = $2',
            [quantity, product_id]
        );
        
        // Record export transaction
        await client.query(
            `INSERT INTO exports (
                product_id, 
                quantity, 
                selling_price, 
                destination, 
                customer_name,
                exported_by
            ) VALUES ($1, $2, $3, $4, $5, $6)`,
            [
                product_id,
                quantity,
                selling_price,
                destination || null,
                customer_name || null,
                req.admin.id
            ]
        );
        
        // Get updated stock
        const updatedStock = await client.query(
            'SELECT quantity FROM products WHERE id = $1',
            [product_id]
        );
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'EXPORT_PRODUCT', 'Exported ${quantity} units of ${product.name}', 'product', $2)`,
            [req.admin.id, product_id]
        );
        
        await client.query('COMMIT');
        
        res.json({
            message: 'Product exported successfully',
            export: {
                product_name: product.name,
                quantity_exported: quantity,
                remaining_stock: updatedStock.rows[0].quantity,
                selling_price: selling_price,
                customer: customer_name,
                destination: destination
            }
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Export product error:', error.message);
        
        // Special handling for insufficient stock
        if (error.message.includes('Insufficient stock')) {
            return res.status(400).json({ 
                error: 'Insufficient stock',
                message: error.message 
            });
        }
        
        res.status(500).json({ 
            error: 'Failed to export product',
            message: error.message 
        });
    } finally {
        client.release();
    }
};