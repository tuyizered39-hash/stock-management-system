// =====================================================
// SUPERMANAGER DASHBOARD JAVASCRIPT
// =====================================================

const API_URL = '/api';

const token = localStorage.getItem('token');
const adminData = JSON.parse(localStorage.getItem('admin'));

// Check if logged in and is super_manager
if (!token) {
    alert('Please login first!');
    window.location.href = 'index.html';
}

// Verify super_manager role
fetch(`${API_URL}/auth/profile`, {
    headers: { 'Authorization': `Bearer ${token}` }
})
.then(res => res.json())
.then(data => {
    if (data.role !== 'super_manager') {
        alert('Access Denied! This dashboard is for SuperManagers only.');
        window.location.href = 'dashboard.html';
    }
})
.catch(err => {
    console.error('Error verifying role:', err);
});

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    if (adminData) {
        document.getElementById('userAvatar').innerText = adminData.fullname.charAt(0).toUpperCase();
        document.getElementById('userName').innerText = adminData.fullname;
        document.getElementById('headerUserName').innerText = adminData.fullname;
    }
    
    // Mobile menu toggle
    document.getElementById('mobileMenuToggle').addEventListener('click', toggleMobileMenu);
    
    loadView('dashboard');
    loadReportCount();
});

// =====================================================
// MOBILE MENU
// =====================================================
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('show');
    
    // Create overlay if not exists
    let overlay = document.querySelector('.sidebar-overlay');
    if (!overlay) {
        overlay = document.createElement('div');
        overlay.className = 'sidebar-overlay';
        document.body.appendChild(overlay);
        overlay.addEventListener('click', toggleMobileMenu);
    }
    
    overlay.classList.toggle('show');
}

// =====================================================
// LINEAR LOADER CONTROLS
// =====================================================
function startLinearLoading() {
    const loader = document.getElementById('linearLoader');
    const profile = document.getElementById('profileSection');
    if (loader) loader.classList.add('active');
    if (profile) profile.classList.add('loading');
}

function stopLinearLoading() {
    const loader = document.getElementById('linearLoader');
    const profile = document.getElementById('profileSection');
    if (loader) loader.classList.remove('active');
    if (profile) profile.classList.remove('loading');
}

// =====================================================
// TOAST NOTIFICATION SYSTEM
// =====================================================
function showToast(message, type = 'info') {
    // Remove existing toast
    const existingToast = document.querySelector('.custom-toast');
    if (existingToast) existingToast.remove();
    
    // Create toast
    const toast = document.createElement('div');
    toast.className = `custom-toast toast-${type}`;
    
    let icon = 'info-circle';
    let bgColor = '#17a2b8';
    if (type === 'success') { icon = 'check-circle'; bgColor = '#28a745'; }
    if (type === 'error') { icon = 'exclamation-circle'; bgColor = '#dc3545'; }
    
    toast.innerHTML = `
        <i class="fas fa-${icon} me-2"></i>
        ${message}
    `;
    
    // Add styles
    toast.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 25px;
        border-radius: 8px;
        color: white;
        font-weight: 500;
        z-index: 9999;
        box-shadow: 0 4px 12px rgba(0,0,0,0.15);
        animation: slideInRight 0.3s ease-out;
        background: ${bgColor};
        font-family: 'Poppins', sans-serif;
    `;
    
    document.body.appendChild(toast);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// Add toast animations to CSS
const toastStyles = document.createElement('style');
toastStyles.textContent = `
    @keyframes slideInRight {
        from { transform: translateX(400px); opacity: 0; }
        to { transform: translateX(0); opacity: 1; }
    }
    @keyframes slideOutRight {
        from { transform: translateX(0); opacity: 1; }
        to { transform: translateX(400px); opacity: 0; }
    }
`;
document.head.appendChild(toastStyles);

// =====================================================
// API HELPER (Enhanced with Linear Loader)
// =====================================================
async function fetchAPI(endpoint, method = 'GET', body = null) {
    // ✅ Start the linear loading animation
    startLinearLoading();

    const headers = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
    
    try {
        const res = await fetch(`${API_URL}${endpoint}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : null
        });
        
        if (!res.ok) {
            const errorData = await res.json().catch(() => ({ error: 'Unknown error' }));
            throw new Error(errorData.error || errorData.message || `HTTP ${res.status}`);
        }
        
        const contentType = res.headers.get('content-type');
        if (!contentType || !contentType.includes('application/json')) {
            throw new Error('Server returned invalid response');
        }
        
        return await res.json();
    } finally {
        // ✅ Stop the animation when the request finishes
        stopLinearLoading();
    }
}

