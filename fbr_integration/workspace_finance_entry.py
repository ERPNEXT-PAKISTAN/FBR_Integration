"""Keep the finance entry pages available from the FBR Pakistan workspace."""

from __future__ import annotations

import frappe

WORKSPACE = "FBR Pakistan"
ENTRY_LINKS = [
    ("Sales Invoice Entry", "sales-invoice-entry", "Create and post Sales Invoices through FBR Integration."),
    ("Purchase Invoice Entry", "purchase-invoice-entry", "Create and manage Purchase Invoices."),
    ("Payment Entry", "fbr-payment-entry", "Create and manage Payment Entries."),
    ("Journal Entry", "fbr-journal-entry", "Create and manage Journal Entries."),
    ("Expense Claim Entry", "fbr-expense-claim", "Create and manage Expense Claims."),
]


def ensure_finance_entry_workspace_links():
    if not frappe.db.exists("Workspace", WORKSPACE):
        return

    workspace = frappe.get_doc("Workspace", WORKSPACE)
    existing = {row.link_to for row in workspace.links if row.link_type == "Page"}
    insert_at = next((i + 1 for i, row in enumerate(workspace.links) if row.link_to == "Sales Invoice"), len(workspace.links))
    missing = []
    for label, route, description in ENTRY_LINKS:
        if route in existing:
            continue
        missing.append((label, route, description))
    for offset, (label, route, description) in enumerate(missing):
        workspace.append("links", {
            "type": "Link",
            "label": label,
            "link_to": route,
            "link_type": "Page",
            "icon": "file-plus",
            "description": description,
            "hidden": 0,
        })
    if missing:
        # Place the entry pages beside the core Sales Invoice link in the Documents card.
        tail = workspace.links[-len(missing):]
        del workspace.links[-len(missing):]
        for offset, row in enumerate(tail):
            workspace.links.insert(insert_at + offset, row)
        workspace.flags.ignore_links = True
        workspace.flags.ignore_permissions = True
        workspace.save(ignore_permissions=True)
