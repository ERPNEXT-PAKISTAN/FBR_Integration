import frappe
from frappe.utils import cint, flt


HEADER_FIELDS = (
	"company",
	"customer",
	"posting_date",
	"due_date",
	"selling_price_list",
	"update_stock",
	"set_warehouse",
	"currency",
	"taxes_and_charges",
	"sales_team",
	"customer_name",
	"customer_group",
	"territory",
	"customer_address",
	"address_display",
	"contact_person",
	"contact_display",
	"contact_email",
	"contact_mobile",
	"contact_phone",
	"debit_to",
	"tax_category",
	"tax_withholding_category",
	"tax_withholding_group",
	"price_list_currency",
	"plc_conversion_rate",
	"conversion_rate",
	"po_no",
	"po_date",
	"payment_terms_template",
	"remarks",
	"custom_invoice_type",
	"custom_scenario_detail",
	"custom_tax_payer_type",
	"custom_buyer_province",
	"tax_id",
)
ITEM_FIELDS = (
	"item_code",
	"custom_item_description",
	"qty",
	"uom",
	"rate",
	"discount_percentage",
	"warehouse",
	"item_tax_template",
	"custom_hs_code",
	"custom_scenario_detail",
	"custom_fbr_uom",
	"custom_sale_type",
	"custom_sro_schedule_no",
	"custom_sro_item_sno",
	"custom_fbr_tax_profile",
	"custom_fbr_taxable_value",
	"custom_fbr_retail_price",
	"custom_fbr_fixed_notified_value",
	"custom_fbr_tax_calculation_basis",
	"custom_sales_tax_rate",
	"custom_further_tax_rate",
	"custom_extra_tax_rate",
	"custom_sales_tax",
	"custom_further_tax",
	"custom_extra_tax",
	"custom_total_tax_amount",
	"custom_tax_inclusive_amount",
	"custom_sales_tax_withheld_rate",
	"custom_sales_tax_withheld_at_source",
	"custom_withholding_income_tax_applicable",
	"custom_withholding_income_tax_section",
)
def _can_read(doc):
	if frappe.session.user != "Administrator" and not frappe.has_permission("Sales Invoice", "read", doc=doc):
		frappe.throw("You do not have permission to view this Sales Invoice.", frappe.PermissionError)


def _fbr_value(doc, field):
	return doc.get(field) if doc.meta.has_field(field) else None


def _invoice_summary(doc):
	fbr_no = (_fbr_value(doc, "custom_fbr_invoice_no") or "").strip() or (
		(getattr(doc, "fbr_invoice_number", None) or "").strip()
	)
	return {
		"name": doc.name,
		"customer": doc.customer,
		"customer_name": doc.customer_name,
		"company": doc.company,
		"posting_date": str(doc.posting_date or ""),
		"due_date": str(doc.due_date or ""),
		"docstatus": doc.docstatus,
		"status": doc.status,
		"net_total": doc.net_total,
		"total_taxes_and_charges": doc.total_taxes_and_charges,
		"grand_total": doc.grand_total,
		"outstanding_amount": doc.outstanding_amount,
		"currency": doc.currency,
		"fbr_invoice_no": fbr_no,
		"fbr_status": _fbr_value(doc, "custom_fbr_invoice_status") or "",
		"fbr_status_code": _fbr_value(doc, "custom_fbr_invoice_status_code") or "",
		"fbr_error": _fbr_value(doc, "custom_fbr_invoice_error") or "",
		"fbr_error_code": _fbr_value(doc, "custom_fbr_invoice_error_code") or "",
		"fbr_response": _fbr_value(doc, "custom_fbr_digital_invoice_response") or "",
		"is_return": cint(doc.get("is_return")),
		"can_create_delivery_note": bool(
			doc.docstatus == 1
			and not cint(doc.get("update_stock"))
			and any(flt(row.qty) > flt(row.delivered_qty) and not cint(row.delivered_by_supplier) for row in doc.items)
		),
	}


@frappe.whitelist()
def get_sales_invoice(name):
	doc = frappe.get_doc("Sales Invoice", name)
	_can_read(doc)
	data = _invoice_summary(doc)
	data["values"] = {field: doc.get(field) for field in HEADER_FIELDS if doc.meta.has_field(field)}
	data["items"] = []
	for row in doc.items:
		data["items"].append(
			{field: row.get(field) for field in ITEM_FIELDS if row.meta.has_field(field)}
			| {
				"item_name": row.item_name,
				"stock_uom": row.stock_uom,
				"amount": row.amount,
				"net_amount": row.net_amount,
			}
		)
	return data


@frappe.whitelist()
def get_invoice_codes(name):
	"""Generate the FBR QR and ERP invoice barcode for a readable Sales Invoice."""
	doc = frappe.get_doc("Sales Invoice", name)
	_can_read(doc)
	fbr_no = (_fbr_value(doc, "custom_fbr_invoice_no") or "").strip() or (
		(getattr(doc, "fbr_invoice_number", None) or "").strip()
	)
	from fbr_integration.print_barcodes import get_qr_and_barcode_data_uri

	fbr_qr = get_qr_and_barcode_data_uri(fbr_no).get("qr", "") if fbr_no else ""
	erp_barcode = get_qr_and_barcode_data_uri(doc.name).get("barcode", "")
	return {
		"name": doc.name,
		"fbr_invoice_no": fbr_no,
		"fbr_qr_data_url": fbr_qr,
		"erp_barcode_data_url": erp_barcode,
	}


