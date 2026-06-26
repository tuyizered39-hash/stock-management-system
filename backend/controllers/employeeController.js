// =====================================================
// EMPLOYEE CONTROLLER
// Handles: View All, Add, Remove Employees (SuperManager Only)
// =====================================================

const { query } = require('../config/db');
const bcrypt = require('bcryptjs');

// =====================================================
// 1. GET ALL EMPLOYEES (SuperManager Only)
// =====================================================
exports.getAllEmployees = async (req, res) => {
    console.log('🔥 [DEBUG] Get all employees route hit!');
    
    try {
        // Verify super_manager role
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can view all employees.' 
            });
        }

        // Get all employees except super_manager
        const result = await query(
            `SELECT id, fullname, username, email, phone, role, created_at, created_by 
             FROM admins 
             WHERE role != 'super_manager'
             ORDER BY created_at DESC`,
            []
        );

        console.log('🔥 [DEBUG] Employees retrieved:', result.rows.length);

        res.json({
            count: result.rows.length,
            employees: result.rows
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Get employees error:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch employees',
            message: error.message 
        });
    }
};

// =====================================================
// 2. ADD NEW EMPLOYEE (SuperManager Only)
// =====================================================
exports.addEmployee = async (req, res) => {
    console.log('🔥 [DEBUG] Add employee route hit!');
    
    try {
        // Verify super_manager role
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can add employees.' 
            });
        }

        const { fullname, username, phone, email, password, role } = req.body;

        // Validation
        if (!fullname || !username || !email || !password) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Full name, username, email, and password are required.' 
            });
        }

        if (password.length < 6) {
            return res.status(400).json({ 
                error: 'Weak password',
                message: 'Password must be at least 6 characters long.' 
            });
        }

        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ 
                error: 'Invalid email format' 
            });
        }

        const validRoles = ['admin', 'manager', 'staff'];
        const assignedRole = role || 'staff';
        if (!validRoles.includes(assignedRole)) {
            return res.status(400).json({ 
                error: 'Invalid role',
                message: `Role must be one of: ${validRoles.join(', ')}` 
            });
        }

        // Check if email exists
        const existingEmail = await query(
            'SELECT id FROM admins WHERE email = $1',
            [email]
        );
        
        if (existingEmail.rows.length > 0) {
            return res.status(409).json({ 
                error: 'Email already registered'
            });
        }

        // Check if username exists
        const existingUsername = await query(
            'SELECT id FROM admins WHERE username = $1',
            [username]
        );
        
        if (existingUsername.rows.length > 0) {
            return res.status(409).json({ 
                error: 'Username already taken'
            });
        }

        // Hash password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Insert employee
        const result = await query(
            `INSERT INTO admins (fullname, username, phone, email, password, role, created_by) 
             VALUES ($1, $2, $3, $4, $5, $6, $7) 
             RETURNING id, fullname, username, email, phone, role, created_at`,
            [fullname, username, phone || null, email, hashedPassword, assignedRole, req.admin.id]
        );

        const newEmployee = result.rows[0];

        // Log activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'ADD_EMPLOYEE', 'New employee added: ' || $2, 'admin', $3)`,
            [req.admin.id, newEmployee.fullname, newEmployee.id]
        );

        console.log('🔥 [DEBUG] Employee added:', newEmployee.id);

        res.status(201).json({
            message: 'Employee added successfully',
            employee: newEmployee
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Add employee error:', error.message);
        res.status(500).json({ 
            error: 'Failed to add employee',
            message: error.message 
        });
    }
};

// =====================================================
// 3. REMOVE EMPLOYEE (SuperManager Only)
// =====================================================
exports.removeEmployee = async (req, res) => {
    console.log('🔥 [DEBUG] Remove employee route hit!');
    
    try {
        // Verify super_manager role
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can remove employees.' 
            });
        }

        const { employeeId } = req.params;

        // Check if employee exists
        const employee = await query(
            'SELECT id, fullname, role FROM admins WHERE id = $1',
            [employeeId]
        );

        if (employee.rows.length === 0) {
            return res.status(404).json({ 
                error: 'Employee not found'
            });
        }

        // Prevent deleting super_manager
        if (employee.rows[0].role === 'super_manager') {
            return res.status(403).json({ 
                error: 'Cannot delete super manager'
            });
        }

        // Delete employee
        await query(
            'DELETE FROM admins WHERE id = $1',
            [employeeId]
        );

        // Log activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'REMOVE_EMPLOYEE', 'Employee removed: ' || $2, 'admin', $3)`,
            [req.admin.id, employee.rows[0].fullname, employeeId]
        );

        console.log('🔥 [DEBUG] Employee removed:', employeeId);

        res.json({
            message: 'Employee removed successfully',
            employee: employee.rows[0]
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Remove employee error:', error.message);
        res.status(500).json({ 
            error: 'Failed to remove employee',
            message: error.message 
        });
    }
};