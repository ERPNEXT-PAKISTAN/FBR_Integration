"""Safely recalculate and repost submitted Sales Invoices after tax input edits."""

import frappe


INVOICE_TAX_FIELDS = ("tax_category", "taxes_and_charges", "apply_tds", "tax_withholding_group")
ITEM_TAX_FIELDS = ("item_tax_template", "apply_tds", "tax_withholding_category")
ITEM_TAX_VALUE_FIELDS = (
	"custom_fbr_taxable_value",
	"custom_sales_tax_rate",
	"custom_sales_tax",
	"custom_further_tax",
	"custom_extra_tax",
	"custom_total_tax_amount",
	"custom_tax_inclusive_amount",
	"custom_sales_tax_withheld_at_source",
	"custom_withholding_income_tax_applicable",
)
TAX_ROW_FIELDS = (
	"charge_type",
	"account_head",
	"rate",
	"tax_amount",
	"base_tax_amount",
	"tax_amount_after_discount_amount",
	"base_tax_amount_after_discount_amount",
	"total",
	"base_total",
)


def _changed_tax_data(doc):
	if doc.doctype != "Sales Invoice" or doc.docstatus != 1:
		return False

	before = doc.get_doc_before_save()
	if not before:
		return False

	if any(before.get(field) != doc.get(field) for field in INVOICE_TAX_FIELDS):
		return True

	old_items = {row.name: row for row in before.get("items") or []}
	new_items = {row.name: row for row in doc.get("items") or []}
	if old_items.keys() != new_items.keys():
		return True

	return (
		any(
			old_items[name].get(field) != new_items[name].get(field)
			for name in old_items
			for field in ITEM_TAX_FIELDS + ITEM_TAX_VALUE_FIELDS
		)
		or _child_rows_changed(before.get("taxes") or [], doc.get("taxes") or [], TAX_ROW_FIELDS)
	)


def _changed_tax_inputs(doc):
	before = doc.get_doc_before_save()
	if not before:
		return False
	if any(before.get(field) != doc.get(field) for field in INVOICE_TAX_FIELDS):
		return True
	old_items = {row.name: row for row in before.get("items") or []}
	new_items = {row.name: row for row in doc.get("items") or []}
	if old_items.keys() != new_items.keys():
		return True
	return any(
		old_items[name].get(field) != new_items[name].get(field)
		for name in old_items
		for field in ITEM_TAX_FIELDS
	)


def _child_rows_changed(old_rows, new_rows, fields):
	old_by_name = {row.name: row for row in old_rows}
	new_by_name = {row.name: row for row in new_rows}
	if old_by_name.keys() != new_by_name.keys():
		return True
	return any(
		old_by_name[name].get(field) != new_by_name[name].get(field)
		for name in old_by_name
		for field in fields
	)


def validate_tax_edit_after_submit(doc, method=None):
	"""An invoice already accepted by FBR must be corrected through FBR's process."""
	# This guard protects submitted invoices only. Drafts can legitimately replace
	# their child rows when the custom entry page saves them again before submit.
	if doc.doctype != "Sales Invoice" or doc.docstatus != 1:
		return

	before = doc.get_doc_before_save()
	if before:
		old_names = {row.name for row in before.get("items") or []}
		new_names = {row.name for row in doc.get("items") or []}
		if old_names != new_names:
			frappe.throw("Items cannot be added or removed on a submitted Sales Invoice.")
		old_tax_names = {row.name for row in before.get("taxes") or []}
		new_tax_names = {row.name for row in doc.get("taxes") or []}
		if old_tax_names != new_tax_names and before.taxes_and_charges == doc.taxes_and_charges:
			frappe.throw("Tax rows can only be added or removed by changing the Sales Taxes and Charges template.")

	if not _changed_tax_data(doc):
		return

	if doc.get("custom_fbr_invoice_no"):
		frappe.throw(
			"This Sales Invoice already has an FBR invoice number. Correct it using the applicable FBR return/adjustment process instead of changing its tax inputs."
		)


def prepare_tax_edit_after_submit(doc, method=None):
	"""Recalculate taxes on the update-after-submit path (which skips validate)."""
	if not _changed_tax_inputs(doc):
		return

	validate_tax_edit_after_submit(doc)
	before = doc.get_doc_before_save()
	if before and before.taxes_and_charges == doc.taxes_and_charges:
		from fbr_integration.fbr_tax_calculation import restore_submitted_sales_tax_rows

		restore_submitted_sales_tax_rows(doc)
	doc.calculate_taxes_and_totals()
	from fbr_integration.fbr_tax_calculation import calculate_fbr_tax

	calculate_fbr_tax(doc)


def repost_after_tax_edit(doc, method=None):
	"""Repost GL for tax input edits not covered by ERPNext's core field list."""
	if not _changed_tax_data(doc) or getattr(doc, "needs_repost", False):
		return

	doc.validate_for_repost()
	doc.repost_accounting_entries()
