app_name = "fbr_integration"
app_title = "FBR Integration"
app_publisher = "Taimoor"
app_description = "FBR Digital Invoice Integration"
app_email = "tymuur@outlook.com"
app_license = "MIT"

# Apps launcher entry. Desktop Icon link is corrected per major via compat.workspace_route().
add_to_apps_screen = [
	{
		"name": "fbr_integration",
		"logo": "/assets/fbr_integration/images/fbr/DI_invoicing.png",
		"title": "FBR Integration",
		"route": "/app/fbr-pakistan",
	}
]

extend_bootinfo = "fbr_integration.compat.boot_session"

# Auto-send is gated in after_submit_invoice via FBR Invoice Settings
# (POS on by default; all SI optional). Manual Send to FBR always available.

doc_events = {
	"Sales Invoice": {
		"before_validate": [
			"fbr_integration.fbr_tax_calculation.disable_update_stock_for_delivery_note_invoice",
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.gate_pos_tax_withholding",
		],
		"validate": [
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.sync_sales_invoice_master_defaults",
			"fbr_integration.territory_sync.sync_invoice_territory_from_buyer_province",
			"fbr_integration.fbr_tax_calculation.sync_item_apply_tds_with_parent",
			"fbr_integration.fbr_tax_calculation.calculate_fbr_tax",
			"fbr_integration.fbr_api.enforce_return_invoice_type",
			"fbr_integration.submitted_invoice_tax_edits.validate_tax_edit_after_submit",
		],
		"before_save": [
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.restore_submitted_sales_tax_rows",
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.sync_sales_invoice_master_defaults",
			"fbr_integration.territory_sync.sync_invoice_territory_from_buyer_province",
			"fbr_integration.fbr_tax_calculation.sync_item_apply_tds_with_parent",
			"fbr_integration.fbr_tax_calculation.calculate_fbr_tax",
			"fbr_integration.fbr_api.enforce_return_invoice_type",
		],
		"before_submit": [
			"fbr_integration.taxation.validation.validate_fbr_invoice_for_submission",
		],
		"on_submit": "fbr_integration.fbr_api.after_submit_invoice",
		"before_update_after_submit": "fbr_integration.submitted_invoice_tax_edits.prepare_tax_edit_after_submit",
		"on_update_after_submit": "fbr_integration.submitted_invoice_tax_edits.repost_after_tax_edit",
	},
	"POS Invoice": {
		"before_validate": [
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.gate_pos_tax_withholding",
		],
		"validate": [
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.sync_sales_invoice_master_defaults",
			"fbr_integration.territory_sync.sync_invoice_territory_from_buyer_province",
			"fbr_integration.fbr_tax_calculation.sync_item_apply_tds_with_parent",
			"fbr_integration.fbr_tax_calculation.calculate_fbr_tax",
			"fbr_integration.fbr_api.enforce_return_invoice_type",
		],
		"before_save": [
			"fbr_integration.fbr_tax_calculation.ensure_pos_flag",
			"fbr_integration.fbr_tax_calculation.sync_return_source_invoice_no",
			"fbr_integration.fbr_tax_calculation.sync_sales_invoice_master_defaults",
			"fbr_integration.territory_sync.sync_invoice_territory_from_buyer_province",
			"fbr_integration.fbr_tax_calculation.sync_item_apply_tds_with_parent",
			"fbr_integration.fbr_tax_calculation.calculate_fbr_tax",
			"fbr_integration.fbr_api.enforce_return_invoice_type",
		],
		"before_submit": [
			"fbr_integration.taxation.validation.validate_fbr_invoice_for_submission",
		],
		"on_submit": "fbr_integration.fbr_api.after_submit_invoice",
	},
	"Buyer Province": {
		"after_insert": "fbr_integration.territory_sync.on_buyer_province_update",
		"on_update": "fbr_integration.territory_sync.on_buyer_province_update",
	},
	"Company": {
		"on_update": "fbr_integration.tax_masters.seed_company_tax_masters",
	},
}

# Sales Invoice UI: live tax + send button + QR/barcode rendering
doctype_js = {
	"Sales Invoice": "public/js/sales_invoice_fbr.js",
	"POS Invoice": "public/js/sales_invoice_fbr.js",
	"FBR Invoice Settings": "public/js/fbr_invoice_settings.js",
	"FBR Payload Field Mapping": [
		"public/js/fbr_payload_field_mapping.js",
		"public/js/fbr_payload_reference.js",
	],
	"FBR Payload Field": "public/js/fbr_payload_reference.js",
	"FBR Payload Source Field": "public/js/fbr_payload_reference.js",
}

