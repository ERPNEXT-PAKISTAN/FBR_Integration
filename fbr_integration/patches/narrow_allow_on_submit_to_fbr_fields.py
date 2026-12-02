"""Keep post-submit edits limited to FBR response and tax configuration fields."""

import frappe

# Core fields previously forced allow_on_submit — remove those Property Setters.
CORE_DOCFIELD_SETTERS = [
	("Sales Invoice", "customer"),
	("Sales Invoice", "posting_date"),
	("Sales Invoice", "tc_name"),
	("Sales Invoice", "terms"),
	("Sales Invoice", "debit_to"),
	("Sales Invoice", "territory"),
	("Sales Invoice", "customer_address"),
	("Sales Invoice", "total_qty"),
	("Sales Invoice", "base_total"),
	("Sales Invoice", "base_net_total"),
	("Sales Invoice", "total"),
	("Sales Invoice", "net_total"),
	("Sales Invoice", "other_charges_calculation"),
	("Sales Invoice Item", "qty"),
	("Sales Invoice Item", "rate"),
	("Sales Invoice Item", "amount"),
	("Sales Invoice Item", "base_rate"),
	("Sales Invoice Item", "base_amount"),
	("Sales Invoice Item", "net_rate"),
	("Sales Invoice Item", "net_amount"),
	("Sales Invoice Item", "base_net_rate"),
	("Sales Invoice Item", "base_net_amount"),
	("Sales Invoice Item", "stock_qty"),
	("Sales Invoice Item", "stock_uom_rate"),
	("Sales Invoice Item", "item_tax_rate"),
	("Sales Invoice Item", "discount_percentage"),
	("Sales Invoice Item", "discount_amount"),
]

# FBR fields that still need post-submit updates after FBR response.
FBR_ALLOW_ON_SUBMIT = {
	"Sales Invoice": [
		"custom_fbr_digital_invoice_response",
		"custom_fbr_integration_type",
		"custom_fbr_invoice_status",
		"custom_fbr_invoice_status_code",
		"custom_fbr_invoice_error",
		"custom_fbr_invoice_error_code",
		"custom_fbr_submission_time",
		"custom_fbr_invoice_no",
		"custom_fbr_invoice_item_no",
		"custom_fbr_invoice_statuses",
		"custom_fbr_qr_code",
		"custom_qr_code",
		"custom_fbr_responsed",
		"custom_fbr_response",
	],
}

# Tax inputs used to correct a submitted invoice. Amounts and calculated tax
# rows remain read-only; the invoice recalculates them from these inputs.
TAX_ALLOW_ON_SUBMIT = {
	"Sales Invoice": [
		"tax_category",
		"taxes_and_charges",
		"items",
		"taxes",
		"apply_tds",
		"tax_withholding_group",
		"base_total_taxes_and_charges",
		"total_taxes_and_charges",
		"base_grand_total",
		"grand_total",
		"rounding_adjustment",
		"base_rounding_adjustment",
		"rounded_total",
		"base_rounded_total",
		"outstanding_amount",
		"in_words",
		"base_in_words",
	],
	"Sales Invoice Item": ["item_tax_template", "apply_tds", "tax_withholding_category"],
	"Sales Taxes and Charges": [
		"charge_type",
		"account_head",
		"account_currency",
		"description",
		"rate",
		"tax_amount",
		"base_tax_amount",
		"tax_amount_after_discount_amount",
		"base_tax_amount_after_discount_amount",
		"total",
		"base_total",
		"row_id",
		"included_in_print_rate",
		"included_in_paid_amount",
		"dont_recompute_tax",
		"item_wise_tax_detail",
		"cost_center",
		"project",
	],
}


def execute():
	for doctype, fieldname in CORE_DOCFIELD_SETTERS:
		name = f"{doctype}-{fieldname}-allow_on_submit"
		if frappe.db.exists("Property Setter", name):
			frappe.delete_doc("Property Setter", name, ignore_permissions=True, force=1)

	for doctype, fields in FBR_ALLOW_ON_SUBMIT.items():
		for fieldname in fields:
			_ensure_custom_allow_on_submit(doctype, fieldname)

	for doctype, fields in TAX_ALLOW_ON_SUBMIT.items():
		for fieldname in fields:
			_ensure_allow_on_submit(doctype, fieldname)
	_ensure_computed_custom_tax_fields_read_only()

	_ensure_sales_invoice_repost_allowed()

	frappe.clear_cache(doctype="Sales Invoice")
	frappe.clear_cache(doctype="Sales Invoice Item")
	frappe.clear_cache(doctype="Sales Taxes and Charges")


