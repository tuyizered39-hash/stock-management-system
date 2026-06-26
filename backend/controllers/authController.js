// =====================================================
// AUTHENTICATION CONTROLLER (SUPER MANAGER SECURITY)
// Handles: Register (Admin-Only), Login, Profile, Logout
// =====================================================

const { query } = require('../config/db');
const bcrypt = require('bcryptjs');
const generateToken = require('../utils/generateToken');

console.log('🔥 [DEBUG] authController.js loaded!');

// =====================================================
// 1. REGISTER NEW ADMIN (ADMIN-ONLY - Requires super_manager role)
// =====================================================
exports.register = async (req, res) => {
    console.log('🔥 [DEBUG] 1. Register route hit!');
    
    try {
        // Check if the requester is authenticated
        if (!req.admin) {
            console.log('🔥 [DEBUG] Unauthorized: No admin in request');
            return res.status(401).json({ 
                error: 'Unauthorized',
                message: 'You must be logged in to register new admins.' 
            });
        }

        // Check if the requester is a super_manager
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            console.log('🔥 [DEBUG] Forbidden: Not a super_manager');
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can register new admins.' 
            });
        }

        console.log('🔥 [DEBUG] ✅ Super manager verified!');

        const { fullname, username, phone, email, password, role } = req.body;
        console.log('🔥 [DEBUG] 2. Data extracted:', { fullname, username, email, role });

        // Validation: Check all required fields
        if (!fullname || !username || !email || !password) {
            console.log('🔥 [DEBUG] Validation failed: Missing fields');
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Full name, username, email, and password are required.' 
            });
        }

        // Validation: Password strength
        if (password.length < 6) {
            console.log('🔥 [DEBUG] Validation failed: Weak password');
            return res.status(400).json({ 
                error: 'Weak password',
                message: 'Password must be at least 6 characters long.' 
            });
        }

        // Validation: Email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            console.log('🔥 [DEBUG] Validation failed: Invalid email');
            return res.status(400).json({ 
                error: 'Invalid email format' 
            });
        }

        // Validation: Role must be valid
        const validRoles = ['admin', 'manager', 'staff'];
        const assignedRole = role || 'admin';
        if (!validRoles.includes(assignedRole)) {
            console.log('🔥 [DEBUG] Validation failed: Invalid role');
            return res.status(400).json({ 
                error: 'Invalid role',
                message: `Role must be one of: ${validRoles.join(', ')}` 
            });
        }

        console.log('🔥 [DEBUG] 3. About to check if email exists in DB...');
        
        // Check if email already exists
        const existingEmail = await query(
            'SELECT id FROM admins WHERE email = $1',
            [email]
        );
        
        console.log('🔥 [DEBUG] 4. Email check complete! Rows found:', existingEmail.rows.length);

        if (existingEmail.rows.length > 0) {
            console.log('🔥 [DEBUG] Email already exists, returning 409');
            return res.status(409).json({ 
                error: 'Email already registered',
                message: 'An account with this email already exists.' 
            });
        }

        console.log('🔥 [DEBUG] 5. Checking username...');
        
        // Check if username already exists
        const existingUsername = await query(
            'SELECT id FROM admins WHERE username = $1',
            [username]
        );
        
        console.log('🔥 [DEBUG] 6. Username check complete!');
        
        if (existingUsername.rows.length > 0) {
            console.log('🔥 [DEBUG] Username already exists, returning 409');
            return res.status(409).json({ 
                error: 'Username already taken',
                message: 'This username is already in use.' 
            });
        }

        console.log('🔥 [DEBUG] 7. Hashing password with bcryptjs...');
        
        // Hash password with bcryptjs (10 salt rounds)
        const salt = await bcrypt.genSalt(10);
        console.log('🔥 [DEBUG] 7a. Salt generated');
        
        const hashedPassword = await bcrypt.hash(password, salt);
        console.log('🔥 [DEBUG] 7b. Password hashed!');

        console.log('🔥 [DEBUG] 8. Inserting admin into database...');
        
        // Insert new admin into database with role and created_by
        const result = await query(
            `INSERT INTO admins (fullname, username, phone, email, password, role, created_by) 
             VALUES ($1, $2, $3, $4, $5, $6, $7) 
             RETURNING id, fullname, username, email, phone, role, created_at`,
            [fullname, username, phone || null, email, hashedPassword, assignedRole, req.admin.id]
        );

        console.log('🔥 [DEBUG] 9. Admin inserted!');

        const newAdmin = result.rows[0];

        console.log('🔥 [DEBUG] 10. Logging activity...');
        
        // Log registration activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'REGISTER_ADMIN', 'New admin account created by super manager', 'admin', $2)`,
            [req.admin.id, newAdmin.id]
        );
        
        console.log('🔥 [DEBUG] 11. Activity logged!');

        console.log('🔥 [DEBUG] 12. Sending response!');
        
        res.status(201).json({
            message: 'Admin registered successfully',
            admin: {
                id: newAdmin.id,
                fullname: newAdmin.fullname,
                username: newAdmin.username,
                email: newAdmin.email,
                phone: newAdmin.phone,
                role: newAdmin.role
            }
        });
        
        console.log('🔥 [DEBUG] 13. Response sent successfully!');

    } catch (error) {
        console.error('🔥 [DEBUG] CATCH BLOCK ERROR:', error.message);
        console.error('🔥 [DEBUG] Error stack:', error.stack);
        res.status(500).json({ 
            error: 'Registration failed',
            message: error.message 
        });
    }
};