// =====================================================
// NAVIGATION
// =====================================================
async function loadView(view) {
    document.querySelectorAll('.nav-item-custom').forEach(el => el.classList.remove('active'));
    event?.target?.closest('.nav-item-custom')?.classList.add('active');
    
    const content = document.getElementById('contentArea');
    startLinearLoading();
    
    try {
        if (view === 'dashboard') {
            await loadDashboard(content);
        } else if (view === 'admins') {
            await loadAdmins(content);
        } else if (view === 'reports') {
            await loadReports(content);
        } else if (view === 'import') {
            loadImportForm(content);
        } else if (view === 'export') {
            await loadExportForm(content);
        }
        
        stopLinearLoading();
        
        // Close mobile menu if open
        if (window.innerWidth < 992) {
            const sidebar = document.getElementById('sidebar');
            if (sidebar.classList.contains('show')) {
                toggleMobileMenu();
            }
        }
    } catch (err) {
        console.error('Navigation error:', err);
        stopLinearLoading();
        showToast('❌ Error: ' + err.message, 'error');
    }
}

async function loadZone(zoneName) {
    document.querySelectorAll('.nav-item-custom').forEach(el => el.classList.remove('active'));
    event?.target?.closest('.nav-item-custom')?.classList.add('active');
    
    const content = document.getElementById('contentArea');
    startLinearLoading();
    
    try {
        const data = await fetchAPI(`/products?zone=${zoneName}`);
        
        content.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h3 class="mb-0">
                    <i class="fas fa-warehouse text-gold me-2"></i>
                    ${zoneName} Zone Inventory
                </h3>
                <span class="badge bg-gold">${data.count} Products</span>
            </div>
            
            <div class="table-responsive">
                <table class="table table-hover">
                    <thead>
                        <tr>
                            <th>Product ID</th>
                            <th>Name</th>
                            <th>Quantity</th>
                            <th>Status</th>
                            <th>Price</th>
                            <th>Supplier</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${data.products.map(p => `
                            <tr>
                                <td><code>${p.product_id || p.id.substring(0, 8)}</code></td>
                                <td class="fw-semibold">${p.name}</td>
                                <td><span class="fw-bold">${p.quantity}</span></td>
                                <td>
                                    ${p.quantity == 0 
                                        ? '<span class="badge-stock badge-out-of-stock">OUT OF STOCK</span>' 
                                        : p.quantity < 10 
                                            ? '<span class="badge-stock badge-low-stock">LOW STOCK</span>' 
                                            : '<span class="badge-stock badge-in-stock">IN STOCK</span>'}
                                </td>
                                <td class="fw-semibold text-gold">$${p.purchase_price}</td>
                                <td class="text-muted">${p.supplier_name || '-'}</td>
                            </tr>
                        `).join('')}
                    </tbody>
                </table>
            </div>
        `;
        
        stopLinearLoading();
    } catch (err) {
        content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
        stopLinearLoading();
        showToast('❌ Error: ' + err.message, 'error');
    }
}

// =====================================================
// DASHBOARD (Enhanced with System Roles & Permissions)
// =====================================================
async function loadDashboard(content) {
    try {
        const [productsData, adminsData, reportsData] = await Promise.all([
            fetchAPI('/products'),
            fetchAPI('/employees'), 
            fetchAPI('/reports')
        ]);
        
        const totalProducts = productsData.products.reduce((sum, p) => sum + p.quantity, 0);
        const lowStock = productsData.products.filter(p => p.quantity > 0 && p.quantity < 10).length;
        const pendingReports = reportsData.reports.filter(r => r.status === 'pending').length;
        
        content.innerHTML = `
            <h3 class="mb-4">
                <i class="fas fa-chart-line text-gold me-2"></i>
                SuperManager Overview
            </h3>
            
            <!-- Stats Cards -->
            <div class="row g-4 mb-4">
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-boxes"></i>
                        </div>
                        <h6>Total Inventory</h6>
                        <h3 class="fw-bold">${totalProducts}</h3>
                    </div>
                </div>
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-user-shield"></i>
                        </div>
                        <h6>Total Admins</h6>
                        <h3 class="fw-bold">${adminsData.count}</h3>
                    </div>
                </div>
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-exclamation-triangle"></i>
                        </div>
                        <h6>Low Stock</h6>
                        <h3 class="fw-bold text-danger">${lowStock}</h3>
                    </div>
                </div>
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-inbox"></i>
                        </div>
                        <h6>Pending Reports</h6>
                        <h3 class="fw-bold text-warning">${pendingReports}</h3>
                    </div>
                </div>
            </div>

            <!-- ✅ NEW: System Roles & Functionalities Section -->
            <div class="row g-4 mb-4">
                <div class="col-12">
                    <div class="card border-0 shadow-sm">
                        <div class="card-body p-4">
                            <h5 class="card-title mb-4">
                                <i class="fas fa-user-shield text-gold me-2"></i>
                                System Roles & Permissions
                            </h5>
                            
                            <!-- Role Hierarchy -->
                            <div class="role-hierarchy mb-4">
                                <div class="row g-3">
                                    <!-- SuperManager Role -->
                                    <div class="col-md-3 col-sm-6">
                                        <div class="role-card role-super-manager">
                                            <div class="role-icon">
                                                <i class="fas fa-crown"></i>
                                            </div>
                                            <h6 class="role-title">SuperManager</h6>
                                            <small class="text-muted d-block mb-2">Highest Authority</small>
                                            <ul class="role-permissions">
                                                <li><i class="fas fa-check text-success me-1"></i> All admin privileges</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Manage all users</li>
                                                <li><i class="fas fa-check text-success me-1"></i> View all reports</li>
                                                <li><i class="fas fa-check text-success me-1"></i> System configuration</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Delete any account</li>
                                            </ul>
                                        </div>
                                    </div>
                                    
                                    <!-- Admin Role -->
                                    <div class="col-md-3 col-sm-6">
                                        <div class="role-card role-admin">
                                            <div class="role-icon">
                                                <i class="fas fa-user-tie"></i>
                                            </div>
                                            <h6 class="role-title">Admin</h6>
                                            <small class="text-muted d-block mb-2">Full Access</small>
                                            <ul class="role-permissions">
                                                <li><i class="fas fa-check text-success me-1"></i> Import/Export products</li>
                                                <li><i class="fas fa-check text-success me-1"></i> View all zones</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Submit reports</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Edit own profile</li>
                                                <li><i class="fas fa-times text-danger me-1"></i> Manage users</li>
                                            </ul>
                                        </div>
                                    </div>
                                    
                                    <!-- Manager Role -->
                                    <div class="col-md-3 col-sm-6">
                                        <div class="role-card role-manager">
                                            <div class="role-icon">
                                                <i class="fas fa-user-cog"></i>
                                            </div>
                                            <h6 class="role-title">Manager</h6>
                                            <small class="text-muted d-block mb-2">Limited Access</small>
                                            <ul class="role-permissions">
                                                <li><i class="fas fa-check text-success me-1"></i> Import/Export products</li>
                                                <li><i class="fas fa-check text-success me-1"></i> View assigned zones</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Submit reports</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Edit own profile</li>
                                                <li><i class="fas fa-times text-danger me-1"></i> Delete products</li>
                                            </ul>
                                        </div>
                                    </div>
                                    
                                    <!-- Staff Role -->
                                    <div class="col-md-3 col-sm-6">
                                        <div class="role-card role-staff">
                                            <div class="role-icon">
                                                <i class="fas fa-user"></i>
                                            </div>
                                            <h6 class="role-title">Staff</h6>
                                            <small class="text-muted d-block mb-2">View Only</small>
                                            <ul class="role-permissions">
                                                <li><i class="fas fa-check text-success me-1"></i> View inventory</li>
                                                <li><i class="fas fa-check text-success me-1"></i> View zones</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Submit reports</li>
                                                <li><i class="fas fa-check text-success me-1"></i> Edit own profile</li>
                                                <li><i class="fas fa-times text-danger me-1"></i> Modify data</li>
                                            </ul>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Permission Matrix -->
                            <div class="permission-matrix">
                                <h6 class="mb-3">
                                    <i class="fas fa-table text-gold me-2"></i>
                                    Permission Matrix
                                </h6>
                                <div class="table-responsive">
                                    <table class="table table-bordered table-hover">
                                        <thead class="table-light">
                                            <tr>
                                                <th>Functionality</th>
                                                <th class="text-center">SuperManager</th>
                                                <th class="text-center">Admin</th>
                                                <th class="text-center">Manager</th>
                                                <th class="text-center">Staff</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            <tr>
                                                <td><i class="fas fa-users me-2 text-muted"></i>Manage Users</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-file-import me-2 text-muted"></i>Import Products</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-file-export me-2 text-muted"></i>Export Products</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-warehouse me-2 text-muted"></i>View All Zones</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-inbox me-2 text-muted"></i>View Reports</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-paper-plane me-2 text-muted"></i>Submit Reports</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-user-edit me-2 text-muted"></i>Edit Profile</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            </tr>
                                            <tr>
                                                <td><i class="fas fa-trash me-2 text-muted"></i>Delete Records</td>
                                                <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                                <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            </tr>
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            
            <!-- Quick Actions & Inventory Value -->
            <div class="row g-4">
                <div class="col-md-6">
                    <div class="card border-0 shadow-sm">
                        <div class="card-body p-4">
                            <h5 class="card-title mb-3">
                                <i class="fas fa-lightbulb text-gold me-2"></i>
                                Quick Actions
                            </h5>
                            <div class="row g-2">
                                <div class="col-6">
                                    <button class="btn btn-outline-gold w-100" onclick="openAddAdminModal()">
                                        <i class="fas fa-user-plus me-2"></i>
                                        Add Admin
                                    </button>
                                </div>
                                <div class="col-6">
                                    <button class="btn btn-outline-gold w-100" onclick="loadView('reports')">
                                        <i class="fas fa-inbox me-2"></i>
                                        View Reports
                                    </button>
                                </div>
                                <div class="col-6">
                                    <button class="btn btn-outline-gold w-100" onclick="loadView('import')">
                                        <i class="fas fa-file-import me-2"></i>
                                        Import Products
                                    </button>
                                </div>
                                <div class="col-6">
                                    <button class="btn btn-outline-gold w-100" onclick="loadView('export')">
                                        <i class="fas fa-file-export me-2"></i>
                                        Export Products
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div class="col-md-6">
                    <div class="card border-0 shadow-sm">
                        <div class="card-body p-4">
                            <h5 class="card-title mb-3">
                                <i class="fas fa-dollar-sign text-gold me-2"></i>
                                Inventory Value
                            </h5>
                            <h2 class="text-gold fw-bold">
                                $${productsData.products.reduce((sum, p) => sum + (p.quantity * p.purchase_price), 0).toLocaleString('en-US', {minimumFractionDigits: 2})}
                            </h2>
                            <p class="text-muted mt-3 mb-0">
                                <i class="fas fa-info-circle me-1"></i>
                                Total value of all products in the warehouse
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        stopLinearLoading();
    } catch (err) {
        content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
        stopLinearLoading();
        showToast('❌ Error: ' + err.message, 'error');
    }
}

