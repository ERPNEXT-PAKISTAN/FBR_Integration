"""Seed Pakistan Tax Withholding Groups / Categories and Chart of Accounts.

Creates masters used by ERPNext Sales Invoice apply_tds and by FBR
salesTaxWithheldAtSource item mapping.
"""

from __future__ import annotations

from datetime import date

import frappe
from frappe.custom.doctype.custom_field.custom_field import create_custom_fields
from frappe.utils import cstr, getdate

from fbr_integration.item_tax_templates import (
	_create_tax_account,
	_find_account,
	_normalize_tax_account,
	_resolve_tax_parent,
)

# Fiscal-year style rate window (refreshed on sync when missing/expired).
RATE_FROM = date(2025, 7, 1)
RATE_TO = date(2027, 6, 30)
RATE_236H_FROM = date(2026, 7, 1)

WH_236H_CATEGORY = "WH TAX 0.5% 236H"
WH_236H_ACCOUNT = "Advance Income Tax Collected – 236H"

# Income-tax style withholding on sales (matches common PK chart seeds).
WH_SALES_RATES = (1, 1.5, 4, 5, 5.5, 7.5, 8, 9, 10, 11)

# Purchase-side withholding rates.
WH_PURCHASE_RATES = (1, 1.5, 2, 3.5, 4, 5, 5.5, 6, 7.5, 8, 9, 10, 11)

# Sales Tax Withheld at Source rates for FBR DI item field.
ST_WITHHELD_RATES = (1, 2, 3, 5, 10, 20)

GROUPS = (
	"FBR Sales Tax Withheld at Source",
	"WH TAX Sales",
	"Withholding Tax Purchases",
)


def _fmt_rate(rate: float) -> str:
	value = float(rate)
	if value.is_integer():
		return str(int(value))
	return f"{value:g}"


def _ensure_group(group_name: str):
	if not frappe.db.exists("DocType", "Tax Withholding Group"):
		return
	if frappe.db.exists("Tax Withholding Group", group_name):
		return
	doc = frappe.get_doc({"doctype": "Tax Withholding Group", "group_name": group_name})
	doc.flags.ignore_permissions = True
	doc.insert(ignore_permissions=True)


def _resolve_or_create_account(company: str, account_name: str) -> str:
	existing, account_type = _find_account(company, (account_name,))
	if existing:
		if account_type not in {"Tax", "Chargeable", "Payable"}:
			_normalize_tax_account(existing)
		return existing
	# Prefer liability parent; fall back to Duties and Taxes via helper.
	if not _resolve_tax_parent(company):
		return ""
	return _create_tax_account(company, account_name)


def _ensure_rate_covers_today(doc, rate_row: dict, group_name: str) -> bool:
	"""Extend or insert a rate so today's posting date matches this group.

	ERPNext matches rates by (from_date..to_date) AND tax_withholding_group.
	Expired windows surface as: "No Tax Withholding data found for the current posting date."
	"""
	today = getdate()
	expected_group = rate_row.get("tax_withholding_group")
	group_rates = [
		row
		for row in (doc.rates or [])
		if (expected_group is None) or (cstr(row.tax_withholding_group) == cstr(expected_group))
	]

	for row in group_rates:
		if getdate(row.from_date) <= today <= getdate(row.to_date):
			return False

	if group_rates:
		# Extend the latest window forward (avoids overlapping rate rows).
		last = max(group_rates, key=lambda r: getdate(r.to_date))
		if getdate(last.to_date) < today:
			last.to_date = rate_row["to_date"]
			last.tax_withholding_rate = rate_row["tax_withholding_rate"]
			if expected_group is not None and not last.tax_withholding_group:
				last.tax_withholding_group = expected_group
			return True

	doc.append("rates", rate_row)
	return True


def _ensure_category(
	*,
	name: str,
	group_name: str,
	rate: float,
	companies: list[str],
	account_name: str,
	rate_from: date | None = None,
	rate_to: date | None = None,
	rate_group: str | None = None,
	tax_deduction_basis: str = "Net Total",
):
	if not frappe.db.exists("DocType", "Tax Withholding Category"):
		return

	accounts = []
	for company in companies:
		account = _resolve_or_create_account(company, account_name)
		if account:
			accounts.append({"company": company, "account": account})

	if not accounts:
		return

	rate_row = {
		"from_date": rate_from or RATE_FROM,
		"to_date": rate_to or RATE_TO,
		"tax_withholding_rate": float(rate),
		"single_threshold": 0,
		"cumulative_threshold": 0,
	}
	if rate_group is not None and frappe.db.exists("DocType", "Tax Withholding Group"):
		rate_row["tax_withholding_group"] = rate_group
	elif rate_group is None and group_name and frappe.db.exists("DocType", "Tax Withholding Group"):
		rate_row["tax_withholding_group"] = group_name

	if frappe.db.exists("Tax Withholding Category", name):
		doc = frappe.get_doc("Tax Withholding Category", name)
		# Keep existing company account rows; add missing companies.
		existing_companies = {row.company for row in doc.accounts or []}
		changed = False
		if doc.tax_deduction_basis != tax_deduction_basis:
			doc.tax_deduction_basis = tax_deduction_basis
			changed = True
		for row in accounts:
			if row["company"] not in existing_companies:
				doc.append("accounts", row)
				changed = True
		# Seed or refresh rate windows so apply_tds works for the current posting date.
		if _ensure_rate_covers_today(doc, rate_row, group_name):
			changed = True
		if changed:
			doc.flags.ignore_permissions = True
			doc.save(ignore_permissions=True)
		return

	doc = frappe.get_doc(
		{
			"doctype": "Tax Withholding Category",
			"name": name,
			"category_name": name,
			"tax_deduction_basis": tax_deduction_basis,
			"round_off_tax_amount": 0,
			"tax_on_excess_amount": 0,
			"rates": [rate_row],
			"accounts": accounts,
		}
	)
	doc.flags.ignore_permissions = True
	doc.insert(ignore_permissions=True)