// =====================================================
// 2. LOGIN ADMIN
// =====================================================
exports.login = async (req, res) => {
    console.log('🔥 [DEBUG] Login route hit!');
    
    try {
        const { emailOrUsername, password } = req.body;
        console.log('🔥 [DEBUG] Login data:', { emailOrUsername });

        // Validation
        if (!emailOrUsername || !password) {
            return res.status(400).json({ 
                error: 'Missing credentials',
                message: 'Email/Username and password are required.' 
            });
        }

        console.log('🔥 [DEBUG] Querying database for admin...');
        
        // Find admin by email OR username (include role)
        const result = await query(
            `SELECT id, fullname, username, phone, email, password, role 
             FROM admins 
             WHERE email = $1 OR username = $1`,
            [emailOrUsername]
        );

        console.log('🔥 [DEBUG] Admin query complete, rows:', result.rows.length);

        if (result.rows.length === 0) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'The email/username or password is incorrect.' 
            });
        }

        const admin = result.rows[0];

        console.log('🔥 [DEBUG] Comparing password with bcryptjs...');
        
        // Compare provided password with hashed password
        const isPasswordValid = await bcrypt.compare(password, admin.password);
        
        console.log('🔥 [DEBUG] Password comparison result:', isPasswordValid);
        
        if (!isPasswordValid) {
            return res.status(401).json({ 
                error: 'Invalid credentials',
                message: 'The email/username or password is incorrect.' 
            });
        }

        console.log('🔥 [DEBUG] Generating token...');
        
        // Generate JWT token (include role in token)
        const token = generateToken(admin.id, admin.username, admin.role);

        console.log('🔥 [DEBUG] Logging activity...');
        
        // Log login activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'LOGIN', 'Admin logged in', 'admin', $1)`,
            [admin.id]
        );

        console.log('🔥 [DEBUG] Sending login response...');
        
        res.json({
            message: 'Login successful',
            token,
            admin: {
                id: admin.id,
                fullname: admin.fullname,
                username: admin.username,
                email: admin.email,
                phone: admin.phone,
                role: admin.role
            }
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Login CATCH BLOCK ERROR:', error.message);
        res.status(500).json({ 
            error: 'Login failed',
            message: error.message 
        });
    }
};

