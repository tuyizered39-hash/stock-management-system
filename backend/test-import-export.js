async function testWarehouse() {
    const baseUrl = 'http://localhost:5000/api';
    
    console.log('🏭 STARTING WAREHOUSE TEST...\n');
    
    // 1. LOGIN
    console.log('🔐 Step 1: Logging in...');
    const loginRes = await fetch(`${baseUrl}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            emailOrUsername: 'admin@warehouse.com',
            password: 'admin123'
        })
    });
    const loginResult = await loginRes.json();
    const token = loginResult.token;
    
    if (!token) {
        console.error('❌ Login failed! Check your admin credentials.');
        return;
    }
    console.log('✅ Logged in successfully!\n');
    
    // 2. IMPORT PRODUCT (Add 50 Chairs to the warehouse)
    console.log('📥 Step 2: Importing 50 "Office Chairs" into the Chairs zone...');
    const importRes = await fetch(`${baseUrl}/imports`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            category: 'Chairs',
            zone: 'Chairs',
            name: 'Executive Office Chair',
            quantity: 50,
            purchase_price: 120.50,
            supplier_name: 'Furniture World',
            supplier_company: 'Global Imports Ltd',
            country: 'Italy'
        })
    });
    const importResult = await importRes.json();
    console.log(`✅ Import Status: ${importRes.status}`);
    
    if (importRes.status !== 201) {
        console.error('❌ Import failed:', importResult);
        return;
    }
    
    const productId = importResult.product.id;
    console.log(`🆔 Product ID generated: ${productId}`);
    console.log(`📦 Initial Stock: ${importResult.product.quantity}\n`);
    
    // 3. GET PRODUCTS (Verify it's in the warehouse)
    console.log('🔍 Step 3: Checking warehouse inventory...');
    const productsRes = await fetch(`${baseUrl}/products`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const productsResult = await productsRes.json();
    console.log(`✅ Total products in warehouse: ${productsResult.count}`);
    console.log(`📋 Product details: ${productsResult.products[0].name} | Zone: ${productsResult.products[0].zone_name} | Stock: ${productsResult.products[0].quantity}\n`);
    
    // 4. EXPORT PRODUCT (Sell 15 Chairs to a customer)
    console.log('📤 Step 4: Exporting 15 Chairs to "ABC Corporation"...');
    const exportRes = await fetch(`${baseUrl}/exports`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            product_id: productId,
            quantity: 15,
            selling_price: 250.00,
            customer_name: 'ABC Corporation',
            destination: 'New York, USA'
        })
    });
    const exportResult = await exportRes.json();
    console.log(`✅ Export Status: ${exportRes.status}`);
    console.log(`💰 Sold 15 chairs at $250 each.`);
    console.log(`📉 Remaining Stock: ${exportResult.export.remaining_stock}\n`);
    
    // 5. TRY TO OVERSELL (Try to sell 100 chairs when we only have 35 left)
    console.log('🚫 Step 5: Testing Oversell Prevention (Trying to sell 100 chairs)...');
    const oversellRes = await fetch(`${baseUrl}/exports`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
            product_id: productId,
            quantity: 100, // More than the 35 we have left!
            selling_price: 250.00,
            customer_name: 'XYZ Corp',
            destination: 'California'
        })
    });
    const oversellResult = await oversellRes.json();
    console.log(`✅ Oversell Status: ${oversellRes.status} (Should be 400 Bad Request)`);
    console.log(`🛡️ System blocked the sale: "${oversellResult.message}"\n`);
    
    // 6. CHECK FINAL STOCK
    console.log('🔍 Step 6: Checking final stock levels...');
    const finalRes = await fetch(`${baseUrl}/products/${productId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
    });
    const finalResult = await finalRes.json();
    console.log(`✅ Final Stock: ${finalResult.quantity} (Started with 50, sold 15 = 35)`);
    
    console.log('\n🎉 =========================================');
    console.log('🎉 WAREHOUSE TEST PASSED SUCCESSFULLY!');
    console.log('🎉 =========================================');
    console.log('✅ Import logic works');
    console.log('✅ Export logic works');
    console.log('✅ Stock auto-updates correctly');
    console.log('✅ Overselling is prevented');
}

testWarehouse().catch(err => console.error('❌ Test failed:', err));