"""Shared, permission-checked endpoints for the finance entry pages."""

from __future__ import annotations

import frappe
from frappe.utils import cint, flt


SCHEMAS = {
    "Purchase Invoice": {
        "table": "items",
        "headers": ("company", "supplier", "posting_date", "due_date", "bill_no", "bill_date", "currency", "conversion_rate", "buying_price_list", "price_list_currency", "plc_conversion_rate", "credit_to", "set_warehouse", "taxes_and_charges", "update_stock", "remarks"),
        "rows": ("item_code", "qty", "uom", "rate", "amount", "item_tax_rate", "item_tax_template", "warehouse", "expense_account", "cost_center", "description"),
        "party_field": "supplier",
        "total_field": "grand_total",
    },
    "Payment Entry": {
        "table": "references",
        "headers": ("company", "payment_type", "posting_date", "mode_of_payment", "party_type", "party", "party_name", "bank_account", "party_bank_account", "paid_from", "paid_from_account_type", "paid_to", "paid_to_account_type", "paid_from_account_currency", "paid_to_account_currency", "paid_amount", "received_amount", "source_exchange_rate", "target_exchange_rate", "total_allocated_amount", "unallocated_amount", "reference_no", "reference_date", "remarks", "custom_remarks"),
        "rows": ("reference_doctype", "reference_name", "due_date", "total_amount", "outstanding_amount", "allocated_amount", "exchange_rate", "account", "bill_no"),
        "party_field": "party",
        "total_field": "paid_amount",
    },
    "Journal Entry": {
        "table": "accounts",
        "headers": ("company", "voucher_type", "posting_date", "user_remark", "cheque_no", "cheque_date", "bill_no", "bill_date", "multi_currency"),
        "rows": ("account", "party_type", "party", "debit_in_account_currency", "credit_in_account_currency", "cost_center", "project", "reference_type", "reference_name"),
        "party_field": "pay_to_recd_from",
        "total_field": "total_debit",
    },
    "Expense Claim": {
        "table": "expenses",
        "headers": ("company", "employee", "posting_date", "expense_approver", "currency", "is_paid", "mode_of_payment", "bank_or_cash_account", "payable_account", "remark", "cost_center", "project"),
        "rows": ("expense_date", "expense_type", "default_account", "description", "amount", "sanctioned_amount", "cost_center", "project"),
        "party_field": "employee",
        "total_field": "grand_total",
    },
}


def _schema(doctype):
    schema = SCHEMAS.get(doctype)
    if not schema:
        frappe.throw("Unsupported finance document type.")
    return schema


def _check(doc, ptype):
    if frappe.session.user != "Administrator" and not frappe.has_permission(doc.doctype, ptype, doc=doc):
        frappe.throw(f"You do not have permission to {ptype} {doc.doctype}.", frappe.PermissionError)


def _summary(doc):
    schema = _schema(doc.doctype)
    return {
        "name": doc.name,
        "doctype": doc.doctype,
        "docstatus": cint(doc.docstatus),
        "status": doc.get("status") or doc.get("approval_status") or ("Submitted" if doc.docstatus == 1 else "Draft"),
        "party": doc.get(schema["party_field"]) or "",
        "posting_date": str(doc.get("posting_date") or ""),
        "currency": doc.get("currency") or "",
        "total": flt(doc.get(schema["total_field"])),
        "net_total": flt(doc.get("net_total") or doc.get("total_claimed_amount") or doc.get("total_debit")),
        "total_taxes": flt(doc.get("total_taxes_and_charges")),
    }


def _document_payload(doc):
    schema = _schema(doc.doctype)
    _check(doc, "read")
    fields = set(schema["headers"])
    values = {field: doc.get(field) for field in fields if doc.meta.has_field(field)}
    rows = []
    for row in doc.get(schema["table"]) or []:
        rows.append({field: row.get(field) for field in schema["rows"] if row.meta.has_field(field)} | {"name": row.name})
    return _summary(doc) | {"values": values, "rows": rows}


@frappe.whitelist()
def get_document(doctype: str, name: str):
    _schema(doctype)
    return _document_payload(frappe.get_doc(doctype, name))


@frappe.whitelist()
def get_document_list(doctype: str, search: str | None = None, limit: int = 50):
    schema = _schema(doctype)
    if not frappe.has_permission(doctype, "read"):
        frappe.throw(f"You do not have permission to read {doctype}.", frappe.PermissionError)
    search = (search or "").strip()
    filters = []
    if search:
        party = schema["party_field"]
        fields = ["name", party]
        if frappe.get_meta(doctype).has_field("supplier_name"):
            fields.append("supplier_name")
        if frappe.get_meta(doctype).has_field("employee_name"):
            fields.append("employee_name")
        or_filters = [[doctype, field, "like", f"%{search}%"] for field in fields]
    else:
        or_filters = None
    fields = ["name", "docstatus", "posting_date", "currency", schema["total_field"], schema["party_field"]]
    if doctype == "Payment Entry":
        fields.append("mode_of_payment")
    docs = frappe.get_list(doctype, filters=filters, or_filters=or_filters, fields=fields, order_by="modified desc", page_length=min(max(cint(limit) or 50, 1), 100))
    return docs


@frappe.whitelist()
def save_document(doctype: str, values, rows, name: str | None = None):
    schema = _schema(doctype)
    values = frappe.parse_json(values) if isinstance(values, str) else (values or {})
    rows = frappe.parse_json(rows) if isinstance(rows, str) else (rows or [])
    if name:
        doc = frappe.get_doc(doctype, name)
        _check(doc, "write")
        if doc.docstatus != 0:
            frappe.throw("Only draft documents can be edited here.")
    else:
        if not frappe.has_permission(doctype, "create"):
            frappe.throw(f"You do not have permission to create {doctype}.", frappe.PermissionError)
        doc = frappe.new_doc(doctype)
    header_fields = set(schema["headers"])
    doc.update({key: value for key, value in values.items() if key in header_fields and doc.meta.has_field(key)})
    child_meta = frappe.get_meta(schema["table"].replace("items", "Purchase Invoice Item") if doctype == "Purchase Invoice" else {"references": "Payment Entry Reference", "accounts": "Journal Entry Account", "expenses": "Expense Claim Detail"}[schema["table"]])
    accepted_row_fields = set(schema["rows"])
    sanitized_rows = [{key: value for key, value in row.items() if key in accepted_row_fields and child_meta.has_field(key)} for row in rows]
    doc.set(schema["table"], sanitized_rows)
    if name:
        doc.save()
    else:
        doc.insert()
    doc.reload()
    return _summary(doc)


@frappe.whitelist()
def submit_document(doctype: str, name: str):
    _schema(doctype)
    doc = frappe.get_doc(doctype, name)
    _check(doc, "submit")
    if doc.docstatus != 0:
        frappe.throw("Only draft documents can be submitted.")
    doc.submit()
    doc.reload()
    return _summary(doc)
