// =====================================================
// IMPORT CONTROLLER
// Handles: Import products into warehouse
// =====================================================

const { query, pool } = require('../config/db');

exports.importProduct = async (req, res) => {
    const client = await pool.connect();
    
    try {
        const { 
            category, 
            zone, 
            name, 
            quantity, 
            purchase_price, 
            supplier_name, 
            supplier_company, 
            country,
            arrival_date
        } = req.body;
        
        // Validation
        if (!category || !zone || !name || !quantity || !purchase_price) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Category, zone, name, quantity, and purchase price are required.' 
            });
        }
        
        if (quantity <= 0) {
            return res.status(400).json({ 
                error: 'Invalid quantity',
                message: 'Quantity must be greater than 0.' 
            });
        }
        
        if (purchase_price < 0) {
            return res.status(400).json({ 
                error: 'Invalid price',
                message: 'Purchase price cannot be negative.' 
            });
        }
        
        await client.query('BEGIN');
        
        // Get zone ID
        const zoneResult = await client.query(
            'SELECT id FROM zones WHERE name = $1',
            [zone]
        );
        
        if (zoneResult.rows.length === 0) {
            throw new Error(`Zone "${zone}" not found`);
        }
        const zone_id = zoneResult.rows[0].id;
        
        // Get category ID
        const categoryResult = await client.query(
            'SELECT id FROM categories WHERE name = $1',
            [category]
        );
        
        if (categoryResult.rows.length === 0) {
            throw new Error(`Category "${category}" not found`);
        }
        const category_id = categoryResult.rows[0].id;
        
        // Generate unique product ID
        const product_id = `PRD-${Date.now()}`;
        
        // Insert new product
        const productResult = await client.query(
            `INSERT INTO products (
                product_id, 
                category_id, 
                zone_id, 
                name, 
                quantity, 
                purchase_price, 
                supplier_name, 
                supplier_company, 
                country,
                arrival_date,
                created_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING id, product_id, name, quantity`,
            [
                product_id,
                category_id,
                zone_id,
                name,
                quantity,
                purchase_price,
                supplier_name || null,
                supplier_company || null,
                country || null,
                arrival_date || new Date(),
                req.admin.id
            ]
        );
        
        const newProduct = productResult.rows[0];
        
        // Record import transaction
        await client.query(
            `INSERT INTO imports (
                product_id, 
                quantity, 
                purchase_price,
                supplier_name,
                supplier_company,
                country,
                imported_by
            ) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
            [
                newProduct.id,
                quantity,
                purchase_price,
                supplier_name || null,
                supplier_company || null,
                country || null,
                req.admin.id
            ]
        );
        
        // Log activity
        await client.query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'IMPORT_PRODUCT', 'Imported ${quantity} units of ${name}', 'product', $2)`,
            [req.admin.id, newProduct.id]
        );
        
        await client.query('COMMIT');
        
        res.status(201).json({
            message: 'Product imported successfully',
            product: {
                id: newProduct.id,
                product_id: newProduct.product_id,
                name: newProduct.name,
                quantity: newProduct.quantity,
                zone: zone,
                category: category
            }
        });
        
    } catch (error) {
        await client.query('ROLLBACK');
        console.error('❌ Import product error:', error.message);
        res.status(500).json({ 
            error: 'Failed to import product',
            message: error.message 
        });
    } finally {
        client.release();
    }
};