@frappe.whitelist()
def get_sales_invoice_list(search=None, docstatus=None, limit=50):
	if not frappe.has_permission("Sales Invoice", "read"):
		frappe.throw("You do not have permission to view Sales Invoices.", frappe.PermissionError)
	filters = {}
	if docstatus not in (None, "", "All"):
		filters["docstatus"] = cint(docstatus)
	search = (search or "").strip()
	or_filters = None
	if search:
		pattern = f"%{search}%"
		or_filters = [
			["Sales Invoice", "name", "like", pattern],
			["Sales Invoice", "customer", "like", pattern],
			["Sales Invoice", "customer_name", "like", pattern],
			["Sales Invoice", "custom_fbr_invoice_no", "like", pattern],
		]
	return frappe.get_list(
		"Sales Invoice",
		filters=filters,
		or_filters=or_filters,
		fields=[
			"name", "customer", "customer_name", "company", "posting_date", "due_date",
			"docstatus", "status", "grand_total", "outstanding_amount", "currency",
			"custom_fbr_invoice_no", "custom_fbr_invoice_status", "custom_fbr_invoice_error",
		],
		order_by="modified desc",
		page_length=min(max(cint(limit) or 50, 1), 100),
	)


@frappe.whitelist()
def save_sales_invoice(values, items, name=None):
	"""Create or update a draft through standard Sales Invoice validation."""
	if isinstance(values, str):
		values = frappe.parse_json(values)
	if isinstance(items, str):
		items = frappe.parse_json(items)
	values = values or {}
	items = items or []
	if not values.get("company") or not values.get("customer"):
		frappe.throw("Company and Customer are required.")
	if not items:
		frappe.throw("Add at least one item before saving.")

	if name:
		doc = frappe.get_doc("Sales Invoice", name)
		if doc.docstatus != 0:
			frappe.throw("Only draft Sales Invoices can be edited here.")
		if frappe.session.user != "Administrator" and not frappe.has_permission("Sales Invoice", "write", doc=doc):
			frappe.throw("You do not have permission to edit this Sales Invoice.", frappe.PermissionError)
	else:
		if not frappe.has_permission("Sales Invoice", "create"):
			frappe.throw("You do not have permission to create Sales Invoices.", frappe.PermissionError)
		doc = frappe.new_doc("Sales Invoice")

	for field in HEADER_FIELDS:
		if field in values and doc.meta.has_field(field):
			doc.set(field, values[field])
	if "sales_team" in values and doc.meta.has_field("sales_team"):
		doc.set("sales_team", [])
		for row in values.get("sales_team") or []:
			if row.get("sales_person"):
				doc.append("sales_team", {
					"sales_person": row["sales_person"],
					"allocated_percentage": flt(row.get("allocated_percentage")) or 100,
					"commission_rate": flt(row.get("commission_rate")),
				})

	doc.set("items", [])
	item_meta = frappe.get_meta("Sales Invoice Item")
	for row in items:
		item_code = (row.get("item_code") or "").strip()
		qty = flt(row.get("qty"))
		if not item_code or qty <= 0:
			frappe.throw("Each item needs an Item Code and quantity greater than zero.")
		row_values = {field: row.get(field) for field in ITEM_FIELDS if field in row and item_meta.has_field(field)}
		row_values.update({"item_code": item_code, "qty": qty})
		if values.get("set_warehouse") and not row_values.get("warehouse"):
			row_values["warehouse"] = values["set_warehouse"]
		doc.append("items", row_values)

	if doc.is_new():
		doc.insert()
	else:
		doc.save()
	return _invoice_summary(doc)


@frappe.whitelist()
def submit_sales_invoice(name):
	doc = frappe.get_doc("Sales Invoice", name)
	if doc.docstatus != 0:
		frappe.throw("This Sales Invoice is not a draft.")
	if frappe.session.user != "Administrator" and not frappe.has_permission("Sales Invoice", "submit", doc=doc):
		frappe.throw("You do not have permission to submit this Sales Invoice.", frappe.PermissionError)
	doc.submit()
	doc.reload()
	return _invoice_summary(doc)


@frappe.whitelist()
def send_sales_invoice_to_fbr(name):
	from fbr_integration.fbr_api import send_to_fbr_si

	try:
		result = send_to_fbr_si(name)
		return {"result": result, "invoice": get_sales_invoice(name)}
	except Exception as exc:
		return {"fbr_error": str(exc), "invoice": get_sales_invoice(name)}


@frappe.whitelist()
def cancel_sales_invoice(name):
	doc = frappe.get_doc("Sales Invoice", name)
	if doc.docstatus != 1:
		frappe.throw("Only submitted Sales Invoices can be cancelled.")
	if (_fbr_value(doc, "custom_fbr_invoice_no") or "").strip() or (
		(getattr(doc, "fbr_invoice_number", None) or "").strip()
	):
		frappe.throw("This invoice has an FBR invoice number. Create a return / credit note instead of cancelling it.")
	if frappe.session.user != "Administrator" and not frappe.has_permission("Sales Invoice", "cancel", doc=doc):
		frappe.throw("You do not have permission to cancel this Sales Invoice.", frappe.PermissionError)
	doc.cancel()
	return _invoice_summary(doc)


@frappe.whitelist()
def create_return_sales_invoice(name):
	source = frappe.get_doc("Sales Invoice", name)
	_can_read(source)
	if source.docstatus != 1 or cint(source.is_return):
		frappe.throw("Create a credit note from a submitted original Sales Invoice.")
	if not frappe.has_permission("Sales Invoice", "create"):
		frappe.throw("You do not have permission to create Sales Invoices.", frappe.PermissionError)
	from erpnext.accounts.doctype.sales_invoice.sales_invoice import make_sales_return

	return_doc = make_sales_return(name)
	return_doc.insert()
	return _invoice_summary(return_doc)
