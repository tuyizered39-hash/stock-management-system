// =====================================================
// REPORT CONTROLLER
// Handles: View Reports, Submit Reports
// =====================================================

const { query } = require('../config/db');

// =====================================================
// 1. GET ALL REPORTS (SuperManager Only)
// =====================================================
exports.getAllReports = async (req, res) => {
    console.log('🔥 [DEBUG] Get all reports route hit!');
    
    try {
        // Verify super_manager role
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can view all reports.' 
            });
        }

        // Get all reports
        const result = await query(
            `SELECT r.id, r.admin_id, r.report_type, r.title, r.description, r.status, r.created_at,
                    a.fullname as reporter_name, a.email as reporter_email
             FROM reports r
             JOIN admins a ON r.admin_id = a.id
             ORDER BY r.created_at DESC`,
            []
        );

        console.log('🔥 [DEBUG] Reports retrieved:', result.rows.length);

        res.json({
            count: result.rows.length,
            reports: result.rows
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Get reports error:', error.message);
        res.status(500).json({ 
            error: 'Failed to fetch reports',
            message: error.message 
        });
    }
};

// =====================================================
// 2. SUBMIT REPORT (Any Employee)
// =====================================================
exports.submitReport = async (req, res) => {
    console.log('🔥 [DEBUG] Submit report route hit!');
    
    try {
        const { report_type, title, description } = req.body;

        // Validation
        if (!report_type || !title || !description) {
            return res.status(400).json({ 
                error: 'Missing required fields',
                message: 'Report type, title, and description are required.' 
            });
        }

        // Insert report
        const result = await query(
            `INSERT INTO reports (admin_id, report_type, title, description, status) 
             VALUES ($1, $2, $3, $4, 'pending') 
             RETURNING id, admin_id, report_type, title, description, status, created_at`,
            [req.admin.id, report_type, title, description]
        );

        const newReport = result.rows[0];

        // Log activity
        await query(
            `INSERT INTO activity_logs (admin_id, action, description, entity_type, entity_id) 
             VALUES ($1, 'SUBMIT_REPORT', 'Report submitted: ' || $2, 'report', $3)`,
            [req.admin.id, newReport.title, newReport.id]
        );

        console.log('🔥 [DEBUG] Report submitted:', newReport.id);

        res.status(201).json({
            message: 'Report submitted successfully',
            report: newReport
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Submit report error:', error.message);
        res.status(500).json({ 
            error: 'Failed to submit report',
            message: error.message 
        });
    }
};

// =====================================================
// 3. UPDATE REPORT STATUS (SuperManager Only)
// =====================================================
exports.updateReportStatus = async (req, res) => {
    console.log('🔥 [DEBUG] Update report status route hit!');
    
    try {
        // Verify super_manager role
        const requester = await query(
            'SELECT role FROM admins WHERE id = $1',
            [req.admin.id]
        );

        if (requester.rows.length === 0 || requester.rows[0].role !== 'super_manager') {
            return res.status(403).json({ 
                error: 'Forbidden',
                message: 'Only super managers can update report status.' 
            });
        }

        const { reportId } = req.params;
        const { status } = req.body;

        const validStatuses = ['pending', 'in_progress', 'resolved', 'rejected'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ 
                error: 'Invalid status',
                message: `Status must be one of: ${validStatuses.join(', ')}` 
            });
        }

        // Update report
        const result = await query(
            `UPDATE reports 
             SET status = $1, updated_at = CURRENT_TIMESTAMP 
             WHERE id = $2 
             RETURNING id, status, updated_at`,
            [status, reportId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ 
                error: 'Report not found'
            });
        }

        console.log('🔥 [DEBUG] Report status updated:', reportId);

        res.json({
            message: 'Report status updated successfully',
            report: result.rows[0]
        });

    } catch (error) {
        console.error('🔥 [DEBUG] Update report error:', error.message);
        res.status(500).json({ 
            error: 'Failed to update report',
            message: error.message 
        });
    }
};