doctype_list_js = {
	"FBR Payload Field Mapping": [
		"public/js/fbr_payload_reference.js",
		"public/js/fbr_payload_reference_list.js",
	],
	"FBR Payload Field": [
		"public/js/fbr_payload_reference.js",
		"public/js/fbr_payload_reference_list.js",
	],
	"FBR Payload Source Field": [
		"public/js/fbr_payload_reference.js",
		"public/js/fbr_payload_reference_list.js",
	],
}

# Purple button CSS + dual desk route helper
app_include_css = ["/assets/fbr_integration/css/fbr.css"]
app_include_js = ["/assets/fbr_integration/js/fbr_desk.js"]

# POS screen: FBR success dialog + summary card / Send to FBR
page_js = {"point-of-sale": "public/js/pos_fbr.js"}

# Stock XPOS (/xpos from any vendor): overlay UI + receipt FBR block
after_request = ["fbr_integration.xpos_bridge.inject_xpos_bridge"]
jinja = {
	"methods": [
		"fbr_integration.xpos_bridge.fbr_invoice_no",
		"fbr_integration.xpos_bridge.fbr_pos_receipt_block",
	]
}

after_install = "fbr_integration.install.after_install"
before_uninstall = "fbr_integration.install.before_uninstall"

# Desk nav every migrate; heavy master syncs only when FBR_SYNC_VERSION changes.
after_migrate = ["fbr_integration.migrate_tasks.run_after_migrate"]

# Fixtures: ship custom fields + print formats + reports + workspace/dashboard (recommended)
fixtures = [
	{"dt": "Module Def", "filters": [["module_name", "=", "FBR Integration"]]},
	{
		"dt": "Custom Field",
		"filters": [
			[
				"dt",
				"in",
				[
					"Sales Invoice",
					"Sales Invoice Item",
					"Delivery Note",
					"Delivery Note Item",
					"Customer",
					"Item",
					"Item Tax Template",
				],
			]
		],
	},
	{
		"dt": "Property Setter",
		"filters": [
			[
				"doc_type",
				"in",
				[
					"Sales Invoice",
					"Sales Invoice Item",
					"Sales Taxes and Charges",
					"Payment Schedule",
					"Delivery Note",
					"Delivery Note Item",
				],
			]
		],
	},
	{"dt": "Print Format", "filters": [["module", "=", "FBR Integration"]]},
	{
		"dt": "Report",
		"filters": [
			[
				"name",
				"in",
				[
					"Consumption Report",
					"FBR Expenses Detail",
					"FBR Expenses GL Dynamic",
					"FBR Item Wise",
					"FBR Purchases Detail",
					"FBR Sales Detail",
					"FBR Sales Summary",
					"Sales by Item",
					"Sales by item Group",
					"Sales Invoices Detail Report",
					"Sales Trend Analysis Report",
					"Stock Report",
					"Supplier Wise Purchases Detail",
					"Sales Invoice Summary",
					"Purchase Receipts Summary",
					"Purchase Invoice Summary",
					"FBR POS Order History",
					"FBR POS Sales Summary",
					"FBR POS Item Wise",
					"FBR POS Closing Summary",
				],
			]
		],
	},
	{"dt": "Workspace", "filters": [["name", "in", ["FBR Pakistan"]]]},
	{"dt": "Custom HTML Block", "filters": [["name", "in", ["FBR Fiscal Year KPI Summary"]]]},
	{"dt": "Dashboard", "filters": [["module", "=", "FBR Integration"]]},
	# Master / seed data — auto-imported on bench migrate
	{"dt": "Buyer Province", "filters": [["name", "!=", ""]]},
	{"dt": "FBR UOM", "filters": [["name", "!=", ""]]},
	{"dt": "Invoice Type", "filters": [["name", "!=", ""]]},
	{"dt": "Sale Type", "filters": [["name", "!=", ""]]},
	{"dt": "Tax Payer Type", "filters": [["name", "!=", ""]]},
	{"dt": "Scenario ID", "filters": [["name", "!=", ""]]},
	{"dt": "SRO Schedule No", "filters": [["name", "!=", ""]]},
	{"dt": "SRO Item SNo", "filters": [["name", "!=", ""]]},
	{"dt": "HS Code", "filters": [["name", "!=", ""]]},
	# Input Tax and Output Tax only. Item Tax Template and Tax Withholding
	# Category are company-specific, so they are seeded in tax_masters.py.
	{"dt": "Tax Category", "filters": [["name", "in", ["Input Tax", "Output Tax"]]]},
]
