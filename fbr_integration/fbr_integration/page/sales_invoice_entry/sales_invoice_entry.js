frappe.pages["sales-invoice-entry"].on_page_load = function (wrapper) {
	const page = frappe.ui.make_app_page({ parent: wrapper, title: "", single_column: true });
	$(wrapper).addClass("sie-full-page").find(".page-head").hide();
	$(wrapper).find(".layout-main-section").css({ padding: 0, maxWidth: "none" });
	frappe.require("/assets/fbr_integration/css/sales_invoice_entry.css");
	page.body.html(`<div class="sie sales-invoice-entry-page"><main class="sie-main">
		<section class="bar"><strong class="invoice-title">New Sales Invoice</strong><span class="pill status erp-status-pill" data-state="draft" title="ERPNext invoice status"><span class="status-mark">●</span><span class="erp-status-label">Draft</span></span><span class="pill fbr-status-pill" data-state="neutral" title="FBR submission status"><span class="status-mark">—</span><span class="fbr-status-label">Not sent</span></span><span class="pill item-count">0 Items</span><span class="pill top-total">PKR 0.00</span><div class="spacer"></div><select class="theme" aria-label="Color theme"></select><select class="density"><option>Compact</option><option>Ultra compact</option><option>Comfortable</option></select><button class="new-invoice">New</button><button class="open-invoice">Open Invoice</button><button class="invoice-status-page">Invoice Status</button><button class="save-draft">Save Draft</button><button class="primary submit-invoice">Submit Invoice</button><button class="send-fbr">Send to FBR</button><button class="cancel-invoice">Cancel</button><button class="return-invoice">Return / Credit Note</button><button class="print-invoice">Print</button><button class="open-native">Open in ERPNext</button></section>
		<section class="invoice-finder" hidden><div class="meta"><h3>Sales Invoices</h3><span class="spacer"></span><input class="invoice-search" placeholder="Search invoice, customer, or FBR number"><select class="invoice-status"><option value="All">All</option><option value="0">Draft</option><option value="1">Submitted</option><option value="2">Cancelled</option></select><button class="refresh-invoices">Refresh</button><button type="button" class="close-invoice-list">Close</button></div><div class="tablewrap"><table class="invoice-list"><thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th>Status</th><th>FBR Status</th><th class="right">Total</th></tr></thead><tbody class="invoice-list-rows"></tbody></table></div></section>
		<section class="refs-wrap"><div class="flow-ribbon"></div></section>
		<section class="flow-actions"><button class="toggle-side" aria-expanded="true">☰ Hide sidebar</button><strong>Next Actions</strong><button class="create-delivery-note">+ Delivery Note</button><button class="create-payment">+ Payment Entry</button><span class="spacer"></span><span class="flow-stage">Draft · To Post to FBR</span></section>
		<div class="workspace"><aside class="order-side"><section><h3>Customer &amp; Invoice Information</h3><div class="grid"><div data-field="company"></div><div data-field="customer"></div><div data-field="tax_id"></div><div data-field="posting_date"></div><div data-field="due_date"></div></div><div class="grid stock-warehouse-settings"><div data-field="update_stock"></div><div data-field="set_warehouse"></div></div><div class="grid side-lower"><div data-field="taxes_and_charges"></div></div></section><section><h3>FBR Invoice Details</h3><div class="grid"><div data-field="custom_invoice_type"></div><div data-field="custom_scenario_detail"></div><div data-field="custom_tax_payer_type"></div><div data-field="custom_buyer_province"></div></div></section><section><h3>Additional Information</h3><div class="grid"><div data-field="po_no"></div><div data-field="po_date"></div><div data-field="payment_terms_template"></div></div><div data-field="remarks" class="remarks"></div></section></aside>
		<article class="order-main"><section><h3>Quick Item Entry</h3><form class="grid item-entry"><div class="item-link" data-field="new_item"></div><div data-field="new_qty"></div><div data-field="new_rate"></div><button class="primary add-item" type="submit">+ Add Item</button></form></section><section class="scroll"><div class="meta"><h3>Invoice Items</h3><span class="spacer"></span><input class="filter" placeholder="Filter item code"><button type="button" class="column-settings-toggle">⌕ Adjust Columns</button></div><div class="column-settings-panel" hidden><div class="column-settings-head"><strong>Search and adjust columns</strong><input class="column-settings-search" placeholder="Search columns"><button type="button" class="save-column-settings primary">Save</button><button type="button" class="close-column-settings">×</button></div><div class="column-settings-list"></div></div><div class="tablewrap"><table><colgroup class="item-column-widths"></colgroup><thead><tr class="item-header"></tr></thead><tbody class="rows"></tbody></table></div><section class="fbr-item-editor" hidden><div class="fbr-item-editor-head"><strong class="fbr-item-summary">FBR item details</strong><button type="button" class="close-fbr-editor" aria-label="Close item details">×</button></div><div class="fbr-item-fields-grid"><div data-item-field="custom_item_description"></div><div data-item-field="discount_percentage"></div><div data-item-field="custom_sale_type"></div><div data-item-field="custom_sro_schedule_no"></div><div data-item-field="custom_sro_item_sno"></div><div data-item-field="custom_hs_code"></div><div data-item-field="custom_fbr_uom"></div><div data-item-field="item_tax_template"></div><div data-item-field="custom_fbr_tax_profile"></div><div data-item-field="custom_fbr_tax_calculation_basis"></div><div data-item-field="custom_fbr_retail_price"></div><div data-item-field="custom_fbr_fixed_notified_value"></div><div data-item-field="custom_fbr_taxable_value"></div><div data-item-field="custom_sales_tax_rate"></div><div data-item-field="custom_further_tax_rate"></div><div data-item-field="custom_extra_tax_rate"></div><div data-item-field="custom_sales_tax"></div><div data-item-field="custom_further_tax"></div><div data-item-field="custom_extra_tax"></div><div data-item-field="custom_total_tax_amount"></div><div data-item-field="custom_tax_inclusive_amount"></div><div data-item-field="custom_sales_tax_withheld_rate"></div><div data-item-field="custom_sales_tax_withheld_at_source"></div><div data-item-field="custom_withholding_income_tax_applicable"></div><div data-item-field="custom_withholding_income_tax_section"></div></div></section></section><section class="invoice-summary"><div class="invoice-codes"><div class="invoice-code-card fbr-code-card"><div class="fbr-code-brand"><img src="/assets/fbr_integration/images/fbr/DI_invoicing.png" alt="FBR Pakistan logo" loading="lazy"><strong>FBR Invoice</strong></div><img class="fbr-invoice-qr" alt="FBR invoice QR code" hidden><span class="fbr-code-number">Available after FBR posting</span></div><div class="invoice-code-card erp-code-card"><strong>ERP Invoice Barcode</strong><img class="erp-invoice-barcode" alt="ERP invoice barcode" hidden><span class="erp-code-number">Save invoice to generate</span></div></div><div class="total"><h3>Invoice Summary</h3><div>Net Total <b class="net">PKR 0.00</b></div><div>Tax and Charges <b class="tax">Save invoice to calculate</b></div><div class="tax-breakdown"><strong>Tax Breakdown</strong><div><span>Sales Tax <small class="breakdown-sales-tax-rate"></small></span><b class="breakdown-sales-tax">₨ 0.00</b></div><div><span>Further Tax <small class="breakdown-further-tax-rate"></small></span><b class="breakdown-further-tax">₨ 0.00</b></div><div><span>Extra Tax <small class="breakdown-extra-tax-rate"></small></span><b class="breakdown-extra-tax">₨ 0.00</b></div></div><div class="grand">Grand Total <span class="grand-value">Calculated on submit</span></div><small>ERPNext calculates these totals when the invoice is saved.</small></div></section><div class="result"></div></article></div></main></div>`);
	const root = $(page.body), fields = {}, rows = [];
	const API = "fbr_integration.fbr_integration.page.sales_invoice_entry.sales_invoice_entry";
	let activeName = "", activeDocstatus = 0, activeFbrNo = "", activeFbrStatus = "", activeFbrStatusCode = "", activeFbrError = "", activeIsReturn = false, activeOutstanding = 0, activeCanDeliver = false;
	let activeItemRow = null, syncingItemFields = false, fbrRequestIndex = 0;
	const itemFbrControls = {}, fbrRequestSeq = new WeakMap();
	const defs = {
		company: ["Company *", "Link", "Company", frappe.defaults.get_user_default("Company") || ""], customer: ["Customer *", "Link", "Customer", ""],
		posting_date: ["Invoice Date *", "Date", null, frappe.datetime.get_today()], due_date: ["Due Date", "Date", null, frappe.datetime.get_today()],
		update_stock: ["Update Stock", "Check", null, 0], set_warehouse: ["Warehouse", "Link", "Warehouse", ""],
		taxes_and_charges: ["Sales Taxes and Charges Template", "Link", "Sales Taxes and Charges Template", ""], tax_id: ["Customer Tax ID", "Data", null, ""],
		custom_invoice_type: ["FBR Invoice Type", "Link", "Invoice Type", ""], custom_scenario_detail: ["FBR Scenario", "Link", "Scenario ID", ""], custom_tax_payer_type: ["Tax Payer Type", "Link", "Tax Payer Type", ""], custom_buyer_province: ["Buyer Province", "Link", "Buyer Province", ""],
		po_no: ["Customer PO", "Data", null, ""], po_date: ["PO Date", "Date", null, ""], payment_terms_template: ["Payment Terms", "Link", "Payment Terms Template", ""],
		remarks: ["Remarks", "Small Text", null, ""], new_item: ["Item Code / Barcode", "Link", "Item", ""], new_qty: ["Quantity", "Float", null, 1], new_rate: ["Rate", "Currency", null, 0]
	};
	Object.entries(defs).forEach(([key, [label, fieldtype, options, value]]) => {
		fields[key] = frappe.ui.form.make_control({ parent: root.find(`[data-field="${key}"]`), df: { fieldname: key, label, fieldtype, options, reqd: ["company", "customer", "posting_date", "new_item", "new_qty"].includes(key) }, render_input: true });
		if (value !== "") fields[key].set_value(value);
	});
	const itemFbrDefs = [
		["custom_item_description", "Item Description", "Small Text", null, false],
		["discount_percentage", "Discount %", "Percent", null, false],
		["custom_sale_type", "Sale Type", "Link", "Sale Type", false],
		["custom_sro_schedule_no", "SRO Schedule No", "Link", "SRO Schedule No", false],
		["custom_sro_item_sno", "SRO Item SNo", "Link", "SRO Item SNo", false],
		["custom_hs_code", "HS Code", "Link", "HS Code", false],
		["custom_fbr_uom", "FBR UOM", "Link", "FBR UOM", false],
		["item_tax_template", "Item Tax Template", "Link", "Item Tax Template", false],
		["custom_fbr_tax_profile", "FBR Tax Profile", "Link", "FBR Tax Profile", false],
		["custom_fbr_tax_calculation_basis", "Tax Calculation Basis", "Select", "Sales Value\nRetail Price / MRP\nFixed / Notified Value\nManual Taxable Value", false],
		["custom_fbr_retail_price", "FBR Retail Price / MRP", "Float", null, false],
		["custom_fbr_fixed_notified_value", "FBR Fixed / Notified Value", "Float", null, false],
		["custom_fbr_taxable_value", "FBR Taxable Value", "Float", null, false],
		["custom_sales_tax_rate", "Sales Tax Rate %", "Float", null, true],
		["custom_further_tax_rate", "Further Tax Rate %", "Float", null, true],
		["custom_extra_tax_rate", "Extra Tax Rate %", "Float", null, true],
		["custom_sales_tax", "Sales Tax Amount", "Float", null, true],
		["custom_further_tax", "Further Tax Amount", "Float", null, true],
		["custom_extra_tax", "Extra Tax Amount", "Float", null, true],
		["custom_total_tax_amount", "Total Tax Amount", "Float", null, true],
		["custom_tax_inclusive_amount", "Tax Inclusive Amount", "Float", null, true],
		["custom_sales_tax_withheld_rate", "Sales Tax Withheld Rate %", "Float", null, true],
		["custom_sales_tax_withheld_at_source", "Sales Tax Withheld Amount", "Float", null, true],
		["custom_withholding_income_tax_applicable", "Income Tax Withheld / Collected", "Float", null, true],
		["custom_withholding_income_tax_section", "Income Tax Withholding Section", "Data", null, true],
	];
	itemFbrDefs.forEach(([fieldname, label, fieldtype, options, read_only]) => {
		itemFbrControls[fieldname] = frappe.ui.form.make_control({
			parent: root.find(`[data-item-field="${fieldname}"]`),
		df: {
				fieldname, label, fieldtype, options, read_only,
				onchange() {
					if (!activeItemRow || syncingItemFields) return;
					activeItemRow[fieldname] = this.get_value();
					if (["discount_percentage", "item_tax_template", "custom_fbr_tax_profile", "custom_fbr_tax_calculation_basis", "custom_fbr_retail_price", "custom_fbr_fixed_notified_value", "custom_fbr_taxable_value"].includes(fieldname)) {
						refreshFbrItem(activeItemRow);
					} else draw();
				},
			},
			render_input: true,
		});
	});
	const fixedItemColumns = [
		{key:"__row",label:"#",width:38,fixed:true}, {key:"item_code",label:"Item Code",width:350,fixed:true},
		{key:"qty",label:"Qty",width:110,fixed:true}, {key:"rate",label:"Rate",width:110,fixed:true},
		{key:"__amount",label:"Amount",width:110,fixed:true}, {key:"__sales_tax",label:"Sales Tax % / Amount",width:110,fixed:true},
		{key:"__inclusive",label:"Inclusive Amount",width:110,fixed:true}, {key:"__other",label:"Other",width:64,fixed:true}, {key:"__remove",label:"×",width:32,fixed:true},
	];
	const itemColumnStorageKey = `sie-item-columns-v2:${frappe.session.user}`;
	const configurableItemColumns = itemFbrDefs.map(([key,label,fieldtype]) => { const defaultPlacement=["custom_item_description","custom_hs_code","custom_fbr_uom"].includes(key)?"row":"details"; return {key,label,fieldtype,width:key==="custom_item_description"?180:(key==="custom_hs_code"||key==="custom_fbr_uom"?50:110),defaultPlacement,placement:defaultPlacement}; });
	let itemColumnPrefs = {};
	try { itemColumnPrefs = JSON.parse(localStorage.getItem(itemColumnStorageKey) || "{}"); } catch(e) { itemColumnPrefs = {}; }
	configurableItemColumns.forEach(c => { const saved=itemColumnPrefs[c.key]||{}; c.width=Math.max(32,Math.min(600,Number(saved.width)||c.width)); c.placement=saved.placement==="details"||saved.placement==="row"?saved.placement:c.defaultPlacement; });
	fixedItemColumns.forEach(c => { const saved=itemColumnPrefs[c.key]||{}; c.width=Math.max(24,Math.min(600,Number(saved.width)||c.width)); });
	function itemColumnDefinitions(){ return [fixedItemColumns[0],fixedItemColumns[1],...configurableItemColumns.filter(c=>c.placement==="row"),...fixedItemColumns.slice(2)]; }
	function renderColumnSettings(){
		const list=root.find(".column-settings-list").empty();
		[...fixedItemColumns,...configurableItemColumns].forEach(c=>{
			const fixed=!!c.fixed, row=$(`<div class="column-setting-row" data-label="${frappe.utils.escape_html(c.label.toLowerCase())}"><strong></strong><label>Width <input class="column-width" type="number" min="24" max="600" step="1"></label><label>Show in <select class="column-placement"><option value="row">Item row</option><option value="details">Details</option></select></label></div>`);
			row.find("strong").text(c.label); row.find(".column-width").val(c.width).attr("data-key",c.key); row.find(".column-placement").val(fixed?"row":c.placement).attr("data-key",c.key).prop("disabled",fixed); row.attr("data-key",c.key); list.append(row);
		}); filterColumnSettings();
	}
	function applyItemDetailPlacement(){configurableItemColumns.forEach(c=>root.find(`[data-item-field="${c.key}"]`).toggle(c.placement==="details"));}
	function filterColumnSettings(){const q=(root.find(".column-settings-search").val()||"").toLowerCase();root.find(".column-setting-row").each((i,e)=>$(e).toggle($(e).attr("data-label").includes(q)));}
	function saveColumnSettings(){
		root.find(".column-setting-row").each((i,e)=>{const row=$(e),key=row.attr("data-key"),width=Math.max(24,Math.min(600,Number(row.find(".column-width").val())||80)),col=[...fixedItemColumns,...configurableItemColumns].find(x=>x.key===key);if(col){col.width=width;if(!col.fixed)col.placement=row.find(".column-placement").val()==="details"?"details":"row";}});
		itemColumnPrefs={};[...fixedItemColumns,...configurableItemColumns].forEach(c=>itemColumnPrefs[c.key]={width:c.width,placement:c.placement||"row"});localStorage.setItem(itemColumnStorageKey,JSON.stringify(itemColumnPrefs));applyItemDetailPlacement();draw();frappe.show_alert({message:"Item column settings saved",indicator:"green"});
	}
	function val(key) { return fields[key].get_value(); }
	const defaultCurrency = frappe.defaults.get_default("currency") || "PKR";
	const invoiceDefaults = { selling_price_list: "Standard Selling", currency: defaultCurrency, sales_team: [] };
	const partyFields = ["customer_name", "customer_group", "territory", "tax_category", "tax_withholding_category", "tax_withholding_group", "customer_address", "address_display", "contact_person", "contact_display", "contact_email", "contact_mobile", "contact_phone", "debit_to", "selling_price_list", "currency", "price_list_currency", "plc_conversion_rate", "conversion_rate", "taxes_and_charges", "payment_terms_template", "due_date", "sales_team"];
	let customerRequest = 0, loadingInvoice = false;
	function setPartyDetails(details = {}) {
		partyFields.forEach(key => { if (details[key] !== undefined) invoiceDefaults[key] = details[key]; });
		invoiceDefaults.selling_price_list = details.selling_price_list || invoiceDefaults.selling_price_list || "Standard Selling";
		invoiceDefaults.currency = details.currency || invoiceDefaults.currency || defaultCurrency;
		if (details.taxes_and_charges !== undefined) fields.taxes_and_charges.set_value(details.taxes_and_charges || "");
		if (details.payment_terms_template !== undefined) fields.payment_terms_template.set_value(details.payment_terms_template || "");
		if (details.due_date) fields.due_date.set_value(details.due_date);
	}
	function loadCustomerDetails() {
		if (loadingInvoice) return;
		const request = ++customerRequest, customer = val("customer"), company = val("company");
		invoiceDefaults.sales_team = [];
		if (!customer) {
			Object.assign(invoiceDefaults, { selling_price_list: "Standard Selling", currency: defaultCurrency, price_list_currency: defaultCurrency, plc_conversion_rate: 1, conversion_rate: 1, taxes_and_charges: "", payment_terms_template: "", territory: "", tax_category: "", tax_withholding_category: "", tax_withholding_group: "", customer_address: "", address_display: "", contact_person: "", contact_display: "", contact_email: "", contact_mobile: "", contact_phone: "", debit_to: "", customer_name: "", customer_group: "", sales_team: [] });
			fields.tax_id.set_value(""); fields.custom_buyer_province.set_value(""); fields.custom_tax_payer_type.set_value("");
			fields.taxes_and_charges.set_value(""); fields.payment_terms_template.set_value(""); fields.due_date.set_value(frappe.datetime.get_today());
			return;
		}
		Object.assign(invoiceDefaults, { selling_price_list: "Standard Selling", currency: defaultCurrency, price_list_currency: defaultCurrency, plc_conversion_rate: 1, conversion_rate: 1, taxes_and_charges: "", payment_terms_template: "", territory: "", tax_category: "", tax_withholding_category: "", tax_withholding_group: "", customer_address: "", address_display: "", contact_person: "", contact_display: "", contact_email: "", contact_mobile: "", contact_phone: "", debit_to: "", customer_name: "", customer_group: "", sales_team: [] });
		fields.tax_id.set_value(""); fields.custom_buyer_province.set_value(""); fields.custom_tax_payer_type.set_value(""); fields.taxes_and_charges.set_value(""); fields.payment_terms_template.set_value("");
		frappe.call({ method: "erpnext.accounts.party.get_party_details", args: { party: customer, party_type: "Customer", company, posting_date: val("posting_date"), price_list: invoiceDefaults.selling_price_list, currency: invoiceDefaults.currency, doctype: "Sales Invoice", fetch_payment_terms_template: 1 }, callback(r) {
			if (request !== customerRequest || customer !== val("customer")) return;
			setPartyDetails(r.message || {});
			frappe.db.get_value("Customer", customer, ["tax_id", "custom_buyer_province", "custom_tax_payer_type"]).then(result => {
				if (request !== customerRequest || customer !== val("customer")) return;
				const d = result.message || {};
				fields.tax_id.set_value(d.tax_id || ""); fields.custom_buyer_province.set_value(d.custom_buyer_province || ""); fields.custom_tax_payer_type.set_value(d.custom_tax_payer_type || "");
			});
		} });
	}
	fields.customer.df.onchange = loadCustomerDetails;
	function loadCompanyCurrency() { if (!val("company") || val("customer")) return; frappe.db.get_value("Company", val("company"), "default_currency").then(r => { const currency = r.message && r.message.default_currency; if (currency) { invoiceDefaults.currency = currency; invoiceDefaults.price_list_currency = currency; } }); }
	fields.company.df.onchange = () => { if (val("customer")) loadCustomerDetails(); else loadCompanyCurrency(); };
	fields.posting_date.df.onchange = () => { if (val("customer")) loadCustomerDetails(); };
	fields.set_warehouse.df.get_query = () => erpnext.queries.warehouse({company: val("company")});
	function applyStockBehavior(syncRows=true) { const enabled=!!cint(val("update_stock")),warehouse=val("set_warehouse");root.find('[data-field="set_warehouse"]').toggle(enabled);if(enabled&&warehouse&&syncRows)rows.forEach(row=>{row.warehouse=warehouse;}); }
	fields.update_stock.df.onchange = () => applyStockBehavior(true);
	fields.set_warehouse.df.onchange = () => { if(val("update_stock"))applyStockBehavior(true); };
	applyStockBehavior(false);
	loadCompanyCurrency();
	function format(n) { return format_currency(n || 0, invoiceDefaults.currency || "PKR"); }
	function loadFlow(name = "", fbr = "", fbrStatus = "Waiting for submission") {
		const cards = [["Sales Order", "—"], ["Delivery Note", "—"], ["Sales Invoice", name || "Not saved"], ["FBR", fbr || fbrStatus]];
		const ribbon = root.find(".flow-ribbon").empty(); cards.forEach(([label, value]) => ribbon.append($(`<div class="flow-card"><span>${label}</span><b>${name && label === "Sales Invoice" ? "1" : fbr && label === "FBR" ? "1" : "0"}</b><small></small></div>`).find("small").text(value).end()));
	}
	function updateActions() {
		root.find(".invoice-title").text(activeName || "New Sales Invoice");
		const erpState=activeDocstatus===1?"submitted":activeDocstatus===2?"cancelled":"draft",erpLabel=activeDocstatus===1?"Submitted":activeDocstatus===2?"Cancelled":"Draft";
		root.find(".erp-status-pill").attr("data-state",erpState).attr("title",`ERPNext status: ${erpLabel}`);
		root.find(".erp-status-pill .status-mark").text(activeDocstatus===1?"✓":activeDocstatus===2?"×":"●");root.find(".erp-status-label").text(erpLabel);
		let fbrState="neutral",fbrLabel="Not sent",fbrMark="—",fbrTitle="This invoice has not been sent to FBR.";
		if(activeFbrNo){fbrState="success";fbrLabel="FBR Sent";fbrMark="✓";fbrTitle=`Accepted by FBR · ${activeFbrNo}`;}
		else if(activeFbrError){fbrState="failed";fbrLabel="FBR Failed";fbrMark="!";fbrTitle=activeFbrError;}
		else if(activeFbrStatus||activeFbrStatusCode){const status=activeFbrStatus||`Status ${activeFbrStatusCode}`;fbrState=/fail|reject|invalid|error/i.test(status)?"failed":"pending";fbrLabel=`FBR ${status}`;fbrMark=fbrState==="failed"?"!":"…";fbrTitle=`FBR response${activeFbrStatusCode?` · Code ${activeFbrStatusCode}`:""}`;}
		else if(activeDocstatus===1){fbrState="pending";fbrMark="○";fbrTitle="Submitted to ERPNext; not yet sent to FBR.";}
		root.find(".fbr-status-pill").attr("data-state",fbrState).attr("title",fbrTitle);root.find(".fbr-status-pill .status-mark").text(fbrMark);root.find(".fbr-status-label").text(fbrLabel);
		root.find(".save-draft,.submit-invoice").toggle(activeDocstatus === 0);
		root.find(".send-fbr").toggle(activeDocstatus === 1 && (!activeFbrNo || !!activeFbrError));
		root.find(".cancel-invoice").toggle(activeDocstatus === 1 && !activeFbrNo);
		root.find(".return-invoice").toggle(activeDocstatus === 1 && !activeIsReturn);
		root.find(".open-native,.print-invoice").toggle(!!activeName);
		root.find(".create-payment").prop("disabled", !(activeName && activeDocstatus === 1 && activeOutstanding > 0)).attr("title", activeName && activeDocstatus === 1 && activeOutstanding > 0 ? "Create a Payment Entry for this invoice" : "Save and submit an invoice with an outstanding balance first");
		root.find(".create-delivery-note").toggle(activeDocstatus === 1 && activeCanDeliver);
		root.find(".flow-stage").text(activeDocstatus === 2 ? "Cancelled" : activeDocstatus === 1 ? (activeFbrNo ? "Submitted · Posted to FBR" : activeFbrError ? "Submitted · FBR retry needed" : "Submitted · To Post to FBR") : activeName ? "Saved · Draft" : "Draft · To Post to FBR");
	}
	function setItemFbrControls(row) {
		syncingItemFields = true;
		itemFbrDefs.forEach(([fieldname]) => itemFbrControls[fieldname].set_value(row[fieldname] ?? ""));
		syncingItemFields = false;
	}
	function refreshFbrItem(row) {
		const requestId = ++fbrRequestIndex;
		fbrRequestSeq.set(row, requestId);
		const amount = flt(row.qty) * flt(row.rate) * (1 - flt(row.discount_percentage) / 100);
		frappe.call({
			method: "fbr_integration.api.get_item_fbr_tax_defaults",
			args: {
				item_code: row.item_code, posting_date: val("posting_date"), uom: row.uom,
				company: val("company"), currency: invoiceDefaults.currency, qty: row.qty, rate: row.rate,
				amount, item_tax_template: row.item_tax_template,
				custom_fbr_tax_profile: row.custom_fbr_tax_profile,
				custom_fbr_tax_calculation_basis: row.custom_fbr_tax_calculation_basis,
				custom_fbr_retail_price: row.custom_fbr_retail_price,
				custom_fbr_fixed_notified_value: row.custom_fbr_fixed_notified_value,
				custom_fbr_taxable_value: row.custom_fbr_taxable_value,
			},
			callback(r) {
				if (fbrRequestSeq.get(row) !== requestId || !rows.includes(row)) return;
				const data = r.message || {};
				const defaults = ["custom_hs_code", "custom_fbr_uom", "custom_sale_type", "custom_sro_schedule_no", "custom_sro_item_sno", "custom_fbr_tax_profile", "custom_fbr_tax_calculation_basis", "custom_fbr_retail_price", "custom_fbr_fixed_notified_value"];
				defaults.forEach(field => { if ((row[field] === undefined || row[field] === null || row[field] === "") && data[field] !== undefined) row[field] = data[field]; });
				["custom_fbr_taxable_value", "custom_sales_tax_rate", "custom_further_tax_rate", "custom_extra_tax_rate", "custom_sales_tax", "custom_further_tax", "custom_extra_tax", "custom_total_tax_amount", "custom_tax_inclusive_amount"].forEach(field => { if (data[field] !== undefined) row[field] = data[field]; });
				if (activeItemRow === row) setItemFbrControls(row);
				draw();
			},
		});
	}
	function draw() {
		const columns=itemColumnDefinitions(), table=root.find(".scroll table"), widths=table.find(".item-column-widths").empty(), header=table.find(".item-header").empty(), body=root.find(".rows").empty(), search=(root.find(".filter").val()||"").toLowerCase(); let net=0, salesTaxTotal=0, furtherTaxTotal=0, extraTaxTotal=0; const salesTaxRates=new Set(), furtherTaxRates=new Set(), extraTaxRates=new Set();
		columns.forEach(c=>{widths.append($(`<col>`).css("width",`${c.width}px`));header.append($(`<th>`).addClass(`column-${c.key.replace(/[^a-z0-9_-]/gi,"-")}`).text(c.label));});
		table.css("min-width",`${Math.max(700,columns.reduce((sum,c)=>sum+c.width,0))}px`);
		rows.forEach((r,i)=>{const amount=flt(r.qty)*flt(r.rate)*(1-flt(r.discount_percentage)/100);net+=amount;salesTaxTotal+=flt(r.custom_sales_tax);furtherTaxTotal+=flt(r.custom_further_tax);extraTaxTotal+=flt(r.custom_extra_tax);if(flt(r.custom_sales_tax_rate)>0)salesTaxRates.add(flt(r.custom_sales_tax_rate,4));if(flt(r.custom_further_tax_rate)>0)furtherTaxRates.add(flt(r.custom_further_tax_rate,4));if(flt(r.custom_extra_tax_rate)>0)extraTaxRates.add(flt(r.custom_extra_tax_rate,4));if(!(r.item_code||"").toLowerCase().includes(search)&&!(r.custom_item_description||"").toLowerCase().includes(search))return;
			const tr=$("<tr></tr>");
			columns.forEach(c=>{
				const td=$("<td></td>").addClass(`column-${c.key.replace(/[^a-z0-9_-]/gi,"-")}`);
				if(c.key==="__row")td.text(i+1);
				else if(c.key==="item_code")td.text(r.item_code||"");
				else if(c.key==="qty"||c.key==="rate"){const input=$(`<input type="number" min="0" step="any">`).val(r[c.key]);input.on("change",()=>{r[c.key]=Math.max(0,flt(input.val()));refreshFbrItem(r);draw();});td.append(input);}
				else if(c.key==="__sales_tax"){const display=[flt(r.custom_sales_tax_rate)?`${flt(r.custom_sales_tax_rate)}%`:"",flt(r.custom_sales_tax)?format(r.custom_sales_tax):""].filter(Boolean).join(" · ");td.addClass("right").text(display||"—");}
				else if(c.key==="__amount")td.addClass("right").text(format(amount));
				else if(c.key==="__inclusive")td.addClass("right").text(flt(r.custom_tax_inclusive_amount)?format(r.custom_tax_inclusive_amount):"—");
				else if(c.key==="__other"){const open=activeItemRow===r&&!root.find(".fbr-item-editor").prop("hidden"),button=$(`<button type="button" class="edit-fbr-row"></button>`).text(open?"×":"Details").toggleClass("is-open",open).attr("aria-label",open?"Close item details":"Open item details");button.on("click",()=>{if(activeItemRow===r&&!root.find(".fbr-item-editor").prop("hidden")){activeItemRow=null;root.find(".fbr-item-editor").prop("hidden",true);}else{activeItemRow=r;root.find(".fbr-item-summary").text(`FBR details · ${r.item_code}`);root.find(".fbr-item-editor").prop("hidden",false);setItemFbrControls(r);}draw();});td.append(button);}
				else if(c.key==="__remove"){const button=$(`<button type="button" class="remove-row">×</button>`).attr("aria-label","Remove item");button.on("click",()=>{if(activeItemRow===r){activeItemRow=null;root.find(".fbr-item-editor").prop("hidden",true);}rows.splice(i,1);draw();});td.append(button);}
				else if(c.key==="custom_item_description"){const input=$(`<input type="text" class="row-description">`).val(r.custom_item_description||"").attr("aria-label","Item Description");input.on("change",()=>{r.custom_item_description=input.val();});td.append(input);}
				else {const value=r[c.key];td.text(value==null||value===""?"—":c.fieldtype==="Percent"?`${flt(value)}%`:value);}
				tr.append(td);
			});body.append(tr);
		});
		root.find(".net").text(format(net));root.find(".breakdown-sales-tax").text(format(salesTaxTotal));root.find(".breakdown-further-tax").text(format(furtherTaxTotal));root.find(".breakdown-extra-tax").text(format(extraTaxTotal));const rateText=rates=>{const values=[...rates].sort((a,b)=>a-b);return values.length?`(${values.map(rate=>`${rate}%`).join(", ")})`:"";};root.find(".breakdown-sales-tax-rate").text(rateText(salesTaxRates));root.find(".breakdown-further-tax-rate").text(rateText(furtherTaxRates));root.find(".breakdown-extra-tax-rate").text(rateText(extraTaxRates));root.find(".top-total").text(format(net));root.find(".item-count").text(`${rows.length} Items`);root.find(".grand-value").text("Calculated on submit");
	}

	function addRow(event) {
		event.preventDefault(); const code = val("new_item"); if (!code) return frappe.msgprint("Select an Item Code first.");
		frappe.call({ method: "erpnext.stock.get_item_details.get_item_details", args: { ctx: { item_code: code, company: val("company"), customer: val("customer"), selling_price_list: invoiceDefaults.selling_price_list, currency: invoiceDefaults.currency, price_list_currency: invoiceDefaults.price_list_currency || invoiceDefaults.currency, plc_conversion_rate: invoiceDefaults.plc_conversion_rate || 1, conversion_rate: invoiceDefaults.conversion_rate || 1, doctype: "Sales Invoice", posting_date: val("posting_date"), qty: val("new_qty") || 1, warehouse: val("set_warehouse") } }, callback(r) {
			const d = r.message || {}, fetchedRate = flt(d.rate) || flt(d.price_list_rate), row = { item_code: code, item_name: d.item_name || code, custom_item_description: d.custom_item_description || d.description || d.item_description || "", uom: d.uom || d.stock_uom || "", qty: flt(val("new_qty")) || 1, rate: flt(val("new_rate")) || fetchedRate, discount_percentage: 0, item_tax_template: d.item_tax_template || "", warehouse: val("update_stock") ? (val("set_warehouse") || d.warehouse || "") : (d.warehouse || "") };
			fields.new_rate.set_value(fetchedRate); rows.push(row); fields.new_item.set_value(""); fields.new_qty.set_value(1); fields.new_rate.set_value(0); draw(); refreshFbrItem(row);
		} });
	}
	function values() { return { ...invoiceDefaults, company: val("company"), customer: val("customer"), posting_date: val("posting_date"), due_date: val("due_date"), update_stock: cint(val("update_stock")), set_warehouse: val("set_warehouse"), taxes_and_charges: val("taxes_and_charges") || invoiceDefaults.taxes_and_charges || "", tax_id: val("tax_id"), custom_invoice_type: val("custom_invoice_type"), custom_scenario_detail: val("custom_scenario_detail"), custom_tax_payer_type: val("custom_tax_payer_type"), custom_buyer_province: val("custom_buyer_province"), po_no: val("po_no"), po_date: val("po_date"), payment_terms_template: val("payment_terms_template") || invoiceDefaults.payment_terms_template || "", remarks: val("remarks") }; }
	function showResult(message, error = false) { root.find(".result").prop("hidden", false).html($(`<div class="${error ? "result-warn" : "result-ok"}"></div>`).text(message)); }
	function updateInvoiceCodes(name=activeName){
		const qr=root.find(".fbr-invoice-qr"),barcode=root.find(".erp-invoice-barcode");
		if(!name){root.find(".fbr-code-card").removeClass("has-qr");qr.attr("src","").prop("hidden",true);barcode.attr("src","").prop("hidden",true);root.find(".fbr-code-number").text("Available after FBR posting");root.find(".erp-code-number").text("Save invoice to generate");return;}
		frappe.call({method:`${API}.get_invoice_codes`,args:{name},callback(r){if(name!==activeName||!r.message)return;const d=r.message;root.find(".fbr-code-card").toggleClass("has-qr",!!d.fbr_qr_data_url);qr.attr("src",d.fbr_qr_data_url||"").prop("hidden",!d.fbr_qr_data_url);barcode.attr("src",d.erp_barcode_data_url||"").prop("hidden",!d.erp_barcode_data_url);root.find(".fbr-code-number").text(d.fbr_invoice_no||"Available after FBR posting");root.find(".erp-code-number").text(d.name||name);}});
	}
	function updateFromSummary(doc) {
		activeName = doc.name || activeName; activeDocstatus = Number(doc.docstatus || 0); activeFbrNo = doc.fbr_invoice_no || ""; activeFbrStatus = doc.fbr_status || ""; activeFbrStatusCode = doc.fbr_status_code || ""; activeFbrError = doc.fbr_error || ""; activeIsReturn = !!doc.is_return; activeOutstanding = flt(doc.outstanding_amount); activeCanDeliver = !!doc.can_create_delivery_note;
		root.find(".net").text(format(doc.net_total)); root.find(".tax").text(format(doc.total_taxes_and_charges)); root.find(".grand-value").text(format(doc.grand_total)); root.find(".top-total").text(format(doc.grand_total));
		updateActions(); loadFlow(activeName, activeFbrNo, activeFbrError ? "FBR Error" : doc.fbr_status || "Waiting for submission"); updateInvoiceCodes(activeName);
	}
	function loadInvoice(name) {
		frappe.call({ method: `${API}.get_sales_invoice`, args: { name }, freeze: true, freeze_message: "Loading Sales Invoice…", callback(r) {
			if (!r.message) return; const doc = r.message; activeName = doc.name; activeDocstatus = Number(doc.docstatus || 0); activeFbrNo = doc.fbr_invoice_no || ""; activeFbrStatus = doc.fbr_status || ""; activeFbrStatusCode = doc.fbr_status_code || ""; activeFbrError = doc.fbr_error || ""; activeIsReturn = !!doc.is_return; activeOutstanding = flt(doc.outstanding_amount); activeCanDeliver = !!doc.can_create_delivery_note; activeItemRow = null; root.find(".fbr-item-editor").prop("hidden", true).prop("open", false);
			Object.assign(invoiceDefaults, Object.fromEntries(partyFields.filter(key => doc.values && doc.values[key] !== undefined).map(key => [key, doc.values[key]])));
			loadingInvoice = true;
			Object.entries(doc.values || {}).forEach(([key, value]) => { if (fields[key]) fields[key].set_value(value || ""); });
			loadingInvoice = false;
			rows.splice(0, rows.length, ...(doc.items || []).map(row => ({ ...row, item_name: row.item_name || row.item_code, uom: row.uom || row.stock_uom || "", discount_percentage: flt(row.discount_percentage) })));
			applyStockBehavior(false);
			root.find(".invoice-finder").prop("hidden", true); root.find(".result").empty(); root.find(".filter").val(""); draw(); updateFromSummary(doc); updateInvoiceCodes(activeName);
			const fbrText = doc.fbr_error ? `FBR error: ${doc.fbr_error}` : doc.fbr_invoice_no ? `FBR accepted: ${doc.fbr_invoice_no}` : doc.fbr_status || "Not sent to FBR";
			showResult(`${doc.name} · ${doc.status || "Draft"} · ${format(doc.grand_total)} · ${fbrText}`, !!doc.fbr_error);
			if (doc.fbr_response) { const detail = $(`<details class="fbr-response"><summary>View FBR response</summary><pre></pre></details>`); detail.find("pre").text(doc.fbr_response); root.find(".result").append(detail); }
		} });
	}
	function refreshInvoices() {
		frappe.call({ method: `${API}.get_sales_invoice_list`, args: { search: root.find(".invoice-search").val(), docstatus: root.find(".invoice-status").val(), limit: 100 }, callback(r) {
			const body = root.find(".invoice-list-rows").empty(); (r.message || []).forEach(doc => {
				const tr = $(`<tr tabindex="0"><td></td><td></td><td></td><td></td><td></td><td class="right"></td></tr>`);
				tr.children().eq(0).text(doc.name); tr.children().eq(1).text(doc.customer_name || doc.customer || ""); tr.children().eq(2).text(doc.posting_date || ""); tr.children().eq(3).text(doc.docstatus === 0 ? "Draft" : doc.docstatus === 1 ? "Submitted" : "Cancelled"); tr.children().eq(4).text(doc.custom_fbr_invoice_error || doc.custom_fbr_invoice_status || (doc.custom_fbr_invoice_no ? "Accepted" : "Not sent")); tr.children().eq(5).text(format_currency(doc.grand_total, doc.currency)); tr.on("click keypress", e => { if (e.type === "click" || e.key === "Enter") loadInvoice(doc.name); }); body.append(tr);
			});
		} });
	}
	function saveDraft(callback) {
		if (!rows.length) return frappe.msgprint("Add at least one item first.");
		if (val("update_stock") && !val("set_warehouse")) return frappe.msgprint("Select a warehouse when Update Stock is enabled.");
		frappe.call({ method: `${API}.save_sales_invoice`, args: { values: values(), items: rows, name: activeName || null }, freeze: true, freeze_message: "Saving Sales Invoice…", callback(r) {
			if (!r.message) return; updateFromSummary(r.message); showResult(`Draft ${r.message.name} saved · ${format(r.message.grand_total)}`); frappe.show_alert({ message: `Draft ${r.message.name} saved`, indicator: "green" }); if (callback) callback(r.message);
		} });
	}
	function submitInvoice() {
		if (activeDocstatus !== 0) return frappe.msgprint("Only a draft invoice can be submitted.");
		saveDraft(saved => frappe.call({ method: `${API}.submit_sales_invoice`, args: { name: saved.name }, freeze: true, freeze_message: "Submitting Sales Invoice…", callback(r) { if (r.message) loadInvoice(saved.name); } }));
	}
	function sendToFBR() {
		if (!activeName || activeDocstatus !== 1) return frappe.msgprint("Save and submit this invoice before sending it to FBR.");
		frappe.call({ method: `${API}.send_sales_invoice_to_fbr`, args: { name: activeName }, freeze: true, freeze_message: "Sending invoice to FBR…", callback(r) {
			if (!r.message) return; const result = r.message, doc = result.invoice; if (doc) updateFromSummary(doc);
			updateInvoiceCodes(activeName);
			const fbrResult=result.result||{}, error=result.fbr_error||(doc&&doc.fbr_error), invoiceNo=fbrResult.invoice_no||(doc&&doc.fbr_invoice_no)||"";
			const successMessage=fbrResult.success?`Sales Invoice ${activeName} sent successfully to FBR${invoiceNo?`. FBR Invoice No: ${invoiceNo}`:"."}`:fbrResult.already_sent?`Sales Invoice ${activeName} was already sent successfully to FBR${invoiceNo?`. FBR Invoice No: ${invoiceNo}`:"."}`:"";
			showResult(error?`FBR posting failed: ${error}`:successMessage||`FBR response: ${invoiceNo||"Request completed"}`,!!error);
			if (doc && doc.fbr_response) { const detail = $(`<details class="fbr-response"><summary>View FBR response</summary><pre></pre></details>`); detail.find("pre").text(doc.fbr_response); root.find(".result").append(detail); }
		} });
	}
	function cancelInvoice() {
		if (!activeName) return;
		frappe.confirm(`Cancel Sales Invoice ${activeName}? This is only available before an FBR invoice number is issued.`, () => frappe.call({ method: `${API}.cancel_sales_invoice`, args: { name: activeName }, callback(r) { if (r.message) { updateFromSummary(r.message); showResult(`${activeName} cancelled.`); } } }));
	}
	function makeReturn() {
		if (!activeName) return;
		frappe.confirm(`Create a return / credit note against ${activeName}?`, () => frappe.call({ method: `${API}.create_return_sales_invoice`, args: { name: activeName }, freeze: true, freeze_message: "Creating return invoice…", callback(r) { if (r.message) loadInvoice(r.message.name); } }));
	}
	function openMappedDoc(method, args, doctype) {
		frappe.call({ method, args, freeze: true, freeze_message: `Preparing ${doctype}…`, callback(r) { if (!r.message) return; frappe.model.sync(r.message); frappe.set_route("Form", doctype, r.message.name); } });
	}
	root.find(".item-entry").on("submit", addRow); root.find(".filter").on("input", draw);
	root.find(".column-settings-toggle").on("click",()=>{const panel=root.find(".column-settings-panel"),open=panel.prop("hidden");if(open){renderColumnSettings();panel.prop("hidden",false);root.find(".column-settings-toggle").attr("aria-expanded","true");root.find(".column-settings-search").trigger("focus");}else{panel.prop("hidden",true);root.find(".column-settings-toggle").attr("aria-expanded","false");}});root.find(".column-settings-search").on("input",filterColumnSettings);root.find(".save-column-settings").on("click",saveColumnSettings);root.find(".close-column-settings").on("click",()=>{root.find(".column-settings-panel").prop("hidden",true);root.find(".column-settings-toggle").attr("aria-expanded","false");});root.find(".column-settings-search").on("keydown",e=>{if(e.key==="Escape"){root.find(".column-settings-panel").prop("hidden",true);root.find(".column-settings-toggle").attr("aria-expanded","false");}});
	root.find(".close-fbr-editor").on("click", () => { activeItemRow = null; root.find(".fbr-item-editor").prop("hidden", true); draw(); });
	root.find(".toggle-side").on("click", function () { const hidden = root.find(".workspace").toggleClass("hide-side").hasClass("hide-side"); $(this).attr("aria-expanded", String(!hidden)).text(hidden ? "☰ Show sidebar" : "☰ Hide sidebar"); });
	root.find(".new-invoice").on("click", () => { activeName = ""; activeDocstatus = 0; activeFbrNo = ""; activeFbrStatus = ""; activeFbrStatusCode = ""; activeFbrError = ""; activeIsReturn = false; activeOutstanding = 0; activeCanDeliver = false; activeItemRow = null; customerRequest++; Object.assign(invoiceDefaults, { selling_price_list: "Standard Selling", currency: defaultCurrency, price_list_currency: defaultCurrency, plc_conversion_rate: 1, conversion_rate: 1, sales_team: [] }); root.find(".fbr-item-editor").prop("hidden", true); updateInvoiceCodes(""); rows.splice(0); Object.entries({ company: frappe.defaults.get_user_default("Company") || "", customer: "", posting_date: frappe.datetime.get_today(), due_date: frappe.datetime.get_today(), update_stock: 0, set_warehouse: "", taxes_and_charges: "", tax_id: "", custom_invoice_type: "", custom_scenario_detail: "", custom_tax_payer_type: "", custom_buyer_province: "", po_no: "", po_date: "", payment_terms_template: "", remarks: "" }).forEach(([key, value]) => fields[key].set_value(value)); applyStockBehavior(false); root.find(".result,.invoice-finder").empty().prop("hidden", true); root.find(".tax").text("Save invoice to calculate"); root.find(".net").text(format(0)); root.find(".grand-value").text("Calculated on submit"); root.find(".submit-invoice").prop("disabled", false); updateActions(); draw(); loadFlow(); });
	root.find(".open-invoice").on("click", () => { root.find(".invoice-finder").prop("hidden", false); refreshInvoices(); });
	root.find(".invoice-status-page").on("click", () => frappe.set_route("sales-invoice-status"));
	root.find(".refresh-invoices").on("click", refreshInvoices); root.find(".close-invoice-list").on("click", () => root.find(".invoice-finder").prop("hidden", true)); root.find(".invoice-search").on("keydown", e => { if (e.key === "Enter") refreshInvoices(); }); root.find(".invoice-status").on("change", refreshInvoices);
	root.find(".save-draft").on("click", () => saveDraft()); root.find(".submit-invoice").on("click", () => frappe.confirm("Save changes and submit this Sales Invoice to the ledger? You can send it to FBR using the separate Send to FBR action.", submitInvoice));
	root.find(".send-fbr").on("click", sendToFBR); root.find(".cancel-invoice").on("click", cancelInvoice); root.find(".return-invoice").on("click", makeReturn);
	root.find(".open-native").on("click", () => activeName && frappe.set_route("Form", "Sales Invoice", activeName));
	root.find(".print-invoice").on("click", () => { if (!activeName) return frappe.msgprint("Save the Sales Invoice before printing."); const query=new URLSearchParams({doctype:"Sales Invoice",name:activeName,format:"Standard",trigger_print:"1"}); window.open(`/printview?${query.toString()}`,"_blank","noopener"); });
	root.find(".create-payment").on("click", () => { if (!(activeName && activeDocstatus === 1 && activeOutstanding > 0)) return frappe.msgprint("Open a submitted Sales Invoice with an outstanding balance to create a Payment Entry."); openMappedDoc("erpnext.accounts.doctype.payment_entry.payment_entry.get_payment_entry", { dt: "Sales Invoice", dn: activeName }, "Payment Entry"); });
	root.find(".create-delivery-note").on("click", () => activeName && openMappedDoc("erpnext.accounts.doctype.sales_invoice.sales_invoice.make_delivery_note", { source_name: activeName }, "Delivery Note"));
	const palettes = {"Mint Green":["#e2f3e8","#ffffff","#24483a","#91c6a7","#e5f3ea","#16864c"],"Odoo Purple":["#f0eaf2","#ffffff","#413348","#c9b5ce","#eee4ef","#875a7b"],"Ocean Blue":["#e8f1fb","#ffffff","#233e59","#abc4df","#e3edf9","#2168b2"],"Graphite":["#20252d","#303741","#e4eaf2","#505b6a","#3b4654","#527fbd"],"Amber":["#fff4df","#ffffff","#66451f","#e1c79b","#f9ebd2","#a66012"],"Classic Gray":["#eef0f3","#ffffff","#303846","#c4cad3","#e7eaf0","#526174"]};
	const theme = root.find(".theme"), keys = ["bg","surface","text","border","soft","accent"];
	Object.keys(palettes).forEach(k => theme.append(new Option(k, k)));
	function applyTheme() {
		const pageRoot = root.find(".sie")[0], palette = palettes[theme.val()];
		if (!pageRoot || !palette) return;
		palette.forEach((value, i) => pageRoot.style.setProperty(`--${keys[i]}`, value));
		pageRoot.dataset.theme = theme.val();
		localStorage.setItem("soe-theme-v3", theme.val());
	}
	theme.val(localStorage.getItem("soe-theme-v3") || "Odoo Purple"); if (!palettes[theme.val()]) theme.val("Odoo Purple"); theme.on("change", applyTheme); applyTheme();
	const density = root.find(".density"); density.val(localStorage.getItem("soe-density") || "Compact");
	function applyDensity() { root.toggleClass("dense", density.val() === "Ultra compact").toggleClass("comfortable", density.val() === "Comfortable"); localStorage.setItem("soe-density", density.val()); }
	density.on("change", applyDensity); applyDensity(); applyItemDetailPlacement(); renderColumnSettings(); updateActions(); loadFlow(); draw();
};
