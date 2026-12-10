frappe.pages["purchase-invoice-entry"].on_page_load = function (wrapper) {
	frappe.require(["/assets/fbr_integration/css/sales_invoice_entry.css", "/assets/fbr_integration/js/finance_entry.js"], () => window.fbrFinanceEntry(wrapper, "Purchase Invoice"));
};