def expected_category_names() -> list[str]:
	"""The app-seeded Tax Withholding Category names."""
	names = [f"ST Withheld - {_fmt_rate(rate)}% (FBR)" for rate in ST_WITHHELD_RATES]
	names.extend(f"WH TAX - {_fmt_rate(rate)}% (Sales)" for rate in WH_SALES_RATES)
	names.extend(f"Withholding Tax - {_fmt_rate(rate)}% (Purchases)" for rate in WH_PURCHASE_RATES)
	names.append(WH_236H_CATEGORY)
	return names


def sync_tax_withholding_masters(companies=None):
	"""Idempotent: groups + CoA + categories for the given companies.

	Categories cannot be static fixtures: each one requires an account on
	that company's chart of accounts.
	"""
	if not frappe.db.exists("DocType", "Tax Withholding Category"):
		return

	for group_name in GROUPS:
		_ensure_group(group_name)

	if companies is None:
		companies = frappe.get_all("Company", pluck="name")
	elif isinstance(companies, str):
		companies = [companies]
	else:
		companies = list(companies)
	if not companies:
		return

	# Parent liability bucket for ST withheld
	for company in companies:
		_resolve_or_create_account(company, "Sales Tax Withheld at Source")
		_resolve_or_create_account(company, "Withholding Tax")

	for rate in ST_WITHHELD_RATES:
		label = _fmt_rate(rate)
		_ensure_category(
			name=f"ST Withheld - {label}% (FBR)",
			group_name="FBR Sales Tax Withheld at Source",
			rate=rate,
			companies=companies,
			account_name=f"ST Withheld - {label}%",
		)

	for rate in WH_SALES_RATES:
		label = _fmt_rate(rate)
		name = f"WH TAX - {label}% (Sales)"
		_ensure_group(name)  # site historically used category name as group too
		_ensure_category(
			name=name,
			group_name=name,
			rate=rate,
			companies=companies,
			account_name=f"WH TAX - {label}%",
		)

	for rate in WH_PURCHASE_RATES:
		label = _fmt_rate(rate)
		name = f"Withholding Tax - {label}% (Purchases)"
		_ensure_group(name)
		_ensure_category(
			name=name,
			group_name=name,
			rate=rate,
			companies=companies,
			account_name=f"Withholding Tax - {label}%",
		)

	# Section 236H retailer collection is income tax collected from the customer,
	# not sales tax withheld at source. Use its own liability account and a blank
	# rate group so assigning this category to a Customer is sufficient.
	_ensure_category(
		name=WH_236H_CATEGORY,
		group_name="",
		rate=0.5,
		companies=companies,
		account_name=WH_236H_ACCOUNT,
		rate_from=RATE_236H_FROM,
		rate_to=RATE_TO,
		rate_group="",
		tax_deduction_basis="Gross Total",
	)


def sync_withholding_custom_fields():
	"""Sales Invoice Item fields for distinct ST and income-tax payload amounts."""
	custom_fields = {
		"Sales Invoice Item": [
			{
				"fieldname": "custom_sales_tax_withheld_rate",
				"label": "ST Withheld Rate %",
				"fieldtype": "Percent",
				"insert_after": "custom_extra_tax_rate",
				"description": "Sales Tax Withheld at Source rate (FBR salesTaxWithheldAtSource).",
			},
			{
				"fieldname": "custom_sales_tax_withheld_at_source",
				"label": "ST Withheld at Source",
				"fieldtype": "Currency",
				"options": "currency",
				"insert_after": "custom_extra_tax",
				"description": "Amount sent to FBR as salesTaxWithheldAtSource.",
			},
			{
				"fieldname": "custom_withholding_income_tax_applicable",
				"label": "Income Tax Withheld / Collected",
				"fieldtype": "Currency",
				"options": "currency",
				"insert_after": "custom_sales_tax_withheld_at_source",
				"read_only": 1,
				"description": "Income tax collected from this line, sent as FBR withholdingIncomeTaxApplicable.",
			},
			{
				"fieldname": "custom_withholding_income_tax_section",
				"label": "Income Tax Withholding Section",
				"fieldtype": "Data",
				"insert_after": "custom_withholding_income_tax_applicable",
				"read_only": 1,
				"description": "FBR income-tax withholding section for this line, for example 236H.",
			},
		],
		"Sales Invoice": [
			{
				"fieldname": "custom_sales_tax_withheld_at_source",
				"label": "ST Withheld at Source",
				"fieldtype": "Currency",
				"options": "currency",
				"insert_after": "total_taxes_and_charges",
				"read_only": 1,
				"description": "Sum of item Sales Tax Withheld at Source.",
			},
		],
	}
	create_custom_fields(custom_fields, ignore_validate=True, update=True)
	frappe.clear_cache(doctype="Sales Invoice")
	frappe.clear_cache(doctype="Sales Invoice Item")


def sync_withholding():
	sync_withholding_custom_fields()
	sync_tax_withholding_masters()
