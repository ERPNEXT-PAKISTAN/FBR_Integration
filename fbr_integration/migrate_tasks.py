"""Lean after_migrate orchestration with versioned heavy syncs."""

from __future__ import annotations

import json
from pathlib import Path

import frappe

from fbr_integration.compat import ensure_desk_navigation
from fbr_integration.fbr_payload_mapping import (
	sync_payload_field_mappings,
	sync_payload_fields,
	sync_payload_source_fields,
)
from fbr_integration.item_tax_templates import sync_item_tax_templates
from fbr_integration.print_format_sync import sync_print_formats
from fbr_integration.tax_category_sync import sync_tax_categories
from fbr_integration.tax_masters import tax_masters_missing
from fbr_integration.tax_withholding_sync import sync_withholding
from fbr_integration.xpos_bridge import sync_xpos_print_formats
from fbr_integration.workspace_pos import ensure_pos_workspace_links
from fbr_integration.workspace_finance_entry import ensure_finance_entry_workspace_links

# Bump when fixture/sync logic changes and a full resync is required.
FBR_SYNC_VERSION = "2026.12.02"


def sync_fiscal_year_kpi_block():
	"""Apply the app fixture's KPI block markup to the current site."""
	fixture_path = Path(frappe.get_app_path("fbr_integration", "fixtures", "custom_html_block.json"))
	blocks = json.loads(fixture_path.read_text())
	block = next(row for row in blocks if row.get("name") == "FBR Fiscal Year KPI Summary")
	name = block["name"]
	if not frappe.db.exists("Custom HTML Block", name):
		return
	doc = frappe.get_doc("Custom HTML Block", name)
	for fieldname in ("html", "style", "script"):
		doc.set(fieldname, block[fieldname])
	doc.save(ignore_permissions=True)
	frappe.clear_cache()


def ensure_sales_invoice_status_page():
	"""Keep the Sales Invoice status page and its Desk navigation installed."""
	page_path = Path(__file__).resolve().parent / "fbr_integration/page/sales_invoice_status/sales_invoice_status.json"
	page_data = json.loads(page_path.read_text())
	page_name = page_data["name"]
	if frappe.db.exists("Page", page_name):
		page = frappe.get_doc("Page", page_name)
		# Standard JSON fixtures contain creation/modified metadata from the
		# developer site. Applying that stale ``modified`` value to a live Page
		# makes Document.save() raise TimestampMismatchError. Sync only the
		# fields authored by this app and keep the live timestamps intact.
		managed_fields = {"doctype", "name", "creation", "modified", "modified_by", "owner", "docstatus"}
		page.update({key: value for key, value in page_data.items() if key not in managed_fields})
		page.save(ignore_permissions=True)
	else:
		frappe.get_doc(page_data).insert(ignore_permissions=True)

	if frappe.db.exists("Workspace", "FBR Pakistan"):
		workspace = frappe.get_doc("Workspace", "FBR Pakistan")
		if not any(link.link_to == page_name for link in workspace.links):
			link = {
				"label": "Sales Invoice Status",
				"link_to": page_name,
				"link_type": "Page",
				"type": "Link",
				"icon": "list",
				"description": "Track ERPNext and FBR statuses for Sales Invoices.",
				"parent": "FBR Pakistan",
				"parenttype": "Workspace",
				"parentfield": "links",
			}
			workspace.append("links", link)
			workspace.flags.ignore_links = True
			workspace.save(ignore_permissions=True)

	# Workspace Sidebar is a retired, read-only archive in v16; update only the module Sidebar.
	for sidebar_doctype in ("Sidebar",):
		if not frappe.db.exists(sidebar_doctype, "FBR Pakistan"):
			continue
		sidebar = frappe.get_doc(sidebar_doctype, "FBR Pakistan")
		existing_item = next((item for item in sidebar.items if item.link_to == page_name), None)
		if existing_item:
			if existing_item.meta.has_field("open_in_new_tab") and existing_item.open_in_new_tab:
				existing_item.open_in_new_tab = 0
				sidebar.save(ignore_permissions=True)
			continue
		child_table = sidebar.meta.get_field("items")
		child_meta = frappe.get_meta(child_table.options) if child_table else None
		item = {
			"label": "Sales Invoice Status",
			"link_to": page_name,
			"link_type": "Page",
			"type": "Link",
			"icon": "list",
			"item_type": "Page",
			"link_doctype": "Page",
			"child": 1,
			"indent": 1,
			"collapsible": 1,
			"keep_closed": 0,
			"show_arrow": 0,
			"open_in_new_tab": 0,
		}
		item = {key: value for key, value in item.items() if child_meta and child_meta.has_field(key)}
		new_item = sidebar.append("items", item)
		source = next((row for row in sidebar.items if row.link_to == "sales-invoice-entry"), None)
		if source:
			new_item.idx = source.idx + 1
			for row in sidebar.items:
				if row is not new_item and row.idx >= new_item.idx:
					row.idx += 1
		sidebar.flags.ignore_links = True
		sidebar.save(ignore_permissions=True)

	frappe.clear_cache(doctype="Page")
	frappe.clear_cache(doctype="Workspace")


def run_after_migrate():
	"""Always refresh desk nav; run heavy syncs only when version changes or empty."""
	from fbr_integration.pos_invoice_fields import sync_pos_invoice_fbr_fields
	from fbr_integration.taxation.fields import sync_fbr_taxation_fields
	from fbr_integration.taxation.seed import sync_fbr_taxation_masters

	ensure_desk_navigation()
	ensure_sales_invoice_status_page()
	sync_print_formats()
	sync_xpos_print_formats()
	ensure_pos_workspace_links()
	ensure_finance_entry_workspace_links()
	sync_pos_invoice_fbr_fields()
	sync_fbr_taxation_fields()
	sync_fbr_taxation_masters()
	from fbr_integration.patches.sync_sale_types_and_item_fbr_links import (
		_ensure_item_link_fields,
		_ensure_read_permissions,
	)

	_ensure_item_link_fields()
	_ensure_read_permissions()
	ensure_desk_navigation()

	sync_tax_categories()
	# Fixtures are imported before after_migrate and may contain old core-field
	# allow_on_submit Property Setters. Reapply the safe policy after fixture sync.
	from fbr_integration.patches.narrow_allow_on_submit_to_fbr_fields import (
		execute as narrow_invoice_allow_on_submit,
	)

	narrow_invoice_allow_on_submit()

	current = frappe.db.get_default("fbr_integration_sync_version")
	needs_full = current != FBR_SYNC_VERSION
	needs_seed = _mapping_tables_empty()
	needs_tax = tax_masters_missing()

	if needs_full or needs_seed or needs_tax:
		sync_item_tax_templates()
		sync_withholding()
		sync_payload_fields()
		sync_payload_source_fields()
		sync_payload_field_mappings()
		# Keep retrying until a company exists and its tax masters are present.
		if not tax_masters_missing():
			frappe.db.set_default("fbr_integration_sync_version", FBR_SYNC_VERSION)
		frappe.db.commit()


def _mapping_tables_empty() -> bool:
	for dt in ("FBR Payload Field", "FBR Payload Source Field"):
		if frappe.db.exists("DocType", dt) and not frappe.db.count(dt):
			return True
	return False
