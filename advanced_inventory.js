// Enhanced Application State Management
class InventoryManager {
    constructor() {
        // Load data from localStorage if present, else use empty arrays
        this.products = JSON.parse(localStorage.getItem('products')) || [];
        this.customers = JSON.parse(localStorage.getItem('customers')) || [];
        this.invoices = JSON.parse(localStorage.getItem('invoices')) || [];
        this.settings = JSON.parse(localStorage.getItem('settings')) || this.getDefaultSettings();
        this.currentInvoice = { items: [], subtotal: 0, tax: 0, total: 0 };
        this.init();
    }

    getDefaultSettings() {
        return {
            companyName: "Zoya Gems And Jeweller",
            companyAddress: "4 1 main road, Vijaya Bharathi School Rd, Bhuvaneshwari Nagar,Bengaluru, Karnataka 560032",
            companyPhone: "+91 76195 75214",
            companyEmail: "zoyagemsandjeweller@gmail.com",
            taxRate: 0.05,
            currency: "₹",
            lowStockThreshold: 10,
            invoicePrefix: "INV"
        };
    }

    init() {
        this.loadSampleData();
        this.bindEvents();
        this.updateUI();
    }

    // Load sample products and customers if none exist
    loadSampleData() {
        if (this.products.length === 0) {
            this.products = [
                { id: 1, name: "Laptop Computer", description: "High-performance business laptop", price: 1299.99, stock: 25, category: "Electronics", sku: "LAP001", supplier: "Tech Supplies Inc", minStock: 5, createdAt: new Date().toISOString() },
                { id: 2, name: "Office Chair", description: "Ergonomic office chair", price: 299.99, stock: 8, category: "Furniture", sku: "CHR001", supplier: "Office Furniture Co", minStock: 3, createdAt: new Date().toISOString() },
                { id: 3, name: "Smartphone", description: "Latest model smartphone", price: 799.99, stock: 15, category: "Electronics", sku: "PHN001", supplier: "Mobile Devices Ltd", minStock: 5, createdAt: new Date().toISOString() },
                { id: 4, name: "Wireless Mouse", description: "Ergonomic wireless mouse", price: 49.99, stock: 50, category: "Accessories", sku: "MOU001", supplier: "Tech Accessories", minStock: 10, createdAt: new Date().toISOString() }
            ];
            this.saveProducts();
        }
        if (this.customers.length === 0) {
            this.customers = [
                { id: 1, name: "John Smith", email: "john.smith@email.com", phone: "+1 (555) 123-4567", address: "123 Main St, Anytown", company: "Smith Enterprises", taxId: "123-45-6789", creditLimit: 5000, createdAt: new Date().toISOString() },
                { id: 2, name: "Jane Doe", email: "jane.doe@email.com", phone: "+1 (555) 987-6543", address: "456 Oak Ave, Business City", company: "Doe Industries", taxId: "987-65-4321", creditLimit: 7500, createdAt: new Date().toISOString() }
            ];
            this.saveCustomers();
        }
    }

