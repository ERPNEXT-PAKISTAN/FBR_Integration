"""Safely recalculate and repost submitted Sales Invoices after tax input edits."""

import frappe


INVOICE_TAX_FIELDS = ("tax_category", "taxes_and_charges", "apply_tds", "tax_withholding_group")
ITEM_TAX_FIELDS = ("item_tax_template", "apply_tds", "tax_withholding_category")


def _changed_tax_inputs(doc):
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

	return any(
		old_items[name].get(field) != new_items[name].get(field)
		for name in old_items
		for field in ITEM_TAX_FIELDS
	)


def validate_tax_edit_after_submit(doc, method=None):
	"""An invoice already accepted by FBR must be corrected through FBR's process."""
	before = doc.get_doc_before_save()
	if before:
		old_names = {row.name for row in before.get("items") or []}
		new_names = {row.name for row in doc.get("items") or []}
		if old_names != new_names:
			frappe.throw("Items cannot be added or removed on a submitted Sales Invoice.")

	if not _changed_tax_inputs(doc):
		return

	if doc.get("custom_fbr_invoice_no"):
		frappe.throw(
			"This Sales Invoice already has an FBR invoice number. Correct it using the applicable FBR return/adjustment process instead of changing its tax inputs."
		)


def repost_after_tax_edit(doc, method=None):
	"""Repost GL for tax input edits not covered by ERPNext's core field list."""
	if not _changed_tax_inputs(doc) or getattr(doc, "needs_repost", False):
		return

	doc.validate_for_repost()
	doc.repost_accounting_entries()