// =====================================================
// ADMINS (Renamed from Employees)
// =====================================================
async function loadAdmins(content) {
    try {
        const data = await fetchAPI('/employees');
        
        if (data.employees.length === 0) {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-users"></i>
                    <h4>No Admins Yet</h4>
                    <p>Start by adding your first admin user</p>
                    <button class="btn btn-gold" onclick="openAddAdminModal()">
                        <i class="fas fa-user-plus me-2"></i>
                        Add Admin
                    </button>
                </div>
            `;
            return;
        }
        
        content.innerHTML = `
            <div class="d-flex justify-content-between align-items-center mb-4">
                <h3 class="mb-0">
                    <i class="fas fa-users text-gold me-2"></i>
                    All System Admins
                </h3>
                <button class="btn btn-gold" onclick="openAddAdminModal()">
                    <i class="fas fa-user-plus me-2"></i>
                    Add Admin
                </button>
            </div>
            
            <div class="row g-3">
                ${data.employees.map(emp => `
                    <div class="col-md-6 col-lg-4">
                        <div class="employee-card" data-admin-id="${emp.id}">
                            <div class="d-flex align-items-center mb-3">
                                <div class="employee-avatar me-3">
                                    ${emp.fullname.charAt(0).toUpperCase()}
                                </div>
                                <div>
                                    <h6 class="mb-0 fw-semibold">${emp.fullname}</h6>
                                    <small class="text-muted">@${emp.username}</small>
                                </div>
                            </div>
                            <div class="mb-2">
                                <i class="fas fa-envelope text-muted me-2"></i>
                                <small>${emp.email}</small>
                            </div>
                            <div class="mb-2">
                                <i class="fas fa-phone text-muted me-2"></i>
                                <small>${emp.phone || 'Not provided'}</small>
                            </div>
                            <div class="mb-3">
                                <span class="badge-role badge-${emp.role}">${emp.role.toUpperCase()}</span>
                            </div>
                            <div class="d-flex gap-2">
                                <button class="btn btn-view btn-action flex-fill" onclick="viewAdminDetails('${emp.id}')">
                                    <i class="fas fa-eye me-1"></i> View
                                </button>
                                <button class="btn btn-remove btn-action flex-fill" onclick="removeAdmin('${emp.id}', '${emp.fullname.replace(/'/g, "\\'")}')">
                                    <i class="fas fa-trash me-1"></i> Remove
                                </button>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) {
        content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
        showToast('❌ Error: ' + err.message, 'error');
    }
}

function openAddAdminModal() {
    document.getElementById('addAdminForm').reset();
    const modal = new bootstrap.Modal(document.getElementById('addAdminModal'));
    modal.show();
}

// =====================================================
// ADD ADMIN FORM (Enhanced with Loading States)
// =====================================================
document.getElementById('addAdminForm').onsubmit = async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('addAdminBtn');
    const loadingOverlay = document.getElementById('addAdminLoading');
    
    // ✅ Show loading states
    submitBtn.classList.add('btn-loading');
    loadingOverlay.classList.add('active');
    
    try {
        await fetchAPI('/employees', 'POST', {
            fullname: eFullName.value,
            username: eUsername.value,
            email: eEmail.value,
            phone: ePhone.value,
            password: ePassword.value,
            role: eRole.value
        });
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('addAdminModal'));
        modal.hide();
        
        // ✅ Show success toast
        showToast('✅ Admin added successfully!', 'success');
        
        // Reset form
        document.getElementById('addAdminForm').reset();
        
        // Reload admin list
        loadView('admins');
        
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
    } finally {
        // ✅ Hide loading states
        submitBtn.classList.remove('btn-loading');
        loadingOverlay.classList.remove('active');
    }
};

// =====================================================
// REMOVE ADMIN (Enhanced with Loading States)
// =====================================================
async function removeAdmin(adminId, adminName) {
    if (!confirm(`Are you sure you want to remove ${adminName}?`)) {
        return;
    }
    
    // ✅ Find the card and add loading state
    const targetCard = document.querySelector(`[data-admin-id="${adminId}"]`);
    if (targetCard) {
        targetCard.classList.add('action-card', 'loading');
    }
    
    try {
        await fetchAPI(`/employees/${adminId}`, 'DELETE');
        showToast('✅ Admin removed successfully!', 'success');
        loadView('admins');
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
        if (targetCard) targetCard.classList.remove('loading');
    }
}

function viewAdminDetails(adminId) {
    showToast('Admin details view coming soon!', 'info');
}

// =====================================================
// REPORTS
// =====================================================
async function loadReports(content) {
    try {
        const data = await fetchAPI('/reports');
        
        if (data.reports.length === 0) {
            content.innerHTML = `
                <div class="empty-state">
                    <i class="fas fa-inbox"></i>
                    <h4>No Reports Yet</h4>
                    <p>Reports from admins will appear here</p>
                </div>
            `;
            return;
        }
        
        content.innerHTML = `
            <h3 class="mb-4">
                <i class="fas fa-inbox text-gold me-2"></i>
                Incoming Reports
            </h3>
            
            <div class="row g-3">
                ${data.reports.map(report => `
                    <div class="col-12">
                        <div class="report-card ${report.status}" data-report-id="${report.id}">
                            <div class="d-flex justify-content-between align-items-start mb-3">
                                <div>
                                    <h5 class="mb-1">${report.title}</h5>
                                    <small class="text-muted">
                                        <i class="fas fa-user me-1"></i>
                                        ${report.reporter_name}
                                    </small>
                                </div>
                                <span class="badge bg-${getStatusColor(report.status)}">
                                    ${report.status.toUpperCase()}
                                </span>
                            </div>
                            <p class="mb-3">${report.description}</p>
                            <div class="d-flex justify-content-between align-items-center">
                                <small class="text-muted">
                                    <i class="fas fa-clock me-1"></i>
                                    ${new Date(report.created_at).toLocaleString()}
                                </small>
                                <div class="btn-group">
                                    <button class="btn btn-sm btn-success" onclick="updateReportStatus('${report.id}', 'resolved')">
                                        <i class="fas fa-check me-1"></i> Resolve
                                    </button>
                                    <button class="btn btn-sm btn-danger" onclick="updateReportStatus('${report.id}', 'rejected')">
                                        <i class="fas fa-times me-1"></i> Reject
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    } catch (err) {
        content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
        showToast('❌ Error: ' + err.message, 'error');
    }
}

// =====================================================
// UPDATE REPORT STATUS (Enhanced with Loading States)
// =====================================================
async function updateReportStatus(reportId, status) {
    // ✅ Find the report card and add loading state
    const targetCard = document.querySelector(`[data-report-id="${reportId}"]`);
    if (targetCard) {
        targetCard.classList.add('action-card', 'loading');
    }
    
    try {
        await fetchAPI(`/reports/${reportId}/status`, 'PUT', { status });
        showToast(`✅ Report ${status}!`, 'success');
        loadView('reports');
        loadReportCount();
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
        if (targetCard) targetCard.classList.remove('loading');
    }
}

async function loadReportCount() {
    try {
        const data = await fetchAPI('/reports');
        const pendingCount = data.reports.filter(r => r.status === 'pending').length;
        document.getElementById('reportBadge').innerText = pendingCount;
    } catch (err) {
        console.error('Error loading report count:', err);
    }
}

function getStatusColor(status) {
    const colors = {
        pending: 'warning',
        in_progress: 'info',
        resolved: 'success',
        rejected: 'danger'
    };
    return colors[status] || 'secondary';
}

// =====================================================
// IMPORT FORM (Enhanced with Loading States)
// =====================================================
function loadImportForm(content) {
    content.innerHTML = `
        <h3 class="mb-4">
            <i class="fas fa-file-import text-gold me-2"></i>
            Import New Products
        </h3>
        
        <div class="card border-0 shadow-sm">
            <div class="card-body p-4">
                <form id="importForm">
                    <div class="row g-3">
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Category</label>
                            <select class="form-select" id="iCategory" required>
                                <option>Chairs</option>
                                <option>Beds</option>
                                <option>Decor</option>
                                <option>Tables</option>
                                <option>Sofas</option>
                                <option>TV Stands</option>
                            </select>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Zone</label>
                            <select class="form-select" id="iZone" required>
                                <option>Chairs</option>
                                <option>Beds</option>
                                <option>Decor</option>
                                <option>Tables</option>
                                <option>Sofas</option>
                                <option>TV Stands</option>
                            </select>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Product Name</label>
                            <input type="text" class="form-control" id="iName" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Quantity</label>
                            <input type="number" class="form-control" id="iQty" min="1" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Purchase Price ($)</label>
                            <input type="number" class="form-control" id="iPrice" step="0.01" min="0" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">Supplier Name</label>
                            <input type="text" class="form-control" id="iSupplier">
                        </div>
                        <div class="col-12">
                            <button type="submit" class="btn btn-gold btn-lg" id="importBtn">
                                <span><i class="fas fa-file-import me-2"></i>Import Product</span>
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    `;
    
    document.getElementById('importForm').onsubmit = async (e) => {
        e.preventDefault();
        const submitBtn = document.getElementById('importBtn');
        submitBtn.classList.add('btn-loading');
        
        try {
            await fetchAPI('/imports', 'POST', {
                category: iCategory.value,
                zone: iZone.value,
                name: iName.value,
                quantity: parseInt(iQty.value),
                purchase_price: parseFloat(iPrice.value),
                supplier_name: iSupplier.value
            });
            showToast('✅ Product imported successfully!', 'success');
            e.target.reset();
        } catch (err) {
            showToast('❌ Error: ' + err.message, 'error');
        } finally {
            submitBtn.classList.remove('btn-loading');
        }
    };
}

// =====================================================
// EXPORT FORM (Enhanced with Loading States)
// =====================================================
async function loadExportForm(content) {
    try {
        const productsData = await fetchAPI('/products');
        
        content.innerHTML = `
            <h3 class="mb-4">
                <i class="fas fa-file-export text-gold me-2"></i>
                Export Products
            </h3>
            
            <div class="card border-0 shadow-sm">
                <div class="card-body p-4">
                    <form id="exportForm">
                        <div class="row g-3">
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Product</label>
                                <select class="form-select" id="eProduct" required>
                                    ${productsData.products.map(p => 
                                        `<option value="${p.id}">${p.name} (Stock: ${p.quantity})</option>`
                                    ).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Quantity</label>
                                <input type="number" class="form-control" id="eQty" min="1" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Selling Price ($)</label>
                                <input type="number" class="form-control" id="ePrice" step="0.01" min="0" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">Customer Name</label>
                                <input type="text" class="form-control" id="eCustomer" required>
                            </div>
                            <div class="col-12">
                                <button type="submit" class="btn btn-gold btn-lg" id="exportBtn">
                                    <span><i class="fas fa-file-export me-2"></i>Export Product</span>
                                </button>
                            </div>
                        </div>
                    </form>
                </div>
            </div>
        `;
        
        document.getElementById('exportForm').onsubmit = async (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('exportBtn');
            submitBtn.classList.add('btn-loading');
            
            try {
                const result = await fetchAPI('/exports', 'POST', {
                    product_id: eProduct.value,
                    quantity: parseInt(eQty.value),
                    selling_price: parseFloat(ePrice.value),
                    customer_name: eCustomer.value
                });
                showToast(`✅ Product exported! Remaining stock: ${result.export.remaining_stock}`, 'success');
                e.target.reset();
                loadExportForm(content);
            } catch (err) {
                showToast('❌ Error: ' + err.message, 'error');
            } finally {
                submitBtn.classList.remove('btn-loading');
            }
        };
    } catch (err) {
        content.innerHTML = `<div class="alert alert-danger">Error: ${err.message}</div>`;
        showToast('❌ Error: ' + err.message, 'error');
    }
}

// =====================================================
// PROFILE MODAL (Enhanced with Loading States)
// =====================================================
function openProfileModal() {
    document.getElementById('pFullName').value = adminData.fullname;
    document.getElementById('pUsername').value = adminData.username;
    document.getElementById('pEmail').value = adminData.email;
    document.getElementById('pPhone').value = adminData.phone || '';
    
    const modal = new bootstrap.Modal(document.getElementById('profileModal'));
    modal.show();
}

document.getElementById('profileForm').onsubmit = async (e) => {
    e.preventDefault();
    
    const submitBtn = document.getElementById('updateProfileBtn');
    const loadingOverlay = document.getElementById('profileLoading');
    
    // ✅ Show loading states
    submitBtn.classList.add('btn-loading');
    loadingOverlay.classList.add('active');
    
    try {
        await fetchAPI('/auth/profile', 'PUT', {
            fullname: pFullName.value,
            username: pUsername.value,
            email: pEmail.value,
            phone: pPhone.value,
            password: pPassword.value || undefined
        });
        
        // Update local storage
        adminData.fullname = pFullName.value;
        adminData.username = pUsername.value;
        adminData.email = pEmail.value;
        adminData.phone = pPhone.value;
        localStorage.setItem('admin', JSON.stringify(adminData));
        
        // Update UI
        document.getElementById('userAvatar').innerText = adminData.fullname.charAt(0).toUpperCase();
        document.getElementById('userName').innerText = adminData.fullname;
        document.getElementById('headerUserName').innerText = adminData.fullname;
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('profileModal'));
        modal.hide();
        
        showToast('✅ Profile updated successfully!', 'success');
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
    } finally {
        // ✅ Hide loading states
        submitBtn.classList.remove('btn-loading');
        loadingOverlay.classList.remove('active');
    }
};

// =====================================================
// LOGOUT
// =====================================================
function logout() {
    if (confirm('Are you sure you want to logout?')) {
        localStorage.removeItem('token');
        localStorage.removeItem('admin');
        window.location.href = 'index.html';
    }
}