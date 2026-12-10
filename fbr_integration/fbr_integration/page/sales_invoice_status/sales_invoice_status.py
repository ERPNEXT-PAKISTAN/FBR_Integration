from __future__ import annotations

import frappe
from frappe.utils import cint, getdate


def _require_invoice_read():
	if not frappe.has_permission("Sales Invoice", "read"):
		frappe.throw("You do not have permission to view Sales Invoices.", frappe.PermissionError)


def _has_field(fieldname):
	return frappe.get_meta("Sales Invoice").has_field(fieldname)


def _status_filters(category):
	if category == "Successful":
		return [["Sales Invoice", "custom_fbr_invoice_no", "is", "set"]] if _has_field("custom_fbr_invoice_no") else []
	if category == "Failed":
		filters = [["Sales Invoice", "custom_fbr_invoice_error", "is", "set"]] if _has_field("custom_fbr_invoice_error") else []
		if _has_field("custom_fbr_invoice_no"):
			filters.append(["Sales Invoice", "custom_fbr_invoice_no", "is", "not set"])
		return filters
	if category == "Pending":
		filters = [["Sales Invoice", "docstatus", "=", 1]]
		if _has_field("custom_fbr_invoice_no"):
			filters.append(["Sales Invoice", "custom_fbr_invoice_no", "is", "not set"])
		if _has_field("custom_fbr_invoice_error"):
			filters.append(["Sales Invoice", "custom_fbr_invoice_error", "is", "not set"])
		return filters
	return []


def _count(filters, or_filters=None):
	rows = frappe.get_list(
		"Sales Invoice",
		filters=filters,
		or_filters=or_filters,
		fields=[{"COUNT": "name", "as": "count"}],
		page_length=1,
		order_by="",
	)
	return cint(rows[0].count) if rows else 0


def _base_filters(company=None, from_date=None, to_date=None):
	filters = []
	if company:
		filters.append(["Sales Invoice", "company", "=", company])
	if from_date:
		filters.append(["Sales Invoice", "posting_date", ">=", getdate(from_date)])
	if to_date:
		filters.append(["Sales Invoice", "posting_date", "<=", getdate(to_date)])
	return filters


def _search_filters(search):
	search = (search or "").strip()[:120]
	if not search:
		return None
	pattern = f"%{search}%"
	fields = ["name", "customer", "customer_name"]
	if _has_field("custom_fbr_invoice_no"):
		fields.append("custom_fbr_invoice_no")
	return [["Sales Invoice", field, "like", pattern] for field in fields]


@frappe.whitelist()
def get_sales_invoice_status_data(
	search=None,
	company=None,
	docstatus=None,
	fbr_status=None,
	from_date=None,
	to_date=None,
	start=0,
	page_length=50,
):
	"""Return permission-aware Sales Invoice rows and status counters."""
	_require_invoice_read()
	search_filters = _search_filters(search)
	base = _base_filters(company, from_date, to_date)

	if docstatus not in (None, "", "All"):
		value = cint(docstatus)
		if value not in (0, 1, 2):
			frappe.throw("Invalid Sales Invoice status filter.")

	base_search = search_filters
	def count_with(extra=()):
		return _count(base + list(extra), base_search)

	summary = {
		"total": count_with(),
		"draft": count_with([["Sales Invoice", "docstatus", "=", 0]]),
		"submitted": count_with([["Sales Invoice", "docstatus", "=", 1]]),
		"cancelled": count_with([["Sales Invoice", "docstatus", "=", 2]]),
		"fbr_success": count_with([["Sales Invoice", "docstatus", "=", 1]] + _status_filters("Successful")),
		"fbr_pending": count_with(_status_filters("Pending")),
		"fbr_failed": count_with([["Sales Invoice", "docstatus", "=", 1]] + _status_filters("Failed")),
	}

	filters = list(base)
	if docstatus not in (None, "", "All"):
		filters.append(["Sales Invoice", "docstatus", "=", cint(docstatus)])
	category = fbr_status if fbr_status in ("Successful", "Pending", "Failed") else None
	if category:
		filters.extend(_status_filters(category))
	if category:
		if ["Sales Invoice", "docstatus", "=", 1] not in filters:
			filters.append(["Sales Invoice", "docstatus", "=", 1])

	fields = [
		"name", "customer", "customer_name", "company", "posting_date", "due_date",
		"docstatus", "status", "grand_total", "outstanding_amount", "currency",
	]
	for fieldname in (
		"custom_fbr_invoice_no", "custom_fbr_invoice_status", "custom_fbr_invoice_status_code",
		"custom_fbr_invoice_error", "custom_fbr_invoice_error_code",
	):
		if _has_field(fieldname):
			fields.append(fieldname)

	start = max(cint(start), 0)
	page_length = min(max(cint(page_length) or 50, 1), 100)
	rows = frappe.get_list(
		"Sales Invoice",
		filters=filters,
		or_filters=search_filters,
		fields=fields,
		order_by="posting_date desc, modified desc",
		start=start,
		page_length=page_length,
	)
	matching_count = _count(filters, search_filters)
	return {
		"summary": summary,
		"rows": rows,
		"start": start,
		"page_length": page_length,
		"matching_count": matching_count,
		"has_more": start + len(rows) < matching_count,
	}