def _ensure_custom_allow_on_submit(doctype, fieldname):
	if not frappe.db.exists("Custom Field", {"dt": doctype, "fieldname": fieldname}):
		return

	name = f"{doctype}-{fieldname}-allow_on_submit"
	values = {
		"doctype": "Property Setter",
		"name": name,
		"doctype_or_field": "DocField",
		"doc_type": doctype,
		"field_name": fieldname,
		"property": "allow_on_submit",
		"property_type": "Check",
		"value": "1",
		"is_system_generated": 1,
	}
	if frappe.db.exists("Property Setter", name):
		doc = frappe.get_doc("Property Setter", name)
		doc.update(values)
		doc.save(ignore_permissions=True)
	else:
		# Custom Field property is better set on the Custom Field itself
		cf_name = frappe.db.get_value("Custom Field", {"dt": doctype, "fieldname": fieldname}, "name")
		if cf_name:
			frappe.db.set_value("Custom Field", cf_name, "allow_on_submit", 1)


def _ensure_allow_on_submit(doctype, fieldname):
	"""Create/update the DocField Property Setter for a core ERPNext field."""
	if not frappe.get_meta(doctype).has_field(fieldname):
		return

	name = f"{doctype}-{fieldname}-allow_on_submit"
	values = {
		"doctype": "Property Setter",
		"name": name,
		"doctype_or_field": "DocField",
		"doc_type": doctype,
		"field_name": fieldname,
		"property": "allow_on_submit",
		"property_type": "Check",
		"value": "1",
		"is_system_generated": 1,
	}
	if frappe.db.exists("Property Setter", name):
		doc = frappe.get_doc("Property Setter", name)
		doc.update(values)
		doc.save(ignore_permissions=True)
	else:
		frappe.get_doc(values).insert(ignore_permissions=True)


def _ensure_sales_invoice_repost_allowed():
	"""ERPNext must permit SI reposts before submitted tax changes can be saved."""
	if not frappe.get_meta("Accounts Settings").has_field("repost_allowed_types"):
		return

	settings = frappe.get_single("Accounts Settings")
	if any(row.document_type == "Sales Invoice" for row in settings.get("repost_allowed_types") or []):
		return

	settings.append("repost_allowed_types", {"document_type": "Sales Invoice"})
	settings.save(ignore_permissions=True)


def _ensure_computed_custom_tax_fields_read_only():
	"""Keep calculated FBR tax outputs non-editable while allowing recalculation."""
	fields = {
		"Sales Invoice Item": [
			"custom_fbr_taxable_value",
			"custom_sales_tax_rate",
			"custom_further_tax_rate",
			"custom_extra_tax_rate",
			"custom_sales_tax_withheld_rate",
			"custom_sales_tax",
			"custom_further_tax",
			"custom_extra_tax",
			"custom_sales_tax_withheld_at_source",
			"custom_total_tax_amount",
			"custom_tax_inclusive_amount",
			"custom_withholding_income_tax_applicable",
			"custom_withholding_income_tax_section",
		],
		"Sales Invoice": ["custom_sales_tax_withheld_at_source"],
	}
	for doctype, fieldnames in fields.items():
		for fieldname in fieldnames:
			custom_field = frappe.db.get_value(
				"Custom Field", {"dt": doctype, "fieldname": fieldname}, "name"
			)
			if custom_field:
				frappe.db.set_value(
					"Custom Field",
					custom_field,
					{"allow_on_submit": 1, "read_only": 1},
					update_modified=False,
				)

	for fieldname in (
		"tax_amount",
		"base_tax_amount",
		"tax_amount_after_discount_amount",
		"base_tax_amount_after_discount_amount",
		"total",
		"base_total",
		"item_wise_tax_detail",
	):
		_ensure_docfield_property("Sales Taxes and Charges", fieldname, "read_only", "1")


def _ensure_docfield_property(doctype, fieldname, property_name, value):
	if not frappe.get_meta(doctype).has_field(fieldname):
		return

	name = f"{doctype}-{fieldname}-{property_name}"
	values = {
		"doctype": "Property Setter",
		"name": name,
		"doctype_or_field": "DocField",
		"doc_type": doctype,
		"field_name": fieldname,
		"property": property_name,
		"property_type": "Check",
		"value": value,
		"is_system_generated": 1,
	}
	if frappe.db.exists("Property Setter", name):
		doc = frappe.get_doc("Property Setter", name)
		doc.update(values)
		doc.save(ignore_permissions=True)
	else:
		frappe.get_doc(values).insert(ignore_permissions=True)
