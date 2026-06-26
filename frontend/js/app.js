// =====================================================
// CONFIGURATION
// =====================================================
const API_URL = '/api';
const token = localStorage.getItem('token');
const adminData = JSON.parse(localStorage.getItem('admin'));

// Check if logged in
if (!token) {
    alert('Please login first!');
    window.location.href = 'index.html';
}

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
});

// =====================================================
// MOBILE MENU
// =====================================================
function toggleMobileMenu() {
    const sidebar = document.getElementById('sidebar');
    sidebar.classList.toggle('show');
    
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
    const existingToast = document.querySelector('.custom-toast');
    if (existingToast) existingToast.remove();
    
    const toast = document.createElement('div');
    toast.className = `custom-toast toast-${type}`;
    
    let icon = 'info-circle';
    let bgColor = '#17a2b8';
    if (type === 'success') { icon = 'check-circle'; bgColor = '#28a745'; }
    if (type === 'error') { icon = 'exclamation-circle'; bgColor = '#dc3545'; }
    
    toast.innerHTML = `<i class="fas fa-${icon} me-2"></i>${message}`;
    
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
    
    setTimeout(() => {
        toast.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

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
// API HELPER
// =====================================================
async function fetchAPI(endpoint, method = 'GET', body = null) {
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
        } else if (view === 'import') {
            loadImportForm(content);
        } else if (view === 'export') {
            await loadExportForm(content);
        }
        
        stopLinearLoading();
        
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
// DASHBOARD (Enhanced with Admin Roles Summary)
// =====================================================
async function loadDashboard(content) {
    try {
        const productsData = await fetchAPI('/products');
        
        const totalProducts = productsData.products.reduce((sum, p) => sum + p.quantity, 0);
        const lowStock = productsData.products.filter(p => p.quantity > 0 && p.quantity < 10).length;
        const outOfStock = productsData.products.filter(p => p.quantity === 0).length;
        const inventoryValue = productsData.products.reduce((sum, p) => sum + (p.quantity * p.purchase_price), 0);
        
        content.innerHTML = `
            <h3 class="mb-4">
                <i class="fas fa-chart-line text-gold me-2"></i>
                Dashboard Overview
            </h3>
            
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
                            <i class="fas fa-cube"></i>
                        </div>
                        <h6>Total Products</h6>
                        <h3 class="fw-bold">${productsData.count}</h3>
                    </div>
                </div>
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-exclamation-triangle"></i>
                        </div>
                        <h6>Low Stock</h6>
                        <h3 class="fw-bold text-warning">${lowStock}</h3>
                    </div>
                </div>
                <div class="col-md-3 col-sm-6">
                    <div class="stat-card-mini">
                        <div class="stat-icon">
                            <i class="fas fa-times-circle"></i>
                        </div>
                        <h6>Out of Stock</h6>
                        <h3 class="fw-bold text-danger">${outOfStock}</h3>
                    </div>
                </div>
            </div>
            
            <div class="card border-0 shadow-sm">
                <div class="card-body p-4">
                    <h5 class="card-title mb-3">
                        <i class="fas fa-dollar-sign text-gold me-2"></i>
                        Inventory Value
                    </h5>
                    <h2 class="text-gold fw-bold">
                        $${inventoryValue.toLocaleString('en-US', {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                    </h2>
                    <p class="text-muted mt-3 mb-0">
                        <i class="fas fa-info-circle me-1"></i>
                        Total value of all products in the warehouse based on purchase price.
                    </p>
                </div>
            </div>
            
            <div class="card border-0 shadow-sm mt-4">
                <div class="card-body p-4">
                    <h5 class="card-title mb-3">
                        <i class="fas fa-lightbulb text-gold me-2"></i>
                        Quick Actions
                    </h5>
                    <div class="row g-3">
                        <div class="col-md-4">
                            <button class="btn btn-outline-gold w-100" onclick="loadView('import')">
                                <i class="fas fa-file-import me-2"></i>
                                Import Products
                            </button>
                        </div>
                        <div class="col-md-4">
                            <button class="btn btn-outline-gold w-100" onclick="loadView('export')">
                                <i class="fas fa-file-export me-2"></i>
                                Export Products
                            </button>
                        </div>
                        <div class="col-md-4">
                            <button class="btn btn-outline-gold w-100" onclick="loadView('dashboard')">
                                <i class="fas fa-chart-bar me-2"></i>
                                View Reports
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <!-- ✅ NEW: Admin Role & Functionalities Summary -->
            <div class="row g-4 mt-4">
                <div class="col-12">
                    <div class="card border-0 shadow-sm">
                        <div class="card-body p-4">
                            <h5 class="card-title mb-4">
                                <i class="fas fa-user-tie text-gold me-2"></i>
                                Your Role: <span class="badge-role badge-admin ms-2">ADMIN</span>
                            </h5>
                            
                            <!-- Admin Permissions -->
                            <div class="row g-3 mb-4">
                                <div class="col-md-6">
                                    <div class="role-permission-card bg-light rounded p-3">
                                        <h6 class="mb-3">
                                            <i class="fas fa-check-circle text-success me-2"></i>
                                            What You Can Do
                                        </h6>
                                        <ul class="list-unstyled mb-0">
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>Import new products into inventory</li>
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>Export products to customers</li>
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>View all warehouse zones</li>
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>Submit reports to SuperManager</li>
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>Edit your own profile</li>
                                            <li class="mb-2"><i class="fas fa-check text-success me-2"></i>View inventory statistics</li>
                                        </ul>
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="role-permission-card bg-light rounded p-3">
                                        <h6 class="mb-3">
                                            <i class="fas fa-times-circle text-danger me-2"></i>
                                            Restricted Actions
                                        </h6>
                                        <ul class="list-unstyled mb-0">
                                            <li class="mb-2"><i class="fas fa-times text-danger me-2"></i>Cannot manage other users</li>
                                            <li class="mb-2"><i class="fas fa-times text-danger me-2"></i>Cannot delete products permanently</li>
                                            <li class="mb-2"><i class="fas fa-times text-danger me-2"></i>Cannot view system reports</li>
                                            <li class="mb-2"><i class="fas fa-times text-danger me-2"></i>Cannot modify system settings</li>
                                            <li class="mb-2"><i class="fas fa-times text-danger me-2"></i>Cannot access SuperManager features</li>
                                        </ul>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Role Comparison Table -->
                            <h6 class="mb-3">
                                <i class="fas fa-users-cog text-gold me-2"></i>
                                System Role Comparison
                            </h6>
                            <div class="table-responsive">
                                <table class="table table-bordered table-hover">
                                    <thead class="table-light">
                                        <tr>
                                            <th>Functionality</th>
                                            <th class="text-center">SuperManager</th>
                                            <th class="text-center bg-warning bg-opacity-25">Admin</th>
                                            <th class="text-center">Manager</th>
                                            <th class="text-center">Staff</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td><i class="fas fa-users me-2 text-muted"></i>Manage Users</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-10"><i class="fas fa-times-circle text-danger"></i></td>
                                            <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                            <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                        </tr>
                                        <tr class="table-active">
                                            <td><i class="fas fa-file-import me-2 text-muted"></i>Import Products</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-25"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                        </tr>
                                        <tr class="table-active">
                                            <td><i class="fas fa-file-export me-2 text-muted"></i>Export Products</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-25"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-times-circle text-danger"></i></td>
                                        </tr>
                                        <tr>
                                            <td><i class="fas fa-warehouse me-2 text-muted"></i>View All Zones</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-25"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                        </tr>
                                        <tr>
                                            <td><i class="fas fa-paper-plane me-2 text-muted"></i>Submit Reports</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-25"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                        </tr>
                                        <tr>
                                            <td><i class="fas fa-user-edit me-2 text-muted"></i>Edit Profile</td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center bg-warning bg-opacity-25"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                            <td class="text-center"><i class="fas fa-check-circle text-success"></i></td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            
                            <div class="alert alert-info mt-3 mb-0">
                                <i class="fas fa-info-circle me-2"></i>
                                <strong>Note:</strong> You are currently logged in as an <strong>Admin</strong>. For user management or system-wide changes, please contact the SuperManager.
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
        
        stopLinearLoading();
        
    } catch (err) {
        console.error('❌ Dashboard error:', err);
        content.innerHTML = `
            <div class="alert alert-danger">
                <i class="fas fa-exclamation-triangle me-2"></i>
                <strong>Error loading dashboard:</strong> ${err.message}
                <br><br>
                <small>Make sure your backend is running at http://127.0.0.1:5000</small>
            </div>
        `;
        stopLinearLoading();
        showToast('❌ Error: ' + err.message, 'error');
    }
}

// =====================================================
// IMPORT FORM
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
                            <label class="form-label fw-semibold">
                                <i class="fas fa-tag me-1"></i> Category
                            </label>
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
                            <label class="form-label fw-semibold">
                                <i class="fas fa-map-marker-alt me-1"></i> Zone
                            </label>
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
                            <label class="form-label fw-semibold">
                                <i class="fas fa-box me-1"></i> Product Name
                            </label>
                            <input type="text" class="form-control" id="iName" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">
                                <i class="fas fa-sort-numeric-up me-1"></i> Quantity
                            </label>
                            <input type="number" class="form-control" id="iQty" min="1" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">
                                <i class="fas fa-dollar-sign me-1"></i> Purchase Price ($)
                            </label>
                            <input type="number" class="form-control" id="iPrice" step="0.01" min="0" required>
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">
                                <i class="fas fa-user me-1"></i> Supplier Name
                            </label>
                            <input type="text" class="form-control" id="iSupplier">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">
                                <i class="fas fa-building me-1"></i> Company
                            </label>
                            <input type="text" class="form-control" id="iCompany">
                        </div>
                        <div class="col-md-6">
                            <label class="form-label fw-semibold">
                                <i class="fas fa-globe me-1"></i> Country
                            </label>
                            <input type="text" class="form-control" id="iCountry">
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
                supplier_name: iSupplier.value,
                supplier_company: iCompany.value,
                country: iCountry.value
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
// EXPORT FORM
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
                                <label class="form-label fw-semibold">
                                    <i class="fas fa-box me-1"></i> Product
                                </label>
                                <select class="form-select" id="eProduct" required>
                                    ${productsData.products.map(p => 
                                        `<option value="${p.id}">${p.name} (Stock: ${p.quantity})</option>`
                                    ).join('')}
                                </select>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">
                                    <i class="fas fa-sort-numeric-down me-1"></i> Quantity
                                </label>
                                <input type="number" class="form-control" id="eQty" min="1" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">
                                    <i class="fas fa-dollar-sign me-1"></i> Selling Price ($)
                                </label>
                                <input type="number" class="form-control" id="ePrice" step="0.01" min="0" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">
                                    <i class="fas fa-user-tie me-1"></i> Customer Name
                                </label>
                                <input type="text" class="form-control" id="eCustomer" required>
                            </div>
                            <div class="col-md-6">
                                <label class="form-label fw-semibold">
                                    <i class="fas fa-map-marker-alt me-1"></i> Destination
                                </label>
                                <input type="text" class="form-control" id="eDest" required>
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
                    customer_name: eCustomer.value,
                    destination: eDest.value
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
// PROFILE MODAL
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
        
        adminData.fullname = pFullName.value;
        adminData.username = pUsername.value;
        adminData.email = pEmail.value;
        adminData.phone = pPhone.value;
        localStorage.setItem('admin', JSON.stringify(adminData));
        
        document.getElementById('userAvatar').innerText = adminData.fullname.charAt(0).toUpperCase();
        document.getElementById('userName').innerText = adminData.fullname;
        document.getElementById('headerUserName').innerText = adminData.fullname;
        
        const modal = bootstrap.Modal.getInstance(document.getElementById('profileModal'));
        modal.hide();
        
        showToast('✅ Profile updated successfully!', 'success');
    } catch (err) {
        showToast('❌ Error: ' + err.message, 'error');
    } finally {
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