// =====================================================
// 3. GET PROFILE (Protected Route)
// =====================================================
exports.getProfile = async (req, res) => {
    console.log('🔥 [DEBUG] Get profile route hit!');
    
    try {
        const result = await query(
            `SELECT id, fullname, username, phone, email, role, created_at 
             FROM admins 
             WHERE id = $1`,
            [req.admin.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                error: 'Admin not found' 
            });
        }

        res.json(result.rows[0]);

    } catch (error) {
        console.error('🔥 [DEBUG] Get profile CATCH BLOCK ERROR:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch profile',
            message: error.message 
        });
    }
};

// =====================================================
// 4. UPDATE PROFILE (Protected Route)
// =====================================================
exports.updateProfile = async (req, res) => {
    console.log('🔥 [DEBUG] Update profile route hit!');
    
    try {
        const { fullname, username, phone, email, password } = req.body;
        const adminId = req.admin.id;

        // Validation: At least one field must be provided
        if (!fullname && !username && !phone && !email && !password) {
            return res.status(400).json({ 
                error: 'No updates provided',
                message: 'Please provide at least one field to update.' 
            });
        }

        // Check if new email is already taken (by another admin)
        if (email) {
            const existingEmail = await query(
                'SELECT id FROM admins WHERE email = $1 AND id != $2',
                [email, adminId]
            );
            if (existingEmail.rows.length > 0) {
                return res.status(409).json({ 
                    error: 'Email already in use',
                    message: 'Another admin is using this email.' 
                });
            }
        }

        // Check if new username is already taken (by another admin)
        if (username) {
            const existingUsername = await query(
                'SELECT id FROM admins WHERE username = $1 AND id != $2',
                [username, adminId]
            );
            if (existingUsername.rows.length > 0) {
                return res.status(409).json({ 
                    error: 'Username already taken',
                    message: 'Another admin is using this username.' 
                });
            }
        }

        // Build dynamic update query
        let updateQuery = 'UPDATE admins SET ';
        const updates = [];
        const values = [];
        let paramCount = 1;

        if (fullname) {
            updates.push(`fullname = $${paramCount++}`);
            values.push(fullname);
        }
        if (username) {
            updates.push(`username = $${paramCount++}`);
            values.push(username);
        }
        if (phone !== undefined) {
            updates.push(`phone = $${paramCount++}`);
            values.push(phone);
        }
        if (email) {
            updates.push(`email = $${paramCount++}`);
            values.push(email);
        }
        if (password) {
            if (password.length < 6) {
                return res.status(400).json({ 
                    error: 'Weak password',
                    message: 'Password must be at least 6 characters long.' 
                });
            }
            const salt = await bcrypt.genSalt(10);
            const hashedPassword = await bcrypt.hash(password, salt);
            updates.push(`password = $${paramCount++}`);
            values.push(hashedPassword);
        }

        // Add admin ID as the last parameter
        values.push(adminId);
        updateQuery += updates.join(', ') + ` WHERE id = $${paramCount}`;

        // Execute update
        await query(updateQuery, values);

        // Log update activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'UPDATE_PROFILE', 'Admin updated profile', 'admin', $1)`,
            [adminId]
        );

        // Fetch updated profile
        const result = await query(
            `SELECT id, fullname, username, phone, email, role 
             FROM admins 
             WHERE id = $1`,
            [adminId]
        );

        res.json({
            message: 'Profile updated successfully',
            admin: result.rows[0]
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Update profile CATCH BLOCK ERROR:', error.message);
        res.status(500).json({ 
            error: 'Failed to update profile',
            message: error.message 
        });
    }
};

// =====================================================
// 5. LOGOUT (Client-side token removal)
// =====================================================
exports.logout = async (req, res) => {
    console.log('🔥 [DEBUG] Logout route hit!');
    
    try {
        // Log logout activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'LOGOUT', 'Admin logged out', 'admin', $1)`,
            [req.admin.id]
        );

        res.json({ 
            message: 'Logout successful',
            instruction: 'Remove token from client storage'
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Logout CATCH BLOCK ERROR:', error.message);
        res.status(500).json({ 
            error: 'Logout failed',
            message: error.message 
        });
    }
};