    // ---------- PRODUCT MANAGEMENT ----------
    addProduct(data) {
        if (this.products.some(p => p.sku === data.sku)) throw new Error("SKU already exists.");
        const product = {
            id: Date.now(),
            ...data,
            minStock: typeof data.minStock === "number" ? data.minStock : this.settings.lowStockThreshold,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.products.push(product);
        this.saveProducts();
        this.updateUI();
        return product;
    }

    updateProduct(id, data) {
        const idx = this.products.findIndex(p => p.id === id);
        if (idx < 0) throw new Error("Not found");
        this.products[idx] = { ...this.products[idx], ...data, updatedAt: new Date().toISOString() };
        this.saveProducts();
        this.updateUI();
        return this.products[idx];
    }

    deleteProduct(id) {
        this.products = this.products.filter(p => p.id !== id);
        this.saveProducts();
        this.updateUI();
    }

    // ---------- CUSTOMER MANAGEMENT ----------
    addCustomer(data) {
        if (this.customers.some(c => c.email === data.email)) throw new Error("Email already exists.");
        const customer = {
            id: Date.now(),
            ...data,
            creditLimit: typeof data.creditLimit === "number" ? data.creditLimit : 1000,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        this.customers.push(customer);
        this.saveCustomers();
        this.updateUI();
        return customer;
    }

    // ---------- INVOICES ----------
    createInvoice(customerId, items) {
        const cust = this.customers.find(c => c.id === customerId);
        if (!cust) throw new Error("Customer not found");
        for (let it of items) {
            const prod = this.products.find(p => p.id === it.productId);
            if (!prod || prod.stock < it.quantity) throw new Error(`Insufficient stock for ${prod?.name || 'unknown product'}`);
        }
        const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
        const tax = subtotal * this.settings.taxRate;
        const total = subtotal + tax;
        const invNum = `${this.settings.invoicePrefix}-${String(this.invoices.length + 1).padStart(4, "0")}`;
        const invoice = {
            id: Date.now(),
            invoiceNumber: invNum,
            customerId,
            customerName: cust.name,
            items,
            subtotal,
            tax,
            total,
            status: "draft",
            dueDate: new Date(Date.now() + 30 * 86400000).toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        items.forEach(i => {
            const prod = this.products.find(p => p.id === i.productId);
            prod.stock -= i.quantity;
            prod.updatedAt = new Date().toISOString();
        });
        this.invoices.push(invoice);
        this.saveAll();
        this.updateUI();
        return invoice;
    }

    // ---------- REPORTING ----------
    getSalesReport(start, end) {
        const s = new Date(start), e = new Date(end);
        const invs = this.invoices.filter(i => new Date(i.createdAt) >= s && new Date(i.createdAt) <= e);
        const totalSales = invs.reduce((s, i) => s + i.total, 0);
        return {
            totalSales,
            totalInvoices: invs.length,
            averageOrderValue: invs.length ? totalSales / invs.length : 0,
            invoices: invs
        };
    }

    getInventoryReport() {
        const totalValue = this.products.reduce((s, p) => s + p.price * p.stock, 0);
        const lowStock = this.products.filter(p => p.stock <= p.minStock);
        return {
            totalProducts: this.products.length,
            totalValue,
            lowStockCount: lowStock.length,
            lowStockItems: lowStock
        };
    }

    getTopSellingProducts(limit = 5) {
        const sales = {};
        this.invoices.forEach(inv => inv.items.forEach(it => {
            if (!sales[it.productId]) sales[it.productId] = { productId: it.productId, productName: it.productName, totalQty: 0, totalRev: 0 };
            sales[it.productId].totalQty += it.quantity;
            sales[it.productId].totalRev += it.price * it.quantity;
        }));
        return Object.values(sales).sort((a, b) => b.totalQty - a.totalQty).slice(0, limit);
    }

    // ---------- PERSISTENCE ----------
    saveProducts() { localStorage.setItem("products", JSON.stringify(this.products)); }
    saveCustomers() { localStorage.setItem("customers", JSON.stringify(this.customers)); }
    saveInvoices() { localStorage.setItem("invoices", JSON.stringify(this.invoices)); }
    saveSettings() { localStorage.setItem("settings", JSON.stringify(this.settings)); }
    saveAll() { this.saveProducts(); this.saveCustomers(); this.saveInvoices(); this.saveSettings(); }

    // ---------- UI Placeholders ----------
    updateUI() { this.updateDashboard(); /* Add additional UI refreshing here */ }
    updateDashboard() { /* Update dashboard metrics here */ }
    bindEvents() { /* Bind your DOM UI events here */ }
}

// -------- Utility Functions --------
class Utils {
    static formatCurrency(amount) { return `₹${amount.toFixed(2)}`; }
    static showNotification(msg, type = "success") {
        const div = document.createElement("div");
        div.className = `toast ${type}`;
        div.textContent = msg;
        document.body.append(div);
        setTimeout(() => div.remove(), 3000);
    }
    static exportToCSV(data, filename = "export.csv") {
        if (!data.length) return;
        const headers = Object.keys(data[0]).join(",");
        const rows = data.map(r => headers.split(",").map(h => r[h]).join(",")).join("\n");
        const blob = new Blob([headers + "\n" + rows], { type: "text/csv" });
        const link = document.createElement("a");
        link.href = URL.createObjectURL(blob);
        link.download = filename;
        link.click();
    }
}

// -------- Form Validation --------
class FormValidator {
    static validateEmail(e) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e); }
    static validatePhone(p) { return /^[0-9+() \-]{7,15}$/.test(p); }
    static validateSKU(s) { return /^[A-Z]{3}[0-9]{3}$/.test(s); }
}

// -------- App Initialization --------
document.addEventListener("DOMContentLoaded", () => {
    window.inventoryApp = new InventoryManager();
    console.log("Inventory app initialized");
});

// ----------- END OF FILE -----------
